import {joint as J,ROOT} from './engine.mjs'
import {clamp,mix} from './logic.mjs'
export const TAU=Math.PI*2
const navy=0x0b1a35,white=0xf3f8ff,slate=0x314663,burgundy=0x841228,scarlet=0xe2223c
const skins=[0xf1cdb0,0x945439,0xe1a073,0x794228]
const hair=[0x191822,0x181322,0x342522,0x191422]
const heroHair=0x18151a
// The cropped crown, fringe, and eyelids have volume. The same head goes
// through the title, play, replay, and every ending without a photo overlay.
function heroHead(r,m,skin,mood){
 const d=r.solid,smile=mood==='smile',sad=mood==='sad'
 d(m,'heroJaw',skin,0,0,.010,.233,.318,.249)
 d(m,'crop',heroHair,0,.069,-.018,.241,.252,.282)
 // All fringe tips sit along one horizontal line, with small uneven teeth.
 // The sides curve backward around the temples, not down in a diagonal sweep.
 const locks=[
  [-.102,.054,.062,-.21,.031,.064,.069],[-.085,.048,.087,-.12,.033,.075,.059],
  [-.067,.056,.104,-.10,.033,.069,.054],[-.047,.049,.115,-.13,.035,.082,.06],
  [-.025,.052,.123,.08,.035,.073,.058],[-.004,.045,.125,-.055,.035,.086,.056],
  [.017,.056,.125,.12,.035,.069,.053],[.038,.048,.12,.05,.037,.082,.058],
  [.057,.054,.11,-.045,.034,.072,.056],[.078,.046,.095,.13,.033,.083,.065],
  [.098,.051,.071,.18,.034,.071,.069]
 ]
 for(let i=0;i<locks.length;i++){
  const [x,tip,z,roll,w,h,depth]=locks[i]
  d(J(m,x,tip+h*.5,z,x*5,-.08,roll),'fringe',i%3===1?0x211c20:heroHair,0,0,0,w,h,depth)
 }
 for(const side of [-1,1]){
  const ear=J(m,.11*side,-.015,-.004,side*.58)
  d(ear,'sphere',skin,0,0,0,.042,.075,.031)
  d(ear,'orb',0xbe907c,0,-.003,.016,.021,.042,.008)
  d(J(m,.102*side,.025,.026,side*.8,.22,side*.15),'fringe',heroHair,0,0,0,.033,.088,.069)
  const eye=J(m,.048*side,-.009,.119,side*.41,0,side*(sad?-.11:.075))
  d(eye,'eyeLens',0x4a3833,0,0,0,.063,.022,.024)
  d(eye,'eyeLens',0xf9f0e3,-side*.001,-.0015,.008,.051,.015,.012)
  d(eye,'sphere',0x352724,-side*.003,-.001,.013,.019,.016,.01)
  d(eye,'sphere',0x17151a,-side*.003,-.001,.018,.009,.01,.004)
  d(eye,'orb',0xfff8ec,-side*.006,.002,.019,.004,.004,.003)
  const brow=J(eye,0,smile?.031:(sad?.026:.023),.001,0,0,side*(sad?-.14:.07))
  d(brow,'eyeLens',heroHair,0,0,0,.066,smile?.011:.014,.024)
  d(m,'orb',0x9a6558,.011*side,-.06,.145,.011,.004,.006)
 }
 const nose=J(m,0,-.03,.123,0,-.27)
 d(nose,'sphere',skin,0,0,0,.033,.075,.041)
 d(m,'sphere',skin,0,-.05,.140,.037,.026,.031)
 if(smile){
  d(m,'sphere',0x60252b,0,-.093,.127,.083,.042,.022)
  d(m,'sphere',0xfff2e1,0,-.084,.136,.067,.016,.012)
 }else{
  d(m,'eyeLens',0x905750,0,-.092,.124,.067,.009,.018)
  d(m,'sphere',0xd8a08e,0,-.1,.124,.047,.009,.015)
 }
}

