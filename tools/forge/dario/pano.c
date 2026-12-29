// Cloth: position based dynamics, one thread of the needle at a time.
#include <math.h>
typedef float f;
static f sd(const f*g,const int*n,const f*lo,f h,const f*p,f*nr){
  f q[3];int i[3];for(int k=0;k<3;k++){q[k]=(p[k]-lo[k])/h;if(q[k]<0)q[k]=0;if(q[k]>n[k]-1.001f)q[k]=n[k]-1.001f;i[k]=(int)q[k];q[k]-=i[k];}
  f c[2][2][2];for(int a=0;a<2;a++)for(int b=0;b<2;b++)for(int d=0;d<2;d++)c[a][b][d]=g[((long)(i[0]+a)*n[1]+(i[1]+b))*n[2]+i[2]+d];
  f x=q[0],y=q[1],z=q[2];
#define M(a,b,t) ((a)+((b)-(a))*(t))
  f v00=M(c[0][0][0],c[0][0][1],z),v01=M(c[0][1][0],c[0][1][1],z),v10=M(c[1][0][0],c[1][0][1],z),v11=M(c[1][1][0],c[1][1][1],z);
  f w0=M(v00,v01,y),w1=M(v10,v11,y);nr[0]=(w1-w0)/h;nr[1]=M(v01-v00,v11-v10,x)/h;
  nr[2]=M(M(c[0][0][1]-c[0][0][0],c[0][1][1]-c[0][1][0],y),M(c[1][0][1]-c[1][0][0],c[1][1][1]-c[1][1][0],y),x)/h;
  f l=sqrtf(nr[0]*nr[0]+nr[1]*nr[1]+nr[2]*nr[2])+1e-6f;for(int k=0;k<3;k++)nr[k]/=l;return M(w0,w1,x);}
// X points, w how freely they move, C pairs with rest length L and stiffness K (0..1), Kp: stiffness against being pressed together
void sew(f*X,f*V,const f*w,int n,const int*C,const f*L,const f*K,const f*Kp,int m,const f*g,const int*gn,const f*lo,f h,f gap,f fric,int steps,int its,f dt,f grav,f damp,f*O,const f*Q,const f*G){
  for(int s=0;s<steps;s++){
    for(int i=0;i<n;i++){f*x=X+3*i,*v=V+3*i,*o=O+3*i;for(int k=0;k<3;k++)o[k]=x[k];if(w[i]>0){v[1]-=grav*dt*w[i];for(int k=0;k<3;k++){v[k]*=damp;x[k]+=v[k]*dt;x[k]+=(Q[3*i+k]-x[k])*G[i];}}}
    for(int t=0;t<its;t++){
      for(int j0=0;j0<m;j0++){int j=(t&1)?m-1-j0:j0;int a=C[2*j],b=C[2*j+1];f wa=w[a],wb=w[b],ws=wa+wb;if(ws<=0)continue;f*p=X+3*a,*q=X+3*b;f d0=q[0]-p[0],d1=q[1]-p[1],d2=q[2]-p[2];f l=sqrtf(d0*d0+d1*d1+d2*d2)+1e-9f;f c=(l-L[j])/l*(l>L[j]?K[j]:Kp[j])/ws;
        p[0]+=wa*c*d0;p[1]+=wa*c*d1;p[2]+=wa*c*d2;q[0]-=wb*c*d0;q[1]-=wb*c*d1;q[2]-=wb*c*d2;}
      for(int i=0;i<n;i++)if(w[i]>0){f*x=X+3*i,nr[3];f d=sd(g,gn,lo,h,x,nr);if(d<gap){f e=gap-d;for(int k=0;k<3;k++)x[k]+=nr[k]*e;f*o=O+3*i;f t_[3],dn=0;for(int k=0;k<3;k++)dn+=(x[k]-o[k])*nr[k];for(int k=0;k<3;k++){t_[k]=x[k]-o[k]-dn*nr[k];x[k]-=t_[k]*fric;}}}
    }
    for(int i=0;i<n;i++)for(int k=0;k<3;k++)V[3*i+k]=(X[3*i+k]-O[3*i+k])/dt;
  }}
