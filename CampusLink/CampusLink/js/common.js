const gallerySwipeHandlers=new WeakMap();
window.CampusGallery={
 enableSwipe(gallery,previous,next){
  let handlers=gallerySwipeHandlers.get(gallery);
  if(!handlers){
   handlers={previous,next,start:null};gallerySwipeHandlers.set(gallery,handlers);
   gallery.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch'||!event.isPrimary||(event.target instanceof Element&&event.target.closest('button')))return;
    handlers.start={x:event.clientX,y:event.clientY};
   },{passive:true});
   gallery.addEventListener('pointerup',event=>{
    const start=handlers.start;handlers.start=null;if(!start)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;
    if(Math.abs(dx)<45||Math.abs(dx)<=Math.abs(dy)*1.2)return;
    if(dx<0)handlers.next();else handlers.previous();
   },{passive:true});
   gallery.addEventListener('pointercancel',()=>{handlers.start=null},{passive:true});
  }
  handlers.previous=previous;handlers.next=next;
 }
};
(async()=>{
 const P=document.body.dataset.page,L=[['index','Home'],['map','Campus Map'],['buildings','Buildings & Places'],['about','About Us']];
 if(['index','about','buildings'].includes(P)&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  const background=document.createElement('video');
  background.className='site-background';background.autoplay=true;background.muted=true;background.loop=true;background.playsInline=true;background.preload='metadata';background.tabIndex=-1;
  background.setAttribute('aria-hidden','true');background.src='img/network-background.mp4';
  const surface=document.querySelector('main');
  if(surface){surface.classList.add('animated-background-surface');surface.insertBefore(background,surface.firstChild)}
 }
 document.body.insertAdjacentHTML('afterbegin',`<div class="top"><span>Davao Oriental State University · Mati City</span><span class="account"><span class="account-name">Campus visitor</span></span></div><header class="hd"><div class="brand"><img src="img/dorsu-logo.png" alt="Davao Oriental State University seal"><div><b>CampusLink</b><small>An Interactive Digital Wayfinding and Connectivity System</small></div></div><nav>${L.map(([k,t])=>`<a href="${k}.html" class="${k==P?'on':''}">${t}</a>`).join('')}</nav></header>`);
 document.body.insertAdjacentHTML('beforeend','<footer class="ft">© Davao Oriental State University · CampusLink</footer>');
 document.body.classList.add('ready');dispatchEvent(new Event('campus-ready'));
})();
