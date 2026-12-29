'use strict'
// Simulated Google UI and a signed local credential fixture, with zero third-party calls.
const assert=require('node:assert/strict')
const {fixture,chromium}=require('./private/browser.cjs')
const {googleIdentity}=require('./private/google.cjs')
const {generateKeyPairSync,sign}=require('node:crypto')
const client='123456-qa.apps.googleusercontent.com'
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
const issue=(nonce,patch={})=>{
 const now=Math.floor(Date.now()/1000)
 const data=encode({alg:'RS256',kid:'local'})+'.'+encode({iss:'https://accounts.google.com',aud:client,sub:'recipient',exp:now+90,iat:now,email_verified:true,email:'recipient@example.invalid',nonce,...patch})
 return data+'.'+sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url')
}
const validate=(token,aud,nonce)=>googleIdentity(token,aud,nonce,'',async kid=>kid==='local'?publicKey:null)
async function main(){
 const nonce='local-nonce'
 assert((await validate(issue(nonce),client,nonce)).subject)
 for(const value of [{aud:'elsewhere'},{email_verified:false},{exp:1},{nonce:'different'}]){
  await assert.rejects(validate(issue(nonce,value),client,nonce),/identity/)
 }
 console.log('PASS local signed identity fixture, audience, email, expiry and nonce checks')
 const db=await fixture({client,identity:async (value,aud,nonce)=>validate(issue(value),aud,nonce)})
 const browser=await chromium.launch({executablePath:process.env.GS_CHROME||'/usr/bin/google-chrome'})
 try{
  for(const role of ['customer','provider']){
   const page=await browser.newPage({viewport:{width:360,height:740},ignoreHTTPSErrors:true})
   page.setDefaultTimeout(12000)
   const errors=[]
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
    await page.locator('[data-act=signIn]').first().click()
   }
   await page.locator('#localIdentity').waitFor()
   assert.equal(await page.locator('[data-act=authMode]').count(),0)
   await page.click('#localIdentity')
   await page.waitForFunction(()=>document.activeElement.id==='accountPhone')
   await page.fill('#accountPhone','9000000000')
   await page.click('#localIdentity')
   await page.waitForFunction(()=>me?.signedIn)
   await page.reload()
   await page.waitForFunction(()=>me?.signedIn)
   // Revoke the server session, then simulate an ordinary foreground refresh.
   await page.evaluate(async()=>{await wire('logout');await refreshDesk()})
   await page.locator('#localIdentity').waitFor()
   assert.deepEqual(errors,[])
   console.log('PASS simulated Google UI, mandatory mobile, session and expiry',role)
   await page.close()
  }
 }finally{await browser.close();await db.close()}
}
main().catch(e=>{console.error(e.name,e.message.split('\n')[0].slice(0,140),e.stack.split('\n').filter(l=>l.includes('google-ui.cjs:')).join('\n'));process.exitCode=1})
