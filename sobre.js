{
/* =========================================================
   Sobre blanco con sello dorado: entrada animada de la invitación.
   Para otra pareja solo se cambia este bloque.
   ========================================================= */
const CONFIG={
  inicial:'J&Y',              // iniciales grabadas en el sello
  nombres:'Juan & Yerianny', fecha:'31 · 12 · 2027',
  papel:[1.030,0.885,0.790],  // color del sobre (RGB lineal, 0 a 1)
  forro:[0.560,0.440,0.270],  // color por dentro
  lacre:[0.60,0.38,0.13],     // color del sello al partirse
  piezas:'./sobre/'          // carpeta con las piezas del diseño
};
const $=i=>document.getElementById(i),esc=$('introVideo'),cv=$('sobreLienzo');
const avisa=n=>esc.dispatchEvent(new CustomEvent(n));
const gl=cv.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'high-performance'});
const FL=48,TOP=1.045,PUNTA=-.028,SOLAPA=.092,YS=.022;

/* ---------- sombreado común ---------- */
const CAB=`#version 300 es
precision highp float;precision highp sampler2D;
uniform float uT,uAsp,uEW;uniform vec3 uCam;
vec4 cam(vec3 p){return vec4((p.x-uCam.x)/uAsp,p.y-uCam.y,0.,(uCam.z-p.z)/4.);}
`;
const LUZ=`
uniform vec2 uLuz;uniform float uDentro;uniform sampler2D uPap;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float rui(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return rui(p)*.5+rui(p*2.1+7.)*.28+rui(p*4.3+3.)*.22;}
vec3 sal(vec3 x){x=clamp(x*(2.51*x+.03)/(x*(2.43*x+.59)+.14),0.,1.);return pow(x,vec3(1./2.2));}
vec3 lz(){return normalize(vec3(-.95+uLuz.x,.95+uLuz.y,.95));}
float suave(float x){return sqrt(x*x+.0006);}
// pan de oro: reflejo amplio con grano muy fino
vec3 oro(vec3 N,vec2 p){float gr=texture(uPap,p*2.6).r-.5;N=normalize(N+vec3(gr,-gr,0.)*.10);
  vec3 R=reflect(vec3((p-uCam.xy)*.30,-1.),N);float a=R.x*1.6+R.y*1.2-uLuz.x*2.6-uLuz.y*1.3;
  float b=smoothstep(.2,1.,sin(a*3.4+.6)*.5+.5),c=smoothstep(.80,1.,sin(a*3.4+.6)*.5+.5);
  return mix(vec3(.17,.066,.014),vec3(.74,.39,.115),.18+.72*b)+vec3(1.,.80,.48)*c*.62;}
// luz de ventana entre hojas: manchas suaves que se mueven apenas
float ventana(vec2 e){vec2 q=mat2(.80,-.60,.60,.80)*e;float a=fbm(q*vec2(1.5,3.6)+vec2(uT*.035,-uT*.02)+3.);return mix(.70,1.12,smoothstep(.30,.66,a));}
float tex1(vec2 e){return texture(uPap,e*1.15).r;}
vec3 grano(vec2 e,float f){const float q=.0011;float a=texture(uPap,(e-vec2(q,0))*1.15).r-texture(uPap,(e+vec2(q,0))*1.15).r,b=texture(uPap,(e-vec2(0,q))*1.15).r-texture(uPap,(e+vec2(0,q))*1.15).r;return vec3(a,b,0.)*f;}
// papel de algodón: difuso, casi sin brillo, con fibras y manchas leves
vec3 papel(vec3 alb,vec3 N,vec2 e,float ao){vec3 L=lz();float d=clamp((dot(N,L)+.12)/1.12,0.,1.);vec4 t=texture(uPap,e*1.15);
  alb*=.93+.14*fbm(e*3.1+11.);alb*=mix(vec3(.86,.83,.83),vec3(1.10,1.11,1.11),t.r);alb=mix(alb,alb*1.5+.05,t.g*.40);alb*=1.-t.b*.32;
  vec3 c=alb*(vec3(.155,.14,.175)+vec3(1.30,1.19,1.07)*d*ventana(e))*ao;
  float r=pow(1.-clamp(N.z,0.,1.),3.);return c+alb*r*.25*ao;}
`;
const GEO=`
uniform float uAlza[4]; // cuánto se ha levantado cada solapa: arriba, abajo, izq., der.
float irr(vec2 e){return (rui(e*60.)-.5)*.0007;}
float dArr(vec2 e){float k=(.812-(${PUNTA}))/uAsp;return (e.y-(${PUNTA})-k*suave(e.x))/sqrt(1.+k*k)+irr(e);}
float dAba(vec2 e){float k=(${SOLAPA}+.845)/uAsp;return (${SOLAPA}-k*suave(e.x)-e.y)/sqrt(1.+k*k)+irr(e+3.);}
float dLad(vec2 e){float y=e.y-.026,k=(uAsp+.09)/(y>0.?.805:.90);return (.09-k*suave(y)-e.x)/sqrt(1.+k*k)+irr(e+5.);}
uniform sampler2D uRel;
vec2 uvE(vec2 e){return vec2(e.x/uEW,-e.y/${TOP})*.5+.5;}
uniform sampler2D uTile,uFilo;
vec3 fin(vec3 c){vec3 h=.72+.28*(1.-exp(-(c-.72)/.28));return pow(clamp(mix(c,h,step(.72,c)),0.,1.),vec3(1./2.2));}
// cara del sobre: el papel y las flores del diseño, con luz que cambia al doblarse
vec3 cara(vec3 col,vec3 N,vec2 e,float ao,float fl){vec3 t=(texture(uTile,e*1.8).rgb-.5)*.667;float f=(texture(uPap,e*2.1).r-.5)*.10;
  float rl=(texture(uRel,uvE(e)).r-.5)*.8*fl;vec3 L=lz();float lf=clamp((dot(N,L)+.42)/(L.z+.42),.30,1.22);
  return col*pow(max(1.+t*.62+f*.7+rl*1.22,0.),vec3(2.2))*lf*mix(.965,1.02,smoothstep(.70,1.12,ventana(e)))*pow(vec3(ao),vec3(.86,1.02,1.16));}
// filo: el cordón de oro del diseño, siguiendo la orilla
vec3 filo(vec2 e,float d,int cual){float k=cual==0?(.812-(${PUNTA}))/uAsp:(${SOLAPA}+.845)/uAsp;float a=cual>1?abs(e.y-.026)*1.12:(uAsp-abs(e.x))*sqrt(1.+k*k);
  float u=abs(fract(a/1.32+.5)*2.-1.);float fila=cual>1?(e.y>.026?0.:2.)+(cual==3?1.:0.):(cual==0?0.:2.)+(e.x>0.?1.:0.);
  vec3 c=pow(texture(uFilo,vec2(mix(.01,.99,1.-u),(fila*32.+6.+19.*clamp(d/.0120,0.,1.))/128.)).rgb,vec3(2.2));
  float b=smoothstep(.55,1.,sin((e.x*1.3+e.y)*4.6-uLuz.x*9.+uT*.35)*.5+.5);return c*vec3(1.22,1.16,.95)*(.98+.50*b);}
// sombra de una hoja sobre otra: contacto fino + penumbra ancha
float sombra(float d,float al){float c=exp(-max(-d,0.)/.0060)*.40,p=exp(-max(-d,0.)/.030)*.40;return 1.-(c*exp(-al*30.)+p*exp(-al*3.2))*step(d,.02);}
vec3 forro(vec2 e,vec3 col,vec3 N){vec2 q=e*vec2(7.2,5.2);float o1=abs(fract(q.x+.25*sin(q.y*6.2832))-.5),o2=abs(fract(q.x-.25*sin(q.y*6.2832))-.5);
  float w=fwidth(q.x)+.004;float l=smoothstep(.026+w,.026-w*.2,o1)+smoothstep(.026+w,.026-w*.2,o2),m=0.;
  for(int k=0;k<2;k++){vec2 z=vec2(fract(q.x+(k==0?.0:.5))-.5,fract(q.y+(k==0?.25:.75))-.5);z.y*=1.38;float r=length(z),a=atan(z.y,z.x);m=max(m,smoothstep(.17+.055*cos(a*6.)+w,.17+.055*cos(a*6.)-w,r)*(1.-smoothstep(.055+w,.055,abs(r-.075)+.028)));}
  float g=clamp(l*.8+m,0.,1.)*(.80+.20*smoothstep(.25,.5,tex1(e*1.7)));
  return mix(papel(col,normalize(N+grano(e,.45)),e,1.),oro(N,e),g*.90);}
`;
/* ---------- programas ---------- */
const VQ=CAB+`layout(location=0) in vec2 q;uniform vec4 uR;uniform vec3 uO;uniform float uGiro;out vec2 vE,vQ;
void main(){vQ=q;vE=uR.xy+q*uR.zw;float c=cos(uGiro),s=sin(uGiro);vec2 l=vec2(c*vE.x-s*vE.y,s*vE.x+c*vE.y);gl_Position=cam(vec3(l+uO.xy,uO.z));}`;
const F0=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 vE,vQ;out vec4 O;uniform float uT,uAsp,uEW;uniform vec3 uCam;`+LUZ;
// solapas: una sola malla que se enrolla desde la punta
const VSol=CAB+`layout(location=0) in vec2 q;uniform vec3 uFila[${FL+1}];uniform vec2 uDir;uniform float uH,uL,uAn;out vec2 vE;out vec3 vN;out float vS;
void main(){int i=int(q.y+.5);vec3 f=uFila[i];float s=float(i)/${FL}.;vec2 n=vec2(-uDir.y,uDir.x)*q.x*uAn;vE=uDir*(s*uL-uH)+n;vS=s;vN=vec3(-uDir*sin(f.z),cos(f.z));gl_Position=cam(vec3(uDir*(f.x-uH)+n,f.y));}`;
const FSol=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 vE;in vec3 vN;in float vS;out vec4 O;uniform float uT,uAsp,uEW;uniform vec3 uCam;`+LUZ+GEO+`uniform vec3 uCol,uFor;uniform vec2 uDir;uniform int uCual;
void main(){vec2 e=vE;float d=uCual==0?dArr(e):uCual==1?dAba(e):dLad(uCual==2?e:vec2(-e.x,e.y));float w=fwidth(d),a=smoothstep(0.,w*1.3,d);if(a<=0.)discard;
  vec3 N=normalize(vN),c;float yo=uAlza[uCual];bool frente=N.z>=0.;vec2 off=vec2(-.002,.007);
  if(frente){
    N=normalize(N+vec3(uDir*(vS-.45)*.05,0.));
    float ao=1.;if(uCual==1)ao*=sombra(dArr(e+off),uAlza[0]);
    if(uCual>1){ao*=sombra(dArr(e+off),uAlza[0]);ao*=sombra(dAba(e+off*vec2(1.,-.2)),uAlza[1]);}
    ao*=1.-.22*exp(-max(d-.0120,0.)/.0022);
    c=cara(uCol,N,e,ao,1.);
    float fi=1.-smoothstep(.0120-w*.5,.0120+w,d);c=mix(c,filo(e,d,uCual)*(.35+.65*ao/(1.-.22))*clamp(N.z+.25,.3,1.05),fi);
    if(uCual==0){vec2 tu=uvE(e);float fo=texture(uRel,tu).g,fs=texture(uRel,tu+vec2(-.0010,-.0016)).g;c*=1.-.16*fs*(1.-fo);float bp=smoothstep(.45,1.,sin((e.x*1.2+e.y)*5.-uLuz.x*9.+uT*.35)*.5+.5);c=mix(c,vec3(.20,.095,.016)*(.90+1.0*bp)*clamp(N.z+.2,.3,1.05),fo*.97);}
    c*=1.-.10*smoothstep(.55,1.35,length(e*vec2(.8/max(uEW,.5),.85)));
    c+=vec3(1.,.56,.26)*uDentro*(exp(-d*42.)*.42+exp(-d*9.)*.10)*ao;      // luz que se cuela por debajo
    O=vec4(fin(c),1.)*a;return;
  }else{N=-N;float m=smoothstep(.030,.032,d);
    c=mix(cara(uCol*.9,N,e*vec2(-1.,1.)+3.,1.,0.),forro(e*vec2(1.,-1.),uFor,N),m);c=mix(c,oro(N,e),smoothstep(.0022+w,.0022,abs(d-.031)));
    c+=mix(uCol,vec3(1.,.55,.25),.5)*uDentro*(.05+.30*exp(-d*9.));}
  O=vec4(sal(c),1.)*a;}`;
