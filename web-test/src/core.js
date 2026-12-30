'use strict';
// Marketplace rules run on the server. Clients reuse them to preview availability.
const GS=(()=>{
const catalogue=[
['tractor','farm',1200,'acre',5,'Tractor ploughing|ట్రాక్టర్ దుక్కి|ट्रैक्टर जुताई','One pass with operator. Confirm soil and access first.|డ్రైవర్‌తో ఒకసారి దుక్కి. పొలం దారి చూసుకోండి.|चालक के साथ एक बार जुताई। खेत का रास्ता जाँचें।'],
['harvester','farm',2000,'acre',6,'Harvester|కోత యంత్రం|हार्वेस्टर','Machine and operator. Grain transport extra.|యంత్రం, డ్రైవర్. రవాణా వేరు.|मशीन और चालक। ढुलाई अलग।'],
['workers','farm',500,'person',10,'Farm workers|వ్యవసాయ కూలీలు|खेत मज़दूर','Per worker for one day. Agree on breaks and the task.|ఒక్కరికి ఒక రోజు. పని, విరామం మాట్లాడుకోండి.|एक मज़दूर का एक दिन। काम और विराम तय करें।'],
['sow','farm',650,'acre',5,'Seed sowing|విత్తనాలు విత్తడం|बुआई','Labour only. Supply your own seed.|కూలీ మాత్రమే. విత్తనాలు మీవి.|केवल श्रम। बीज आपके।'],
['weed','farm',480,'person',8,'Weeding|కలుపు తీత|निराई','Hand weeding for a day.|రోజు చేతితో కలుపు తీత.|एक दिन हाथ से निराई।'],
['drip','farm',350,'hour',4,'Drip irrigation repair|డ్రిప్ మరమ్మతు|ड्रिप मरम्मत'],
['pump','farm',400,'hour',5,'Pump repair|మోటారు మరమ్మతు|पंप मरम्मत'],
['goods','farm',700,'trip',2,'Produce transport|పంట రవాణా|फ़सल ढुलाई','Local goods trip. Confirm load and drop point first.|స్థానిక సరుకు రవాణా. బరువు, గమ్యం మాట్లాడుకోండి.|स्थानीय माल ढुलाई। वजन और जगह तय करें।'],
['helper','home',150,'hour',6,'House help|ఇంటి పని|घरेलू मदद','Sweeping, dishes or mopping. Supplies at home.|ఊడవడం, పాత్రలు లేదా తుడవడం. సామగ్రి మీది.|झाड़ू, बर्तन या पोछा। सामान आपका।'],
['bath','home',350,'room',4,'Bathroom cleaning|బాత్రూమ్ శుభ్రత|बाथरूम सफाई','Floor, sink and toilet for one bathroom.|ఒక బాత్రూమ్ నేల, సింక్, టాయిలెట్.|एक बाथरूम का फ़र्श, सिंक और टॉयलेट।'],
['cook','home',200,'hour',4,'Cooking help|వంట సహాయం|खाना बनाना','Meal preparation using your ingredients.|మీ సరుకులతో వంట.|आपकी सामग्री से खाना।'],
['laundry','home',160,'hour',4,'Laundry & ironing|బట్టలు, ఇస్త్రీ|धुलाई और इस्त्री'],
['deep','home',550,'room',5,'Deep cleaning|గది శుభ్రత|गहरी सफाई'],
['garden','home',220,'hour',4,'Garden care|తోట పని|बागवानी'],
['plumber','repair',250,'hour',5,'Plumber|ప్లంబర్|प्लंबर'],
['electrician','repair',350,'hour',4,'Electrician|ఎలక్ట్రీషియన్|बिजली मिस्त्री'],
['carpenter','repair',300,'hour',5,'Carpenter|వడ్రంగి|बढ़ई'],
['appliance','repair',300,'visit',1,'Appliance check|గృహ పరికరాల తనిఖీ|उपकरण जाँच'],
['bike','repair',200,'visit',1,'Bike repair|బైక్ మరమ్మతు|बाइक मरम्मत'],
['tailor','local',150,'piece',20,'School uniforms|స్కూల్ యూనిఫారం|स्कूल यूनिफ़ॉर्म','Stitching per uniform. Bring fabric and measurements.|కుట్టు కూలీ. గుడ్డ, కొలతలు తీసుకురండి.|सिलाई का दाम। कपड़ा और नाप लाएँ।'],
['stitch','local',120,'piece',10,'Clothing alterations|బట్టల మార్పులు|कपड़े की फिटिंग'],
['tutor','local',250,'hour',2,'Study support|చదువు సహాయం|पढ़ाई में मदद','Study session with a parent present.|తల్లిదండ్రుల సమక్షంలో చదువు.|अभिभावक की मौजूदगी में पढ़ाई।'],
['digital','local',100,'visit',1,'Phone setup|ఫోన్ సెటప్|फ़ोन सेटअप','Basic settings only. Never share PINs or OTPs.|సెట్టింగ్‌లు మాత్రమే. పిన్, ఓటీపీ చెప్పవద్దు.|केवल सेटिंग। पिन या ओटीपी न दें।'],
['cycle','repair',100,'visit',1,'Cycle repair|సైకిల్ మరమ్మతు|साइकिल मरम्मत'],
['mason','build',900,'person',8,'Mason for house construction|ఇంటి మేస్త్రీ|राजमिस्त्री'],
['labour','build',550,'person',10,'Construction workers|నిర్మాణ కూలీలు|निर्माण मज़दूर'],
['tiles','build',350,'visit',1,'Floor and wall tile fitting|టైల్స్ అమరిక|टाइल लगवाना'],
['tap','build',250,'piece',6,'Bathroom tap fitting|బాత్‌రూమ్ కుళాయి|बाथरूम नल'],
['pipe','build',400,'visit',1,'New plumbing lines|కొత్త నీటి పైపులు|नई पाइप लाइन'],
['wiring','build',450,'visit',1,'House wiring survey|ఇంటి వైరింగ్ పరిశీలన|घर की वायरिंग जाँच'],
['wirefit','build',300,'hour',6,'Electrical wiring installation|విద్యుత్ వైరింగ్|बिजली की वायरिंग'],
['paint','build',800,'person',6,'House painting|ఇంటి రంగులు|घर की पुताई'],
['solar','solar',350,'visit',1,'Solar rooftop estimate|సోలార్ అంచనా|सोलर छत का अनुमान'],
['solarfit','solar',650,'visit',1,'Solar installation service|సోలార్ అమరిక|सोलर लगवाना'],
['solarpump','solar',500,'visit',1,'Solar pump service|సోలార్ పంపు సేవ|सोलर पंप सेवा'],
['vermi','shop',320,'bag',30,'Vermicompost fertilizer|వర్మీ కంపోస్ట్ ఎరువు|केंचुआ खाद','25 kg bag. Collect at the shop or add tractor delivery.|25 కిలోల సంచి. దుకాణం లేదా ట్రాక్టర్ రవాణా.|25 किलो की बोरी। दुकान से लें या ट्रैक्टर जोड़ें।'],
['compost','shop',240,'bag',30,'Organic compost fertilizer|సేంద్రియ ఎరువు|जैविक खाद','25 kg bag. Ask the shop about its source.|25 కిలోల సంచి. వివరాలు అడగండి.|25 किलो की बोरी। स्रोत की जाँच करें।'],
['haul','farm',650,'trip',3,'Tractor trolley transport|ట్రాక్టర్ ట్రాలీ రవాణా|ट्रैक्टर ट्रॉली ढुलाई','Confirm load and pickup point.|లోడు, స్థలం నిర్ధారించండి.|वज़न और जगह की पुष्टि करें।']
].map(([id,group,rate,unit,max,title,scope])=>({id,group,rate,unit,max,title,scope:scope||'Labour only. Approve materials separately.|కూలీ మాత్రమే. సామగ్రికి వేరుగా అంగీకరించండి.|केवल श्रम। सामान की कीमत अलग से तय करें।'}))
const item=id=>catalogue.find(s=>s.id===id), by=(list,id)=>list.find(r=>r.id===id)
const units={bag:'25 kg bag|25 కిలోల సంచి|25 किलो बोरी',acre:'acre|ఎకరం|एकड़',person:'worker-day|ఒక్కరికి ఒక రోజు|मज़दूर-दिन',hour:'hour|గంట|घंटा',visit:'visit|సందర్శన|विज़िट',piece:'piece|ఒక్కటి|नग',trip:'trip|ట్రిప్|फेरा',room:'room|గది|कमरा'}
const times=[7,9,11,14,16],day=n=>new Date(Date.now()+19800000+n*86400000).toISOString().slice(0,10)
const getDays=()=>Array.from({length:8},(_,i)=>day(i))
const money=n=>'₹'+Number(n).toLocaleString('en-IN')
const places=[
 ['wana','Wanaparthy|వనపర్తి|वनपर्ती','Wanaparthy'],
 ['gop','Gopalpet|గోపాల్‌పేట|गोपालपेट','Gopalpet'],
 ['nag','Nagapoor|నాగాపూర్|नागापूर','Gopalpet'],
 ['edu','Edutla|ఏదుట్ల|एदुटला','Gopalpet'],
 ['peb','Pebbair|పెబ్బేరు|पेब्बेर','Pebbair'],
 ['kot','Kothakota|కొత్తకోట|कोत्तकोटा','Kothakota'],
 ['app','Apparala|అప్పరాల|अप्पराला','Kothakota'],
 ['kad','Kadukuntla|కడుకుంట్ల|कडुकुंटला','Wanaparthy']
]
const intents=[
 ['haul',/trolley|cargo|fertili[sz]er.{0,20}transport|transport.{0,20}fertili[sz]er|ట్రాలీ|ట్రాలి|సరుకు రవాణా|ट्रॉली|ढुलाई/i],
 ['tractor',/tractor|plough|plow|ట్రాక్ట|దుక్కి|ट्रैक्टर|जुताई/i],
 ['harvester',/harvest|కోత|हार्वेस्ट|फसल काट/i],
 ['workers',/farm (?:workers?|labou?r)|కూలీలు|खेत मज़दूर/i],
 ['helper',/maid|house help|sweep|పని మనిషి|ఇంటి పని|झाड़ू|घरेलू/i],
 ['tailor',/tailor|uniform|యూనిఫా|కుట్టు|सिलाई|यूनिफ/i],
 ['plumber',/plumb|ప్లంబ|प्लंब/i],['electrician',/electrician|ఎలక్ట్రీషియన్|इलेक्ट्रीशियन/i],
 ['cook',/cook|వంట|खाना बन/i],['solar',/solar|సౌర|सोलर/i],['tiles',/tiles|టైల్స్|टाइल/i]
]
function fallback(text){return intents.find(([,re])=>re.test(text))?.[0]||''}
function initial(){
 const pins={wana:'509103',gop:'509206',nag:'509235',edu:'509206',peb:'509104',kot:'509381',app:'509110',kad:'509381'}
 return {rev:1,seq:100,places:places.map(([id,name,mandal])=>({id,name,mandal,pin:pins[id],open:true,blocked:[],links:[],phc:'',phone:''})),listings:[],jobs:[],events:[]}
}
// Approximate settlement centres, never customer addresses. See ops/OPERATIONS.md.
const centres={kad:[16.3098,77.9734],wana:[16.3618,78.0611],gop:[16.3966,78.149],edu:[16.35781,78.17431],kot:[16.377589,77.939554],peb:[16.2167,77.9833],app:[16.29394,77.89663],nag:[16.37,78.30]}
const aliases={wana:'Wanaparthi|Vanaparthy|Vanaparthi|Wanaparty|वनपर्थी|वानापर्थी|వనపర్థి',gop:'Gopalpeta|Gopal Pet',edu:'Yedutla',peb:'Pebber|Pebbair',nag:'Nagapur',kot:'Kotta Kota'}
const digits=s=>String(s||'').replace(/[०-९౦-౯]/g,v=>String(v.charCodeAt(0)-(v<'౦'?2406:3174)))
function mobileNumber(value){
 if(typeof value!=='string'||value.length>40)return ''
 const n=digits(value.normalize('NFKC')).replace(/[\s().-]/g,'').replace(/^(?:\+91|0091|91|0)(?=\d{10}$)/,'')
 return /^[6-9]\d{9}$/.test(n)?n:''
}
const norm=s=>digits(s).normalize('NFKC').toLowerCase().split('|')[0].replace(/\s*\([^)]*\)\s*$|\s+[hbs]\.?\s*o\.?\s*$/g,'').replace(/[^\p{L}\p{M}\p{N}]/gu,'')
const names=p=>(p.name+'|'+(aliases[p.id]||'')).split('|').map(norm).filter(Boolean)
function resolve(d,x){
 const name=norm(x.name),pin=digits(x.pin).trim()
 if(!name||!/^[1-9]\d{5}$/.test(pin))return
 const options=d.places.filter(p=>p.pin===pin&&names(p).includes(name))
 return options.find(p=>p.id===x.area&&p.open)||options.find(p=>p.open)||options.find(p=>p.id===x.area)||options[0]
}
function point(p){return p?.centre||centres[p?.id]}
function distance(a,b){
 if(!a||!b)return null
 const r=Math.PI/180,half=(x,y)=>Math.sin((x-y)*r/2)**2
 return 12742*Math.asin(Math.sqrt(Math.min(1,half(a[0],b[0])+Math.cos(a[0]*r)*Math.cos(b[0]*r)*half(a[1],b[1]))))
}
function nearby(d,l){
 const base=by(d.places,l.base)
 if(!base||!enabled(d,l.base,l.service))return []
 return d.places.filter(p=>!p.requested&&enabled(d,p.id,l.service)).map(p=>({id:p.id,km:p.id===l.base?0:distance(point(base),point(p))}))
 .filter(x=>x.km!=null&&x.km<=l.radius).sort((a,b)=>a.km-b.km||a.id.localeCompare(b.id))
}
function allowed(d,l){
 if(l.radius!=null)return nearby(d,l).map(x=>x.id)
 let p=by(d.places,l.base); if(!p)return []
 let near=[p.id,...p.links]
 if(['tractor','harvester','goods','haul'].includes(l.service))near.push(...p.links.reduce((a,k)=>{const next=by(d.places,k);return a.concat(next&&next.open?next.links:[])},[]))
 return [...new Set(near)]
}
const enabled=(d,id,s)=>{const v=by(d.places,id);return !!v&&v.open&&!v.blocked.includes(s)}
const busy=['enquiry','quoted','requested','changed','confirmed','travelling','working','review']
const blocking=j=>busy.includes(j.state==='hold'?j.held:j.state)
const activeContact=['confirmed','travelling','working','review','due','sent','funded']
const slotTime=(date,hour)=>Date.parse(date+'T'+String(hour).padStart(2,'0')+':00:00+05:30')
const duration=(s,q)=>s.unit==='person'?8:s.unit==='hour'||s.unit==='acre'?q:s.unit==='room'?2*q:s.unit==='trip'?2*q:2
function requestable(svc,date,h,qty){
 const s=item(svc)
 return !!s&&Number.isInteger(qty)&&qty>=1&&qty<=s.max&&times.includes(h)&&h+duration(s,qty)<=20&&
  getDays().includes(date)&&slotTime(date,h)>Date.now()
}
function eligible(d,l,area,svc,date,h,qty,ignore,owner,mateId){
 if(!l||l.stock!=null&&l.stock<qty&&!ignore||l.owner===owner||!l.active||l.status!=='approved'||!l.slots.includes(h)||l.service!==svc||
  !enabled(d,area,svc)||!enabled(d,l.base,svc)||!l.areas.includes(area)||!allowed(d,l).includes(area))return false
 const until=h+duration(item(svc),qty)
 if(until>20||slotTime(date,h)<=Date.now()||(l.off||[]).includes(date))return false
 return !(d.blocks||d.jobs).some(j=>j.id!==ignore&&(!mateId||j.id!==mateId)&&j.worker===l.owner&&blocking(j)&&j.date===date&&j.hour<until&&j.end>h)
}
// One provider can offer a tractor with a crew at the same site and start.
// This is a single decision. Never infer extra capacity from listing names.
function farmPair(d,lines){
 if(lines.length!==2)return false
 const [a,b]=lines
 if(!a||!b||a.bundle||b.bundle||a.hour!==b.hour||
    !((a.service==='tractor'&&b.service==='workers')||(a.service==='workers'&&b.service==='tractor')))return false
 const x=by(d.listings,a.provider),y=by(d.listings,b.provider)
 return !!x?.owner&&x.owner===y?.owner&&x.service===a.service&&y.service===b.service
}
const beforeStart=j=>['enquiry','quoted','requested','confirmed','travelling'].includes(j.state)
function cartIssue(d,lines,area,date,owner){
 const together=farmPair(d,lines)
 for(const [i,x] of lines.entries()){
  const l=by(d.listings,x.provider)
  if(!requestable(x.service,date,x.hour,x.qty)||!eligible(d,l,area,x.service,date,x.hour,x.qty,null,owner))return {i,reason:'slot'}
  if(l.price*x.qty!==x.total)return {i,reason:'price'}
  if(together)continue
  for(let k=0;k<i;k++){
   const y=lines[k]
   if(l.owner===by(d.listings,y.provider).owner&&y.hour<x.hour+duration(item(x.service),x.qty)&&x.hour<y.hour+duration(item(y.service),y.qty))return {i,k,reason:'overlap'}
  }
 }
}
function options(d,a,s,date,h,q,ignore,owner){
 return d.listings.filter(l=>eligible(d,l,a,s,date,h,q,ignore,owner)).sort((x,y)=>x.price-y.price||Number(y.base===a)-Number(x.base===a))
}
function need(v,code='invalid'){if(!v)throw Error(code)}
const phoneRE=/^[6-9]\d{9}$/
function str(x,min=1,max=70){need(typeof x==='string'&&x.trim().length>=min&&x.trim().length<=max&&!/[<>|\x00-\x1f]/.test(x));return x.trim()}
function int(n,lo,hi){need(Number.isSafeInteger(n)&&n>=lo&&n<=hi);return n}
const safeText=s=>!/(?:[0-9०-९౦-౯][\s.()+_-]*){8}|@|https?:|www[.]/i.test(s)
function main(d,u,c,makeCode){
 need(u&&u.id&&c&&typeof c.op==='string')
 const admin=u.admin===true,op=c.op,place=id=>by(d.places,id),ls=d.listings,now=Date.now(),uid=u.id
 const event=(id,what)=>d.events.push({id,what,at:now,actor:uid})
 function stamp(j,to){j.state=to;j.rev=(j.rev||0)+1;j.log.push({state:to,at:now});event(j.id,to)}
 if(op==='stock'){
  const l=by(ls,c.id);need(l&&l.owner===uid&&l.stock!=null,'forbidden')
  l.stock=int(c.stock,0,5000);event(l.id,op);return l.id
 }
 if(op==='apply'){
  need(safeText(c.name),'private')
  need(item(c.service)&&place(c.base)&&!place(c.base).requested&&c.trained===true&&phoneRE.test(c.phone)&&typeof c.phone==='string')
  need(!ls.some(l=>l.owner===uid&&l.service===c.service&&l.status!=='rejected'),'duplicate')
  const l={id:'P'+(++d.seq),owner:uid,service:c.service,base:c.base,name:str(c.name,2,40),phone:c.phone,price:int(c.price,1,50000),exp:int(c.exp,0,80),status:'pending',active:false,opt:c.opt===true}
  if(item(c.service).group==='shop')l.stock=0
  setArea(l,c);ls.unshift(l);event(l.id,'applied');return l.id
 }
 function setArea(l,c){
  if(c.radius!=null)l.radius=int(c.radius,0,200)
  const candidates=new Set(allowed(d,l))
  need(Array.isArray(c.areas)&&c.areas.length>0&&c.areas.length<=d.places.length&&c.areas.every(v=>candidates.has(v)&&enabled(d,v,l.service)&&!place(v).requested),'range')
  need(Array.isArray(c.slots)&&c.slots.length>0&&c.slots.every(h=>times.includes(h)))
  if(c.off!=null){need(Array.isArray(c.off)&&c.off.every(s=>getDays().includes(s)));l.off=[...new Set(c.off)]}
  l.areas=[...new Set(c.areas)];l.slots=[...new Set(c.slots)]
 }
 if(['roster','verify','availability'].includes(op)){
  const l=by(ls,c.id);need(l)
  if(op==='verify'){
   need(admin,'forbidden');need(['approved','suspended','rejected'].includes(c.status))
   need(c.status!=='approved'||c.checked===true,'verify')
   need(c.status!=='rejected'||l.status==='pending')
   l.status=c.status;l.active=l.status==='approved';l.reviewedAt=now
  }else{
   need(l.owner===uid,'forbidden')
   if(op==='roster'){setArea(l,c);l.opt=c.opt===true;if(c.price!=null)l.price=int(c.price,1,50000)}
   else{need(l.status==='approved');l.active=c.active===true}
  }
  event(l.id,op==='verify'?c.status:op);return l.id
 }
 if(op==='requestArea'){
  let name=str(c.name,2,65),mandal=str(c.mandal,2,65),pin=str(c.pin,6,6)
  need(/^[1-9]\d{5}$/.test(pin))
  let old=resolve(d,{pin,name})
  if(old){if(old.requested&&old.creator!==uid){old.requesters=old.requesters||[];if(!old.requesters.includes(uid))old.requesters.push(uid)}return old.id}
  need(d.places.filter(p=>p.creator===uid&&!p.open).length<10,'limit')
  const p={id:'V'+(++d.seq),name,mandal,pin,creator:uid,requested:true,open:false,links:[],blocked:[],phc:'',phone:''}
  d.places.push(p);event(p.id,op);return p.id
 }
 if(['centre','place','switch','link','health','addArea'].includes(op)){
  need(admin,'forbidden')
  if(op==='addArea'){
   let name=str(c.name,2,65),mandal=str(c.mandal,2,65),pin=str(c.pin,6,6);need(/^[1-9]\d{5}$/.test(pin))
   need(!resolve(d,{pin,name}),'duplicate')
   const p={id:'V'+(++d.seq),name,mandal,pin,open:false,links:[],blocked:[],phc:'',phone:''}
   d.places.push(p);event(p.id,op);return p.id
  }
  let p=place(c.id);need(p)
  if(op==='centre'){
   need(c.checked===true&&[c.lat,c.lon].every(Number.isFinite)&&c.lat>=6&&c.lat<=38&&c.lon>=68&&c.lon<=98,'verify')
   p.centre=[c.lat,c.lon];p.locatedAt=now
  }
  if(op==='place'){p.open=c.open===true;if(p.open)p.requested=false}
  if(op==='switch'){need(item(c.service));p.blocked=p.blocked.filter(s=>s!==c.service);if(!c.active)p.blocked.push(c.service)}
  if(op==='link'){
   let b=place(c.other);need(b&&p.id!==b.id&&!p.requested&&!b.requested)
   for(let [a,z] of [[p,b],[b,p]]){a.links=a.links.filter(id=>id!==z.id);if(c.active===true)a.links.push(z.id)}
  }
  if(op==='health'){
   need(['asha','phc'].includes(c.kind))
   const num=c.kind==='asha'?'ashaPhone':'phone'
   if(c.phone){need(c.checked===true&&phoneRE.test(c.phone)&&typeof c.phone==='string','verify');p[c.kind]=str(c.name,2,45);p[num]=c.phone}
   else{p[c.kind]='';p[num]=''}
   if(c.kind==='asha')p.ashaUntil=now+90*86400000
   else{p.healthChecked=day(0);p.edited=true}
  }
  event(p.id,op);return p.id
 }
 if(op==='order'){
  need(Array.isArray(c.lines)&&c.lines.length>0&&c.lines.length<=8&&place(c.area)&&getDays().includes(c.date))
  let a=c.address;need(a&&!a.phone,'private')
  need([a.name,a.landmark,c.note].every(safeText),'private')
  const paired=c.lines.some(k=>k.bundle)
  const together=c.together===true
  if(together)need(farmPair(d,c.lines),'busy')
  if(paired){
   const [goods,truck]=c.lines,shop=by(ls,goods.provider),driver=truck&&by(ls,truck.provider)
   need(c.lines.length===2&&shop&&driver&&item(goods.service)?.group==='shop'&&truck.service==='haul'&&truck.bundle&&!goods.bundle&&truck.hour>goods.hour&&truck.qty===Math.ceil(goods.qty/10)&&driver.areas.includes(shop.base)&&allowed(d,driver).includes(shop.base),'load')
  }
  need(!a.other||a.consent===true,'consent')
  const address={name:str(a.name,2,40),landmark:str(a.landmark,3,120),other:!!a.other}
  if(a.point){need(Array.isArray(a.point)&&a.point.length===2&&a.point.every(Number.isFinite)&&Math.abs(a.point[0])<=85&&Math.abs(a.point[1])<=180);address.point=a.point}
  let cart='C'+(++d.seq),results=[]
  for(const line of c.lines){
   const l=by(ls,line.provider),s=item(line.service);need(s&&l)
   const q=int(line.qty,1,s.max),h=line.hour;need(times.includes(h))
   // Only the sibling created in this transaction may share the reservation.
   need(eligible(d,l,c.area,s.id,c.date,h,q,null,uid,together&&results[0]),'busy')
   need(line.total===q*l.price,'price')
   const j={id:'G'+(++d.seq),cart,customer:uid,worker:l.owner,provider:l.id,name:l.name,service:s.id,qty:q,hour:h,end:h+duration(s,q),date:c.date,area:c.area,address,total:q*l.price,log:[],previous:[],method:c.method==='cash'?'cash':'platform',note:str(c.note||'',0,120),created:now}
   j.scope=str(line.scope||'',0,240);need(safeText(j.scope),'private')
   j.bundle=paired;j.messages=[]
   if(s.group==='shop'){need(l.stock>=q,'load');l.stock-=q;j.pickupBase=l.base}
   if(paired&&s.id==='haul')j.pickupBase=by(ls,c.lines[0].provider).base
   stamp(j,c.consult?'enquiry':'requested');d.jobs.unshift(j);results.push(j.id)
  }
  if(together){
   const [a,b]=results.map(id=>by(d.jobs,id))
   a.farmMate=b.id;b.farmMate=a.id
  }
  return results
 }
 const j=by(d.jobs,c.id);need(j&&j.rev===c.rev,'stale')
 const owner=j.customer===uid,worker=j.worker===uid,prev=j.state,l=by(ls,j.provider)
 const check=(who,states)=>{need(who,'forbidden');need(states.includes(prev),'state')}
 const mate=j.farmMate&&by(d.jobs,j.farmMate)
 if(j.farmMate)need(mate&&mate.farmMate===j.id&&mate.cart===j.cart&&mate.worker===j.worker&&mate.customer===j.customer,'stale')
 const joint=mate&&beforeStart(j)&&beforeStart(mate)
 const recheck=()=>{
  for(const x of mate?[j,mate]:[j])need(eligible(d,by(ls,x.provider),x.area,x.service,x.date,x.hour,x.qty,x.id,x.customer,x.farmMate)&&x.date>=day(0)&&now<slotTime(x.date,x.hour),'busy')
 }
 function decide(state){
  if(mate){
   need(joint&&mate.state===prev&&c.mate===mate.id&&c.mateRev===mate.rev,'stale')
   stamp(mate,state)
  }
  stamp(j,state)
 }
 const change=(provider,h,date,total)=>{
  const n=by(ls,provider);need(n&&times.includes(h)&&getDays().includes(date)&&eligible(d,n,j.area,j.service,date,h,j.qty,j.id,j.customer),'busy')
  need(total===n.price*j.qty,'price')
  j.previous.unshift({name:j.name,total:j.total,date:j.date,hour:j.hour})
  delete j.assignment
  Object.assign(j,{name:n.name,worker:n.owner,provider:n.id,hour:h,end:h+duration(item(j.service),j.qty),date,total})
 }
 const twin=j.bundle&&d.jobs.find(x=>x.id!==j.id&&x.cart===j.cart)
 function cancelAll(){
  if(joint||c.mate)need(joint&&c.mate===mate.id&&c.mateRev===mate.rev,'stale')
  const pair=twin?[j,twin]:joint?[j,mate]:[j]
  need(pair.every(x=>['enquiry','quoted','requested','confirmed','changed','rematch','travelling'].includes(x.state)),'state')
  for(const x of pair){if(item(x.service).group==='shop')by(ls,x.provider).stock+=x.qty;stamp(x,'cancelled')}
 }
 switch(op){
 case 'assign':{
  check(worker,['confirmed']);need(l.status==='approved','forbidden')
  if(c.self===true){delete j.assignment;event(j.id,'selfAssigned')}
  else{
   const name=str(c.name,2,40).normalize('NFC')
   need(c.consent===true,'consent')
   need(/^[\p{L}][\p{L}\p{M} .'’\-]*$/u.test(name)&&safeText(name),'workerName')
   need(!mate?.assignment||norm(mate.assignment.name)!==norm(name),'sameWorker')
   j.assignment={name,status:'pending',at:now}
   event(j.id,'workerProposed')
  }
  j.rev++;break
 }
 case 'workerChoice':
  check(owner,['confirmed']);need(j.assignment?.status==='pending'&&typeof c.accept==='boolean','stale')
  j.assignment.status=c.accept?'accepted':'declined'
  j.assignment.decidedAt=now
  j.rev++;event(j.id,c.accept?'workerAccepted':'workerDeclined');break
 case 'message':
  check(worker||owner,['enquiry','quoted','requested','changed','confirmed','travelling','working','review'])
  need(safeText(c.text)&&l.status==='approved','private');need(j.messages.length<60,'limit')
  j.messages.push({from:worker?'provider':'customer',text:str(c.text,1,280),at:now});j.rev++;break
 case 'accept':check(worker,['requested','enquiry']);recheck();decide(prev==='enquiry'?'quoted':'confirmed');break
 case 'decline':check(worker,['enquiry','quoted','requested','confirmed','travelling','changed']);if(twin||mate||l.stock!=null){cancelAll();break}delete j.assignment;j.excluded=[...(j.excluded||[]),l.id];stamp(j,'rematch');break
 case 'replace':check(owner,['enquiry','quoted','rematch','confirmed','requested','changed']);need(!twin&&!mate&&l.stock==null,'load');j.messages=[];j.terms='';need(!(j.excluded||[]).includes(c.provider));change(c.provider,c.hour,c.date,c.total);stamp(j,'requested');break
 case 'counter':check(worker,['requested','enquiry']);need(!mate,'state');recheck();j.terms=str(c.terms||'',0,160);need(safeText(j.terms),'private')
   if(twin)need(j.service==='haul'?c.hour>twin.hour:c.hour<twin.hour,'load')
   need(times.includes(c.hour)&&eligible(d,l,j.area,j.service,j.date,c.hour,j.qty,j.id,j.customer),'busy')
   j.previous.unshift({name:j.name,total:j.total,date:j.date,hour:j.hour})
   j.total=int(c.total,1,50000*j.qty);j.hour=c.hour;j.end=c.hour+duration(item(j.service),j.qty);stamp(j,'changed');break
 case 'agree':check(owner,['changed','quoted']);recheck();need(c.total===j.total+(mate?mate.total:0),'price');decide('confirmed');break
 case 'cancel':need(owner,'forbidden');cancelAll();break
 case 'go':check(worker,['confirmed']);need(!j.assignment||j.assignment.status==='accepted','assignment');if(twin&&j.service==='haul')need(['review','due','sent','funded','paid'].includes(twin.state),'load');if(twin&&j.service!=='haul')need(twin.state==='confirmed','load');need(l.status==='approved');stamp(j,'travelling');break
 case 'start':check(worker,['travelling']);need(l.status==='approved');need(now>=slotTime(j.date,j.hour)-1800000,'early');j.startedAt=now;stamp(j,'working');break
 case 'finish':
  check(worker,['working'])
  j.finishedAt=now
  j.startedAt??=j.log.find(x=>x.state==='working')?.at
  stamp(j,'review');break
 case 'issueCode':
  check(owner,['review']);need(c.inspected===true&&typeof makeCode==='function','consent')
  need(!j.codeUntil||j.codeUntil<=now,'stale')
  j.completionCode=makeCode();j.codeUntil=now+600000;j.tries=0
  j.rev++;event(j.id,'codeIssued');break
 case 'revokeCode':
  check(owner,['review']);need(j.completionCode,'stale')
  clearCode(j);j.rev++;event(j.id,'codeRevoked');break
 case 'verifyCode':
  check(worker,['review']);need(l.status==='approved','forbidden')
  need(j.completionCode&&j.codeUntil>now,'expiredCode')
  if(typeof c.code!=='string'||digits(c.code)!==j.completionCode){
   // Commit the attempt in the same transaction, even when the answer is wrong.
   if(++j.tries>=5){clearCode(j);j.rev++;event(j.id,'codeLocked')}
   return {codeError:j.completionCode?'wrongCode':'expiredCode'}
  }
  clearCode(j);j.verifiedAt=now;stamp(j,'due');break
 case 'issue':need(safeText(c.reason),'private');check(owner||worker,['travelling','working','review','due','sent','funded']);clearCode(j);j.held=prev;j.issue=str(c.reason,2,120);stamp(j,'hold');break
 case 'resolve':need(safeText(c.reason),'private');check(admin,['hold']);j.resolution=str(c.reason,2,120);need(!c.cancel||['travelling','working','review'].includes(j.held),'state');stamp(j,c.cancel?'cancelled':j.held);break
 case 'paidByUser':check(owner,['due']);j.customerRef=j.method==='cash'?'cash':str(c.ref,4,48);if(j.method==='platform')need(!d.jobs.some(x=>x.id!==j.id&&x.customerRef===j.customerRef),'duplicate');stamp(j,'sent');break
 case 'verifyFunds':check(admin&&j.method==='platform',['sent']);need(c.checked===true);stamp(j,'funded');break
 case 'release':
   check(j.method==='cash'?worker:admin,[j.method==='cash'?'sent':'funded'])
   need(c.checked===true&&!j.receipt)
   const reference=j.method==='cash'?'cash-'+j.id:str(c.ref,4,48)
   need(!d.jobs.some(x=>x.receipt&&x.receipt.reference===reference),'duplicate');need(j.method==='cash'||!reference.startsWith('cash-'))
   j.receipt={reference,amount:j.total,at:now,provider:j.provider};stamp(j,'paid');break
 case 'rate':check(owner,['paid']);need(!j.rating);j.rating=int(c.stars,1,5);j.rev++;event(j.id,'rated');break
 default:need(false)
 }
 return j.id
}
function clearCode(j){delete j.completionCode;delete j.codeUntil;delete j.tries}
function apply(d,u,c){const db=JSON.parse(JSON.stringify(d));const result=main(db,u,c);db.rev++;return {db,result}}
function view(d,u,delta=false){
 const uid=u.id,admin=u.admin===true,staff=u.role==='provider'
 const jobs=d.jobs.filter(j=>admin||(staff?j.worker===uid:j.customer===uid)).map(j=>{
   let x={...j},contact=activeContact.includes(j.state)&&by(d.listings,j.provider)?.status==='approved'
   if(j.customer!==uid&&!admin&&!contact)delete x.address
   if(!admin&&j.customer!==uid)delete x.customerRef
   delete x.tries
   if(j.customer!==uid||u.role!=='customer'||j.state!=='review'||!(j.codeUntil>Date.now()))delete x.completionCode
   if(!x.startedAt)x.startedAt=j.log?.find(row=>row.state==='working')?.at
   if(!x.finishedAt)x.finishedAt=j.log?.find(row=>row.state==='review')?.at
   return x
 })
 const listings=delta?[]:d.listings.filter(l=>admin||(staff?l.owner===uid:l.status==='approved'&&l.active&&enabled(d,l.base,l.service))).map(l=>{let x={...l};if(!admin){delete x.phone;if(!staff)delete x.opt}return x})
 const blocks=(d.blocks||d.jobs).filter(blocking).filter(j=>!staff||j.worker===uid).map(({worker,date,hour,end,state,id,held})=>({worker,date,hour,end,state:state==='hold'?held:state,id}))
 return {rev:d.rev,jobs,places:delta?[]:d.places.filter(p=>!p.requested||admin||p.creator===uid||p.requesters?.includes(uid)).map(p=>{let x={...p};delete x.creator;delete x.requesters;if(!u.signedIn||p.ashaUntil<Date.now()){x.asha='';x.ashaPhone=''}return x}),listings,blocks,events:admin?d.events.slice(-50):[]}
}
return {mobileNumber,fallback,blocking,execute:main,resolve,norm,names,digits,point,distance,nearby,catalogue,item,by,units,times,day,getDays,money,initial,allowed,enabled,eligible,requestable,options,apply,view,phoneRE,activeContact,farmPair,cartIssue,beforeStart}
})()
if(typeof module!=='undefined')module.exports=GS

