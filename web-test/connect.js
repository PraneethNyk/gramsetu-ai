'use strict'
const endpoint='https://gramsetu-ai-admin-private.onrender.com'
const peerOptions={config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}}
const stamp=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
const sessionName='gs5.'+ROLE+'.session'
let session='',nextView='',rings=[],polling=false,online=null,authState='password',customerEmail='',challenge=null,authNote='',loadingAccount=false
try{session=sessionStorage.getItem(sessionName)||''}catch{}
function remember(token){
 session=token||''
 try{if(token)sessionStorage.setItem(sessionName,token);else sessionStorage.removeItem(sessionName)}catch{}
}
function status(ok){
 online=ok
 const el=$('status')
 if(el)el.textContent=ok===null?t('Connecting…|కలుస్తోంది…|जुड़ रहा है…'):ok?t('Connected|కలిసింది|जुड़ा'):t('Reconnecting…|మళ్లీ కలుస్తోంది|फिर जुड़ रहा है…')
}
const authError={
 oauthFormat:'Enter the public web client ID ending in .apps.googleusercontent.com',
 credentials:'Check your email and password or sign in again.|ఈమెయిల్, పాస్‌వర్డ్ చూడండి.|ईमेल और पासवर्ड जाँचें।',
 mobile:'Enter a 10-digit Indian mobile number.|పది అంకెల మొబైల్ నంబర్ ఇవ్వండి.|10 अंक का मोबाइल नंबर भरें।',
 longer:'Choose a longer password.|పెద్ద పాస్‌వర్డ్ పెట్టండి.|लंबा पासवर्ड चुनें।',
 rotate:'For your first sign-in, set a new password of at least 12 characters.|కొత్త పాస్‌వర్డ్ కనీసం 12 అక్షరాలు ఉండాలి.|कम से कम 12 अक्षरों का नया पासवर्ड रखें।',
 exists:'Account unavailable. Try signing in.|లాగిన్ చేయండి.|साइन इन करके देखें।',
 limit:'Too many attempts. Try again in five minutes.|ఐదు నిమిషాల తర్వాత ప్రయత్నించండి.|पाँच मिनट बाद प्रयास करें।',
 offline:'The service is taking longer to respond. Check your internet and retry.|ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.|इंटरनेट जाँचकर दोबारा प्रयास करें।',
 locked:'Please sign in again.|మళ్లీ లాగిన్ అవ్వండి.|दोबारा साइन इन करें।',
 aiUnavailable:'Sarvam is unavailable. Type your request or use device speech.|టైప్ చేయండి లేదా ఫోన్ మైక్ వాడండి.|लिखें या फोन का माइक इस्तेमाल करें।',
 googleOnly:'Please continue with Google.|Google తో కొనసాగండి.|Google से आगे बढ़ें।'
}
Object.assign(errors,authError)
const currentArea=()=>customer?(replacing?job(replacing)?.area:active?.area)||'':''
let scopeLoaded='',liveStream,streamID='',streamReady=false,wantUpdate=0,nextPoll=0
async function wire(op,body={},onChunk){
 const scope=currentArea()
 if(op==='sync'||op==='action')body={...body,area:scope}
 const h={'Content-Type':'application/json','X-GramSetu':'5'}
 if(!admin&&session)h['X-Session']=session
 let response
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),['config','sync','signin'].includes(op)?65000:31000)
 try{
  const res=await fetch(endpoint+'/api/'+op,{method:'POST',redirect:'error',headers:h,credentials:admin?'same-origin':'omit',cache:'no-store',body:JSON.stringify(body),signal:controller.signal})
  if(res.headers.get('content-type')?.includes('ndjson')){
   let pending=''
   const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
   while(true){
    const r=await reader.read()
    if(r.done)break
    const lines=(pending+r.value).split('\n');pending=lines.pop()
    for(const line of lines.filter(Boolean)){
     const msg=JSON.parse(line)
     if(msg.text&&onChunk)onChunk(msg.text)
     if(msg.done||msg.error)response=msg
    }
   }
   if(!response)throw Error('offline')
  }else response=await res.json()
  if(response.view)response.scope=scope
 }catch{status(false);throw Error('offline')}finally{clearTimeout(timer)}
 if(response.error){
  // The staff API returns "locked" before authentication. This is a healthy reply.
  status(response.error!=='offline')
  throw Error(response.error)
 }
 if(response.me&&response.me.role!==ROLE)throw Error('forbidden')
 status(true)
 return response
}
function take(r){
 if(!r.me)return
 if(r.view&&(me?.id!==r.me.id||!d||r.view.rev>=d.rev)){
  d=r.view.listings?r.view:{...d,...r.view}
  scopeLoaded=r.scope||''
 }
 me=r.me;rings=r.rings||[];callReady=r.ai
 if(active&&d.rev>=0)active.area=align(active)?.id||''
 setTimeout(updateStream,0)
 paintCalls()
}
async function api(path,data){
 const r=await wire(path==='session'?'sync':path,data);take(r);return r.result
}
async function change(command){
 if(!me?.signedIn)throw Error('locked')
 const fp=JSON.stringify(command)
 if(pendingMove?.fp!==fp)pendingMove={fp,key:stamp()}
 const r=await api('action',{command,key:pendingMove.key})
 pendingMove=null;return r
}
function isAuth(){return screen==='signin'||(!customer&&!me)}
async function getLogin(){
 if(loadingAccount||admin)return
 loadingAccount=true
 try{
  const options=await wire('config')
  if(!isAuth())return
  challenge=options
  if(challenge.client){
   authState='password'
   const number=val('accountPhone')
   render()
   if(number&&$('accountPhone'))$('accountPhone').value=number
   if(!window.google?.accounts){
    await new Promise((ok,no)=>{
     const script=document.createElement('script')
     script.src='https://accounts.google.com/gsi/client';script.async=true
     script.onload=ok;script.onerror=no;document.head.append(script)
    })
    if(isAuth())showGoogle()
   }
  }else if($('googleBtn'))render()
  else if($('refreshAccount'))$('refreshAccount').hidden=true
 }catch{
  authNote=t(authError.offline)
  if(isAuth()){
   if(challenge?.client){if($('authNote'))$('authNote').textContent=authNote}
   else render()
  }
 }
 finally{loadingAccount=false}
}
function showGoogle(){
 const el=$('googleBtn')
 if(!el||!challenge?.client||!window.google?.accounts)return
 google.accounts.id.initialize({client_id:challenge.client,nonce:challenge.nonce,auto_select:false,callback:res=>run(()=>signIn(res.credential))})
 google.accounts.id.renderButton(el,{type:'standard',theme:'outline',size:'large',width:Math.min(el.clientWidth||300,350),locale:langCodes[lang]})
}
async function signIn(credential){
 const method=credential?'google':authState==='create'?'create':'password'
 const phone=val('accountPhone')
 customerEmail=val('accountEmail')
 if((credential||method==='create')&&!/^(?:\+?91)?[6-9]\d{9}$/.test(phone.replace(/[\s-]/g,''))){authNote=t(authError.mobile);if($('authNote'))$('authNote').textContent=authNote;$('accountPhone')?.focus();return}
 const send=credential?{phone,method,credential,challenge:challenge?.challenge}:
  {email:customerEmail,phone,password:$('accountPassword')?.value,method,newPassword:$('newPassword')?.value}
 if($('authNote'))$('authNote').textContent=t('Signing in…|వేచి ఉండండి…|साइन इन हो रहा है…')
 try{
  const r=await wire('signin',send)
  if(!admin)remember(r.token)
  await api('sync')
  const picked=active
  readAddresses()
  if(customer&&picked){
   active=picked
   save(ROLE+'.visitor.places',[])
   saved=[picked,...saved.filter(a=>a.key!==picked.key)].slice(0,15);save(key(),saved)
  }
  if(customer&&active&&!area(active.area))active.area=align({...active,name:tIndex(active.name)})?.id||''
  authNote='';authState='password';challenge=null
  const dest=nextView||landing;nextView='';navigate(dest)
 }catch(err){
  authNote=t(authError[err.message]||authError.credentials)
  if(err.message==='rotate'){authState='rotate';render();$('accountPassword')?.focus()}
  else if($('authNote'))$('authNote').textContent=authNote
  if(credential){challenge=null;await getLogin()}
 }
}
function expireAccount(){
 remember('');nextView='';challenge=null;configPage=null;authState='password';authNote=t(authError.locked)
 active=null;saved=[];resetBasket();pendingMove=null;rings=[];callReady=false
 d={rev:-1,places:[],listings:[],blocks:[],jobs:[],events:[]}
 me=customer?{role:ROLE,signedIn:false,id:'visitor'}:null
 screen='signin';render();getLogin()
}
async function disconnect(){
 if(live)await hangup()
 await wire('logout');remember('');location.replace('/')
}
async function boot(){
 if(location.hash)history.replaceState(null,'',location.pathname+location.search)
 if(customer){
  d={rev:-1,places:[],listings:[],blocks:[],jobs:[],events:[]};me={role:ROLE,signedIn:false,id:'visitor'}
  readAddresses();render()
 }else{render();if(!admin)getLogin()}
 try{
  await api('sync')
  if(customer&&(me.signedIn||!active))readAddresses()
  if(!customer&&me.signedIn)screen=landing
  if(isAuth()&&customer)return
  if(!document.querySelector('main input:focus,main textarea:focus')&&(customer||me?.signedIn))render()
 }catch(err){
  if(err.message==='locked'){
   if(me?.signedIn||netBusy)return
   remember('')
   if(customer){await api('sync').catch(()=>{});if(!isAuth())render()}
   // Keep any email, password or mobile number entered while the service was waking.
  }
  else if(!me?.signedIn){status(false);toast(t(errors.offline))}
 }
}
async function refreshDesk(){
 if(netBusy||polling||document.hidden)return
 if(!me||isAuth()){
  if(online===false&&navigator.onLine&&!loadingAccount){
   polling=true
   try{if(admin)await wire('config');else await getLogin()}catch{}finally{polling=false}
  }
  return
 }
 polling=true
 try{
  const before=d.rev,id=me.id
  const areaNow=currentArea(),changed=scopeLoaded!==areaNow,aiBefore=callReady
  const r=await wire('sync',changed?{}:{rev:before,catalog:d.catalog})
  if(areaNow!==currentArea())return
  if(!me||id!==me.id||netBusy||isAuth())return
  take(r)
  if(changed||before!==d.rev||aiBefore!==callReady){
   if($('routeList'))updateRoutes(false)
   const editing=['address','map','roster','signup','checkout'].includes(screen)||document.querySelector('main details[open],main input:focus:not(#find):not(#lookup),main select:focus,main textarea:focus,main input[type=checkbox]:checked')||['terms','chatText','reason','payRef','question','modelKey','oauthClient'].some(x=>val(x))
   if(editing){
    if($('updates'))$('updates').innerHTML=btn('refresh',t('Updates available · review|మార్పులు చూడండి|बदलाव देखें'),'compact')
   }else{
    if(screen==='detail')keepScope()
    const y=window.scrollY,field=$('find')||$('lookup'),value=field?.value,focus=field===document.activeElement
    render()
    const target=field&&$(field.id)
    if(target&&value){target.value=value;target.dispatchEvent(new Event('input',{bubbles:true}))}
    if(target&&focus)target.focus({preventScroll:true})
    window.scrollTo(0,y)
   }
  }
 }catch(e){
  if(e.message==='locked')expireAccount()
  else if(e.message==='offline')status(false)
 }finally{polling=false}
}
window.addEventListener('online',refreshDesk)
window.addEventListener('offline',()=>status(false))
window.addEventListener('focus',refreshDesk)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDesk()})
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()})

