// Les programmes GLSL. Principe : chaque surface est une densité de pigment posée sur du papier
// (Beer-Lambert), jamais une couleur opaque. Les blancs sont du papier laissé vide.
const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
const SS = 'float ss(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}\n';
const COMMON = SS + `
uniform sampler2D uN;uniform vec3 uMist,uLight,uShade,uCam;uniform float uTime,uCamS,uFront,uWhite;
const vec3 PAPER=vec3(.995,.978,.962);
vec4 N(vec2 p){return texture(uN,p);}
vec3 ab(vec3 c){return -log(max(c,vec3(.02)));}`;

export const QUAD_V = HEAD + 'layout(location=0) in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p,.9999,1.);}';

export const SKY_F = HEAD + COMMON + `
in vec2 q;out vec4 o;uniform mat3 uB;uniform vec4 uProj;uniform vec3 uTop,uMid,uLow,uSunC,uR1,uR2,uR3;uniform vec2 uSun;uniform float uSunR;
float ridge(float a,float f,float s){return N(vec2(a*f+s,s*.37+.11)).r*.62+N(vec2(a*f*2.7+s*1.7,s*.71)).r*.26+N(vec2(a*f*7.3+s*2.3,s*.19)).g*.12;}
void main(){
 vec3 r=normalize(uB*vec3((q.x+uProj.z)*uProj.x,(q.y+uProj.w)*uProj.y,-1.));
 float az=atan(r.x,-r.z),el=asin(r.y);vec2 w=vec2(az,el);
 vec4 n1=N(w*vec2(.55,1.5)+vec2(.13+uTime*.0011,.4)),n2=N(w*vec2(1.7,4.3)+vec2(uTime*.0019,.7)),n3=N(w*7.);
 float e=el+(n1.r-.5)*.16+(n2.r-.5)*.05;
 vec3 c=mix(uLow,uMid,ss(.0,.2,e));c=mix(c,uTop,ss(.13,.62,e));
 float dens=.72+(n1.g-.5)*.75+(n2.g-.5)*.4,k=n1.r*.6+n2.r*.33+n3.r*.07+el*.05;
 float cl=ss(.5,.66,k),rim=ss(.42,.5,k)*(1.-cl);                    // nuages : papier réservé
 dens=dens*(1.-cl*mix(.62,.9,uWhite))+rim*.1;
 vec2 sd=vec2(az-uSun.x,el-uSun.y);float sr=(length(sd)+(n2.r-.5)*.012+(n3.g-.5)*.004)/uSunR;
 vec3 A=ab(c)*max(dens,.05);
 A=mix(A,ab(mix(uSunC,vec3(1.,.95,.85),.45))*.8,exp(-sr*7.)*.62);
 A=mix(A,ab(uSunC)*(.72+(n3.r-.5)*.5+ss(.028,.046,sr)*.35),ss(.047,.043,sr)*.93);
 float h3=.115+ridge(az,.17,.21)*.2,h2=.05+ridge(az,.24,.57)*.19,h1=ridge(az,.33,.83)*.155,j=(n3.r-.5)*.006+(n3.g-.5)*.003;
 vec3 cols[3]=vec3[3](uR3,uR2,uR1);float hs[3]=float[3](h3,h2,h1);
 for(int i=0;i<3;i++){float d0=hs[i]+j-el,d=max(d0,0.),m=ss(0.,.0022,d0);
  float g=(.28+1.05*exp(-d*(19.-float(i)*2.))+.32*exp(-d*260.))*(1.+(N(w*vec2(2.2,3.)+float(i)*.3).r-.5)*.9);
  g*=1.-.72*ss(.02,.13,d);A=mix(A,ab(cols[i])*g,m);}
 o=vec4(PAPER*exp(-A),1.);}`;

