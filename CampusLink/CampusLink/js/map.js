const C=CAMPUS,$=id=>document.getElementById(id),mk={};let map,me=null,meM=null,accuracyM=null,line=null,routeBadge=null,cur=null,selected=null,gt=null,locWatch=null,locFixTimer=null,pathGraph={},gpsMe=null,demoActive=false,demoMarker=null;
const normalize=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const fm=d=>d>=1000?(d/1000).toFixed(1)+' kilometers':Math.round(d)+' meters';
const routeTargets=destination=>destination.routeAccess||[[destination.lat,destination.lng]];
const selectedInfoGap=18,selectedInfoInset=8;
const maxLocationAccuracy=35;
const ic=(s,d)=>L.divIcon({className:'',html:`<div class="dot${s?' sel':''}${d?' dest':''}"></div>`,iconSize:[22,22],iconAnchor:[11,11]});
const photo=b=>`${b.folder}/${b.id}/photo.jpg`;
let mapGalleryPhotos=[],mapGalleryIndex=0;
function showMapGalleryPhoto(index){
 if(!mapGalleryPhotos.length)return;
 mapGalleryIndex=(index+mapGalleryPhotos.length)%mapGalleryPhotos.length;
 const im=$('ph');im.style.display='block';im.src=mapGalleryPhotos[mapGalleryIndex];
 if($('image-viewer').open)$('full-image').src=mapGalleryPhotos[mapGalleryIndex];
 document.querySelectorAll('#info .gallery-dot').forEach((dot,i)=>dot.classList.toggle('active',i===mapGalleryIndex));
}
function openFullImage(){
 if(!selected||!mapGalleryPhotos.length)return;
 $('image-viewer-title').textContent=selected.name;
 $('full-image').src=mapGalleryPhotos[mapGalleryIndex];
 $('full-image').alt=`${selected.name} photo`;
 $('image-viewer').showModal();
}
function setupMapGallery(b){
 const base=photo(b).replace(/\/photo\.jpg$/,'');
 const photoPaths=b.id==='iett-2'
  ?[`${b.folder}/iett/photo.jpg`]
  :b.id==='iett'
   ?[`${b.folder}/iett-2/photo.jpg`,`${base}/photo3.jpg`]
   :[photo(b),`${base}/photo2.jpg`,`${base}/photo3.jpg`];
 const photos=[photoPaths[0]];
 const gallery=document.querySelector('#info .photo-gallery');
 gallery.querySelectorAll('.gallery-arrow,.gallery-dots,.gallery-expand').forEach(el=>el.remove());
 gallery.insertAdjacentHTML('beforeend','<button type="button" class="gallery-expand" aria-label="View full image" title="View full image" aria-haspopup="dialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3H3v5m0-5 7 7m6-7h5v5m0-5-7 7M8 21H3v-5m0 5 7-7m6 7h5v-5m0 5-7-7"/></svg></button>');
 gallery.querySelector('.gallery-expand').onclick=openFullImage;
 mapGalleryPhotos=photos;mapGalleryIndex=0;showMapGalleryPhoto(0);
 Promise.all(photoPaths.slice(1).map(candidate=>new Promise(resolve=>{
  const probe=new Image();
  probe.onload=()=>resolve(candidate);probe.onerror=()=>resolve(null);probe.src=candidate;
 }))).then(extra=>{
  mapGalleryPhotos=[...photos,...extra.filter(Boolean)];
  if(mapGalleryPhotos.length>1){
   gallery.insertAdjacentHTML('beforeend','<button type="button" class="gallery-arrow gallery-prev" aria-label="Previous photo">‹</button><button type="button" class="gallery-arrow gallery-next" aria-label="Next photo">›</button><div class="gallery-dots"></div>');
   gallery.querySelector('.gallery-dots').innerHTML=mapGalleryPhotos.map((_,i)=>`<button type="button" class="gallery-dot${i===0?' active':''}" aria-label="Photo ${i+1}"></button>`).join('');
   gallery.querySelector('.gallery-prev').onclick=()=>showMapGalleryPhoto(mapGalleryIndex-1);
   gallery.querySelector('.gallery-next').onclick=()=>showMapGalleryPhoto(mapGalleryIndex+1);
   gallery.querySelectorAll('.gallery-dot').forEach((dot,i)=>dot.onclick=()=>showMapGalleryPhoto(i));
   CampusGallery.enableSwipe(gallery,()=>showMapGalleryPhoto(mapGalleryIndex-1),()=>showMapGalleryPhoto(mapGalleryIndex+1));
  }
  showMapGalleryPhoto(0);
 });
}
addEventListener('campus-ready',()=>{
 map=L.map('map',{zoomSnap:.25,attributionControl:false,maxBoundsViscosity:1});
 map.on('move zoom resize moveend zoomend',positionInfo);
 L.imageOverlay('img/campus-plan.png',C.bounds).addTo(map);map.fitBounds(C.bounds);
 const z=map.getBoundsZoom(C.bounds);map.setMinZoom(z).setMaxZoom(z+2.5).setMaxBounds(L.latLngBounds(C.bounds).pad(.03));
 buildPathGraph();
 C.buildings.forEach(b=>{mk[b.id]=L.marker([b.lat,b.lng],{icon:ic(0)}).addTo(map).bindTooltip(b.name,{className:'campus-location-tooltip',direction:'top',offset:[0,-8]}).on('click',e=>{if(demoActive){moveDemoLocation([e.latlng.lat,e.latlng.lng]);pick(b.id)}else pick(b.id)})});
 map.on('click',e=>{if(demoActive)moveDemoLocation([e.latlng.lat,e.latlng.lng])});
 render(C.buildings); $('q').oninput=e=>search(e.target.value);
 $('q').onkeydown=e=>{if(e.key==='Enter'){const first=$('list').querySelector('.item');if(first)first.click()}};
 $('close-info').onclick=closeInfo;
 document.querySelector('.map-location-heading').appendChild($('close-info'));
 $('close-image-viewer').onclick=()=> $('image-viewer').close();
 $('image-viewer').addEventListener('click',e=>{if(e.target===$('image-viewer'))$('image-viewer').close()});
 $('set-destination').onclick=setDestination;
 $('clear-destination').onclick=clearDestination;
 $('demo-location').onclick=toggleDemoLocation;
 $('hide-directory').onclick=()=>toggleDirectory(false);
 $('show-directory').onclick=()=>toggleDirectory(true);
 $('map-qr').onclick=()=>{if(selected)CampusQR.open(selected.name,selected.id)};
 $('vg').onchange=e=>{clearInterval(gt);if(e.target.checked){tell();gt=setInterval(()=>me&&tell(),25000)}};
 if(location.hash){pick(location.hash.slice(1));setDestination()}
});
function toggleDirectory(open){$('directory-panel').hidden=!open;$('show-directory').hidden=open;
 const app=document.querySelector('.app');app.classList.toggle('directory-hidden',!open);
 if(open){app.classList.remove('location-selected');$('info').style.display='none';map.setMaxBounds(L.latLngBounds(C.bounds).pad(.03))}
 requestAnimationFrame(()=>map.invalidateSize({pan:false}))}
