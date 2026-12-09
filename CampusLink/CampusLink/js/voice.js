let selectedVoice=null;
function populateVoices(){
 if(!('speechSynthesis' in window))return;
 const select=document.getElementById('voice-select');
 if(!select)return;
 const voices=speechSynthesis.getVoices();
 if(!voices.length)return;
 const preferred=voices.filter(v=>/^en-(PH|US|GB)/i.test(v.lang));
 const choices=preferred.length?preferred:voices;
 const saved=localStorage.getItem('campuslink-voice');
 select.innerHTML='<option value="">Browser default</option>'+choices.map((v,i)=>{
  const label=v.name.replace(/ - English.*$/i,'').replace(/ - Microsoft/i,'');
  return `<option value="${choices.indexOf(v)}">${label} (${v.lang})</option>`;
 }).join('');
 if(saved!==null&&choices[Number(saved)])select.value=saved;
 selectedVoice=select.value!==''?choices[Number(select.value)]:null;
}
function speak(t){if('speechSynthesis' in window){
 speechSynthesis.cancel();
 const utterance=new SpeechSynthesisUtterance(t);
 utterance.lang='en-PH';
 utterance.rate=.88;
 utterance.pitch=1;
 utterance.volume=1;
 if(selectedVoice)utterance.voice=selectedVoice;
 speechSynthesis.speak(utterance);
}}
addEventListener('DOMContentLoaded',()=>{
 populateVoices();
 if('speechSynthesis' in window)speechSynthesis.addEventListener('voiceschanged',populateVoices);
 const select=document.getElementById('voice-select');
 if(select)select.onchange=()=>{
  localStorage.setItem('campuslink-voice',select.value);
  const voices=speechSynthesis.getVoices();
  const choices=voices.filter(v=>/^en-(PH|US|GB)/i.test(v.lang));
  const available=choices.length?choices:voices;
  selectedVoice=select.value!==''?available[Number(select.value)]:null;
  speak('CampusLink voice changed successfully.');
 };
});
function voiceFind(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(!SR)return say('Voice not supported. Use Chrome or Edge.');
 const r=new SR();r.lang='en-PH';r.continuous=false;r.interimResults=false;r.maxAlternatives=3;r.onstart=()=>say('Listening…');r.onerror=e=>say(e.error==='not-allowed'?'Microphone permission is blocked. Enable it or use typed search.':'Could not hear you. Try again or use typed search.');
 r.onresult=e=>{const alternatives=[...e.results[0]].map(x=>x.transcript);const t=alternatives.join(' ').toLowerCase();say('Heard: "'+alternatives[0]+'"');
  const b=[...CAMPUS.buildings].sort((a,b)=>b.name.length-a.name.length).find(b=>[b.name,...b.aliases].some(n=>t.includes(n.toLowerCase())));
  if(b){pick(b.id);speak('Showing '+b.name)}else speak('Sorry, I could not find that place on campus.')};r.start()}
