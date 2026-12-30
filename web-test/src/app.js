'use strict'
const $=id=>document.getElementById(id),server=true,customer=ROLE==='customer',provider=ROLE==='provider',admin=ROLE==='admin',landing=customer?'home':provider?'work':'admin'

const langCodes=['en','te','hi'],locale=()=>langCodes[lang]+'-IN'
let timer,pendingMove
function toast(msg){$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',5100)}
function get(k,fallback){try{return JSON.parse(localStorage.getItem('gs4.'+k))??fallback}catch{return fallback}}
function save(k,v){try{localStorage.setItem('gs4.'+k,JSON.stringify(v))}catch{toast(t('Storage unavailable. Keep this page open.|నిల్వ అందుబాటులో లేదు.|स्टोरेज उपलब्ध नहीं।'))}}
let lang=get('lang',0),me=null,d,active,screen=landing,aId='',folder='',service,qty=1,hour=7,date=GS.day(1),pid='',current='',cart=[],replacing='',book={},editor={filter:''},placeDraft={},saved=[],speech='',message='',netBusy=false,callReady=false,placing=false
const t=s=>String(s??'').split('|')[lang]||String(s??'').split('|')[0], e=s=>String(s??'').replace(/[&<>"']/g,r=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[r]))
const btn=(action,label,cls='',arg='')=>'<button type="button" data-act="'+action+'" data-arg="'+e(arg)+'" class="'+cls+'">'+label+'</button>'
const go=(page,label,cls='')=>btn('go',label,cls,page)
const input=(id,label,value='',opts='')=>'<label>'+label+'<input id="'+id+'" name="'+id+'" value="'+e(value)+'" '+opts+'></label>'
const check=(id,label,v=false,extra='')=>'<label class="check"><input type="checkbox" id="'+id+'" name="'+id+'" '+(v?'checked ':'')+extra+'>'+label+'</label>'
const select=(id,label,options,v)=>'<label>'+label+'<select id="'+id+'" name="'+id+'">'+options.map(([k,n])=>'<option value="'+e(k)+'" '+(String(k)===String(v)?'selected':'')+'>'+e(n)+'</option>').join('')+'</select></label>'
const form=(act,body,submit,cls='box',arg='')=>'<form class="'+cls+'" data-submit="'+act+'" data-arg="'+e(arg)+'">'+body+'<button class="primary">'+submit+'</button></form>'
const box=(s,c='box')=>'<section class="'+c+'">'+s+'</section>',line=(a,b,c='line')=>box(a+b,c)
const tag=s=>'<span class="pill">'+s+'</span>',hint=s=>'<small>'+s+'</small>',title=s=>'<h1>'+s+'</h1>',h=s=>'<h2>'+s+'</h2>'
const anchor=(url,label,cls='')=>'<a href="'+e(url)+'" rel="noopener" target="_blank" class="'+cls+'">'+label+'</a>'
const area=id=>GS.by(d.places,id), listing=id=>GS.by(d.listings,id), job=id=>GS.by(d.jobs,id),chosen=()=>area(active?.area)
const label=id=>e(t(area(id)?.name||'')), sname=id=>t(GS.item(id)?.title),unit=id=>t(GS.units[GS.item(id).unit]),money=GS.money
const fmt=dt=>new Date(dt+'T12:00:00+05:30').toLocaleDateString(locale(),{day:'numeric',month:'short',weekday:'short',timeZone:'Asia/Kolkata'}),time=n=>String(n).padStart(2,'0')+':00'
const tr={home:'Home|హోమ్|होम',jobs:'Bookings|బుకింగ్‌లు|बुकिंग',work:'Earn|పని|कमाएँ',more:'Account|ఖాతా|खाता',health:'Health|ఆరోగ్యం|स्वास्थ्य',cart:'Cart|కార్ట్|कार्ट',admin:'Admin|నిర్వాహకులు|प्रशासन',location:'Location|ప్రాంతం|स्थान',next:'Continue|కొనసాగండి|आगे बढ़ें',save:'Save|సేవ్|सहेजें',back:'Back|వెనక్కి|पीछे',name:'Full name|పూర్తి పేరు|पूरा नाम',phone:'Mobile number|మొబైల్ నంబర్|मोबाइल नंबर',land:'House / plot and landmark|ఇల్లు / పొలం, దగ్గరి గుర్తు|घर / खेत और पहचान',area:'Village or locality|గ్రామం లేదా ప్రాంతం|गाँव या मोहल्ला',mandal:'Mandal / block / district|మండలం / జిల్లా|मंडल / ब्लॉक / ज़िला',pin:'Postal PIN|పిన్ కోడ్|पिन कोड',all:'All services|అన్ని సేవలు|सभी सेवाएँ',cash:'Cash to provider|సేవాదారునికి నగదు|सेवा देने वाले को नकद',platform:'Through GramSetu · manual verification|గ్రామసేతు ద్వారా · ధృవీకరణ|ग्रामसेतु से · मैनुअल जाँच',apply:'Become a provider|సేవాదారుగా చేరండి|सेवा देने के लिए जुड़ें',submit:'Send request|అభ్యర్థన పంపండి|अनुरोध भेजें',adminName:'GramSetu Admin|గ్రామసేతు నిర్వహణ|ग्रामसेतु प्रशासन',hold:'Report a problem|సమస్య చెప్పండి|समस्या बताएँ',refresh:'Refresh|తాజా సమాచారం|रीफ़्रेश',empty:'Nothing here yet|ఇంకా ఏమీ లేదు|अभी कुछ नहीं है',service:'Service|సేవ|सेवा',payment:'Pay after completion|పని పూర్తయ్యాక చెల్లించండి|काम पूरा होने पर भुगतान',consent:'I have their permission to share these details|వారి అనుమతి ఉంది|जानकारी साझा करने की अनुमति है',call:'Open dialler|డయలర్ తెరవండి|डायलर खोलें',remove:'Remove|తీసివేయి|हटाएँ',review:'Review|సమీక్ష|समीक्षा',live:'Open|తెరిచి ఉంది|चालू',closed:'Paused|విరామం|बंद',price:'Price|ధర|कीमत',address:'Service address|సేవ చిరునామా|सेवा का पता'}
const T=k=>t(tr[k]||k)
Object.assign(images,{home:'<path d="M3 10 12 3l9 7v11h-6v-7H9v7H3z"/>',jobs:'<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 3h6v3H9zM8 11h8m-8 5h6"/>',work:'<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V3h8v4M2 12h20m-10-1v3"/>',health:'<path d="M12 21 4 13C-3 5 7 0 12 6c5-6 15-1 8 7Z"/><path d="M9 12h6m-3-3v6"/>',more:'<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2"/>',mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10a7 7 0 1 0 14 0m-7 8v4m-4 0h8"/>',find:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>',target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4m0 14v4M1 12h4m14 0h4"/>',call:'<path d="M3 3h5l2 5-3 2a16 16 0 0 0 7 7l2-3 5 2v5C11 23 1 13 3 3Z"/>'})
const logo='<span class="logo"><svg viewBox="0 0 40 40"><rect x="1" y="1" width="38" height="38" rx="13" fill="#075643"/><circle cx="20" cy="12" r="5" fill="#ffc454"/><path d="M5 25q15-18 30 0M7 29q13-16 26 0" fill="none" stroke="white" stroke-width="3"/><path d="M10 33q10-5 20 0" fill="none" stroke="#8ece83" stroke-width="2"/></svg>GramSetu <i>AI</i></span>'
const key=()=>ROLE+'.'+(me?.id||'guest')+'.places'
function readAddresses(){saved=get(key(),[]);active=saved[0]||null;if(active&&d.rev>=0)active.area=align(active)?.id||''}
function resetBasket(){cart=[];book={};date=GS.day(1);replacing='';speech=''}
function useAddress(o){if(d.rev>=0)o.area=align(o)?.id||'';if(cart.length&&active?.area!==o.area&&!confirm(t('Clear your cart to change the service area?|ప్రాంతం మారితే కార్ట్ ఖాళీ అవుతుంది. సరేనా?|इलाका बदलने पर कार्ट खाली होगी। ठीक है?')))return
 if(active?.area!==o.area){resetBasket();if(scopeLoaded&&scopeLoaded!==o.area){d.listings=[];d.blocks=[];delete d.catalog}}
 saved=[o,...saved.filter(x=>x.key!==o.key)].slice(0,15);active=o;save(key(),saved);placeDraft={};navigate(placing&&cart.length?'checkout':'home');placing=false}

const errors={price:'Price changed. Remove the item and choose it again.|ధర మారింది. సేవను మళ్లీ ఎంచుకోండి.|दाम बदला। सेवा फिर चुनें।',unconfirmed:'Call status unknown. Ask the operator before retrying.|కాల్ స్థితి తెలియదు. నిర్వాహకులను అడగండి.|कॉल की स्थिति अज्ञात। संचालक से पूछें।',early:'Start within 30 minutes of the agreed time.|పని సమయానికి 30 నిమిషాల ముందు ప్రారంభించవచ్చు.|तय समय से 30 मिनट पहले शुरू कर सकते हैं।',limit:'Please wait and try again.|వేచి మళ్లీ ప్రయత్నించండి.|कुछ देर बाद कोशिश करें।',stale:'This booking changed. Refresh and try again.|బుకింగ్ మారింది. మళ్లీ చూడండి.|बुकिंग बदली है। रीफ़्रेश करें।',busy:'This slot or route is unavailable. Choose another.|సమయం లేదా దారి అందుబాటులో లేదు.|यह समय या रास्ता उपलब्ध नहीं।',phone:'Enter a valid 10-digit mobile number.|సరైన ఫోన్ నంబర్ ఇవ్వండి.|सही मोबाइल नंबर भरें।',consent:tr.consent,duplicate:'Already on file. Check the existing record.|ఇప్పటికే ఉంది.|पहले से दर्ज है।',range:'Choose an allowed service area and hours.|సరైన ప్రాంతం, సమయం ఎంచుకోండి.|सही इलाका और समय चुनें।',forbidden:'You do not have access to this action.|అనుమతి లేదు.|अनुमति नहीं है।',auth:'Sign in again or check your credentials.|మళ్లీ లాగిన్ చేయండి.|फिर लॉग इन करें।',offline:'Cannot reach the server. Refresh before retrying.|సర్వర్ అందుబాటులో లేదు.|सर्वर से संपर्क नहीं हुआ।',disabled:'Assisted calls are not enabled for this number.|ఈ నంబర్‌కు ఏఐ కాల్ లేదు.|इस नंबर के लिए एआई कॉल बंद है।',invalid:'Check the required fields and try again.|వివరాలు చూసి మళ్లీ ప్రయత్నించండి.|जानकारी जाँचकर फिर प्रयास करें।'}

let postIndex,results=[],mapPoint=null,zoom=15,nearby=[]
function indexPost(){if(!postIndex){const raw=fflate.gunzipSync(Uint8Array.from(atob(postalData),c=>c.charCodeAt(0)));postIndex=fflate.strFromU8(raw).split('\n')}}
function align(x){return GS.resolve(d,x)}
const tIndex=s=>String(s).split('|')[0]
function resultRow(x,i){
 const p=area(x.area)
 const ready=p?.open&&d.listings.some(l=>l.areas.includes(p.id)&&GS.enabled(d,p.id,l.service)&&GS.allowed(d,l).includes(p.id))
 const state=p?tag(p.open?ready?t('Providers|సేవాదారులు|प्रदाता'):T('live'):T('closed')):''
 return btn('pick',icon('pin',20)+'<span class="wide">'+e(t(x.name))+' '+hint(e([x.mandal,x.state,x.pin].filter(Boolean).join(' · ')))+'</span>'+state+' ›','left full',i)
}
function searchPlaces(v){
 const q=GS.digits(v).toLowerCase().trim()
 if(q.length<2){$('results').innerHTML=hint(t('Enter at least two letters or digits.|రెండు అక్షరాలు లేదా అంకెలు ఇవ్వండి.|दो अक्षर या अंक डालें।'));return}
 indexPost();let a=d.places.filter(p=>[p.name,p.mandal,p.pin].some(s=>s.toLowerCase().includes(q))||GS.norm(q)&&GS.names(p).some(s=>s.includes(GS.norm(q)))||q.split(/[,\s]+/).every(x=>[...GS.names(p),p.pin,GS.norm(p.mandal)].some(k=>k===GS.norm(x)))).map(p=>({...p,area:p.id})).slice(0,7)
 const num=/^\d+$/.test(q),top=[],rest=[],terms=q.replace(/,/g,' ').split(/\s+/).filter(Boolean)
 for(let row of postIndex){
  let end=row.indexOf('|'),key=num?row.slice(end+1,end+7):row.slice(0,end).toLowerCase()
  if(!key.includes(q)&&!(terms.length>1&&terms.every(z=>row.toLowerCase().includes(z))))continue
  let pack=key.startsWith(terms[0])?top:rest
  if(pack.length>=16)continue
  let [name,pin,mandal,state,lat,lon]=row.split('|'),x={name,pin,mandal,state,approx:[+lat,+lon]}
  if(!align(x))pack.push(x)
  if(top.length>=16)break
 }
 results=a.concat(top,rest).slice(0,16)
 $('results').innerHTML=results.length?results.map(resultRow).join(''):hint(t('No match. Enter your address below.|చిరునామా కింద నమోదు చేయండి.|नीचे पता लिखें।'))
}
function locationUI(){
 return (!active?box(village(),'hero'):'')+title(t('Where do you need help?|మీకు సేవ ఎక్కడ కావాలి?|सेवा कहाँ चाहिए?'))+hint(t('Pick your own address or book for someone anywhere in India.|మీకు లేదా మరొకరికి భారతదేశంలో చిరునామా ఎంచుకోండి.|भारत में अपने या किसी और के लिए पता चुनें।'))+
 box('<input id="lookup" type="search" autocomplete="off" aria-label="Search location" placeholder="'+t('Search village, locality or PIN|గ్రామం, ప్రాంతం లేదా పిన్ కోడ్|गाँव, इलाका या पिन कोड खोजें')+'"><div id="results" class="list"></div>'+
 btn('gps',icon('target')+t('Use current location|ప్రస్తుత స్థానం వాడండి|मौजूदा स्थान इस्तेमाल करें'),'primary')+
 btn('manual','＋ '+t('Enter address or set a pin|చిరునామా లేదా పిన్ ఇవ్వండి|पता लिखें या पिन लगाएँ'),'left'))+
 (saved.length?h(t('Saved places|సేవ్ చేసిన చిరునామాలు|सहेजे गए पते'))+saved.map((x,i)=>line(btn('saved',icon('pin')+'<span class="wide">'+e(x.tag||t(x.name))+hint(e(x.landmark)+' · '+e(t(x.name))+' '+e(x.pin))+'</span>','left wide',i),btn('edit',t('Edit|మార్చు|बदलें'),'compact',i))).join(''):'')+
 (activeAreas().length?'<section class="nearby">'+h(t('Open service areas|సేవా ప్రాంతాలు|चालू क्षेत्र'))+
 '<div class="scroll">'+activeAreas().slice(0,10).map(p=>btn('pickArea',label(p.id)+hint(p.pin),'compact',p.id)).join('')+'</div></section>':'')+
 hint(t('Postal suggestions by |పోస్టల్ సమాచారం |डाक सुझाव ')+anchor('https://www.geonames.org/','GeoNames')+' · '+anchor('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+' · '+t('Confirm the village and landmark. Postal data can be approximate.|గ్రామం, గుర్తు సరిచూడండి.|गाँव और पहचान जाँचें।'))
}
function addressUI(){const x=placeDraft
 return title(T('address'))+(nearby.length?box(hint(t('Approximate nearby matches. Choose only if correct.|దగ్గరి ప్రాంతాలు. సరైతేనే ఎంచుకోండి.|आसपास के अनुमान। सही हो तभी चुनें।'))+box(nearby.map((o,i)=>btn('near',e(t(o.name))+' '+e(o.pin),'compact',i)).join(''),'scroll')):'')+
 form('address',input('village',T('area'),tIndex(x.name||''),'required minlength="2" maxlength="65"')+
 line(input('mandal',T('mandal'),x.mandal,'required minlength="2" maxlength="65"'),input('pin',T('pin'),x.pin,'required inputmode="numeric" pattern="[1-9][0-9]{5}" maxlength="6"'),'grid')+
 input('landmark',T('land'),x.landmark,'required minlength="3" maxlength="120"')+
 input('tag',t('Save as · Home, farm or family|పేరు • ఇల్లు, పొలం, కుటుంబం|नाम · घर, खेत या परिवार'),x.tag,'maxlength="30"')+
 check('other',t('Booking for someone else|ఇతరుల కోసం బుక్ చేయండి|किसी और के लिए बुक करें'),x.other)+
 (x.point?box(icon('pin')+x.point.map(n=>n.toFixed(5)).join(', ')+btn('clearPoint',T('remove'),'compact'),'ok row'):'')+
 line(btn('gps',icon('target')+'GPS','wide'),btn('map',icon('pin')+t('Adjust pin|పిన్ పెట్టండి|पिन लगाएँ'),'wide'))+
 hint(t('Location stays on this device until booking. Only the locality and PIN are sent when requesting coverage.|బుకింగ్ వరకు పూర్తి చిరునామా ఫోన్‌లోనే ఉంటుంది.|बुकिंग तक पूरा पता इसी डिवाइस पर रहेगा।'))+
 (x.key?btn('forget',t('Delete saved address|చిరునామా తొలగించు|पता मिटाएँ'),'danger',x.key):''),t('Confirm location|ప్రాంతం ఖరారు చేయండి|स्थान तय करें'))
}
const val=id=>$(id)?.value.trim()||'',checked=id=>!!$(id)?.checked
function keepPlace(){if(!$('village'))return;Object.assign(placeDraft,{name:val('village'),mandal:val('mandal'),pin:val('pin'),landmark:val('landmark'),tag:val('tag'),other:checked('other')})}
function gps(){
 if(screen!=='address'){placeDraft={};nearby=[]}else keepPlace()
 const fail=()=>{toast(t('GPS unavailable. Search or choose a pin manually.|జీపీఎస్ అందుబాటులో లేదు. పిన్ ఎంచుకోండి.|GPS उपलब्ध नहीं। पता या पिन चुनें।'))}
 if(!navigator.geolocation)return fail()
 let start=screen;toast(t('Finding your location…|ప్రాంతం కోసం చూస్తున్నాం…|स्थान ढूँढ रहे हैं…'))
 navigator.geolocation.getCurrentPosition(r=>{
  if(start!==screen)return
  const pt=[r.coords.latitude,r.coords.longitude];placeDraft.point=pt
  indexPost()
  const local=d.places.filter(p=>p.open&&GS.point(p)).map(p=>({...p,area:p.id,dist:GS.distance(pt,GS.point(p))})).filter(p=>p.dist<=40)
  const rows=[]
  for(const row of postIndex){let [name,pin,mandal,state,y,x]=row.split('|');if(Math.abs(y-pt[0])<.45&&Math.abs(x-pt[1])<.45&&!align({name,pin}))rows.push({name,pin,mandal,state,dist:GS.distance(pt,[+y,+x])})}
  nearby=[...local.sort((a,b)=>a.dist-b.dist).slice(0,4),...rows.sort((a,b)=>a.dist-b.dist)].slice(0,9);toast('');navigate('address')
 },fail,{enableHighAccuracy:true,maximumAge:120000,timeout:15000})
}
function mapUI(){return title(t('Pin the exact spot|సరిగ్గా పిన్ పెట్టండి|सही जगह पिन लगाएँ'))+
 hint(t('Drag or tap the map, or enter latitude and longitude. Tiles use OpenStreetMap online. Your village selection stays separate.|మ్యాప్ జరపండి లేదా అక్షాంశం, రేఖాంశం ఇవ్వండి. గ్రామం వేరుగా ఎంచుకోండి.|मानचित्र खिसकाएँ या निर्देशांक भरें। गाँव अलग से चुनें।'))+
 '<div id="map"></div>'+line(btn('zoom','−','',-1),btn('zoom','＋','',1))+
 form('map',line(input('lat',t('Latitude|అక్షాంశం|अक्षांश'),mapPoint[0].toFixed(6),'required type="number" min="-85" max="85" step="any"'),input('lon',t('Longitude|రేఖాంశం|देशांतर'),mapPoint[1].toFixed(6),'required type="number" min="-180" max="180" step="any"'),'grid')+check('pinOK',t('I checked this exact location|స్థానాన్ని సరిచూశాను|मैंने यह स्थान जाँच लिया है'),false,'required'),t('Use this pin|ఈ పిన్ వాడండి|यह पिन चुनें'))+'<small id="mapwarn"></small>'}
function projection([a,b]){let w=256*2**zoom;return [(b/360+.5)*w,(1-Math.asinh(Math.tan(a*Math.PI/180))/Math.PI)/2*w]}
function setupMap(){
 const m=$('map');let down
 function draw(){let [x,y]=projection(mapPoint),w=m.clientWidth||360,h=m.clientHeight||300,l=x-w/2,top=y-h/2,n=2**zoom,html=''
 for(let i=Math.floor(l/256);i<=(l+w)/256;i++)for(let k=Math.floor(top/256);k<=(top+h)/256;k++)if(k>=0&&k<n)html+='<img alt="" style="left:'+(i*256-l)+'px;top:'+(k*256-top)+'px" src="https://tile.openstreetmap.org/'+zoom+'/'+((i+n)%n)+'/'+k+'.png">'
 m.innerHTML=html+'<span class="mark">'+icon('pin',40)+'</span>'+anchor('https://www.openstreetmap.org/copyright','© OpenStreetMap contributors','credit')
 m.querySelectorAll('img').forEach(i=>i.onerror=()=>{if($('mapwarn'))$('mapwarn').textContent=t('Map unavailable. Enter coordinates or go back to the address.|మ్యాప్ లేదు. వివరాలు ఇవ్వండి.|मानचित्र उपलब्ध नहीं। निर्देशांक भरें।')})
 $('lat').value=mapPoint[0].toFixed(6);$('lon').value=mapPoint[1].toFixed(6);$('pinOK').checked=false
 }
 draw();m.onpointerdown=ev=>{if(ev.target.closest('a'))return;down=[ev.clientX,ev.clientY];m.setPointerCapture?.(ev.pointerId)}
 m.onpointerup=ev=>{if(!down)return;let dx=down[0]-ev.clientX,dy=down[1]-ev.clientY;down=null
 if(Math.abs(dx)+Math.abs(dy)<4){let b=m.getBoundingClientRect();dx=ev.clientX-b.left-b.width/2;dy=ev.clientY-b.top-b.height/2}
 let [x,y]=projection(mapPoint),w=256*2**zoom;mapPoint=[Math.max(-85,Math.min(85,Math.atan(Math.sinh((1-2*(y+dy)/w)*Math.PI))*180/Math.PI)),((x+dx)/w*360+360)%360-180];draw()}
 $('lat').onchange=$('lon').onchange=()=>{if($('lat').checkValidity()&&$('lon').checkValidity()){mapPoint=[+val('lat'),+val('lon')];draw()}}
}
function placeButton(){return btn('location',icon('pin',25)+'<span class="wide">'+(active?e(active.tag||t(active.name))+hint(e([active.landmark,t(active.name),active.pin].join(' · '))):T('location'))+'</span><span>⌄</span>','address')}
function locationStatus(){
 if(d.rev<0)return box(t('Checking service areas…|సేవా ప్రాంతాలు చూస్తున్నాం…|सेवा क्षेत्र देख रहे हैं…'),'notice')
 if(!active)return ''
 if(!chosen()){
  const matches=d.places.filter(p=>GS.names(p).includes(GS.norm(active.name)))
  if(matches.length)return box(t('Check the PIN for this place|ఈ ప్రాంతం పిన్ చూడండి|इस जगह का पिन जाँचें')+hint(matches.map(p=>e(t(p.name))+' · '+p.pin).join(', '))+btn('location',T('location'),'full'),'notice')
 }
 return !chosen()?box(t('No coverage here yet. Request service for this locality. Your house number stays private.|ఇక్కడ ఇంకా సేవ లేదు. గ్రామానికి సేవ కోరండి.|यहाँ अभी सेवा नहीं। इस इलाके की माँग भेजें।')+btn('requestArea',t('Request coverage|సేవ కోరండి|सेवा का अनुरोध'),'full'),'notice stack'):!chosen().open?box(t('Area pending or paused. You can still browse and find health contacts.|ఇక్కడ సేవలు నిలిపివేశారు. ఆరోగ్య వివరాలు చూడవచ్చు.|यहाँ सेवा रुकी है। स्वास्थ्य संपर्क देख सकते हैं।'),'notice'):''}

const groups={farm:['Agriculture|వ్యవసాయం|खेती','Tractors, workers, harvest|ట్రాక్టర్లు, కూలీలు, కోత|ट्रैक्टर, मज़दूर, कटाई','tractor'],home:['House help|ఇంటి పని|घरेलू मदद','Cleaning, cooking, laundry|శుభ్రత, వంట, బట్టలు|सफ़ाई, खाना, धुलाई','🧹'],health:['Health contacts|ఆరోగ్య సహాయం|स्वास्थ्य संपर्क','ASHA, doctor, PHC|ఆశా, వైద్యులు, పీహెచ్‌సీ|आशा, डॉक्टर, पीएचसी','🩺'],repair:['Repairs|మరమ్మతులు|मरम्मत','Plumbing, wiring, bikes|పైపులు, విద్యుత్, బైక్|पाइप, बिजली, बाइक','🛠️'],local:['Local skills|స్థానిక నైపుణ్యాలు|स्थानीय हुनर','Tailoring, tutoring|కుట్టు, చదువు|सिलाई, पढ़ाई','tailor'],guide:['Guidance|మార్గదర్శనం|मार्गदर्शन','Crops, jobs, pensions|పంట, ఉద్యోగం, పింఛను|फ़सल, नौकरी, पेंशन','📚']}
const art=x=>['tractor','harvester','workers','tailor'].includes(x)?viewArt(x):'<span class="art">'+x+'</span>'
const glyphs={sow:'🌱',weed:'🌾',drip:'💧',pump:'⚙️',goods:'🛻',bath:'🚿',cook:'🍲',laundry:'🧺',deep:'🧽',garden:'🪴',plumber:'🔧',electrician:'💡',carpenter:'🪚',appliance:'🔌',bike:'🏍️',stitch:'🧵',tutor:'📖',digital:'📱',cycle:'🚲',helper:'🧹'}
const picture=s=>'<span class="glyph">'+(glyphs[s]||viewArt(s))+'</span>'
const cartTotal=()=>cart.reduce((a,l)=>a+l.total,0)
const cartButton=()=>cart.length?go('cart',T('cart')+' ('+cart.length+') · '+money(cartTotal())+' →','primary full sticky'):''
function homeUI(){
 return placeButton()+locationStatus()+title(t('What do you need?|మీకు ఏ సేవ కావాలి?|आपको क्या चाहिए?'))+
 bookingSearch()+
 '<div id="matches" class="list" hidden></div>'+
 nearServices()+box(groupOrder.map(k=>[k,groups[k]]).map(([id,v],i)=>btn('group',art(v[2])+t(v[0])+hint(t(v[1])),'tile t'+(i+1),id)).join(''),'tiles')+
 line(btn('group',T('all')+' →','flat','all'),tag(T('payment')),'row')+cartButton()

}
const titleRow=(s,amount)=>picture(s.id)+'<span class="wide">'+t(s.title)+hint(amount)+'</span>›'
function catalogueList(list){return list.map(s=>{let rates=d.listings.filter(l=>l.service===s.id&&l.status==='approved'&&l.active&&(l.stock==null||l.stock>0)&&l.areas.includes(active?.area)&&GS.allowed(d,l).includes(active?.area)&&GS.enabled(d,l.base,s.id)&&GS.enabled(d,active?.area,s.id)&&l.owner!==me.id).map(l=>l.price)
 return btn('service',titleRow(s,rates.length?t('From |నుండి |से ')+money(Math.min(...rates))+' / '+unit(s.id):t('No provider · request a time|సేవాదారు లేరు · సమయం కోరండి|प्रदाता नहीं है · समय माँगें')),'left',s.id)}).join('')}
function catalogUI(){const list=GS.catalogue.filter(s=>folder==='near'?d.listings.some(l=>l.service===s.id&&l.areas.includes(active?.area)&&GS.enabled(d,active?.area,s.id)&&GS.allowed(d,l).includes(active?.area)&&(l.stock==null||l.stock>0)):s.group===folder||!groups[folder]);return placeButton()+title(t(groups[folder]?.[0]||tr.all))+box(catalogueList(list),'list')+cartButton()}
let playing
function stopSound(){if(playing){playing.pause();playing=null}window.speechSynthesis?.cancel();window.PhoneVoice?.stop()}
function voiceFailed(){toast(t('Audio unavailable. Read the details below.|ఆడియో లేదు. వివరాలు చదవండి.|ऑडियो उपलब्ध नहीं। विवरण पढ़ें।'))}
function play(kind,s){
 stopSound();const code=langCodes[lang]
 if(sounds[code+'-'+kind]){playing=new Audio('data:audio/mpeg;base64,'+sounds[code+'-'+kind]);playing.play().catch(voiceFailed)}
 else if(window.PhoneVoice)window.PhoneVoice.speak(code,s)
 else if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(s);u.lang=locale();u.onerror=voiceFailed;speechSynthesis.speak(u)}else voiceFailed()
}
const aliases={tractor:/tractor|plough|ట్రాక్ట|దుక్కి|ट्रैक्टर|जुताई/i,workers:/labou?r|worker|కూలీ|मज़दूर|मजदूर/i,harvester:/harvest|కోత|हार्वेस्ट/i,helper:/maid|house|sweep|పని మనిషి|ఇంటి|झाड़ू|घरेलू/i,tailor:/tailor|uniform|యూనిఫా|కుట్టు|सिलाई|यूनिफ/i,plumber:/plumb|ప్లంబ|प्लंब/i,bath:/bath|బాత్|बाथ/i,cook:/cook|వంట|खाना/i}
const searchSvc=q=>GS.catalogue.filter(s=>s.title.toLowerCase().includes(q.toLowerCase())||aliases[s.id]?.test(q)||s.title.split('|').some(z=>q.toLowerCase().includes(z.toLowerCase())))
function heard(s){if(!s)return voiceFailed();if(/asha|doctor|ఆశా|డాక్టర్|आशा|डॉक्टर/i.test(s))return navigate('health')
 const match=GS.item(GS.fallback(s))||searchSvc(s)[0];if(!match){toast(t('Try a service name or choose a category.|సేవ పేరు చెప్పండి.|सेवा का नाम बोलें।'));return}
 const n=Number(s.match(/\b(\d+)\b/)?.[1])||(/three|మూడు|तीन/i.test(s)?3:/two|రెండు|दो/i.test(s)?2:1)
 speech=s.slice(0,100);openService(match.id,Math.min(match.max,n))}
function mic(){
 if(window.PhoneVoice){window.PhoneVoice.listen(langCodes[lang]);return}
 const Engine=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Engine)return toast(t('Use the keyboard microphone or type.|కీబోర్డ్ మైక్ వాడండి.|कीबोर्ड माइक का उपयोग करें।'))
 const r=new Engine();r.lang=locale();r.onresult=x=>heard(x.results[0][0].transcript);r.onerror=voiceFailed;r.start()
}
function avail(h){
 const list=GS.options(d,replacing?job(replacing).area:active?.area,service,date,h,qty,replacing,me.id)
 if(replacing)return list.filter(l=>!(job(replacing).excluded||[]).includes(l.id))
 if(!cart.length)return list
 const compatible=list.filter(l=>!availability(previewLine(l,h)))
 return compatible.length?compatible:list
}
function openService(id,n=1,replace='',suggestion=null){
 scopeData={};delivery='';service=id;qty=n;replacing=replace;folder=GS.item(id).group
 if(replace||!cart.length)date=GS.getDays().includes(job(replace)?.date)?job(replace).date:GS.day(1)
 if(!replace&&!cart.length&&GS.getDays().includes(suggestion?.date))date=suggestion.date
 const preferred=!replace&&cart.length?GS.times.find(at=>avail(at).some(l=>!availability(previewLine(l,at)))):null
 hour=GS.times.includes(suggestion?.hour)?suggestion.hour:preferred||GS.times.find(h=>avail(h).length)||GS.times.find(h=>GS.requestable(service,date,h,qty))||7
 needsDay=!!(speech&&suggestion&&!suggestion.date&&!cart.length)
 planDefaults=!!speech&&(!suggestion||suggestion.date!==date||suggestion.hour!==hour||suggestion.qty!==qty)
 pid='';navigate('detail')
}
function demandUI(){
 const rows=d.interest||[]
 if(!rows.length)return ''
 return box(h(t('Village service requests|గ్రామ సేవా అభ్యర్థనలు|गाँव की सेवा माँग'))+hint(t('People interested, no bookings yet|ఆసక్తి మాత్రమే, బుకింగ్ కాదు|रुचि, बुकिंग नहीं'))+
 rows.map(r=>btn('zone','<span class="wide">'+label(r.area)+hint(sname(r.service))+'</span>'+tag(e(r.count))+' ›','left full',r.area)).join(''),'stack')
}
function detailUI(){const s=GS.item(service),list=avail(hour),rep=job(replacing)
 if(!list.some(l=>l.id===pid))pid=list[0]?.id||''
 const chosenL=listing(pid)
 const paused=!rep&&chosen()?.open&&!GS.enabled(d,active.area,service)
 const unlisted=!rep&&!d.listings.some(l=>l.service===service&&(l.stock==null||l.stock>0)&&l.areas.includes(active?.area)&&GS.allowed(d,l).includes(active?.area))
 return (rep?box(t('New request for |మళ్లీ బుకింగ్ |नया अनुरोध ')+rep.id+' · '+label(rep.area)+' · '+money(rep.total),'notice'):placeButton())+
 title(t(s.title))+(!rep?locationStatus():'')+hint(t(s.scope))+planReview()+
 box(line('<b>'+t('Quantity|పరిమాణం|मात्रा')+' · '+unit(service)+'</b>',rep?'<b>'+qty+'</b>':box(btn('qty','−','',-1)+'<b>'+qty+'</b>'+btn('qty','＋','',1),'row'),'row')+
 hint(t('Choose a day and start time · IST|తేదీ, సమయం ఎంచుకోండి|दिन और समय चुनें · IST'))+
 box(GS.getDays().map(x=>btn('date',fmt(x),!needsDay&&x===date?'on':'',x)).join(''),'dateGrid')+
 box(GS.times.map(x=>btn('hour',time(x)+(avail(x).length?'':' —'),hour===x?'on':'',x)).join(''),'times'))+
 (needsDay?box(t('Please choose a day above.|పైన తేదీ ఎంచుకోండి.|ऊपर दिन चुनें।'),'notice'):!rep&&chosen()?.open&&!paused&&!list.length?interestUI(true):
 h(t('Choose a provider|సేవాదారుని ఎంచుకోండి|सेवा देने वाला चुनें'))+
 (list.length?box(list.map(l=>btn('provider','<span class="glyph">'+e(l.name[0])+'</span><span class="wide">'+e(l.name)+hint(label(l.base)+' · '+l.exp+t(' yr experience| సం. అనుభవం| वर्ष अनुभव'))+'</span>'+money(qty*l.price)+(l.id===pid?icon('check'):'') ,l.id===pid?'on':'',l.id)).join(''),'list'):
 box(paused?t('This service is paused in your area.|మీ ప్రాంతంలో ఈ సేవ నిలిపివేశారు.|यह सेवा यहाँ बंद है।'):unlisted?t('No approved provider covers this address yet.|ఇంకా ఈ చిరునామాకు సేవాదారులు లేరు.|अभी यहाँ कोई सेवा प्रदाता नहीं है।'):t('No match at this time. Try another slot, date or address.|ఈ సమయానికి సేవ లేదు. వేరే సమయం, తేదీ లేదా చిరునామా ఎంచుకోండి.|इस समय कोई उपलब्ध नहीं। समय, दिन या पता बदलें।')+(rep?'':go('location',T('location'),'full')),'notice stack')))+
 (chosenL&&!needsDay?(!rep?selectionInfo(chosenL)+(isShop(service)?shopUI(chosenL):scopeUI()):'')+box(line('<b>'+money(chosenL.price)+' × '+qty+'</b>','<span class="num">'+money(qty*chosenL.price)+'</span>')+hint(T('payment'))+btn('listen',icon('voice')+t('Hear quote|ధర వినండి|दाम सुनें'))+btn('add',rep?t('Request this change|మార్పు కోరండి|बदलाव भेजें'):t('Add to cart|కార్ట్‌లో చేర్చండి|कार्ट में जोड़ें'),'primary')):'')+(!rep?cartButton():'')
}
function summary(l,ix=-1){return line(picture(l.service),'<span class="wide"><b>'+sname(l.service)+'</b>'+hint(e(l.name||listing(l.provider)?.name)+' · '+l.qty+' × '+unit(l.service)+' · '+time(l.hour))+'</span><strong>'+money(l.total)+'</strong>'+(ix>=0?btn('drop',icon('close'),'flat',ix):''))}
function cartUI(){
 if(!cart.length)return title(T('cart'))+box(T('empty')+go('home',T('all')))
 const issue=availability(),together=GS.farmPair(d,cart)
 return title(T('cart'))+placeButton()+h(fmt(date))+
  box(cart.map((l,i)=>summary(l,i)+hint(e(l.scope))).join('')+line('<b>'+T('price')+'</b>','<span class="num">'+money(cartTotal())+'</span>')+
   (together?'':hint(t('Every service has its own confirmation and payment.|ప్రతి సేవకు వేరు నిర్ధారణ, చెల్లింపు.|हर सेवा की पुष्टि और भुगतान अलग है।'))))+
  (issue?cartWarning(issue):together?farmInfo():'')+go('home','＋ '+T('all'))+
  (issue?'':go('checkout',T('next')+' →','primary'))
}
const phoneAttr='type="tel" inputmode="tel" pattern="[6-9][0-9]{9}" maxlength="10" placeholder="10 digits"'
function checkoutUI(){if(!active||!cart.length)return cartUI()
 return title(t('Who is this for?|ఎవరి కోసం?|किसके लिए?'))+placeButton()+
 form('checkout',check('other',t('For someone else|వేరే వ్యక్తికి|किसी और के लिए'),book.other??active.other)+
 input('person',t('Recipient name|సేవ పొందే పేరు|सेवा लेने वाले का नाम'),book.name,'required minlength="2" maxlength="40"')+

 '<div id="agreeWrap" '+((book.other??active.other)?'':'hidden')+'>'+check('consent',T('consent'),book.consent)+'</div>'+
 input('note',t('Work instructions · optional|పని వివరాలు|काम का विवरण'),book.note,'maxlength="120"')+
 select('method',T('payment'),[['cash',T('cash')]],'cash')+hint(t('Pay after completion. Never share your PIN or OTP.|పని తర్వాతే డబ్బు ఇవ్వండి.|काम के बाद भुगतान करें। पिन या ओटीपी न दें।')),T('review'))
}

const statusText={requested:'Waiting for provider|సేవాదారు అంగీకరించాలి|जवाब का इंतज़ार',changed:'New quote · approval needed|కొత్త ధర • అనుమతి కావాలి|नया प्रस्ताव',rematch:'Choose a replacement|మరొకరిని ఎంచుకోండి|दूसरा प्रदाता चुनें',confirmed:'Confirmed|అంగీకరించారు|पुष्टि हुई',travelling:'On the way|దారిలో ఉన్నారు|रास्ते में',working:'In progress|పని జరుగుతోంది|काम जारी',review:'Check completed work|పని తనిఖీ చేయండి|काम की जाँच करें',due:'Work approved · payment due|పని ఆమోదం • చెల్లించాలి|काम स्वीकारा • भुगतान बाकी',sent:'Payment reported · awaiting check|చెల్లింపు పరిశీలన|भुगतान की जाँच बाकी',funded:'Funds verified · payout pending|నిధులు ధృవీకరించారు|प्राप्ति सत्यापित • भुगतान बाकी',paid:'Paid|చెల్లించారు|भुगतान हुआ',cancelled:'Cancelled|రద్దయింది|रद्द',hold:'Disputed · payment on hold|ఫిర్యాదు • చెల్లింపు నిలిపివేత|विवाद • भुगतान रुका',pending:'Under review|పరిశీలనలో ఉంది|समीक्षा जारी',approved:'Approved|ఆమోదించారు|मंज़ूर',rejected:'Declined|తిరస్కరణ|अस्वीकृत',suspended:'Suspended|నిలిపివేశారు|निलंबित'}
const state=k=>t(statusText[k]||k)
// Pending joint requests need one reply. After confirmation each service
// has its own progress, payment and receipt.
function groupedJobs(jobs){
 const rows=new Map(jobs.map(j=>[j.id,j]))
 return jobs.filter(j=>!j.farmMate||j.service!=='workers'||!['requested','enquiry','quoted'].includes(j.state)||rows.get(j.farmMate)?.state!==j.state)
}
function jobList(jobs){
 if(!jobs.length)return box(T('empty'))
 return box(groupedJobs(jobs).map(j=>{
  const mate=j.farmMate&&['requested','enquiry','quoted'].includes(j.state)&&job(j.farmMate)
  return btn('job','<span class="wide">'+tag(state(j.state))+' '+hint(e(j.id)+' · '+fmt(j.date)+' · '+label(j.area))+
   summary(j)+(j.assignment?hint(e(j.assignment.name)+' · '+t(assignLabels[j.assignment.status])):'')+
   (j.finishedAt&&j.startedAt?hint(t('Time taken|పని సమయం|काम का समय')+' · '+durationText(j.finishedAt-j.startedAt)):'')+(mate?summary(mate)+'<b>'+t(farmTitle)+' · '+money(j.total+mate.total)+'</b>':'')+'</span>','left',j.id)
 }).join(''),'list')
}
function jobsUI(){return line(title(T('jobs')),btn('refresh',T('refresh'),'compact'))+savedRequests()+(d.interest?.length&&!d.jobs.length?'':jobList(d.jobs.filter(j=>j.customer===me.id)))+go('home',T('all'))}
const dial=(phone,txt=T('call'))=>phone&&(GS.phoneRE.test(phone)||phone==='112')?'<a class="btn full" href="tel:'+(phone==='112'?'':'+91')+e(phone)+'">'+icon('call',20)+txt+' · '+e(phone)+'</a>':''

function jobUI(){
 let j=job(current);if(!j)return jobsUI()
 const u=j.customer===me.id,w=provider,a=me.admin,s=j.state,show=GS.activeContact.includes(s),old=j.previous[0],rev=j.rev
 const cmd=(op,text,c='primary')=>btn('jobAction',t(text),c,op)

 let out=line(title(e(j.id)),tag(state(s)))+box(summary(j)+hint(fmt(j.date)+' · '+time(j.hour)+' · '+label(j.area))+(j.address?'<p>'+e(j.address.name)+' · '+e(j.address.landmark)+'</p>'+(j.address.point?anchor('https://www.google.com/maps/search/?api=1&query='+j.address.point.join(','),t('Open map|మ్యాప్ తెరువు|मानचित्र खोलें'),'btn'):''):'')+(j.note?hint(e(j.note)):'')+hint(T(j.method))+(old?box(t('Previous|మునుపు|पहले')+' · '+e(old.name)+' · '+fmt(old.date)+' · '+time(old.hour)+' · '+money(old.total),'notice'):''))
 const mate=j.farmMate&&job(j.farmMate),joint=mate&&GS.beforeStart(j)&&GS.beforeStart(mate)
 if(mate)out+=farmLink(j,mate)
 out+=workTime(j)+assignmentUI(j)+verificationUI(j)

 let actions=''
 if(w&&mate&&['requested','enquiry'].includes(s)){
  const choice=s==='enquiry'?'Quote for both|రెండింటి ధర పంపండి|दोनों का दाम भेजें':'Accept both|రెండూ అంగీకరించండి|दोनों स्वीकारें'
  actions+=cmd('accept',t(choice)+' · '+money(j.total+mate.total))
 }
 if(w&&!mate&&['requested','enquiry'].includes(s))actions+=cmd('accept',s==='enquiry'?'Conditions work · send quote|షరతులు సరే • ధర పంపు|शर्तें मंज़ूर • दाम भेजें':'Accept this job|పని అంగీకరించు|काम स्वीकारें')+'<details><summary>'+t('Suggest a new time or price|కొత్త సమయం లేదా ధర|समय या कीमत बदलें')+'</summary>'+form('counter',input('terms',t('Your conditions|మీ షరతులు|आपकी शर्तें'),'','maxlength="160"')+select('counterTime',t('Time|సమయం|समय'),GS.times.map(n=>[n,time(n)]),j.hour)+input('total',T('price')+' ₹',j.total,'required type="number" min="1"'),T('submit'),'stack')+'</details>'
 if(w&&['enquiry','quoted','requested','changed','confirmed','travelling'].includes(s))actions+=cmd('decline',joint?'Decline both|రెండూ తిరస్కరించండి|दोनों अस्वीकार करें':'Cannot take this job|నేను చేయలేను|काम नहीं कर सकता','danger')
 if(w&&s==='confirmed'&&(!j.assignment||j.assignment.status==='accepted'))actions+=cmd('go','On my way|బయలుదేరాను|निकल गया हूँ')
 if(w&&s==='travelling')actions+=cmd('start','Start service|పని మొదలు|काम शुरू करें')
 if(w&&s==='working')actions+=cmd('finish',isShop(j.service)?'Bags ready for pickup|సంచులు సిద్ధం|बोरियाँ तैयार':'Finish and ask for review|పూర్తి చేసి ఆమోదం కోరండి|काम पूरा, जाँच माँगें')
 if(u&&s==='changed')actions+=cmd('agree',t('Approve quote|ధర అంగీకరించు|प्रस्ताव स्वीकारें')+' · '+money(j.total))
 if(u&&s==='quoted'&&mate)actions+=cmd('agree',t('Confirm both|రెండూ ఖరారు చేయండి|दोनों पक्के करें')+' · '+money(j.total+mate.total))
 if(u&&s==='quoted'&&!mate)actions+=cmd('agree',t('Confirm booking|బుకింగ్ ఖరారు|बुकिंग पक्की करें')+' · '+money(j.total))
 if(u&&!mate&&!j.bundle&&!isShop(j.service)&&['enquiry','quoted','requested','confirmed','changed','rematch'].includes(s))actions+=btn('reschedule',t('Change provider or slot|సేవాదారు లేదా సమయం మార్చు|प्रदाता या समय बदलें'))
 if(u&&['enquiry','quoted','requested','confirmed','changed','rematch','travelling'].includes(s))actions+=cmd('cancel',joint?'Cancel both|రెండూ రద్దు చేయండి|दोनों रद्द करें':'Cancel booking|బుకింగ్ రద్దు|बुकिंग रद्द करें','danger')
 if(u&&s==='due')actions+=form('paidByUser',(j.method==='cash'?'':input('payRef',t('External payment reference|చెల్లింపు సూచిక|भुगतान संदर्भ'),'','required minlength="4" maxlength="48"'))+hint(t('Record a payment made outside this app. No money is transferred here.|బయట చేసిన చెల్లింపు మాత్రమే నమోదు.|बाहर किए भुगतान का रिकॉर्ड। यहाँ पैसे नहीं कटते।'))+check('paidOK',t('I paid|చెల్లించాను|मैंने भुगतान किया')+' '+money(j.total),false,'required'),t('Record payment|చెల్లింపు నమోదు|भुगतान दर्ज करें'),'stack')
 if(a&&s==='sent'&&j.method==='platform')actions+=form('verifyFunds',e(j.customerRef)+check('checked',t('I matched incoming funds to this job|నిధులు వచ్చాయని చూశాను|राशि मिलाई'),false,'required'),t('Verify funds|ధృవీకరించు|जाँचें'),'stack')
 if((w&&s==='sent'&&j.method==='cash')||(a&&s==='funded'))actions+=form('release',(s==='funded'?input('payout',t('External payout reference|చెల్లింపు సూచిక|भुगतान संदर्भ'),'','required minlength="4" maxlength="48"'):'')+check('checked',s==='funded'?t('Provider paid outside the app|సేవాదారుకు చెల్లించాము|प्रदाता को भुगतान किया'):t('I received the full cash amount|మొత్తం నగదు అందింది|पूरी नकदी मिली'),false,'required'),t('Confirm receipt|రసీదు నిర్ధారించు|प्राप्ति की पुष्टि'),'stack')
 if(j.receipt)actions+=box(h(t('Receipt|రసీదు|रसीद'))+e(j.receipt.reference)+' · '+money(j.receipt.amount)+hint(new Date(j.receipt.at).toLocaleString(locale(),{timeZone:'Asia/Kolkata'})),'ok')+(j.rating?'★ '+j.rating+'/5':u?box([1,2,3,4,5].map(n=>btn('rate',n+' ★','compact',n)).join(''),'row'):'')
 if((u||w)&&['travelling','working','review','due','sent','funded'].includes(s))actions+='<details><summary>'+T('hold')+'</summary>'+form('issue',input('reason',T('hold'),'','required minlength="2" maxlength="120"'),T('submit'),'stack')+'</details>'
 if(j.issue)actions+=box(e(j.issue)+(j.resolution?hint(e(j.resolution)):''),'notice')
 if(a&&s==='hold')actions+=form('resolve',input('resolution',t('Resolution|పరిష్కారం|समाधान'),'','required minlength="2" maxlength="120"')+(!j.bundle&&!isShop(j.service)&&['review','working','travelling'].includes(j.held)?check('cancelHold',t('Cancel this service|పని రద్దు|सेवा रद्द करें')):''),t('Resolve|పరిష్కరించు|सुलझाएँ'),'stack')
 if(u&&['cancelled','paid'].includes(s))actions+=btn('again',t('Book again|మళ్లీ బుక్|फिर बुक करें'))
 return out+(actions?box(actions,'box jobActions'):'')+threadUI(j)+box(h(t('Booking history|బుకింగ్ చరిత్ర|बुकिंग इतिहास'))+j.log.slice().reverse().map(x=>box(state(x.state)+hint(new Date(x.at).toLocaleString(locale(),{timeZone:'Asia/Kolkata'})),'step')).join(''))+btn('refresh',T('refresh'))
}

const activeAreas=()=>d.places.filter(p=>!p.requested&&p.open)
const placeOptions=list=>list.map(p=>[p.id,t(p.name)+' · '+p.pin])
function travelChoices(l){
 const legacy=l.radius==null
 const list=legacy?GS.allowed(d,l).filter(id=>GS.enabled(d,id,l.service)).map(id=>({id,km:null})):GS.nearby(d,l)
 return '<div class="routes" aria-live="polite">'+
 (list.length?line('<b>'+list.length+' '+t('available|అందుబాటులో|उपलब्ध')+'</b>',btn('allRoutes',t('Select all|అన్నీ|सभी चुनें'),'compact'))+
 list.map(({id,km})=>check('a_'+id,'<span class="wide">'+label(id)+hint(area(id).pin)+'</span><b>'+(id===l.base?t('Base|కేంద్రం|केंद्र'):km==null?'':km.toFixed(1)+' km')+'</b>',l.areas?l.areas.includes(id):true)).join(''):
 hint(t('This service is paused at your base. Choose another village or service.|మీ గ్రామంలో సేవ నిలిపివేశారు. వేరే గ్రామం ఎంచుకోండి.|यह सेवा यहाँ बंद है। दूसरा गाँव चुनें।')))+
 (!legacy&&!GS.point(area(l.base))?hint(t('Admin must set a centre to calculate distances.|దూరాలకు గ్రామ కేంద్రం అవసరం.|दूरी के लिए गाँव का केंद्र चाहिए।')):'')+'</div>'
}
function rangeChecks(l){
 const r=l.radius??(l.areas?'':0)
 return h(t('Where can you work?|ఎక్కడ పని చేస్తారు?|आप कहाँ काम करेंगे?'))+
 input('radius',t('Travel radius (km)|పరిధి (కి.మీ.)|दायरा (किमी)'),r,'type="number" min="0" max="200" step="1" inputmode="numeric" '+(r===''?'placeholder="Existing routes"':'required'))+
 hint(t('0 covers your base. Distances are straight lines between village centres. Uncheck places you cannot visit.|0 మీ గ్రామానికే. ఇవి గ్రామాల మధ్య నేర దూరాలు. వెళ్లలేని గ్రామాలు తీసేయండి.|0 केवल अपना गाँव। यह केंद्रों के बीच की सीधी दूरी है। जहाँ नहीं जा सकते उसे हटाएँ।'))+
 '<div id="routeList">'+travelChoices({...l,radius:r===''?null:r})+'</div>'
}
function updateRoutes(reset){
 if(!$('routeList'))return
 const l=screen==='roster'?listing(editor.id):{base:val('base'),service:val('svc')}
 if(!l)return
 const radius=val('radius')
 const areas=reset?undefined:d.places.filter(p=>checked('a_'+p.id)).map(p=>p.id)
 $('routeList').innerHTML=travelChoices({...l,areas,radius:radius===''?l.radius:Number(radius)})
}
function requestBase(){
 return '<details class="box"><summary>'+t('Can’t find your village?|మీ గ్రామం లేదా?|अपना गाँव नहीं मिला?')+'</summary>'+
 form('requestBase',input('baseName',T('area'),'','required maxlength="65"')+input('baseMandal',T('mandal'),'','required maxlength="65"')+input('basePin',T('pin'),'','required inputmode="numeric" pattern="[1-9][0-9]{5}"'),t('Ask Admin to open this area|సేవ కోరండి|क्षेत्र खोलने का अनुरोध करें'),'stack')+'</details>'
}
function providerUI(){
 const edit=screen==='roster',l=edit?listing(editor.id):{service:'tractor',base:activeAreas()[0]?.id||''}
 if(!l.base&&!edit)return title(T('apply'))+requestBase()+box(t('Choose an active base village before applying.|అందుబాటులో ఉన్న గ్రామం ఎంచుకోండి.|पहले चालू गाँव चुनें।'),'notice')
 return title(edit?sname(l.service):T('apply'))+(edit?'':requestBase())+
 form('provider',(edit?hint(e(l.name)+' · '+label(l.base))+input('price',T('price')+' ₹ / '+unit(l.service),l.price,'required type="number" min="1" max="50000"')+hint(t('New price applies to future quotes.|కొత్త ధర కొత్త పనులకు మాత్రమే.|नया दाम नए काम पर लगेगा।')):
 box(h(t('1 · Your skills|1 · మీ నైపుణ్యం|1 · आपका हुनर'))+input('providerName',T('name'),'','required minlength="2" maxlength="40"')+input('providerPhone',T('phone'),me.phone,phoneAttr+' required readonly')+select('svc',T('service'),GS.catalogue.map(s=>[s.id,t(s.title)]),l.service)+
 input('years',t('Years of experience|అనుభవం సంవత్సరాలు|अनुभव वर्ष'),0,'required type="number" min="0" max="80"')+input('price',T('price')+' ₹ / <span id="unit">'+unit(l.service)+'</span>',GS.item(l.service).rate,'required type="number" min="1" max="50000"')+select('base',t('Base village|మీ గ్రామం|अपना गाँव'),placeOptions(activeAreas()),l.base)))+
 box('<div id="ranges">'+rangeChecks(l)+'</div>'+h(t('Available start times|పని మొదలు సమయాలు|काम शुरू करने का समय'))+box(GS.times.map(n=>check('t_'+n,time(n),!edit||l.slots.includes(n))).join(''),'row')+'<details><summary>'+t('Days off|సెలవులు|छुट्टी के दिन')+'</summary>'+GS.getDays().map(x=>check('off'+x,fmt(x),(l.off||[]).includes(x))).join('')+'</details>'+check('opt',t('Allow booking-related AI calls to my number|బుకింగ్ కోసం ఏఐ కాల్ అనుమతి|बुकिंग के लिए एआई कॉल की अनुमति'),l.opt))+
 (edit?'':box(h(t('2 · Safety & review|2 · భద్రత, సమీక్ష|2 · सुरक्षा और समीक्षा'))+hint(t('Confirm scope, price and time. Get consent for changes. Mark work finished only after delivery. A local admin checks your identity and skill before activation.|పని, ధర, సమయం ఖరారు చేయండి. మార్పులకు అనుమతి తీసుకోండి. స్థానిక నిర్వాహకులు వివరాలు చూస్తారు.|काम, दाम और समय तय करें। बदलाव की अनुमति लें। स्थानीय प्रशासन पहचान और हुनर जाँचेगा।'))+check('trained',t('I understand and agree|అర్థమైంది, అంగీకరిస్తున్నాను|मैं समझता हूँ और सहमत हूँ'),false,'required'))),edit?T('save'):T('submit'),'stack')
}

function healthUI(){
 const p=chosen(),phc=p?.phone?p:null
 return title(t('Local health contacts|స్థానిక ఆరోగ్య సహాయం|स्थानीय स्वास्थ्य संपर्क'))+placeButton()+
 box(t('Emergency in India|అత్యవసరం|भारत में आपात स्थिति')+dial('112'),'warn stack')+
 (p?box(h(t('Village ASHA worker|గ్రామ ఆశా కార్యకర్త|गाँव की आशा कार्यकर्ता'))+(p.ashaPhone?e(p.asha)+dial(p.ashaPhone):hint(t('No verified ASHA number listed. Ask the local health centre for your village ASHA.|ఆశా నంబర్ లేదు. ఆరోగ్య కేంద్రాన్ని అడగండి.|सत्यापित नंबर नहीं। स्वास्थ्य केंद्र से आशा का संपर्क माँगें।')))):'')+
 (phc?box(h(t('Doctor / primary health centre|వైద్యులు / ప్రాథమిక ఆరోగ్య కేంద్రం|डॉक्टर / प्राथमिक स्वास्थ्य केंद्र'))+'<b>'+e(phc.phc)+'</b>'+hint(e(phc.mandal)+' · '+e(phc.healthChecked))+
 (phc.edited?'':anchor('https://wanaparthy.telangana.gov.in/medical-health/',t('District directory|జిల్లా జాబితా|ज़िला निर्देशिका')))+
 hint(t('Confirm the facility and coverage when calling. No medical information is collected.|కాల్‌లో కేంద్రం వివరాలు సరిచూడండి. ఆరోగ్య సమాచారం నమోదు చేయవద్దు.|कॉल पर केंद्र की पुष्टि करें। स्वास्थ्य जानकारी न भरें।'))+dial(phc.phone)):box(t('No verified health centre for this location. Check with the district health office.|ఈ ప్రాంతానికి ధృవీకరించిన కేంద్రం లేదు. జిల్లా కార్యాలయాన్ని అడగండి.|यहाँ केंद्र दर्ज नहीं है। ज़िला स्वास्थ्य कार्यालय से पूछें।'),'notice'))+
 (active?anchor('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('Primary health centre '+tIndex(active.name)+' '+active.mandal+' '+active.pin+' India'),t('Find a health centre on Maps ↗|మ్యాప్‌లో ఆరోగ్య కేంద్రం వెతకండి ↗|मैप पर स्वास्थ्य केंद्र खोजें ↗'),'btn full')+hint(t('Opens Maps with the locality and PIN. Check the facility before sharing information.|ప్రాంతం, పిన్ కోడ్ మ్యాప్స్‌కు వెళ్తాయి. వివరాలు తనిఖీ చేయండి.|इलाका और पिन मैप पर खुलेंगे। केंद्र की जाँच करें।')):'')+
 hint(t('Directory only. No booking, platform fee or automatic call.|సంప్రదింపుల వివరాలు మాత్రమే. రుసుము లేదు.|केवल संपर्क। कोई बुकिंग या शुल्क नहीं।'))
}

const adminLabels={verify:'Identity, phone, skills and training checked|పేరు, ఫోన్, నైపుణ్యం, శిక్షణ సరిచూశాను|पहचान, फोन, हुनर और प्रशिक्षण जाँचे',activate:'Activate|ప్రారంభించు|चालू करें',suspend:'Pause|నిలిపివేయి|रोकें',approve:'Approve|ఆమోదించు|मंज़ूर करें',reject:'Decline|తిరస్కరించు|अस्वीकार',area:'Service areas|సేవా ప్రాంతాలు|सेवा क्षेत्र',newPlace:'Add locality|ప్రాంతం చేర్చు|इलाका जोड़ें'}
const ad=k=>t(adminLabels[k])
function adminUI(){
 let ls=d.listings.filter(l=>l.status!=='rejected'),pending=ls.filter(l=>l.status==='pending')
 return line(title(T('adminName')),btn('refresh',T('refresh'),'compact'))+go('device',t('Account settings|ఖాతా|खाता'),'primary full')+
 box(line(tag(activeAreas().length+' '+T('live')),tag(pending.length+' '+state('pending')),'row')+hint(t('Pausing coverage stops new orders. Review existing jobs separately.|కొత్త ఆర్డర్లు ఆగుతాయి. పాత పనులు వేరుగా చూడండి.|नए अनुरोध रुकेंगे। पुराने काम अलग से देखें।')),'box t2')+
 demandUI()+h(t('Provider checks|సేవాదారు తనిఖీ|प्रदाता जाँच'))+
 (ls.length?ls.map(l=>box(line('<b>'+e(l.name)+'</b>',tag(state(l.status)))+sname(l.service)+' · '+money(l.price)+' / '+unit(l.service)+hint(label(l.base)+' · '+l.areas.map(label).join(', ')+' · '+l.exp+' yr')+dial(l.phone)+
 (l.status==='approved'?btn('suspend',ad('suspend'),'danger',l.id):check('verify'+l.id,ad('verify'))+line(btn('approve',ad('approve'),'primary wide',l.id),l.status==='pending'?btn('reject',ad('reject'),'wide',l.id):'')))).join(''):hint(T('empty')))+
 h(t('Disputes & settlements|ఫిర్యాదులు, చెల్లింపులు|विवाद और भुगतान'))+jobList(d.jobs.filter(j=>j.state==='hold'||(j.method==='platform'&&['sent','funded'].includes(j.state))))+
 h(ad('area'))+'<details><summary>＋ '+ad('newPlace')+'</summary>'+form('newPlace',input('village',T('area'),'','required minlength="2"')+input('mandal',T('mandal'),'','required minlength="2"')+input('pin',T('pin'),'','required pattern="[1-9][0-9]{5}"'),T('save'),'stack')+'</details>'+
 box(d.places.slice().reverse().map(p=>btn('zone','<span class="wide">'+e(t(p.name))+hint(e(p.mandal)+' · '+e(p.pin))+'</span>'+tag(p.requested?state('pending'):T(p.open?'live':'closed'))+' ›','left',p.id)).join(''),'list')+
 '<details><summary>'+T('jobs')+' ('+d.jobs.length+')</summary>'+jobList(d.jobs)+'</details><details><summary>'+t('Activity history|మార్పులు|गतिविधि')+'</summary>'+d.events.slice().reverse().map(r=>hint(new Date(r.at).toLocaleString(locale(),{timeZone:'Asia/Kolkata'})+' · '+e(r.id)+' · '+e(r.what)+' · '+e(r.actor))).join('')+'</details>'
}
function contactForm(p,k){
 const num=k==='asha'?'ashaPhone':'phone'
 return form('health',h(k==='asha'?'ASHA':'PHC / '+t('Doctor|వైద్యులు|डॉक्टर'))+
 input(k+'Name',T('name'),p[k],'maxlength="45" required')+input(k+'Phone',T('phone'),p[num],phoneAttr+' required')+
 check(k+'OK',t('Verified coverage, identity and permission to publish|పరిధి, గుర్తింపు, ప్రచురణ అనుమతి ధృవీకరించాను|क्षेत्र, पहचान और प्रकाशन की सहमति जाँची'),false,'required')+(p[num]?btn('deleteHealth',T('remove'),'danger',k):''),T('save'),'box',k)
}
function centreForm(p){
 const [lat,lon]=GS.point(p)||[]
 return '<details class="box"><summary>'+t('Village centre|గ్రామ కేంద్రం|गाँव का केंद्र')+' · '+(lat?lat+', '+lon:'—')+'</summary>'+
 form('centre',hint(t('Use a public village landmark. Changes affect provider reach.|గ్రామ కేంద్రం ఇవ్వండి. సేవా పరిధి మారుతుంది.|सार्वजनिक जगह चुनें। क्षेत्र बदल सकता है।'))+
 line(input('centreLat',t('Latitude|అక్షాంశం|अक्षांश'),lat,'required type="number" step="any" min="6" max="38"'),input('centreLon',t('Longitude|రేఖాంశం|देशांतर'),lon,'required type="number" step="any" min="68" max="98"'),'grid')+
 check('checkedCentre',t('I checked this location|స్థలం చూశాను|मैंने जाँच की है'),false,'required'),T('save'),'stack',p.id)+'</details>'
}
function zoneUI(){const p=area(aId);if(!p)return adminUI()
 const offers=d.listings.filter(l=>l.status==='approved'&&l.active&&l.areas.includes(p.id)&&(l.stock==null||l.stock>0)&&GS.enabled(d,p.id,l.service)&&GS.enabled(d,l.base,l.service)&&GS.allowed(d,l).includes(p.id))
 return title(label(p.id))+hint(e(p.mandal)+' · '+e(p.pin))+btn('toggleZone',p.open?ad('suspend'):ad('activate'),p.open?'danger':'primary')+
 box(h(t('What customers see|వినియోగదారులకు|ग्राहक को दिखेगा'))+tag(offers.length+' '+t('live listings|లభించే సేవలు|उपलब्ध सेवाएँ'))+hint(offers.length?[...new Set(offers.map(l=>sname(l.service)))].join(' · '):t('Approve a provider who serves this area and check their hours.|సేవాదారు అనుమతి, పరిధి, సమయాలు చూడండి.|प्रदाता की मंज़ूरी, क्षेत्र और समय जाँचें।')),'coverage')+
 centreForm(p)+h(t('Neighbouring villages|పక్క గ్రామాలు|पड़ोसी गाँव'))+hint(t('Add only routes checked locally. Providers choose their own subset.|స్థానికంగా చూసిన దారులే చేర్చండి.|केवल जाँचे हुए रास्ते जोड़ें।'))+
 box(d.places.filter(o=>o.id!==p.id&&!o.requested).map(o=>btn('link',label(o.id)+(p.links.includes(o.id)?' ✓':' ＋'),p.links.includes(o.id)?'on':'',o.id)).join(''),'row')+
 h(T('all'))+hint(t('Green services are enabled when the area is open.|పచ్చ రంగు సేవలు గ్రామం ప్రారంభమైతే అందుబాటులో ఉంటాయి.|इलाका खुलने पर हरी सेवाएँ चालू होंगी।'))+
 box(GS.catalogue.map(s=>btn('switch',sname(s.id)+(p.blocked.includes(s.id)?' ＋':' ✓'),p.blocked.includes(s.id)?'':'on',s.id)).join(''),'grid')+
 h(t(groups.health[0]))+hint(t('Reconfirm ASHA consent every 90 days.|ప్రతి 90 రోజులకు ఆశా అనుమతి తీసుకోండి.|हर 90 दिन आशा की सहमति दोबारा लें।'))+contactForm(p,'asha')+contactForm(p,'phc')
}

async function run(fn){
 if(netBusy)return
 netBusy=true
 const busyTimer=setTimeout(()=>document.querySelector('main')?.setAttribute('aria-busy','true'),240)
 try{await fn()}catch(err){if(err.message==='locked'){expireAccount();return}if(server&&['stale','busy','price'].includes(err.message)){try{await api('session');render()}catch{}}
 toast(t(errors[err.message]||errors.invalid));if(!errors[err.message]&&err.name!=='Error')console.error(err)}
 finally{clearTimeout(busyTimer);document.querySelector('main')?.removeAttribute('aria-busy');netBusy=false}
}
const updateJob=async(op,args={})=>{const j=job(current);await change({op,id:j.id,rev:j.rev,...args});navigate('job')}

function preserveBook(){book={name:val('person'),phone:val('phone'),other:checked('other'),consent:checked('consent'),note:val('note'),method:val('method')}}
function ask(msg){return window.confirm(t(msg||'Are you sure?|ఖచ్చితమేనా?|क्या आप सुनिश्चित हैं?'))}
async function action(k,x){
 if(screen==='detail')keepScope();const p=d&&area(aId),j=d&&job(current)
 switch(k){

 case 'allRoutes':document.querySelectorAll('#routeList input[type=checkbox]').forEach(x=>x.checked=true);return
 case 'refresh':if(screen==='detail')keepScope();if(screen==='checkout')preserveBook();if(screen==='address')keepPlace();await api('sync');render();return toast(T('refresh')+' ✓')
 case 'go':if(customer&&x==='jobs'&&!me.signedIn)return gate('jobs');if(x==='home'){placing=false;replacing=''}return navigate(x)
 case 'back':return fieldBack()

 case 'location':placing=screen==='checkout';if(placing)preserveBook();return navigate('location')
 case 'manual':placeDraft={};nearby=[];return navigate('address')
 case 'pickArea':{const p=area(x);placeDraft={...p,area:p.id,approx:GS.point(p)};nearby=[];return navigate('address')}
 case 'pick':placeDraft={...results[+x],approx:GS.point(results[+x])||results[+x].approx};nearby=[];return navigate('address')
 case 'near':{const o=nearby[+x];keepPlace();Object.assign(placeDraft,{name:o.name,mandal:o.mandal,pin:o.pin,area:o.area||''});return render()}
 case 'gps':return gps()
 case 'edit':placeDraft={...saved[+x]};nearby=[];return navigate('address')
 case 'saved':return useAddress(saved[+x])
 case 'forget':if(ask()){saved=saved.filter(z=>z.key!==x);save(key(),saved);active=saved[0];resetBasket();navigate('location')}return
 case 'interest':return saveRequest(x==='remove')
 case 'reviewRequest':return openedRequest(d.interest[+x])
 case 'withdrawRequest':{
  const r=d.interest[+x]
  await change({op:'interest',area:r.area,service:r.service,active:false});return render()
 }
 case 'availableSlot':{const [day,at]=x.split('/');date=day;hour=+at;return render()}
 case 'requestArea':{if(!me.signedIn)return gate('home');const q=await change({op:'requestArea',name:tIndex(active.name),mandal:active.mandal,pin:active.pin});active.area=q;save(key(),saved);return render()}
 case 'map':keepPlace();mapPoint=placeDraft.point||placeDraft.approx||[22.35,78.7];zoom=placeDraft.point?17:placeDraft.approx?12:4;return navigate('map')
 case 'clearPoint':keepPlace();delete placeDraft.point;return render()
 case 'zoom':zoom=Math.min(19,Math.max(3,zoom+Number(x)));return render()
 case 'group':if(['health','guide'].includes(x))return navigate(x);folder=x;return navigate('catalog')
 case 'mic':return mic()
 case 'service':speech='';return openService(x)
 case 'qty':qty=Math.max(1,Math.min(GS.item(service).max,qty+Number(x)));return render()
 case 'date':if(cart.length&&!replacing&&date!==x&&!ask('Move all cart items to this date?|అన్నీ ఈ తేదీకి మార్చాలా?|सभी सेवाओं की तारीख बदलें?'))return;needsDay=false;date=x;return render()
 case 'hour':hour=Number(x);return render()
 case 'provider':pid=x;return render()
 case 'listen':{let l=listing(pid);return play('device',[l.name,sname(service),qty,unit(service),fmt(date),time(hour),money(l.price*qty)].join(' '))}
 case 'reminder':return play('device',t('Check details before booking.|బుక్ చేసే ముందు వివరాలు చూడండి.|बुक करने से पहले विवरण जाँचें।'))
 case 'add':{const l=listing(pid);if(!l)throw Error('stale');const z={service,qty,hour,provider:pid,total:l.price*qty}
 if(replacing){current=replacing;await updateJob('replace',{...z,date});replacing='';return}
 if(cart.length>=8||cart.some(v=>v.provider===pid&&v.hour===hour))throw Error('duplicate')
 return addLine(z)}
 case 'drop':if(cart.some(l=>l.bundle))cart=[];else cart.splice(+x,1);return render()
 case 'adjustCart':return adjustCart(x)
 case 'order':return placeOrder(x)
 case 'job':current=x;return navigate('job')
 case 'workerChoice':return updateJob('workerChoice',{accept:x==='yes'})
 case 'selfAssign':return updateJob('assign',{self:true})
 case 'revokeCode':return updateJob('revokeCode')
 case 'jobAction':{
  if(['decline','cancel','finish','agree'].includes(x)&&!ask())return
  const mate=j.farmMate&&job(j.farmMate)
  const pair=mate&&['accept','decline','cancel','agree'].includes(x)&&GS.beforeStart(j)&&GS.beforeStart(mate)
  return updateJob(x,pair?{mate:mate.id,mateRev:mate.rev,total:j.total+mate.total}:{total:j.total})
 }
 case 'reschedule':return openService(j.service,j.qty,j.id)
 case 'again':if(!active)return navigate('location');return openService(j.service,j.qty)
 case 'rate':return updateJob('rate',{stars:+x})
 case 'readBrief':return speakText($('brief').textContent)
 case 'join':return navigate('signup')
 case 'editRoster':editor.id=x;return navigate('roster')
 case 'pause':await change({op:'availability',id:x,active:!listing(x).active});return render()
 case 'suspend':case 'reject':case 'approve':
  if(k==='approve'&&!checked('verify'+x))return toast(ad('verify')+'?')
  if(k!=='approve'&&!ask())return
  await change({op:'verify',id:x,status:({approve:'approved',suspend:'suspended',reject:'rejected'})[k],checked:checked('verify'+x)});return render()
 case 'zone':aId=x;return navigate('zone')
 case 'toggleZone':if(p.open&&!ask())return;await change({op:'place',id:aId,open:!p.open});return render()
 case 'link':await change({op:'link',id:aId,other:x,active:!p.links.includes(x)});return render()
 case 'switch':await change({op:'switch',id:aId,service:x,active:p.blocked.includes(x)});return render()
 case 'deleteHealth':if(ask()){await change({op:'health',id:aId,kind:x,phone:''});render()}return
 default:return extra(k,x)
 }
}
async function submit(k,x){
 const j=d&&job(current)
 switch(k){
 case 'requestBase':await change({op:'requestArea',name:val('baseName'),mandal:val('baseMandal'),pin:val('basePin')});navigate('listings');return toast(t('Village request saved|గ్రామ అభ్యర్థన పంపాం|गाँव का अनुरोध भेजा गया'))
 case 'centre':await change({op:'centre',id:x,checked:checked('checkedCentre'),lat:Number(val('centreLat')),lon:Number(val('centreLon'))});render();return toast(T('save')+' ✓')
 case 'issueCode':return updateJob('issueCode',{inspected:checked('inspected')})
 case 'verifyCode':return checkCompletion()
 case 'assign':return updateJob('assign',{name:val('workerName'),consent:checked('workerConsent')})
 case 'settings':return saveConfig()
 case 'account':return signIn()
 case 'resetOwner':return saveOwnerPassword()
 case 'guideAsk':return guideAsk()
 case 'smartSearch':return smartSearch(val('find'))
 case 'stock':await change({op:'stock',id:x,stock:Number(val('stock'+x))});return render()
 case 'chat':return updateJob('message',{text:val('chatText')})

 case 'address':{keepPlace();const p=align(placeDraft)
 const o={name:p?.name||placeDraft.name,tag:placeDraft.tag,other:placeDraft.other,mandal:p?.mandal||placeDraft.mandal,pin:placeDraft.pin,area:p?.id||'',landmark:placeDraft.landmark,key:placeDraft.key||String(Date.now()),point:placeDraft.point}
 if(/[<>|\n]/.test([o.landmark,placeDraft.name,o.mandal].join('')))throw Error('invalid')
 return useAddress(o)}
 case 'map':placeDraft.point=[+val('lat'),+val('lon')];return navigate('address')
 case 'checkout':preserveBook();if(book.other&&!book.consent)throw Error('consent');return navigate('review')
 case 'provider':{
 const l={...(val('radius')!==''?{radius:Number(val('radius'))}:{}),price:+val('price'),off:GS.getDays().filter(x=>checked('off'+x)),areas:d.places.filter(q=>checked('a_'+q.id)).map(q=>q.id),slots:GS.times.filter(n=>checked('t_'+n)),opt:checked('opt')}
 if(!l.areas.length||!l.slots.length)throw Error('range')
 await change(screen==='roster'?{op:'roster',id:editor.id,...l}:{op:'apply',name:val('providerName'),phone:val('providerPhone'),exp:+val('years'),price:+val('price'),service:val('svc'),base:val('base'),trained:checked('trained'),...l});editor.filter='';return navigate('listings')}
 case 'health':await change({op:'health',id:aId,kind:x,name:val(x+'Name'),phone:val(x+'Phone'),checked:checked(x+'OK')});render();return toast(T('save')+' ✓')
 case 'newPlace':aId=await change({op:'addArea',name:val('village'),pin:val('pin'),mandal:val('mandal')});return navigate('zone')
 case 'counter':return updateJob('counter',{terms:val('terms'),total:+val('total'),hour:+val('counterTime')})
 case 'paidByUser':return updateJob('paidByUser',{ref:val('payRef')})
 case 'release':case 'verifyFunds':return updateJob(k,{ref:val('payout'),checked:checked('checked')})
 case 'issue':return updateJob('issue',{reason:val('reason')})
 case 'resolve':return updateJob('resolve',{reason:val('resolution'),cancel:checked('cancelHold')})
 case 'assisted':{await api('call',{id:j.id,rev:j.rev,consent:checked('callOK'),lang:langCodes[lang]});return toast(t('Call requested. Connection unconfirmed.|కాల్ కోరారు. కలిసిందో తెలియదు.|कॉल का अनुरोध भेजा। कनेक्शन की पुष्टि बाकी।'))}
 }
}
document.addEventListener('click',ev=>{const b=ev.target.closest('[data-act]');if(b)invokeTool(b,b.dataset.act,()=>action(b.dataset.act,b.dataset.arg))})
document.addEventListener('submit',ev=>{ev.preventDefault();let b=ev.target;invokeTool(b,b.dataset.submit,()=>submit(b.dataset.submit,b.dataset.arg))})
document.addEventListener('input',ev=>{let el=ev.target
 if(el.id==='workOtp'){
  el.value=GS.digits(el.value).replace(/\D/g,'').slice(0,6)
  el.removeAttribute('aria-invalid');$('codeError').textContent=''
 }
 if(el.id==='accountPhone'){
  const local=GS.mobileNumber(el.value)
  if(local&&el.value!==local)el.value=local
  el.removeAttribute('aria-invalid')
  if($('authNote')?.textContent===t(authError.mobile))showAuthNote('')
 }
 if(el.id==='radius')updateRoutes(true)
 if(el.id==='pin'||el.id==='basePin')el.value=GS.digits(el.value)
 if(el.id==='guideFind'){guideSearch=el.value;$('paths').innerHTML=guideCards()}
 if(el.id==='lookup')searchPlaces(el.value)
 if(el.id==='find'){if($('planStatus'))$('planStatus').textContent='';let q=val('find');$('matches').hidden=!q;const rows=searchSvc(q)
 $('matches').innerHTML=(/doctor|asha|health|ఆశా|వైద్య|डॉक्टर|आशा/i.test(q)?go('health',T('health')):'')+(rows.length&&q?catalogueList(rows):btn('group',T('all'),'','all'))}
})
document.addEventListener('change',ev=>{
 let el=ev.target
 if(el.id==='consult'){consult=el.value==='ask';return render()}
 if(el.id==='delivery'){delivery=el.value;return render()}
 if(el.id==='listService'){editor.filter=el.value;return render()}
 if(el.dataset.guide)save('guide'+el.id,el.checked)
 if(el.id==='lang'){
  cancelAudio?.()
  const fields=['accountPhone','accountEmail','question','intent','find','lookup'].filter(id=>$(id)).map(id=>[id,$(id).value])
  if(screen==='detail')keepScope()
  keepPlace();if(screen==='checkout')preserveBook()
  lang=+el.value;save('lang',lang);render()
  for(const [id,value] of fields)if($(id)){
   $(id).value=value
   if(value&&(id==='find'||id==='lookup'))$(id).dispatchEvent(new Event('input',{bubbles:true}))
  }
 }
 if(el.id==='other'&&$('agreeWrap')){$('agreeWrap').hidden=!el.checked;$('consent').checked=false}
 if(el.id==='svc'||el.id==='base'){let s=GS.item(val('svc'));$('ranges').innerHTML=rangeChecks({base:val('base'),service:s.id});if(el.id==='svc'){$('price').value=s.rate;$('unit').textContent=unit(s.id)}}
})

