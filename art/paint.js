// Petit moteur d'aquarelle hors-ligne : masque -> densité de pigment -> papier.
export const rng=(s=>()=>((s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),(s^s>>>14)>>>0)/4294967296));
const hash=(x,y,s)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(s,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export function vnoise(x,y,s=1){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
 return (hash(xi,yi,s)*(1-u)+hash(xi+1,yi,s)*u)*(1-v)+(hash(xi,yi+1,s)*(1-u)+hash(xi+1,yi+1,s)*u)*v}
export function fbm(x,y,s=1,o=4){let a=.5,f=1,r=0,n=0;for(let i=0;i<o;i++){r+=a*vnoise(x*f,y*f,s+i*17);n+=a;a*=.5;f*=2.03}return r/n}
export function blur(src,w,h,r){r=Math.max(1,Math.round(r));let a=src,b=new Float32Array(w*h);for(let p=0;p<2;p++){
 for(let y=0;y<h;y++){let s=0;for(let x=-r;x<=r;x++)s+=a[y*w+Math.min(w-1,Math.max(0,x))];for(let x=0;x<w;x++){b[y*w+x]=s/(2*r+1);s+=a[y*w+Math.min(w-1,x+r+1)]-a[y*w+Math.max(0,x-r)]}}
 const c=new Float32Array(w*h);for(let x=0;x<w;x++){let s=0;for(let y=-r;y<=r;y++)s+=b[Math.min(h-1,Math.max(0,y))*w+x];for(let y=0;y<h;y++){c[y*w+x]=s/(2*r+1);s+=b[Math.min(h-1,y+r+1)*w+x]-b[Math.max(0,y-r)*w+x]}}a=c}return a}
export const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
export class Sheet{
 constructor(w,h,seed=1){this.w=w;this.h=h;this.seed=seed;this.A=[0,1,2].map(()=>new Float32Array(w*h));this.C=new Float32Array(w*h);this.cv=new OffscreenCanvas(w,h);this.g=this.cv.getContext('2d',{willReadFrequently:true})}
 // draw(g) dessine en blanc le masque ; options = comportement de l'eau
 wash(draw,{color='#e8a08c',density=1,edge=.9,edgeR=4,warp=3,warpF=.035,grain=.35,mottle=.5,mottleF=.012,soft=0,cover=1,grad=null,lift=0}={}){
  const{w,h,g}=this,s=this.seed=this.seed+101;g.clearRect(0,0,w,h);g.fillStyle=g.strokeStyle='#fff';g.lineCap=g.lineJoin='round';g.save();draw(g);g.restore();
  const d=g.getImageData(0,0,w,h).data,m0=new Float32Array(w*h);for(let i=0;i<w*h;i++)m0[i]=d[i*4+3]/255;
  let m=new Float32Array(w*h);const wF=warpF;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const nx=(fbm(x*wF,y*wF,s,3)-.5)*2*warp*1.6+(vnoise(x*.21,y*.21,s+5)-.5)*warp*.55,ny=(fbm(x*wF+40,y*wF+9,s+3,3)-.5)*2*warp*1.6+(vnoise(x*.21+7,y*.21,s+6)-.5)*warp*.55;
   const sx=Math.min(w-1.01,Math.max(0,x+nx)),sy=Math.min(h-1.01,Math.max(0,y+ny)),x0=sx|0,y0=sy|0,fx=sx-x0,fy=sy-y0,i=y0*w+x0;
   m[y*w+x]=(m0[i]*(1-fx)+m0[i+1]*fx)*(1-fy)+(m0[i+w]*(1-fx)+m0[i+w+1]*fx)*fy}
  if(soft)m=blur(m,w,h,soft);
  const b=blur(m,w,h,edgeR),p=hex(color).map(c=>-Math.log(Math.max(.012,c)));
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(m[i]<.004)continue;
   const e=Math.max(0,m[i]-b[i])*2,mo=fbm(x*mottleF,y*mottleF,s+9,4),gr=vnoise(x*.55,y*.55,77)*.6+vnoise(x*.23,y*.23,78)*.4;
   let D=density*m[i]*(1+(mo-.5)*2*mottle)*(1+(gr-.5)*2*grain)*(1-.22*edge)+density*edge*e*m[i]*1.15;
   if(grad)D*=grad(x/w,y/h);D=Math.max(0,D);
   if(lift){const l=1-lift*m[i];this.A[0][i]*=l;this.A[1][i]*=l;this.A[2][i]*=l}
   for(let k=0;k<3;k++)this.A[k][i]+=p[k]*D;
   const c=Math.min(1,m[i]*cover);this.C[i]=1-(1-this.C[i])*(1-c)}
  return this}
 toCanvas(paper=[1,.985,.97]){const{w,h}=this,o=new OffscreenCanvas(w,h),g=o.getContext('2d'),im=g.createImageData(w,h);
  for(let i=0;i<w*h;i++){for(let k=0;k<3;k++)im.data[i*4+k]=255*Math.min(1,paper[k]*Math.exp(-this.A[k][i]));im.data[i*4+3]=255*this.C[i]}g.putImageData(im,0,0);return o}
}
