const CampusQR={
 open(placeName,placeId){
  let modal=document.getElementById('qr-modal');
  if(!modal){
   document.body.insertAdjacentHTML('beforeend',`<div class="qr-modal" id="qr-modal" role="dialog" aria-modal="true" aria-labelledby="qr-title" hidden>
    <button type="button" class="qr-backdrop" aria-label="Close QR code"></button>
    <div class="qr-dialog">
     <button type="button" class="qr-close" aria-label="Close QR code">×</button>
     <span class="eyebrow">Location QR code</span>
     <h2 id="qr-title"></h2>
     <p class="qr-help">Scan to open this location and set it as your destination.</p>
     <div class="qr-code" id="qr-code"></div>
     <div class="qr-url" id="qr-url"></div>
     <div class="qr-actions">
      <button type="button" class="btn" id="qr-download">Download</button>
      <button type="button" class="btn alt" id="qr-share">Share</button>
     </div>
     <span class="qr-status" id="qr-status" role="status" aria-live="polite"></span>
    </div>
   </div>`);
   modal=document.getElementById('qr-modal');
   modal.querySelector('.qr-backdrop').onclick=()=>CampusQR.close();
   modal.querySelector('.qr-close').onclick=()=>CampusQR.close();
   modal.onkeydown=e=>{if(e.key==='Escape')CampusQR.close()};
  }
  const url=new URL('map.html',CampusQR.baseUrl());
  url.hash=placeId;
  document.getElementById('qr-title').textContent=placeName;
  document.getElementById('qr-url').textContent=url.href;
  const code=document.getElementById('qr-code');
  code.replaceChildren();
  new QRCode(code,{text:url.href,width:220,height:220,colorDark:'#0a2a5e',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.H});
  modal.hidden=false;
  modal.dataset.url=url.href;
  document.body.classList.add('qr-open');
  const background=document.querySelector('.site-background');
  if(background)background.style.visibility='hidden';
  modal.querySelector('.qr-close').focus();
  document.getElementById('qr-download').onclick=()=>CampusQR.download(placeName);
  document.getElementById('qr-share').onclick=()=>CampusQR.share(placeName);
 },
 close(){
  const modal=document.getElementById('qr-modal');
  if(modal)modal.hidden=true;
  document.body.classList.remove('qr-open');
  const background=document.querySelector('.site-background');
  if(background)background.style.visibility='';
 },
 canvas(){
  const code=document.getElementById('qr-code');
  return code.querySelector('canvas')||code.querySelector('img');
 },
 baseUrl(){
  if(location.protocol==='http:'||location.protocol==='https:')return location.href;
  const pageUrl=location.href.replace(/[#?].*$/,'');
  return pageUrl.substring(0,pageUrl.lastIndexOf('/')+1);
 },
 download(placeName){
  const canvas=this.canvas();
  if(!(canvas instanceof HTMLCanvasElement)){
   const link=document.createElement('a');link.href=canvas.src;link.download=CampusQR.filename(placeName);link.click();return;
  }
  const link=document.createElement('a');
  link.href=canvas.toDataURL('image/png');
  link.download=CampusQR.filename(placeName);
  link.click();
  this.status('QR code downloaded.');
 },
 async share(placeName){
  const modal=document.getElementById('qr-modal'),url=modal.dataset.url;
  const source=this.canvas();
  try{
   let file=null;
   if(source instanceof HTMLCanvasElement){
    const blob=await new Promise(resolve=>source.toBlob(resolve,'image/png'));
    file=new File([blob],CampusQR.filename(placeName),{type:'image/png'});
   }
   if(file&&navigator.canShare&&navigator.canShare({files:[file]})){
    await navigator.share({title:placeName+' · CampusLink',text:'Open '+placeName+' in CampusLink',url,files:[file]});
    this.status('Shared successfully.');
   }else if(navigator.share){
    await navigator.share({title:placeName+' · CampusLink',text:'Open '+placeName+' in CampusLink',url});
    this.status('Shared successfully.');
   }else{
    await navigator.clipboard.writeText(url);this.status('Share link copied.');
   }
  }catch(error){if(error.name!=='AbortError')this.status('Unable to share. You can copy or download the QR code.')}
 },
 filename(name){return 'CampusLink-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'.png'},
 status(message){document.getElementById('qr-status').textContent=message}
};