function positionInfo(){
 const info=$('info');if(!selected||info.style.display==='none')return;
 const app=document.querySelector('.app'),mapRect=map.getContainer().getBoundingClientRect(),appRect=app.getBoundingClientRect();
 const card=info.getBoundingClientRect(),point=map.latLngToContainerPoint([selected.lat,selected.lng]);
 const mapLeft=mapRect.left-appRect.left,mapTop=mapRect.top-appRect.top,mapRight=mapRect.right-appRect.left,mapBottom=mapRect.bottom-appRect.top;
 const markerX=mapLeft+point.x,markerY=mapTop+point.y,margin=10;
 const minX=mapLeft+card.width/2+margin,maxX=mapRight-card.width/2-margin;
 let left=minX<=maxX?Math.max(minX,Math.min(maxX,markerX)):(mapLeft+mapRight)/2;
 const minTop=mapTop+selectedInfoInset,maxTop=mapBottom-card.height-selectedInfoInset;
 let top=markerY-card.height-selectedInfoGap;
 if(top<minTop){const below=markerY+selectedInfoGap;top=below<=maxTop?below:Math.max(minTop,Math.min(maxTop,top))}
 else top=Math.min(top,maxTop);
 const directory=$('show-directory');
 if(!directory.hidden&&getComputedStyle(directory).display!=='none'){
  const control=directory.getBoundingClientRect(),controlLeft=control.left-appRect.left,controlRight=control.right-appRect.left;
  const controlTop=control.top-appRect.top,controlBottom=control.bottom-appRect.top,gap=8;
  const overlaps=(x,y)=>x-card.width/2<controlRight&&x+card.width/2>controlLeft&&y<controlBottom&&y+card.height>controlTop;
  if(overlaps(left,top)){
   const vertical=[controlBottom+gap,controlTop-card.height-gap]
    .filter(y=>y>=minTop&&y<=maxTop&&(y+card.height<=markerY-selectedInfoGap||y>=markerY+selectedInfoGap)&&!overlaps(left,y))
    .sort((a,b)=>Math.abs(a-top)-Math.abs(b-top));
   if(vertical.length)top=vertical[0];
   else{
    const side=[controlLeft-gap-card.width/2,controlRight+gap+card.width/2]
     .filter(x=>x>=minX&&x<=maxX&&!overlaps(x,top))
     .sort((a,b)=>Math.abs(a-left)-Math.abs(b-left));
    if(side.length)left=side[0];
   }
  }
 }
 info.style.left=`${left}px`;info.style.top=`${top}px`;info.style.right='auto';info.style.bottom='auto';info.style.transform='translateX(-50%)';
}
function search(raw){const v=normalize(raw);const l=!v?C.buildings:C.buildings.filter(b=>normalize([b.name,b.label,...b.aliases].join(' ')).includes(v));
 render(l);say(v?(l.length?`${l.length} matching location${l.length===1?'':'s'} found`:'No matching location found. Try a shorter name or category.'):`Showing ${l.length} locations`)}