// brillo que tapa la invitación y se va deshaciendo desde el centro
const FMagia=F0+`uniform float uF;void main(){vec2 p=vE*vec2(min(1.,.70/uAsp),1.);float d=length(p*vec2(1.05,.72)-vec2(0.,.10));
  float n=fbm(p*2.6+vec2(uT*.10,-uT*.16))*.75+fbm(p*8.+vec2(-uT*.2,uT*.25))*.25;float m=uF*2.05-d*.72-n*.95;float a=1.-smoothstep(-.12,.42,m);
  vec3 c=mix(vec3(1.,.955,.88),vec3(1.,.93,.80),smoothstep(.0,1.0,d+n*.25-.1));
  float o=exp(-m*m*16.)*smoothstep(0.,.08,uF);O=vec4(c*a+vec3(1.,.66,.30)*o*.40,a);}`;
const FRay=F0+`uniform float uF;void main(){vec2 p=vE-vec2(0.,.15);float r=length(p),a=atan(p.y,p.x);vec2 u=vec2(cos(a),sin(a));float k=rui(u*2.6+uT*.13+20.)*.45+pow(rui(u*8.5-uT*.11+40.),2.2)*.9;
  O=vec4(vec3(1.,.74,.44)*uF*(exp(-r*2.0)*k*.42*smoothstep(.02,.24,r)+exp(-r*5.)*.16),0.);}`;
