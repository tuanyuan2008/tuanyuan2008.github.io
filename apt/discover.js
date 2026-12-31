const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const clock=t=>new Date(t).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit',timeZone:'America/New_York'})+' ET'
async function api(path){
 const root=document.querySelector('meta[name="room-api"]')?.content||''
 const r=await fetch(root+'/'+path,{cache:'no-store',signal:AbortSignal.timeout(36000)})
 if(!r.ok)throw Error((await r.json().catch(()=>({}))).reason||'')
 return r.json()
}
let sky=readLocalSky(),skyDue=0,loading=false,skyError=false,planeDot=null
function readLocalSky(){try{return JSON.parse(localStorage.skyLast||'[]').filter(p=>/^[A-Z]{3}\d{1,4}[A-Z]?$/.test(p.id)&&Date.now()-p.at<225000)}catch{return []}}
const nearby=()=>sky.filter(p=>Date.now()-p.at<225000&&Date.now()>=p.at-30000)
async function getSky(){
 if(game.hidden||document.hidden||loading||Date.now()<skyDue)return
 loading=true
 if(dlg.open&&$('#departures'))listSky()
 try{
  const result=await api('sky')
  if(!Array.isArray(result.planes))throw Error()
  skyDue=Math.max(Date.now()+15000,result.next||Date.now()+300000)
  sky=result.planes;try{localStorage.skyLast=JSON.stringify(sky)}catch{};skyError=result.stale?'Flight updates are paused.':''
 }catch{skyError='Flight updates are paused.';skyDue=Date.now()+300000}
 loading=false
 if(dlg.open&&$('#departures'))listSky()
}
setInterval(getSky,5000)
document.addEventListener('visibilitychange',getSky)
window.addEventListener('online',()=>{if(skyError){skyDue=0;getSky()}})
// Flight animation runs independently of data refreshes.
let flyby=null,nextPlane=null,lastPlane=''
function drawPlane(t){
 planeDot=null
 nextPlane??=t+12000+Math.random()*33000
 if(flyby&&(t-flyby.start>=17000||Date.now()-flyby.plane.at>225000)){
  flyby=null
  nextPlane=t+65000+Math.random()*70000
 }
 if(!flyby){
  if(t<nextPlane)return
  const candidates=nearby().filter(p=>p.id!==lastPlane&&Date.now()-p.at<208000)
  if(!candidates.length){nextPlane=t+5000;return}
  const plane=candidates[Math.floor(Math.random()*candidates.length)]
  lastPlane=plane.id
  flyby={plane,start:t}
 }
 const p=flyby.plane,f=(t-flyby.start)/17000
 const sign=p.track>180?-1:1,x=Math.round(103+195*(sign>0?f:1-f)),y=Math.round(78-x*.114+Math.sin(f*3)*3)
 planeDot={x,y,p}
 c.save();c.translate(x,y);c.scale(sign,1)
 c.fillStyle='#312844';c.fillRect(-12,-2,24,5);c.fillRect(-13,-6,4,6)
 c.fillStyle='#fff1d2';c.fillRect(-11,-1,21,3);c.fillRect(10,0,2,2);c.fillRect(-12,-5,2,5)
 for(let i=0;i<6;i++){c.fillStyle='#433654';c.fillRect(-i-3,i-1,6,4);c.fillStyle='#eac3a7';c.fillRect(-i-2,i,4,2);c.fillStyle='#f4d3ad';c.fillRect(-i-1,-i,3,1)}
 c.fillStyle='#ff7d62';c.fillRect(-12,-5,3,2)
 if(t%1400<300){c.fillStyle='#fff';c.fillRect(-9,6,3,2)}
 c.restore()
}
function board(){
 modal('<div class=kicker>New York City · '+esc(phase)+'</div><h2>Outside my window</h2><p id=windowWeather class=muted>'+esc(liveStatus())+'</p><div id=rail></div><div id=departures></div><p class=muted>Aircraft within 25 nautical miles of Manhattan. Positions via <a href="https://adsb.lol" target=_blank rel=noopener>adsb.lol</a> · <a href="https://opendatacommons.org/licenses/odbl/1-0/" target=_blank rel=noopener>ODbL 1.0</a>, <a href="https://adsb.fi" target=_blank rel=noopener>adsb.fi</a> and <a href="https://opensky-network.org/" target=_blank rel=noopener>OpenSky Network</a></p>')
 syncWeather();refreshWeather();getSky();listSky();getRail();railList()
}
function listSky(){
 const current=nearby()
 const rows=current.length?current:sky.filter(p=>Date.now()-p.at<900000)
 const note=skyError?'Next check around '+clock(skyDue)+'.':''
 $('#departures').innerHTML='<h3>'+(rows.length&&!current.length?'Recent flights':'Flights nearby')+'</h3>'+
 (rows.length?rows.map(p=>'<button class=row>'+esc(p.id)+' <small>'+p.alt.toLocaleString()+' ft · '+clock(p.at)+'</small></button>').join(''):loading?'Checking the sky…':skyError||'No recent aircraft in range.')+
 (note?'<p class=muted>'+note+'</p>':'')
 document.querySelectorAll('#departures button').forEach((b,i)=>b.onclick=()=>flight(rows[i]))
}
async function flight(p){
 modal('<div class=kicker>Over NYC · '+clock(p.at)+'</div><h2>'+esc(p.id)+'</h2><div id=route>Checking airports…</div><p>'+p.alt.toLocaleString()+' ft · '+Math.round(p.track||0)+'°</p><p class=muted>Position via '+esc(p.provider||"adsb.lol")+' · Route estimated by callsign via FlightAware or ADSBdb. Airlines reuse flight numbers.</p><footer><button class=pill id=backSky>All flights</button><a target=_blank rel=noopener href="https://www.flightaware.com/live/flight/'+encodeURIComponent(p.id)+'">Track flight ↗</a></footer>')
 $('#backSky').onclick=board
 const target=$('#route')
 try{
  const {from,to,airline,source}=await api('route/'+p.id)
  if(source){target.innerHTML='<div class=leg><small>FROM</small>'+esc(from.city)+'</div><div class=leg><small>TO</small>'+esc(to.city)+'</div>';return}
  target.innerHTML='<div class=route><strong>'+esc(from.code)+'</strong> ✈ <strong>'+esc(to.code)+'</strong></div><p>'+esc(from.city)+' → '+esc(to.city)+'</p><p class=muted>'+esc(airline)+' · '+esc(from.name)+' to '+esc(to.name)+'</p>'
 }catch{target.textContent='No reliable route match near New York. Try the tracker below.'}
}
const label=t=>t?.title?'<strong>'+esc(t.title)+'</strong>'+(t.rating?'<span class=rating>'+esc(t.rating)+' ★</span>':''):''
function shelf(kind){
 const book=kind==='books'
 modal((book?readingTabs(false):screeningTabs('Films'))+'<h2>'+(book?'On my bookshelf':'Movie diary')+'</h2><div id=picks></div><p id=sync class=muted aria-live=polite></p>')
 if(book)$('.readingNav button:last-child').onclick=bookmarks
 else bindScreeningTabs()
 dlg.scrollTop=0
 const box=$('#picks'),sync=$('#sync')
 let data={}
 try{data=JSON.parse(localStorage.getItem(kind+'Feed'))||{}}catch{}
 function render(msg){
  const rows=[['All-time favorite',label({title:book?'Love, Stargirl':'La La Land'})],[book?'Last read':'Last watched',label(data.recent)],['Latest fave · 4½–5 ★',label(data.five)]]
  box.innerHTML=rows.filter(row=>row[1]).map(([k,v])=>'<div class=leg><small>'+k+'</small>'+v+'</div>').join('')
  sync.textContent=msg
 }
 render('Checking recent entries…')
 async function refresh(){
  try{
   const updated=await api(kind)
   if(!updated.five&&data.five?.rating>=4.5)updated.five=data.five
   data=updated
   try{localStorage.setItem(kind+'Feed',JSON.stringify(data))}catch{}
   render(data.stale?'Saved picks':'')
  }catch{render(data.recent?'Saved picks':'Recent entries unavailable')}
 }
 refresh()
 const timer=setInterval(()=>{if(!box.isConnected||!dlg.open)clearInterval(timer);else if(!document.hidden)refresh()},900000)
}
function vinylTabs(favorites){
 return '<div class="screenNav vinylTabs"><button aria-pressed="'+!favorites+'">In rotation</button><button aria-pressed="'+favorites+'">All-time</button></div>'
}
function allTimeMusic(){
 modal(vinylTabs(true)+`
  <div class=musicFaves>
   <details>
    <summary><small>Favorite artist</small><strong>Taylor Swift</strong></summary>
    <dl>
     <dt>Album</dt><dd>Red</dd>
     <dt>Song</dt><dd>Death by a Thousand Cuts</dd>
    </dl>
   </details>
   <div class=artistRow><small>Favorite EDM artist</small><strong>Porter Robinson</strong></div>
   <details>
    <summary><small>Favorite composer</small><strong>Frédéric Chopin</strong></summary>
    <dl>
     <dt>Piano piece</dt><dd>Fantaisie-Impromptu <span>· Op. 66</span></dd>
     <dt>Étude</dt><dd>Thirds <span>· Op. 25, No. 6</span></dd>
    </dl>
   </details>
   <details>
    <summary><small>Favorite musical</small><strong>Wicked</strong></summary>
    <dl>
     <dt>Song</dt><dd>Popular</dd>
    </dl>
   </details>
  </div>`)
 $('.vinylTabs button').onclick=record
 dlg.scrollTop=0
}
async function record(){
 modal(vinylTabs(false)+'<div class=kicker id=rotationSource>Listening picks</div><div id=track aria-live=polite></div>')
 $('.vinylTabs button:last-child').onclick=allTimeMusic
 dlg.scrollTop=0
 const el=$('#track')
 el.textContent='Checking the turntable…'
 try{
  const result=await api(isOwner?'spotify/chart':'record')
  if(!el.isConnected)return
  const rows=[['Top song','track'],['From the album','album'],['Top artist','artist']]
  const picks=rows.map(([label,key])=>{
   const item=result.picks?.[key]
   if(!item?.name)return ''
   const title=esc(item.name)
   const link=/^https:\/\/open\.spotify\.com\/(track|artist|album)\/[A-Za-z0-9]+$/.test(item.link)
   return '<div class=leg><small>'+label+'</small><strong>'+(link?'<a href="'+esc(item.link)+'" target=_blank rel=noopener>'+title+'</a>':title)+'</strong>'+(item.by?'<span>'+esc(item.by)+'</span>':'')+'</div>'
  }).join('')
  $('#rotationSource').textContent=picks?(result.stale?'Spotify · Saved picks':'Spotify · Past 4 weeks'):'Vinyl'
  el.innerHTML=picks||'<p class=muted>'+(isOwner&&!result.connected?'Connect Spotify to fill the record sleeve.':'No listening picks yet.')+'</p>'
  if(isOwner&&result.reconnect)el.insertAdjacentHTML('beforeend','<p>Reconnect Spotify to refresh your picks.</p>')
 }catch{
  if(!el.isConnected)return
  el.textContent='Couldn’t load listening picks. Try again in a moment.'
 }
 if(isOwner){
  const setup=document.createElement('button')
  setup.className='pill';setup.textContent='Spotify settings';setup.onclick=()=>spotifySettings()
  el.after(setup)
 }
}
let rail=null,trainDot=null,trainDue=0,trainBusy=false
const upcoming=()=>rail&&Date.now()-rail.at<180000?rail.trains.filter(r=>r.eta>Date.now()-7000):[]
async function getRail(){
 if(game.hidden||document.hidden||trainBusy||Date.now()<trainDue)return
 trainBusy=true
 try{rail=await api('trains')}catch{}
 trainBusy=false;trainDue=Date.now()+30000
 if(dlg.open&&$('#rail'))railList()
}
function railList(){
 const trains=upcoming().slice(0,4),el=$('#rail')
 el.innerHTML='<h3>Grand Central–42 St</h3>'+(trains.length?trains.map(r=>'<button class=arrival><b class=roundel>'+esc(r.route)+'</b><span>'+esc(r.to)+'</span>'+' <small>'+clock(r.eta)+'</small></button>').join(''):trainBusy?'Checking arrivals…':rail&&Date.now()-rail.at<180000?'No upcoming trains.':'Live arrival estimates unavailable.')+'<p class=muted>MTA estimates</p>'
 el.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>trainDetail(trains[i]))
}
function trainDetail(r){
 modal('<div class=kicker>NYC Subway · '+esc(r.route)+' train'+'</div><h2>'+esc(r.to)+'</h2><div class=leg><small>Grand Central–42 St · Estimated arrival</small>'+clock(r.eta)+'</div><p class=muted>MTA arrival prediction as of '+clock(rail.at)+'.</p><button class=pill id=allTransit>Back to the window</button>')
 $('#allTransit').onclick=board
}
// Lock an approaching train for the duration of its crossing so a revised
// estimate or a second train cannot snap it to another position.
let crossing=null,lastCrossed=0
function drawTrain(t){
 trainDot=null
 const now=Date.now(),r=upcoming()[0]
 if(crossing&&t-crossing.start>=23500){lastCrossed=crossing.train.eta;crossing=null}
 if(!crossing&&r&&r.eta-now<=42000&&r.eta>now&&r.eta>lastCrossed+14000)
  crossing={train:r,start:t}
 if(!rail||now-rail.at>180000)return
 const night=['Night','Midnight','Twilight'].includes(phase)
 c.save()
 c.transform(1,-.122,0,1,0,164)
 c.globalAlpha=night?.76:.58
 c.fillStyle=night?'#292943':'#4d536a'
 c.fillRect(0,5,345,2)
 for(let x=53;x<342;x+=47)c.fillRect(x,7,2,16)
 if(!crossing){c.restore();return}
 const f=(t-crossing.start)/23500,train=crossing.train
 const x=Math.round(-4+380*(train.north?f:1-f))
 trainDot={x,y:164-x*.122,r:train}
 c.translate(x,0)
 c.globalAlpha=night?.94:.84
 for(let i=-1;i<=1;i++){
  const a=i*24-12
  c.fillStyle='#30314b';c.fillRect(a,-4,24,9)
  c.fillStyle=night?'#918ca1':'#bbc1cb';c.fillRect(a+1,-4,22,7)
  c.fillStyle='#187455';c.fillRect(a+1,2,22,1)
  for(let j=0;j<5;j++){c.fillStyle=j===2?'#575974':night?'#ffd296':'#717a92';c.fillRect(a+2+4*j,-2,3,3)}
 }
 c.fillStyle='#ffebad';c.fillRect(train.north?34:-36,1,2,1)
 c.restore()
}
setInterval(()=>{getRail();if(dlg.open&&$('#rail'))railList()},5000)

