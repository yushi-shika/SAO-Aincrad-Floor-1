// Conservative occlusion for the walk. A convex cone behind an opaque
// panel contains only points hidden from *every* position of the eye in
// its tile. A box is rejected only when its complete volume is covered.
// This runs at build time. The client reads one bit per candidate.
#include <algorithm>
#include <array>
#include <atomic>
#include <cmath>
#include <cstdint>
#include <thread>
#include <vector>

namespace {
constexpr double pi=3.14159265358979323846;
constexpr int bins=144;
struct Box { double x,y,z,rx,ry,rz; };
struct Panel { double x,y,ex,ey,bottom,top; };
struct Face {
    double x,y,z,d;
    double eval(const Box& b) const { return b.x*x+b.y*y+b.z*z+d; }
    double radius(const Box& b) const {
        return std::abs(x)*b.rx+std::abs(y)*b.ry+std::abs(z)*b.rz;
    }
};
struct Cone {
    std::array<Face,5> sides;
    double lo,hi;
    bool behind(const Box& b) const {
        for (auto& f:sides) if(f.eval(b)<0.)return false;
        return true;
    }
    bool contains(const Box& b) const {
        for (auto& f:sides) if(f.eval(b)<f.radius(b))return false;
        return true;
    }
    bool init(const Panel& v,const Box& b) {
        double dx=v.ex-v.x,dy=v.ey-v.y,L=std::hypot(dx,dy);
        dx/=L;dy/=L;
        double nx=-dy,ny=dx;
        double d=nx*(b.x-v.x)+ny*(b.y-v.y);
        if(d<0.) { nx=-nx;ny=-ny;d=-d; }
        double reach=std::abs(nx)*b.rx+std::abs(ny)*b.ry;
        // Do not use a panel within the near clipping plane, or a
        // distant one whose parent building might be outside draw range.
        if(d<=reach+.49 || std::hypot(v.x-b.x,v.y-b.y)+L>389.)return false;
        double h=-1e10,r=h,w=h,u=h;
        for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2){
            double a=b.x+i*b.rx-v.x, c=b.y+j*b.ry-v.y;
            double t=1./(a*nx+c*ny),along=a*dx+c*dy;
            h=std::max(h,-along*t);
            r=std::max(r,(along-L)*t);
            w=std::max(w,(v.bottom-b.z+b.rz)*t);
            u=std::max(u,(b.z+b.rz-v.top)*t);
        }
        // In panel space D is distance *behind* the wall. Bounds on the
        // hitting point follow by multiplying by the positive eye depth.
        auto relative=[&](double x,double y,double z,double off) {
            return Face{x,y,z,off-x*v.x-y*v.y-.006};
        };
        sides[0]=relative(-nx,-ny,0.,-.027);
        sides[1]=relative(dx+h*nx,dy+h*ny,0.,0.);
        sides[2]=relative(-dx+r*nx,-dy+r*ny,0.,L);
        sides[3]=relative(w*nx,w*ny,1.,-v.bottom);
        sides[4]=relative(u*nx,u*ny,-1.,v.top);
        lo=std::atan2(v.y-b.y,v.x-b.x);
        hi=std::atan2(v.ey-b.y,v.ex-b.x);
        if(hi<lo)std::swap(hi,lo);
        if(hi-lo>pi) { std::swap(hi,lo);hi+=2*pi; }
        return true;
    }
};
int angle(double v) { return int((v+pi)*(bins/(2.*pi))); }
struct Slice {
    Box eye;
    std::vector<Cone> cones;
    std::array<std::vector<const Cone*>,bins> buckets;
    explicit Slice(int count):cones(count){
        for(auto& b:buckets)b.reserve(96);
    }
    void reset(const Box& camera,const Panel* start,int count){
        eye=camera;
        for(auto& bucket:buckets)bucket.clear();
        for(int j=0;j<count;j++) {
            auto& c=cones[j];
            if(!c.init(start[j],eye))continue;
            for(int i=angle(c.lo);i<=angle(c.hi);i++)buckets[i%bins].push_back(&c);
        }
    }
    bool blocked(const Box& b,int level) const {
        bool hiddenCenter=false;
        const int bin=angle(std::atan2(b.y-eye.y,b.x-eye.x))%bins;
        for(const auto* c:buckets[bin]){
            if(!c->behind(b))continue;
            if(c->contains(b))return true;
            hiddenCenter=true;
        }
        if(!hiddenCenter || level<=0)return false;
        // Cover a large building by smaller boxes when, for example, its
        // lower and upper storeys hide behind different walls.
        Box l=b,r=b;
        if(b.rz>=std::max(b.rx,b.ry)) {
            l.rz=r.rz=b.rz*.5;l.z-=l.rz;r.z+=r.rz;
        } else if(b.rx>=b.ry) {
            l.rx=r.rx=b.rx*.5;l.x-=l.rx;r.x+=r.rx;
        } else {
            l.ry=r.ry=b.ry*.5;l.y-=l.ry;r.y+=r.ry;
        }
        return blocked(l,level-1)&&blocked(r,level-1);
    }
};
} // namespace
extern "C" void views(int nthreads,int depth,int nw,const Panel* panels,int nc,
                      const Box* eyes,int nt,const Box* targets,uint8_t* masks){
    std::atomic<int> next{0};
    auto worker=[&]{
        Slice s(nw);
        for(;;){
            int k=next.fetch_add(1);
            if(k>=nc)return;
            auto p=masks+k*((nt+7)/8);
            s.reset(eyes[k],panels,nw);
            for(int j=0;j<nt;j++){
                auto& b=targets[j];
                double dx=b.x-s.eye.x,dy=b.y-s.eye.y;
                if(dx*dx+dy*dy<81.)continue;
                if(s.blocked(b,depth))p[j>>3]|=uint8_t(1u<<(j&7));
            }
        }
    };
    std::vector<std::thread> pool;
    for(int i=0;i<nthreads;i++)pool.emplace_back(worker);
    for(auto& t:pool)t.join();
}

