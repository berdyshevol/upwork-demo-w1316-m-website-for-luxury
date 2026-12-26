// The light and the materials. Shared by the live stage and by scripts/render-stills.mjs,
// so a card picture and the live bracelet are lit by the same studio.
export const RATIO = 1.2;
export const BINS = 512;

/** Parts of the look that the enlarged strips draw in their own way (scripts/macro-look.ts). GLSL. */
export interface CloseUp { declare: string; lamp: string; bead: string; neighbour: string; rim: string; matte: string; tiger: string }

/** The studio: one large soft box from the upper left, a tall cool strip behind, dark flags between. */
const lib = (up?: CloseUp) => `#version 300 es
precision highp float; precision highp sampler2D;
uniform vec3 uCam, uLac; uniform float uLight;
float box(vec3 d,vec3 k,vec2 s,float e){float c=dot(d,k);if(c<=.02)return 0.;vec3 u=normalize(cross(vec3(0,1,0),k)),v=cross(k,u);vec2 q=smoothstep(vec2(e),vec2(-e),abs(vec2(dot(d,u),dot(d,v))/c)-s);return q.x*q.y*smoothstep(.02,.22,c);}
vec3 key(){return normalize(vec3(sin(uLight)*.85,.95,cos(uLight)*.85));}
vec3 side(float a,float y){return normalize(vec3(sin(uLight+a),y,cos(uLight+a)));}
${up?.declare ?? ""}
vec3 env(vec3 d,float r){
  vec3 c=mix(vec3(.07,.052,.042),vec3(.50,.49,.49),smoothstep(.30,.95,d.y*.5+.5));
  c+=vec3(.26,.215,.18)*smoothstep(.62,.05,abs(d.y+.05));
  float s=.03+r;
  c*=1.-.8*box(d,side(.95,.25),vec2(.24,1.6),s);
  ${up?.lamp ?? `c+=vec3(4.6,4.45,4.2)*box(d,key(),vec2(.62,.42),s)/(1.+r*2.2);
  c+=vec3(2.2,2.3,2.5)*box(d,side(-1.75,.32),vec2(.16,1.25),s)/(1.+r*2.);
  c+=vec3(1.6,1.7,1.9)*box(d,normalize(vec3(-.25,.8,-1.)),vec2(1.3,.2),s)/(1.+r*2.);`}
  return c;}
vec3 irr(vec3 n){return mix(vec3(.13,.115,.11),vec3(.40,.41,.43),n.y*.5+.5)+vec3(.98,.94,.88)*pow(max(dot(n,key())*.5+.5,0.),2.6);}
float hitS(vec3 o,vec3 d,vec4 s){vec3 q=o-s.xyz;float b=dot(q,d),h=b*b-dot(q,q)+s.w*s.w;if(s.w<=0.||h<0.)return -1.;float t=-b-sqrt(h);return t>1e-3?t:-1.;}
float occ(vec3 p,vec3 n,vec4 s){if(s.w<=0.)return 0.;vec3 q=s.xyz-p;float l=length(q);return clamp(dot(n,q)/l*.5+.5,0.,1.)*min(1.,s.w*s.w/(l*l));}
vec3 tone(vec3 c){c*=.92;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
`;

/** Per bead: centre and radius, the four neighbours, colour and kind, cord direction, packed neighbour colours. */
export const FLOATS = 32;
/** Letters side by side in the engraving texture: one for every strand the stage can hold, and one spare. */
export const CELLS = 8;
const IN = `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 iC;layout(location=3) in vec4 iA;layout(location=4) in vec4 iB;layout(location=5) in vec4 iL;layout(location=6) in vec4 iR;layout(location=7) in vec4 iM;layout(location=8) in vec4 iG;layout(location=9) in vec4 iK;
uniform mat4 uVP;out vec3 vP,vN;flat out vec4 vC,vA,vB,vL,vR,vM,vG,vK;`;
const PASS = `vC=iC;vA=iA;vB=iB;vL=iL;vR=iR;vM=iM;vG=iG;vK=iK;gl_Position=uVP*vec4(vP,1.);}`;

/** Round beads: a half dome that always faces the camera, so the outline is a true curve. Pearls are a little uneven. */
export const BALL_VS = `#version 300 es
precision highp float;uniform vec3 uCam;${IN}
void main(){vec3 d=normalize(uCam-iC.xyz),u=normalize(cross(vec3(0,1,0),d)),v=cross(d,u);vec3 q=u*aP.x+v*aP.y+d*aP.z;float k=floor(iM.w),s=fract(iM.w)*60.;
float e=k==1.?.022*sin(dot(q,vec3(2.1,1.7,2.6))+s)+.016*sin(dot(q,vec3(-3.1,2.4,1.2))*1.6+s*1.7):0.;
vP=iC.xyz+iC.w*(1.+e)*q;vN=q;${PASS}`;

