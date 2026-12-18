import {ROOT as O,joint as J} from './engine.mjs'
import {bone,number,TAU} from './cast.mjs'
import {ARC,FOOT,BAND,CORNER,HALF,FAR,clamp} from './logic.mjs'
const marine=0x102442,blue=0x1352bc,white=0xfff8db,cyan=0x33d8ff,orange=0xff5811
export function strip(r,x,y,z,u,v,width,color){
 const dx=u-x,dz=v-z,k=.5*width/(Math.hypot(dx,dz)||1),a=dz*k,b=-dx*k
 r.floor(x+a,y,z+b,x-a,z-b,u-a,v-b,color)
 r.floor(x+a,y,z+b,u-a,v-b,u+a,v+b,color)
}
export function circle(r,x,y,z,rad,w,color,start=0,end=TAU,count=44){
 for(let i=0;i<count;i++){
  const a=start+(end-start)*i/count,b=start+(end-start)*(i+1)/count
  const dx=Math.sin(a),dz=Math.cos(a),ux=Math.sin(b),uz=Math.cos(b)
  r.floor(x+rad*dx,y,z+rad*dz,x+rad*ux,z+rad*uz,x+(rad-w)*dx,z+(rad-w)*dz,color)
  if(rad>w)r.floor(x+rad*ux,y,z+rad*uz,x+(rad-w)*ux,z+(rad-w)*uz,x+(rad-w)*dx,z+(rad-w)*dz,color)
 }
}
function hardwood(r,far){
 const zz=z=>far?FAR-z:z
 // Alternating maple strips in a staggered bond. A few pale planks
 // suggest the long reflections from the stadium lamp banks.
 const wood=[0xd99655,0xe0a665,0xe7b272,0xeab072,0xdba263,0xe6ae6c,0xedae65,0xe3a66a,0xde9c59]
 for(let i=0;i<66;i++){
  const x=-7.5+15*(i+.5)/66
  for(let j=-1;j<7;j++){
   const z=j*2.48+((i*31)%9)*.236-1.57
   const a=Math.max(-1.57,z),b=Math.min(HALF,z+2.473)
   if(a>=b)continue
   const col=wood[(i*17+(j+2)*13+i*j+63)%9]
   strip(r,x,0,zz(a),x,zz(b),.2254,col)
   if((j+2*i)%5===0)strip(r,x+.044,.001,zz(a+.02),x+.044,zz(b-.02),.013,col+0x040706)
  }
 }
 const cut=Math.sqrt(ARC**2-CORNER**2)
 const ar=Math.acos(cut/ARC)
 const center=far?Math.PI:0
 const line=(x,z,u,v,w=.057,c=white,y=.014)=>strip(r,x,y,zz(z),u,zz(v),w,c)
 // Deep blue key, pale lane ticks and darker free-throw semicircle.
 line(0,-1.575,0,4.22,4.9,0x1456a8,.006)
 circle(r,0,.008,zz(4.22),1.79,1.79,0x154781)
 for(const s of [-1,1]){
  line(s*2.45,-1.575,s*2.45,4.22)
  for(const z of [.22,1.14,2.06,2.98])line(s*2.45,z,s*2.61,z)
  line(s*7.5,-1.575,s*7.5,HALF,.074)
  line(s*(CORNER-.031),-1.575,s*(CORNER-.031),cut,.062)
  line(s*1.215,0,s*1.215,-.37,.061)
 }
 line(-7.5,-1.575,7.5,-1.575,.072)
 line(-2.45,4.22,2.45,4.22)
 circle(r,0,.014,zz(4.22),1.814,.053,white)
 circle(r,0,.016,zz(0),1.244,.065,white,center-Math.PI*.5,center+Math.PI*.5)
 circle(r,0,.017,zz(0),ARC,.075,white,center-ar,center+ar,96)
 // A dashed perimeter marks the last guaranteed 3-point release.
 const edge=ARC+FOOT+BAND,outer=Math.asin(7.48/edge)
 for(let i=-32;i<32;i++)circle(r,0,.015,zz(0),edge,.039,0xfff1ac,center+i*outer/32,center+(i+.52)*outer/32,1)
}
function centerLogo(r){
 strip(r,-7.5,.015,HALF,7.5,HALF,.085,white)
 circle(r,0,.022,HALF,1.89,1.89,marine,0,TAU,56)
 circle(r,0,.023,HALF,1.825,.032,white)
 circle(r,0,.024,HALF,1.68,.085,blue)
 // Center-court lightning insignia. The faces share an edge, not an area.
 const bolt=(a,b,c,col)=>r.floor(a[0],.026,HALF+a[1],b[0],HALF+b[1],c[0],HALF+c[1],col)
 const a=[.32,-1.38],b=[-.89,.134],c=[-.174,.134],d=[-.33,1.346],e=[.875,-.134],f=[.162,-.134]
 bolt(a,b,c,white);bolt(c,f,a,white)
 bolt(d,e,f,cyan);bolt(f,c,d,cyan)
}
function basket(s,far){
 const {r,g,age,zero,cheer}=s,d=r.solid,z=far?FAR:0,m=J(O,0,0,z,far?Math.PI:0)
 const box=(color,x,y,z,w,h,l)=>d(m,'cube',color,x,y,z,w,h,l)
 // Padded support, cantilever and cantilever truss.
 box(marine,0,.154,-2.7,1.27,.31,1.56)
 d(m,'rounded',0x154797,0,1.07,-2.6,.72,1.87,.68)
 for(const side of [-1,1]){
  bone(r,m,[side*.199,1.59,-2.71],[side*.49,3.44,-.58],.152,marine,'cube')
  bone(r,m,[side*.199,2.92,-2.63],[side*.49,3.44,-.58],.098,marine,'cube')
  bone(r,m,[side*.199,1.51,-2.62],[side*.199,2.97,-2.62],.131,marine,'cube')
 }
 // Open transparent backboard, white target and glowing buzzer trim.
 const rimColor=zero?0x1ff403c:0x1d4f4ff
 for(const side of [-1,1]){
  box(rimColor,side*.882,3.474,-.397,.038,1.077,.062)
  box(rimColor,0,3.474+side*.531,-.397,1.796,.042,.062)
  box(0x1ffffff,side*.292,3.27,-.381,.037,.428,.044)
  box(0x1ffffff,0,3.27+side*.209,-.381,.591,.037,.043)
 }
 box(0x103975,0,2.967,-.403,1.76,.09,.139)
 box(orange,0,3.051,-.301,.158,.064,.178)
 // Real 45cm rim and crossing cords. Distort the net only after a make.
 const swish=cheer>0?.132*Math.sin(Math.min(1,cheer/.32)*Math.PI):0
 const N=18,point=(i,y,rad)=>[rad*Math.sin(TAU*i/N),y,rad*Math.cos(TAU*i/N)]
 for(let i=0;i<N;i++){
  const a=point(i,3.05,.235),b=point(i+1,3.05,.235)
  bone(r,m,a,b,.034,0x1fe4c00)
  const c=point(i+.5,2.833,.177+swish*.24),e=point(i+1,2.631-swish,.147+swish*.54)
  bone(r,m,a,c,.009,0x1ffffff,'cube')
  bone(r,m,b,c,.009,0x1eaf4ff,'cube')
  bone(r,m,c,e,.011,0x1ffffff,'cube')
  bone(r,m,c,point(i,2.631-swish,.147+swish*.54),.009,0x1d3eaff,'cube')
 }
 box(0x080f1d,0,4.386,-.475,1.177,.64,.102)
 box(0x586f92,0,4.026,-.48,.154,.156,.11)
 const digits=Math.ceil(g.remaining*10-1e-8)
 number(r,m,digits>=100?'10':(Math.max(0,digits)/10).toFixed(1),0,4.39,-.409,.403,zero?0x1ff1e13:0x1ff9e34)
 if(zero)s.lamps.push([0,4.4,z,1.24,true])
}
const seats=[0x17376c,0x3765ad,0xb4354b,0xa1b5cf,0xf9b028,0x6796c3,0x296cb1,0x475881]
function stand(s,x,z,angle,n,far){
 const {r,t,cheer}=s,d=r.solid,m=J(O,x,0,z,angle)
 const box=(color,x,y,z,w,h,l)=>d(m,'cube',color,x,y,z,w,h,l)
 const width=n*.63
 const ad=far?0x1be163a:0x11550d3
 box(0x0b172b,0,3.5,-3.85,width+.5,7.6,1.3)
 box(navy,0,.462,0,width,.926,.48)
 box(ad,0,.467,.253,width,.633,.021)
 box(0x1d6f4ff,0,.85,.25,width,.057,.038)
 for(let i=-4;i<=4;i++){
  const px=i*width/9
  for(let k=0;k<3;k++)d(J(m,px+k*.194,.467,.285,0,0,-.52),'cube',0x1efffff,0,0,0,.103,.42,.021)
  box(0x17dd5ff,px-.598,.51,.286,.491,.099,.028)
  box(0x1d4f2ff,px-.655,.39,.286,.37,.038,.028)
 }
 const dark=0x0e1e36
 for(let j=0;j<6;j++){
  const y=j*.5+.42,b=-.6-j*.545
  box(dark,0,y,b,width,.476,.632)
  for(let i=0;i<n;i++){
   if(i%13===4||i%13===5)continue
   const color=seats[(3*i+17*j+4*i*j+Math.floor(i/5))%8]
   const px=(i-(n-1)*.5)*.627
   const amount=(Math.sin(i*14+j*8.5)+1)*.07,py=y+.631+amount
   const rise=cheer>0?.185*(.5+.5*Math.sin(j+t*14+i)):0
   d(m,'top',color,px,py+rise,b,.435,.627,.301)
   d(m,'orb',i%4===1?0x72453a:0xd69874,px,py+.404+rise,b,.247,.307,.248)
   if(i%3!==1)d(m,'post',i%5===0?0x472f38:0x0b1729,px,py+.50+rise,b,.248,.121,.246)
   if((i+j)%4===1)for(const side of [-1,1]){
    const v=J(m,px+.248*side,py+.298+rise,b+.027,0,0,-side*.557)
    d(v,'cube',color,0,.128+rise,0,.118,.545,.157)
   }
  }
 }
 box(0x123563,0,4.69,-3.11,width,.74,.273)
 box(0x131afff,0,4.33,-2.941,width,.035,.112)
 box(0x101938,0,6.17,-3.02,width,2.24,.23)
 for(let i=-4;i<=4;i++){
  const q=i*width/9
  box(marine,q,6.44,-2.38,.787,3.305,.354)
  box(0x1a2c9ff,q,4.71,-2.92,width/16,.133,.064)
  for(let k=-1;k<=1;k++){
   const a=q+k*.428
   box(0x1fffffa,a,5.68,-1.99,.335,.18,.18)
   box(0x1b4daff,a,5.933,-1.99,.335,.129,.18)
  }
  s.lamps.push([m[0]+m[3]*q-m[9]*1.99,5.806,m[2]+m[5]*q-m[11]*1.99,1.21,false])
 }
}
const navy=0x0c1831
export function court(s){
 const {r,far,cam}=s,d=r.solid
 d(O,'cube',marine,0,-.115,HALF,32,.205,43)
 d(O,'cube',0xbd874e,0,-.012,HALF,15,.015,28)
 hardwood(r,far)
 if((far?FAR-cam.cz:cam.cz)>5.5)hardwood(r,!far)
 centerLogo(r)
 basket(s,far)
 stand(s,0,far?FAR+3.76:-3.76,far?Math.PI:0,34,far)
 for(const side of [-1,1]){
  stand(s,side*9.17,HALF,-side*Math.PI*.5,51,side>0)
  for(const j of [-1,1]){
   d(O,'cube',marine,side*11,3.61,HALF+j*18.4,2,8.3,4.5)
  }
 }
 d(O,'cube',0x0b1330,0,8.73,HALF,37,.21,44)
}