// A continuous jaw with different planes for the bridge, brow, cheek and
// iris. Body silhouettes stay distinct from the narrower neck and face.
function face(r,m,id,skin,mood){
 if(id===0){heroHead(r,m,skin,mood);return}
 const d=r.solid,shade=skin-0x21181a,temple=hair[id]
 d(m,'jaw',skin,0,0,.008,.224,.306,.263)
 d(m,'cap',temple,0,.109,-.013,.235,.14,.268)
 d(m,'sphere',temple,0,.061,-.068,.222,.201,.179)
 const nose=J(m,0,-.027,.14,0,-.348)
 d(nose,'sphere',skin,0,0,0,.028,.073,.036)
 d(m,'sphere',skin,0,-.055,.155,.032,.024,.028)
 for(const side of [-1,1]){
  const ear=J(m,.106*side,-.013,.001,side*.574)
  d(ear,'sphere',skin,0,0,0,.048,.071,.031)
  d(ear,'orb',shade,0,-.003,.016,.025,.042,.009)
  d(m,'sphere',temple,.099*side,.043,.016,.025,.082,.082)
  const eye=J(m,.044*side,-.009,.129,side*.394)
  d(eye,'sphere',shade,0,.006,.003,.054,.027,.012)
  d(eye,'sphere',0xece6ce,0,.001,.007,.041,.012,.011)
  d(eye,'sphere',0x2b1918,-side*.003,.001,.013,.015,.015,.009)
  d(eye,'orb',0xffffff,-side*.005,.005,.017,.004,.005,.004)
  const brow=J(eye,0,mood==='smile'?.031:.023,.008,0,0,side*(mood==='sad'?-.342:.146))
  d(brow,'sphere',temple,0,0,0,.059,.011,.016)
  d(m,'orb',shade,.012*side,-.061,.148,.014,.007,.009)
  d(m,'orb',0x542c25,.01*side,-.062,.156,.009,.004,.007)
 }
 if(mood==='smile'){
  d(m,'sphere',0x571d22,0,-.091,.13,.085,.041,.017)
  d(m,'sphere',0xfff7e9,0,-.084,.137,.071,.018,.009)
  for(const s of [-1,1])bone(r,m,[s*.022,-.084,.135],[s*.049,-.072,.122],.01,0x541e18)
 }else{
 d(m,'sphere',shade,0,-.093,.13,.062,.011,.009)
 d(m,'sphere',0x54261f,0,-.088,.132,.063,.006,.008)
 d(m,'sphere',skin,0,-.098,.131,.041,.009,.009)
 }
 const count=id===1?19:15
 for(let i=0;i<count;i++){
  const a=i*TAU/count,rad=id===1?.078:.077
  const tuft=J(m,rad*Math.sin(a),.133+.008*Math.cos(3*a),rad*1.14*Math.cos(a),a,0,.24)
  d(tuft,'curl',temple+(i%3===0?0x090808:0),0,0,0,.071,.081+.07*(id===1)+.019*Math.sin(7*a),.079)
 }
 if(id===1){
  d(m,'rounded',white,0,.083,0,.255,.035,.284)
  d(m,'cube',navy,0,.081,.139,.026,.011,.004)
 }
}

