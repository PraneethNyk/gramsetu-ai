Object.assign(groups,{build:['Construction|ఇంటి నిర్మాణం|निर्माण','Masons, tiles, wiring|మేస్త్రీ, టైల్స్, వైరింగ్|राजमिस्त्री, टाइल, तार','🧱'],solar:['Solar power|సౌర శక్తి|सौर ऊर्जा','Roof, pumps, service|సేవ, పంపు|छत, पंप','☀️'],shop:['Fertilizer shop|ఎరువుల దుకాణం|खाद की दुकान','Bags & tractor delivery|సంచులు, ట్రాక్టర్|बोरियाँ और ढुलाई','🌱'],guide:['Jobs & study|ఉద్యోగాలు, చదువు|नौकरी व पढ़ाई','Notices, apply, prepare|నోటీసులు, దరఖాస్తు|सूचना, आवेदन','📚']})
Object.assign(glyphs,{mason:'🧱',labour:'👷',tiles:'🔲',tap:'🚰',wiring:'💡',wirefit:'🔌',pipe:'🔧',paint:'🖌️',solar:'☀️',solarfit:'🏠',solarpump:'💧',vermi:'🌱',compost:'🌿',haul:'🚜'})
const groupOrder=['farm','home','build','shop','solar','health','repair','local','guide']
let scopeData={},delivery='',consult=true
const isShop=id=>GS.item(id)?.group==='shop'
const cleanTasks={sweep:'Sweep|ఊడవడం|झाड़ू',mop:'Mop floors|తుడవడం|पोछा',dishes:'Wash utensils|పాత్రలు తోమడం|बर्तन धोना',supply:'Bring supplies|సామగ్రి తెండి|सामान लाएँ'}
const floorsLabel='Floors / levels|అంతస్తులు|मंज़िलें',workTitle='Work details|పని వివరాలు|काम की जानकारी'
function keepScope(){
 if(!$('scopeWork'))return
 scopeData.text=val('scopeWork')
 if($('floors')){scopeData.floors=val('floors');for(let id in cleanTasks)scopeData[id]=checked('clean'+id)}
}
function workText(){
 keepScope();const bits=[]
 if(service==='helper'){
  const n=Number(scopeData.floors||1)
  if(!Number.isInteger(n)||n<1||n>50)throw Error('invalid')
  bits.push(t(floorsLabel)+' '+n)
  for(let id in cleanTasks)if(scopeData[id])bits.push(t(cleanTasks[id]))
 }
 if(scopeData.text)bits.push(scopeData.text)
 return bits.join(', ').slice(0,240)
}
function scopeUI(){
 return box(h(t(workTitle))+(service==='helper'?input('floors',t(floorsLabel),scopeData.floors||1,'type="number" min="1" max="50" required')+box(Object.keys(cleanTasks).map(k=>check('clean'+k,t(cleanTasks[k]),scopeData[k])).join(''),'stack'):'')+input('scopeWork',t('Explain the task or ask a question|పని లేదా ప్రశ్న చెప్పండి|काम बताएँ या सवाल पूछें'),scopeData.text||'','maxlength="140"')+hint(t(errors.private)))
}
function availableTrucks(){
 if(!isShop(service)||!listing(pid))return []
 let base=listing(pid).base,trips=Math.ceil(qty/10),out=[]
 for(let at of GS.times.filter(v=>v>hour)){
  let ls=GS.options(d,active.area,'haul',date,at,trips,null,me.id).filter(l=>l.areas.includes(base)&&GS.allowed(d,l).includes(base))
  for(let l of ls)out.push({service:'haul',provider:l.id,hour:at,qty:trips,total:trips*l.price,bundle:true,scope:t('Shop pickup to the selected field|దుకాణం నుంచి పొలానికి|दुकान से खेत तक')})
 }
 return out
}
const truckKey=l=>l.provider+'-'+l.hour
function shopUI(l){
 const options=availableTrucks(),trip=options.find(x=>truckKey(x)===delivery)
 if(!trip)delivery=''
 return box(h(t('How will you collect it?|ఎలా తీసుకెళ్తారు?|कैसे लेना है?'))+hint(label(l.base)+' · '+l.stock+' '+t('bags available|సంచులు ఉన్నాయి|बोरियाँ उपलब्ध'))+
 select('delivery',t('Pickup or field delivery|పికప్ లేదా పొలానికి|पिकअप या खेत तक'),[['',t('Collect at the shop|దుకాణం వద్ద తీసుకోండి|दुकान से लें')],...options.map(z=>[truckKey(z),time(z.hour)+' · '+listing(z.provider).name+' · '+money(z.total)])],delivery)+
 hint(t('One trip per 10 bags. Confirm capacity with the driver.|10 సంచులకు ఒక ట్రిప్. డ్రైవర్‌తో నిర్ధారించండి.|10 बोरियों पर एक चक्कर। ड्राइवर से पुष्टि करें।'))+
 (trip?line('<b>'+sname('haul')+' × '+trip.qty+'</b>',money(trip.total))+line(T('price'),'<b>'+money(qty*l.price+trip.total)+'</b>'):options.length?'':hint(t('No later trolley. Choose an earlier slot or collect at the shop.|ముందు సమయం ఎంచుకోండి.|पहले का समय चुनें।'))))
}
function addLine(z){
 const extra=delivery&&isShop(service)?availableTrucks().find(x=>truckKey(x)===delivery):null
 if(cart.some(x=>x.bundle)||extra&&cart.length||delivery&&isShop(service)&&!extra)throw Error('load')
 z.scope=workText();cart.push(z);if(extra)cart.push(extra)
 scopeData={};delivery='';speech='';navigate('cart')
}
const farmTitle='Tractor and crew together|ట్రాక్టర్, కూలీలు కలిపి|ट्रैक्टर और मज़दूर साथ में'
const sharedHours='One provider handles both services and their hours overlap.|రెండు సేవలకూ ఒకే సేవాదారు. పని సమయాలు కలుస్తున్నాయి.|दोनों सेवाओं के लिए एक ही प्रदाता है और समय टकरा रहा है।'
function farmInfo(){
 return box('<strong>'+t(farmTitle)+'</strong>'+hint(t('One provider must confirm both services for the same start time. Pay for each after completion.|ఒకే సమయానికి రెండు సేవలనూ ఒకే సేవాదారు నిర్ధారించాలి. ప్రతి పని పూర్తయ్యాక చెల్లించండి.|एक ही प्रदाता दोनों सेवाएँ एक समय पर देने की पुष्टि करेगा। हर काम पूरा होने पर उसका भुगतान करें।')),'ok farmInfo')
}
const availability=(lines=cart,when=date)=>GS.cartIssue(d,lines,active?.area,when,me.id)
const previewLine=(l,at)=>[...cart,{service,qty,hour:at,provider:l.id,total:l.price*qty}]
function selectionInfo(l){
 if(!cart.length)return ''
 const lines=previewLine(l,hour)
 if(GS.farmPair(d,lines))return farmInfo()
 return availability(lines)?.reason==='overlap'?box(t(sharedHours)+' '+t('Choose another time or adjust your cart.|వేరే సమయాన్ని ఎంచుకోండి లేదా కార్ట్ మార్చండి.|दूसरा समय चुनें या कार्ट बदलें।'),'notice'):''
}
// Only offer replacements which pass the full cart check. Recompute on tap.
function cartChoices({i,k,reason}){
 const choices=[]
 const add=(key,label,lines,when=date)=>{
  if(!availability(lines,when))choices.push({key,label,lines,when})
 }
 if(reason==='price'){
  const total=listing(cart[i].provider).price*cart[i].qty
  return [{key:'price-'+i+'-'+total,label:t('Use new price|కొత్త ధర వాడండి|नया दाम चुनें')+' · '+money(total),
   lines:cart.map((l,n)=>n===i?{...l,total}:l),when:date}]
 }
 const together=GS.farmPair(d,cart)
 if(!cart.some(x=>x.bundle)){
  for(const at of GS.times){
   for(const index of k==null?[i]:[i,k]){
    if(at===cart[index].hour)continue
    const lines=cart.map((l,n)=>together||n===index?{...l,hour:at}:l)
    const label=GS.farmPair(d,lines)?t(farmTitle):sname(cart[index].service)
    add('time-'+index+'-'+at,label+' · '+time(at)+' IST',lines)
   }
  }
 }
 for(const when of GS.getDays()){
  if(choices.length>=4)break
  if(when!==date)add('day-'+when,t('Move all to |అన్నీ మార్చండి · |सभी की तारीख बदलें · ')+fmt(when),cart,when)
 }
 return choices.slice(0,4)
}
function cartWarning(issue){
 const {i,k,reason}=issue,l=cart[i]
 const description=reason==='overlap'?t(sharedHours):reason==='price'?t('This price changed.|ధర మారింది.|दाम बदल गया।'):
  t('This slot is no longer available.|ఈ సమయం ఇప్పుడు అందుబాటులో లేదు.|यह समय अब उपलब्ध नहीं है।')
 const choices=cartChoices(issue)
 return '<section id="cartWarning" class="notice stack" role="alert"><strong>'+description+'</strong>'+
  (k==null?'':sname(cart[k].service)+' + ')+sname(l.service)+' · '+time(l.hour)+' IST'+
  (choices.length?choices.map(o=>btn('adjustCart',o.label,'full',o.key)).join(''):hint(t('Remove this service and choose another provider or day.|ఈ సేవను తొలగించి వేరే సేవాదారుని లేదా తేదీని ఎంచుకోండి.|यह सेवा हटाकर दूसरा प्रदाता या दिन चुनें।')))+
  (screen==='review'?go('cart',T('cart'),'full'):'')+'</section>'
}
function adjustCart(key){
 const issue=availability(),choice=issue&&cartChoices(issue).find(o=>o.key===key)
 if(choice){cart=choice.lines;date=choice.when}
 render()
}
async function placeOrder(mode){
 const together=GS.farmPair(d,cart)
 if(availability()||together!==(mode==='together'))return render()
 let ids
 try{
  ids=await change({op:'order',consult,together,area:active.area,date,lines:cart,address:{...book,landmark:active.landmark,point:active.point},note:book.note,method:book.method})
 }catch(err){
  if(!['busy','price','stale'].includes(err.message))throw err
  pendingMove=null
  await api('sync')
  render()
  if($('cartWarning'))return $('cartWarning').scrollIntoView({block:'center'})
  return toast(t('Availability changed. Check the details and try again.|లభ్యత మారింది. వివరాలు చూసి మళ్లీ ప్రయత్నించండి.|उपलब्धता बदल गई। विवरण देखकर फिर कोशिश करें।'))
 }
 current=ids[0];resetBasket();return navigate(ids.length===1||together?'job':'jobs')
}
function farmLink(j,mate){
 const pending=['requested','enquiry','quoted'].includes(j.state)
 return box(h(t(farmTitle))+btn('job',summary(mate),'full',mate.id)+
  (mate.scope?hint(e(mate.scope)):'')+
  line('<b>'+t('Total for both|రెండింటి మొత్తం|दोनों की कुल राशि')+'</b>','<strong>'+money(j.total+mate.total)+'</strong>')+
  (pending&&provider?hint(t('Accept only if a tractor operator and a separate crew are both available.|ట్రాక్టర్ డ్రైవర్, వేరే కూలీలు అందుబాటులో ఉంటేనే అంగీకరించండి.|ट्रैक्टर चालक और अलग मज़दूर दोनों उपलब्ध हों तभी स्वीकारें।')):'')+
  (GS.beforeStart(j)&&GS.beforeStart(mate)?hint(t('Cancelling before work starts cancels both services.|పని మొదలయ్యే ముందు రద్దు చేస్తే రెండు సేవలూ రద్దవుతాయి.|काम शुरू होने से पहले रद्द करने पर दोनों सेवाएँ रद्द होंगी।')):''),'box farmLink')
}
function reviewUI(){
 const issue=availability(),together=GS.farmPair(d,cart)
 const send=t(together?'Request both together|రెండూ కలిపి కోరండి|दोनों का अनुरोध करें':'Request booking|బుకింగ్ కోరండి|बुकिंग अनुरोध'),ask=t('Ask about conditions first|ముందు పని షరతులు అడగండి|पहले शर्तें पूछें')
 const review=title(t('Review the work|పని వివరాలు చూడండి|काम की समीक्षा'))+
 box(line('<b>'+e(book.name)+'</b>',fmt(date))+e(active.landmark)+hint(e(t(active.name))+' · '+active.pin)+hint(e(book.note))+cart.map(l=>summary(l)+hint(e(l.scope))).join('')+line(T('price'),'<span class="num">'+money(cartTotal())+'</span>')+hint(T('payment')))
 if(issue)return review+cartWarning(issue)
 return review+(together?farmInfo():'')+box(select('consult',t('What should we send?|ఏది పంపాలి?|क्या भेजें?'),[['ask',ask],['book',send]],consult?'ask':'book')+
 hint(t('Ask first to call or message before confirming. A direct request is booked on provider acceptance.|ముందు మాట్లాడవచ్చు. నేరుగా కోరితే సేవాదారు ఒప్పుకున్నాక ఖరారు.|पहले बात कर सकते हैं। सीधे अनुरोध पर प्रदाता की स्वीकृति से बुकिंग होगी।'))+
 (me.signedIn?btn('order',(consult?ask:send)+' · '+money(cartTotal()),'primary full',together?'together':''):btn('loginBooking',t('Sign in to book|బుకింగ్ కోసం లాగిన్|बुकिंग के लिए साइन इन करें'),'primary full')))
}
function threadUI(j){
 const twin=j.bundle&&d.jobs.find(x=>x.cart===j.cart&&x.id!==j.id)
 const terms=box(h(t(workTitle))+e(j.scope||t(GS.item(j.service).scope))+(j.terms?box('<b>'+t('Provider conditions|సేవాదారు షరతులు|प्रदाता की शर्तें')+'</b><br>'+e(j.terms),'notice'):'')+
 (j.pickupBase?hint(t('Pickup|పికప్|पिकअप')+' · '+label(j.pickupBase)+(isShop(j.service)?' · '+(j.qty*25)+' kg':'')):''))
 const link=twin?box(h(t('Linked order|సంబంధిత ఆర్డర్|जुड़ा ऑर्डर'))+btn('job',e(twin.id)+' · '+sname(twin.service)+' · '+state(twin.state),'left full',twin.id)+hint(t('Confirm both. The shop must prepare the bags before dispatch.|రెండూ ఖరారు చేసి సంచులు సిద్ధం చేయాలి.|दोनों पक्के करें। दुकान सामान तैयार करेगी।'))):''
 if(admin||!['enquiry','quoted','requested','changed','confirmed','travelling','working','review'].includes(j.state))return terms+link
 const summary=[sname(j.service),j.qty+' × '+unit(j.service),label(j.area),fmt(j.date),time(j.hour),money(j.total),j.scope,j.note,j.terms,t('Does this work for you?|అంగీకరిస్తారా?|क्या यह मंज़ूर है?')].filter(Boolean).join(' · ')
 return terms+link+box(h(t('Talk to |మాట్లాడండి • |बात करें • ')+(customer?e(j.name):t('Customer|కస్టమర్|ग्राहक')))+hint(t('Keep both apps open. No phone number is shown. A direct call can reveal a network address.|రెండు యాప్‌లు తెరిచి ఉంచండి. ఫోన్ నంబర్ కనిపించదు. ఐపీ కనిపించవచ్చు.|दोनों ऐप खुले रखें। फ़ोन नंबर छिपा है। नेटवर्क पता दिख सकता है।'))+
 btn('dialWeb',icon('call')+t('Private audio call|ప్రైవేట్ కాల్|निजी ऑडियो कॉल'),'primary full',j.id)+
 '<details><summary>'+t('Read or send work summary|పని సారాంశం|काम का सार')+'</summary>'+box('<p id="brief">'+e(summary)+'</p>'+btn('readBrief',icon('voice')+t('Listen|వినండి|सुनें'))+
 (callReady?btn('askWork',t('Ask Sarvam to phrase it|సార్వమ్‌తో వివరించండి|सार्वम से लिखवाएँ')):hint(t('Built-in summary · live AI unavailable|స్థానిక సారాంశం|स्थानीय सारांश')))+
 btn('sendBrief',t('Send summary in chat|చాట్‌లో పంపండి|चैट में भेजें'))+
 (customer&&j.voiceReady&&['requested','enquiry','confirmed'].includes(j.state)?form('assisted',check('callOK',t('Allow one Sarvam call with these work details|సార్వమ్ కాల్‌కి సమ్మతి|इस काम के लिए एक कॉल की अनुमति'),false,'required'),T('call')):'')
 ,'stack')+'</details>'+(j.messages||[]).map(x=>box(hint(t(x.from==='customer'?'Customer|కస్టమర్|ग्राहक':'Provider|సేవాదారు|प्रदाता'))+e(x.text),x.from===ROLE?'ok':'notice')).join('')+
 form('chat',input('chatText',t('Ask or reply privately|సందేశం పంపండి|संदेश लिखें'),'','maxlength="250" required')+hint(t(errors.private)),t('Send|పంపు|भेजें'),'stack'))
}