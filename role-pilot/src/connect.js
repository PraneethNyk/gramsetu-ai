// The hosted HTTP mode is selected at build time. Standalone files use a direct link to an owner-controlled Admin device.
const stamp=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
const connKey='session.'+ROLE+'.'+(HOSTED?'server':'direct')
let creds=get(connKey,{}),deskHost=null,peer=null,conn=null,dialing=null,online=false,invite='',pair='',rings=[],ready=false,polling=false,nextView='',remoteMode=false
const pending=new Map()
function status(ok){
 online=ok
 if($('status'))$('status').textContent=ok?t('Connected|కలిసింది|जुड़ा'):customer&&!me?.invited?t('Browse|చూడండి|देखें'):t('Waiting for connection|కనెక్షన్ కోసం వేచి ఉంది|कनेक्शन की प्रतीक्षा')
}
const peerOptions={host:'0.peerjs.com',port:443,secure:true,path:'/',debug:0,config:{iceServers:[{urls:'stun:stun.l.google.com:19302'}]}}
function newPeer(id){
 const instance=new Peer(id,peerOptions)
 instance.on('disconnected',()=>{status(false);if(!instance.destroyed)setTimeout(()=>{if(instance.disconnected&&!instance.destroyed)instance.reconnect()},3000)})
 instance.on('error',()=>{if(!conn?.open)status(false)})
 return instance
}
function setupOwner(){
 if(!deskHost)deskHost=createDesk(GS,()=>get('ownerMarket',null),r=>localStorage.setItem('gs4.ownerMarket',JSON.stringify(r)))
 if(peer&&!peer.destroyed)return
 peer=newPeer('gramsetu4-'+deskHost.room)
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
  const expire=setTimeout(()=>no(Error('offline')),16000)
  const link=()=>{
   const target=peer.connect('gramsetu4-'+room,{reliable:true,serialization:'binary'})
   target.on('open',()=>{clearTimeout(expire);conn=target;yes(target)})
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
  const line=await linkRoom(op==='unlock'?body.code?.slice(0,8):creds.room)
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
 if(r.me){invite=r.invite||'';pair=r.pair||'';callReady=!!r.ai;status(HOSTED||admin&&peer?.open||conn?.open)}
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
 const result=await wire('unlock',{role:ROLE,code})
 creds={room:code.slice(0,8),token:result.token};save(connKey,creds)
 await api('sync')
 if(saved.length)save(key(),saved);else readAddresses()
 const to=nextView||landing;nextView='';navigate(to)
}
async function disconnect(){
 try{if(creds.token&&online)await wire('logout')}catch{}
 if(conn)conn.close()
 creds={};save(connKey,creds);me=d=active=null;resetBasket();saved=[];screen=landing;nextView=''
 await boot()
}
async function boot(){
 try{
  if(!HOSTED&&admin||creds.token||customer)await api('sync')
  if(me)readAddresses()
  ready=true;render()
 }catch(e){
  if(e.message==='locked'){creds={};save(connKey,creds);if(customer)return boot()}
  ready=true;render()
  if(e.message!=='locked')toast(t(errors.offline))
 }
}
async function refreshDesk(){
 if(!me||!me.invited||netBusy||polling||document.hidden)return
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
