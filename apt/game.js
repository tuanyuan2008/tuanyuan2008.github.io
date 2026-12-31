const $=s=>document.querySelector(s),cv=$('canvas'),c=cv.getContext('2d'),dlg=$('dialog'),game=$('#game')
const images={}
for(let k of ['bare','life0','life1','life2','record','rose','sunflowers','dahlias','mums','lilies','osmanthus','plum','redroses','blossom','bear','clean','chair','chess','desk','keys','book','akita','saint','tea','watch','front','back','cat','ben','snow','cube','cards','s0']){
 let im=images[k]=new Image;if(k==='blossom')im.onload=()=>cutBranches(im);if(/^s[0-7]$|^life|^(front|back|watch|tea|book|keys|desk)$/.test(k))im.onload=()=>tintHair(im,k);im.src=k+'.png?v=123'
}
images.owl=new Image()
images.owl.src='owl.webp'
for(const k of ['raccoon','otter']){images[k]=new Image();images[k].src=k+'.webp'}
const wardrobe={}
// Use the same pink heart palette on both cheeks, including mirrored seats.
function cheerSprite(im,k){
 const box={book:[88,81],desk:[104,72],front:[77,81],life0:[57,76],life2:[81,87],s0:[59,82],tea:[73,81]}[k]
 if(!box)return im
 const canvas=document.createElement('canvas')
 canvas.width=canvas.naturalWidth=im.naturalWidth
 canvas.height=canvas.naturalHeight=im.naturalHeight
 const ctx=canvas.getContext('2d')
 ctx.drawImage(im,0,0)
 const pixels=ctx.getImageData(...box,16,16),d=pixels.data
 for(let i=0;i<d.length;i+=4){
  if(d[i+2]<125||d[i+2]<=d[i+1]+12)continue
  const light=d[i+1]
  d[i]=Math.min(255,light+114)
  d[i+1]=light*.72
  d[i+2]=light*.65+65
 }
 ctx.putImageData(pixels,...box)
 return canvas
}
function outfitSprite(k){
 const prefix=party||(k==='s0'&&season==='Winter'?'winter':{Spring:'spring',Summer:visitDress,Fall:'fall'}[season])
 if(!prefix||(!party&&k==='life0'&&season==='Fall'))return false
 const name=!party&&k==='life0'?'shorts':prefix+'-'+k
 if(!wardrobe[name]){
  const im=wardrobe[name]=new Image()
  if(prefix==='cheer')im.onload=()=>{wardrobe[name]=cheerSprite(im,k)}
  im.src=name+'.webp?v=30'
 }
 return wardrobe[name].naturalWidth?wardrobe[name]:false
}
function modal(html){$('#content').innerHTML=html;dlg.showModal()}
$('.close').onclick=()=>dlg.close()
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
function film(){modal('<img src=fjord.jpg alt="Fjord"><p>Lofoten, Norway · Concept photograph</p>')}
document.querySelectorAll('.film').forEach(b=>b.onclick=film)
document.querySelectorAll('.row').forEach(b=>b.onclick=()=>modal('<h2>'+b.firstChild.textContent+'</h2>'+b.dataset.note))
let playRequest=0,roomChannel
try{
 roomChannel=new BroadcastChannel('apartment-piano')
 roomChannel.onmessage=event=>{if(event.data==='playing'&&!piano.paused)mute()}
}catch{}
function soundLabel(){
 $('#sound').textContent=music.paused?'♫ Play':'♫ Mute'
 const lampButton=$('#lampPlay')
 if(lampButton)lampButton.textContent=music.paused?'Play piano':'Mute piano'
}
function mute(){playRequest++;music.pause();soundLabel()}
function play(){
 if(!music.paused||document.hidden)return
 const request=++playRequest
 enableLampMeter()
 music.play().then(()=>{
  if(request!==playRequest||music.paused)return
  if(music.currentTime<1)say(pianoCredit)
  roomChannel?.postMessage('playing')
  soundLabel()
 }).catch(()=>{if(request===playRequest)mute()})
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)mute()})
window.addEventListener('pagehide',mute)
$('#sound').onclick=()=>music.paused?play():mute()

