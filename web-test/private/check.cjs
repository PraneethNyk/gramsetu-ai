'use strict'
const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const {randomBytes}=require('node:crypto')
const store=require('./store.cjs'),market=require('./market.cjs')
const {passwordHash}=require('./auth.cjs'),{hash}=require('./google.cjs')
const GS=require('../src/core.js')
const uid=()=>randomBytes(15).toString('hex')
async function run(){
 if(process.env.RENDER==='true'||process.env.DATABASE_URL){
  execFileSync('npm',['install','--omit=dev','--ignore-scripts','--no-audit','--no-fund'],{cwd:require('node:path').join(__dirname,'..'),stdio:'inherit'})
 }
 // Use a fresh local store or the isolated CI database only. Never touch deployment data.
 const cfg=process.env.GS_CI_STORE&&process.env.CI==='true'&&process.env.RENDER!=='true'?{url:process.env.GS_CI_STORE}:{dbfile:':memory:'}
 const db=await store(cfg)
 try{
  const setup=uid(),privatePass=uid(),owner='ops@example.invalid',secret=uid()
  const env={GS_TEAM_SECRET:uid(),GS_OPERATOR_EMAIL_SHA256:hash(owner),GS_ADMIN_PASSWORD_HASH:await passwordHash(setup)}
  const request=async(url,o)=>{
   assert.equal(o.headers['api-subscription-key'],secret)
   if(url.endsWith('speech-to-text')){
    assert.equal(o.body.get('model'),'saaras:v4');return Response.json({transcript:'tractor'})
   }
   const x=JSON.parse(o.body)
   if(url.endsWith('text-to-speech')){
    assert.equal(x.model,'bulbul:v3');return Response.json({audios:['YWJj']})
   }
   assert.equal(x.model,'sarvam-105b')
   return Response.json({choices:[{message:{content:'tractor'}}]})
  }
  const instance=market(db,{env,request,identity:async(credential,client,nonce)=>{
   assert.equal(credential,nonce);assert(client.endsWith('.apps.googleusercontent.com'));return {subject:uid()}
  }})
  const call=(role,op,b={},token='')=>instance.run(role,op,b,token,'127.0.0.1')
  const root={method:'password',email:owner,password:setup}
  await assert.rejects(call('admin','signin',root),/rotate/)
  const admin=(await call('admin','signin',{...root,newPassword:privatePass})).token
  await assert.rejects(call('admin','signin',root),/credentials/)
  await assert.rejects(call('admin','signin',{...root,email:'wrong@example.invalid',password:privatePass}),/credentials/)
  const create=async role=>(await call(role,'signin',{method:'create',email:uid()+'@example.invalid',password:uid(),phone:'9000000000'})).token
  const c=await create('customer'),s=await create('provider'),s2=await create('provider')
  const cmd=(r,t,command,key=uid())=>call(r,'action',{command,key},t)
  const read=(r,t)=>call(r,'sync',{},t).then(x=>x.view)
  await assert.rejects(read('admin',c),/locked/)
  await assert.rejects(call('customer','settings',{},c),/forbidden/)
  const guest=await read('customer','')
  assert.equal(guest.listings.length,0)
  await assert.rejects(cmd('customer','',{op:'order'}),/locked/)
  const newArea=await cmd('admin',admin,{op:'addArea',name:'QA Village',pin:'509120',mandal:'QA Mandal'})
  const area=newArea.result
  await cmd('admin',admin,{op:'place',id:area,open:true})
  assert(GS.by((await read('customer','')).places,area).open)
  const application={op:'apply',service:'helper',name:'QA provider',price:255,slots:[7,9,11],exp:2,phone:'9000000000',areas:[area],base:area,trained:true}
  const id=(await cmd('provider',s,application)).result
  assert.equal((await read('customer',c)).listings.length,0)
  assert.equal((await read('admin',admin)).listings[0].status,'pending')
  const verify={op:'verify',id,status:'approved',checked:true}
  await assert.rejects(cmd('provider',s,verify),/forbidden/)
  await cmd('admin',admin,verify)
  const listing=async()=>GS.by((await read('customer',c)).listings,id)
  assert.equal((await listing()).price,255)
  assert(!(await listing()).phone)
  await cmd('provider',s,{...application,id,op:'roster',price:300})
  assert.equal((await listing()).price,300)
  await assert.rejects(cmd('provider',s2,{op:'availability',id,active:false}),/forbidden/)
  await cmd('provider',s,{op:'availability',id,active:false})
  assert(!(await listing()))
  await cmd('provider',s,{op:'availability',id,active:true})
  await cmd('admin',admin,{op:'switch',id:area,service:'helper',active:false})
  assert(!(await listing()))
  await cmd('admin',admin,{op:'switch',id:area,service:'helper',active:true})
  console.log('PASS coverage, approval and provider rates, privacy and availability sync without any Admin browser')
  const order={op:'order',area,address:{name:'QA customer',landmark:'near the gate'},method:'cash',date:GS.day(1),consult:true,lines:[{service:'helper',provider:id,hour:7,total:300,qty:1}]}
  const reqId=uid()
  const results=await Promise.all([cmd('customer',c,order,reqId),cmd('customer',c,order,reqId)])
  assert.equal(results[0].result[0],results[1].result[0])
  await assert.rejects(cmd('customer',c,order),/busy/)
  const work=(await read('provider',s)).jobs
  assert.equal(work.length,1);assert(!work[0].address);assert.equal((await read('provider',s2)).jobs.length,0)
  const j=work[0]
  await cmd('provider',s,{op:'accept',id:j.id,rev:j.rev})
  const q=(await read('customer',c)).jobs[0]
  await cmd('customer',c,{op:'agree',id:q.id,rev:q.rev,total:q.total})
  const nextInstance=market(db,{env})
  assert.equal((await nextInstance.run('admin','sync',{},admin,'localhost')).view.jobs[0].state,'confirmed')
  assert.equal((await read('provider',s)).jobs[0].address.name,'QA customer')
  console.log('PASS duplicate submission, booking collision, confirmation and account isolation')
  await call('admin','settings',{save:true,client:'123456-simulation.apps.googleusercontent.com',key:secret,ack:true,cap:4},admin)
  assert(!(await db.settings()).includes(secret))
  const login=await call('customer','config')
  const g={method:'google',challenge:login.challenge,credential:login.nonce,phone:'9000000000'}
  assert((await call('customer','signin',g)).token)
  await assert.rejects(call('customer','signin',g),/credentials/)
  const ai=(op,data)=>call('customer',op,{lang:'te',consent:true,...data},c)
  assert.equal((await ai('assist',{task:'match',text:'tractor'})).service,'tractor')
  assert.equal((await ai('speak',{text:'work'})).audio,'YWJj')
  assert.equal((await ai('transcribe',{type:'audio/webm',audio:'YWJj'})).transcript,'tractor')
  await assert.rejects(ai('assist',{job:j.id,consent:false}),/consent/)
  assert((await ai('assist',{job:j.id})).answer)
  await assert.rejects(ai('speak',{text:'work'}),/limit/)
  console.log('PASS simulated Google identity, Sarvam speech, explanations, consent and daily limit')
  await call('provider','logout',{},s);await assert.rejects(read('provider',s),/locked/)
  console.log('PASS account logout and revoked session',cfg.url?'PostgreSQL':'SQLite')
 }finally{await db.close()}
}
run().catch(e=>{console.error(e.name,e.message.slice(0,145),e.stack.split('\n').filter(x=>x.includes('.cjs:')).join('\n'));process.exitCode=1})
