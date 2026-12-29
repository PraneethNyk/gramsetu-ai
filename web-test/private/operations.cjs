'use strict'
const {lookup}=require('../src/resources.js')
function operations(store,env,request){
 const listeners=new Map(),timers=[],sample=[]
 let ticking=false,working=false,last=0,checkedAt=0,lastWarn=0,total=0,errors=0,dropped=0
 const log=(event,fields={})=>console.log(JSON.stringify({event,...fields}))
 function stats(){
  const times=sample.filter(x=>!x.ai).map(x=>x.ms).sort((a,b)=>a-b)
  return {requests:total,failures:errors,clients:listeners.size,streamDrops:dropped,window:sample.length,nonAiP95:times[Math.ceil(times.length*.95)-1]||0,errorRate:sample.filter(x=>x.bad).length/Math.max(1,sample.length)}
 }
 function observe(path,status,ms){
  const bad=status>=500
  total++;if(bad)errors++
  const ai=['/api/assist','/api/speak','/api/transcribe'].includes(path)
  sample.push({ms,bad,ai});if(sample.length>1000)sample.shift()
  if(env.RENDER||env.GS_LOG==='yes')log('request',{path:/^\/api\/[a-z]{2,12}$/.test(path)?path:'page',status,ms})
  if(sample.length>=100&&Date.now()-checkedAt>=5000&&Date.now()-lastWarn>60000){
   checkedAt=Date.now()
   const s=stats()
   if(s.errorRate>=.005||s.nonAiP95>=500){
    lastWarn=Date.now();log('slo_alert',s)
    if(env.GS_ALERT_URL?.startsWith('https://'))fetch(env.GS_ALERT_URL,{method:'POST',redirect:'error',signal:AbortSignal.timeout(3000),headers:{'content-type':'application/json'},body:JSON.stringify({service:'gramsetu',...s})}).catch(()=>log('alert_delivery_failed'))
   }
  }
 }
 function watch(res,me,b,common){
  if(listeners.size>=3000)throw Error('limit')
  if(b.area!=null&&(typeof b.area!=='string'||b.area.length>60))throw Error('invalid')
  res.writeHead(200,{...common,'Cache-Control':'private, no-store, no-transform','Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
  const client={scope:store.scope(me,b.area),rev:Number.isInteger(b.rev)?b.rev:0,start:Date.now(),beat:Date.now()}
  listeners.set(res,client)
  res.write(': connected\n\n')
  res.on('close',()=>listeners.delete(res))
 }
 async function tick(){
  if(!listeners.size||ticking)return
  ticking=true
  try{
   const min=Math.min(...Array.from(listeners.values(),c=>c.rev))
   const changes=new Map((await store.since(min)).map(x=>[x.scope,x.rev]))
   const latest=Math.max(min,...changes.values())
   const now=Date.now()
   for(const [res,c] of listeners){
    if(now-c.start>240000||res.destroyed){res.end();listeners.delete(res);continue}
    const rev=Math.max(...c.scope.map(k=>changes.get(k)||0))
    if(rev>c.rev||now-c.beat>15000){
     if(!res.write(rev>c.rev?'data: '+rev+'\n\n':': keepalive\n\n')){res.end();listeners.delete(res);dropped++}
     c.beat=now
    }
    c.rev=Math.max(c.rev,latest)
   }
  }catch{if(Date.now()-last>30000){log('sync_error');last=Date.now()}}finally{ticking=false}
 }
 async function work(){
  if(working)return
  working=true
  try{await store.work(topic=>lookup(topic,request))}catch{log('queue_failure')}finally{working=false}
 }
 function start(){
  if(!store)return
  timers.push(setInterval(tick,400).unref(),setInterval(work,2500).unref(),setInterval(()=>store.cleanup().catch(()=>log('expiry_failed')),300000).unref())
 }
 function stop(){timers.forEach(clearInterval);for(const res of listeners.keys())res.end();listeners.clear()}
 return {watch,start,stop,observe,stats}
}
module.exports=operations
