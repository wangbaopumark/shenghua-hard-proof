// Included within Ledger. The GPU result is checked as an integer certificate.
// Read four attack layers only. The verifier does not depend on the wave schedule.
void verify(gpu::GP out,int tight,int ruby){
    const int stride=18*mag*3*nl*NR;
    array<vector<Price4>,4> layer;
    for(auto&v:layer)v.resize(stride);
    const int bad=10000;
    const Price4 vacant={bad,bad,bad,bad};
    long long checked=0;double start=gpu::now();
    for(int a=hi-1;a>=0;a--){
       auto &here=layer[a%4];
       gpu::fetch(here.data(),out+8ull*stride*a,8ull*stride);
       for(int d=0;d<18;d++)for(int i=0;i<mag;i++)for(int j=0;j<3;j++)for(int mode=0;mode<nl;mode++){
        const int profile=key(a,d,i,j,mode);
        auto &fee=fees[profile];
        for(int x=0;x<5;x++)for(int c=0;c<4;c++)for(int h=0;h<2;h++)for(int t=0;t<3;t++)for(int w=0;w<4;w++)for(int g=0;g<8;g++)for(int n=0;n<4;n++){
          int r=((x*4+c)*192+g+8*w+32*t+96*h)*4+n;
          Price4 ref=here[(profile*NR+r)%stride];
          int initial=bad;
          if(j==2&&c==0)initial=min(bad,fee.terminal+400*(2*(h+x+t)+n+g+3*w));
          auto fetch=[&](int a2,int d2,int i2,int j2,int mode2,int raw)->Price4{
            if(a2>=hi||i2>=mag)return vacant;
            int pos=key(0,min(17,d2),i2,j2,mode2)*NR+raw;
            return layer[a2%4][pos];
          };
          if(mode%2)initial=min(initial,(tight?400:200)+fetch(a,d,i,j,mode-1,r).b);
          int z[4]={initial,initial,initial,initial};
          if(!fee.valid||((mode&4)&&h==0)){fill(z,z+4,bad);}
          else{
           if(ruby&&i+1<mag){
              auto v=fetch(a,d,i+1,j,mode,r);
              z[0]=min(z[0],int(v.b));z[1]=min(z[1],int(v.r));
              z[2]=min(z[2],int(v.u));z[3]=min(z[3],int(v.v));
           }
           
if(j<2&&!(j==1&&tight&&bmin==2*imax+3&&(mode&1))){
             auto v=fetch(a,d,i,j+1,mode,r);
             z[0]=min(z[0],int(v.b));z[1]=min(z[1],int(v.r));
             z[2]=min(z[2],int(v.u));z[3]=min(z[3],int(v.v));
           }
           for(int enemy=G;enemy<=D;enemy++){
             int amt=(t==2?fee.blue:fee.pay)[enemy-G],nb=mode,r2=r;
             switch(enemy){
               case G:if(!g)continue;nb&=~4;r2-=4;break;
               case R:case B:break;
               case X:if(!x)continue;r2-=3072;break;
               case Z:if(flavor!=2||j==2)nb&=~2;break;
               case W:if(!w)continue;r2-=32;break;
               case H:if(!h)continue;r2-=384;nb&=~4;break;
               case C:if(!c)continue;r2-=768;nb&=~1;if(mode&1)amt=min(amt,(tight==1?100:50)+(t==2?fees[profile-1].blue:fees[profile-1].pay)[C-G]);break;
               case T:if(!t)continue;r2-=128;break;
               case D:if(!n)continue;r2--;break;
             }
             if(amt>=2500)continue;
             int add=enemy==C?0:c==0?0:c==1?20:c==2?30:35;
             const int pts=reward[enemy];
             int u[4]={bad,bad,bad,bad};
             for(int option=0;option<=(ruby?1:2);option++){
                 if(option==1&&d==17&&r2==r&&nb==mode)continue;
                 auto v=fetch(a+(option==0?pts:0),d+(option==1?pts:0),i+(option==2?pts:0),j,nb,r2);
                 u[0]=min(u[0],int(v.b));u[1]=min(u[1],int(v.r));
                 u[2]=min(u[2],int(v.u));u[3]=min(u[3],int(v.v));
             }
             auto v=(r2!=r||nb!=mode)?fetch(a,d,i,j,nb,r2):vacant;
             int q[4]={v.b,v.r,v.u,v.v};
             int hp=q[pts==1?2:3];
             for(int mark=0;mark<4;mark++){
                int ask=amt;
                if(enemy==X){
                  if(mark==1)ask=ceilx(amt);
                  if(mark==2)ask=max(amt,100);
                  if(mark==3)ask=max(amt,200);
                  int aft=min(u[1],hp)+add;
                  if(c==0&&aft<4*LIM)while((aft%100)!=4*((LIM+1)%25))aft++;
                  z[mark]=min(z[mark],4*ask+aft);
                }else{
                  int improve=4*amt+u[0],life=4*amt+hp;
                  if(enemy!=C&&mark){
                    improve=max(improve,u[mark]);
                    life=max(life,q[mark]);
                  }
                  z[mark]=min(z[mark],add+min(improve,life));
                }
             }
           }
          }
          for(int &p:z)if(p>LIM*4)p=bad;
          if(ref.b!=z[0]||ref.r!=z[1]||ref.u!=z[2]||ref.v!=z[3]){
            printf("ledger mismatch at a%d d%d i%d j%d mode%d row%d GPU %d %d %d %d CPU %d %d %d %d\n",a,d,i,j,mode,r,ref.b,ref.r,ref.u,ref.v,z[0],z[1],z[2],z[3]);
            fflush(stdout);exit(51);
          }
          checked+=4;
        }
       }
       if(a%4==0)printf("CPU attack layer %d elapsed %.2f\n",a,gpu::now()-start),fflush(stdout);
    }
    printf("PASS ledger recurrence %lld values %.3fs\n",checked,gpu::now()-start);fflush(stdout);
}
