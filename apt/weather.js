const station='https://api.weather.gov/stations/KNYC/observations/latest'
const weatherNames={still:'Clear',cloud:'Overcast',rain:'Rain',snow:'Snow',fog:'Fog',shower:'Downpour'}
const ageLimit=2*3600000
let report=null,fetching=false,failed=false,lastQuery=0
function classify(p){
 const d=(p.textDescription||'').toLowerCase()
 if(!d||/unknown|unavailable/.test(d))throw Error('No observation')
 if(/snow|flurr|sleet|ice pellet|wintry/.test(d))return 'snow'
 if(/heavy rain|thunder/.test(d))return 'shower'
 if(/rain|drizzle|shower/.test(d))return 'rain'
 if(/mist|fog|haze|smoke/.test(d))return 'fog'
 if(/overcast|mostly cloudy|^cloudy/.test(d))return 'cloud'
 return 'still'
}
function fresh(r){return r&&weatherNames[r.kind]&&Number.isFinite(r.time)&&r.time<Date.now()+300000&&Date.now()-r.time<ageLimit}
try{let old=JSON.parse(localStorage.centralPark);if(fresh(old))report=old}catch{}
function liveStatus(){
 if(config.weather!=='live')return 'Manual preview · '+weatherNames[weather]
 if(!fresh(report))return fetching?'Checking Central Park…':'NYC observation unavailable · showing clear skies'
 return (failed?'Cached · ':'')+(report.source||'NWS Central Park')+' · '+report.desc+' · '+new Date(report.time).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'})+' ET'
}
function syncWeather(){
 weather=config.weather==='live'?(fresh(report)?report.kind:'still'):config.weather
 chooseLight()
 for(const line of document.querySelectorAll('#report,#windowWeather')){
  line.textContent=liveStatus()
  if(config.weather==='live'&&fresh(report)&&report.source==='Open-Meteo estimate'){
   const a=document.createElement('a')
   a.href='https://open-meteo.com/';a.target='_blank';a.rel='noopener';a.textContent='Open-Meteo'
   const [before,after]=line.textContent.split('Open-Meteo')
   line.replaceChildren(before,a,after)
  }
 }
}
async function refreshWeather(){
 if(game.hidden||document.hidden||config.weather!=='live'||fetching)return
 if(Date.now()-lastQuery<(failed?120000:600000)){syncWeather();return}
 lastQuery=Date.now();fetching=true;syncWeather()
 try{
  const data=await api('weather').catch(()=>null)
  let reading=data?.report
  if(!reading){
   const response=await fetch(station,{signal:AbortSignal.timeout(8000),credentials:'omit'})
   if(!response.ok)throw Error('Unavailable')
   const p=(await response.json()).properties
   reading={source:'NWS Central Park',time:Date.parse(p.timestamp),desc:p.textDescription}
  }
  const r={...reading,kind:classify({textDescription:reading.desc})}
  if(!fresh(r))throw Error('Old')
  report=r;failed=!!data?.stale&&!!data.report
  try{localStorage.centralPark=JSON.stringify(report)}catch{}
 }catch{failed=true}
 finally{fetching=false;syncWeather()}
}
setInterval(refreshWeather,60000)
document.addEventListener('visibilitychange',refreshWeather)
