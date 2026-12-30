'use strict'
const GS=require('../src/core.js')
const {check,accounts,digest}=require('./auth.cjs')
const {randomBytes}=require('node:crypto')
const random=n=>randomBytes(n).toString('hex')
const permissions={
 customer:['interest','order','requestArea','cancel','replace','agree','workerChoice','issueCode','revokeCode','paidByUser','rate','message','issue'],
 provider:['apply','roster','availability','stock','accept','decline','counter','go','start','finish','assign','verifyCode','release','message','issue','requestArea'],
 admin:['centre','place','link','switch','verify','addArea','health','resolve','verifyFunds','release']
}
function market(store,opts){
 const accountsApi=accounts(store,opts.env,opts.identity)
 const config=require('./settings.cjs')(store,opts.env)
 const guidance=require('./assistant.cjs')({...opts,store})
 const allowed=(j,m)=>j&&(j.worker===m.id||j.customer===m.id)&&['enquiry','quoted','requested','changed','confirmed','travelling','working','review'].includes(j.state)
 function signal(me,{id,act,sdp,room}){
  check(typeof id==='string'&&['offer','answer','hangup','read'].includes(act))
  return store.signal(id,(j,r)=>{
  check(allowed(j,me),'forbidden')
  const now=Date.now()
  if(act==='offer'||act==='answer')check(typeof sdp==='string'&&sdp.length<22000&&sdp.includes('m=audio')&&!/m=(video|application)/.test(sdp))
  if(act==='offer'){
   check(!r||r.until<=now||r.worker!==j.worker,'busy')
   r={room:random(18),worker:j.worker,from:me.role,offer:sdp,until:now+60000}
   return {save:true,room:r,value:{room:r.room}}
  }
  if(!r||r.room!==room||r.until<=now||r.worker!==j.worker)return {value:{ended:true}}
  if(act==='hangup'){return {save:true,value:{ended:true}}}
  if(act==='answer'){check(r.from!==me.role&&!r.answer);r.answer=sdp;r.until=now+600000;return {save:true,room:r,value:{ok:true}}}
  return {value:r.from===me.role?{answer:r.answer}:{offer:r.offer}}
  },act!=='read')
 }
 async function run(role,op,b,token,ip,emit){
  if(op==='config')return accountsApi.challenge(role,b.recovery===true)
  if(op==='signin')return accountsApi.signIn(role,b,ip)
  if(op==='logout'){if(token)await accountsApi.logout(token);return {}}
  if(op==='sync'&&role!=='admin'&&store.hydrate){
   const {me,settings,rings,view}=await store.hydrate(role,token,b)
   return {me,rings,view,ai:me.signedIn&&!!(await config.read(settings)).sarvam}
  }
  const me=await accountsApi.user(role,token)
  if(op==='guide')return guidance.guide(b.topic)
  if(op==='events')return {me}
  if(op==='settings'){
   check(me.admin,'forbidden')
   if(b.save)return config.update(b)
   const {client,cap,sarvam}=await config.read()
   return {client,cap,enabled:!!sarvam,spend:await store.spend()}
  }
  const settings=await config.read()
  async function snapshot(result){
   const view=await store.view(me,result===undefined?b.rev:undefined,b.area)
   const rings=me.signedIn&&!me.admin?await store.rings(me.id):[]
   return {me,rings,ai:!!settings.sarvam&&me.signedIn,result,view}
  }
  if(op==='sync')return snapshot()
  check(me.signedIn,'locked')
  if(['speak','assist','transcribe'].includes(op)){
   check(settings.sarvam,'disabled')
   check(b.consent===true,'consent')
   check(await store.allowAi(settings.cap,me.id,op),'limit')
   const ai=require('./assistant.cjs')({...opts,store,emit,env:{SARVAM_ENABLED:'yes',SARVAM_API_KEY:settings.sarvam,SARVAM_DAILY_LIMIT:settings.cap}})
   return ai.handle(op,b,me,{jobs:b.job?[await store.getJob(b.job)].filter(Boolean):[]})
  }
  if(op==='signal')return signal(me,b)
  check(op==='action','invalid')
  const {command:c,key}=b
  check(c&&permissions[role]?.includes(c.op),'forbidden')
  check(typeof key==='string'&&/^[a-z0-9-]{16,80}$/i.test(key))
  const result=await store.command(me,c,key)
  if(result?.codeError)throw Error(result.codeError)
  return snapshot(result)
 }
 return {run}
}
module.exports=market
