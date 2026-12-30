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
 const db=await store({...cfg,secret:uid()})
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
   if(x.response_format)return Response.json({choices:[{message:{content:'{"question":"మీకు ఈ పని సరిపోతుందా?"}'}}]})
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
  const wanted={op:'interest',area,service:'helper',date:order.date,hour:7,qty:1,active:true}
  for(const change of [{hour:8},{date:GS.day(-1)},{qty:0},{qty:2.2},{hour:16,qty:6}]){
   await assert.rejects(cmd('customer',c,{...wanted,...change}),/busy/)
  }
  assert.deepEqual((await read('customer',c)).interest,[])
  await cmd('customer',c,{...wanted,hour:9})
  await cmd('customer',c,wanted)
  assert.deepEqual((await read('customer',c)).interest.map(r=>({...r})),[{area,service:'helper',date:order.date,hour:7,qty:1}])
  assert.deepEqual(Object.keys((await read('admin',admin)).interest[0]).sort(),['area','count','service'])
  const second=await create('customer')
  assert.deepEqual((await read('customer',second)).interest,[])
  await cmd('customer',c,{...wanted,active:false})
  assert.deepEqual((await read('customer',c)).interest,[])
  await cmd('customer',c,wanted)
  const reqId=uid()
  const results=await Promise.all([cmd('customer',c,order,reqId),cmd('customer',c,order,reqId)])
  assert.equal(results[0].result[0],results[1].result[0])
  assert.deepEqual((await read('customer',c)).interest,[])
  console.log('PASS valid future slots, update, withdrawal, privacy and automatic removal on order')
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
  const begin=async()=>{
   const ch=await call('customer','config')
   const first=await call('customer','signin',{method:'google',challenge:ch.challenge,credential:ch.nonce})
   assert(first.needsMobile&&!first.token&&first.expires>Date.now())
   return {method:'finishGoogle',pending:first.pending,phone:'+91 90000 00000'}
  }
  const signup=await begin()
  await assert.rejects(call('customer','sync',{},signup.pending),/locked/)
  await assert.rejects(call('customer','signin',{...signup,phone:'90'}),/mobile/)
  const registered=await call('customer','signin',signup)
  assert.equal((await call('customer','sync',{},registered.token)).me.phone,'9000000000')
  await assert.rejects(call('customer','signin',signup),/profileExpired/)
  const wrongRole=await begin()
  await assert.rejects(call('provider','signin',wrongRole),/profileExpired/)
  const expired=uid()+uid()+'abcd'
  await db.challenge(expired,'profile:customer:'+require('./auth.cjs').digest('123456-simulation.apps.googleusercontent.com'),'customer:google:'+uid(),Date.now()-1000)
  await assert.rejects(call('customer','signin',{...signup,pending:expired}),/profileExpired/)
  for(const value of ['९०००००००००','౯౦౦౦౦౦౦౦౦౦','0091 90000-00000','09000000000'])assert.equal(GS.mobileNumber(value),'9000000000')
  console.log('PASS Google enrolment requires mobile, retry, role isolation, one-time use and expiry')
  const ai=(op,data)=>call('customer',op,{lang:'te',consent:true,...data},c)
  assert.equal((await ai('assist',{task:'match',text:'tractor'})).service,'tractor')
  assert.equal((await ai('speak',{text:'work'})).audio,'YWJj')
  assert.equal((await ai('transcribe',{type:'audio/webm',audio:'YWJj'})).transcript,'tractor')
  await assert.rejects(ai('assist',{job:j.id,consent:false}),/consent/)
  const brief=(await ai('assist',{job:j.id})).answer
  assert(brief.includes('07:00 IST')&&brief.includes('₹300')&&brief.endsWith('?'))
  await assert.rejects(ai('speak',{text:'work'}),/limit/)
  console.log('PASS simulated Google identity, Sarvam speech, explanations, consent and daily limit')
  let response,plans=0
  const planner=require('./assistant.cjs')({env:{SARVAM_API_KEY:secret,SARVAM_ENABLED:'yes'},request:async(url,opts)=>{
   assert.equal(JSON.parse(opts.body).response_format.type,'json_object')
   plans++
   return Response.json({choices:[{message:{content:response}}]})
  }})
  const plan=(text='ఇంటి పని',role='customer')=>planner.handle('assist',{task:'plan',text,consent:true,lang:'te'},{role,signedIn:true,id:'tester'},{})
  await assert.rejects(plan('9000000000'),/private/)
  await assert.rejects(plan('tractor','provider'),/forbidden/)
  assert.equal(plans,0)
  response='invalid'
  await assert.rejects(plan(),/aiUnavailable/)
  response='{"service":"unknown","confirmed":true}'
  assert.deepEqual(await plan(),{service:null})
  response='{"service":"helper","price":20,"qty":-1,"date":"1970-01-01","hour":8,"confirmed":true}'
  assert.deepEqual(await plan(),{service:'helper',qty:null,date:null,hour:null})
  response='{"service":"plumber","qty":1,"hour":11}'
  for(const text of ['कल सुबह 11 बजे दो घंटे के लिए प्लंबर चाहिए।','प्लंबर २ घंटे','plumber for 2 hours','రేపు 11 గంటలకు రెండు గంటలు ప్లంబర్ కావాలి']){
   assert.equal((await plan(text)).qty,2,text)
  }
  for(const text of ['plumber 2-3 hours','plumber for 2.5 hours','plumber 7 hours'])assert.equal((await plan(text)).qty,null)
  response='{"service":"bath","qty":3}'
  assert.equal((await plan('clean three bathrooms in two hours')).qty,3)
  const askWork=()=>planner.handle('assist',{job:j.id,lang:'en',consent:true},{id:j.worker,role:'provider',signedIn:true},{jobs:[j]})
  for(const text of ['I booked it.','Pay ₹50?','Send OTP?','Can you visit on 2026-12-30?']){
   response=JSON.stringify({question:text})
   assert.deepEqual(await askWork(),{fallback:true})
  }
  response='{"question":"Can you confirm the work?"}'
  const draft=(await askWork()).answer
  assert(draft.includes('07:00 IST')&&draft.includes('₹300')&&draft.endsWith('Can you confirm the work?'))
  console.log('PASS explicit hourly durations across languages, trusted quote facts and unsafe draft fallback')
  response=JSON.stringify({service:'plumber',date:GS.day(0),qty:1,hour:11})
  for(const [text,offset] of [['कल सुबह 11 बजे दो घंटे के लिए प्लंबर चाहिए।',1],['రేపు ప్లంబర్',1],['plumber TOMORROW',1],['plumber the day after tomorrow',2],['ప్లంబర్ ఎల్లుండి',2],['आज प्लंबर',0],['today or tomorrow',null],['आज या कल',null]]){
   const r=await planner.handle('assist',{task:'plan',text,consent:true,lang:'hi'},{role:'customer',signedIn:true,id:'dates'},{})
   assert.equal(r.date,offset===null?null:GS.day(offset),text)
   if(text.includes('दो घंटे'))assert.equal(r.qty,2)
  }
  for(const text of ['I need an electrician.','రెండు గంటలు ప్లంబర్ కావాలి','इलेक्ट्रीशियन चाहिए','Fix my tap at 9 am']){
   const r=await planner.handle('assist',{task:'plan',text,consent:true,lang:'en'},{role:'customer',signedIn:true,id:'dates'},{})
   assert.equal(r.date,null)
  }
  console.log('PASS relative IST days override incorrect model calculations and ambiguous or missing dates require review')
  console.log('PASS Sarvam plans reject private data, wrong roles, bad JSON, unsupported services, hours, dates, prices and actions')
  const act=async(role,auth,id,op,rest={})=>{
   const before=GS.by((await read(role,auth)).jobs,id)
   return cmd(role,auth,{op,id,rev:before.rev,...rest})
  }
  await assert.rejects(act('customer',c,j.id,'paidByUser'),/state/)
  await assert.rejects(act('provider',s,j.id,'assign',{name:'QA Worker'}),/consent/)
  await assert.rejects(cmd('provider',s2,{op:'assign',id:j.id,rev:(await read('customer',c)).jobs[0].rev,name:'QA Worker',consent:true}),/forbidden/)
  await act('provider',s,j.id,'assign',{name:'QA Worker',consent:true})
  await assert.rejects(act('provider',s,j.id,'go'),/assignment/)
  await act('customer',c,j.id,'workerChoice',{accept:false})
  await assert.rejects(act('provider',s,j.id,'go'),/assignment/)
  await act('provider',s,j.id,'assign',{name:'New Worker',consent:true})
  await act('customer',c,j.id,'workerChoice',{accept:true})
  await act('provider',s,j.id,'go')
  await assert.rejects(act('provider',s,j.id,'assign',{self:true}),/state/)
  await assert.rejects(act('provider',s,j.id,'start'),/early/)
  // Advance only this isolated test process, never the deployed service or real jobs.
  const clock=Date.now
  try{
   Date.now=()=>Date.parse(j.date+'T07:00:00+05:30')
   await act('provider',s,j.id,'start')
   Date.now=()=>Date.parse(j.date+'T08:23:07+05:30')
   await act('provider',s,j.id,'finish')
  }finally{Date.now=clock}
  const inspect=()=>act('customer',c,j.id,'issueCode',{inspected:true})
  const review=async()=>GS.by((await read('customer',c)).jobs,j.id)
  assert.equal((await review()).finishedAt-(await review()).startedAt,4987000)
  await assert.rejects(act('customer',c,j.id,'complete'),/forbidden/)
  await assert.rejects(act('provider',s,j.id,'issueCode',{inspected:true}),/forbidden/)
  await assert.rejects(act('customer',c,j.id,'issueCode'),/consent/)
  await inspect()
  assert.match((await review()).completionCode,/^\d{6}$/)
  for(const [role,token] of [['provider',s],['admin',admin]])assert(!('completionCode' in GS.by((await read(role,token)).jobs,j.id)))
  const verifyCode=code=>act('provider',s,j.id,'verifyCode',{code})
  await assert.rejects(act('customer',c,j.id,'verifyCode',{code:(await review()).completionCode}),/forbidden/)
  await act('customer',c,j.id,'revokeCode')
  await assert.rejects(verifyCode('000000'),/expiredCode/)
  await inspect()
  for(let n=0;n<5;n++)await assert.rejects(verifyCode('000000'),n===4?/expiredCode/:/wrongCode/)
  assert(!(await review()).completionCode)
  await inspect()
  const firstCode=(await review()).completionCode
  try{
   Date.now=()=>clock()+601000
   await assert.rejects(verifyCode(firstCode),/expiredCode/)
  }finally{Date.now=clock}
  await act('customer',c,j.id,'issue',{reason:'Check final work'})
  await assert.rejects(inspect(),/state/)
  await act('admin',admin,j.id,'resolve',{reason:'Both sides agreed'})
  await assert.rejects(verifyCode(firstCode),/expiredCode/)
  await inspect()
  await verifyCode((await review()).completionCode)
  assert(!(await review()).completionCode)
  await assert.rejects(verifyCode(firstCode),/state/)
  console.log('PASS worker consent, approval, rejection, elapsed time, private expiring completion code, lockout, dispute and replay')
  await act('customer',c,j.id,'paidByUser')
  await act('provider',s,j.id,'release',{checked:true})
  await act('customer',c,j.id,'rate',{stars:4})
  await assert.rejects(act('provider',s,j.id,'release',{checked:true}),/state/)
  const receipt=(await read('customer',c)).jobs[0]
  assert.equal(receipt.state,'paid');assert.equal(receipt.receipt.amount,300)
  assert.equal((await read('provider',s)).jobs[0].rating,4)
  console.log('PASS early-start and early-payment guards, completion, dispute, cash receipt and rating')
  const offer=async(token,service,price)=>{
   const ref=(await cmd('provider',token,{...application,service,price})).result
   await cmd('admin',admin,{...verify,id:ref})
   return ref
  }
  const shop=await offer(s,'compost',200),haul=await offer(s2,'haul',400)
  const stock=async()=>GS.by((await read('provider',s)).listings,shop).stock
  await cmd('provider',s,{op:'stock',id:shop,stock:14})
  const bundle={...order,date:GS.day(2),lines:[
   {service:'compost',provider:shop,hour:7,total:2200,qty:11},
   {service:'haul',provider:haul,hour:11,total:800,qty:2,bundle:true}
  ]}
  const invalid=structuredClone(bundle);invalid.lines[1].total=600
  await assert.rejects(cmd('customer',c,invalid),/price/)
  assert.equal(await stock(),14)
  const pair=(await cmd('customer',c,bundle)).result
  assert.equal(await stock(),3)
  assert.equal(GS.by((await read('provider',s2)).jobs,pair[1]).total,800)
  await act('customer',c,pair[0],'cancel')
  assert.equal(await stock(),14)
  assert.equal(GS.by((await read('provider',s2)).jobs,pair[1]).state,'cancelled')
  console.log('PASS compost and tractor order, atomic stale-price rejection and stock restoration')
  async function verifyFarmBookings(){
   const farmListing=async(token,service,name,price)=>{
    const ref=(await cmd('provider',token,{...application,base:'wana',areas:['wana'],slots:[7,9,11,14,16],service,name,price})).result
    await cmd('admin',admin,{...verify,id:ref})
    return ref
   }
   const tractor=await farmListing(s,'tractor','QA Tractor',1000)
   const crew=await farmListing(s,'workers','QA Crew',500)
   const other=await farmListing(s2,'workers','Other Crew',500)
   const farm={...order,area:'wana',date:GS.day(3),together:true,consult:false,lines:[
    {service:'tractor',provider:tractor,hour:7,qty:1,total:1000},
    {service:'workers',provider:crew,hour:7,qty:1,total:500}
   ]}
   const [plough,team]=farm.lines,independent={...team,provider:other}
   const preview=await read('customer',c)
   const problem=lines=>GS.cartIssue(preview,lines,'wana',farm.date,'customer')
   assert(GS.farmPair(preview,farm.lines))
   assert(!problem(farm.lines)&&!problem([team,plough]))
   assert(!problem([plough,independent])&&!GS.farmPair(preview,[plough,independent]))
   assert.equal(problem([team,{...plough,hour:14}]).reason,'overlap')
   assert(!problem([team,{...plough,hour:16}]))
   assert.equal(problem([plough,{...team,total:1}]).reason,'price')
   assert.equal(problem([{...team,hour:14}]).reason,'slot')
   const initialJobs=preview.jobs.length
   await assert.rejects(cmd('customer',c,{...farm,together:false}),/busy/)
   for(const lines of [[team,team],[plough,independent],[team,{...plough,hour:9}],[plough,team,independent]]){
    await assert.rejects(cmd('customer',c,{...farm,lines}),/busy/)
   }
   await assert.rejects(cmd('customer',c,{...farm,lines:[plough,{...team,total:1}]}),/price/)
   assert.equal((await read('customer',c)).jobs.length,initialJobs)
   const key=uid(),booked=(await cmd('customer',c,farm,key)).result
   assert.deepEqual((await cmd('customer',c,farm,key)).result,booked)
   const [one,two]=booked
   const both=async(state)=>{
    const {jobs}=await read('customer',c)
    for(const id of booked)assert.equal(GS.by(jobs,id).state,state)
   }
   await both('requested')
   await assert.rejects(cmd('customer',second,farm),/busy/)
   await assert.rejects(cmd('customer',second,{...farm,together:false,lines:[{...plough,hour:14}]}),/busy/)
   await assert.rejects(act('provider',s,one,'accept'),/stale/)
   await assert.rejects(act('provider',s,one,'counter',{hour:7,total:1000}),/state/)
   await assert.rejects(act('customer',c,two,'replace',{provider:other,hour:7,date:farm.date,total:500}),/load/)
   await act('provider',s,two,'message',{text:'Ready with crew'})
   await assert.rejects(act('provider',s,one,'accept',{mate:two,mateRev:1}),/stale/)
   await cmd('provider',s,{op:'availability',id:crew,active:false})
   await assert.rejects(act('provider',s,one,'accept',{mate:two,mateRev:2}),/busy/)
   await both('requested')
   await cmd('provider',s,{op:'availability',id:crew,active:true})
   await act('provider',s,one,'accept',{mate:two,mateRev:2})
   await both('confirmed')
   await act('customer',c,two,'cancel',{mate:one,mateRev:2})
   await both('cancelled')
   const [a,b]=(await cmd('customer',c,{...farm,consult:true,lines:[team,plough]})).result
   await act('provider',s,b,'accept',{mate:a,mateRev:1})
   await assert.rejects(act('customer',c,a,'agree',{mate:b,mateRev:2,total:500}),/price/)
   await act('customer',c,a,'agree',{mate:b,mateRev:2,total:1500})
   assert.equal(GS.by((await read('customer',c)).jobs,b).state,'confirmed')
   await act('provider',s,a,'decline',{mate:b,mateRev:3})
   assert.equal(GS.by((await read('customer',c)).jobs,b).state,'cancelled')
   const separate={...farm,together:false,lines:[plough,independent]}
   const ids=(await cmd('customer',c,separate)).result
   await act('provider',s,ids[0],'accept')
   assert.equal(GS.by((await read('provider',s2)).jobs,ids[1]).state,'requested')
   await act('provider',s2,ids[1],'accept')
   console.log('PASS Wanaparthy 07:00 tractor + workers INR 1500, joint and separate calendars, stale quotes, cancellation, duplicate and overlap guards')
  }
  await verifyFarmBookings()
  const recovery=market(db,{env,identity:async(value,client,nonce,allowed)=>{
   assert.equal(allowed,hash(owner))
   return {subject:uid(),emailHash:value===nonce?allowed:hash('other@example.invalid')}
  }})
  const reset=b=>recovery.run('customer','signin',b,c,'recovery-qa')
  const identify=async(real=true,recover=true)=>{
   const opt=await call('customer','config',{recovery:recover})
   return reset({method:'checkOwner',credential:real?opt.nonce:'other',challenge:opt.challenge})
  }
  await assert.rejects(identify(true,false),/credentials/)
  await assert.rejects(identify(false),/credentials/)
  const {pending}=await identify(),next=uid(),changePass={method:'resetOwner',pending,newPassword:next}
  await assert.rejects(read('admin',pending),/locked/)
  await assert.rejects(reset({...changePass,newPassword:'short'}),/longer/)
  const stale=uid()+uid()+'0000'
  await db.challenge(stale,'owner-reset:'+require('./auth.cjs').digest(login.client+':'+hash(owner))+':verified',uid(),Date.now()-5000)
  await assert.rejects(reset({...changePass,pending:stale}),/profileExpired/)
  const other=(await identify()).pending
  const saved=await Promise.allSettled([reset(changePass),reset({...changePass,pending:other})])
  assert.equal(saved.filter(r=>r.value?.reset).length,1)
  await assert.rejects(reset(changePass),/profileExpired/)
  await assert.rejects(read('admin',admin),/locked/)
  await assert.rejects(call('admin','signin',{...root,password:privatePass}),/credentials/)
  const token=(await call('admin','signin',{...root,password:next})).token
  assert((await read('admin',token)).jobs.length>0)
  assert((await read('customer',c)).jobs.length>0)
  console.log('PASS verified owner reset, role and purpose separation, expiry, simultaneous tickets, one use and revocation')
  await call('provider','logout',{},s);await assert.rejects(read('provider',s),/locked/)
  console.log('PASS account logout and revoked session',cfg.url?'PostgreSQL':'SQLite')
 }finally{await db.close()}
}
run().catch(e=>{console.error(e.name,e.message.slice(0,145),e.stack.split('\n').filter(x=>x.includes('.cjs:')).join('\n'));process.exitCode=1})