const FHalo=F0+`uniform float uF,uOro;void main(){float r=length(vQ);if(uOro>0.){float k=uOro*smoothstep(1.,.80,r);O=vec4(vec3(1.,.84,.50)*k,k);return;}O=vec4(.16,.12,.07,1.)*.55*uF*pow(smoothstep(1.,.52,r),1.5);}`;
const FBri=F0+`uniform float uF;void main(){O=vec4(.945,.930,.905,1.)*uF;}`;
// sello de lacre dorado, en dos mitades
const FSello=F0+`uniform sampler2D uSel;uniform float uLado,uGrieta,uAl;
float corte(float y){return .030*sin(y*9.+1.)+.022*sin(y*23.)+.012*sin(y*51.);}
void main(){vec2 u=vec2(vQ.x,-vQ.y)*.5+.5;float g=vQ.x-corte(vQ.y);float a=1.;if(uLado!=0.)a=smoothstep(0.,fwidth(g)*1.5,g*uLado);
  vec4 t=texture(uSel,u);a*=t.a;if(a<=.003)discard;vec3 c=pow(t.rgb/max(t.a,.01),vec3(2.2));
  float br=exp(-pow((vQ.x*.8+vQ.y-uLuz.x*4.-uLuz.y*3.)*1.9,2.));c*=.95+.32*br;c+=vec3(1.,.8,.7)*br*.025; // brillo que se pasea
  float gn=abs(g);if(uLado!=0.)c*=.55+.45*smoothstep(0.,.035,gn);
  c+=vec3(1.,.66,.30)*uGrieta*(exp(-gn*30.)*2.6+exp(-gn*6.)*.45);
  O=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.)*a*uAl;}`;
// pedazos de lacre: cada uno con cara, reverso y canto, girando por su cuenta
const VPed=CAB+`layout(location=0) in vec4 a;layout(location=1) in vec2 nr;layout(location=2) in vec4 c;uniform float uN,uR,uSomb;out vec2 vQ;out vec3 vN,vP;out float vB,vF,vT;
mat3 gira(vec3 k,float g){float s=sin(g),q=cos(g),o=1.-q;return mat3(o*k.x*k.x+q,o*k.x*k.y+k.z*s,o*k.z*k.x-k.y*s,o*k.x*k.y-k.z*s,o*k.y*k.y+q,o*k.y*k.z+k.x*s,o*k.z*k.x+k.y*s,o*k.y*k.z-k.x*s,o*k.z*k.z+q);}
void main(){float rc=length(c.xy);vec2 dir=rc>.05?c.xy/rc:vec2(c.z-.5,.6);
  float g=smoothstep(.0,.24,uN-rc*.05),t=max(0.,uN-.20-rc*.04-c.w*.05);
  // primero se abre apenas (tiembla), luego revienta
  vec2 pre=c.xy*uR*(.028*g*g)+vec2(sin(uN*95.+c.z*40.),cos(uN*83.+c.w*40.))*.0016*g*step(t,0.);
  vec3 mov=vec3(dir*(.05+.07*c.z)*(1.-exp(-2.2*t)),(.10+.20*c.w)*(1.-exp(-1.6*t)));mov.y+=.055*t*t+.02*t;
  vec3 eje=normalize(vec3(-dir.y+c.w-.5,dir.x+.3*(c.z-.5),(c.z-.5)*.9));mat3 M=gira(eje,(.16+.26*c.w)*(1.-exp(-2.*t))*(c.z>.5?1.:-1.)+.10*g*(c.w-.5));
  vec3 l=vec3((a.xy-c.xy)*uR,(a.z+.5)*.012);vec3 n=a.z>-.5&&nr==vec2(0)?vec3(0,0,1):nr==vec2(0)?vec3(0,0,-1):vec3(nr,0.);
  vec3 p=M*l+vec3(c.xy*uR+pre,.0)+mov+vec3(0.,${YS},.030);vN=M*n;vQ=a.xy;vB=a.w;vF=nr==vec2(0)?(a.z>-.5?0.:1.):2.;vT=t;
  if(uSomb>.5){p.xy+=vec2(.10,-.20)*(p.z-.01)+vec2(.002,-.006);p.z=.004;}vP=p;
  gl_Position=cam(p);gl_Position.z=-p.z*.35*gl_Position.w;}`;