function render(l){$('list').innerHTML=l.map(b=>`<div class="item${cur&&cur.id===b.id?' destination':''}" id="i-${b.id}" role="button" tabindex="0" onclick="pick('${b.id}')"><strong class="item-name">${b.name}</strong><span class="dest-tag"${cur&&cur.id===b.id?'':' hidden'}>Destination</span><small>${b.label}</small></div>`).join('');
 $('list').querySelectorAll('.item').forEach(el=>el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}})}
function clearRoute(){if(line){map.removeLayer(line);line=null}if(routeBadge){map.removeLayer(routeBadge);routeBadge=null}}
function closeInfo(){if($('image-viewer').open)$('image-viewer').close();$('info').style.display='none';map.setMaxBounds(L.latLngBounds(C.bounds).pad(.03));
 const app=document.querySelector('.app');app.classList.remove('location-selected');
 if(matchMedia('(max-width:760px)').matches&&app.classList.contains('directory-hidden'))toggleDirectory(true)}
function clearDestination(){if($('image-viewer').open)$('image-viewer').close();if(cur)mk[cur.id].setIcon(ic(0)).setZIndexOffset(0);if(selected&&(!cur||selected.id!==cur.id))mk[selected.id].setIcon(ic(0)).setZIndexOffset(0);cur=null;selected=null;$('info').style.display='none';map.setMaxBounds(L.latLngBounds(C.bounds).pad(.03));document.querySelector('.app').classList.remove('location-selected');
 document.querySelectorAll('.item').forEach(e=>{e.classList.remove('on','destination');const tag=e.querySelector('.dest-tag');if(tag)tag.hidden=true});$('set-destination').classList.remove('is-set');$('set-destination').textContent='Set destination';$('set-destination').disabled=false;$('set-destination').setAttribute('aria-pressed','false');$('clear-destination').style.display='none';clearRoute();
 history.replaceState(null,'',location.pathname+location.search);map.fitBounds(C.bounds);
 say('Destination cleared. Choose a building or place to set another destination.')}
