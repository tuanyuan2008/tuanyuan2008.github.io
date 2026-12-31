// The album order matches the physical clips above the piano.
const trips=[
 ['Mexico','Xochimilco','Marigolds and painted boats on the canals of Mexico City.','mexico.webp', [487,97,11,18],[487,83,16,5,-4,25]],
 ['Japan','Mount Fuji','Sakura, a vermilion pagoda and a snowcap.','japan.webp',[514,115,12,22],[508,98,17,4,-3,26]],
 ['Norway','Lofoten','Fjords and steep trails on the way up Reinebringen.','norway.webp',[547,132,22,31],[531,105,37,3,-2,46]],
 ['Croatia','Dubrovnik','Terracotta rooftops above the Adriatic.','croatia.webp',[584,114,14,19],[575,103,17,-2,0,25]]
]
const prints=trips.map(t=>{const im=new Image();im.src=t[3];return im})
function wallPrints(){
 c.save()
 c.globalAlpha=['Night','Twilight','Midnight'].includes(phase)?.73:.88
 for(let i=0;i<trips.length;i++){
  const frame=trips[i][5],im=prints[i]
  if(!frame||!im.naturalWidth)continue
  const [x,y,w,dy,dx,h]=frame
  c.save()
  c.transform(1,dy/w,dx/h,1,x,y)
  const cropH=im.width*h/w
  c.drawImage(im,0,(im.height-cropH)*.5,im.width,cropH,0,0,w,h)
  c.restore()
 }
 c.restore()
}
function globe(){
 modal('<div class=kicker>Travel · 01–04</div><h2>Postcards</h2><div class=album>'+trips.map(([country,place,,src],i)=>'<button data-stop="'+i+'"><img src="'+src+'" alt="'+place+'"><span>'+country+'</span></button>').join('')+'</div>')
 dlg.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>postcard(+b.dataset.stop))
}
function postcard(i){
 const [country,place,note,src]=trips[i]
 const next=(i+1)%trips.length
 modal('<div class=kicker>Postcard 0'+(i+1)+' / 04 · '+country+'</div><h2>'+place+'</h2><div class=postcard><img src="'+src+'" alt="'+place+', '+country+'"></div><p>'+note+'</p><footer class=tripnav><button class=pill id=album>All postcards</button><button id=nextTrip>'+trips[next][0]+' →</button></footer>')
 $('#album').onclick=globe
 $('#nextTrip').onclick=()=>postcard(next)
 dlg.scrollTop=0
}