/** Flat pieces: clay discs on the cord, and the letter disc. iG is the axis and half the thickness. */
export const discVS = (table = false) => `#version 300 es
precision highp float;uniform vec3 uCam;${IN}
void main(){float s=fract(iM.w)*60.;vec3 T=normalize(iG.xyz),X=${table ? "iM.w>=1.?vec3(0,1,0):" : ""}vec3(1,0,0);X=normalize(X-T*dot(X,T));
if(floor(iM.w)==3.)T=normalize(T+vec3(sin(s*7.),cos(s*3.),sin(s*5.))*.045);
vec3 U=cross(T,X);X=cross(U,T);vP=iC.xyz+T*aP.x*iG.w+(X*aP.y+U*aP.z)*iC.w;vN=T*aN.x+X*aN.y+U*aN.z;${PASS}`;

/** `table` lights the piece on a pale surface instead of on the mandrel; the still pictures use it. */
export const beadFS = (opts: { disc?: boolean; table?: boolean; up?: CloseUp } = {}) => `${lib(opts.up)}${opts.disc ? "#define DISC\n" : ""}${opts.table ? "#define TABLE\n" : ""}
in vec3 vP,vN;flat in vec4 vC,vA,vB,vL,vR,vM,vG,vK;uniform vec2 uB;uniform sampler2D uInk;out vec4 o;
float hash(vec3 p){p=fract(p*.3183+.1)*17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f*=f*(3.-2.*f);vec2 e=vec2(0,1);return mix(mix(mix(hash(i),hash(i+e.yxx),f.x),mix(hash(i+e.xyx),hash(i+e.yyx),f.x),f.y),mix(mix(hash(i+e.xxy),hash(i+e.yxy),f.x),mix(hash(i+e.xyy),hash(i+e.yyy),f.x),f.y),f.z);}
vec3 unpack(float p){p=abs(p);vec3 c=vec3(floor(p/65536.),mod(floor(p/256.),256.),mod(p,256.))/255.;return c*c;}
${opts.disc ? `float cut(vec2 t){return texture(uInk,vec2((clamp(t.x,.02,.98)+floor(fract(vM.w)*${CELLS}.))/${CELLS}.,t.y)).r;}\n` : ""}void main(){
  vec3 N=normalize(vN),P=vP,V=normalize(uCam-vP);float kind=floor(vM.w),seed=fract(vM.w)*60.;vec3 base=vM.rgb,G=vG.xyz;
#ifndef DISC
  P=vC.xyz+N*vC.w;
#endif
  vec3 X=${opts.table ? "abs(G.y)<.9&&(kind>0.||vG.w<=0.)?vec3(0,1,0):" : ""}vec3(1,0,0);X=normalize(X-G*dot(X,G));vec3 U=cross(G,X);vec3 q=vec3(dot(N,G),dot(N,X),dot(N,U));
  float ink=0.;
#ifdef DISC
  vec3 w=(P-vC.xyz)/vC.w;if(kind<.5){vec2 uv=vec2(dot(w,X),dot(w,U));N=normalize(N+(X*uv.x+U*uv.y)*.16);
    if(q.x>.7){vec2 t=uv*vec2(.62,.62)+.5;float e=.012;ink=cut(t);N=normalize(N+(X*(cut(t-vec2(e,0))-cut(t+vec2(e,0)))+U*(cut(t-vec2(0,e))-cut(t+vec2(0,e))))*-.55);}}
#endif
${opts.up?.bead ?? ""}
  if(kind==1.)N=normalize(N+.05*(vec3(noise(q*2.3+seed),noise(q*2.3+seed+9.),noise(q*2.3+seed+19.))-.5));
  vec3 R=reflect(-V,N);float nv=max(dot(N,V),0.),g=1.-nv,fr=pow(g,5.);
  float ao=1.-.8*min(1.,occ(P,N,vA)+occ(P,N,vB))-.35*min(1.,occ(P,N,vL)+occ(P,N,vR));
  vec3 under;float t=1e9;int h=0;vec4 near;
#ifdef TABLE
  under=vec3(0,-1,0);ao*=1.-.5*smoothstep(-.2,1.,-N.y)*exp(-max(0.,P.y-vC.w)/9.);if(R.y<-.02){t=P.y/-R.y;h=5;}
#else
  under=-normalize(vec3(0,vC.yz));ao*=1.-.55*smoothstep(-.1,1.,dot(N,under));
  float b=uB.x+uB.y*vC.x;vec2 ax=vec2(b,b*${RATIO.toFixed(2)}),p2=P.yz/ax,e2=R.yz/ax;float A=dot(e2,e2),B=dot(p2,e2),D=B*B-A*(dot(p2,p2)-1.);if(D>0.&&B<0.){t=(-B-sqrt(D))/A;h=5;if(t<=0.){t=1e9;h=0;}}
#endif
  ao=max(ao,.06);
  float r=kind==0.?.014:kind==1.?.42:kind==3.?.6:.045,x;
  x=hitS(P,R,vA);if(x>0.&&x<t){t=x;h=1;near=vA;}x=hitS(P,R,vB);if(x>0.&&x<t){t=x;h=2;near=vB;}
  x=hitS(P,R,vL);if(x>0.&&x<t){t=x;h=3;near=vL;}x=hitS(P,R,vR);if(x>0.&&x<t){t=x;h=4;near=vR;}
  vec3 seen;
  if(h==0)seen=env(R,r);
  else if(h==5){vec3 p=P+R*t;
#ifdef TABLE
    float d=length(p.xz-vC.xz);seen=uLac*(.62+.5*smoothstep(0.,3.,d/vC.w))*mix(.55,1.,smoothstep(0.,2.2,t/vC.w));
#else
    vec3 n=normalize(vec3(0,p.yz/(ax*ax)));seen=(uLac*irr(n)*.6+env(reflect(R,n),.05)*.055)*smoothstep(0.,1.2,t/vC.w);
#endif
  }else{float p=h==1?vK.x:h==2?vK.y:h==3?vK.z:vK.w;vec3 c=unpack(p),n=normalize(P+R*t-near.xyz),r2=reflect(R,n);
    float deep=mix(.3,1.,smoothstep(0.,.9,t/vC.w))*mix(.35,1.,smoothstep(.75,-.05,dot(r2,under)));
    ${opts.up?.neighbour ?? "seen=(p>0.?c*env(r2,r+.03):c*irr(n)*.75+env(r2,.1)*.05)*deep;"}}
  vec3 K=key(),lit=irr(N)${opts.table ? "+uLac*(.42-.42*N.y)" : ""},c;float spec=max(dot(R,K),0.),wrap=dot(N,K)*.5+.5;
  if(kind==0.){c=(base+(1.-base)*fr)*seen*mix(.5,1.,ao)*(1.-.9*ink);}
  else if(kind==1.){ // nacre: soft depth, a hazy reflection, a faint rose to green shift towards the edge
    vec3 body=base*lit*mix(vec3(.46,.39,.35),vec3(1),ao)*(.93+.14*noise(q*1.7+seed));body+=base*vec3(.10,.08,.065)*pow(g,1.5);
    vec3 orient=mix(vec3(1.035,.975,.955),vec3(.93,1.01,1.01),smoothstep(.15,.8,g+.25*(wrap-.5)));
    c=body*mix(.36,.80,smoothstep(.1,.95,wrap))*orient*mix(1.,.80,smoothstep(.35,.85,g)*(1.-smoothstep(.85,1.,g)))+(env(R,.05)*.085+env(R,.2)*.05)*mix(vec3(1),base,.4)*(1.+3.*pow(g,2.5))*ao+seen*.07+vec3(1,.98,.96)*(pow(spec,22.)*.20+pow(spec,260.)*1.3);}
  else if(kind==3.){float f=noise((P-vC.xyz)*2.6+seed);${opts.up?.matte ?? "c=base*lit*ao*(.88+.24*f)+seen*(.035+.2*pow(g,4.));"}}
  else{ // stones: light enters, so the side away from the lamp glows
    vec3 thru=base*pow(max(dot(-N,K)*.5+.5,0.),2.5)*.5;float F=${opts.up?.rim ?? ".05+.95*fr"};vec3 b=base;
    if(kind==4.){ // tiger's eye: silky bands, and a bright line that stands across them and moves with the lamp
${opts.up?.tiger ?? `vec3 f=normalize(vec3(.35+.4*sin(seed),1.,.5*cos(seed*1.3)));float s=dot(q,f)*5.5+seed+1.4*noise(q*1.9+seed),y=.5+.5*sin(s*2.1),z=.5+.5*sin(s*5.3+seed);
      b=mix(vec3(.075,.030,.011),base*1.05,smoothstep(.05,.9,y))*(.78+.34*z)+vec3(.30,.15,.045)*pow(y*z,4.)*.5;
      vec3 fib=normalize(cross(f,vec3(.3,.2,1.)));fib=G*fib.x+X*fib.y+U*fib.z;float hd=dot(fib,normalize(V+K));b*=.8+1.7*pow(1.-hd*hd,16.);thru*=.3;`}}
    else if(kind==5.){ // moonstone: clear milk, with a blue sheet of light that floats inside
      float m=noise(q*1.4+seed);b=base*(.46+.34*m);float s=pow(max(dot(N,normalize(V*1.1-K*.35+X*.4*sin(seed))),0.),7.);
      thru=vec3(.20,.42,1.)*s*(.30+.55*m)+base*vec3(.75,.85,1.)*pow(max(dot(-N,K)*.5+.5,0.),2.)*.55;}
    else if(kind==6.){float f=noise(q*3.1+seed);b=base*(.45+.95*f);b=mix(b,vec3(.16,.20,.32),.3*smoothstep(.70,.95,noise(q*2.+seed*1.9)));b+=vec3(.42,.27,.09)*smoothstep(.86,.95,noise(q*7.+seed*3.));thru*=.35;}
    else b=base*(.74+.40*noise(q*2.4+seed));
    c=b*lit*ao+thru*mix(.5,1.,ao)+seen*F*1.35;}
#ifndef DISC
  float hole=${opts.up ? "vC.w<.5?9.:" : ""}sqrt(1.-min(.5,.2/(vC.w*vC.w)));c*=1.-${opts.up ? ".8" : ".94"}*smoothstep(hole-.004,hole+.004,abs(q.x));
#endif
  o=vec4(tone(c),1.);}`;

