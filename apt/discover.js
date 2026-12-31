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
 modal('<div class=kicker>'+(book?'Books':'Film')+'</div><h2>'+(book?'On my bookshelf':'Movie diary')+'</h2><div id=picks></div><p id=sync class=muted aria-live=polite></p>')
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
async function record(){
 modal('<div class=kicker id=rotationSource>Listening picks</div><h2>In rotation</h2><div class=disc aria-hidden=true></div><div id=track aria-live=polite></div>')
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
