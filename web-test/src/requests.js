// Service preferences let a village without supply collect requests privately.
// A match is a prompt to review a real provider, never an automatic order.
const pendingLabel=()=>t('Waiting for a provider|సేవాదారు కోసం వేచి ఉంది|प्रदाता का इंतज़ार')
const withdrawLabel=()=>t('Withdraw request|అభ్యర్థన తీసేయండి|अनुरोध हटाएँ')
const requestLabel=()=>t('Request a provider|సేవాదారుని కోరండి|प्रदाता माँगें')
let planDefaults=false,needsDay=false
function planReview(){
 if(!speech)return ''
 if(needsDay)return box('“'+e(speech)+'”'+hint(t('Choose the date for your request.|పని తేదీ ఎంచుకోండి.|काम की तारीख चुनें।')),'notice')
 const prompt=planDefaults?
  t('Some details use defaults or your cart date. Check the selections below.|కొన్ని వివరాలకు ముందుగా ఎంచుకున్న విలువలు లేదా కార్ట్ తేదీ వాడాం. కింద తనిఖీ చేయండి.|कुछ विकल्प पहले से चुने गए हैं या कार्ट की तारीख ली गई है। नीचे जाँच लें।'):
  t('Review the service, quantity and time before sending.|సేవ, పరిమాణం, సమయం చూసి పంపండి.|भेजने से पहले सेवा, मात्रा और समय देख लें।')
 return box('“'+e(speech)+'”'+hint(prompt)+'<strong>'+slotSummary({service,date,hour,qty})+'</strong>',planDefaults?'notice':'ok')
}
function slotSummary(r){
 return fmt(r.date)+' · '+time(r.hour)+' IST · '+r.qty+' × '+unit(r.service)
}
function savedRequests(){
 if(!d.interest?.length)return ''
 return h(t('Your service requests|మీ సేవా అభ్యర్థనలు|आपके सेवा अनुरोध'))+d.interest.map((r,i)=>{
  const local=active?.area===r.area
  const valid=GS.requestable(r.service,r.date,r.hour,r.qty)
  const available=local&&valid&&(!scopeLoaded||scopeLoaded===r.area)&&GS.options(d,r.area,r.service,r.date,r.hour,r.qty,null,me.id).length
  const state=available?t('Provider available · review|సేవాదారు ఉన్నారు · చూడండి|प्रदाता उपलब्ध · देखें'):
   !valid?t('Choose a new time|కొత్త సమయం ఎంచుకోండి|नया समय चुनें'):pendingLabel()
  return box(tag(state)+h(sname(r.service)+' · '+label(r.area))+(r.date?hint(slotSummary(r)):'')+
   hint(t('No reservation or charge. Choose a provider to book.|ఇంకా బుకింగ్ లేదా చెల్లింపు లేదు. సేవాదారుని ఎంచుకోండి.|अभी बुकिंग या भुगतान नहीं हुआ। प्रदाता चुनें।'))+
   (local?btn('reviewRequest',t('Check availability|లభ్యత చూడండి|उपलब्धता देखें'),available?'primary full':'full',i):btn('location',T('location'),'full'))+
   btn('withdrawRequest',withdrawLabel(),'flat full',i),'box savedRequest')
 }).join('')
}
function openedRequest(r){
 if(!r||r.area!==active?.area||!GS.item(r.service))return
 speech=''
 openService(r.service,r.qty||1,'',GS.requestable(r.service,r.date,r.hour,r.qty)?r:null)
}
async function saveRequest(remove){
 if(!me.signedIn)return gate('detail')
 const slot={area:active.area,service,date,hour,qty}
 await change({op:'interest',...slot,active:!remove})
 render()
 if(!remove)$('slotRequest')?.scrollIntoView({block:'center'})
}
function nextOption(){
 if(replacing||!active?.area)return ''
 for(const day of GS.getDays())for(const at of GS.times){
  if(!GS.options(d,active.area,service,day,at,qty,null,me.id).length)continue
  if(cart.length&&date!==day)continue
  return btn('availableSlot',t('Available|లభ్యం|उपलब्ध')+' · '+fmt(day)+' · '+time(at),'full',day+'/'+at)
 }
 return ''
}
function interestUI(empty){
 const here=chosen(),saved=d.interest?.find(r=>r.service===service&&r.area===here?.id)
 if(!here||replacing||!saved&&!empty)return ''
 const same=saved&&saved.hour===hour&&saved.date===date&&saved.qty===qty
 const enabled=GS.enabled(d,here.id,service),valid=GS.requestable(service,date,hour,qty)
 if(!enabled&&!saved)return ''
 const review=saved?tag(t('Request saved|అభ్యర్థన నమోదైంది|अनुरोध सेव हुआ'))+
 (saved.date?hint(slotSummary(saved)):'')+go('jobs',T('jobs')+' →','full')+btn('interest',withdrawLabel(),'flat full','remove'):''
 const action=empty&&enabled&&!same?(valid?btn('interest',saved?t('Update requested time|సమయం మార్చండి|समय बदलें'):me.signedIn?requestLabel():signLabel()+' · '+requestLabel(),'primary full','add'):
 hint(t('Choose a future time that ends by 8 pm.|రాత్రి 8 లోపు ముగిసే సమయం ఎంచుకోండి.|भविष्य का समय चुनें ताकि काम रात 8 बजे तक पूरा हो।'))):''
 return '<section id="slotRequest" class="box requestBox">'+
 (empty&&enabled?h(t('No provider at this time|ఈ సమయానికి సేవాదారు లేరు|इस समय कोई प्रदाता नहीं है'))+nextOption()+
 hint(t('Save a preferred time and check Bookings for matches. Admin sees only demand counts. No booking or charge yet.|సమయం కోరండి. బుకింగ్‌లలో లభ్యత చూడండి. నిర్వాహకులకు సంఖ్య మాత్రమే కనిపిస్తుంది. ఇంకా బుకింగ్, చెల్లింపు లేవు.|अपना समय सेव करें और बुकिंग में उपलब्धता देखें। एडमिन को केवल गिनती दिखती है। कोई बुकिंग या शुल्क नहीं।')):'')+
 action+review+(empty&&here.id==='wana'?sampleLink():'')+'</section>'
}
function bookingSearch(){
 const assist=callReady&&aiMode()!=='off'
 const search=t('Search 38 services|38 సేవలు వెతకండి|38 सेवाएँ खोजें')
 const field='<input type="search" id="find" class="wide" enterkeyhint="search" maxlength="350" aria-label="'+search+'" placeholder="'+
  (assist?t('Describe the work|పని చెప్పండి|काम बताएँ'):search)+'">'
 if(!assist)return (callReady?field:line(field,btn('mic',icon('mic')+t('Speak|చెప్పండి|बोलें'),'primary')))+
  (callReady?hint(t('Sarvam sharing is off. Change in Account.|సార్వమ్ ఆఫ్‌లో ఉంది. ఖాతాలో మార్చండి.|सार्वम बंद है। खाते में बदलें।')):'')
 return '<section class="box planBox"><h2>'+t('Plan with Sarvam|సార్వమ్‌తో ప్లాన్ చేయండి|सार्वम के साथ योजना बनाएँ')+'</h2>'+
 hint(t('Try “House help tomorrow at 9 am for two hours”. Omit personal details.|“రేపు ఉదయం 9కి రెండు గంటలు ఇంటి పని” అని అడగండి. వ్యక్తిగత వివరాలు ఇవ్వకండి.|“कल सुबह 9 बजे दो घंटे के लिए घरेलू मदद” लिखें। निजी जानकारी न दें।'))+
 '<form data-submit="smartSearch" class="stack">'+field+line(btn('sarvamMic',icon('mic')+t('Speak|చెప్పండి|बोलें'),'wide'),'<button data-act="smartSearch" type="button" class="primary wide">'+t('Plan request|వివరాలు చూడండి|योजना देखें')+'</button>')+'</form>'+
 '<div id="recording"></div><div id="planStatus" role="status" aria-live="polite"></div></section>'
}
