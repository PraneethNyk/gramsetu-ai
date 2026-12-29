let recorder=null
async function askAI(op,data){
 const ok=confirm(t('Share this request with Sarvam AI? Leave out private information. Nothing will be booked or sent to a provider automatically.|సార్వమ్ AIకి అభ్యర్థన పంపాలా? వ్యక్తిగత వివరాలు ఇవ్వవద్దు. బుకింగ్ ఆటోమేటిక్ కాదు.|सार्वम AI को अनुरोध भेजें? निजी जानकारी न दें। बुकिंग अपने आप नहीं होगी।'))
 if(!ok)throw Error('consent')
 const stream=op==='assist'&&data.task!=='match'
 const node=stream&&$(data.job?'brief':'response')
 if(node){node.textContent=t('Thinking…|ఆలోచిస్తోంది…|सोच रहा है…');node.setAttribute('aria-live','polite')}
 let answer=''
 try{return await wire(op,{...data,stream,lang:langCodes[lang],consent:true},piece=>{if(node)node.textContent=(answer+=piece)})}
 catch(e){if(node)node.textContent=t(errors.aiUnavailable);throw e}
}
async function smartSearch(text){
 if(!text)return $('find')?.focus()
 try{
  const r=await askAI('assist',{task:'match',text})
  if(GS.item(r.service)){speech=text;return openService(r.service)}
 }catch(err){if(err.message==='consent')return;toast(t(errors.aiUnavailable))}
 heard(text)
}
async function speakText(text){
 if(!text)return
 if(callReady)try{
  const r=await askAI('speak',{text:text.slice(0,800)})
  stopSound();playing=new Audio('data:audio/mp3;base64,'+r.audio);await playing.play();return
 }catch(err){if(err.message==='consent')return}
 play('device',text)
}
async function recordVoice(){
 if(recorder?.state==='recording')return
 if(!window.MediaRecorder||!navigator.mediaDevices?.getUserMedia)return mic()
 if(!confirm(t('Record up to 15 seconds and send the audio to Sarvam for transcription? Say the work only, without phone numbers or names.|15 సెకన్ల ఆడియోని సార్వమ్‌కి పంపాలా? పని మాత్రమే చెప్పండి.|15 सेकंड की आवाज़ को लिखने के लिए सार्वम को भेजें? सिर्फ काम बताएँ।')))return
 let stream
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true})
  const chunks=[],rec=recorder=new MediaRecorder(stream)
  const stop=()=>stream.getTracks().forEach(t=>t.stop())
  const bar=$('recording')
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
  rec.onstop=async()=>{
   stop();recorder=null
   if(bar)bar.textContent=t('Listening back…|వేచి ఉండండి…|प्रतीक्षा करें…')
   try{
    const type=rec.mimeType.split(';')[0],blob=new Blob(chunks,{type})
    if(blob.size>800000||!blob.size)throw Error('invalid')
    const audio=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=no;r.readAsDataURL(blob)})
    const r=await wire('transcribe',{consent:true,type,audio,lang:langCodes[lang]})
    if($('find')){$('find').value=r.transcript;$('find').dispatchEvent(new Event('input',{bubbles:true}));$('find').focus()}
   }catch{toast(t(errors.aiUnavailable))}
   finally{if(bar)bar.textContent=''}
  }
  rec.onerror=stop;rec.start()
  if(bar)bar.innerHTML=btn('endRecording',t('Stop recording|రికార్డింగ్ ఆపు|रिकॉर्डिंग रोकें'),'danger full')
  setTimeout(()=>{if(rec.state==='recording')rec.stop()},15000)
 }catch{stream?.getTracks().forEach(t=>t.stop());voiceFailed()}
}
