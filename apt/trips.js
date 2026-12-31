// The album follows this list. The wall samples it once per visit.
const trips=[
 ["China","Zhangjiajie","Pines above a sea of mist in Hunan.","zhangjiajie.webp"],
 ["Japan","Mount Fuji","Sakura, a vermilion pagoda and a snowcap.","japan.webp"],
 ["Mexico","Xochimilco","Marigolds and painted boats on the canals of Mexico City.","mexico.webp"],
 ["Norway","Lofoten","Fjords and steep trails on the way up Reinebringen.","norway.webp"],
 ["Washington, DC","Tidal Basin","Cherry blossoms framing the Jefferson Memorial.","dc.webp"],
 ["Maine","Acadia","The Bubbles, twice over in Jordan Pond.","acadia-sky.webp"],
 ["Rhode Island","Providence","this and a college situationship","providence-summer.webp"],
 ["Hong Kong","Hong Kong","A red-sailed junk cuts through ribbons of neon on Victoria Harbour.","hong-kong.webp"],
 ["Taiwan","Alishan","A little red train through giant cypresses.","alishan.webp"],
 ["California","Napa","Purple grapes tucked under the leaves, golden hills beyond the vines.","napa-vines.webp"],
 ["Louisiana","New Orleans","Lilac blooms spill through the iron lace of a French Quarter balcony.","new-orleans.webp"],
 ["Guatemala","Acatenango","Above the clouds, with an unexpected hiking buddy.","acatenango-dog.webp"],
 ["California","San Diego","Sea lions on the rocks at La Jolla Cove.","san-diego.webp"],
 ["Arizona","Phoenix","Prickly pears in bloom beneath the saguaros.","phoenix-sun.webp"],
 ["Montréal","Vieux-Port","Skating under the Ferris wheel.","vieux-port.webp"],
 ["Canada","Banff","A wisp of smoke beyond the ridge. Someone’s eyeing the canoe.","banff-bear.webp"],
 ["Hawaii","Honolulu","Diamond Head from the water’s edge.","honolulu.webp"],
 ["Croatia","Dubrovnik","Terracotta rooftops above the Adriatic.","croatia.webp"],
 ["Ohio","Cincinnati","A silverback among the tulips at the Cincinnati Zoo.","cincinnati-gorilla.webp"],
 ["France","Metz","A little street in the city where I studied abroad.","metz.webp"]
]
const clips=[
 [[487,97,11,18],[487,83,16,5,-4,25]],
 [[514,115,12,22],[508,98,17,4,-3,26]],
 [[547,132,22,31],[531,105,37,3,-2,46]],
 [[584,114,14,19],[575,103,17,-2,0,25]]
]
const pool=trips.map((_,i)=>i)
const wallCards=clips.map(([hit,frame])=>{
 const index=pool.splice(Math.floor(Math.random()*pool.length),1)[0]
 const image=new Image()
 image.src=trips[index][3]
 return {hit,frame,index,image}
})
function wallPrints(){
 c.save()
 c.globalAlpha=['Night','Twilight','Midnight'].includes(phase)?.73:.88
 for(const {frame,image:im} of wallCards){
  if(!im.naturalWidth)continue
  const [x,y,w,dy,dx,h]=frame
  c.save()
  c.transform(1,dy/w,dx/h,1,x,y)
  const scale=Math.max(w/im.width,h/im.height)
  const sw=w/scale,sh=h/scale
  c.drawImage(im,(im.width-sw)/2,(im.height-sh)/2,sw,sh,0,0,w,h)
  c.restore()
 }
 c.restore()
}
function globe(){
 modal('<div class=kicker>Travel · '+trips.length+' places</div><h2>Postcards</h2><p class=albumNote>A few places I’ve been...</p><div class=album>'+trips.map(([,place,,src],i)=>'<button data-stop="'+i+'"><img loading=lazy src="'+src+'" alt=""><span>'+place+'</span></button>').join('')+'</div>')
 dlg.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>postcard(+b.dataset.stop))
 dlg.scrollTop=0
}
function postcard(i){
 const [region,place,note,src]=trips[i]
 const prev=(i+trips.length-1)%trips.length
 const next=(i+1)%trips.length
 modal('<div class=kicker>Postcard '+String(i+1).padStart(2,'0')+' / '+trips.length+(region===place?'':' · '+region)+'</div><h2>'+place+'</h2><div class=postcard><img src="'+src+'" alt="'+place+'"></div><p>'+note+'</p><footer class=tripnav><button id=prevTrip aria-label="Previous postcard, '+trips[prev][1]+'">←<span> '+trips[prev][1]+'</span></button><button class=pill id=album>All postcards</button><button id=nextTrip aria-label="Next postcard, '+trips[next][1]+'"><span>'+trips[next][1]+' </span>→</button></footer>')
 $('#prevTrip').onclick=()=>postcard(prev)
 $('#album').onclick=globe
 $('#nextTrip').onclick=()=>postcard(next)
 dlg.scrollTop=0
}