function setDestination(){if(!selected)return;if(!cur||cur.id!==selected.id)clearRoute();if(cur&&cur.id!==selected.id)mk[cur.id].setIcon(ic(0)).setZIndexOffset(0);cur=selected;mk[cur.id].setIcon(ic(1,true)).setZIndexOffset(1000);
 history.replaceState(null,'','#'+cur.id);route();updateDestinationUI();say(`${cur.name} set as your destination.`)}
function updateDestinationUI(){const active=!!(cur&&selected&&cur.id===selected.id),button=$('set-destination');
 button.textContent=active?'Destination set ✓':'Set destination';button.classList.toggle('is-set',active);button.disabled=active;button.setAttribute('aria-pressed',String(active));
 $('clear-destination').style.display=cur?'block':'none';
 document.querySelectorAll('.item').forEach(e=>{const dest=!!(cur&&e.id==='i-'+cur.id),tag=e.querySelector('.dest-tag');e.classList.toggle('destination',dest);if(tag)tag.hidden=!dest})}
function pick(id){const b=C.buildings.find(x=>x.id==id);if(!b)return;if($('image-viewer').open)$('image-viewer').close();
 if(selected&&selected.id!==id){if(selected!==cur)mk[selected.id].setIcon(ic(0)).setZIndexOffset(0);$('info').style.display='none';map.setMaxBounds(L.latLngBounds(C.bounds).pad(.03))}
 selected=b;mk[id].setIcon(ic(1,cur===b)).setZIndexOffset(1000);
 document.querySelectorAll('.item').forEach(e=>e.classList.toggle('on',e.id=='i-'+id));
 const li=$('i-'+id);if(li)li.scrollIntoView({block:'nearest'});
 const mobile=matchMedia('(max-width:760px)').matches,app=document.querySelector('.app');
 const focusLocation=()=>{map.flyTo([b.lat,b.lng],map.getMinZoom()+(mobile ? .65 : 1.5));setTimeout(positionInfo,350)};
 if(mobile){
  app.classList.add('location-selected');
  if(!app.classList.contains('directory-hidden')){
   toggleDirectory(false);
   requestAnimationFrame(()=>{map.invalidateSize({pan:false});focusLocation()});
  }else focusLocation();
 }else focusLocation();
 history.replaceState(null,'','#'+id);$('info').style.display='block';
 const im=$('ph'),empty=document.querySelector('#info .photo-empty');
 im.onerror=()=>{im.style.display='none';empty.style.display='flex';document.querySelector('.gallery-expand').hidden=true};
 im.onload=()=>{im.style.display='block';empty.style.display='none';document.querySelector('.gallery-expand').hidden=false};
 setupMapGallery(b);
 $('nm').textContent=b.name;$('ds').textContent=b.desc;
 updateDestinationUI();
 if(cur===b)route();else $('dist').textContent=cur?`Current destination: ${cur.name}. Set this location to change it.`:'Choose “Set destination” to display a pathway.';
 positionInfo();
 if($('vg').checked&&me&&cur===b)tell()}
