// Optional offline texture maker. Build with: c++ -O3 artwork.cpp -l:libwebp.so.7 -o artwork
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <random>
#include <vector>
using namespace std;
extern "C" size_t WebPEncodeRGB(const uint8_t*, int, int, int, float, uint8_t**);
extern "C" void WebPFree(void*);
struct RGB {
    double r,g,b;
    RGB operator+(RGB c) const { return {r+c.r,g+c.g,b+c.b}; }
    RGB operator*(double a) const { return {r*a,g*a,b*a}; }
};
mt19937 engine(7671);
double rnd() { return engine()/4294967296.; }
double grid[512][512];
double mix(double x,double y,double f) { return x+f*(y-x); }
double sq(double x) { return x*x; }
double bell(double x) { return exp(-x*x); }
double s(double t) { t=clamp(t,0.,1.); return t*t*(3-2*t); }
double noise(double x, double y) {
    int i=floor(x), j=floor(y);
    double u=s(x-i), v=s(y-j);
    auto g=[](int i,int j){return grid[i&511][j&511];};
    return mix(mix(g(i,j),g(i+1,j),u),mix(g(i,j+1),g(i+1,j+1),u),v);
}
double fbm(double x, double y, int n=7, double decay=.64) {
    double v=0,a=1;
    for(int i=0;i<n;i++) {
        v+=a*noise(x,y);
        double q=1.73*x+1.07*y+12.7;
        y=1.73*y-1.07*x+3.5; x=q; a*=decay;
    }
    return v;
}
void write(const char* file, int w,int h, const vector<RGB>& pixels, float quality) {
    vector<uint8_t> data;
    for(auto c:pixels) for(double x:{c.r,c.g,c.b})
        data.push_back(clamp(x+.5,0.,255.));
    uint8_t* bytes=nullptr;
    size_t n=WebPEncodeRGB(data.data(),w,h,3*w,quality,&bytes);
    FILE* f=fopen(file,"wb");
    if(!n || !f || fwrite(bytes,1,n,f)!=n) exit(1);
    fclose(f);
    WebPFree(bytes);
}
void galaxy(int N) {
    vector<RGB> pixels(N*N);
    for(int j=0;j<N;j++) for(int i=0;i<N;i++) {
        double x=(2.*i-N)/N,y=(N-2.*j)/N,r=hypot(x,y),a=atan2(y,x);
        if(r>1)continue;
        double taper=s((1-r)*3.5);
        double swirl=a-3.95*log(r+.113)-.26;
        double u=cos(swirl)*r,v=sin(swirl)*r;
        double n=fbm(10*x,10*y,8,.7), w=fbm(32*x+7,32*y-9,7,.69);
        double h=fbm(23*u,23*v,7,.7);
        double p=swirl+.14*fbm(6*x,6*y)+.072*h;
        double l=sin(p), m=cos(p+.28+.3*cos(a*3+r*20));
        double fade=s((r-.04)*5);
        double lane=bell(l*2.7)+.65*bell(m*3.1)*(.75+.32*noise(u*10,v*10));
        double fine=bell(l*6.3)+.64*bell(m*6.8);
        double density=(.24+lane+.46*fine)*exp(.55*n+.37*w+.17*h);
        double arm=density*fade*exp(-2.8*r)*taper;
        double dust=(bell(sin(p+.43)*3.9)+.65*bell(cos(p+.69)*4.6)+.18)
                       *exp(.68*fbm(47*u,47*v)+.38*w)*s((r-.02)*15);
        double light=exp(-dust*1.15);
        double core=exp(-r*11)*(1+.14*n);
        RGB c=RGB{122,112,167}*(exp(-4.7*r)*taper)+RGB{290,165,84}*core;
        c=c*(.25+.75*light)+RGB{230,161,89}*(exp(-r*19)*(.4+.6*light));
        RGB cold=RGB{108,120,218}+RGB{76,24,-4}*(.56+.4*fbm(4*x,4*y,4))+
                 RGB{-11,52,63}*s(w*.5+.55);
        c=c+cold*(arm*(.48+.72*light));
        double clouds=arm*s((fbm(x*53+28,y*53,6)-.38)*1.5);
        c=c+RGB{129,36,78}*clouds;
        double grain=(rnd()+rnd()+rnd()-1.5)*.32;
        c=c*(1+grain*fade);
        double stars=pow(rnd(),10)*arm*2.8;
        c=c+RGB{184,202,247}*stars;
        c=c+RGB{600,425,260}*bell(r/.046);
        pixels[j*N+i]=c;
    }
    // Compact associations and the pink hydrogen knots along the arms.
    for(int k=0;k<N*3;k++) {
        double r=.105+rnd()*.76,a=3.95*log(r+.113)+.26+(k%4)*(M_PI*.5)
            +(rnd()+rnd()+rnd()-1.5)*.57;
        if(k%2 && rnd()<.57) continue;
        double x=N*(.5+.5*r*cos(a)), y=N*(.5-.5*r*sin(a));
        double width=1+N*.0036*pow(rnd(),5);
        RGB color=(rnd()<.16?RGB{255,52,113}:RGB{106,163,255})*((.4+rnd())*(1-r));
        int R=ceil(3*width);
        for(int j=-R;j<=R;j++) for(int i=-R;i<=R;i++) {
            double d=(i*i+j*j)/sq(width);
            auto &c=pixels[(int(y)+j)*N+int(x)+i];
            c=c+color*((.18*exp(-.32*d)+.54*exp(-d*2))*(.42+rnd()));
        }
    }
    for(auto &c:pixels) {
        auto tone=[](double x) {return 255*(1-exp(-x/241));};
        c={tone(c.r),tone(c.g),tone(c.b)};
    }
    write("spiral.webp",N,N,pixels,94);
}
RGB blend(RGB a, RGB b, double t) { return a*(1-t)+b*t; }
RGB iris(double x,double y) {
    double r=hypot(x,y),a=atan2(y,x);
    double rough=fbm(12*x,12*y,6);
    double twist=a+.023*rough+.005*fbm(53*x,53*y,5);
    double q=twist*98;
    double fiber=fbm(q,6*r,6,.72);
    double deep=fbm(a*39+rough*.35,4*r);
    double rings=fbm(r*62,twist*7,5);
    double edge=.505+.037*fbm(17*a,5)+.028*deep;
    double gold=s((edge-r)*13+.46+.26*fiber);
    double web=bell((r-edge)*30);
    double cracks=pow(s((deep+.36)*.65),2)*s((r-edge)*12);
    RGB base=blend({53,127,145},{169,108,38},gold);
    base=base+RGB{22,49,26}*(fbm(11*a,r*4,5)*.62+.45);
    base=base*(.84+.32*fiber+.17*rough+.11*deep-.53*cracks+.14*rings*s((r-.64)*6));
    base=base+RGB{89,94,68}*(pow(s(.55*fbm(q*2.7,r*12,6)+.15),3)+web*.6);
    base=base+RGB{64,40,23}*bell((r-.38)*20);
    base=base*(1-.82*s((r-.82+.023*rough)*7))*(1-.8*s((.37-r)*23));
    return blend({4,7,11},base,s((r-.314+.003*rough)*170));
}
double lid(double x, bool top) {
    double h=max(0.,1-sq(x/1.15));
    return -.055-.047*x+(top?(.476+.044*x)*pow(h,.89):(-.36-.016*x)*pow(h,.79));
}
void eye(int N) {
    int H=N/2;
    vector<RGB> pixels(N*H);
    double d=N/5.;
    for(int j=0;j<H;j++) for(int i=0;i<N;i++) {
        double x=(i-N/2)/d,y=(H/2-j)/d;
        double r=hypot(x,y),u=lid(x,true)-y,l=y-lid(x,false),h=min(u,l);
        double pores=fbm(88*x,94*y,4,.76);
        double n=fbm(x*7,y*8);
        double noise=n*.045+.059*pores+.054*(rnd()-.5);
        double fold=u+.179-.05*x+.018*n;
        double socket=s((1.35-abs(x))/.35);
        double shade=.99-.15*x-.25*bell((r-.65)*2.1)+socket*(
            -.28*bell(fold*41)-.22*bell(fold*14)+.12*bell((fold-.07)*21)
            -.14*bell((l+.115+.009*n)*56)-.17*bell((l+.196+.01*n)*22)
            -.44*bell((u+.017)*38)-.15*bell((u+.018)*13)+.15*bell((l+.043)*40));
        double brow=y-.934+.155*sq(x+.15)+.059*n;
        shade-=.6*bell(brow*9)*s(1.7-abs(x)*1.42);
        RGB c=RGB{219,147,108}*(shade+noise)+RGB{26,-22,-17}*(socket*bell(h*10));
        if(h>-.025 && abs(x)<1.17) {
            double edge=1.15-abs(x);
            RGB sclera=RGB{222,222,215}*(1-.21*sq(x)+.023*n+.012*pores);
            sclera=blend(sclera,{175,76,67},s((x-.84)*4+.1*n)+.22*bell(h*12));
            double v=fbm(22*x,40*y);
            sclera=sclera+RGB{7,-31,-27}*(bell(v*9)*s((abs(x)-.42)*2.6));
            if(r<.53) sclera=blend(sclera,iris(x/.49,y/.49),s((.51-r)*42+n*.12));
            sclera=sclera*(1-.47*bell(u*5)-.45*bell(u*25)-.22*bell(l*25));
            double hx=x+.202,hy=y-.165;
            double reflection=s((.135-abs(hx+hy*.23))*150)*s((.076-abs(hy-.18*hx+.6*hx*hx))*160);
            reflection*=s((abs(hx+.028+hy*.23)-.006)*230)*s((abs(hx-.07+hy*.23)-.006)*230);
            double shine=.21*bell((y-.24+sq(x)*.45)*4.4)*bell((x+.2)*1.8)
                        +.72*reflection+.96*bell(hypot(x+.057,y-.124)*60)
                        +.45*bell((l-.008+.001*n)*300)*s(pores+.42);
            sclera=blend(sclera,{231,250,255},min(1.,shine));
            c=blend(c,sclera,s(h*100+.52)*s(edge*100));
        }
        pixels[j*N+i]=c;
    }
    for(int k=0;k<700;k++) {
        bool top=k<290, brow=k>=460;
        double start=(rnd()-.5)*(brow?2.48:2.19);
        double base=brow?.9-.14*sq(start+.15)+.112*(rnd()-.5):lid(start,top);
        double length=(brow?.18:top?.29:.126)*(.46+rnd()*.72)*(1-.29*start);
        double dx=(brow?-1:start-.36)+(rnd()-.5)*.74;
        double width=(.002+rnd()*.006)*(top?1:.57)*d;
        double opacity=(.48+.49*rnd())*(top?1:.38);
        for(double t=0;t<1;t+=.003) {
            double x=start+length*(dx*t-.19*t*t);
            double y=base+(top?1:-1)*(.019+length*(.38*t+.42*t*t));
            if(brow)y=base+length*(1.4*t-1.15*t*t+start*t*.4);
            int px=N/2+x*d,py=H/2-y*d;
            double w=width*(1-t*t);
            for(int j=-ceil(w);j<=ceil(w);j++) for(int i=-ceil(w);i<=ceil(w);i++) {
                if(px+i<0||px+i>=N||py+j<0||py+j>=H)continue;
                auto &c=pixels[(py+j)*N+px+i];
                c=blend(c,{29,16,16},.19*opacity*s(w+.5-hypot(i,j)));
            }
        }
    }
    write("eye.webp",N,H,pixels,96);
}
int main(int argc, char**) {
    for(auto &row:grid) for(auto &x:row) x=rnd()*2-1;
    if(argc>1) eye(3840);
    else galaxy(3072);
}
