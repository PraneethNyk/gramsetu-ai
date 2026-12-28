// The hosted HTTP mode is selected at build time. Standalone files use a direct link to an owner-controlled Admin device.
const stamp=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
const connKey='session.'+ROLE+'.'+(HOSTED?'server':'direct')
let creds=get(connKey,{}),deskHost=null,peer=null,conn=null,dialing=null,online=false,invite='',pair='',rings=[],ready=false,polling=false,nextView='',remoteMode=false
const pending=new Map()
// Web clients use a short-lived HTTPS mailbox in front of the existing Admin
// device. File clients and the current APKs still speak the original protocol.
const bridgeSite='https://gramsetu-ai-admin-private.onrender.com'
const webLink=location.protocol==='https:'&&!HOSTED
const ownerId=stamp(),providerKey=stamp().toUpperCase()
let attaching=false,connectState='waiting',attemptTimer,stopped=false
async function staffSignOut(){
 stopped=true;clearTimeout(attemptTimer)
 hostAbort?.abort()
 if(provider&&creds.token)try{await wire('logout')}catch{}
 if(provider)save(connKey,{})
 if(peer)peer.destroy()
 try{await fetch('/logout',{method:'POST',redirect:'manual',credentials:'same-origin'})}finally{location.replace('/')}
}
async function attachProvider(){
 if(attaching||stopped||!webLink||!provider)return
 clearTimeout(attemptTimer)
 attaching=true
 try{
  if(!creds.token){
   const response=await fetch('/staff/connect',{method:'POST',headers:{'X-GramSetu':'4'},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(26000)})
   const data=await response.json()
   if(data.error==='locked'){location.replace('/');return}
   if(!data.room||!data.token)throw Error(data.error||'waiting')
   creds={token:data.token,room:data.room};save(connKey,creds)
  }
  await api('sync')
  if(!me?.invited)throw Error('waiting')
  ready=true;readAddresses();render()
 }catch(e){
  if(e.message==='locked'||e.message==='forbidden'){creds={};save(connKey,creds)}
  connectState=e.message
  ready=true;render()
  if(!stopped)attemptTimer=setTimeout(attachProvider,4500)
 }finally{attaching=false}
}
async function acceptLink(){
 if(!customer||!webLink||!location.hash.startsWith('#invite='))return
 const code=new URLSearchParams(location.hash.slice(1)).get('invite')?.trim().toUpperCase()||''
 history.replaceState(null,'',location.pathname+location.search)
 if(creds.token&&creds.room===code.slice(0,8)&&me?.invited)return
 if(!/^[A-HJ-NP-Z2-9]{18}$/.test(code)){toast(t(errors.badcode));return}
 navigate('unlock');$('accessCode').value=code
 await run(unlock)
}
let linked=false,why='',hosting=false,hostAbort=null,wake=null,peerRetry=null
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
Object.assign(errors,{
 another:'Another Admin tab is active. Close that tab first.|మరో అడ్మిన్ ట్యాబ్‌ను మూసివేయండి.|पहले दूसरा एडमिन टैब बंद करें।',
 cold:'Service is waking up. Wait a minute and retry.|ఒక నిమిషం ఆగి మళ్లీ ప్రయత్నించండి.|एक मिनट बाद फिर कोशिश करें।',
 offline:'Keep Admin open. Check the internet, then retry.|అడ్మిన్ తెరిచి ఉంచి ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.|एडमिन खुला रखें। इंटरनेट जाँचकर फिर कोशिश करें।',
 badcode:'Check all 18 characters. For Provider, get a new code from Admin.|18 అక్షరాలు చూడండి. సేవాదారు కొత్త కోడ్ తీసుకోండి.|सभी 18 अक्षर जाँचें। प्रदाता के लिए नया कोड लें।'
})
function status(ok){
 online=navigator.onLine!==false&&(admin?!!(linked||peer?.open):!!ok)
 if($('status'))$('status').textContent=online?t('Connected|కలిసింది|जुड़ा'):customer&&!me?.invited?t('Browse|చూడండి|देखें'):t('Connecting…|కలుపుతున్నాం…|जोड़ रहे हैं…')
 const panel=$('networkNote')
 if(!panel)return
 const both='Web and Android connected. Keep this window open.|వెబ్, ఆండ్రాయిడ్ సిద్ధం. ఈ పేజీ తెరిచి ఉంచండి.|वेब और एंड्रॉयड तैयार हैं। यह विंडो खुली रखें।'
 const web='Web pairing is ready. If the APK cannot connect, use the web link.|వెబ్ సిద్ధం. యాప్ కలవకపోతే వెబ్ లింకు వాడండి.|वेब तैयार है। ऐप न जुड़े तो वेब लिंक इस्तेमाल करें।'
 const direct='Direct link ready. Reconnecting the web relay…|నేరుగా కలిసింది. వెబ్ మళ్లీ కలుస్తోంది…|सीधा लिंक तैयार है। वेब फिर जुड़ रहा है…'
 const expired='Sign in again to restore web pairing. Your local orders will stay here.|వెబ్ కోసం మళ్లీ లాగిన్ అవ్వండి. ఆర్డర్లు ఇక్కడే ఉంటాయి.|वेब के लिए फिर लॉग इन करें। ऑर्डर यहीं रहेंगे।'
 const note=navigator.onLine===false?errors.offline:why==='locked'?expired:why==='another'?errors.another:linked?(peer?.open?both:web):peer?.open?direct:why==='cold'?errors.cold:'Connecting. Keep this window open.|ఈ పేజీ తెరిచి ఉంచండి.|यह विंडो खुली रखें।'
 panel.textContent=t(note)
 if($('relink'))$('relink').hidden=!!(linked&&peer?.open&&online)
}
async function exchange(path,packet,control){
 const guard=control||new AbortController()
 const timeout=setTimeout(()=>guard.abort(),path==='host'?24000:22000)
 try{
  const res=await fetch(bridgeSite+'/bridge/'+path,{method:'POST',mode:'cors',credentials:path==='host'?'same-origin':'omit',cache:'no-store',redirect:'error',headers:{'Content-Type':'application/json','X-GramSetu':'4'},body:JSON.stringify(packet),signal:guard.signal})
  if([502,503,504].includes(res.status)||!res.headers.get('content-type')?.includes('application/json'))throw Error('cold')
  const data=await res.json()
  if(data.error)throw Error(data.error)
  if(!res.ok)throw Error('offline')
  return data
 }finally{clearTimeout(timeout)}
}
function processGuest({op,body,token,role}){
 try{
  if(!['customer','provider'].includes(role))throw Error('forbidden')
  if(op==='joinStaff'&&role==='provider')return {data:{...deskHost.dispatch('unlock',{role,code:providerKey}),room:deskHost.room}}
  if(op==='unlock'){
   if(body.role!==role)throw Error('forbidden')
  }else if(!token||deskHost.user(token).role!==role)throw Error('locked')
  return {data:deskHost.dispatch(op,body,token,false)}
 }catch(e){return {error:/^[a-z]{2,20}$/.test(e.message)?e.message:'invalid'}}
}
async function listenWeb(){
 if(!webLink||!admin||hosting||!deskHost||stopped)return
 hosting=true
 let reply=null,wait=800
 try{
  while(!stopped){
   try{
    hostAbort=new AbortController()
    const x=await exchange('host',{room:deskHost.room,owner:ownerId,reply},hostAbort)
    linked=true;why='';wait=800;status(true)
    reply=x.id?{id:x.id,result:processGuest(x.request)}:{}
   }catch(e){
    linked=false;why=e.message;status(false)
    if(why==='locked')break
    // Only responses are retried. No guest operation is run again here.
    if(!reply?.id)reply=null
    await Promise.race([delay(wait),new Promise(r=>wake=r)])
    wake=null;wait=Math.min(wait*2,9000)
   }
  }
 }finally{hosting=false;hostAbort=null}
}
function reconnectDesk(){
 if(!admin)return
 if(why==='locked'){location.reload();return}
 if(peer&&!peer.open)try{peer.destroy()}catch{}
 setupOwner()
 if(wake)wake()
 if(!linked&&hostAbort)hostAbort.abort()
 status(online)
}
window.addEventListener('online',()=>{if(admin)reconnectDesk();else refreshDesk()})
window.addEventListener('offline',()=>{linked=false;status(false);hostAbort?.abort()})
window.addEventListener('pageshow',event=>{if(event.persisted&&admin)reconnectDesk()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(admin&&!linked)reconnectDesk();else refreshDesk()}})
function schedulePeer(instance){
 if(!admin||instance!==peer||peerRetry)return
 peerRetry=setTimeout(()=>{
  peerRetry=null
  if(instance!==peer||instance.open)return
  try{if(!instance.destroyed)instance.destroy()}catch{}
  setupOwner()
 },5500)
}
const peerOptions={host:'0.peerjs.com',port:443,secure:true,path:'/',debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}}
function newPeer(id){
 const instance=new Peer(id,peerOptions)
 instance.on('disconnected',()=>{
  if(peer!==instance)return
  status(false)
  if(admin)return schedulePeer(instance)
  if(!instance.destroyed)setTimeout(()=>{try{if(instance.disconnected&&!instance.destroyed)instance.reconnect()}catch{}},3000)
 })
 instance.on('error',()=>{if(instance===peer&&!instance.open){if(!conn?.open&&!linked)status(false);schedulePeer(instance)}})
 instance.on('close',()=>{if(instance===peer){status(false);schedulePeer(instance)}})
 return instance
}
function setupOwner(){
 if(!deskHost)deskHost=createDesk(GS,()=>get('ownerMarket',null),r=>localStorage.setItem('gs4.ownerMarket',JSON.stringify(r)),webLink?{provider:providerKey}:{})
 if(!hosting&&why!=='locked')listenWeb()
 if(peer&&!peer.destroyed)return
 try{peer=newPeer('gramsetu4-'+deskHost.room)}catch{status(false);return}
 const opened=peer
 setTimeout(()=>{if(opened===peer&&!opened.open)schedulePeer(opened)},14000)
 peer.on('open',()=>status(true))
 peer.on('connection',link=>{
  let errors=0,start=Date.now(),count=0
  link.on('error',()=>{})
  link.on('data',packet=>{
   if(!packet||typeof packet.id!=='string'||packet.id.length>40)return
   if(Date.now()-start>60000){start=Date.now();count=0}
   try{
    if(++count>150||JSON.stringify(packet).length>36000||errors>=6)throw Error('limit')
    if(packet.op==='unlock'&&!['customer','provider'].includes(packet.body?.role))throw Error('forbidden')
    const data=deskHost.dispatch(packet.op,packet.body,packet.token,false)
    link.send({id:packet.id,data})
   }catch(e){if(e.message==='badcode')errors++;link.send({id:packet.id,error:errors>=6?'limit':e.message})}
  })
 })
}
function linkRoom(room){
 if(!/^[A-Z2-9]{8}$/.test(room||''))return Promise.reject(Error('badcode'))
 if(conn?.open&&conn.peer==='gramsetu4-'+room)return Promise.resolve(conn)
 if(dialing)return dialing
 if(conn){conn.close();conn=null}
 if(!peer||peer.destroyed)peer=newPeer('guest-'+stamp())
 dialing=new Promise((yes,no)=>{
  let timedOut=false
  const expire=setTimeout(()=>{timedOut=true;no(Error('offline'))},11000)
  const link=()=>{
   if(timedOut)return
   const target=peer.connect('gramsetu4-'+room,{reliable:true,serialization:'binary'})
   target.on('open',()=>{if(timedOut)return target.close();clearTimeout(expire);conn=target;yes(target)})
   target.on('error',()=>{clearTimeout(expire);no(Error('offline'))})
   target.on('close',()=>{if(conn===target){conn=null;status(false)}})
   target.on('data',reply=>{
    const f=pending.get(reply?.id)
    if(!f)return
    pending.delete(reply.id);clearTimeout(f.timer)
    if(reply.error)f.fail(Error(reply.error));else f.resolve(reply.data)
   })
  }
  if(peer.open)link();else peer.once('open',link)
 }).finally(()=>dialing=null)
 return dialing
}
async function wire(op,body={}){
 let result
 if(HOSTED){
  let r
  try{r=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json','X-GramSetu':'4','X-Session':creds.token||''},body:JSON.stringify(body),signal:typeof AbortSignal.timeout==='function'?AbortSignal.timeout(25000):undefined}).then(x=>x.json())}catch{throw Error('offline')}
  if(r.error)throw Error(r.error)
  result=r
 }else if(admin){
  setupOwner();result=deskHost.dispatch(op,body,'',true)
 }else if(op==='sync'&&!creds.token){
  if(!customer)throw Error('locked')
  const m={id:'visitor',role:ROLE,invited:false}
  result={me:m,view:GS.view(GS.initial(true),m),rings:[]}
 }else{
  const room=op==='unlock'?body.code?.slice(0,8):creds.room
  if(webLink&&!conn?.open){
   try{
    const response=await exchange('request',{room,op,body,token:creds.token||''})
    if(response.data?.me&&response.data.me.role!==ROLE)throw Error('forbidden')
    if(!response.data)throw Error('invalid')
    linked=true
    return response.data
   }catch(e){
    linked=false
    // A missing mailbox means the owner uses the APK or the local kit.
    // Never retry a mutation automatically following an ambiguous response.
    if(!['direct','cold'].includes(e.message)&&e.name!=='TypeError')throw e
    if(e.message!=='direct'&&!['sync','unlock'].includes(op))throw Error('cold')
   }
  }
  const line=await linkRoom(room)
  const id=stamp()
  result=await new Promise((resolve,fail)=>{
   const timer=setTimeout(()=>{pending.delete(id);fail(Error('offline'))},12000)
   pending.set(id,{resolve,fail,timer})
   line.send({id,op,body,token:creds.token||''})
  })
 }
 if(result.me&&result.me.role!==ROLE)throw Error('forbidden')
 return result
}
function take(r){
 if(r.view&&(!me||me.id!==r.me.id||r.view.rev>=d.rev)){me=r.me;d=r.view}
 if(r.rings){rings=r.rings;paintCalls()}
 if(r.me){invite=r.invite||'';pair=r.pair||'';callReady=!!r.ai;status(linked||HOSTED||admin&&peer?.open||conn?.open)}
}
async function api(path,data){const r=await wire(path==='session'?'sync':path,data);take(r);return r.result}
async function change(command){
 if(!me?.invited)throw Error('invite')
 const fp=JSON.stringify(command)
 if(pendingMove?.fp!==fp)pendingMove={fp,key:stamp()}
 const r=await api('action',{command,key:pendingMove.key});pendingMove=null;return r
}
async function unlock(){
 const code=val('accessCode').toUpperCase().replace(/[\s-]/g,'')
 if(!/^[A-HJ-NP-Z2-9]{18}$/.test(code))throw Error('badcode')
 const result=await wire('unlock',{role:ROLE,code})
 creds={room:code.slice(0,8),token:result.token};save(connKey,creds)
 await api('sync')
 if(saved.length)save(key(),saved);else readAddresses()
 const to=nextView||landing;nextView='';navigate(to)
}
async function disconnect(){
 try{if(creds.token&&online)await wire('logout')}catch{}
 if(conn)conn.close()
 linked=false
 creds={};save(connKey,creds);me=d=active=null;resetBasket();saved=[];screen=landing;nextView=''
 await boot()
}
async function boot(){
 if(provider&&webLink){ready=true;render();return attachProvider()}
 try{
  if(!HOSTED&&admin||creds.token||customer)await api('sync')
  if(me)readAddresses()
  ready=true;render()
  if(customer)await acceptLink()
 }catch(e){
  if(e.message==='locked'){creds={};save(connKey,creds);if(customer)return boot()}
  ready=true;render()
  if(e.message!=='locked')toast(t(errors.offline))
 }
}
async function refreshDesk(){
 if(stopped||!me||!me.invited||netBusy||polling||document.hidden)return
 polling=true
 try{
  const before=d.rev,id=me.id,oldPair=pair,r=await wire('sync',{rev:before})
  if(!me||id!==me.id||netBusy)return
  take(r)
  if(before!==d.rev||oldPair!==pair){
   if(['jobs','job','work','admin','listings','ledger','catalog','device','home'].includes(screen)&&!document.querySelector('details[open],main input:checked,main textarea:focus,main input:focus,main select:focus')&&!val('chatText')&&!val('terms')&&!val('find')&&!val('reason')&&!val('lookup')&&!val('payRef')){
    const y=window.scrollY;render();document.documentElement.scrollTop=y
   }else if($('updates'))$('updates').innerHTML=btn('refresh',t('New details · refresh|కొత్త సమాచారం|नई जानकारी देखें'),'compact')
  }
 }catch(e){status(false);if(e.message==='locked')await disconnect()}
 finally{polling=false}
}
