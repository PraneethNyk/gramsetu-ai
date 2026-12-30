// Local, non-musical telephone signals. No microphone access until a call is made or answered.
let live=null,audioContext=null,ringTimer=null,ringKey='',quietRoom='',alertVoices=new Set()
let audible=get('callSound',true)
function unlockAlert(){
 if(!audible||admin)return
 try{
  const AudioEngine=window.AudioContext||window.webkitAudioContext
  if(!AudioEngine)return
  audioContext??=new AudioEngine()
  if(audioContext.state==='suspended')audioContext.resume().catch(()=>{})
 }catch{}
}
document.addEventListener('pointerup',unlockAlert,{capture:true})
document.addEventListener('keydown',unlockAlert,{capture:true})
function signalTone(incoming){
 if(!audible||audioContext?.state!=='running')return
 const ctx=audioContext
 for(const offset of incoming?[0,0.42]:[0]){
  for(const hz of incoming?[790,960]:[425]){
   const oscillator=ctx.createOscillator(),gain=ctx.createGain()
   const start=ctx.currentTime+offset,end=start+(incoming?0.29:0.6)
   oscillator.frequency.value=hz
   gain.gain.setValueAtTime(0,start)
   gain.gain.linearRampToValueAtTime(incoming?0.085:0.05,start+0.016)
   gain.gain.setValueAtTime(incoming?0.085:0.05,end-0.035)
   gain.gain.linearRampToValueAtTime(0,end)
   oscillator.connect(gain).connect(ctx.destination)
   alertVoices.add(oscillator)
   oscillator.onended=()=>{alertVoices.delete(oscillator);gain.disconnect()}
   oscillator.start(start);oscillator.stop(end)
  }
 }
}
function silence(){
 clearInterval(ringTimer);ringTimer=null;ringKey=''
 for(const voice of alertVoices){try{voice.stop()}catch{}}
 alertVoices.clear()
}
function updateAlert(incoming,outgoing){
 const room=incoming?.room||outgoing?.room
 const key=room&&audible&&room!==quietRoom?(incoming?'in':'out')+room:''
 if(key===ringKey)return
 silence()
 if(!key)return
 ringKey=key
 const play=()=>{
  if(incoming&&incoming.until<=Date.now()){rings=rings.filter(r=>r.room!==room);paintCalls();return}
  signalTone(!!incoming)
 }
 ringTimer=setInterval(play,incoming?2700:3800)
 play()
}
function paintCalls(){
 const bar=$('phoneBar')
 if(!bar)return
 rings=rings.filter(r=>r.until==null||r.until>Date.now())
 const r=!live&&me?.signedIn&&rings[0]
 updateAlert(r,live?.ringing&&live)
 let s=''
 if(live){
  s=box('<strong>'+e(job(live.id)?sname(job(live.id).service):live.id)+' · '+t(live.status)+'</strong>'+
   line(live.stream?btn('mute',t(live.muted?'Unmute|మైక్ ఆన్|माइक चालू':'Mute|మైక్ ఆఫ్|माइक बंद'),'wide'):'',
    btn('hangup',t('End call|కాల్ ఆపండి|कॉल काटें'),'danger wide')),'box callPanel')
 }else if(r){
  const j=job(r.job)
  s=box(line('<strong>'+t('Incoming call|కాల్ వస్తోంది|कॉल आ रही है')+'</strong>',
   audible&&quietRoom!==r.room?btn('quietRing',t('Silence|శబ్దం ఆపు|चुप करें'),'flat compact'):tag(t('Silent|నిశ్శబ్దం|मौन')))+
   '<b>'+e(j?sname(j.service):r.job)+' · '+e(r.job)+'</b>'+
   line(btn('pickUp',icon('call')+t('Answer|మాట్లాడు|उठाएँ'),'primary wide',r.job),
    btn('declineRing',t('Decline|తిరస్కరించు|अस्वीकार'),'danger wide',r.job)),'box callPanel incoming')
 }
 if(bar.innerHTML!==s)bar.innerHTML=s
 bar.hidden=!s
}
async function hangup(notify=true){
 const l=live;if(!l)return
 live=null;rings=rings.filter(r=>r.room!==l.room);clearInterval(l.timer);clearTimeout(l.giveUp)
 if(l.stream)l.stream.getTracks().forEach(t=>t.stop())
 if(l.pc){l.pc.onconnectionstatechange=null;l.pc.close()}
 $('remoteVoice').srcObject=null;$('remoteVoice').hidden=true;paintCalls()
 if(l.room&&notify)try{await wire('signal',{id:l.id,room:l.room,act:'hangup'})}catch{}
}
function callIssue(){toast(t('Check microphone and network or use private messages.|మైక్, నెట్‌వర్క్ చూడండి లేదా సందేశం పంపండి.|माइक और नेटवर्क जाँचें या संदेश भेजें।'))}
function gathered(pc){if(pc.iceGatheringState==='complete')return Promise.resolve()
 return new Promise(resolve=>{let t=setTimeout(resolve,4500);pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);resolve()}}})}