export const MANDREL_VS = `#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec4 aN;uniform mat4 uVP;uniform float uSlide;out vec3 vP,vN;out vec2 vU;
void main(){vP=aP;vP.x-=uSlide;vN=aN.xyz;vU=vec2(aP.x,aN.w);gl_Position=uVP*vec4(vP,1.);}`;

/** Lacquer over the wood, the inlaid scale, and the shadow and reflection of every bead. */
export const mandrelFS = (m0: number, m1: number) => `${lib()}
in vec3 vP,vN;in vec2 vU;uniform sampler2D uRing,uMark;uniform int uRows;out vec4 o;
void main(){vec3 N=normalize(vN),V=normalize(uCam-vP);
  vec2 m=vec2((vU.x-(${m0.toFixed(1)}))/${(m1 - m0).toFixed(1)},(vU.y-.35)/1.35),d=vec2(.0003,.004);float on=step(0.,m.y)*step(m.y,1.)*step(0.,m.x)*step(m.x,1.);
  float ink=texture(uMark,m).r*on,ed=(texture(uMark,m-d).r-texture(uMark,m+d).r)*on;N=normalize(N+vec3(0.,.35,.1)*ed);
  vec3 R=reflect(-V,N),K=key();float nv=max(dot(N,V),0.),sh=1.,ao=0.,near=1e9;vec3 seen=env(R,.02);
  int k=int(floor((atan(vP.z,vP.y)/6.2831853+1.)*${BINS}.));
  for(int i=0;i<uRows;i++){vec4 c0=texelFetch(uRing,ivec2(k%${BINS},i*2),0);if(abs(c0.x-vP.x)>11.+c0.w*4.)continue;
    int st=int(mix(6.,13.,smoothstep(1.5,4.,c0.w)));
    for(int j=-2;j<=2;j++){ivec2 at=ivec2((k+j*st+${BINS * 2})%${BINS},i*2);vec4 s=texelFetch(uRing,at,0);if(s.w<=0.)continue;
      vec3 q=s.xyz-vP;float b=dot(q,K);if(b>0.)sh=min(sh,smoothstep(s.w*.5,s.w*1.6,sqrt(max(dot(q,q)-b*b,0.))));
      ao=max(ao,occ(vP,N,s));float t=hitS(vP,R,s);if(t>0.&&t<near){near=t;vec3 n=normalize(vP+R*t-s.xyz);vec4 c=texelFetch(uRing,at+ivec2(0,1),0);seen=c.w<.5?c.rgb*env(reflect(R,n),.05):c.rgb*irr(n)*.8;}}}
  vec3 lit=irr(N)*(1.-.75*ao)*mix(.45,1.,sh);float F=.05+.95*pow(1.-nv,5.);
  vec3 lac=uLac*lit+seen*F*mix(.5,1.,sh),leaf=vec3(.93,.64,.32)*(env(R,.3)*.6+irr(N)*.42)*(1.-.7*ao)*mix(.5,1.,sh);
  o=vec4(tone(mix(lac,leaf,ink)),1.);}`;

export const CORD_VS = `#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=1) in vec4 aD;uniform mat4 uVP;uniform vec3 uCam;out float vS;
void main(){vS=aD.w;gl_Position=uVP*vec4(aP+normalize(cross(aD.xyz,uCam-aP))*vS*.34,1.);}`;
export const CORD_FS = `#version 300 es
precision highp float;in float vS;out vec4 o;void main(){o=vec4(mix(vec3(.80,.74,.64),vec3(.45,.38,.30),vS*vS),1.);}`;