function buildPathGraph(){pathGraph={};C.paths.forEach(path=>{for(let i=1;i<path.length;i++){
 const a=path[i-1],b=path[i],ka=a.join(','),kb=b.join(',');
 if(!pathGraph[ka])pathGraph[ka]={xy:px(a[0],a[1]),edges:[]};if(!pathGraph[kb])pathGraph[kb]={xy:px(b[0],b[1]),edges:[]};
 const weight=map.distance(pathGraph[ka].xy,pathGraph[kb].xy);
 pathGraph[ka].edges.push({to:kb,weight});pathGraph[kb].edges.push({to:ka,weight});
 }})}
function snapToPath(graph,point,key){
 const projected=map.latLngToLayerPoint(point);let nearest=null,nearestDistance=Infinity;
 const seen=new Set();
 Object.keys(graph).forEach(fromKey=>graph[fromKey].edges.forEach(edge=>{
  const edgeKey=[fromKey,edge.to].sort().join('|');if(seen.has(edgeKey))return;seen.add(edgeKey);
  const a=map.latLngToLayerPoint(graph[fromKey].xy),b=map.latLngToLayerPoint(graph[edge.to].xy);
  const dx=b.x-a.x,dy=b.y-a.y,lengthSquared=dx*dx+dy*dy;
  const ratio=lengthSquared?Math.max(0,Math.min(1,((projected.x-a.x)*dx+(projected.y-a.y)*dy)/lengthSquared)):0;
  const snapped=map.layerPointToLatLng(L.point(a.x+ratio*dx,a.y+ratio*dy)),xy=[snapped.lat,snapped.lng],distance=map.distance(point,xy);
  if(distance<nearestDistance){nearestDistance=distance;nearest={fromKey,toKey:edge.to,ratio,xy}}
 }));
 if(!nearest)return null;
 if(nearest.ratio<1e-6)return nearest.fromKey;
 if(nearest.ratio>1-1e-6)return nearest.toKey;
 const fromEdges=graph[nearest.fromKey].edges,toEdges=graph[nearest.toKey].edges;
 graph[nearest.fromKey].edges=fromEdges.filter(edge=>edge.to!==nearest.toKey);
 graph[nearest.toKey].edges=toEdges.filter(edge=>edge.to!==nearest.fromKey);
 graph[key]={xy:nearest.xy,edges:[]};
 [nearest.fromKey,nearest.toKey].forEach(endpoint=>{
  const weight=map.distance(nearest.xy,graph[endpoint].xy);
  graph[key].edges.push({to:endpoint,weight});graph[endpoint].edges.push({to:key,weight});
 });
 return key
}
function clonePathGraph(){const graph={};Object.keys(pathGraph).forEach(key=>graph[key]={xy:pathGraph[key].xy,edges:pathGraph[key].edges.map(edge=>({...edge}))});return graph}
function findPath(start,end){
 const graph=clonePathGraph();
 const from=snapToPath(graph,start,'__route-start'),to=snapToPath(graph,end,'__route-end');if(!from||!to)return null;
 const dist={},prev={},unvisited=new Set(Object.keys(graph));unvisited.forEach(k=>dist[k]=Infinity);dist[from]=0;
 while(unvisited.size){let current=null,best=Infinity;unvisited.forEach(k=>{if(dist[k]<best){best=dist[k];current=k}});
  if(current===null||current===to)break;unvisited.delete(current);
  graph[current].edges.forEach(e=>{if(unvisited.has(e.to)&&best+e.weight<dist[e.to]){dist[e.to]=best+e.weight;prev[e.to]=current}})}
 if(!isFinite(dist[to]))return null;const keys=[];for(let k=to;k;k=prev[k]){keys.unshift(k);if(k===from)break}
 if(keys[0]!==from)return null;return{points:keys.map(k=>graph[k].xy),distance:dist[to]}
}
function findDestinationPath(start,destination){
 let best=null;
 routeTargets(destination).forEach(target=>{const candidate=findPath(start,target);if(candidate&&(!best||candidate.distance<best.distance))best=candidate});
 return best
}
function routeMidpoint(points,distance){
 let remaining=distance/2;
 for(let i=1;i<points.length;i++){
  const segment=map.distance(points[i-1],points[i]);
  if(remaining<=segment){
   const ratio=segment?remaining/segment:0;
   return[points[i-1][0]+(points[i][0]-points[i-1][0])*ratio,
    points[i-1][1]+(points[i][1]-points[i-1][1])*ratio]
  }
  remaining-=segment;
 }
 return points[points.length-1]
}
function route(){const fitRoute=!line;clearRoute();if(!me||!cur){if(selected===cur)$('dist').textContent=me?'':'Press “Where am I?” or try the Gate 3 demo to preview a campus pathway.';return}
 if(!L.latLngBounds(C.bounds).contains(me)){if(selected===cur)$('dist').textContent='An on-campus pathway is available after your location is on campus.';return}
 const result=findDestinationPath(me,cur);if(!result){$('dist').textContent='No pathway could be found for this location.';return}
 line=L.featureGroup([
  L.polyline(result.points,{color:'#fff7ed',weight:10,opacity:.95,lineCap:'round',lineJoin:'round',className:'campus-route-casing'}),
  L.polyline(result.points,{color:'#d45b20',weight:5,opacity:1,lineCap:'butt',lineJoin:'round',dashArray:'12 8',className:'campus-route-flow'})
 ]).addTo(map);
 if(fitRoute)map.fitBounds(L.latLngBounds([me,[cur.lat,cur.lng],...result.points]).pad(.2));
 const d=result.distance,minutes=Math.max(1,Math.round(d/70)),distanceLabel=d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m';
 routeBadge=L.marker(routeMidpoint(result.points,d),{interactive:false,keyboard:false,zIndexOffset:1200,
  icon:L.divIcon({className:'',html:`<div class="route-badge" role="img" aria-label="Walking route, ${minutes} minutes, ${distanceLabel}"><strong><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="13" cy="4" r="2"/><path d="m11 7-2 5 4 2 2 5m-6-7-3 4H3m7-2-2 5m3-7 4-4 3 2"/></svg>${minutes} min</strong><span>${distanceLabel}</span></div>`,iconSize:[82,50],iconAnchor:[41,50]})}).addTo(map);
 if(selected===cur)$('dist').textContent=`Approx. campus pathway: ${fm(d)} · ${minutes} min estimated walk.`}
