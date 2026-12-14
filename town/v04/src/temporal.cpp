// Centred sample estimator for native 16-bit Cycles footage. Reject
// occlusions in both directions. Never follow a correspondence across a cut.
// Coordinates in the optical field refer to centres on the half-size grid.
#include <cstdint>
#include <cmath>
#include <algorithm>
#include <thread>
#include <vector>
#include <atomic>
using std::clamp;
using std::min;
using std::max;
struct Vec {
 float x,y;
 Vec operator+(Vec o)const{return {x+o.x,y+o.y};}
 Vec operator-(Vec o)const{return {x-o.x,y-o.y};}
 Vec operator*(float k)const{return {x*k,y*k};}
 float norm2()const{return x*x+y*y;}
};
struct Colour {
 float b,g,r;
 Colour operator+(Colour c)const{return {b+c.b,g+c.g,r+c.r};}
 Colour operator-(Colour c)const{return {b-c.b,g-c.g,r-c.r};}
 Colour operator*(float v)const{return {b*v,g*v,r*v};}
 float y()const{return .0722f*b+.7152f*g+.2126f*r;}
 float maxnorm()const{return max(fabsf(r),max(fabsf(g),fabsf(b)));}
};
struct Pixel {uint16_t b,g,r;};
inline Colour linear(Pixel a){const float f=1.f/257.f;return {a.b*f,a.g*f,a.r*f};}
inline Pixel rgb16(Colour a){
 auto q=[](float x){return (uint16_t)clamp(257.f*x+.5f,.0f,65535.f);};
 return {q(a.b),q(a.g),q(a.r)};
}
inline Vec flow(const Vec*f,int w,int h,Vec p){
 float x=clamp(.5f*p.x-.25f,.0f,w-1.001f),y=clamp(.5f*p.y-.25f,.0f,h-1.001f);
 int ix=(int)x,iy=(int)y;float u=x-ix,v=y-iy;f+=iy*w+ix;
 Vec a=f[0]+(f[1]-f[0])*u,b=f[w]+(f[w+1]-f[w])*u;return (a+(b-a)*v)*2.f;
}
inline void weight(float* k,float t){
 // Interpolating cubic. Keep real sample centres exact.
 float q=t*t,r=q*t;
 k[0]=-.625f*(t-2*q+r); k[1]=1.f-2.375f*q+1.375f*r;
 k[2]=.625f*t+1.75f*q-1.375f*r; k[3]=.625f*(r-q);
}
inline Colour filter(const Pixel*src,int w,Vec p){
 int x=(int)p.x,y=(int)p.y;
 float a[4],b[4];weight(a,p.x-x);weight(b,p.y-y);
 Colour c{0,0,0};src+=x-1+w*(y-1);
 for(int j=0;j<4;j++){
  const Pixel*r=src+j*w;
  Colour d=linear(r[0])*a[0]+linear(r[1])*a[1]+linear(r[2])*a[2]+linear(r[3])*a[3];
  c=c+d*b[j];
 }
 return c;
}
inline float sq(float x){return x*x;}
// The stack contains raw frames. There is no recurrent colour estimate and
// no motion synthesis. The centre retains all unsupported or newly visible samples.
extern "C" void integrate(Pixel*out,const Pixel**img,const Vec**next,const Vec**prev,
 int w,int h,int n,int k,int threads,float blend,float tuning,float speedCut){
 int hw=w/2,hh=h/2;std::atomic<int> begin(0);
 auto task=[&]{
 for(;;){
  int y0=begin.fetch_add(8);if(y0>=h)break;
  for(int y=y0;y<min(y0+8,h);y++)for(int x=0;x<w;x++){
   int i=y*w+x;const Pixel*src=img[k];Pixel here=src[i];
   if(x<2||y<2||x>w-3||y>h-3){out[i]=here;continue;}
   Colour c=linear(here),sum={.0f,.0f,.0f};float den=1.f;
   Colour neighbours=(linear(src[i-1])+linear(src[i+1])+linear(src[i-w])+linear(src[i+w]))*.25f;
   float edge=std::abs(c.y()-neighbours.y());
   float high=min(1.f,edge*.04f),maxchange=.125f+min(1.f,c.y()*.023f);
   for(int dir:{-1,1}){
    Vec p={(float)x,(float)y};
    float confidence=1.f;
    for(int j=k+dir;j>=0 && j<n;j+=dir){
     int off=std::abs(j-k);
     Vec motion=flow((dir==1?next[j-1]:prev[j]),hw,hh,p);
     Vec q=p+motion;
     if(q.x<1.f||q.y<1.f||q.x>=w-2||q.y>=h-2)break;
     Vec reverse=flow((dir==1?prev[j-1]:next[j]),hw,hh,q);
     float error=(motion+reverse).norm2();
     // Changes in direction and speed indicate competing layers or
     // spray. Suppress those neighbours, even if their colours agree.
     confidence*=1.f/(1.f+3.8f*error+sq(speedCut)*motion.norm2());
     if(confidence<.064f)break;
     auto delta=filter(img[j],w,q)-c;
     float L=delta.y(),color=delta.maxnorm();
     float residual=.565f*std::abs(L)+.435f*color;
     float limit=(10.6f+5.3f*maxchange+9.8f*high)*tuning;
     float f=residual/limit;
     if(f>2.15f || color>47.f) break;
     float consistency=1.f/(1.f+sq(sq(f)));
     float strength=confidence*consistency*(off==1?.954f:off==2?.772f:.456f)*blend;
     sum=sum+delta*strength;den+=strength;p=q;
    }
   }
   out[i]=rgb16(c+sum*(1.f/den));
  }
 }
 };
 std::vector<std::thread> jobs;
 for(int i=1;i<threads;i++)jobs.emplace_back(task);
 task();for(auto& worker:jobs)worker.join();
}
