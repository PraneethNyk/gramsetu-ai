'use strict'
// Simulated Google UI and a signed local credential fixture, with zero third-party calls.
const assert=require('node:assert/strict')
const {fixture,chromium}=require('./private/browser.cjs')
const {googleIdentity,hash}=require('./private/google.cjs')
const {generateKeyPairSync,sign}=require('node:crypto')
const client='123456-qa.apps.googleusercontent.com'
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
const issue=(nonce,patch={})=>{
 const now=Math.floor(Date.now()/1000)
 const data=encode({alg:'RS256',kid:'local'})+'.'+encode({iss:'https://accounts.google.com',aud:client,sub:'recipient',exp:now+90,iat:now,email_verified:true,email:'recipient@example.invalid',nonce,...patch})
 return data+'.'+sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url')
}
const validate=(token,aud,nonce,allowed='')=>googleIdentity(token,aud,nonce,allowed,async kid=>kid==='local'?publicKey:null)
async function main(){
 const nonce='local-nonce'
 assert((await validate(issue(nonce),client,nonce)).subject)
 for(const value of [{aud:'elsewhere'},{email_verified:false},{exp:1},{nonce:'different'}]){
  await assert.rejects(validate(issue(nonce,value),client,nonce),/identity/)
 }
 console.log('PASS local signed identity fixture, audience, email, expiry and nonce checks')
 const calls=[]
 const request=async (url,opts)=>{
  if(!url.startsWith('https://api.sarvam.ai/'))return new Response('',{status:503})
  calls.push(url.split('/').pop())
  if(url.endsWith('speech-to-text'))return Response.json({transcript:'plumber'})
  if(url.endsWith('text-to-speech'))return Response.json({audios:['YWJj']})
  if(JSON.parse(opts.body).response_format)return Response.json({choices:[{message:{content:'{"service":"plumber","qty":null,"date":null,"hour":null}'}}]})
  return Response.json({choices:[{message:{content:'Read the official notice.'}}]})
 }
 const owner={email:'owner@example.invalid',hd:'example.invalid',sub:'local-owner'}
 for(const patch of [{...owner,email:'other@example.invalid'},{...owner,hd:''},{...owner,email_verified:false}]){
  await assert.rejects(validate(issue(nonce,patch),client,nonce,hash(owner.email)),/identity/)
 }
 const db=await fixture({client,request,identity:async (value,aud,nonce,allowed)=>validate(issue(value,allowed?owner:{}),aud,nonce,allowed)})
 const browser=await chromium.launch({executablePath:process.env.GS_CHROME||'/usr/bin/google-chrome'})
 try{
  for(const role of ['customer','provider']){
   const page=await browser.newPage({viewport:{width:360,height:740},colorScheme:'dark',isMobile:true,hasTouch:true,ignoreHTTPSErrors:true})
   page.setDefaultTimeout(12000)
   const errors=[],dialogs=[]
   page.on('dialog',async d=>{dialogs.push(d.type());await d.dismiss()})
   await page.addInitScript(()=>{
    window.Audio=class{async play(){}pause(){}}
    window.micRequests=0
    Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:async()=>{
     window.micRequests++
     return {getTracks:()=>[{stop(){}}]}
    }}})
    window.MediaRecorder=class {
     start(){this.state='recording';this.mimeType='audio/webm'}
     stop(){this.state='inactive';this.ondataavailable({data:new Blob(['fixture'])});this.onstop()}
    }
   })
   const photo=async name=>{if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/'+role+'-'+name+'.png'})}
   const idle=async()=>page.waitForFunction(()=>!netBusy)
   const keyboard=async id=>{
    await page.focus('#'+id)
    await page.setViewportSize({width:360,height:342})
    await page.waitForFunction(id=>{
     const el=document.getElementById(id),r=el.getBoundingClientRect()
     return document.documentElement.classList.contains('typing')&&r.top>=0&&r.bottom<=innerHeight&&el.form.querySelector('button.primary').getBoundingClientRect().bottom<=innerHeight
    },id)
    assert.equal(await page.locator('#'+id).evaluate(el=>getComputedStyle(el).webkitTextFillColor),'rgb(18, 53, 44)')
    assert.equal(await page.locator('.bar:visible').count(),0)
    await photo(id)
    await page.setViewportSize({width:360,height:740})
    await page.waitForFunction(()=>!document.documentElement.classList.contains('typing'))
   }
   page.on('pageerror',e=>errors.push(e.name))
   await page.route('https://accounts.google.com/gsi/client',route=>route.fulfill({contentType:'text/javascript',body:`
   let cfg
   window.google={accounts:{id:{
    initialize(options){cfg=options},
    renderButton(host){const b=document.createElement('button');b.id='localIdentity';b.textContent='Simulated account';b.onclick=()=>cfg.callback({credential:cfg.nonce});host.replaceChildren(b)}
   }}}
   `}))
   await page.goto(db.origins[role]+'/')
   if(role==='customer'){
    await page.waitForFunction(()=>d.rev>0)
    await page.click('.bar [data-arg=jobs]')
   }
   await page.locator('#localIdentity').waitFor()
   assert.equal(await page.locator('[data-act=authMode], #accountPhone').count(),0)
   await photo('start')
   await page.click('#localIdentity')
   await page.waitForFunction(()=>document.activeElement.id==='accountPhone'&&!netBusy)
   assert.equal(await page.locator('#localIdentity').count(),0)
   await page.fill('#accountPhone','900')
   const finish='form[data-submit=account] button.primary'
   await page.click(finish)
   await page.locator('#accountPhone[aria-invalid=true]').waitFor()
   assert.equal(await page.inputValue('#accountPhone'),'900')
   await page.fill('#accountPhone','+91 90000 00000')
   assert.equal(await page.inputValue('#accountPhone'),'9000000000')
   await page.selectOption('#lang','1')
   assert.equal(await page.inputValue('#accountPhone'),'9000000000')
   await page.selectOption('#lang','0')
   await keyboard('accountPhone')
   await photo('mobile')
   if(role==='customer'){
    // Drop only the first account refresh after the server creates the session.
    await page.evaluate(()=>{
     const original=window.fetch
     window.fetch=(url,...args)=>{
      if(String(url).endsWith('/api/sync')){
       window.fetch=original
       return Promise.reject(new TypeError('simulated interruption'))
      }
      return original(url,...args)
     }
    })
   }
   await page.click(finish)
   if(role==='customer'){
    await page.waitForFunction(()=>finishingSession&&!netBusy)
    assert.equal(await page.locator('#localIdentity,#accountPhone').count(),0)
    await page.click('[data-act=retryLogin]')
    console.log('PASS interrupted sign-in refresh retries with existing session')
   }
   await page.waitForFunction(()=>me?.signedIn&&!isAuth()&&!netBusy)
   assert.equal(await page.locator('.authSheet').count(),0)
   assert.equal(await page.evaluate(()=>screen),role==='customer'?'jobs':'work')
   console.log('PASS Google-first enrolment, validation retry, mobile keyboard and dark OS preference',role)
   // A cold server must not offer another Google login during restoration.
   let release
   const paused=new Promise(ok=>release=ok)
   await page.route('**/api/sync',async route=>{await paused;await route.continue()},{times:1})
   try{
    await page.reload()
    await page.locator('.loginLoading[aria-busy=true]').waitFor()
    assert.equal(await page.locator('[data-act=signIn],#googleBtn,#accountEmail,#accountPhone').count(),0)
   }finally{release()}
   await page.waitForFunction(()=>me?.signedIn&&callReady&&!isAuth()&&!netBusy)
   assert.equal(await page.locator('.authSheet').count(),0)
   console.log('PASS delayed session restoration without duplicate sign-in',role)
   if(role==='customer'){
    await page.click('[data-act=pickArea][data-arg=wana]')
    await page.fill('#landmark','Community centre')
    await page.click('form[data-submit=address] button.primary')
    await page.waitForFunction(()=>active?.area==='wana'&&!netBusy)
    await page.click('.bar [data-arg=guide]')
    await page.click('[data-act=lesson][data-arg=ssc]')
    await idle()
    await page.fill('#question','How should I prepare?')
    await keyboard('question')
    // Simulate browsers where the keyboard shrinks only visualViewport.
    await page.evaluate(()=>{
     Object.defineProperty(visualViewport,'height',{value:315,configurable:true})
     visualViewport.dispatchEvent(new Event('resize'))
    })
    await page.waitForFunction(()=>document.documentElement.classList.contains('typing')&&document.getElementById('question').getBoundingClientRect().top>=0&&document.querySelector('form[data-submit=guideAsk] button.primary').getBoundingClientRect().bottom<=315)
    // Some Android keyboards also pan the visible region toward the bottom.
    await page.evaluate(()=>{
     Object.defineProperty(visualViewport,'offsetTop',{value:372,configurable:true})
     visualViewport.dispatchEvent(new Event('resize'))
    })
    await page.waitForFunction(()=>document.documentElement.style.getPropertyValue('--covered')==='53px'&&
     document.getElementById('question').getBoundingClientRect().top>=372&&
     document.querySelector('form[data-submit=guideAsk] button.primary').getBoundingClientRect().bottom<=687)
    assert.equal(await page.locator('.bar:visible').count(),0)
    await page.evaluate(()=>{delete visualViewport.height;delete visualViewport.offsetTop;visualViewport.dispatchEvent(new Event('resize'))})
    await page.waitForFunction(()=>!document.documentElement.classList.contains('typing'))
    const explain='form[data-submit=guideAsk] button.primary'
    await page.click(explain)
    await page.locator('#shareOnce').waitFor()
    assert.deepEqual(calls,[])
    await photo('sharing')
    await page.click('#shareOnce')
    await page.waitForFunction(()=>document.getElementById('response')?.textContent==='Read the official notice.'&&!netBusy)
    await page.fill('#question','What do I check first?')
    await page.click(explain);await idle()
    await page.click('[data-act=listenGuide]');await idle()
    assert.deepEqual(calls,['completions','completions','text-to-speech'])
    await page.reload()
    await page.waitForFunction(()=>me?.signedIn&&callReady&&active?.area==='wana')
    await page.click('[data-act=sarvamMic]')
    await page.click('[data-act=cancelRecording]')
    await idle()
    assert.equal(calls.length,3)
    for(let i=0;i<2;i++){
     await page.fill('#find','')
     await page.click('[data-act=sarvamMic]')
     await page.evaluate(()=>refreshDesk())
     await page.click('[data-act=endRecording]')
     await page.waitForFunction(()=>!cancelAudio&&document.getElementById('find')?.value==='plumber')
    }
    assert.deepEqual(calls.slice(3),['speech-to-text','speech-to-text'])
    assert.equal(await page.evaluate(()=>micRequests),3)
    await page.click('[data-act=smartSearch]')
    await page.waitForFunction(()=>screen==='detail'&&service==='plumber'&&!netBusy)
    assert((await page.innerText('main')).includes('Some details use defaults'))
    assert.deepEqual(calls.slice(5),['completions'])
    assert.equal(await page.locator('#sarvamChoice').count(),0)
    await page.click('.bar [data-arg=more]')
    await page.click('[data-act=privacy]')
    assert.equal(await page.evaluate(()=>aiMode()),'off')
    await page.click('.bar [data-arg=guide]')
    await page.click('[data-act=lesson][data-arg=ssc]');await idle()
    await page.click(explain);await idle()
    assert.equal(calls.length,6)
    assert.equal(await page.locator('#sarvamChoice').count(),0)
    assert((await page.innerText('#response')).length>0)
    console.log('PASS one inline choice, repeated text, playback, discarded and repeated voice, reload, opt-out and local fallback (simulated)')
   }
   // Revoke the server session, then simulate an ordinary foreground refresh.
   await page.evaluate(async()=>{await wire('logout');await refreshDesk()})
   await page.locator('#localIdentity').waitFor()
   assert.equal(await page.evaluate(()=>sessionStorage.getItem(sarvamPreference)),null)
   await page.click('#localIdentity')
   await page.waitForFunction(()=>me?.signedIn&&!isAuth()&&!netBusy)
   assert.equal(await page.locator('#accountPhone,.authSheet').count(),0)
   assert.equal(await page.evaluate(()=>aiMode()),'')
   if(role==='customer'){
    await page.click('[data-act=sarvamMic]')
    await page.click('#shareOff')
    await idle()
    assert.equal(await page.locator('[data-act=sarvamMic],[data-act=smartSearch]').count(),0)
    await page.fill('#find','plumber')
    await page.locator('#matches [data-act=service]').first().waitFor()
    assert.equal(await page.locator('#sarvamChoice').count(),0)
    assert.equal(await page.evaluate(()=>micRequests),3)
    assert.equal(calls.length,6)
    await page.route('**/api/sync',route=>route.abort(),{times:1})
    await page.reload()
    await page.click('[data-act=retryLogin]')
    await page.waitForFunction(()=>me?.signedIn&&!isAuth()&&!netBusy)
    assert.equal(await page.evaluate(()=>aiMode()),'off')
    console.log('PASS voice-first decline avoids microphone use and survives interrupted reload')
    await page.goto(db.origins.customer+'/?recover=owner')
    await page.click('#localIdentity')
    await page.fill('#newPassword',db.replacement)
    await page.fill('#repeatPassword',db.pass)
    const save='form[data-submit=resetOwner] button.primary'
    await page.click(save)
    await page.waitForFunction(()=>document.getElementById('authNote')?.textContent.includes('do not match'))
    await page.fill('#repeatPassword',db.replacement)
    await page.click(save)
    await page.waitForFunction(()=>passwordSaved&&!netBusy)
    await page.goto(db.origins.admin+'/')
    await page.fill('#accountEmail',db.email)
    await page.fill('#accountPassword',db.replacement)
    await page.click(finish)
    await page.waitForFunction(()=>me?.admin&&!isAuth()&&!netBusy)
    await page.goto(db.origins.customer+'/')
    await page.waitForFunction(()=>me?.role==='customer'&&me.signedIn&&!isAuth()&&!netBusy)
    console.log('PASS verified owner reset, new Admin login and separate customer session')
   }
   assert.deepEqual(errors,[])
   assert.deepEqual(dialogs,[])
   console.log('PASS simulated Google UI, persisted session, revocation, one-step return and zero dialogs',role)
   await page.close()
  }
 }finally{await browser.close();await db.close()}
}
main().catch(e=>{console.error(e.name,e.message.split('\n')[0].slice(0,140),e.stack.split('\n').filter(l=>l.includes('google-ui.cjs:')).join('\n'));process.exitCode=1})