function say(t){$('status').textContent=t}
function toggleDemoLocation(){
 const button=$('demo-location');
 if(demoActive){
  demoActive=false;if(demoMarker){map.removeLayer(demoMarker);demoMarker=null}
  button.textContent='Try sample location · Gate 3';button.setAttribute('aria-pressed','false');button.classList.remove('demo-active');
  if(gpsMe){
   me=gpsMe;if(meM)meM.addTo(map);if(accuracyM)accuracyM.addTo(map);
   clearRoute();route();say('Demo off. Restored your most recent GPS location.');
  }else{
   me=null;clearRoute();route();map.fitBounds(C.bounds);say('Demo off. Press “Where am I?” to use your real location.');
  }
  return
 }
 const gate=C.buildings.find(b=>b.id==='gate-g3');
 if(!gate){say('Gate 3 is unavailable as a demo location.');return}
 demoActive=true;me=[gate.lat,gate.lng];
 if(meM)map.removeLayer(meM);if(accuracyM)map.removeLayer(accuracyM);
 demoMarker=L.marker(me,{icon:L.divIcon({className:'',html:'<div class="demo-marker"></div>',iconSize:[24,24],iconAnchor:[12,12]}),interactive:false,keyboard:false,zIndexOffset:1500}).addTo(map);
 button.textContent='Demo ON · Gate 3 (turn off)';button.setAttribute('aria-pressed','true');button.classList.add('demo-active');
 clearRoute();route();if(!cur)map.setView(me,Math.max(map.getZoom(),map.getMinZoom()+1));
 say('Demo location active at Gate 3. Click the campus map to move the sample position.');
}
function moveDemoLocation(point){
 if(!L.latLngBounds(C.bounds).contains(point)){say('Place the demo location inside the campus map.');return}
 me=point;demoMarker.setLatLng(me);$('demo-location').textContent='Demo ON · custom point (turn off)';
 clearRoute();route();say('Demo location set where you clicked. The route follows the nearest mapped walkway. Click the campus map to move it again.');
}
function locateMe(){if(demoActive)toggleDemoLocation();tell()}
function applyLocation(p,cb){const radius=Math.max(10,Math.round(p.coords.accuracy||0)),first=!gpsMe;
 gpsMe=C.plan.gpsToMap(p.coords.latitude,p.coords.longitude);
 meM?meM.setLatLng(gpsMe):meM=L.marker(gpsMe,{icon:L.divIcon({className:'',html:'<div class="me"></div>',iconSize:[16,16]})}).bindTooltip('You are here');
 if(accuracyM){accuracyM.setLatLng(gpsMe).setRadius(radius)}else accuracyM=L.circle(gpsMe,{radius,weight:1,color:'#2d8cff',fillOpacity:.08});
 if(demoActive){
  if(map.hasLayer(meM))map.removeLayer(meM);if(map.hasLayer(accuracyM))map.removeLayer(accuracyM);
  if(first&&cb)cb();return true
 }
 me=gpsMe;meM.addTo(map);accuracyM.addTo(map);
 say(radius>maxLocationAccuracy?`Approximate location · GPS accuracy about ${radius} m`:`${L.latLngBounds(C.bounds).contains(me)?'Location found':'You appear to be outside the campus'} · accuracy about ${radius} m`);route();if(first&&cb)cb();return true}