export const GROUND_V = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aD;uniform mat4 uVP;out vec3 vP,vN;out vec2 vD;void main(){vP=aP;vN=aN;vD=aD;gl_Position=uVP*vec4(aP,1.);}`;

export const GROUND_F = HEAD + COMMON + `
in vec3 vP,vN;in vec2 vD;out vec4 o;uniform sampler2D uMat;uniform vec3 uSunD,uWalk,uSeason;uniform float uUnroll,uLeft;uniform vec2 uLastMat;
const vec3 LV=vec3(.70,.62,.84),RP=vec3(.96,.84,.36),OC=vec3(.89,.77,.47),WN=vec3(.66,.36,.42),RU=vec3(.82,.50,.32),MN=vec3(.60,.77,.68),PK=vec3(.96,.76,.78);
vec3 pick(vec4 w,vec3 a,vec3 b,vec3 c,vec3 d){return ab(a)*w.x+ab(b)*w.y+ab(c)*w.z+ab(d)*w.w;}
void main(){
 float s=vD.y,d=vD.x,ad=abs(d);vec2 g=vP.xz;vec3 V=uCam-vP;float dist=length(V);V/=dist;vec3 n=normalize(vN);
 vec4 a=N(g*.013),b=N(g*vec2(.05,.034)+.3),c=N(g*vec2(.21,.12)+.6),f=N(g*.9);
 // l'année, posée en bandes le long du chemin : été, automne, neige, printemps
 float sn=s+(b.r-.5)*15.+(a.g-.5)*11.+(c.r-.5)*3.;
 float k1=ss(uSeason.x-3.,uSeason.x+3.,sn),k2=ss(uSeason.y-2.5,uSeason.y+2.5,sn),k3=ss(uSeason.z-3.,uSeason.z+3.,sn);
 vec4 W=vec4(1.-k1,k1*(1.-k2),k2*(1.-k3),k3);
 vec3 P=pick(W,vec3(.70,.79,.52),vec3(.90,.72,.42),vec3(.82,.86,.95),vec3(.70,.85,.52));
 P=mix(P,pick(W,vec3(.45,.63,.40),vec3(.77,.48,.31),vec3(.73,.77,.92),vec3(.46,.70,.44)),ss(.38,.64,a.r*.55+b.r*.45));
 P=mix(P,pick(W,OC,vec3(.63,.60,.33),vec3(.92,.88,.94),vec3(.93,.86,.48)),ss(.52,.72,b.g*.7+a.g*.3)*.75);
 float dens=.62+(a.g-.5)*.6+(b.r-.5)*.75+(c.r-.5)*.5;
 // champs en patchwork sur les flancs
 vec2 ff=vec2(g.x*.83-g.y*.42,g.x*.42+g.y*.83)/vec2(17.,11.)+(b.rg-.5)*.22;float row=floor(ff.y)*.37;vec2 id=floor(ff+vec2(row,0.)),fr=fract(ff+vec2(row,0.));
 float h=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
 vec3 fs=h<.26?LV:h<.44?RP:h<.6?OC:h<.75?MN:vec3(.70,.79,.52),fa=h<.24?WN:h<.5?RU:h<.74?OC:vec3(.63,.60,.33),fp=h<.22?PK:h<.4?RP:h<.62?MN:vec3(.58,.78,.46);
 float e=min(min(fr.x,1.-fr.x)*17.,min(fr.y,1.-fr.y)*11.),far=ss(9.,20.,ad+(b.g-.5)*9.)*(1.-ss(96.,118.,s)*step(ad,44.)),rows=.5+.5*sin((h<.5?fr.x*17.:fr.y*11.)*4.6+c.r*2.);
 P=mix(P,pick(W,fs,fa,vec3(.80,.84,.95),fp),far*.86);dens=mix(dens,.66+(b.r-.5)*.8+(c.g-.5)*.4+rows*.16*ss(90.,30.,dist),far);
 dens*=mix(1.,ss(.0,.5,e+(c.r-.5)*.5)*.9+.1,far);dens+=far*.3*ss(1.3,.4,e)*ss(.2,.55,e);
 dens+=(N(g*vec2(1.7,.55)).g-.5)*.55*ss(34.,4.,dist)*(1.-W.z*.7);                 // touches d'herbe
 float drift=ss(.35,.75,b.r*.6+c.r*.4);dens=mix(dens,.16+drift*.42+(f.g-.5)*.12,W.z);  // neige : papier nu, ombres bleues
 float L=dot(n,uSunD);P+=ab(uShade)*clamp(.42-L*.7,0.,.6)*.55;
 float cr=dot(n,V);dens+=ss(.17,.015,cr)*.75*(.6+c.r*.8)*(1.-W.z*.5);
 // le chemin
 float wob=(c.r-.5)*.62+(f.r-.5)*.16,hw=mix(1.,1.24,ss(8.,18.,s)),mt=1.-ss(9.3,10.6,s+(f.r-.5)*1.2);
 float ed=ad+wob*(1.-mt*.93)-hw,pm=ss(.05,-.05,ed)*step(1.5,s);
 dens*=1.-.86*ss(.34,.1,ed)*step(.0,ed)*(1.-mt)*(1.-W.z*.5);                       // liseré de papier blanc
 vec3 PC=mix(ab(vec3(.95,.80,.64)),ab(vec3(.88,.68,.50)),ss(.4,.66,c.g*.6+b.r*.4));PC=mix(PC,mix(ab(vec3(.84,.80,.88)),ab(vec3(.74,.70,.82)),c.g),W.z*.86);
 float pd=.50+(c.r-.5)*.62+(N(g*vec2(.55,.23)).g-.5)*.7+(f.g-.5)*.3+ss(-.34,-.02,ed)*.42;pd+=ss(.22,.0,abs(ad-.45+(b.r-.5)*.4))*.12;pd*=1.-W.z*.3;
 // le tapis de liège : départ du chemin
 vec2 mu=vec2(d/2.+.5,1.-(s-1.5)/8.);float ln=texture(uMat,mu).r;
 vec3 MC=mix(ab(vec3(.87,.67,.47)),ab(vec3(.55,.33,.24)),ln);float md=.86+(f.r-.5)*.5+(c.g-.5)*.35+ln*.5+ss(-.09,-.01,max(ed,1.5-s))*.5;
 PC=mix(PC,MC,mt);pd=mix(pd,md,mt);P=mix(P,PC,pm);dens=mix(dens,pd,pm);dens*=mix(1.,step(s,uUnroll),pm*mt);
 // le tapis sous l'arbre, posé en travers
 {vec2 q=vec2(g.x-uLastMat.x,s-uLastMat.y);q.x+=q.y*.1;vec2 hf=vec2(1.06,.5);float m=ss(.03,-.03,max(abs(q.x)-hf.x,abs(q.y)-hf.y)+(f.r-.5)*.04)*uLeft;
  float l2=texture(uMat,vec2(q.y/hf.y*.5+.5,q.x/hf.x*.36+.45)).r;P=mix(P,mix(ab(vec3(.84,.62,.42)),ab(vec3(.55,.33,.24)),l2),m);
  dens=mix(dens,.95+(f.r-.5)*.4+l2*.4+ss(-.1,-.01,max(abs(q.x)-hf.x,abs(q.y)-hf.y))*.5,m);}
 {vec2 w=vec2(g.x-uWalk.x,s-uWalk.y);w.y+=.45;w.x+=w.y*.55;float sh=exp(-dot(w*vec2(3.2,1.05),w*vec2(3.2,1.05)))*uWalk.z;dens+=.55*sh;P+=ab(uShade)*.3*sh;}
 // pétales tombés autour de l'arbre
 {float r=length(vec2(g.x*.8,s-${'117.'}));float p=ss(.60,.68,N(g*1.35).r)*ss(17.,5.,r)*(1.-pm*.4);P=mix(P,ab(vec3(.97,.74,.76)),p*.85);dens=mix(dens,.85,p*.8);}
 // la peinture avance avec les pas : au-delà, crayon sur papier
 float fr0=(uFront-s)+(a.r-.5)*26.+(b.r-.5)*15.+(c.r-.5)*5.,pt=ss(-2.,9.,fr0),wet=ss(-2.,1.5,fr0)*ss(7.,1.5,fr0);
 dens=max(dens,.04);dens*=mix(.34,1.,pt);dens+=wet*.32*(1.-W.z*.6);
 vec3 A=P*dens;
 float pen=ss(1.7,.5,abs(ed)/max(fwidth(ed),1e-4))*(.45+f.r);pen=max(pen*.55,ss(.07,.01,cr)*.75);
 A+=ab(vec3(.42,.38,.44))*pen*(1.-pt)*.62*(1.-mt);
 float mi=1.-exp(-max(0.,dist-14.)*.0105);A=mix(A,ab(uMist)*.75,mi*.62);
 o=vec4(PAPER*exp(-A)*mix(vec3(1.),uLight,.7),1.);}`;

// Sprites instanciés. iM = (balancement, hasard, réglage, genre) ; genres :
// 0 plante qui pousse, 1 fleurs du cerisier, 2 particule, 3 objet dressé, 4 personne, 5 objet suspendu
export const SPRITE_V = HEAD + SS + `
layout(location=0) in vec2 aC;layout(location=1) in vec3 iP;layout(location=2) in vec2 iS;layout(location=3) in vec4 iU;layout(location=4) in vec4 iM;layout(location=5) in vec4 iT;
uniform mat4 uVP;uniform vec3 uR,uU,uCam,uFall;uniform float uTime,uCamS,uBloom,uBreath,uFront;uniform vec2 uGrow;out vec2 vU;out vec4 vT;out float vD,vF,vW,vB;
void main(){
 vB=iM.w<.5?aC.y:1.;vec3 p=iP;vec2 c=aC;float k=iM.w,g=1.,h=iM.y;vec3 up=k<.5?vec3(0.,1.,0.):uU;vT=iT;vW=1.;
 if(k<.5){g=ss(uGrow.x,uGrow.y,iM.z-uCamS+fract(h*7.)*9.);g=1.-pow(1.-g,2.2)*(1.+1.4*g);c.y*=g;c.x*=mix(.55,1.,g);}
 else if(k<1.5){g=ss(iM.z,iM.z+.22,uBloom)*(1.+.035*uBreath);c=(c-vec2(0.,.5))*g;}
 else if(k<2.5){
  float grp=iM.z,t=uTime*(.35+fract(h*3.)*.3)+h*20.,slow=grp>.5&&grp<1.5?.55:1.;vec3 b=vec3(26.,15.,30.);
  vec3 q=iP+vec3(sin(t*.7+h)*1.6-t*.55,-t*.9*slow,cos(t*.5)*1.2);p=mod(q,b)-b*.5+uCam+vec3(0.,1.5,-11.);
  float an=t*1.7+h*9.,vis=grp<.5?uFall.x:grp<1.5?uFall.y:uFall.z;c=mat2(cos(an),sin(an),-sin(an),cos(an))*(c-vec2(0.,.5));c.x*=grp>.5&&grp<1.5?1.:.35+.65*abs(cos(t*2.1));
  g=ss(fract(h*13.7)-.08,fract(h*13.7)+.02,vis);c*=g;}
 else if(k>3.5&&k<4.5)vW=iM.z;
 vec2 off;
 if(k>4.5){float an=(sin(uTime*1.3+h*6.3)*.6+sin(uTime*2.1+h*11.)*.3)*iM.x;vec2 z=vec2(c.x*iS.x,(c.y-1.)*iS.y);off=mat2(cos(an),sin(an),-sin(an),cos(an))*z;}
 else{float sw=iM.x*c.y*c.y*(sin(uTime*1.1+h*6.3+p.x*.35)+.5*sin(uTime*2.3+h*11.+p.z*.2));off=vec2(c.x*iS.x+(k<.5||k>2.5?sw*iS.y:sin(uTime*.9+h*6.3)*iM.x),c.y*iS.y);}
 p+=uR*off.x+up*off.y;
 vU=vec2(mix(iU.x,iU.z,aC.x+.5),mix(iU.w,iU.y,aC.y));vD=distance(p,uCam);
 if(k>2.5&&k<3.5)vT.a*=mix(.42,1.,ss(-4.,14.,uFront-iM.z));
 vF=k;gl_Position=uVP*vec4(p,1.);if(k>3.5&&k<4.5){vec4 z=uVP*vec4(p+normalize(uCam-p)*.9,1.);gl_Position.z=z.z/z.w*gl_Position.w;}if(g<.01)gl_Position=vec4(2.,2.,2.,1.);}`;

export const SPRITE_F = HEAD + COMMON + `
in vec2 vU;in vec4 vT;in float vD,vF,vW,vB;uniform sampler2D uA;out vec4 o;
void main(){
 vec4 t=texture(uA,vU);if(t.a<.012)discard;
 if(vW<.999){float n=N(vU*2.3).r*.62+N(vU*6.1).g*.38,m=ss(n*.3,n*.3+.7,vW);t*=m;} // l'eau emporte la peinture
 t*=vT.a*ss(vF<.5?1.8:.9,vF<.5?4.4:3.,vD)*ss(.03,.30,vB+(N(vU*14.).r-.5)*.26);t.rgb*=vT.rgb*mix(vec3(1.),uLight,.6);
 float mi=1.-exp(-max(0.,vD-14.)*.0095);t.rgb=mix(t.rgb,mix(uMist,PAPER,.25)*t.a,mi*(vF>.5&&vF<1.5?.34:.6));o=t;}`;

export const TRUNK_V = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec2 aD;uniform mat4 uVP;uniform float uTime;out vec3 vP,vN;out vec2 vD;void main(){vP=aP;vN=aN;vD=aD;vec3 p=aP;p.x+=sin(uTime*.9+aP.y*.4)*.018*aD.y;gl_Position=uVP*vec4(p,1.);}`;