// The second local axis lies along the bone between two landmarks.
// This keeps the elbow, wrist, knee and ankle joined throughout the stride.
export function bone(r,m,a,b,width,color,shape='post',depth=width){
 const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],h=Math.hypot(dx,dy,dz)
 if(h<.0001)return
 const u=dx/h,v=dy/h,w=dz/h,k=Math.hypot(u,v)
 const x=k>1e-5?v/k:1,y=k>1e-5?-u/k:0
 const n=J(m,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5)
 for(let i=0;i<3;i++){
  const px=m[3+i],py=m[6+i],pz=m[9+i]
  n[3+i]=px*x+py*y
  n[6+i]=px*u+py*v+pz*w
  n[9+i]=(px*y-py*x)*w+pz*k
 }
 r.solid(n,shape,color,0,0,0,width,h+.008,depth)
}
const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
// Seven segments appear on the overhead game clock as well as the vests.
export function number(r,m,value,x,y,z,h,c){
 const d=r.solid,chars=String(value)
 for(let i=0;i<chars.length;i++){
  const a=x+(i-(chars.length-1)*.5)*h*.75
  if(chars[i]==='.'){d(m,'cube',c,a,y-h*.44,z,h*.16,h*.16,.01);continue}
  for(const part of digits[+chars[i]]){
   const hBar='adg'.includes(part)
   const dx=hBar?0:'bc'.includes(part)?.242:-.242
   const dy=part==='g'?0:part==='a'?.43:part==='d'?-.43:'bf'.includes(part)?.218:-.218
   d(m,'cube',c,a+h*dx,y+h*dy,z,h*(hBar?.562:.144),h*(hBar?.134:.49),.009)
  }
 }
}
export function ball(r,x,y,z,t){
 const b=J(ROOT,x,y,z,t*2.7,-t*5.1,.41),d=r.solid
 d(b,'ball',0xf06314,0,0,0,.25,.25,.25)
 for(let k=0;k<4;k++){
  const q=J(b,0,0,0,k===1?Math.PI*.5:0,k>=2?Math.PI*.5:0)
  let last=null
  for(let i=0;i<=24;i++){
   const a=TAU*i/24
   const third=k<2?0:(k===2?1:-1)*(.048+.025*Math.sin(2*a))
   const rad=Math.sqrt(.125**2-third*third)
   const next=[Math.cos(a)*rad,Math.sin(a)*rad,third]
   if(last)bone(r,q,last,next,.0076,0x352027,'cube')
   last=next
  }
 }
}
export function bounce(g){
 const a=g.player,yaw=Math.atan2(-a.x,-a.z)
 const side=.418*g.ballHand,height=.143+.829*Math.pow(Math.abs(Math.cos(Math.PI*g.dribble)),.78)
 const reach=.287+.054*Math.sin(a.step)
 return {x:a.x+side*Math.cos(yaw)+reach*Math.sin(yaw),y:height,z:a.z-side*Math.sin(yaw)+reach*Math.cos(yaw)}
}
export function athlete(r,a,opts){
 const {yaw,role,t,aim=0,jump=0,guard=0,pose=null,hand=1,dribble=.8,pass=0,reach=0,contest=0}=opts
 const home=role===0,skin=skins[role],jersey=home?scarlet:white
 const trim=home?burgundy:navy,ink=home?white:navy,accent=home?white:slate
 const size=[1,1.034,.978,1.066][role],d=r.solid
 const stride=Math.sin(a.step)*a.speed*(1-aim),swing=Math.cos(a.step)
 const crouch=home?.147:.218
 const root=J(ROOT,a.x,jump,a.z,yaw)
 for(let i=3;i<12;i++)root[i]*=size
 const lift=(1-aim)*(crouch+.034*Math.abs(stride))+.014*Math.sin(t*6+role)
 const hip=pose?.hip??1.02-lift,shift=.028*stride
 const body=J(root,shift,hip,0,.1*stride,pose?.tilt??(.169+.085*a.speed)*(1-aim),-.04*stride)
 // Fitted jersey, broad shoulder yoke, neckline and contrast ribbing.
 d(body,'chest',jersey,0,.289,0,.496,.598,.282)
 d(body,'round',trim,0,.01,0,.442,.065,.279)
 d(body,'round',jersey,0,-.071,0,.449,.131,.284)
 d(body,'post',skin,0,.585,.012,.166,.184,.156)
 d(body,'round',trim,0,.565,.006,.251,.057,.202)
 d(body,'round',skin,0,.59,.015,.186,.048,.169)
 d(body,'chest',jersey,0,.524,.002,.499,.107,.253)
 for(const s of [-1,1]){
  bone(r,body,[0,.462,.139],[s*.139,.542,.11],.026,trim,'tube')
  bone(r,body,[0,.453,.139],[s*.13,.525,.115],.009,accent,'tube')
  bone(r,body,[s*.073,.47,.132],[s*.178,.471,.085],.012,accent,'cube')
 }
 d(body,'cube',accent,.113,.507,.123,.05,.023,.012)
 d(body,'cube',trim,0,.463,-.148,.23,.023,.008)
 d(body,'cube',ink,0,.481,-.149,.176,.011,.009)
 number(r,J(body,0,0,0,Math.PI),a.id,0,.306,.157,home?.243:.191,ink)
 number(r,body,a.id,0,.328,.145,.162,ink)
 const head=J(body,0,.76,.026,0,pose?.head??-.157-.21*aim-.085*guard,.012*swing)
 face(r,head,role,skin,pose?.mood)
 for(const s of [-1,1]){
  d(body,'round',trim,s*.217,.305,0,.033,.445,.2)
  d(body,'cube',accent,s*.225,.25,.062,.018,.26,.019)
  // Running gait with an independently offset planting foot.
  const side=.164*s,slide=home?.103:.224
  const limbs=pose?.limbs(s)
  const toe=limbs?.toe??[side+s*slide-.074*stride,.107+Math.max(0,-s*swing)*a.speed*.26,
   -.035+s*(stride*.413+.054)+Math.min(0,s*stride)*.082]
  if(jump<.09)r.shadow(root[0]+root[3]*toe[0]+root[9]*toe[2],root[2]+root[5]*toe[0]+root[11]*toe[2],.224,.253,.69,.035)
  const knee=limbs?.knee??[side+s*.074,.526-lift*.527+Math.max(0,-s*swing)*a.speed*.142,
    .205-.13*aim+s*stride*.21]
  const leg=[shift+s*.108,hip-.032,0],end=knee.map((n,i)=>mix(leg[i],n,.846))
  bone(r,root,knee,leg,.188,skin,'bicep')
  bone(r,root,leg,end,.245,jersey,'shorts',.262)
  bone(r,root,end,end.map((n,i)=>mix(n,knee[i],.37)),.247,trim,'round',.265)
  bone(r,root,leg.map((n,i)=>n+(i?0:s*.112)),end.map((n,i)=>n+(i?0:s*.106)),.046,trim,'cube',.049)
  d(root,'sphere',skin,...knee,.147,.173,.153)
  const kneePad=(role===0&&s===1)||(role===2&&s===-1)
  bone(r,root,toe,knee,.137,kneePad?navy:skin,'calf',.144)
  if(kneePad)d(root,'sphere',navy,...knee,.166,.206,.151)
  bone(r,root,toe,toe.map((n,i)=>mix(n,knee[i],.38)),.127,white,'round')
  const foot=J(root,...toe,.182*s,limbs?.footTilt??.1*Math.min(0,stride*s))
  d(foot,'shoe',home?scarlet:navy,0,-.014,.052,.15,.142,.307)
  d(foot,'round',white,0,-.086,.054,.157,.046,.315)
  d(foot,'round',home?burgundy:slate,0,-.062,.041,.159,.032,.256)
  d(foot,'cube',white,0,.013,.122,.082,.021,.047)
  // Shoulders and fingers travel from dribble or defensive reach to a
  // raised shooting / blocking pose without changing the world release.
  const sh=[s*.229,.484,.001]
  d(body,'sphere',skin,...sh,.17,.174,.175)
  d(body,'round',trim,s*.204,.448,-.019,.05,.208,.232)
  const arm=home&&s===-1?navy:skin
  if(limbs){
   const {elbow,wrist,gesture}=limbs
   const shoulder=[sh[0],hip+sh[1]*Math.cos(pose.tilt)-sh[2]*Math.sin(pose.tilt),
                        sh[1]*Math.sin(pose.tilt)+sh[2]*Math.cos(pose.tilt)]
   bone(r,root,elbow,shoulder,.149,skin,'bicep')
   d(root,'sphere',skin,...elbow,.118,.128,.119)
   bone(r,root,wrist,elbow,.115,arm,'calf')
   bone(r,root,wrist,wrist.map((n,i)=>mix(n,elbow[i],.15)),.099,home?scarlet:white,'round')
   const palm=J(root,...wrist)
   if(gesture==='plant'){
    r.shadow(palm[0]+palm[9]*.061,palm[2]+palm[11]*.061,.133,.176,.72,.029)
    d(palm,'orb',skin,0,-.026,.043,.119,.076,.129)
    for(let i=0;i<4;i++){
     const x=(i-1.5)*.026
     bone(r,palm,[x,-.034,.067],[x*1.44,-.049,.159-Math.abs(i-1)*.009],.027,skin,'calf')
    }
    bone(r,palm,[-s*.037,-.029,.026],[-s*.086,-.051,.082],.035,skin,'calf')
   }else if(gesture==='grip'){
    d(palm,'orb',skin,.004,0,.059,.087,.13,.131)
    d(palm,'orb',skin,.038,.046,.059,.049,.067,.115)
    for(let i=0;i<4;i++)d(palm,'calf',skin,.052,.026-i*.021,.111,.046,.029,.077)
   }else{
    const up=gesture==='fist'?1:-1
    d(palm,'orb',skin,0,.053*up,.009,.11,.135,.103)
    d(palm,'orb',skin,-s*.042,.052*up,.043,.045,.085,.052)
    for(let i=0;i<4;i++)d(palm,'calf',skin,(i-1.5)*.023,up===1?.081:-.128,.046,.027,up===1?.056:.084,.039)
   }
   continue
  }
  const hasBall=home&&hand!==0&&hand*s>=0
  const elbow=home?[s*(hasBall?.393:.424),hasBall?.245+.071*dribble:.23,.133-s*stride*.12]:
       [s*.532,.404+.07*Math.sin(t*6+role),.056]
  const wrist=home?[s*(hasBall?.408:.461),hasBall?-.109+.35*dribble:-.057,.382-s*stride*.13]:
       [s*.774,.32+guard*.232+.052*Math.cos(t*8+s),.146]
  const handUp=[[s*.198,.751,.155],[s*.111,1.054,.23]]
  const liftArm=clamp(aim,0,1)
  for(let k=0;k<3;k++){
   elbow[k]=mix(elbow[k],handUp[0][k],liftArm)
   wrist[k]=mix(wrist[k],handUp[1][k],liftArm)
  }
  if(contest>0){
   // Two open hands; the lead hand reaches ahead, the other fans out.
   const elbows=[s*.32,s<0?.71:.57,.26],wrists=[s*.40,s<0?.99:.76,s<0?.46:.30]
   for(let k=0;k<3;k++){
    elbow[k]=mix(elbow[k],elbows[k],contest)
    wrist[k]=mix(wrist[k],wrists[k],contest)
   }
  }
  const extend=Math.max(pass,reach)
  if(extend>0){
   const hands=[[s*.232,.435,.263],[s*(pass>reach?.111:.19),.401,.536]]
   for(let k=0;k<3;k++){
    elbow[k]=mix(elbow[k],hands[0][k],extend)
    wrist[k]=mix(wrist[k],hands[1][k],extend)
   }
  }
  bone(r,body,elbow,sh,.149,skin,'bicep')
  d(body,'sphere',skin,...elbow,.118,.128,.119)
  bone(r,body,wrist,elbow,.115,arm,'calf')
  bone(r,body,wrist,wrist.map((n,i)=>mix(n,elbow[i],.146)),.099,home?scarlet:white,'round')
  const palm=J(body,...wrist,0,contest>.55?Math.PI:home?-.54:-.74,s*.22)
  d(palm,'orb',skin,0,aim*.066-.026,.037,.109,.136,.079)
  d(J(palm,-.044*s,.007,.057,0,-.45,-s*.47),'calf',skin,0,-.012,0,.03,.068,.033)
  for(let i=-1;i<3;i++)d(palm,'calf',skin,.022*(i-.5),aim*.12-.059,.069,.024,.095-.012*Math.abs(i-.5),.029)
 }
}
