// Static light field for the walkable edition. Indirect illumination is
// integrated in scene-linear RGB. Direct sunlight remains a separate term.
// Objects with the same prototype share the same Embree scene.
#include <embree4/rtcore.h>
#include <cmath>
#include <algorithm>
#include <numeric>
#include <memory>
#include <vector>
#include <thread>
#include <atomic>
#include <cstdio>
#include <cstdint>
#include <cstring>
#include <stdexcept>
#include <string>
#include <chrono>
#include <cassert>
using std::max;
using std::min;
using std::clamp;
using std::vector;
constexpr float pi=3.14159265359f,tau=pi*2.f;
struct vec {
 float x,y,z;
 vec operator+(vec a)const{return {x+a.x,y+a.y,z+a.z};}
 vec operator-(vec a)const{return {x-a.x,y-a.y,z-a.z};}
 vec operator-()const{return {-x,-y,-z};}
 vec operator*(vec a)const{return {x*a.x,y*a.y,z*a.z};}
 vec operator*(float k)const{return {x*k,y*k,z*k};}
 vec&operator+=(vec a){x+=a.x;y+=a.y;z+=a.z;return *this;}
 float len2()const{return x*x+y*y+z*z;}
 float norm()const{return sqrtf(len2());}
};
constexpr vec black={0,0,0},white={1,1,1},up={0,0,1};
inline float dot(vec a,vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
inline vec cross(vec a,vec b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline vec unit(vec a){return a*(1.f/max(.000000001f,a.norm()));}
inline float lum(vec c){return .2126f*c.x+.7152f*c.y+.0722f*c.z;}
inline vec limited(vec c,float l){return c*min(1.f,l/max(lum(c),.0001f));}
inline float sat(float v){return clamp(v,0.f,1.f);}
inline float mix(float a,float b,float t){return a+(b-a)*t;}
inline vec mix(vec a,vec b,float t){return a+(b-a)*t;}
inline vec direction(float phi,float z){float r=sqrtf(max(0.f,1-z*z));return {r*cosf(phi),r*sinf(phi),z};}
inline vec tangent(vec z){return unit(cross(std::abs(z.z)<.82f?up:vec{0,1,0},z));}
struct pairf {float x,y;};
struct Face {uint32_t a,b,c;};
struct Color8 {uint8_t r,g,b,a;};
struct Sun {vec L;float radius;vec irradiance;};
struct Material {vec base;float blend;vec emission;float opacity,translucence,tint;int texture,kind;};
struct Lamp {vec p;float r;vec flux;float area;vec normal;float internal;};
struct Copy {
 unsigned key;float matrix[12];vec tint;
 vec a,b,c;
 void init(){
  auto col=[&](int j){vec v={matrix[j],matrix[j+4],matrix[j+8]};return v*(1/max(1.e-16f,v.len2()));};
  a=col(0);b=col(1);c=col(2);
 }
 vec applyNormal(vec n)const{return unit((a*n.x+b*n.y)+c*n.z);}
};
struct Model {
 int id;RTCScene proto=nullptr;
 vector<vec> vertices;vector<Face> faces,corner;vector<unsigned> mat;vector<pairf> uv;
};
struct Surface {vec color=black,normal=up,emission=black;float distance=0;int kind=0;float trans=0.;};
struct Input {
 FILE* f;
 explicit Input(const char*file):f(fopen(file,"rb")){if(!f)throw std::runtime_error("transport input missing");}
 template<typename T>void read(T*values,size_t n=1){if(fread(values,sizeof(T),n,f)!=n)throw std::runtime_error("short transport source");}
 template<typename T>void array(vector<T>&v,size_t n){v.resize(n);read(v.data(),n);}
 unsigned val(){unsigned v;read(&v);return v;}
 ~Input(){fclose(f);}
};
static unsigned hash32(unsigned x){x^=x>>16;x*=0x7feb352du;x^=x>>15;x*=0x846ca68bu;x^=x>>16;return x;}
struct Generator {
 unsigned state;
 explicit Generator(unsigned seed):state(hash32(seed)+45317){}
 unsigned next(){state=state*747796405u+2891336453u;unsigned x=((state>>((state>>28u)+4u))^state)*277803737u;return (x>>22u)^x;}
 float u(){return float(next()>>8)/16777216.f;}
};
template<class F>void parallel(int n,int threads,int chunk,F fn){
 std::atomic<int>cursor(0);auto invoke=[&]{for(;;){int start=cursor.fetch_add(chunk);if(start>=n)break;for(int k=start;k<min(start+chunk,n);k++)fn(k);}};
 vector<std::thread>jobs;for(int i=1;i<threads;i++)jobs.emplace_back(invoke);invoke();for(auto&t:jobs)t.join();
}
struct World {
 RTCDevice device=nullptr;RTCScene root=nullptr;
 Sun sun;vec uu,vv; vector<Lamp>lights;vector<Material>mat;
 vector<Model>models;vector<Copy>places;
 vector<vec>sky;unsigned sw=0,sh=0,ts=0;
 vector<Color8>plates;
 float colors[256];
 vec sphere[8192],disc[4096];
 vector<int>near[64*64];
 static int bin(float x){return clamp(int(floorf(x*.125f))+32,0,63);}
 static int cell(vec v){return bin(v.y)*64+bin(v.x);}
 double version=0;
 void open(const char*file,int threads){
  static_assert(sizeof(Material)==48&&sizeof(Lamp)==48&&sizeof(Sun)==28);
  std::string config="threads="+std::to_string(threads);
  device=rtcNewDevice(config.c_str());if(!device)throw std::runtime_error("No Embree device");
  version=rtcGetDeviceProperty(device,RTC_DEVICE_PROPERTY_VERSION);
  root=rtcNewScene(device);
  for(int i=0;i<256;i++){float v=i/255.f;colors[i]=v<.04045f?v/12.92f:powf((v+.055f)/1.055f,2.4f);}
  Input src(file);
  if(src.val()!=20261212)throw std::runtime_error("wrong stage");
  int nm=src.val(),ng=src.val(),np=src.val(),nl=src.val();src.read(&sun);
  uu=tangent(sun.L);vv=cross(sun.L,uu);
  sw=src.val();sh=src.val();src.array(sky,sw*sh);
  int maps=src.val();ts=src.val();src.array(plates,maps*ts*ts);src.array(mat,nm);
  for(const auto&m:mat)assert(m.texture>=-1&&m.texture<maps);
  models.resize(ng);
  for(int i=0;i<ng;i++){
   auto &m=models[i];int nv=src.val(),nt=src.val(),nc=src.val();m.id=src.val();
   src.array(m.vertices,nv);m.vertices.push_back(black);
   src.array(m.faces,nt);src.array(m.corner,nt);src.array(m.mat,nt);src.array(m.uv,nc);
   m.proto=rtcNewScene(device);
   RTCGeometry g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
   rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,m.vertices.data(),0,sizeof(vec),nv);
   rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,m.faces.data(),0,sizeof(Face),nt);
   rtcCommitGeometry(g);rtcAttachGeometryByID(m.proto,g,0);rtcReleaseGeometry(g);rtcCommitScene(m.proto);
  }
  places.resize(np);
  for(int i=0;i<np;i++){
   auto &t=places[i];t.key=src.val();src.read(t.matrix,12);src.read(&t.tint);t.init();assert(t.key<unsigned(ng));
   RTCGeometry inst=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_INSTANCE);
   rtcSetGeometryInstancedScene(inst,models[t.key].proto);rtcSetGeometryTransform(inst,0,RTC_FORMAT_FLOAT3X4_ROW_MAJOR,t.matrix);
   rtcCommitGeometry(inst);rtcAttachGeometryByID(root,inst,i);rtcReleaseGeometry(inst);
  }
  src.array(lights,nl);if(src.val()!=20261213)throw std::runtime_error("misaligned stage");
  for(int i=0;i<nl;i++){
   auto &l=lights[i];float reach=16.f+min(18.f,sqrtf(lum(l.flux))*4.f);
   for(int x=bin(l.p.x-reach);x<=bin(l.p.x+reach);x++)
    for(int y=bin(l.p.y-reach);y<=bin(l.p.y+reach);y++)near[y*64+x].push_back(i);
  }
  for(int i=0;i<8192;i++)sphere[i]=direction(2.39996323f*i,2.f*(i+.5f)/8192-1.f);
  for(int i=0;i<4096;i++){float r=sun.radius*std::sqrt((i+.5f)/4096.f);float a=i*2.39996323f;disc[i]=unit(sun.L+uu*(cosf(a)*r)+vv*(sinf(a)*r));}
  rtcCommitScene(root);if(rtcGetDeviceError(device)!=RTC_ERROR_NONE)throw std::runtime_error("acceleration structure");
 }
 ~World(){if(root)rtcReleaseScene(root);for(auto&m:models)if(m.proto)rtcReleaseScene(m.proto);if(device)rtcReleaseDevice(device);}
 vec environment(vec d)const{
  if(d.z<-.015f)return {.084f,.079f,.066f};
  float phi=atan2f(d.x,d.y),h=asinf(clamp(d.z,-1.f,1.f));
  int k=clamp(int((.5f+phi/tau)*sw),0,int(sw)-1),j=clamp(int((.25f-h/tau)*sw),0,int(sh)-1);
  vec c=sky[j*sw+k];
  return mix({.16f,.181f,.195f},c,sat((d.z+.018f)*9.81f));
 }
 Color8 albedo(const Model&m,const Material&mt,unsigned tri,float u,float v)const{
  auto r=m.corner[tri];auto a=m.uv[r.a],b=m.uv[r.b],c=m.uv[r.c];
  float s=a.x*(1.f-u-v)+b.x*u+c.x*v,t=a.y*(1.f-u-v)+b.y*u+c.y*v;
  int i=int(std::floor(s*ts))&(ts-1),j=int(std::floor(t*ts))&(ts-1);
  return plates[(mt.texture*ts+j)*ts+i];
 }
 // A new origin is used only after accepting an intersection. Cutout
 // texels skip a hit on the same ray, regardless of face orientation.
 bool trace(vec p,vec d,float range,Surface*result,float skip=.00071f,bool lamp=false)const{
  RTCRayHit r;
  r.ray={p.x,p.y,p.z,skip,d.x,d.y,d.z,0,range,~0u,0,0};
  for(int step=0;step<36;step++){
   r.hit.geomID=RTC_INVALID_GEOMETRY_ID;r.hit.instID[0]=RTC_INVALID_GEOMETRY_ID;
   rtcIntersect1(root,&r);
   if(r.hit.geomID==RTC_INVALID_GEOMETRY_ID)return false;
   const auto&inst=places[r.hit.instID[0]];const auto&m=models[inst.key];unsigned id=r.hit.primID;
   const auto&mt=mat[m.mat[id]];
   bool use=mt.opacity>.27f||mt.kind==5;
   if(lamp&&lum(mt.emission)>.097f)use=false;
   Color8 tex{255,255,255,255};
   if(use&&mt.texture>=0&&(result||mt.kind==2||mt.kind==8)){
    tex=albedo(m,mt,id,r.hit.u,r.hit.v);
    if(tex.a<82)use=false;
   }
   if(use){
    if(result){
     vec base={colors[tex.r],colors[tex.g],colors[tex.b]};
     vec tone=mt.base*mix(white,base,mt.blend)*mix(white,inst.tint,mt.tint);
     vec norm=inst.applyNormal({r.hit.Ng_x,r.hit.Ng_y,r.hit.Ng_z});
     if(dot(norm,d)>0.f)norm=-norm;
     *result={tone,norm,mt.emission,r.ray.tfar,mt.kind,mt.translucence};
    }
    return true;
   }
   r.ray.tnear=r.ray.tfar+.00081f;if(r.ray.tnear>=range)return false;r.ray.tfar=range;
  }
  return true;
 }
 float sunSample(vec p,vec dir)const{return trace(p,dir,329.f,nullptr)?.0f:1.f;}
 float sunFactor(vec p,int n,Generator&gen)const{
  int seed=gen.next();int steps=min(n,6);float sum=0;
  for(int i=0;i<steps;i++)sum+=sunSample(p,disc[(seed+1731*i)&4095]);
  if(n>steps&&(sum==0||sum==steps))return sum/steps;
  for(int i=steps;i<n;i++)sum+=sunSample(p,disc[(seed+1731*i)&4095]);
  return sum/n;
 }
 vec direct(vec origin,vec normal,Generator&g,float trans)const{
  vec d=disc[g.next()&4095];float mu=dot(normal,d);mu=mix(max(.0f,mu),max(.0f,-mu),trans);
  if(mu<=0)return black;
  return sun.irradiance*(mu*sunSample(origin,d));
 }
 // Diffuse bounce direction from a cosine-weighted hemisphere. A second
 // visible surface terminates in a low-energy diffuse environment estimate.
 vec incident(vec origin,vec d,Generator&gen)const{
  Surface a;
  if(!trace(origin,d,365.f,&a))return environment(d);
  vec p=origin+d*a.distance+a.normal*.0034f;
  vec shade=direct(p,a.normal,gen,a.trans);
  vec r=unit(a.normal+sphere[gen.next()&8191]);Surface b;
  if(trace(p,r,210.f,&b)){
   vec q=p+r*b.distance+b.normal*.002f;
   vec indirect=vec{.242f,.242f,.251f}+vec{.105f,.144f,.213f}*b.normal.z;
   indirect+=direct(q,b.normal,gen,b.trans);
   shade+=limited(b.color*indirect+b.emission,2.777f);
  }else shade+=environment(r);
  return limited(a.color*shade+a.emission,3.04f);
 }
 template<class F> void localLights(vec p,F apply)const{
  for(int id:near[cell(p)]){
   const Lamp &l=lights[id];vec delta=l.p-p;float d2=delta.len2();
   float distance=sqrtf(d2);
   if(distance>29.5f||distance<.0001f)continue;
   vec d=delta*(1.f/distance);
   float fall=1.f/(d2+.89f*l.r*l.r+.011f);
   if(l.area>0.f)fall*=max(0.f,dot(l.normal,-d));
   fall*=sat((29.f-distance)/6.f);
   if(fall*l.flux.x<.00118f)continue;
   float spacing=clamp(l.r*1.12f,.13f,6.12f);
   float range=distance-spacing;
   if(range>.021f && trace(p,d,range,nullptr,.0045f,true)){
    if(!l.internal)continue;
    fall*=.025f;
   }
   apply(d,limited(l.flux*fall,1.985f));
  }
 }
 // Irradiance represented by the six cardinal cosine lobes of an ambient
 // cube. Direct sunlight has no entry. Static practical lights do.
 void probe(vec p,vec*out,int n,unsigned seed)const{
  Generator gen(seed);vec bins[6]={};float weights[6]={};
  auto splat=[&](vec d,vec c,bool lamp){
   auto axis=[&](int k,float x){float m=abs(x);int j=x>=0?k:k+1;bins[j]+=c*m;if(!lamp)weights[j]+=m;};
   axis(0,d.x);axis(2,d.y);axis(4,d.z);
  };
  // Rotate the entire Fibonacci lattice once per point. Adjacent probes
  // are uncorrelated while each individual probe covers the sphere.
  vec axis=sphere[gen.next()&8191],a=tangent(axis),b=cross(axis,a);
  unsigned r=gen.next()&8191;
  for(int i=0;i<n;i++){
   vec v=sphere[((8192*i/n)+r)&8191];
   vec d=a*v.x+b*v.y+axis*v.z;
   vec c=incident(p,d,gen);
   splat(d,c,false);
  }
  for(int i=0;i<6;i++)bins[i]=bins[i]*(1.f/max(.001f,weights[i]));
  localLights(p,[&](vec d,vec c){splat(d,c,true);});
  for(int i=0;i<6;i++)out[i]=bins[i];
 }
 void ground(vec p,float*out,int n,int nd,unsigned seed)const{
  Generator g(seed);
  vec sum=black;float weight=0.f;
  float phi0=g.u()*tau;
  for(int i=0;i<n;i++){
   vec d=direction(phi0+float(i)*2.39996323f,sqrtf((i+g.u())/n));
   sum+=incident(p,d,g);weight+=1;
  }
  sum=sum*(1.f/max(weight,.001f));
  localLights(p,[&](vec d,vec c){sum+=c*max(.0f,d.z);});
  out[0]=sum.x;out[1]=sum.y;out[2]=sum.z;
  out[3]=sunFactor(p,nd,g);
 }
 float localOcclusion(int key,vec p,vec n,int ns,float radius,unsigned seed)const{
  const Model&m=models[key];Generator gen(seed);
  vec u=tangent(n),v=cross(n,u);
  float phase=gen.u()*tau,c=0;
  for(int i=0;i<ns;i++){
   vec d=direction(phase+float(i)*2.399963f,sqrtf((i+.5f)/ns));
   d=u*d.x+v*d.y+n*d.z;
   RTCRayHit r;
   r.ray={p.x,p.y,p.z,max(.00011f,radius*.00122f),d.x,d.y,d.z,0,radius,~0u,0,0};
   r.hit.geomID=RTC_INVALID_GEOMETRY_ID;
   rtcIntersect1(m.proto,&r);
   if(r.hit.geomID!=RTC_INVALID_GEOMETRY_ID)c+=1.f-sqrtf(sat(r.ray.tfar/radius));
  }
  return 1.f-c/ns;
 }
};
extern "C" World* bake_open(const char*file,int workers){
 try{auto w=std::make_unique<World>();w->open(file,workers);return w.release();}
 catch(std::exception&e){fprintf(stderr,"transport error %s\n",e.what());return nullptr;}
}
extern "C" void bake_close(World*w){delete w;}
extern "C" int bake_key(World*w,int key){
 for(int i=0;i<int(w->models.size());i++)if(w->models[i].id==key)return i;return -1;
}
extern "C" void bake_probe(World*w,int count,const vec*xyz,vec*out,int ns,unsigned ofs,int workers){
 parallel(count,workers,23,[&](int i){w->probe(xyz[i],out+i*6,ns,ofs+i);});
}
extern "C" void bake_floor(World*w,int count,const vec*xyz,float*out,int ns,int nd,unsigned ofs,int workers){
 parallel(count,workers,32,[&](int i){w->ground(xyz[i],out+i*4,ns,nd,ofs+i);});
}
extern "C" void bake_ambient(World*w,int key,int count,const vec*xyz,const vec*normal,float*out,int n,float dist,int workers){
 parallel(count,workers,96,[&](int i){out[i]=w->localOcclusion(key,xyz[i]+normal[i]*max(.0001f,dist*.001f),normal[i],n,dist,i);});
}
extern "C" void bake_reflect(World*w,int count,const vec*xyz,const vec*dirs,vec*out,int ns,int workers){
 parallel(count,workers,12,[&](int i){
  Generator gen(i);vec sum=black;
  for(int j=0;j<ns;j++)sum+=w->incident(xyz[i],dirs[i],gen);
  out[i]=sum*(1.f/ns);
 });
}
