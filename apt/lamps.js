const lampTones={Honey:[255,173,74],Rose:[255,96,148],Lilac:[173,119,255],Sky:[84,169,255],Mint:[84,225,198]}
const lampPlaces=[[140,207,15,7],[503,203,18,11],[24,426,25,17]]
let lampMode='warm',lampColors=['Rose','Lilac','Sky'],lampAudio,lampMeter,lampSamples,level=0,cycle=0,lampTick=0
function lampMenu(){
 modal('<div class=kicker>Apartment lights</div><h2>Mood lighting</h2><div id=lampModes>'+[['warm','Original'],['steady','Steady'],['sync','Music mood']].map(([k,v])=>'<button data-mode="'+k+'">'+v+'</button>').join('')+'</div><div id=lampTones>'+Object.entries(lampTones).map(([name,rgb])=>'<button data-tone="'+name+'"><i style="background:rgb('+rgb+')"></i>'+name+'</button>').join('')+'</div><p id=lampHint class=muted aria-live=polite></p><footer><button id=lampPlay class=pill></button><button id=lampDone>Done</button></footer>')
 const start=$('#lampPlay')
 function update(){
  dlg.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===lampMode))
  dlg.querySelectorAll('[data-tone]').forEach(b=>b.setAttribute('aria-pressed',lampMode==='sync'?lampColors.includes(b.dataset.tone):lampMode==='steady'&&lampColors[0]===b.dataset.tone))
  start.textContent=music.paused?'Play piano':'Mute piano'
  $('#lampHint').textContent=lampMode==='sync'?'Choose one or more colors. The glow follows the apartment piano and cycles as it plays.':'Pick a color for all three lamps, or try Music mood with the piano.'
 }
 dlg.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{
  lampMode=b.dataset.mode
  if(lampMode==='sync'&&meterUnavailable)meterFallback()
  update()
 })
 dlg.querySelectorAll('[data-tone]').forEach(b=>b.onclick=()=>{
  const tone=b.dataset.tone
  if(lampMode!=='sync'){lampMode='steady';lampColors=[tone,...lampColors.filter(v=>v!==tone)]}
  else if(!lampColors.includes(tone))lampColors.push(tone)
  else if(lampColors.length>1)lampColors=lampColors.filter(v=>v!==tone)
  cycle=0;update()
 })
 start.onclick=()=>{
  if(music.paused){$('#sound').hidden=false;play();dlg.close()}
  else{mute();update()}
 }
 $('#lampDone').onclick=()=>dlg.close()
 update()
}
let meterUnavailable=false
function meterFallback(){
 lampMode='steady'
 say('Music sync is unavailable in this browser.')
}
// Wire the piano once, before its first note. The analyser only reads samples.
function enableLampMeter(){
 if(meterUnavailable){if(lampMode==='sync')meterFallback();return}
 try{
  if(!lampAudio){
   lampAudio=new (window.AudioContext||window.webkitAudioContext)()
   lampMeter=lampAudio.createAnalyser()
   lampMeter.fftSize=1024
   lampSamples=new Uint8Array(lampMeter.fftSize)
   const source=lampAudio.createMediaElementSource(piano)
   source.connect(lampAudio.destination)
   source.connect(lampMeter)
  }
  lampAudio.resume().catch(()=>say('Tap Play to resume the lights.'))
 }catch{
  meterUnavailable=true
  if(lampMode==='sync')meterFallback()
 }
}
function lampGlow(t){
 const dt=Math.min(.08,(t-lampTick)/1000)
 lampTick=t
 if(lampMode==='warm')return
 let intensity=0
 if(lampMode==='sync'&&lampMeter&&!piano.paused){
  lampMeter.getByteTimeDomainData(lampSamples)
  let power=0
  for(const v of lampSamples)power+=(v-128)**2
  intensity=Math.min(1,Math.sqrt(power/lampSamples.length)/9)
  cycle+=dt*(.1+level*.22)
 }
 level+=(intensity-level)*(1-Math.exp(-dt*(intensity>level?6:2)))
 const step=lampMode==='sync'?cycle:0
 const color=i=>lampTones[lampColors[(Math.floor(step)+i)%lampColors.length]]
 const mix=(1-Math.cos(Math.PI*(step%1)))/2
 const rgb=color(0).map((v,i)=>Math.round(v*(1-mix)+color(1)[i]*mix))
 c.save()
 for(const [x,y,w,h] of lampPlaces){
  const radius=w*(3.8+level)
  const g=c.createRadialGradient(x,y,0,x,y,radius)
  g.addColorStop(0,'rgba('+rgb+',.94)');g.addColorStop(.38,'rgba('+rgb+',.5)');g.addColorStop(1,'rgba('+rgb+',0)')
  c.globalCompositeOperation='color';c.globalAlpha=.98;c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2)
  c.globalCompositeOperation='screen';c.globalAlpha=.42+.42*level;c.fillRect(x-radius,y-radius,radius*2,radius*2)
  c.globalAlpha=.85;c.fillStyle='rgb('+rgb+')'
  c.beginPath();c.ellipse(x,y,w*.78,h*.73,x===140?-.35:0,0,Math.PI*2);c.fill()
 }
 c.restore()
}
