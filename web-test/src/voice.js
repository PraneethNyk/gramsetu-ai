let recorder=null,sarvamChoice='',voiceOwner='',cancelAudio=null
const sarvamPreference='gs6.'+ROLE+'.sarvam'
function clearSarvamChoice(){
 cancelAudio?.();sarvamChoice='';voiceOwner=''
 try{sessionStorage.removeItem(sarvamPreference)}catch{}
}
function aiMode(){
 if(!callReady||!me?.signedIn)return 'off'
 if(voiceOwner!==me.id){
  voiceOwner=me.id;sarvamChoice=''
  try{
   const saved=JSON.parse(sessionStorage.getItem(sarvamPreference))
   if(saved?.owner===voiceOwner&&['allow','off'].includes(saved.mode))sarvamChoice=saved.mode
  }catch{}
 }
 return sarvamChoice
}
function chooseSarvam(mode){
 clearSarvamChoice()
 if(mode&&callReady&&me?.signedIn){
  voiceOwner=me.id;sarvamChoice=mode
  try{sessionStorage.setItem(sarvamPreference,JSON.stringify({owner:me.id,mode}))}catch{}
 }
}
function sarvamSettings(){
 if(!callReady||admin)return ''
 const mode=aiMode()
 return box(h(t('Sarvam AI · privacy|సార్వమ్ AI · గోప్యత|सार्वम AI · गोपनीयता'))+
 hint(t(mode==='allow'?'Text and voice sharing is on for this session.|ఈ సెషన్‌లో టెక్స్ట్, వాయిస్ షేరింగ్ ఆన్‌లో ఉంది.|इस सत्र में टेक्स्ट और आवाज़ साझा करना चालू है।':mode==='off'?'Sharing is off. Built-in help is available.|షేరింగ్ ఆఫ్‌లో ఉంది.|साझा करना बंद है।':'Choose when you first use Sarvam.|మొదటిసారి వాడినప్పుడు ఎంచుకోండి.|पहली बार उपयोग पर चुनें।'))+
 btn('privacy',mode==='off'?t('Ask me on next use|మళ్లీ వాడినప్పుడు అడగండి|अगली बार पूछें'):t('Turn off Sarvam sharing|షేరింగ్ ఆపండి|साझा करना बंद करें'),'full',mode==='off'?'':'off'))
}
// Show the decision next to the action. Do not lock navigation while the user decides.
function invokeTool(el,kind,fn){
 if(netBusy)return
 const old=$('sarvamChoice')
 const requiresAI=['askWork','readBrief','listenGuide','guideAsk','smartSearch','sarvamMic'].includes(kind)
 if(!requiresAI||aiMode()||kind==='smartSearch'&&!val('find')){
  old?.remove();return run(fn)
 }
 old?.remove()
 const account=me.id
 const panel=document.createElement('section')
 panel.id='sarvamChoice';panel.setAttribute('aria-labelledby','shareTitle')
 panel.innerHTML='<h2 id="shareTitle">'+t('Use Sarvam for this session?|ఈ సెషన్‌లో సార్వమ్ వాడాలా?|इस सत्र में सार्वम इस्तेमाल करें?')+'</h2><p>'+
 t('When you ask for help, Sarvam receives your question, work details, text to read aloud or up to 15 seconds of audio. Leave out personal details. You control bookings and messages.|ప్రశ్నలు, పని వివరాలు, చదవాల్సిన టెక్స్ట్ లేదా 15 సెకన్ల వరకు ఆడియో సార్వమ్‌కి వెళ్తాయి. వ్యక్తిగత వివరాలు ఇవ్వకండి. బుకింగ్‌లు, సందేశాలు మీ చేతిలోనే.|सवाल, काम का विवरण, पढ़ने का टेक्स्ट या 15 सेकंड तक की आवाज़ सार्वम को भेजी जाएगी। निजी जानकारी न दें। बुकिंग और संदेश आपके नियंत्रण में हैं।')+
 '</p>'+hint(t('You can change this in Account.|ఖాతాలో మార్చవచ్చు.|खाते में बदल सकते हैं।'))+
 '<button type="button" class="primary full" id="shareOnce">'+t('Allow for this session|ఈ సెషన్‌కు అనుమతించండి|इस सत्र के लिए अनुमति दें')+'</button>'+
 '<button type="button" class="full" id="shareOff">'+t('Continue without Sarvam|సార్వమ్ లేకుండా కొనసాగండి|सार्वम के बिना जारी रखें')+'</button>'
 const anchor=el.closest('form')||el.closest('.line,.row')||el
 anchor.after(panel)
 const decide=mode=>{
  if(!panel.isConnected||netBusy||!callReady||me?.id!==account)return
  panel.remove();chooseSarvam(mode)
  if(mode==='off'&&$('find')&&(kind==='sarvamMic'||kind==='smartSearch')){
   const text=val('find')
   render()
   const input=$('find')
   input.value=text
   input.dispatchEvent(new Event('input',{bubbles:true}))
   input.focus()
   return
  }
  run(fn)
 }
 $('shareOnce').onclick=()=>decide('allow')
 $('shareOff').onclick=()=>decide('off')
 $('shareOnce').focus({preventScroll:true})
 panel.scrollIntoView({block:'center',behavior:'instant'})
}
async function askAI(op,data){
 if(aiMode()!=='allow')throw Error('consent')
 const stream=op==='assist'&&!['match','plan'].includes(data.task)
 const node=stream&&$(data.job?'brief':'response')
 if(node){node.textContent=t('Thinking…|ఆలోచిస్తోంది…|सोच रहा है…');node.setAttribute('aria-live','polite')}
 let answer=''
 try{return await wire(op,{...data,stream,lang:langCodes[lang],consent:true},piece=>{if(node)node.textContent=(answer+=piece)})}
 catch(e){if(node)node.textContent=t(errors.aiUnavailable);throw e}
}
async function smartSearch(text){
 if(!text)return $('find')?.focus()
 if(aiMode()!=='allow')return heard(text)
 const input=$('find'),status=$('planStatus')
 input.blur()
 status.textContent=t('Sarvam is reading your request…|సార్వమ్ మీ అభ్యర్థన చదువుతోంది…|सार्वम आपका अनुरोध पढ़ रहा है…')
 try{
  const r=await askAI('assist',{task:'plan',text})
  if(!input.isConnected||val('find')!==text)return
  if(GS.item(r.service)){
   speech=text.slice(0,150)
   return openService(r.service,r.qty||1,'',r)
  }
  status.textContent=t('Try a service name or choose below.|సేవ పేరు ఇవ్వండి లేదా కింద ఎంచుకోండి.|सेवा का नाम दें या नीचे चुनें।')
 }catch(err){
  if(input.isConnected&&val('find')===text)status.textContent=t(err.message==='private'?errors.private:
   err.message==='limit'?'Sarvam limit reached. Choose a service below.|సార్వమ్ పరిమితి ముగిసింది. కింద సేవ ఎంచుకోండి.|सार्वम की सीमा पूरी हुई। नीचे सेवा चुनें।':errors.aiUnavailable)
 }finally{if(input.isConnected&&val('find')!==text)status.textContent=''}
}
async function speakText(text){
 if(!text)return
 if(aiMode()==='allow')try{
  const r=await askAI('speak',{text:text.slice(0,800)})
  stopSound();playing=new Audio('data:audio/mp3;base64,'+r.audio);await playing.play();return
 }catch(err){if(err.message==='consent')return}
 play('device',text)
}
async function recordVoice(){
 if(recorder||cancelAudio)return
 if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)return voiceFailed()
 if(aiMode()!=='allow'){toast(t('Use the keyboard microphone or type.|కీబోర్డ్ మైక్ వాడండి లేదా టైప్ చేయండి.|कीबोर्ड का माइक इस्तेमाल करें या लिखें।'));return $('find')?.focus()}
 const owner=me.id
 let stream
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  if(document.hidden||me?.id!==owner||aiMode()!=='allow'||!$('recording')){stream.getTracks().forEach(t=>t.stop());return}
  const chunks=[],rec=recorder=new MediaRecorder(stream)
  let cancelled=false
  cancelAudio=()=>{cancelled=true;if(rec.state==='recording')rec.stop();stream.getTracks().forEach(t=>t.stop())}
  const stop=()=>stream.getTracks().forEach(t=>t.stop())
  const bar=$('recording')
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  rec.onstop=async()=>{
   stop();recorder=null
   if(cancelled||me?.id!==owner||aiMode()!=='allow'||!bar?.isConnected){cancelAudio=null;if(bar)bar.textContent='';return}
   if(bar)bar.textContent=t('Listening back…|వేచి ఉండండి…|प्रतीक्षा करें…')
   try{
    const type=rec.mimeType.split(';')[0],blob=new Blob(chunks,{type})
    if(blob.size>800000||!blob.size)throw Error('invalid')
    const audio=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(blob)})
    if(cancelled||me?.id!==owner||aiMode()!=='allow'||!bar.isConnected)return
    const r=await wire('transcribe',{consent:true,type,audio,lang:langCodes[lang]})
    if(!cancelled&&me?.id===owner&&bar.isConnected&&$('find')){$('find').value=r.transcript;$('find').dispatchEvent(new Event('input',{bubbles:true}));$('find').focus()}
   }catch{toast(t(errors.aiUnavailable))}
   finally{cancelAudio=null;if(bar)bar.textContent=''}
  }
  rec.onerror=()=>{cancelled=true;stop();if(bar)bar.textContent='';voiceFailed()};rec.start()
  if(bar)bar.innerHTML=btn('endRecording',t('Stop recording|రికార్డింగ్ ఆపు|रिकॉर्डिंग रोकें'),'danger full')+btn('cancelRecording',t('Discard recording|రికార్డింగ్ తొలగించండి|रिकॉर्डिंग हटाएँ'),'flat full')
  setTimeout(()=>{if(rec.state==='recording')rec.stop()},15000)
 }catch(err){recorder=null;cancelAudio=null;stream?.getTracks().forEach(t=>t.stop());if(err.name==='NotAllowedError')toast(t('Microphone access is off. Allow it in site settings or type instead.|మైక్ అనుమతి ఇవ్వండి లేదా టైప్ చేయండి.|माइक की अनुमति दें या लिखें।'));else voiceFailed()}
}

window.addEventListener('pagehide',()=>cancelAudio?.())