const seriesNames=['Severance','BoJack Horseman','Rick and Morty','The Marvelous Mrs. Maisel','Someday or One Day','Hotel del Luna']
let seriesIndex=0
function seriesFrame(n){
 const frame=document.createElement('canvas')
 frame.width=64;frame.height=42
 const ctx=frame.getContext('2d')
 const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
 const oval=(color,x,y,w,h)=>{
  for(let i=-h;i<=h;i++){
   const r=Math.round(w*Math.sqrt(1-i*i/(h*h)))
   rect(color,x-r,y+i,2*r+1,1)
  }
 }
 if(n===0){
  rect('#acc4be',0,0,64,42);rect('#267771',0,18,64,24)
  for(let x of [0,23,46])rect('#faffec',x,2,17,3)
  rect('#5d948b',0,10,64,10);rect('#284750',0,11,64,1)
  rect('#d9d8b9',8,25,48,4);for(let x of [10,52])rect('#23484a',x,29,2,12)
  rect('#3d5858',20,9,24,16);rect('#eee5ca',19,8,23,16)
  rect('#122e38',21,10,19,12)
  for(let j=0;j<3;j++)for(let i=0;i<5;i++)rect('#6eebe1',23+i*3,12+j*3,1+i%2,1)
  rect('#8d9687',21,24,21,1);rect('#ffffdb',24,26,15,1)
 }else if(n===1){
  for(let [i,color] of ['#72559a','#ad70a0','#e68087','#ffb178','#ffce8a','#6e4578'].entries())rect(color,0,i*7,64,7)
  oval('#ffe6a0',44,19,7,7);oval('#764777',20,37,33,14);oval('#412d57',49,41,39,12)
  for(let x=12;x<39;x+=3)rect('#ffe7db',x,24-Math.round(Math.sin((x-8)/10)*4),2,4)
  for(let x of [6,56,61]){
   let y=x===56?9:15;rect('#28223e',x,y,1,32)
   for(let d of [-1,1])for(let j=0;j<7;j++)rect('#28223e',x+d*j,y+Math.round(j*j/8)-3,2,2)
   oval('#28223e',x,y,5,2)
  }
 }else if(n===2){
  rect('#161832',0,0,64,42)
  for(let i=0;i<50;i++)rect('#ab8cdf',i*19%64,i*i%41,1,1)
  for(let [j,color] of ['#16564a','#36a34b','#b8ff41','#73e52b','#dfff85','#44ba34','#a8f544'].entries())oval(color,32,21,16-j*2,20-j*2)
  for(let i=0;i<80;i++)rect('#eeff98',Math.round(32+i*.17*Math.cos(i*.22)),Math.round(21+i*.2*Math.sin(i*.22)),2,1)
 }else if(n===3){
  rect('#722043',0,0,64,42)
  for(let i=0;i<64;i+=5){rect('#ad355e',i,0,3,42);rect('#de627c',i,0,1,42)}
  oval('#f49799',32,19,15,24);rect('#3a1a35',0,37,64,5);oval('#ffcb93',32,37,15,2)
  rect('#37233c',31,16,2,21);rect('#37233c',26,36,12,2);oval('#37233c',32,14,5,7);oval('#ffe4b7',32,13,4,6)
  for(let y=10;y<18;y+=2)rect('#775265',29,y,7,1)
 }else if(n===4){
  // Sunlight across notebook paper, orange headphones and a blue tape player.
  rect('#fbe0af',0,0,64,42)
  for(let y=4;y<42;y+=5)rect('#e5bf9b',0,y,64,1)
  for(let x=0;x<64;x++)rect('#ffe9bd',x,0,1,Math.max(0,27-x))
  for(let j=0;j<2;j++)for(let x=-15;x<=15;x++){
   const y=Math.round(18-Math.sqrt(225-x*x))
   rect(j?'#54637a':'#2a283c',20+x,y+j,1,3-j)
  }
  for(let x of [5,35]){
   rect('#28273f',x-1,16,3,9)
   oval('#823827',x,24,4,7);oval('#ed5b22',x,23,4,6)
   rect('#ff9939',x-2,19,3,8);rect('#ffd382',x-2,20,1,4)
  }
  rect('#bd805f',12,13,20,27);rect('#313453',10,11,20,27)
  rect('#548ec5',11,11,18,25);rect('#244c91',12,12,16,23)
  rect('#9cdafa',12,12,16,1)
  for(let x of [13,17,21])rect('#5a5661',x,9,3,2)
  rect('#ff7441',25,9,3,2);rect('#16223e',13,16,14,11)
  rect('#80beda',14,17,12,9);rect('#21283e',14,19,12,5)
  for(let x of [16,23]){oval('#fdf1ce',x,21,2,2);rect('#2e3556',x,21,1,1)}
  rect('#f8ecd2',14,29,9,1);rect('#ff7048',14,32,5,1)
  for(let x of [24,26])rect('#162849',x,29,1,5)
  const digits=['010010110010010010111','111101101111001001111','111101101111001001111','111101101111101101111']
  digits.forEach((glyph,i)=>[...glyph].forEach((bit,k)=>{
   const y=Math.floor(k/3)
   if(bit==='1')rect('#513858',42+i*5+k%3+Math.floor((6-y)/3),15+y-i,1,1)
  }))
  for(let i=0;i<19;i++)rect('#d75536',42+i,25-Math.floor(i/5),1,1)
 }else{
  // A gold hotel silhouetted against the full moon, framed by the flowering tree.
  for(let i=0;i<6;i++)rect(['#151334','#221949','#35235b','#52316a','#84466a','#c57472'][i],0,i*7,64,7)
  for(let i=0;i<31;i++)rect('#ffe3bc',i*17%64,i*i%27,1,1)
  oval('#b98180',35,17,17,17);oval('#ffd991',35,17,16,16);oval('#fff1c5',35,17,15,15)
  oval('#ffe1ac',29,10,3,2);oval('#ffe1ac',41,13,2,2)
  for(let x=0;x<64;x+=5)rect('#342444',x,26+x%7,5,16)
  for(const [x,y,w] of [[15,28,40],[19,22,32],[24,16,22],[29,11,12]]){
   rect('#452339',x,y,w,42-y);rect('#b85a38',x+1,y+1,w-2,4)
   for(let i=x+2;i<x+w-1;i+=3)rect('#ffdc76',i,y+1,1,4)
   rect('#ffbc58',x-1,y,w+2,1);rect('#ffeb9f',x-2,y-1,2,1);rect('#ffeb9f',x+w,y-1,2,1)
   for(const i of [x,x+w-1])rect('#f6974d',i,y+1,1,5)
  }
  for(let i=0;i<5;i++)rect('#6b3230',34-i,6+i,2+i*2,1)
  for(let y=17;y<32;y+=6)for(let x=26;x<=44;x+=4){
   rect('#8e4339',x-1,y-1,4,6);rect((x+y)%3?'#ffe395':'#dc8449',x,y,2,4);rect('#713341',x,y+1,2,1)
  }
  for(const y of [21,27])rect('#ffbb5c',23,y,23,1)
  rect('#a64c31',34,3,1,5);rect('#ffcc72',27,33,16,9)
  oval('#71323a',35,38,5,5);rect('#ffedac',32,36,7,6);rect('#683040',35,36,1,6)
  for(const x of [18,22,47,51])rect('#ffb75f',x,35,2,6)
  for(let i=0;i<34;i++){
   rect('#201630',6+Math.round(3*Math.sin(i/7)),8+i,3+Math.floor(i/12),1)
   if(i<22)rect('#291837',i,23-Math.floor(i*.7),2,2)
  }
  for(const [x,y] of [[4,6],[11,10],[17,6],[21,9],[13,17],[2,15],[5,21],[58,32],[63,28]]){
   oval('#902c5a',x,y,5,3);oval('#e25786',x,y-1,4,3)
   for(let i=0;i<7;i++)rect(i%2?'#ff97aa':'#ffccbe',x-4+(i*3+y)%8,y-4+(i*x+2)%5,2,1)
  }
  for(let i=0;i<9;i++)rect('#ff93ae',13+i*4,12+i*7%20,1,1)
 }
 return frame
}
const seriesFrames=seriesNames.map((_,i)=>seriesFrame(i))
function screeningTabs(active){
 return '<div class=screenNav>'+['Films','Shows','Clips'].map(label=>'<button aria-pressed="'+(active===label)+'">'+label+'</button>').join('')+'</div>'
}
function bindScreeningTabs(){
 const actions=[()=>shelf('movies'),showList,showClips]
 dlg.querySelectorAll('.screenNav button').forEach((btn,i)=>{
  if(btn.getAttribute('aria-pressed')!=='true')btn.onclick=actions[i]
 })
 dlg.scrollTop=0
}
const showOrder=seriesNames.map((_,i)=>i).sort((a,b)=>seriesNames[a].localeCompare(seriesNames[b],'en'))
function fillShows(container){
 showOrder.forEach(i=>{
  const name=seriesNames[i]
  const row=document.createElement('button')
  row.className='seriesRow'
  const subtitle=i===4?'<span lang="zh-Hant">想見你</span>':i===5?'<span lang="ko">호텔 델루나</span>':''
  row.innerHTML='<img alt="" src="'+seriesFrames[i].toDataURL()+'"><span>'+name+subtitle+'</span>'
  row.onclick=()=>{seriesIndex=i;enter('Movie');dlg.close();say(name)}
  container.append(row)
 })
}
function showList(){
 modal(screeningTabs('Shows')+'<h2>Favorite shows</h2><div id=reel></div>')
 fillShows($('#reel'))
 bindScreeningTabs()
}