function goMe(cb){if(!navigator.geolocation)return say('Geolocation is not supported in this browser');say('Finding your best available location…');
 if(locWatch!==null){navigator.geolocation.clearWatch(locWatch);locWatch=null}
 if(locFixTimer!==null){clearTimeout(locFixTimer);locFixTimer=null}
 let bestFix=null,collectionComplete=false,pendingCallback=cb;
 const applyFix=p=>{if(applyLocation(p,pendingCallback))pendingCallback=null};
 locWatch=navigator.geolocation.watchPosition(p=>{
  if(collectionComplete){applyFix(p);return}
  if(!bestFix||p.coords.accuracy<bestFix.coords.accuracy)bestFix=p;
 },()=>{
  if(locFixTimer!==null){clearTimeout(locFixTimer);locFixTimer=null}
  if(!demoActive)say(gpsMe?'Location updates unavailable; showing your last fix.':'Location unavailable. Allow location access or use the searchable directory.')
 },{enableHighAccuracy:true,timeout:15000,maximumAge:0});
 locFixTimer=setTimeout(()=>{
  locFixTimer=null;collectionComplete=true;
  if(bestFix)applyFix(bestFix);
  else say('Still waiting for your location…')
 },8000)}
// Voice teller: says where you are and how far the destination is
function tell(){if(!me){speak('Finding your location. Please allow location access.');return goMe(tell)}
 let best=null,bd=1e12;C.buildings.forEach(b=>{const d=map.distance(me,[b.lat,b.lng]);if(d<bd){bd=d;best=b}});
 let t=L.latLngBounds(C.bounds).contains(me)?`You are near ${best.name}, about ${fm(bd)} away.`:`You appear to be outside the campus. The nearest campus location is ${best.name}, ${fm(bd)} away.`;
 if(cur){const routeResult=findDestinationPath(me,cur);t+=routeResult?` The approximate campus pathway to ${cur.name} is ${fm(routeResult.distance)}.`:` Select a destination on campus for an approximate pathway.`}
 else t+=' Choose a destination to hear how far it is.';
 if(demoActive)t=`Demo mode. ${t}`;
 say(t);speak(t)}