async function updateStream(){
 const scope=currentArea()
 const id=me&&!isAuth()&&!document.hidden?ROLE+'/'+me.id+'/'+scope:''
 if(id===streamID)return
 liveStream?.abort();streamID=id;streamReady=false;wantUpdate=0
 if(!id)return
 const ctl=liveStream=new AbortController()
 const headers={'Content-Type':'application/json','X-GramSetu':'5'}
 if(!admin&&session)headers['X-Session']=session
 let retry=3500
 try{
  const res=await fetch(endpoint+'/api/events',{method:'POST',body:JSON.stringify({area:scope,rev:d.rev}),headers,credentials:admin?'same-origin':'omit',redirect:'error',cache:'no-store',signal:ctl.signal})
  if(!res.ok||!res.body)return
  const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
  let buffer=''
  while(liveStream===ctl){
   const r=await reader.read()
   if(r.done){retry=800;break}
   streamReady=true
   const lines=(buffer+r.value).split('\n');buffer=lines.pop()
   for(const text of lines)if(/^data: [0-9]+$/.test(text))wantUpdate=Math.max(wantUpdate,Number(text.slice(6)))
   if(wantUpdate>d.rev)refreshDesk()
  }
 }catch{}finally{
  if(liveStream===ctl){streamReady=false;setTimeout(()=>{if(liveStream===ctl){streamID='';updateStream()}},retry+Math.random()*700)}
 }
}
function pulse(){
 if(document.hidden)return
 if(me&&!isAuth()&&(wantUpdate>d.rev||scopeLoaded!==currentArea())&&online!==false){refreshDesk();return}
 if(Date.now()<nextPoll)return
 nextPoll=Date.now()+(streamReady&&!me?.signedIn?22000:streamReady?7500:3500)+Math.random()*400
 refreshDesk()
}
document.addEventListener('visibilitychange',updateStream)
