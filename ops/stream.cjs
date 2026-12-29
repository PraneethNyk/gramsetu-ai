'use strict'
// Isolated streaming transport measurement. No external model call.
const {operator,sites}=require('../web-test/private/operator.cjs')
const open=require('../web-test/private/store.cjs')
const {digest}=require('../web-test/private/auth.cjs')
const {randomBytes}=require('node:crypto')
const assert=require('node:assert/strict')
const id=()=>randomBytes(32).toString('hex')
async function main(){
 const env={GS_TEAM_SECRET:id()},token=id(),store=await open({dbfile:':memory:',secret:env.GS_TEAM_SECRET})
 const request=async url=>{
  assert.equal(url,'https://api.sarvam.ai/v2/chat/completions')
  return new Response(new ReadableStream({start(c){
   const write=s=>c.enqueue(Buffer.from('data: '+s+'\n\n'))
   const delta=content=>JSON.stringify({choices:[{delta:{content}}]})
   setTimeout(()=>write(delta('Read ')),60)
   setTimeout(()=>{write(delta('the notice.'));write('[DONE]');c.close()},120)
  }}),{headers:{'content-type':'text/event-stream'}})
 }
 const srv=operator({role:'admin',store,env,request})
 try{
  await store.create({id:'fixture',role:'customer',mobile:'9000000000',identity:'qa'})
  await store.issue('fixture',digest(token),Date.now()+120000)
  await require('../web-test/private/settings.cjs')(store,env).update({cap:24,ack:true,key:id()})
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok))
  const call=()=>fetch('http://127.0.0.1:'+srv.address().port+'/api/assist',{method:'POST',headers:{'X-GramSetu':'5','X-Session':token,'Content-Type':'application/json',origin:sites.customer},body:JSON.stringify({topic:'ssc',lang:'en',question:'What should I check?',consent:true,stream:true})})
  const values=[]
  for(let i=0;i<20;i++){
   const start=performance.now(),r=await call()
   assert(r.ok)
   let first,out=''
   for await(const part of r.body){
    out+=Buffer.from(part).toString()
    if(!first&&out.includes('Read'))first=performance.now()-start
   }
   assert(first&&out.includes('Read the notice.')&&out.includes('"done":true'))
   values.push(first)
  }
  assert.equal((await call()).status,429)
  console.log('PASS mock HTTP TTFT, 20 sequential, 60 ms injected first chunk. p95 ms',Math.round(values.sort((a,b)=>a-b)[18]),'and per-user quota enforced')
 }finally{srv.stopEvents();srv.close();await store.close()}
}
main().catch(e=>{console.error(e.name,e.message);process.exitCode=1})
