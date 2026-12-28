let live=null
function paintCalls(){
 const bar=$('phoneBar')
 if(!bar)return
 let s=''
 if(live){
  s=box('<b>'+e(live.id)+' · '+t(live.status)+'</b>'+btn('mute',t(live.muted?'Unmute|మైక్ ఆన్|माइक चालू':'Mute|మైక్ ఆఫ్|माइक बंद'),'compact')+btn('hangup',t('End|ముగించు|समाप्त'),'danger compact'),'line box')
 }else if(rings.length&&me){
  const r=rings[0],j=job(r.job)
  s=box('<strong>'+t('Incoming call|కాల్ వస్తోంది|कॉल आ रही है')+' · '+e(j?sname(j.service):r.job)+'</strong>'+btn('pickUp',icon('call')+t('Answer|మాట్లాడు|उठाएँ'),'compact',r.job)+btn('declineRing',t('Decline|తిరస్కరించు|अस्वीकार'),'compact',r.job),'line box')
 }
 bar.innerHTML=s;bar.hidden=!s
}
async function hangup(notify=true){
 const l=live;if(!l)return
 live=null;clearInterval(l.timer);clearTimeout(l.giveUp)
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
   if(pc.connectionState==='connected'){call.status='Connected|కలిసింది|जुड़ा';call.connected=true;clearTimeout(call.giveUp);paintCalls()}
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
  if(!incoming){call.room=r.room;call.status='Ringing…|రింగ్ అవుతోంది|घंटी जा रही है'}else rings=[]
  paintCalls();call.giveUp=setTimeout(()=>{if(live===call&&!call.connected){hangup();callIssue()}},62000)
  let checking=false,misses=0
  call.timer=setInterval(async()=>{
   if(live!==call||checking)return
   checking=true
   try{
    const a=await wire('signal',{id,room:call.room,act:'read'})
    if(a.ended)return hangup(false)
    if(a.answer&&!pc.remoteDescription)await pc.setRemoteDescription({type:'answer',sdp:a.answer})
    misses=0
   }catch{if(++misses>=3){hangup(false);callIssue()}}
   finally{checking=false}
  },1400)
 }catch{await hangup();callIssue()}
}
window.addEventListener('pagehide',()=>hangup())