function savedLink(title,credit,url){
 return '<a class="leg savedLink" href="'+url+'" target="_blank" rel="noopener noreferrer"><strong>'+title+'</strong><span>'+credit+'</span></a>'
}
function readingTabs(saved){
 return '<div class="screenNav readingNav"><button aria-pressed="'+!saved+'">Books</button><button aria-pressed="'+saved+'">Bookmarks</button></div>'
}
function bookmarks(){
 modal(readingTabs(true)+readingLinks())
 $('.readingNav button').onclick=()=>shelf('books')
 dlg.scrollTop=0
}
function readingLinks(){
 return '<h2 id=corners>Corners of the internet</h2>'+
  '<p>I’m lucky to have grown up on the early internet! These are some of the pieces that shaped who I am today. I first read a lot of them in middle school, long before I could really understand them.</p>'+
  savedLink('Math Experiences','Holden Lee · silversheep · 2009','https://artofproblemsolving.com/community/u33156h280673p1519841')+
  savedLink('Kenyon commencement address','David Foster Wallace · <i>This Is Water</i> · 2005','https://www.kenyon.edu/news/archive/this-is-water/')+
  savedLink('Stanford commencement address','Steve Jobs · 2005','https://news.stanford.edu/stories/2005/06/youve-got-find-love-jobs-says')+
  savedLink('MIT Admissions Blogs','Student writing · Since 2004','https://mitadmissions.org/blogs/')+
  savedLink('Ask Polly','Heather Havrilesky · Since 2012','https://www.ask-polly.com/')
}
function deskPicks(){
 modal('<div class=kicker>On my desk</div><h2><a href="https://tuanyuan2008.github.io/tralango/" target="_blank" rel="noopener noreferrer">Tralango ↗</a></h2><p>I’m building an iPhone keyboard that helps you learn Mandarin while you text. It suggests phrases and explains when you’d use them.</p>')
}
function showClips(){
 modal(screeningTabs('Clips')+'<h2>My favorite video</h2>'+
  savedLink('The heron spelling bee','Watch on YouTube','https://www.youtube.com/watch?v=hgP_wiBOpZA'))
 bindScreeningTabs()
 $('.savedLink').onclick=()=>mute()
}