export const TRUNK_F = HEAD + COMMON + `
in vec3 vP,vN;in vec2 vD;out vec4 o;uniform vec3 uSunD;
void main(){
 vec3 V=normalize(uCam-vP),n=normalize(vN);float dist=distance(uCam,vP);vec4 a=N(vec2(vD.x*.8,vP.y*.11)),b=N(vP.xy*.4+vP.z*.3);
 vec4 k=N(vec2(vD.x*2.4+b.r*.35,vP.y*.05+vP.x*.04));float L=dot(n,uSunD)+(b.r-.5)*.55+(a.r-.5)*.25,sh=ss(.34,.26,L);
 vec3 A=ab(vec3(.66,.50,.44))*(.44+(b.g-.5)*.4+sh*.55+ss(.07,.0,abs(L-.30))*.22)+ab(uShade)*sh*.3+ab(vec3(.40,.28,.27))*ss(.52,.76,k.r)*.26;
 A*=1.+ss(.45,.05,dot(n,V))*.15;float mi=1.-exp(-max(0.,dist-14.)*.0095);A=mix(A,ab(uMist)*.7,mi*.5);
 o=vec4(PAPER*exp(-A)*mix(vec3(1.),uLight,.6),1.);}`;

// Dernière passe : le grain du papier, le pigment qui se dépose aux bords, et le papier dégagé pour le texte.
export const POST_F = HEAD + SS + `
in vec2 q;out vec4 o;uniform sampler2D uS,uN;uniform vec2 uRes;uniform vec3 uCut;uniform float uAmt,uReveal,uAsp,uEdge,uUnit;const vec3 PAPER=vec3(.995,.978,.962);
void main(){
 vec2 uv=q*.5+.5,px=uv*uRes/uUnit;vec4 n=texture(uN,px/410.),m=texture(uN,px/1500.+.3),k=texture(uN,px/173.);
 vec2 w=((n.rg-.5)*5.+(k.rg-.5)*2.6)*uUnit/uRes,e=vec2(3.*uUnit,0.);vec3 c=texture(uS,uv+w).rgb;
 vec3 bl=(texture(uS,uv+w+e.xy/uRes).rgb+texture(uS,uv+w-e.xy/uRes).rgb+texture(uS,uv+w+e.yx/uRes).rgb+texture(uS,uv+w-e.yx/uRes).rgb)*.25;
 float ed=dot(bl-c,vec3(.33));c*=1.-clamp(ed*1.3,0.,.24);
 float gr=(k.b-.5)*.105+(n.b-.5)*.07,lum=dot(c,vec3(.3,.6,.1));c*=1.+gr*(1.25-lum);c=mix(c,c*c*1.04,.10+(m.r-.5)*.34);
 float cut=dot(uv,uCut.xy)-uCut.z+(m.r-.5)*.11+(n.r-.5)*.022+(k.r-.5)*.008,hole=ss(.0,.004,cut),keep=mix(1.,hole,uAmt);
 c=mix(c,c*c,ss(.012,.0,cut)*hole*uAmt*.7);
 float rv=uReveal*1.75-length((uv-vec2(.6,.2))*vec2(uAsp,1.)*vec2(.62,.8))+(m.r-.5)*.55+(n.r-.5)*.18,r1=ss(.0,.03,rv);
 c*=1.-.22*ss(.12,.0,rv)*r1*(1.-ss(.9,1.,uReveal));keep*=mix(r1,1.,step(1.,uReveal));
 vec2 bd=min(px,uRes/uUnit-px);float bb=min(bd.x,bd.y)+(n.r-.5)*34.+(k.r-.5)*9.;keep*=mix(1.,ss(0.,3.,bb-uEdge),step(.5,uEdge));
 vec3 pp=PAPER*(1.+(k.b-.5)*.018+(n.b-.5)*.012);o=vec4(mix(pp,c,keep),1.);}`;
