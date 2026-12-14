// Narrow contact pass for dressed horizontal surfaces. The local diffuse
// field is supplied by the district, so distant objects cast no extra shade.
#include <embree4/rtcore.h>
#include <algorithm>
#include <atomic>
#include <cmath>
#include <thread>
#include <vector>
#include <cstdint>
struct P { float x,y,z; };
extern "C" int contact(int nv,P *v,int nt,uint32_t *t,int np,P *pos,float *out,int ns,int workers){
 auto device=rtcNewDevice("threads=4"); if(!device)return -1;
 auto scene=rtcNewScene(device);
 auto g=rtcNewGeometry(device,RTC_GEOMETRY_TYPE_TRIANGLE);
 rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_VERTEX,0,RTC_FORMAT_FLOAT3,v,0,sizeof(P),nv);
 rtcSetSharedGeometryBuffer(g,RTC_BUFFER_TYPE_INDEX,0,RTC_FORMAT_UINT3,t,0,12,nt);
 rtcCommitGeometry(g);rtcAttachGeometry(scene,g);rtcReleaseGeometry(g);
 rtcCommitScene(scene);
 if(rtcGetDeviceError(device)!=RTC_ERROR_NONE){
  rtcReleaseScene(scene);rtcReleaseDevice(device);return -2;
 }
 std::vector<P> dir(ns);
 for(int i=0;i<ns;i++) {
  float phi=i*2.39996323f,z=sqrtf((i+.5f)/ns),r=sqrtf(std::max(0.f,1-z*z));
  dir[i]={r*cosf(phi),r*sinf(phi),z};
 }
 std::atomic_int index(0);
 auto work=[&](){
   for(;;){
    int start=index.fetch_add(64);if(start>=np)break;
    for(int i=start;i<std::min(np,start+64);i++){
     auto p=pos[i];
     auto seed=uint32_t(i)*2654435769u;
     float phi=6.2831853f*(seed/4294967296.f),a=cosf(phi),b=sinf(phi),shade=0.f;
     for(const auto &d:dir){
       RTCRayHit ray{};
       ray.ray={p.x,p.y,p.z,.00004f,a*d.x-b*d.y,b*d.x+a*d.y,d.z,0,.337f,~0u,0,0};
       ray.hit.geomID=RTC_INVALID_GEOMETRY_ID;
       rtcIntersect1(scene,&ray);
       if(ray.hit.geomID!=RTC_INVALID_GEOMETRY_ID){
         float f=ray.ray.tfar/.337f;
         shade+=(1-f)*(1-f)/(1+1.19f*f);
       }
     }
     out[i]=shade/ns;
    }
   }
 };
 std::vector<std::thread> pool;
 for(int j=1;j<workers;j++)pool.emplace_back(work);
 work();for(auto& w:pool)w.join();
 int err=rtcGetDeviceError(device);
 rtcReleaseScene(scene);rtcReleaseDevice(device);return err;
}
