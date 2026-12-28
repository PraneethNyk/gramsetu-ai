'use strict'
const GS=require('../src/core.js')
const {check,accounts,digest}=require('./auth.cjs')
const {randomBytes}=require('node:crypto')
const random=n=>randomBytes(n).toString('hex')
const permissions={
 customer:['order','requestArea','cancel','replace','agree','complete','paidByUser','rate','message','issue'],
 provider:['apply','roster','availability','stock','accept','decline','counter','go','start','finish','release','message','issue','requestArea'],
 admin:['place','link','switch','verify','addArea','health','resolve','verifyFunds','release']
}
function market(store,opts){
 const accountsApi=accounts(store,opts.env,opts.identity)
 const config=require('./settings.cjs')(store,opts.env)
 const guidance=require('./assistant.cjs')(opts)
 const calls=new Map()
 const allowed=(j,m)=>j&&(j.worker===m.id||j.customer===m.id)&&['enquiry','quoted','requested','changed','confirmed','travelling','working','review'].includes(j.state)
 function signal(db,me,{id,act,sdp,room}){
  const j=GS.by(db.jobs,id);check(allowed(j,me),'forbidden')
  let r=calls.get(id),now=Date.now()
  if(act==='offer'||act==='answer')check(typeof sdp==='string'&&sdp.length<22000&&sdp.includes('m=audio')&&!/m=(video|application)/.test(sdp))
  if(act==='offer'){
   check(!r||r.until<=now||r.worker!==j.worker,'busy')
   r={room:random(18),worker:j.worker,from:me.role,offer:sdp,until:now+60000}
   calls.set(id,r);return {room:r.room}
  }
  if(!r||r.room!==room||r.until<=now||r.worker!==j.worker)return {ended:true}
  if(act==='hangup'){calls.delete(id);return {ended:true}}
  if(act==='answer'){check(r.from!==me.role&&!r.answer);r.answer=sdp;r.until=now+600000;return {ok:true}}
  return r.from===me.role?{answer:r.answer}:{offer:r.offer}
 }
 async function run(role,op,b,token,ip){
  if(op==='config')return accountsApi.challenge(role)
  if(op==='signin')return accountsApi.signIn(role,b,ip)
  if(op==='logout'){if(token)await accountsApi.logout(token);return {}}
  const me=await accountsApi.user(role,token)
  if(op==='guide')return guidance.guide(b.topic)
  if(op==='settings'){
   check(me.admin,'forbidden')
   if(b.save)return config.update(b)
   const {client,cap,sarvam}=await config.read()
   return {client,cap,enabled:!!sarvam}
  }
  const settings=await config.read()
  function snapshot(db,result){
   const rings=[]
   for(const [id,r] of calls){
    if(r.until<=Date.now()){calls.delete(id);continue}
    if(db){
     const j=GS.by(db.jobs,id)
     if(allowed(j,me)&&j.worker===r.worker&&me.role!==r.from&&!r.answer)rings.push({job:id,room:r.room})
    }
   }
   return {me,rings,ai:!!settings.sarvam&&me.signedIn,result,...(db&&db.rev!==b.rev?{view:GS.view(db,me)}:{})}
  }
  if(op==='sync'){
   if(!calls.size&&Number.isSafeInteger(b.rev)&&b.rev===await store.revision())return snapshot()
   return snapshot((await store.load()).db)
  }
  check(me.signedIn,'locked')
  if(['speak','assist','transcribe'].includes(op)){
   check(settings.sarvam,'disabled')
   check(b.consent===true,'consent')
   check(await store.allowAi(settings.cap),'limit')
   const ai=require('./assistant.cjs')({...opts,env:{SARVAM_ENABLED:'yes',SARVAM_API_KEY:settings.sarvam}})
   return ai.handle(op,b,me,(await store.load()).db)
  }
  if(op==='signal')return signal((await store.load()).db,me,b)
  check(op==='action','invalid')
  const {command:c,key}=b
  check(c&&permissions[role]?.includes(c.op),'forbidden')
  check(typeof key==='string'&&/^[a-z0-9-]{16,80}$/i.test(key))
  return store.write(root=>{
   const previous=root.replays.find(x=>x.key===key&&x.actor===me.id)
   const fp=digest(JSON.stringify(c))
   if(previous){check(fp===previous.fp,'duplicate');return {value:snapshot(root.db,previous.result)}}
   if(c.op==='order'){
    check(root.db.jobs.filter(j=>j.customer===me.id&&j.created>Date.now()-86400000).length<35,'limit')
    check(c.method==='cash')
   }
   if(c.op==='apply')check(c.phone===me.phone,'mobile')
   const {db,result}=GS.apply(root.db,me,c)
   db.events=db.events.slice(-1000)
   return {next:{db,replays:[...root.replays.slice(-499),{actor:me.id,key,fp,result}]},value:snapshot(db,result)}
  })
 }
 return {run}
}
module.exports=market