const stools=[[540,453],[656,454],[521,382],[650,383]]
function enter(name,i=0){
 pose=name;seat=i;mute();music=piano;$('#sound').hidden=name!=='Piano'
}
function listen(track){
 if(music===track&&!music.paused)return mute()
 mute();music=track;$('#sound').hidden=false;play()
}
const actions={Books:()=>shelf('books'),Movies:()=>shelf('movies'),Flights:board,Camera:film,Trips:globe,Desk:deskPicks,Piano:()=>listen(piano),Vinyl:record,Trains:board,Playbill:allTimeMusic,Mahjong:()=>say('我等的牌在你手里吧？ · You’ve got my winning tile, don’t you?'),Tea:()=>say('喝杯茶叭～ · Tea with me?')}
for(let name of Object.keys(actions).slice(0,9)){
 let b=document.createElement('button');b.textContent=name;b.onclick=actions[name];$('#quick').appendChild(b)
}
const stampDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'2-digit',year:'numeric',timeZone:'America/New_York'})
function datePrint(){
 const stamp=$('#stamp'),today=stampDate.format(new Date()).replace(',','')
 if(stamp.textContent&&stamp.textContent!==today&&season&&config.flowers==='auto')bouquet=seasonalFlower(season)
 stamp.textContent=today
}
datePrint()
setInterval(datePrint,60000)
let raf,heart=0,scale,ox,oy,fitRoom=false
const viewport=$('#roomViewport'),fitButton=$('#fitRoom')
fitButton.onclick=()=>{fitRoom=!fitRoom;resize()}

