const activities=['Coding','Piano','Reading','Movie','Mahjong','Tea','Vinyl','Packing','Stretching','Exploring']
// Rows follow the same eight light phases as the window.
// Activity odds stay the same all year. Only the phase boundaries change.
const rows=[
 // Code, Piano, Read, Movie, Mahjong, Tea, Vinyl, Pack, Stretch, Explore
 [ 5, 10, 15,  5,  0, 45,  5,  5,  5,  5], // Dawn
 [20, 15, 10,  0,  0, 25,  5, 10, 10,  5], // Morning
 [60,  5,  5,  0,  0, 20,  5,  0,  0,  5], // Midday
 [90,  0,  0,  0,  0,  0,  5,  0,  0,  5], // Afternoon
 [10, 10, 10, 25, 25,  0,  5,  5,  5,  5], // Sunset
 [ 5,  5,  5, 30, 35,  0,  5,  5,  5,  5], // Twilight
 [ 5,  5,  5, 20, 25,  0,  5, 15, 15,  5], // Night
 [10,  0, 10, 20,  0, 20, 10, 10, 10, 10]  // Midnight
]
let slots=[]
function seasonalSlots(season){
 const [rise,set]={Winter:[7,17],Spring:[6,19],Summer:[5,20],Fall:[7,18]}[season]
 const times=[rise-1,rise+1,11,14,set-1,set+1,set+2,23,rise-1]
 return rows.map((row,i)=>[times[i],times[i+1],row.slice()])
}
const pets={cat:'Russian Blue',ben:'Bengal',akita:'Akita Inu',saint:'Saint Bernard',raccoon:'Raccoon',otter:'River Otter'}
const defaults={special:'auto',Owl:25,Cube:10,Cards:50,Chess:50,Snowboard:50,summerDress:'daily',flowers:"auto",breed:'random',hour:-1,season:'auto',light:'auto',weather:'live',start:'auto'}
let config={...defaults}
let isOwner=false
let cat,props={},timer,pose='',seat=0,arrival=0,weather,season,hr,slot
function pick(weights){let n=Math.random()*100;return weights.findIndex(w=>(n-=w)<0)}
const partyLooks={silver:'New Year’s Eve',lny:'Lunar New Year · Qipao',cheer:'Olivia Rodrigo',jade:'Chun-Li',rave:'Rave night',lbd:'Little black dress'}
const petOdds=[34,34,14,14,3,1]
let party='',partyChance=0
function partyLook(now,hour,choice,chance){
 if(choice==='seasonal')return ''
 if(Object.hasOwn(partyLooks,choice))return choice
 const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
 if(local.endsWith('-10-31'))return chance<50?'cheer':'jade'
 if((local.includes('-01-')||local.includes('-02-'))&&holidayFlower(now)==='plum')return 'lny'
 if(local.endsWith('-12-31'))return 'silver'
 const day=new Date(local+'T12:00:00Z').getUTCDay()
 // An outing after midnight belongs to the previous evening.
 const night=hour<4?(day+6)%7:day
 if(night!==5&&night!==6)return ''
 if(hour<4||hour>=19)return chance<20?'rave':chance<35?'lbd':''
 return hour>=17&&chance<15?'lbd':''
}
function timeNow(){
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hourCycle:'h23',hour:'2-digit',month:'numeric'}).formatToParts(new Date)
 const get=k=>Number(parts.find(p=>p.type===k).value)
 hr=config.hour<0?get('hour'):Number(config.hour)
 party=partyLook(new Date(),hr,config.special,partyChance)
 season=config.season==='auto'?['Winter','Spring','Summer','Fall'][Math.floor(get('month')%12/3)]:config.season
 slots=seasonalSlots(season)
 slot=slots.find(([a,b])=>a<b?hr>=a&&hr<b:hr>=a||hr<b)
}
let visitDress='plaid'
function summerLook(choice,now=new Date()){
 const prints=['plaid','lemon','dress','cherry']
 if(choice!=='daily')return prints.includes(choice)?choice:'plaid'
 const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
 return prints[Math.floor(Date.parse(date+'T00:00:00Z')/86400000)%prints.length]
}
function holidayFlower(now){
 const zone='America/New_York'
 const local=new Intl.DateTimeFormat('sv-SE',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit'}).format(now)
 const fallback=local.endsWith('-02-14')?'redroses':''
 // ICU versions disagree on the February 2027 new moon near midnight.
 if(local.startsWith('2027-02-'))return local==='2027-02-06'?'plum':fallback
 if(local.endsWith('-10-31'))return 'lilies'
 try{
  const cal=new Intl.DateTimeFormat('en-US-u-ca-chinese',{month:'numeric',day:'numeric',timeZone:zone})
  if(cal.resolvedOptions().calendar!=='chinese')return fallback
  const parts=cal.formatToParts(now)
  const value=type=>parts.find(p=>p.type===type)?.value
  const lunar=value('month')+'/'+value('day')
  // Lunar New Year takes precedence if it falls on February 14.
  if(lunar==='1/1')return 'plum'
  if(lunar==='8/15')return 'osmanthus'
  if(lunar==='9/9')return 'mums'
 }catch{}
 return fallback
}
function seasonalFlower(season,r=Math.random(),now=new Date()){
 const special=holidayFlower(now)
 if(special)return special
 if(season==='Fall')return r<.70?'dahlias':r<.85?'sunflowers':'rose'
 if(season==='Winter')return r<.10?'blossom':r<.25?'dahlias':'rose'
 if(season==='Summer')return r<.20?'blossom':r<.80?'sunflowers':'rose'
 return r<.80?'blossom':r<.90?'sunflowers':'rose'
}
function roll(){
 seriesIndex=Math.floor(Math.random()*seriesNames.length)
 partyChance=Math.random()*100
 visitDress=summerLook(config.summerDress)
 timeNow()
 cat=config.breed==='random'?Object.keys(pets)[pick(petOdds)]:config.breed
 for(let k of ['Owl','Cube','Cards','Snowboard','Chess'])props[k]=Math.random()*100<config[k]
 props.Snowboard&&=season==='Winter'
 previewPhase='';syncWeather();refreshWeather()
 bouquet=config.flowers==='auto'?seasonalFlower(season):config.flowers; relocateBear()
 enter(config.start==='auto'?activities[pick(slot[2])]:config.start,0,false)
}
function say(s){let el=$('#toast');el.classList.toggle('credit',s===pianoCredit);el.textContent=s;el.style.opacity=1;clearTimeout(timer);timer=setTimeout(()=>el.style.opacity=0,3000)}