const FPed=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 vQ;in vec3 vN,vP;in float vB,vF,vT;out vec4 O;uniform float uT,uAsp,uEW,uN,uSomb;uniform vec3 uCam;uniform sampler2D uSel,uGri;uniform vec3 uLac;`+LUZ+`
void main(){if(uSomb>.5){float k=.16*(1.-smoothstep(.0,.25,vT));O=vec4(.10*k,.07*k,.03*k,k);return;}
  vec4 t=texture(uSel,vec2(vQ.x,-vQ.y)*.5+.5);vec3 N=normalize(vN),L=lz(),H=normalize(L+vec3(0,0,1));vec3 lac=uLac,c;
  float d=clamp(dot(N,L)+.25,0.,1.25)/(L.z+.25);float cal=exp(-vT*2.2)*smoothstep(.0,.16,uN);
  // se deshace en polvo de oro, desde la grieta hacia adentro
  vec4 q=texture(uGri,vec2(vQ.x,-vQ.y)*.5+.5);// el oro avanza desde las grietas, con grano muy fino
  float pg=smoothstep(-.04,.74,vT);float dz=.34*rui(vQ*3.2+3.)+.22*rui(vQ*9.)+.16*texture(uPap,vQ*.55).r+.28*(1.-max(q.g,q.b*.9));float co=mix(-.12,1.06,pg);
  float bra=1.-smoothstep(0.,.17,dz-co),des=smoothstep(-.015,.05,dz-co)*(vF<.5?1.:1.-smoothstep(.0,.22,vT));if(des<.01)discard;
  if(vF<.5){c=pow(t.rgb/max(t.a,.02),vec3(2.2))*mix(.35,1.,min(d,1.25));
    float fr=smoothstep(.0,.22,uN*6.5-length(vQ)*.95);                      // la grieta avanza del centro a la orilla
    c*=1.-.55*fr*q.g*(1.-cal);
    c+=fr*cal*(vec3(1.,.86,.56)*q.r*1.7+vec3(1.,.40,.12)*q.g*.42+vec3(1.,.55,.20)*q.b*.20);}
  else if(vF<1.5)c=lac*.8*(.25+.9*d)*(.85+.3*fbm(vQ*9.));                     // reverso
  else{c=lac*1.1*(.25+.9*d)*(.8+.4*fbm(vQ*24.));c+=vec3(1.,.42,.13)*cal*.55;}  // canto: lacre partido
  c=mix(c,vec3(1.,.70,.30),bra*.75*smoothstep(0.,.10,vT));c+=vec3(1.,.72,.34)*bra*bra*smoothstep(0.,.10,vT)*1.1;
  float s=max(dot(N,H),0.);c+=vec3(1.,.88,.84)*(pow(s,90.)*.55+pow(s,14.)*.07)*.6*smoothstep(0.,.12,vT);
  O=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.)*des;}`;
// polvo de oro: estallido del sello + fuente que sube del sobre + motas en reposo
const VPol=CAB+`layout(location=0) in vec4 a;layout(location=1) in float k;uniform float uN,uDpr;out float vA,vC,vK;
void main(){vec3 p;float t,g=a.x*6.283;float l;vK=0.;
  if(k<.5){float q=sqrt(a.z);t=(uN-.24-.70*fract(a.y*7.3+a.x*3.1)*(1.-.35*q))/(.9+1.5*a.w);l=max(t,0.);float R=min(.193,uAsp*.42)*.95;
    vec2 o=vec2(cos(g),sin(g))*q*R;p=vec3(o*(1.+1.5*(1.-exp(-1.6*l)))+vec2(sin(g*5.+l*5.),cos(g*3.+l*4.))*.045*l,.05+.7*a.y*l);p.y+=${YS}+.34*l*l+.10*l*a.w;}
  else if(k<1.5){t=(uN-.35-a.y*3.0)/(1.7+1.7*a.w);l=(.10+1.15*sqrt(a.z))*(1.-exp(-2.*max(t,0.)));p=vec3(cos(g)*l*min(uAsp*1.6,1.2)+.05*sin(g*3.+t*6.),.15+sin(g)*l+.10*t-.16*t*t,.05+.8*a.w*t);}
  else{t=fract(uT*(.03+.03*a.w)+a.y);p=vec3((a.x*2.-1.)*uAsp*1.05+.04*sin(uT*.6+g),-1.1+2.2*t,.2);}
  vA=(t>0.&&t<1.)?smoothstep(0.,.08,t)*pow(1.-t,1.2)*(.45+.55*sin(g*5.+uT*(5.+8.*a.w)))*(k>1.5?.55:1.):0.;vC=a.w;
  gl_Position=vA>0.?cam(p):vec4(2,2,2,1);if(vK>.5)vA=(t>0.&&t<1.)?1.:0.;gl_Position=vA>0.?cam(p):vec4(2,2,2,1);gl_PointSize=vK>.5?uDpr*(1.2+2.6*a.z*a.w)*(4./(uCam.z-p.z)):uDpr*(1.8+9.*a.z*a.z*a.z*a.z)*(4./uCam.z)*(k>1.5?.8:1.25);}`;
const FPol=`#version 300 es
precision highp float;in float vA,vC,vK;out vec4 O;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(vK>.5){float m=smoothstep(1.,.55,r+.35*sin(atan(q.y,q.x)*3.+vC*9.)*r);O=vec4(mix(vec3(.30,.025,.045),vec3(.66,.16,.19),smoothstep(.5,-.7,q.y+q.x*.6))*m,m);return;}float a=(exp(-r*5.)+.9*exp(-r*30.)+.35*exp(-abs(q.x*q.y)*70.)*(1.-r))*smoothstep(1.,.6,r)*max(vA,0.);O=vec4(mix(vec3(1.,.66,.28),vec3(1.,.86,.62),vC)*a,a*.35);}`;

// flores sueltas: sombra y flor en el mismo dibujo
const VFl=CAB+`layout(location=0) in vec3 a;layout(location=1) in vec2 b;layout(location=2) in vec4 c;out vec2 vU;out vec4 vC;void main(){vU=b;vC=c;gl_Position=cam(a);}`;
const FFl=`#version 300 es
precision highp float;in vec2 vU;in vec4 vC;out vec4 O;uniform sampler2D uSel;uniform float uDentro;
void main(){vec2 k=smoothstep(vec2(0),vec2(.04),fract(vU*vec2(6.,3.)))*smoothstep(vec2(1),vec2(.96),fract(vU*vec2(6.,3.)));if(vC.x>.5){float s=textureLod(uSel,vU,3.2+vC.z).a*vC.y*k.x*k.y;O=vec4(.17*s,.125*s,.07*s,s)*.72;return;}
  vec4 t=texture(uSel,vU);O=vec4(t.rgb*vC.z,t.a)*vC.y;}`;
const mz=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},ms=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*x*(x*(x*6-15)+10)},mix=(a,b,t)=>a+(b-a)*t;
// sin WebGL, o si no cargan las piezas: papel liso con los nombres
function respaldo(){esc.classList.add('sin-webgl','listo');window.sobre={};const n=document.createElement('div');n.className='sobre-respaldo';n.textContent=CONFIG.nombres;esc.append(n);
  esc.addEventListener('click',()=>{esc.classList.add('ido');avisa('sobre:abre');avisa('sobre:portada');setTimeout(()=>avisa('sobre:fin'),1300)},{once:true})}
if(!gl)respaldo();else{
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(o),s.split('\n').length);gl.attachShader(p,o)}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))console.error(gl.getProgramInfoLog(p));const c={};return{p,u:n=>n in c?c[n]:c[n]=gl.getUniformLocation(p,n)}};
const P={sol:prog(VSol,FSol),magia:prog(VQ,FMagia),ray:prog(VQ,FRay),sello:prog(VQ,FSello),halo:prog(VQ,FHalo),bri:prog(VQ,FBri),pol:prog(VPol,FPol),ped:prog(VPed,FPed),fl:prog(VFl,FFl)};
const vao=(partes)=>{const v=gl.createVertexArray();gl.bindVertexArray(v);for(const[d,ats,div]of partes){gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);const st=ats.reduce((s,a)=>s+a[1],0)*4;let o=0;for(const[l,n]of ats){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,st,o);if(div)gl.vertexAttribDivisor(l,1);o+=n*4}}gl.bindVertexArray(null);return v};
const QD=[-1,-1,1,-1,-1,1,1,1],vQ=vao([[QD,[[0,2]]]]);
const tira=[];for(let i=0;i<FL;i++)tira.push(-1,i,1,i,-1,i+1,1,i,1,i+1,-1,i+1);const vS=vao([[tira,[[0,2]]]]);
const NP=1780,ap=[];for(let i=0;i<NP;i++)ap.push(Math.random(),Math.random(),Math.random(),Math.random(),i<1000?0:i<1720?1:2);const vP=vao([[ap,[[0,4],[1,1]]]]);
const tex=(u,src)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);for(const p of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return{t,u,pon(s,pre){gl.activeTexture(gl.TEXTURE0+u);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!!pre);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,s);gl.generateMipmap(gl.TEXTURE_2D)}}};
const tR=tex(0),tS=tex(3),tP=tex(5),tT=tex(1),tF=tex(2),tG=tex(4);
const tA=tex(6),lienzo=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d',{willReadFrequently:true})]};
const borroso=(a,w,h,r,n=2)=>{for(let it=0;it<n;it++)for(const[st,N,ot,M]of[[1,w,w,h],[w,h,1,w]]){const o=new Float32Array(a.length);for(let j=0;j<M;j++){let ac=0;for(let i=-r;i<N;i++){if(i+r<N)ac+=a[j*ot+(i+r)*st];if(i-r-1>=0)ac-=a[j*ot+(i-r-1)*st];if(i>=0)o[j*ot+i*st]=ac/(2*r+1)}}a=o}return a};
const canales=(c,g,f)=>{const d=g.getImageData(0,0,c.width,c.height);f(d.data,c.width,c.height);g.putImageData(d,0,0)};
let pz,EW,asp,dpr,cal=1,armado='';

/* hoja de papel de algodón: grano, fibras claras y motitas (se repite sin costura) */
function hacerPapel(){const S=1024,n=S*S,al=()=>{const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=Math.random();return a};
  const env=(a,r)=>{for(let it=0;it<2;it++)for(const[st,ot]of[[1,S],[S,1]]){const o=new Float32Array(n);for(let j=0;j<S;j++){let ac=0;for(let i=-r;i<=r;i++)ac+=a[j*ot+((i+S)%S)*st];for(let i=0;i<S;i++){o[j*ot+i*st]=ac/(2*r+1);ac+=a[j*ot+((i+r+1)%S)*st]-a[j*ot+((i-r+S)%S)*st]}}a=o}return a};
  const norma=a=>{let m=0,v=0;for(const x of a)m+=x;m/=n;for(const x of a)v+=(x-m)**2;v=Math.sqrt(v/n);return a.map(x=>(x-m)/v)};
  const g1=norma(env(al(),1)),g2=norma(env(al(),3)),g3=norma(env(al(),9));
  const [c,g]=lienzo(S,S);const pelo=(q,col,mn,mx,an)=>{g.strokeStyle=col;g.lineCap='round';for(let i=0;i<q;i++){const x=Math.random()*S,y=Math.random()*S,l=mn+Math.random()*(mx-mn),t=Math.random()*6.283,b=(Math.random()-.5)*l*.8;g.globalAlpha=.25+.75*Math.random();g.lineWidth=an*(.6+.8*Math.random());
      for(const ox of[-S,0,S])for(const oy of[-S,0,S]){const X=x+ox,Y=y+oy;if(X<-90||X>S+90||Y<-90||Y>S+90)continue;g.beginPath();g.moveTo(X,Y);g.quadraticCurveTo(X+Math.cos(t)*l*.5-Math.sin(t)*b,Y+Math.sin(t)*l*.5+Math.cos(t)*b,X+Math.cos(t)*l,Y+Math.sin(t)*l);g.stroke()}}};
  pelo(2600,'#0f0',10,46,1);pelo(170,'#00f',5,20,1.1);
  const d=g.getImageData(0,0,S,S).data,o=new ImageData(S,S);for(let i=0;i<n;i++){const k=i*4,f=d[k+1]/255*d[k+3]/255,z=d[k+2]/255*d[k+3]/255;o.data[k]=Math.max(0,Math.min(255,127+(g1[i]*.42+g2[i]*.62+g3[i]*.38+f*1.1)*27));o.data[k+1]=f*255;o.data[k+2]=z*255;o.data[k+3]=255}
  tP.pon(o);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT)}

/* flores en relieve: se colocan a su tamaño, sin estirarse, en cualquier pantalla */
function hacerRelieve(){const px=Math.min(1050,2048/(2*TOP),2048/(2*EW)),W=Math.round(2*EW*px),H=Math.round(2*TOP*px),[c,g]=lienzo(W,H);g.fillStyle='#808080';g.fillRect(0,0,W,H);
  const u=Math.min(1,asp/.46)*Math.min(1.25,Math.max(1,asp/.75)),pon=(i,x,y,w)=>{const a=w*u*px,b=a*i.height/i.width;g.drawImage(i,W/2+x*px-a/2,H/2-y*px-b/2,a,b)};
  pon(pz.rosaA,0,.661,.6215);pon(pz.rosaB,0,-.681,.613);pon(pz.ramaI,-(asp-.092*Math.max(1,asp/.6)),.031,.1722);pon(pz.ramaD,asp-.092*Math.max(1,asp/.6),.031,.1675);
  const [t,k]=lienzo(W,H);k.fillStyle='#fff';k.textAlign='center';let z=.090*u*px;k.font=`400 ${z}px "Great Vibes",cursive`;z*=Math.min(1,0.84*Math.min(asp,.5)*px/k.measureText(CONFIG.nombres).width);k.font=`400 ${z}px "Great Vibes",cursive`;k.fillText(CONFIG.nombres,W/2,H/2-.445*px);const zf=z*.33;k.font=`500 ${zf}px Cinzel,serif`;try{k.letterSpacing=zf*.14+'px'}catch(e){}k.fillText(CONFIG.fecha,W/2,H/2-.445*px+z*.78);
  const y0=Math.round(H/2-.60*px),hh=Math.round(.42*px),a=g.getImageData(0,y0,W,hh),b=k.getImageData(0,y0,W,hh).data;g.fillStyle='rgba(0,0,0,1)';g.globalCompositeOperation='multiply';g.fillStyle='#f0f';g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';for(let i=0;i<b.length;i+=4){a.data[i+1]=b[i+3]}g.putImageData(a,0,y0);tR.pon(c)}

/* sello: el del diseño; con otra inicial se graba la letra en oro sobre el lacre liso */
function hacerSello(){const i=pz.liso,[c,g]=lienzo(i.width,i.height);g.drawImage(i,0,0);const x=i.width/2,tx=CONFIG.inicial;let f=190;g.textAlign='center';const fu=()=>g.font='600 '+f+'px Cinzel,Georgia,serif';fu();f*=Math.min(1,(tx.length>1?272:200)/g.measureText(tx).width);fu();const m=g.measureText(tx),y=i.height/2+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2;g.lineJoin='round';
  const t=(dx,dy,st,lw,al=1)=>{g.globalAlpha=al;g.strokeStyle=g.fillStyle=st;g.lineWidth=lw;if(lw)g.strokeText(tx,x+dx,y+dy);g.fillText(tx,x+dx,y+dy);g.globalAlpha=1};
  g.filter='blur(2px)';t(3,4,'#fff6da',3,.9);g.filter='none';t(-1.5,-2,'#3d2305',4,.75);const q=g.createLinearGradient(0,y-f*.7,0,y);q.addColorStop(0,'#5a3508');q.addColorStop(1,'#7d4d12');t(0,0,q,1);
  tS.pon(c,true);partirSello(c)}

/* parte el sello en pedazos: más pequeños en el centro, con orillas irregulares */
let vPed=null,nPed=0;
function partirSello(img){const[c,g]=lienzo(180,180);g.drawImage(img,0,0,180,180);const d=g.getImageData(0,0,180,180).data,NA=180,ra=[];
  for(let i=0;i<NA;i++){const a=i/NA*6.2832;let q=1;while(q>.5&&d[((Math.round(89.5-Math.sin(a)*q*89.5))*180+Math.round(89.5+Math.cos(a)*q*89.5))*4+3]<200)q-=.008;ra.push(q)}
  const orilla=a=>{const x=((a/6.2832)%1+1)%1*NA,i=x|0;return mix(ra[i%NA],ra[(i+1)%NA],x-i)-.004};
  let sem=7;const az=()=>{sem=(sem*16807)%2147483647;return sem/2147483647};
  const pts=[];for(let i=0;i<3;i++){const a=i*2.094+.5+az()*.5;pts.push([Math.cos(a)*(.24+.10*az()),Math.sin(a)*(.24+.10*az())])}
  for(let i=0;i<8;i++){const a=i*.785+az()*.55,q=.70+.16*az();pts.push([Math.cos(a)*q,Math.sin(a)*q])}
  const def=([x,y])=>{const h=Math.min(1,(1-Math.hypot(x,y))*9),k=.017*Math.max(0,h);return[x+k*(Math.sin(y*13+x*5)+.45*Math.sin(y*37+2)+.18*Math.sin(y*90)),y+k*(Math.sin(x*12-y*6+1)+.45*Math.sin(x*41+4)+.18*Math.sin(x*97+1))]}; // misma deformación a ambos lados de la grieta
  const alSello=([x,y])=>{const r=Math.hypot(x,y),o=orilla(Math.atan2(y,x));return[x*o,y*o]};
  const Q=512,[gc,gg]=lienzo(Q,Q);gg.strokeStyle='#fff';gg.lineCap=gg.lineJoin='round';const aQ=q=>[(q[0]*.5+.5)*Q,(-q[1]*.5+.5)*Q];
  const cyc=B=>[B.reduce((s,q)=>s+q[0],0)/B.length,B.reduce((s,q)=>s+q[1],0)/B.length];
  const V=[];for(const p of pts){let pol=[];for(let i=0;i<72;i++)pol.push([Math.cos(i/72*6.2832),Math.sin(i/72*6.2832)]);
    for(const q of pts){if(q===p)continue;const nx=q[0]-p[0],ny=q[1]-p[1],m=(q[0]**2+q[1]**2-p[0]**2-p[1]**2)/2,f=v=>v[0]*nx+v[1]*ny-m,o=[];
      for(let i=0;i<pol.length;i++){const A=pol[i],B=pol[(i+1)%pol.length],fa=f(A),fb=f(B);if(fa<=0)o.push(A);if((fa<0)!==(fb<0)&&fa!==fb){const t=fa/(fa-fb);o.push([mix(A[0],B[0],t),mix(A[1],B[1],t)])}}pol=o}
    if(pol.length<3)continue;const B=[];for(let i=0;i<pol.length;i++){const a=pol[i],b=pol[(i+1)%pol.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.030));for(let k=0;k<n;k++)B.push(alSello(def([mix(a[0],b[0],k/n),mix(a[1],b[1],k/n)])))}
    B.forEach((q,i)=>{const b=B[(i+1)%B.length];if(Math.hypot(...q)>orilla(Math.atan2(q[1],q[0]))*.985&&Math.hypot(...b)>orilla(Math.atan2(b[1],b[0]))*.985)return;gg.lineWidth=1.5+.9*Math.sin(q[0]*17+q[1]*23);gg.beginPath();gg.moveTo(...aQ(q));gg.lineTo(...aQ(b));gg.stroke();
      if(az()<.075){let x=q[0],y=q[1],d=Math.atan2(cyc(B)[1]-y,cyc(B)[0]-x)+(az()-.5)*1.2;for(let k=0;k<7;k++){const X=x+Math.cos(d)*.022,Y=y+Math.sin(d)*.022;gg.lineWidth=1.1*(1-k/8);gg.beginPath();gg.moveTo(...aQ([x,y]));gg.lineTo(...aQ([X,Y]));gg.stroke();x=X;y=Y;d+=(az()-.5)*.9}}});
    const cx=B.reduce((s,q)=>s+q[0],0)/B.length,cy=B.reduce((s,q)=>s+q[1],0)/B.length,r1=az(),r2=az();
    const v=(q,z,b,n)=>V.push(q[0],q[1],z,b,n[0],n[1],cx,cy,r1,r2),O=[0,0],C=[cx,cy];
    for(let i=0;i<B.length;i++){const a=B[i],b=B[(i+1)%B.length],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,n=[(b[1]-a[1])/L,-(b[0]-a[0])/L],al=Math.abs((a[0]-cx)*n[0]+(a[1]-cy)*n[1]);
      const enOrilla=q=>Math.hypot(q[0],q[1])>orilla(Math.atan2(q[1],q[0]))*.985,ba=enOrilla(a)&&enOrilla(b)?al+.5:0;
      v(C,0,al+ba,O);v(a,0,ba,O);v(b,0,ba,O);v(C,-1,1,O);v(b,-1,0,O);v(a,-1,0,O);v(a,0,0,n);v(a,-1,0,n);v(b,0,0,n);v(b,0,0,n);v(a,-1,0,n);v(b,-1,0,n)}}
  {const d=gg.getImageData(0,0,Q,Q).data,a=new Float32Array(Q*Q);for(let i=0;i<a.length;i++)a[i]=d[i*4+3]/255;const f=borroso(a,Q,Q,1,1),h1=borroso(a,Q,Q,4,3),h2=borroso(a,Q,Q,13,3),o=new ImageData(Q,Q);for(let i=0;i<a.length;i++){o.data[i*4]=Math.min(1,f[i]*1.7)*255;o.data[i*4+1]=Math.min(1,h1[i]*3.2)*255;o.data[i*4+2]=Math.min(1,h2[i]*4.5)*255;o.data[i*4+3]=255}tG.pon(o)}
  nPed=V.length/10;vPed=vao([[V,[[0,4],[1,2],[2,4]]]])}

function medir(){const w=esc.clientWidth,h=esc.clientHeight;if(!w||!h)return;dpr=Math.min(devicePixelRatio||1,2)*cal;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);asp=w/h;const n=w+'';EW=asp*1.045;const w0=EW*1.0;for(const q of HOJAS){const la=q.c>1;q.H=la?EW:TOP;q.L=la?EW+.06:q.c?TOP+SOLAPA+.01:TOP-PUNTA+.01;q.A=la?TOP:EW}
  if(n!==armado){armado=n;hacerRelieve()}}

/* ---------- ramo ---------- */
const vFl=gl.createVertexArray(),bFl=gl.createBuffer();gl.bindVertexArray(vFl);gl.bindBuffer(gl.ARRAY_BUFFER,bFl);[[0,3,0],[1,2,12],[2,4,20]].forEach(([l,n,o])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,36,o)});gl.bindVertexArray(null);
const RAMO=(()=>{let q=11;const az=()=>{q=(q*16807)%2147483647;return q/2147483647},L=[],pon=(n,ids,rad,tam,des,ang)=>{for(let i=0;i<n;i++){const a=des+i/n*6.2832+(az()-.5)*.22;L.push({s:ids[i%ids.length],x:Math.cos(a)*rad*(.94+.12*az()),y:Math.sin(a)*rad*(.94+.12*az()),t:tam*(.88+.24*az()),g:ang?a-1.5708+(az()-.5)*.5:az()*6.28,a,r:[az(),az(),az(),az()]})}};
  return L})();
function ramo(n){if(!RAMO.length)return;const D=new Float32Array(RAMO.length*12*9),k=1.12*Math.min(1,asp/.46);let o=0;for(const f of RAMO){const t=Math.max(0,n-.10-.32*f.r[0]),e=1-Math.exp(-3*t);
    const tie=n>0&&t<=0?Math.sin(n*70+f.a*5)*.0022:0,vai=Math.sin(T*1.1+f.a*2)*.012*(f.s>5?1:.3);
    const x=(f.x+Math.cos(f.a)*(.16+.42*f.r[1])*e+tie)*k,y=YS+(f.y+Math.sin(f.a)*(.10+.30*f.r[1])*e+(.55+.35*f.r[2])*t-1.75*t*t)*k,z=.030+(.25+.95*f.r[3])*e*Math.min(1,t*2),g=f.g+vai+(f.r[2]-.5)*7*t,w=f.t*k*.72,al=1;
    const c=Math.cos(g)*w,s=Math.sin(g)*w,u0=(f.s%6)/6,v0=(f.s/6|0)/3,Z=[[-1,-1],[1,-1],[-1,1],[1,-1],[1,1],[-1,1]];
    for(const so of[1,0])for(const[a,b]of Z){const h=so?z-.03:0;D.set([x+a*c-b*s+(so?.005+h*.10:0),y+a*s+b*c-(so?.009+h*.20:0),so?.02:z,u0+(a+1)/12,v0+(1-b)/6,so,so?.50*Math.exp(-h*3.2)*(1-mz(.5,1.0,n)):al,so?h*3:(f.s<6?1:.98),0],o);o+=9}}
  gl.bindVertexArray(vFl);gl.bindBuffer(gl.ARRAY_BUFFER,bFl);gl.bufferData(gl.ARRAY_BUFFER,D,gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,D.length/9)}

/* ---------- línea de tiempo ---------- */
let T=0,t0=-1,portada=false,mx=0,my=0,sx=0,sy=0;const FINZ=4.8;
// solapas: dirección, momento en que abre y cuánto dura
const HOJAS=[{c:2,dir:[1,0],i:1.15,d:2.2},{c:3,dir:[-1,0],i:1.27,d:2.2},{c:1,dir:[0,1],i:1.6,d:2.3},{c:0,dir:[0,-1],i:.04,d:2.3}].map(h=>({...h,f:new Float32Array((FL+1)*3),al:0}));
const alza=new Float32Array(4);
function dobla(h,n){const p=Math.min(1,Math.max(0,(n-h.i)/h.d)),ret=.60,L=h.L;let r=0,z=0;
  // la punta se despega primero y arrastra el resto; al final un leve rebote
  for(let i=0;i<=FL;i++){const s=i/FL,q=mz(0,1,Math.min(1,Math.max(0,(p*(1+ret)-(1-s)*ret))));const a=Math.PI*(1.0+.10*(1-s))*q+(n<=0?.022*s*s:.022*s*s*(1-q));h.f.set([r,z,a],i*3);r+=Math.cos(a)*L/FL;z+=Math.sin(a)*L/FL}
  alza[h.c]=z<0?1:Math.min(1.5,h.f[FL*3+1]+Math.max(0,L-h.f[FL*3])*.5)}
function avanza(dt){T+=dt;sx+=(mx-sx)*Math.min(1,dt*3);sy+=(my-sy)*Math.min(1,dt*3);if(T>.7)esc.classList.add('listo');
  const n=t0<0?0:T-t0;for(const h of HOJAS)dobla(h,n);
  if(n>.7&&!portada){portada=true;avisa('sobre:portada')}}
const quad=(p,r,o=[0,0,0],giro=0)=>{gl.uniform4fv(p.u('uR'),r);gl.uniform3fv(p.u('uO'),o);gl.uniform1f(p.u('uGiro'),giro);gl.bindVertexArray(vQ);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)};
function pintar(){
  const n=t0<0?0:T-t0,cam=[sx*.03*(1-mz(0,1,n)),sy*.025*(1-mz(0,1,n)),mix(4,3.72,ms(0,3.4,n))];
  const dentro=mz(.0,.55,n),luz=[sx*.30+Math.sin(T*.5)*.13,sy*.22+Math.cos(T*.38)*.09];
  gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const usa=p=>{gl.useProgram(p.p);gl.uniform1f(p.u('uT'),T);gl.uniform1f(p.u('uAsp'),asp);gl.uniform1f(p.u('uEW'),EW);gl.uniform3fv(p.u('uCam'),cam);gl.uniform2fv(p.u('uLuz'),luz);gl.uniform1f(p.u('uDentro'),dentro);gl.uniform1i(p.u('uRel'),0);gl.uniform1i(p.u('uPap'),5);gl.uniform1i(p.u('uTile'),1);gl.uniform1i(p.u('uFilo'),2);return p};
  let p;const fijo=()=>gl.uniform3fv(p.u('uCam'),[0,0,4]);
  if(n<3.7){p=usa(P.magia);fijo();gl.uniform1f(p.u('uF'),mz(.6,3.5,n)*.5+.5*Math.max(0,Math.min(1,(n-.6)/2.9)));quad(p,[0,0,asp,1])}
  if(n<4.0){p=usa(P.sol);gl.uniform3fv(p.u('uCol'),CONFIG.papel);gl.uniform3fv(p.u('uFor'),CONFIG.forro);gl.uniform1fv(p.u('uAlza[0]'),alza);gl.bindVertexArray(vS);
    for(const h of HOJAS){gl.uniform3fv(p.u('uFila[0]'),h.f);gl.uniform2fv(p.u('uDir'),h.dir);gl.uniform1f(p.u('uH'),h.H);gl.uniform1f(p.u('uL'),h.L);gl.uniform1f(p.u('uAn'),h.A);gl.uniform1i(p.u('uCual'),h.c);gl.drawArrays(gl.TRIANGLES,0,FL*6)}}
  if(n>0){p=usa(P.ray);fijo();gl.uniform1f(p.u('uF'),(mz(.2,1.0,n)*.95)*(1-mz(1.6,3.6,n)));quad(p,[0,0,asp,1])}
  // sello
  const R=Math.min(.170,asp*.368),y0=YS;
  if(n<2.2){p=usa(P.fl);gl.uniform1i(p.u('uSel'),6);ramo(n)}
  if(n<1.6){
    p=usa(P.halo);gl.uniform1f(p.u('uF'),.62*(1-mz(.10,.45,n)));gl.uniform1f(p.u('uOro'),0);quad(p,[0,0,R*1.13,R*1.13],[0,y0-.014,.02]);if(n>.02){gl.uniform1f(p.u('uOro'),mz(.02,.16,n)*(1-mz(.16,.55,n)));quad(p,[0,0,R*.97,R*.97],[0,y0,.02])}
    if(n<=0){p=usa(P.sello);gl.uniform1i(p.u('uSel'),3);gl.uniform1f(p.u('uGrieta'),0);gl.uniform1f(p.u('uAl'),1);gl.uniform1f(p.u('uLado'),0);quad(p,[0,0,R,R],[0,y0,.039])}
    else{ // resplandor que empuja desde abajo y pedazos
      p=usa(P.ray);fijo();gl.uniform1f(p.u('uF'),.55*Math.exp(-(((n-.30)/.20)**2)));quad(p,[0,0,asp,1]);
      gl.clear(gl.DEPTH_BUFFER_BIT);p=usa(P.ped);gl.uniform1i(p.u('uSel'),3);gl.uniform1i(p.u('uGri'),4);gl.uniform3fv(p.u('uLac'),CONFIG.lacre);gl.uniform1f(p.u('uN'),n);gl.uniform1f(p.u('uR'),R*(1-.035*Math.sin(Math.min(1,n/.14)*Math.PI)));gl.bindVertexArray(vPed);
      if(n>.20){gl.uniform1f(p.u('uSomb'),1);gl.drawArrays(gl.TRIANGLES,0,nPed)}
      gl.enable(gl.DEPTH_TEST);gl.uniform1f(p.u('uSomb'),0);gl.drawArrays(gl.TRIANGLES,0,nPed);gl.disable(gl.DEPTH_TEST)}}
  p=usa(P.pol);gl.uniform1f(p.u('uN'),n>0?n:-9);gl.uniform1f(p.u('uDpr'),dpr);gl.bindVertexArray(vP);gl.drawArrays(gl.POINTS,0,NP);
  if(T<.7){p=usa(P.bri);fijo();gl.uniform1f(p.u('uF'),1-mz(0,.7,T));quad(p,[0,0,asp,1])}
  gl.bindVertexArray(null)}

let ant=0,len=0,cu=0;const prueba=location.hash==='#prueba';
function cuadro(k){if(prueba)return;const dt=Math.min(.05,(k-ant)/1000||.016);ant=k;avanza(dt);pintar();len+=dt;
  if(++cu===40){if(len/cu>.026&&cal>.62){cal*=.82;medir();pintar()}len=cu=0}
  if(t0>=0&&T-t0>FINZ){avisa('sobre:fin');return}
  requestAnimationFrame(cuadro)}
function abrir(){if(T<.5||t0>=0)return;t0=T;esc.classList.add('abierto');avisa('sobre:abre')}
esc.addEventListener('click',abrir);
esc.addEventListener('pointermove',e=>{mx=e.clientX/esc.clientWidth*2-1;my=1-e.clientY/esc.clientHeight*2});
addEventListener('resize',()=>pz&&medir());
cv.addEventListener('webglcontextlost',()=>{if(!cv.isConnected)return;avisa('sobre:portada');avisa('sobre:fin')});
const foto=s=>new Promise((r,x)=>{const i=new Image();i.onload=()=>r(i);i.onerror=x;i.src=s});
const letras=Promise.race([Promise.all([document.fonts.load('500 40px Cinzel',CONFIG.inicial),document.fonts.load('600 40px Cinzel',CONFIG.inicial),document.fonts.load('400 80px "Great Vibes"',CONFIG.nombres)]),new Promise(r=>setTimeout(r,3000))]);
function reinicio(){T=0;t0=-1;portada=false;esc.classList.remove('abierto','ido')}
const NP2=['papel','filos','rosaA','rosaB','ramaI','ramaD','sello-liso'],ruta=n=>typeof CONFIG.piezas==='string'?CONFIG.piezas+n+'.webp':CONFIG.piezas[n];
Promise.all([letras,...NP2.map(n=>foto(ruta(n)))]).then(([,papel,filos,rosaA,rosaB,ramaI,ramaD,liso])=>{pz={rosaA,rosaB,ramaI,ramaD,liso};tT.pon(papel);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.REPEAT);tF.pon(filos);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);hacerPapel();hacerSello();medir();esc.classList.add('con-tela');window.sobre={avanza,pintar,abrir,reinicio,arranca:()=>requestAnimationFrame(cuadro)};requestAnimationFrame(cuadro)}).catch(()=>{esc.removeEventListener('click',abrir);respaldo()});
}
}