async function callStart(id,incoming=null){
 if(live||!me?.signedIn||!job(id))return
 if(!window.RTCPeerConnection||!navigator.mediaDevices?.getUserMedia)return callIssue()
 unlockAlert()
 if(incoming)rings=rings.filter(r=>r.room!==incoming.room)
 const call=live={id,status:'Connecting…|కలుపుతున్నాం|जोड़ रहे हैं',room:incoming?.room}
 paintCalls()
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:false})
  if(live!==call){stream.getTracks().forEach(t=>t.stop());return}
  call.stream=stream
  const pc=call.pc=new RTCPeerConnection(peerOptions.config)
  stream.getAudioTracks().forEach(t=>pc.addTrack(t,stream))
  pc.ontrack=e=>{let a=$('remoteVoice');a.srcObject=e.streams[0]||new MediaStream([e.track]);a.play().catch(()=>a.hidden=false)}
  pc.onconnectionstatechange=()=>{
   if(live!==call)return
   if(pc.connectionState==='connected'){call.status='Connected|కలిసింది|जुड़ा';call.ringing=false;call.connected=true;clearTimeout(call.giveUp);paintCalls()}
   if(['failed','closed'].includes(pc.connectionState)){hangup();callIssue()}}
  if(incoming){
   const r=await wire('signal',{id,act:'read',room:call.room})
   if(!r.offer)throw Error('expired')
   await pc.setRemoteDescription({type:'offer',sdp:r.offer})
  }
  await pc.setLocalDescription(incoming?await pc.createAnswer():await pc.createOffer())
  await gathered(pc)
  if(live!==call)return
  const r=await wire('signal',{id,room:call.room,act:incoming?'answer':'offer',sdp:pc.localDescription.sdp})
  if(live!==call){await wire('signal',{id,room:r.room||call.room,act:'hangup'});return}
  if(!incoming){call.room=r.room;call.ringing=true;call.status='Ringing…|రింగ్ అవుతోంది|घंटी जा रही है'}else rings=[]
  paintCalls();call.giveUp=setTimeout(()=>{if(live===call&&!call.connected){hangup();callIssue()}},62000)
  let checking=false,misses=0
  call.timer=setInterval(async()=>{
   if(live!==call||checking)return
   checking=true
   try{
    const a=await wire('signal',{id,room:call.room,act:'read'})
    if(live!==call)return
    if(a.ended)return hangup(false)
    if(a.answer&&!pc.remoteDescription){call.ringing=false;call.status='Connecting…|కలుపుతున్నాం|जोड़ रहे हैं';paintCalls();await pc.setRemoteDescription({type:'answer',sdp:a.answer})}
    misses=0
   }catch{if(live===call&&++misses>=3){hangup(false);callIssue()}}
   finally{checking=false}
  },1400)
 }catch{if(live===call){await hangup();callIssue()}}
}
window.addEventListener('pagehide',()=>{rings=[];silence();hangup()})
