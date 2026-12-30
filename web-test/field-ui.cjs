'use strict'
// Two real Chromium pages and local HTTPS role servers. No live marketplace
// credentials, phone numbers, external ICE services or real orders.
const {fixture,chromium}=require('./private/browser.cjs')
const GS=require('./src/core.js')
const assert=require('node:assert/strict')
const {randomUUID}=require('node:crypto')
const fs=require('node:fs')
const {performance}=require('node:perf_hooks')
const dir=process.env.GS_CLIPS
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const hold=ms=>pause(dir?ms:100)
const marks={}
const mark=label=>{marks[label]=Math.round(performance.now())}
async function record(page,role){
 if(!dir)return ()=>{}
 let active=true
 const capture=async()=>{
  if(!active)return
  try{
   const frame=await page.screenshot({type:'jpeg',quality:90,timeout:3000})
   if(active)fs.writeFileSync(dir+'/'+role+'-'+Math.round(performance.now())+'.jpg',frame)
  }catch{}
  if(active)setTimeout(capture,95)
 }
 capture()
 return ()=>{active=false}
}
async function main(){
 const db=await fixture(),realNow=Date.now
 const browser=await chromium.launch({executablePath:process.env.GS_CHROME||'/usr/bin/google-chrome',
  args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-background-timer-throttling','--allow-loopback-in-peer-connection',
   // Both endpoints run on the same isolated host, without a multicast DNS service.
   '--disable-features=WebRtcHideLocalIpsWithMdns']})
 const errors=[],tokens={},stop=[]
 if(dir)fs.mkdirSync(dir,{recursive:true})
 try{
  for(const origin of Object.values(db.origins))assert.equal(new URL(origin).hostname,'127.0.0.1')
  const setup=await browser.newContext({ignoreHTTPSErrors:true})
  async function api(role,path,data){
   const headers={origin:db.origins[role],'X-GramSetu':'5'}
   if(tokens[role])headers['X-Session']=tokens[role]
   const response=await setup.request.post(db.origins.admin+'/api/'+path,{data,headers})
   const obj=await response.json()
   assert(response.ok(),role+' '+path+' '+obj.error)
   return obj
  }
  await api('admin','signin',{method:'password',email:db.email,password:db.pass,newPassword:db.replacement})
  for(const role of ['customer','provider']){
   tokens[role]=(await api(role,'signin',{method:'create',email:role+'@example.invalid',phone:'9000000000',password:randomUUID()})).token
  }
  const cmd=async(role,command)=>(await api(role,'action',{key:randomUUID(),command})).result
  const lines=[]
  for(const [service,price,name] of [['tractor',1000,'Farm Machines'],['workers',500,'Field Team']]){
   const id=await cmd('provider',{op:'apply',base:'wana',areas:['wana'],name,exp:4,service,price,trained:true,slots:[7,9,11],phone:'9000000000'})
   await cmd('admin',{op:'verify',id,status:'approved',checked:true})
   lines.push({provider:id,service,total:price,hour:7,qty:1})
  }
  const date=GS.day(1)
  const [tractor,crew]=await cmd('customer',{op:'order',area:'wana',date,method:'cash',address:{name:'Sample farmer',landmark:'Field gate'},lines,together:true,consult:false})
  await cmd('provider',{op:'accept',id:tractor,rev:1,mate:crew,mateRev:1})
  async function open(role){
   const page=await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:390,height:810},isMobile:true,hasTouch:true})
   page.setDefaultTimeout(13500)
   page.on('pageerror',err=>errors.push(err.message.slice(0,100)))
   page.on('dialog',d=>d.accept())
   await page.addInitScript(([role,token])=>{
    if(location.hostname==='127.0.0.1')sessionStorage.setItem('gs5.'+role+'.session',token)
   },[role,tokens[role]])
   await page.goto(db.origins.customer+(role==='provider'?'/provider.html':'/'))
   await page.waitForFunction(()=>!!me?.signedIn&&!netBusy)
   await page.evaluate(()=>{peerOptions.config.iceServers=[]})
   return page
  }
  const c=await open('customer'),p=await open('provider')
  const click=async(page,selector)=>{
   const el=page.locator(selector).first()
   await el.waitFor()
   await page.waitForFunction(()=>!netBusy)
   await el.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}))
   await el.click()
   await page.waitForFunction(()=>!netBusy)
  }
  const act=(page,k)=>click(page,'[data-act="'+k+'"]')
  const action=(page,k)=>click(page,'[data-act=jobAction][data-arg="'+k+'"]')
  const jobButton='button[data-act=job][data-arg="'+crew+'"]'
  const shown=(page,selector)=>page.locator(selector).first().waitFor()
  const focus=(page,selector)=>page.locator(selector).first().evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}))
  const fit=async page=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
  await click(c,'[data-act=pickArea][data-arg=wana]')
  await c.fill('#landmark','Field gate')
  await click(c,'[data-submit=address] .primary')
  await c.waitForFunction(()=>scopeLoaded==='wana'&&!netBusy)
  await click(p,'.bar [data-arg=device]')
  await act(p,'soundMode')
  assert.equal(await p.evaluate(()=>audible),false)
  await act(p,'testRing')
  await p.waitForFunction(()=>audioContext?.state==='running')
  await act(p,'textMode')
  for(const lang of ['1','2','0']){
   await p.selectOption('#lang',lang)
   await p.setViewportSize({width:320,height:700})
   await fit(p)
  }
  await act(p,'textMode')
  await p.setViewportSize({width:390,height:810})
  await click(p,'.bar [data-arg=work]')
  await click(c,'.bar [data-arg=jobs]')
  await click(p,jobButton);await click(c,jobButton)
  await focus(p,'.assignment')
  console.log('PASS signed two-role fixture, sound controls and large text at 320px across three languages')
  stop.push(await record(c,'customer'),await record(p,'provider'))
  mark('assign')
  await hold(1100)
  await click(p,'.assignment summary')
  await p.fill('#workerName','Anu')
  await p.check('#workerConsent')
  await focus(p,'.assignment')
  await hold(1250)
  await click(p,'form[data-submit=assign] .primary')
  await shown(c,'[data-act=workerChoice]')
  await focus(c,'.assignment')
  assert(!await p.locator('[data-arg=go]').count())
  await hold(1700)
  await click(c,'[data-act=workerChoice][data-arg=yes]')
  await shown(p,'[data-arg=go]')
  await focus(p,'.assignment')
  assert(await c.evaluate(id=>!job(id).assignment,tractor))
  await hold(1400)
  console.log('PASS provider assigns a different worker to just one of the two services, customer approval gates departure')
  await focus(c,'[data-act=dialWeb]')
  await focus(p,'[data-act=dialWeb]')
  // Capture only the generated ringtone, before microphone access.
  await p.evaluate(()=>{
   const ctx=audioContext,monitor=ctx.createAnalyser(),make=ctx.createGain.bind(ctx)
   window.soundProbe={monitor,peak:0}
   if(typeof MediaRecorder==='function'){
    soundProbe.destination=ctx.createMediaStreamDestination()
    soundProbe.data=[]
    soundProbe.rec=new MediaRecorder(soundProbe.destination.stream)
    soundProbe.rec.ondataavailable=ev=>soundProbe.data.push(ev.data)
   }
   ctx.createGain=()=>{
    const g=make();g.connect(monitor)
    if(soundProbe.destination)g.connect(soundProbe.destination)
    return g
   }
   const data=new Float32Array(monitor.fftSize)
   soundProbe.id=setInterval(()=>{monitor.getFloatTimeDomainData(data);soundProbe.peak=Math.max(soundProbe.peak,...data)},30)
  })
  mark('call')
  await hold(800)
  mark('audio')
  await p.evaluate(()=>soundProbe.rec?.start())
  await act(c,'dialWeb')
  await p.waitForFunction(()=>ringKey.startsWith('in')&&soundProbe.peak>0.005)
  await c.waitForFunction(()=>ringKey.startsWith('out'))
  await hold(2900)
  await act(p,'pickUp')
  await Promise.all([p,c].map(page=>page.waitForFunction(()=>live?.connected&&!ringKey&&!alertVoices.size&&!!document.getElementById('remoteVoice').srcObject))).catch(async err=>{
   for(const page of [c,p])console.log('Test ICE state',await page.evaluate(()=>[live?.pc?.iceConnectionState,live?.pc?.signalingState,live?.pc?.localDescription?.sdp.match(/^a=candidate/gm)?.length]))
   throw err
  })
  await Promise.all([p,c].map(page=>page.waitForFunction(async()=>{
   const stats=await live.pc.getStats()
   return Array.from(stats.values()).some(r=>r.type==='inbound-rtp'&&r.kind==='audio'&&r.packetsReceived>0)
  })))
  await hold(1000)
  await act(c,'mute');assert(await c.evaluate(()=>live.muted))
  await hold(1000)
  await act(c,'hangup')
  await p.waitForFunction(()=>!live&&!ringKey)
  const track=await p.evaluate(async()=>{
   clearInterval(soundProbe.id)
   if(!soundProbe.rec)return
   const stopped=new Promise(ok=>soundProbe.rec.onstop=ok)
   soundProbe.rec.stop();await stopped
   return await new Promise(ok=>{const reader=new FileReader();reader.onload=()=>ok(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(soundProbe.data))})
  })
  if(dir&&track)fs.writeFileSync(dir+'/ring.webm',Buffer.from(track,'base64'))
  if(dir)assert(track,'Missing ringtone recording')
  await hold(600)
  mark('endCall')
  console.log('PASS genuine WebRTC between two Chromium sessions, fake microphones, measured incoming audio, ringback, answer, mute and hang-up')
  await act(c,'dialWeb')
  await shown(p,'[data-act=quietRing]')
  await act(p,'quietRing');assert.equal(await p.evaluate(()=>ringKey),'')
  await act(p,'declineRing')
  await c.waitForFunction(()=>!live&&!ringKey)
  console.log('PASS silence and decline stop both call indicators')
  await action(p,'go')
  // Move only these disposable test clocks. Do not wait for tomorrow or alter the host.
  const advance=async when=>{
   const offset=Date.parse(date+'T'+when+'+05:30')-realNow()
   Date.now=()=>realNow()+offset
   for(const page of [c,p])await page.evaluate(delta=>{
    window.realClock??=Date.now.bind(Date)
    Date.now=()=>realClock()+delta
   },offset)
  }
  await advance('07:00:00')
  await focus(p,'[data-arg=start]')
  mark('finish')
  await hold(900)
  await action(p,'start')
  await shown(c,'#elapsedWork')
  for(const page of [p,c])await focus(page,'#elapsedWork')
  await hold(1100)
  await advance('08:23:07')
  await action(p,'finish')
  await shown(c,'#inspected')
  for(const page of [p,c])await focus(page,'.completion')
  const duration=await c.innerText('#elapsedWork')
  assert.match(duration,/1 hr 23 min/)
  await hold(1300)
  await c.check('#inspected');await click(c,'[data-submit=issueCode] button.primary')
  await shown(p,'#workOtp')
  assert(await p.evaluate(()=>!('completionCode' in job(current))))
  await focus(c,'.completion');await focus(p,'.completion')
  await hold(1200)
  await p.fill('#workOtp','000000')
  await click(p,'[data-submit=verifyCode] button.primary')
  await shown(p,'#codeError:not(:empty)')
  await hold(900)
  const code=await c.innerText('.workCode')
  assert.equal(code.length,6)
  await p.fill('#workOtp',code)
  await hold(900)
  await click(p,'[data-submit=verifyCode] button.primary')
  await c.waitForFunction(()=>job(current)?.state==='due')
  for(const page of [c,p]){
   await focus(page,'.workTime')
   assert.equal(await page.innerText('#elapsedWork'),duration)
   assert(!await page.locator('.workCode,#workOtp').count())
   await fit(page)
  }
  await hold(1800)
  mark('done')
  for(const page of [c,p]){
   await page.reload()
   await page.waitForFunction(id=>job(id)?.verifiedAt&&job(id).state==='due',crew)
   assert(await page.evaluate(id=>!job(id).completionCode&&job(id).assignment.name==='Anu',crew))
  }
  assert.deepEqual(errors,[])
  console.log('PASS completion time excludes approval wait, wrong-code retry, verification, no automatic payment, both roles after reload')
 }finally{
  Date.now=realNow
  stop.forEach(fn=>fn())
  if(dir)fs.writeFileSync(dir+'/marks.json',JSON.stringify(marks))
  await browser.close();await db.close()
 }
}
main().catch(err=>{console.error(err.name,err.message.slice(0,280),err.stack.split('\n').filter(x=>x.includes('field-ui.cjs:')).slice(-3));process.exitCode=1})
