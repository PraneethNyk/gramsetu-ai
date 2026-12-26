'use strict';
const $=id=>document.getElementById(id);
const panel=$('panel');
const locales=['en-IN','te-IN','hi-IN'];
let lang=localStorage.getItem('gram-lang') || 'en-IN';
if(!locales.includes(lang)) lang='en-IN';
const t=k=>(copy[k]||copy.unavailable)[locales.indexOf(lang)];
const paths={
 home:'M3 11L12 3l9 8v10h-6v-7H9v7H3z',
 tractor:'M3 13V5h9l2 8h6v4M2 5h11M16 13V9M10 18h5 M10 17a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M21 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 workers:'M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M2 21v-2q0-5 8-5t8 5v2 M17 4q6 4 0 7M19 14q4 1 3 7',
 harvester:'M4 21Q11 14 19 6M6 18Q0 15 3 9Q9 10 6 18M11 13Q5 10 8 4Q14 5 11 13M11 15Q18 13 20 18Q16 22 11 15M15 10Q14 3 22 2Q22 10 15 10',
 tailor:'M4 15a3 3 0 1 0 4 5 3 3 0 1 0-4-5M4 4a3 3 0 1 0 4 5 3 3 0 1 0-4-5 M8 9l13 11M8 16L21 4',
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6',
 listen:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 history:'M3 12a9 9 0 1 0 2-6L3 9M3 3v6h6M12 7v5l4 2'
};
const icon=k=>'<svg aria-hidden="true" class="icon" viewBox="0 0 24 24"><path d="'+paths[k]+'"/></svg>';
const money=n=>'₹'+(n/100).toLocaleString('en-IN');
const unit=s=>({workers:'people',tailor:'items'}[s]||'acre');
const dateLabel=d=>new Date(d+'T12:00:00+05:30').toLocaleDateString(lang,{day:'numeric',month:'short',timeZone:'Asia/Kolkata'});
const clock=start=>{
 const d=new Date((start+19800)*1000);
 return d.getUTCHours()+':'+String(d.getUTCMinutes()).padStart(2,'0')+' '+t('am');
};
let data,mode='form',current=null,form={service:'tractor',qty:3,hour:7,day:''}, notice=false;
let timer,player,rec,recordTimer,audioURL,revision=0,locked=false;
function error(key){
 $('flash').textContent=t(key); $('flash').hidden=false;
 clearTimeout(timer);timer=setTimeout(()=>$('flash').hidden=true,5400);
}
async function api(path,body,raw=false){
 const opts=body?{method:'POST',headers:{'X-GramSetu':'1','Content-Type':raw?body.type:'application/json'},
                 body:raw?body:JSON.stringify(body)}:{};
 const r=await fetch('/api/'+path,opts);
 if(!r.ok){const d=await r.json();throw Error(typeof d.detail==='string'?d.detail:'invalid')}
 return r.headers.get('Content-Type').startsWith('audio/')?r.blob():r.json();
}
function audioStop(){
 if(player)player.pause();player=null;
 if(audioURL)URL.revokeObjectURL(audioURL);audioURL=null;
}
function paint(){
 revision++;audioStop();
 if(rec && rec.state==='recording')rec.stop();
 $('flash').hidden=true;
 document.documentElement.lang=lang;
 document.querySelectorAll('[data-lang]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.lang===lang));
 $('location').textContent=t('location');$('demo').textContent=t('demo');
 $('history').innerHTML=icon('history')+t('history');
 $('startTab').innerHTML=icon('home')+t('home');
 $('startTab').setAttribute('aria-current',mode==='form');
 $('history').setAttribute('aria-current',mode!=='form');
 $('demoFlag').textContent=t('sampleFlag');
 let isOffer=mode==='booking'&&current.state==='offered';
 $('hero').textContent=t(mode==='form'?'hero':isOffer?'heroOffer':'track');
 $('intro').textContent=t(mode==='form'?'intro':isOffer?'offerIntro':'trackInfo');
 panel.innerHTML=mode==='form'?entry():mode==='booking'?details(current):historyPage();
}
function entry(){
 return `<h2>${t('title')}</h2>
 ${data.configured?`<details id="speech"><summary>${icon('mic')}${t('speak')} · Sarvam AI</summary>
 <p class="muted">${t('privacy')}</p>
 <button class="listen" id="mic">${icon('mic')}${t('mic')}</button>
 <textarea maxlength="500" rows="2" id="ask" aria-label="${t('speak')}" placeholder="${t('example')}"></textarea>
 <button id="fill">${t('fill')}</button></details>`:`<p class="muted">${t('offline')}</p>`}
 ${notice?'<div class="note">'+t('reviewDraft')+'</div>':''}
 <div class="grid">${Object.keys(data.limits).map(k=>`<button class="tile" data-service="${k}" aria-pressed="${form.service===k}">${icon(k)}${t(k)}</button>`).join('')}</div>
 <div class="fields">
 <div><label for="qty">${t(unit(form.service))} (1–${data.limits[form.service]})</label>
 <div class="step"><button id="minus" aria-label="${t('less')}">−</button>
 <input type="number" min="1" id="qty" max="${data.limits[form.service]}" value="${form.qty}">
 <button id="plus" aria-label="${t('more')}">+</button></div></div>
 <label>${t('day')}<select id="day"><option value="">${t('choose')}</option>${data.days.map(d=>`<option value="${d}" ${d===form.day?'selected':''}>${dateLabel(d)}</option>`).join('')}</select></label>
 </div>
 <label>${t('time')}<select id="hour"><option value="">${t('choose')}</option>${[7,9,11].map(h=>`<option value="${h}" ${h===form.hour?'selected':''}>${h}:00 ${t('am')}</option>`).join('')}</select></label>
 <button id="find" class="primary">${t('check')} &nbsp; →</button>`;
}
function details(b){
 const q=b.quotes.at(-1),old=b.quotes.at(-2),offer=b.state==='offered',changed=offer&&old;
 const terms='terms'+b.service[0].toUpperCase()+b.service.slice(1);
 const action=(id,cls='')=>`<button class="full ${cls}" data-action="${id}">${t(id)}</button>`;
 const buttons={
 confirmed:action('withdraw')+action('start','primary'),
 started:action('finish','primary')+action('dispute'),
 review:action('verify','primary')+action('dispute'),
 disputed:'<p class="note">'+t('queue')+'</p>',escalated:'<p class="note">'+t('queue')+'</p>'
 };
 return `<div class="row"><h2>${t(changed?'replacement':b.state)}</h2><span class="tag">#${b.id.slice(0,6).toUpperCase()}</span></div>
 ${changed?`<div class="note">${t('changed')} · ${clock(old.start)} · ${money(old.total)}</div>`:''}
 ${q&&b.state!=='escalated'?`
 <div class="provider"><div class="badge">${icon(b.service)}</div><div><b>${t(q.resource)}</b>
 <div class="muted">${t('sample')} · ${q.jobs} ${t('jobs')}</div></div></div>
 <div class="summary">
 <div class="row"><b>${dateLabel(b.day)} · ${clock(q.start)}</b><b>${b.qty} ${t(unit(b.service))}</b></div>
 <div class="row muted"><span>${t(terms)}</span><span>${money(q.rate)} × ${b.qty}</span></div>
 <div class="row"><b>${t('amount')}</b><span class="total">${money(q.total)}</span></div>
 </div>`:''}
 ${offer?`<button id="listen" class="listen">${icon('listen')}<span id="listenLabel">${t('listen')}</span>
 <span id="wave" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><progress id="progress" value="0" max="1" hidden></progress></button>
 <div id="voiceStatus">${data.configured?'Sarvam AI · Bulbul v4 Flash':t('no_key')}</div>
 <button data-action="confirm" class="primary">${t('approve')} · ${money(q.total)}</button>
 <div class="muted">${t('valid')}</div>`:buttons[b.state]||''}
 <details class="details"><summary>${t('timeline')}</summary><ol class="log">
 ${b.events.map(e=>`<li>${t(({request:'request',withdraw:'withdrew',offer:'offer',confirm:'confirm'})[e.action]||e.state)} <small>${new Date(e.at*1000).toLocaleTimeString(lang,{timeZone:'Asia/Kolkata',hour:'numeric',minute:'2-digit'})}</small></li>`).join('')}
 </ol></details>
 <div class="row"><button id="again" class="bare">＋ ${t('another')}</button>
 ${['offered','confirmed','escalated'].includes(b.state)?action('cancel','bare danger').replace('full ',''):''}</div>`;
}
function historyPage(){
 return `<h2>${t('history')}</h2>${data.history.map((b,i)=>`<button class="full row" data-index="${i}">${icon(b.service)} ${t(b.service)} · ${dateLabel(b.day)} <small>${t(b.state)}</small></button>`).join('')||'<p>'+t('empty')+'</p>'}
 <button id="again" class="primary">${t('another')}</button>`;
}
async function showHistory(){
 data=await api('home');mode='history';paint();
}
async function send(action){
 const q=current?.quotes.at(-1);
 const cmd=action==='find'?{...form}:{id:current.id,version:current.version};
 if(action==='confirm')Object.assign(cmd,{quote:q.id,total:q.total});
 if(action==='cancel'&&!window.confirm(t('cancelAsk')))return;
 const token=crypto.randomUUID();
 current=await api('bookings',{...cmd,action,token});mode='booking';paint();
 window.scrollTo(0,0);
}
async function play(){
 const version=revision;
 if(player&&!player.paused){player.pause();$('listen').classList.remove('playing');$('listenLabel').textContent=t('spoken');return}
 audioStop();
 $('listenLabel').textContent=t('waiting');
 try{
  const audio=await api('speak',{id:current.id,quote:current.quotes.at(-1).id,lang});
  if(revision!==version)return;
  audioURL=URL.createObjectURL(audio);player=new Audio(audioURL);
  player.ontimeupdate=()=>{
   if(revision===version&&player&&player.duration)$('progress').value=player.currentTime/player.duration;
  };
  player.onplaying=()=>{
   if(revision!==version)return;
   $('progress').hidden=false;
   $('listenLabel').textContent=t('playing');$('listen').classList.add('playing');
   $('voiceStatus').textContent='Sarvam AI · Bulbul v4 Flash · '+lang;
  };
  player.onended=()=>{if(revision===version){$('progress').hidden=true;$('listenLabel').textContent=t('spoken');$('listen').classList.remove('playing')}};
  await player.play();
 }catch(e){if(version===revision)$('listenLabel').textContent=t('listen');throw e}
}
async function record(){
 if(rec?.state==='recording'){rec.stop();return}
 let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const chunks=[],rev=revision;
  rec=new MediaRecorder(stream);
  rec.ondataavailable=e=>chunks.push(e.data);
  rec.onstop=async()=>{
   clearTimeout(recordTimer);stream.getTracks().forEach(t=>t.stop());
   if(revision!==rev)return;
   const el=$('mic');el.textContent=t('waiting');el.disabled=true;
   try{const r=await api('transcribe?lang='+lang,new Blob(chunks,{type:rec.mimeType.split(';')[0]}),true);
    if(revision===rev)$('ask').value=r.text;
   }catch(e){if(revision===rev)error(e.message)}
   finally{el.disabled=false;el.textContent=t('mic')}
  };
  rec.start();$('mic').textContent=t('stop');
  recordTimer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},20000);
 }catch{stream?.getTracks().forEach(t=>t.stop());error('micError')}
}
document.addEventListener('pointerdown',e=>{
 if(e.pointerType!=='touch'||!e.target.closest('button,summary'))return;
 const mark=document.createElement('span');mark.className='pressMark';
 document.body.appendChild(mark);
 const zoom=document.documentElement.currentCSSZoom||1;
 mark.style.left=(e.clientX/zoom)+'px';mark.style.top=(e.clientY/zoom)+'px';
 setTimeout(()=>mark.remove(),540);
});
document.addEventListener('input',e=>{
 if(e.target.id==='qty')form.qty=Number(e.target.value);
 if(e.target.id==='day')form.day=e.target.value;
 if(e.target.id==='hour')form.hour=Number(e.target.value);
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||locked||!data)return;
 const {id,dataset:d}=b;
 locked=true;b.disabled=true;
 try{
  if(d.lang){lang=d.lang;localStorage.setItem('gram-lang',lang);paint()}
  if(d.service){form.service=d.service;form.qty={tractor:3,harvester:3,workers:5,tailor:10}[d.service];paint()}
  if(d.index!==undefined){current=data.history[Number(d.index)];mode='booking';paint();window.scrollTo(0,0)}
  if(id==='history')await showHistory();
  if(id==='home'||id==='startTab'||id==='again'){mode='form';notice=false;paint();window.scrollTo(0,0)}
  if(id==='minus'||id==='plus')$('qty').value=form.qty=Math.min(data.limits[form.service],Math.max(1,form.qty+(id==='plus'?1:-1)));
  if(id==='find')await send('find');
  if(d.action)await send(d.action);
  if(id==='listen')await play();
  if(id==='mic')await record();
  if(id==='fill'){
   const r=await api('draft',{text:$('ask').value.trim()});
   form={service:r.service,qty:r.qty,day:data.days.includes(r.day)?r.day:'',hour:r.hour||0};
   notice=true;paint();
  }
 }catch(e){error(e.message)}
 finally{locked=false;b.disabled=false}
});
api('home').then(r=>{data=r;form.day=r.days[0];paint()}).catch(()=>error('unavailable'));
