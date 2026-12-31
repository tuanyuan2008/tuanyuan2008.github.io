let bouquet,bearSpot=-1,found=false
// Window mullion, desk trestle, piano leg, trailing vine, bookcase.
const hiding=[[130,84],[98,287],[366,238],[82,493],[629,145]]
let bearQueue=[]
function relocateBear(){
 let prior=bearSpot
 try{
  const saved=JSON.parse(localStorage.bearTrail||'null')
  if(saved){prior=saved.last;bearQueue=saved.queue.filter(i=>Number.isInteger(i)&&hiding[i])}
 }catch{}
 if(!bearQueue.length)bearQueue=hiding.map((_,i)=>i)
 const choices=bearQueue.filter(i=>i!==prior)
 bearSpot=choices[Math.floor(Math.random()*choices.length)]??bearQueue[0]
 bearQueue=bearQueue.filter(i=>i!==bearSpot)
 try{localStorage.bearTrail=JSON.stringify({last:bearSpot,queue:bearQueue})}catch{}
 found=false
}
function findBear(){
 if(found)return
 found=true
 let seen=[]
 try{seen=JSON.parse(localStorage.roomHideouts||'[]')}catch{}
 if(!seen.includes(bearSpot))seen.push(bearSpot)
 try{localStorage.roomHideouts=JSON.stringify(seen)}catch{}
 say(seen.length===hiding.length?'All five hiding places found!':(images.personal?'Found the plush':'Found Bewear!')+' · '+seen.length+' of 5 hiding places')
}
const pianoFile='piano130.mp3'
const pianoCredit='From the Start · Laufey · 4/20/26\nArranged by Sophia Liu · Played by Sarah Chen'
const piano=new Audio()
piano.preload='auto'
// Tempo is rendered offline to preserve pitch across browsers.
piano.src=pianoFile
piano.loop=true;piano.volume=.45
let music=piano
function newYearSky(t){
 if(!['silver','lny'].includes(party)||!['Twilight','Night','Midnight'].includes(phase))return
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 c.save()
 for(const [x,y,d,r,color] of [[151,59,0,19,'#ffd48b'],[271,42,1800,16,'#e8e6ff'],[194,39,3700,13,'#ffac9e']]){
  const u=still?(x===194?2:.55):((t+d)%5600)/2100
  if(u>1)continue
  c.fillStyle=color
  for(let i=0;i<16;i++){
   const angle=i*Math.PI/8
   for(let j=0;j<4;j++){
    const a=u-j*.035
    if(a<0)continue
    const length=r*(1-(1-a)**3)*(i%2?.78:1)
    c.globalAlpha=(1-u*u)*(1-j*.21)
    c.fillRect(Math.round(x+Math.cos(angle)*length),Math.round(y+Math.sin(angle)*length+a*a*6),1.15,1.15)
   }
  }
 }
 c.restore()
}
function windowWeather(t){
 c.save()
 // Only the individual panes, leaving the mullions and indoor silhouettes clear.
 c.beginPath()
 const edges=[27,73,123,173,248,294,342]
 for(let i=0;i<6;i++){
  const a=edges[i]+3,b=edges[i+1]-3
  for(let j=0;j<3;j++){
   const upper=x=>[43,115,194][j]-.122*x
   const lower=x=>Math.min([105,185,239][j]-.122*x,i===0?184:i===1?211:i===2?183:i===3?179:i===4?198:150)
   if(lower(a)<upper(a))continue
   c.moveTo(a,upper(a));c.lineTo(b,upper(b));c.lineTo(b,lower(b));c.lineTo(a,lower(a));c.closePath()
  }
 }
 c.clip()
 c.beginPath();c.moveTo(67,105);c.lineTo(85,78);c.lineTo(108,52);c.lineTo(264,13);c.lineTo(305,14);c.lineTo(303,42);c.lineTo(335,96);c.lineTo(332,136);c.lineTo(298,191);c.lineTo(165,185);c.lineTo(132,180);c.lineTo(95,209);c.lineTo(36,175);c.closePath();c.clip()
 newYearSky(t);drawTrain(t);drawPlane(t);if(["still","cloud"].includes(weather)){c.restore();return}
 if(weather==='fog'){c.fillStyle='#ede8e371';c.fillRect(0,0,360,240);c.restore();return}
 for(const [a,b,s] of rain){
  let snow=weather==='snow',yy=(b+t*s*(snow?.068:weather==='shower'?.82:.49))%236
  c.fillStyle='rgba(196,216,255,'+s*(snow?1.95:weather==='shower'?1.8:.9)+')'
  c.fillRect(a+(snow?Math.sin(t/1100+b)*6:0),yy,snow?1.4:.55,snow?1.4:4+8*s)
 }
 c.restore()
}
const cuts={
 record:'M25 6L214 45V138L25 101Z',
 chess:'M6 80L7 70L20 55L23 43L34 39L56 12L69 12L78 8L87 10L99 4L108 14L122 17L143 26L149 35L149 43L114 97Z',
 cards:'M5 8L25 6L30 3L52 5L74 14L51 39L35 36L15 39Z',
 cube:'M3 13L23 3L39 12L39 32L20 41L3 33Z',
 rose:'M3 78L0 57L9 45L7 32L25 28L28 15L42 6L59 9L66 21L75 25L89 42L86 50L94 62L75 70L71 85L62 81L61 99Q84 141 52 141Q21 142 38 105L39 86L15 91L22 77Z'
}
function prop(k,a,b,scale=.5){
 let im=images[k];if(!im.naturalWidth)return
 c.save();c.translate(a,b);c.scale(scale,scale);c.clip(new Path2D(cuts[k]))
 if(['noon','dawn','winter'].includes(lightKey))c.filter='brightness(1.22) saturate(.84)'
 c.drawImage(im,0,0);c.restore()
}
function accents(t){
 const original=lightKey==='clean'||!images[lightKey]?.naturalWidth
 if(original&&bouquet!=='blossom')draw('bare',205,318,78,99)
 if(['dahlias','mums','lilies','osmanthus','plum','redroses'].includes(bouquet)){
  shade(237,414,14,4)
  draw(bouquet,209,334,56,82)
 }
 else if(bouquet==='sunflowers'){shade(237,414,14,4);draw('sunflowers',214.25,341,45.5,75)}
 else if(bouquet==='rose'){shade(237,414,14,4);prop('rose',212,344)}
 else if(!original){shade(237,414,14,4);draw('blossom',209.5,329.5,75.5,87)}
 prop('record',613,155)
 // Rest the folded program against the right panel beside the turntable.
 c.save()
 c.translate(699,220)
 c.transform(1,.165,0,1,0,0)
 function ink(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
 ink('#240f16aa',-4,-2,22,3)
 ink('#1a0c13cc',-1,-1,18,2)
 c.transform(1,0,-.12,1,0,0)
 ink('#170d16',-1,-23,17,23)
 ink('#72422e',14,-22,1,21)
 ink('#b88554',13,-22,1,22)
 ink('#123328',0,-22,13,22)
 ink('#24523a',1,-18,11,14)
 ink('#e9ad42',0,-22,13,4)
 ink('#ffda79',0,-22,12,.6)
 for(let x=1;x<12;x+=1.55)ink('#432819',x,-21,1,2)
 ink('#12191c',6,-17,1,8)
 ink('#12191c',5,-15,3,4)
 ink('#12191c',4,-13,5,2)
 ink('#10151a',2,-12,9,1)
 ink('#90b75f',4,-10,3,2)
 ink('#15191a',7,-10,2,4)
 ink('#e3c98a',2,-6,9,1)
 ink('#bc905c',4,-4,5,.6)
 ink('#f1b76566',0,-22,.7,21)
 ink('#140b16aa',0,-1,14,1)
 c.restore()
 if(pose==='Vinyl'){let a=t*.0035;c.fillStyle='#ffed9a';c.fillRect(668+6*Math.cos(a),194+2*Math.sin(a),1.5,.8)}
 if(props.Cards){shade(274,455,22,5);prop('cards',254,441)}
 if(props.Cube){shade(242,459,12,4);prop('cube',232,440)}
 if(props.Chess){shade(190,519,43,8);prop('chess',152,476)}
 if(props.Owl&&images.owl.naturalWidth){
  shade(45,384,14,3)
  c.save()
  if(['Night','Midnight','Twilight'].includes(phase))c.filter='brightness(.8) saturate(.88)'
  const w=35*images.owl.naturalWidth/images.owl.naturalHeight
  draw('owl',45-w/2,349,w,35)
  c.restore()
 }
 tuckedBear()
}
function cutBranches(img){
 const b=document.createElement('canvas');b.width=151;b.height=174
 const g=b.getContext('2d');g.drawImage(img,0,0)
 const px=g.getImageData(0,0,151,174),d=px.data
 for(let y=0;y<174;y++)for(let x=0;x<151;x++){
  const i=4*(151*y+x)
  if(y>110&&x>=35&&x<=76)continue
  if(y>114||d[i+2]>d[i]*1.03||d[i]<140&&d[i]+d[i+1]+d[i+2]>119)d[i+3]=0
 }
 g.putImageData(px,0,0);b.naturalWidth=151;images.blossom=b
}

// Identity details in local sprite coordinates. An anatomical right ear is
// visible in right-facing profile and on the viewer's left in front view.
function face(f,h,w,mirrored,seasonal=false){
 let front=f<2,profile=f>=4
 if(!front&&!profile)return
 let sign=mirrored?-1:1
 let cx=front?sign*(seasonal ? .052:.026)*h:([0,0,0,0,.043,.037,.066,.058][f])*h
 if(front||mirrored){
  c.fillStyle='rgba(69,32,29,.72)';c.beginPath();c.arc(cx,-h*(seasonal ? .704:.872),.54,0,Math.PI*2);c.fill()
 }
 if(front||!mirrored){
  c.fillStyle='#ffe3a1';c.beginPath();c.arc(front?-sign*(seasonal ? .095:.052)*h:([0,0,0,0,-.009,-.012,.008,.005][f])*h,-h*(seasonal ? .696:.87),1.05,0,Math.PI*2);c.fill()
 }
}
function tintHair(im,k){
 const b=document.createElement('canvas');b.width=im.width;b.height=im.height
 const p=b.getContext('2d')
 p.drawImage(im,0,0)
 const [x,y,w,h]=k==='desk'?[80,12,70,71]:k==='keys'?[49,18,66,68]:[0,0,b.width,Math.floor(b.height*.32)]
 const pix=p.getImageData(x,y,w,h)
 const d=pix.data
 for(let i=0;i<d.length;i+=4){
  if(d[i]<133&&d[i+1]<90&&d[i+2]<100&&d[i+2]<d[i]+36&&d[i+3]){
   d[i]+=22;d[i+1]+=7;d[i+2]+=6
  }
 }
 p.putImageData(pix,x,y);b.naturalWidth=b.width;b.naturalHeight=b.height;images[k]=b
}
const masks={
 chair:'M21 92 Q21 82 90 70 L98 36 Q102 24 115 23 L162 13 Q179 11 177 28 L163 110 Q161 125 106 130 L105 153 L159 162 L158 177 L152 177 L150 167 L110 161 L134 178 L133 191 L127 192 L126 180 L97 165 L69 182 L69 192 L61 192 L60 180 L85 161 L49 165 L47 176 L39 176 L41 157 L91 151 L90 132 L28 113 Q19 110 21 92Z',
 desk:'M0 260 L11 252 L28 185 Q35 175 84 174 L81 163 L60 154 L54 145 L39 145 L51 131 L65 134 L72 123 L86 126 L93 103 L112 88 L95 79 L88 67 L92 62 L81 56 Q78 24 121 22 Q129 5 148 25 L143 39 L145 69 L129 75 L134 87 Q154 86 161 132 L204 125 L212 133 L195 222 Q190 235 137 241 L136 261 L188 270 L190 288 L181 289 L179 276 L146 272 L165 293 L161 303 L155 302 L153 289 L130 276 L100 294 L99 304 L91 303 L91 288 L111 272 L79 275 L77 286 L69 286 L72 267 L122 261 L122 245 L63 226 L62 207 L57 206 L55 270 L59 283 L52 290 L21 288 L0 282Z',
 keys:'M14 187 L38 179 L34 155 L46 110 L58 95 L73 88 L72 81 Q52 76 57 52 Q43 25 67 22 L78 30 Q110 26 115 62 L102 82 L90 89 L102 114 L118 113 L125 120 L144 120 L152 127 L141 132 L130 132 L118 147 L132 159 L147 169 L150 239 Q180 238 161 259 L133 263 L112 251 L115 190 L101 190 L99 282 L90 283 L87 212 L25 200 L23 263 L15 265Z',
 shoes:'M7 60 L25 25 L41 14 L48 24 L66 11 L119 38 L117 56 L90 61 L81 78 L14 72Z'
}
function fitted(k,x,y){
 c.save();c.translate(x,y);c.scale(.5,.5);c.clip(new Path2D(masks[k]))
 const im=images[k];if(im.naturalWidth)c.drawImage(im,0,0)
 if(k==='keys'){c.fillStyle='#ffe5ae';c.beginPath();c.arc(91,74,2.2,0,7);c.fill()}
 if(k==='desk'){c.fillStyle='#4e221c';c.fillRect(98,68,2,2)}
 c.restore()
}
let previewPhase='',lightKey='clean',phase='Midnight',nextClock=0
const lights=['Dawn','Morning','Midday','Afternoon','Sunset','Twilight','Night','Midnight']
function chooseLight(){
 let index=slots.findIndex(([a,b])=>a<b?hr>=a&&hr<b:hr>=a||hr<b)
 phase=previewPhase||(config.light==='auto'?lights[index]:config.light)
 slot=slots[lights.indexOf(phase)]
 lightKey=({Dawn:'dawn',Morning:'dawn',Midday:'noon',Afternoon:'noon',Sunset:'sunset',Twilight:'dusk',Night:'dusk',Midnight:'dusk'})[phase]
 const wet=['snow','rain','shower','fog','cloud'].includes(weather)
 if(wet){
  let dark=['Night','Midnight','Twilight'].includes(phase)
  lightKey=dark?(['rain','shower'].includes(weather)?'clean':'dusk'):(weather==='snow'?'winter':'wet')
 }
 if(!images[lightKey]){let im=images[lightKey]=new Image;im.src=lightKey+'.webp'}
}
function background(t){
 if(t>=nextClock){nextClock=t+30000;timeNow();chooseLight()}
 const key=images[lightKey]?.naturalWidth?lightKey:'clean'
 draw(key,0,0,724,543)
 // The dusk illustration retained the steam but lost the cup underneath.
 if(key==='dusk'&&images.clean.naturalWidth){
  c.save()
  c.scale(.5,.5)
  c.clip(new Path2D('M297 501 Q309 495 321 501 L324 504 L323 511 Q334 517 329 523 Q311 533 292 524 Q284 517 296 512Z'))
  c.drawImage(images.clean,288,496,44,36,288,496,44,36)
  c.restore()
 }
}
function roomLight(){
 const tint={Dawn:'#8e648d2a',Morning:'#ffeaad0a',Midday:'#ffffff00',Afternoon:'#ff9c3425',Sunset:'#ffb36904',Twilight:'#535bbb12',Night:'#100b2c19',Midnight:'#060d323e'}
 c.fillStyle=weather!=='still'&&!['Midnight','Night','Twilight'].includes(phase)?({Dawn:'#25305747',Sunset:'#442f5138',Afternoon:'#8768570b'}[phase]||'#00000000'):tint[phase]||'transparent';c.fillRect(0,0,724,543)
 if(weather!=='still'){
  c.fillStyle=({rain:'#11204c20',snow:'#bcd9fa1c',cloud:'#42465947',fog:'#c6cfd631',shower:'#141b4d55'})[weather]
  c.fillRect(0,0,724,543)
 }
}
function nextLight(){
 previewPhase=lights[(lights.indexOf(phase)+1)%lights.length]
 chooseLight()
 say(phase+' · Window preview')
}
function shade(a,b,w,h){
 c.save();c.translate(a,b);c.scale(w,h)
 const r=c.createRadialGradient(0,0,.3,0,0,1)
 r.addColorStop(0,'rgba(23,10,22,.65)');r.addColorStop(1,'rgba(23,10,22,0)')
 c.fillStyle=r;c.fillRect(-1,-1,2,2);c.restore()
}
const petPaths={
 akita:new Path2D('M5 61 Q8 35 31 28 L33 17 L47 20 Q92 -5 153 19 L175 36 Q219 74 178 92 Q130 116 42 98 Q8 91 5 61Z'),
 saint:new Path2D('M9 117 Q4 86 31 74 Q45 25 89 20 Q155 -9 225 42 Q269 58 258 132 Q242 163 143 165 Q21 178 9 117Z')
}
function restingDog(k){
 const im=images[k];if(!im.naturalWidth)return
 let w=k==='akita'?88:96,h=w*im.height/im.width
 shade(379,369,w*.62,18)
 c.save();c.translate(379-w/2,380-h);c.scale(w/im.width,w/im.width);c.clip(petPaths[k])
 if(['Morning','Midday','Afternoon'].includes(phase))c.filter='brightness(1.16)'
 c.drawImage(im,0,0);c.restore()
}
function tuckedBear(){
 const [a,b]=hiding[bearSpot]
 const custom=images.personal?.naturalWidth
 const size=custom?21:32
 c.save()
 c.translate(a,b)
 if(!custom&&(bearSpot===1||bearSpot===2))c.scale(-1,1)
 c.filter=found?'brightness(1.09)':(['Night','Twilight','Midnight'].includes(phase)?'brightness(.76) saturate(.80)':'brightness(.91) saturate(.86)')
 draw(custom?'personal':'bear',-size/2,-size/2,size,size)
 c.restore()
}