function resize(){
 if(game.hidden)return
 const v=window.visualViewport,w=v?.width||innerWidth,h=v?.height||innerHeight
 Object.assign(game.style,{width:w+'px',height:h+'px',left:(v?.offsetLeft||0)+'px',top:(v?.offsetTop||0)+'px'})
 const guest=game.classList.contains('visitor')
 const controls=guest?0:$('#quick').offsetHeight
 const phone=w/h<=.8, compact=h<510
 const landscape=w>h&&(compact||(h<=600&&window.matchMedia?.('(pointer: coarse)').matches))
 if(!landscape)fitRoom=false
 const canZoom=landscape&&w/h>1.36
 const zoomed=canZoom&&!fitRoom
 const wasPanning=game.classList.contains('panning')
 const previous=viewport.scrollHeight-viewport.clientHeight
 const fraction=wasPanning&&previous>0?viewport.scrollTop/previous:.58
 game.classList.toggle('wideRoom',landscape)
 game.classList.toggle('panning',zoomed)
 fitButton.hidden=!canZoom
 fitButton.textContent=fitRoom?'Zoom in':'Fit room'
 fitButton.setAttribute('aria-label',fitRoom?'Zoom in':'Fit entire room. Swipe up or down to explore.')

 const edge=landscape?0:compact?6:phone?9:Math.min(17,w*.016)
 const caption=landscape?0:compact?30:phone?46:58
 const top=landscape?0:phone?(guest?78:Math.min(210,Math.max(76,(h-controls-w*.75-caption-56)*.66))):32
 const bottom=landscape?0:phone?(guest?100:controls+Math.min(110,h*.08)):26
 const margin=landscape?0:phone?14:compact?20:48
 scale=zoomed?w/724:Math.min((w-edge*2-margin)/724,(h-top-bottom-caption-edge)/543)
 ox=(w-724*scale)/2;oy=zoomed?0:top+edge+(h-top-bottom-caption-edge-543*scale)/2
 const end=oy+543*scale+caption
 Object.assign($('#snapshot').style,{width:724*scale+2*edge+'px',left:ox-edge+'px',top:oy-edge+'px',padding:edge+'px '+edge+'px 0'})
 $('#caption').style.height=caption+'px'
 game.style.setProperty('--photo-top',oy-edge+'px')
 game.style.setProperty('--gutter',ox-edge+'px')
 Object.assign(cv.style,{width:724*scale+'px',height:543*scale+'px'})
 viewport.scrollTop=zoomed?Math.round((543*scale-h)*fraction):0
 $('#quick').style.top=end+Math.min(44,(h-end-controls)*.48)+'px'
}
window.visualViewport?.addEventListener('resize',resize)
addEventListener('resize',resize)
$('#shark').onclick=()=>{
 if(!game.hidden)return;game.hidden=false;document.querySelector("main").inert=true;document.body.style.overflow='hidden';resize();roll();getSky();getRail();cancelAnimationFrame(raf);raf=requestAnimationFrame(frame)
}
$('#home').onclick=()=>{mute();if(location.pathname==='/apartment'||document.documentElement.classList.contains('roomOnly')){location.assign('https://tuanyuan2008.github.io/');return}game.hidden=true;document.querySelector("main").inert=false;document.body.style.overflow=''}
onkeydown=e=>{if(!game.hidden&&!dlg.open&&e.key==='Escape')$('#home').click()}
function bindSportSwitch(button,flip){
 const card=dlg.querySelector('.sport')
 card.style.touchAction='pan-y pinch-zoom'
 card.querySelector('img').draggable=false
 const switchCard=()=>{
  if(dlg.querySelector('input:not([readonly]):not([disabled])'))return
  flip()
  dlg.querySelector('#otherSport, #flipCard')?.focus({preventScroll:true})
 }
 button.onclick=switchCard
 let start
 card.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||e.target.closest('input,button'))return
  start=[e.clientX,e.clientY]
  card.setPointerCapture(e.pointerId)
 }
 card.onpointercancel=()=>{start=null}
 card.onpointerup=e=>{
  if(!start||!e.isPrimary)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1]
  start=null
  if(Math.abs(dx)>40&&Math.abs(dx)>1.5*Math.abs(dy))switchCard()
 }
 button.onkeydown=card.onkeydown=e=>{
  if(!['ArrowLeft','ArrowRight'].includes(e.key)||e.target.closest('input')||e.repeat)return
  e.preventDefault()
  switchCard()
 }
 button.focus({preventScroll:true})
}
function openSport(winter){
 if(isOwner)return sportCard(winter)
 const title=winter?'Snowboarding':'Running'
 const period=winter?'2025–26 season':'2026'
 const labels=winter?['Days on snow','Vertical descent (ft)']:['Miles run','Best race']
 modal('<div class=kicker>Sports · '+(winter?'02':'01')+' / 02</div><article class="sport '+(winter?'ice':'rose')+'"><header><strong>'+title+'</strong><small>'+period+'</small></header><div class=scenery><img src="'+title.toLowerCase()+'.webp" alt=""></div><div id=cardTotals></div></article><button class=pill id=otherSport>'+(winter?'Running':'Snowboarding')+' →</button>')
 dlg.scrollTop=0
 bindSportSwitch($('#otherSport'),()=>openSport(!winter))
 const target=$('#cardTotals'),base=game.dataset.cardSource
 if(!base){
  const values=winter?['5','20,000']:['279','10 mi · ~1:27:00']
  target.innerHTML=labels.map((label,i)=>'<label>'+label+'<b>'+values[i]+'</b></label>').join('')
  return
 }
 api(base+(winter?'snow':'run')).then(({values})=>{
  if(!target.isConnected)return
  target.innerHTML=labels.map((label,i)=>'<label>'+label+'<b>'+esc(values[i]||'—')+'</b></label>').join('')
 }).catch(()=>{target.textContent='Stats unavailable.'})
}
function hit(a,b){
 const areas=[
 ...(props.Owl&&images.owl.naturalWidth?[[45,367,21,22,()=>say('Who’s there?')]]:[]),
 [...hiding[bearSpot],17,17,findBear],
 ...lampPlaces.map(([x,y,w])=>[x,y,Math.max(w,17),18,lampMenu]),
 ...wallCards.map(({hit,index})=>[...hit,()=>postcard(index)]),
 ...(trainDot?[[trainDot.x,trainDot.y,46,14,()=>trainDetail(trainDot.r)]]:[]),
 ...(planeDot?[[planeDot.x,planeDot.y,28,22,()=>flight(planeDot.p)]]:[]),
 [301,444,10,9,bookmarks],[305,433,19,16,'Books'],
 [707,210,11,14,'Playbill'],[670,188,45,27,'Vinyl'],[238,381,24,29,()=>say(({blossom:'Sakura',rose:'Blue Roses',sunflowers:'Sunflowers',dahlias:'Orange Dahlias',mums:'Chrysanthemums',lilies:'Red Spider Lilies',osmanthus:'Osmanthus · 桂花',plum:'Plum Blossoms · 梅花',redroses:'Red Roses'})[bouquet])],

 [673,50,35,38,globe],[191,103,141,73,board],
 [379,354,40,27,()=>{heart=performance.now();say(pets[cat]+' · '+({cat:'A slow blink.',ben:'A very loud purr.',akita:'A happy tail wag.',saint:'A very slobbery kiss.',raccoon:'So that’s where my green dragon went.',otter:'That’s a very good rock.'})[cat])}],
 [548,217,21,20,globe],
 [427,231,56,44,'Piano'],[410,260,36,32,'Piano'],
 [188,216,45,37,'Desk'],[225,286,45,48,'Desk'],
 [275,416,27,19,'Tea'],[674,211,53,119,'Books'],
 [424,98,57,64,'Movies'],[581,406,98,43,'Mahjong']]
 if(pose==='Vinyl')areas.unshift([129,354,41,55,'Vinyl'])
 stools.forEach(([u,v],i)=>areas.unshift([u,v,29,19,'Mahjong',i]))
 if(pose==='Stretching')areas.unshift([306,293,44,97,()=>openSport(false)])
 if(props.Snowboard)areas.unshift([590,273,19,78,()=>openSport(true)])
 if(props.Chess)areas.unshift([191,501,38,23,()=>say('Chess · White to move.')])
 if(props.Cube)areas.unshift([241,445,14,13,()=>say('My sexiest move? R U R′ U′.')])
 if(props.Cards)areas.unshift([273,450,23,10,()=>say('Pick a card · '+('A23456789TJQK'[Math.floor(Math.random()*13)])+'♠')])
 return areas.find(([u,v,w,h])=>Math.abs(a-u)<w&&Math.abs(b-v)<h)
}
function point(e){let r=cv.getBoundingClientRect();return [(e.clientX-r.left)*724/r.width,(e.clientY-r.top)*543/r.height]}
cv.onpointermove=e=>cv.style.cursor=hit(...point(e))?'pointer':'default'
cv.onclick=e=>{
 let [a,b]=point(e),obj=hit(a,b)
 const fn=obj?.[4]
 if(typeof fn==='string')actions[fn]();else fn?.()
}
let rain=Array.from({length:95},()=>[37+Math.random()*307,Math.random()*220,0.12+Math.random()*.25])
function draw(k,a,b,w,h){let im=images[k];if(im.naturalWidth)c.drawImage(im,a,b,w,h)}
function patch(k,a,b,w,h){
 let im=images[k];if(im.naturalWidth)c.drawImage(im,a*2,b*2,w*2,h*2,a,b,w,h)
}
function player(k,a,b,w,h,reverse=false){
 c.save();c.translate(a,b);if(reverse)c.scale(-1,1)
 const outfit=outfitSprite(k)
 if(outfit){
  w=h*outfit.width/outfit.height
  c.drawImage(outfit,-w/2,-h,w,h)
 }else draw(k,-w/2,-h,w,h)
 c.restore()
}
function occupied(t){
 const sway=Math.sin(t/520)
 if(pose==='Coding'){
  if(!outfitSprite('desk'))fitted('desk',157,181)
  c.save();c.transform(1,-.13,0,1,160,199)
  c.fillStyle='#112c5e';c.fillRect(0,0,41,29)
  for(let i=0;i<10;i++){
   c.fillStyle=['#70d6ff','#eeaac4','#87aafc'][i%3]
   c.fillRect(2+i%3*2,i*2.6+1,i===9?(t/90)%28:9+(17*i)%22,1)
  }
  c.restore()
  if(outfitSprite('desk'))player('desk',225,329,103,156)
 }else if(pose==='Piano'){
  if(outfitSprite('keys'))player('keys',430,286,78,136)
  else fitted('keys',371,154)
  if(!music.paused)for(let i=0;i<2;i++){
   let u=(t/1800+i*.5)%1;c.fillStyle='rgba(255,238,184,'+(1-u)+')';c.font='12px serif';c.fillText('♪',449+u*12,206-38*u)
  }
  }else if(pose==='Packing'){
  shade(398,487,63,10);player('life1',397,492,134,143+sway)
 }else if(pose==='Stretching'){
  shade(296,381,18,4);player('life0',306,385,86,(party?201:184)+sway)
 }else if(['Tea','Reading','Movie','Vinyl'].includes(pose)){
  const read=pose==='Reading'
  player(read?'book':pose==='Tea'?'tea':pose==='Vinyl'?'life2':'watch',129,454,pose==='Vinyl'?98:74,154+sway,read)
  if(!party&&season==='Winter'&&['Reading','Tea','Movie'].includes(pose)){c.fillStyle='#ffdf98';c.beginPath();c.arc(pose==='Reading'?124:121,335,1.3,0,7);c.fill()}
  if(pose==='Movie'){
   c.fillStyle='#201929';c.fillRect(372,65,102,82)
   c.fillStyle='#fff4da';c.fillRect(374,67,98,76)
   c.save();c.imageSmoothingEnabled=false
   c.drawImage(seriesFrames[seriesIndex],374,72,98,66)
   c.restore()
  }
 }else if(pose==='Mahjong'){
  let [u,v]=stools[seat]
  player(seat<2?'back':'front',u+(seat%2?-8:7),v+47,85,154+sway,seat%2)
  if(seat>=2){
   c.save();c.beginPath();c.moveTo(485,397);c.lineTo(578,356);c.lineTo(679,394);c.lineTo(677,438);c.lineTo(486,439);c.closePath();c.clip();patch(images[lightKey]?.naturalWidth?lightKey:'clean',483,355,200,89);c.restore()
  }
 }
}
function ribbon(){
 c.save()
 c.translate(301,436)
 c.transform(1,.24,-.24,1,0,0)
 c.fillStyle='#56222b';c.fillRect(0,0,6,10)
 c.fillStyle='#bd3d36';c.fillRect(0,0,5,10)
 c.fillRect(0,10,2,1);c.fillRect(4,10,1,1)
 c.fillStyle='#f18a58';c.fillRect(1,1,1,8)
 c.restore()
}
function frame(t){
 if(game.hidden)return
 raf=requestAnimationFrame(frame)
 c.setTransform(2,0,0,2,0,0)
 background(t);wallPrints()
 if(pose!=='Coding')fitted('chair',172,237)
 windowWeather(t);ribbon();accents(t)
 if(props.Snowboard)draw('snow',558,190,64,161)
 const dog=cat==='akita'||cat==='saint'
 const pet=()=>{if(dog)restingDog(cat);else if(cat==='raccoon'||cat==='otter'){const im=images[cat];if(im.naturalWidth){const w=67,h=w*im.naturalHeight/im.naturalWidth+Math.sin(t/610)*.45;shade(379,379,31,5);draw(cat,379-w/2,381-h,w,h)}}else{shade(379,375,27,5);draw(cat,352,339,54,39+Math.sin(t/530)*.65)}}
 pet()
 if(pose==='Exploring'){
  let h=182+Math.sin(t/620),im=outfitSprite("s0")||images.s0
  if(im.naturalWidth){let w=h*im.naturalWidth/im.naturalHeight;shade(312,371,24,6);player('s0',312,371,w,h);c.save();c.translate(312,371);face(0,h,w,false,im!==images.s0);c.restore()}
 }else occupied(t)
 roomLight();lampGlow(t)
 if(heart&&t-heart<1800){c.font='bold 16px serif';c.fillStyle='#ff9393';c.fillText('♥',373,334-(t-heart)*.014)}
}

function fitPrint(){
 const label=$('#caption')
 if(!label.clientWidth)return
 label.style.fontSize=''
 let size=parseFloat(getComputedStyle(label).fontSize)
 while(label.scrollWidth>label.clientWidth&&size>12)label.style.fontSize=(--size)+'px'
}
new ResizeObserver(fitPrint).observe($('#caption'))
document.fonts.ready.then(fitPrint)
document.fonts.addEventListener("loadingdone",fitPrint)
