'use strict'
// Production cookie and origin rules, isolated loopback servers, disposable passes.
// Never load deployed credentials or print a pass, cookie or pairing code.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const https=require('node:https'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {randomBytes}=require('node:crypto')
const operator=require('./operator.cjs')
const {chromium}=require('playwright')

function credentials(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gs-login-'))
 try{
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout','key.pem','-out','cert.pem','-days','1','-subj','/CN=localhost'],{cwd:dir,stdio:'ignore'})
  return {key:fs.readFileSync(path.join(dir,'key.pem')),cert:fs.readFileSync(path.join(dir,'cert.pem'))}
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
async function openStaff(browser,role){
 const pass=randomBytes(26).toString('hex')
 const gate=operator({role,pass})
 let origin
 const server=https.createServer(credentials(),(req,res)=>{
  if(req.method==='POST'&&req.url==='/unlock')origin=req.headers.origin
  gate.emit('request',req,res)
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const base='https://127.0.0.1:'+server.address().port
 const page=await browser.newPage({viewport:{width:390,height:844},ignoreHTTPSErrors:true})
 page.setDefaultTimeout(20000)
 page.on('close',()=>server.close())
 try{
  const shared=await page.goto(base+'/?utm_source=chatgpt.com')
  console.log(role,'link with query',shared.status())
  if(shared.status()!==200)await page.goto(base+'/')
  const input=page.locator('input[name=pass]')
  await input.fill(pass)
  const [post]=await Promise.all([
   page.waitForResponse(r=>r.url()===base+'/unlock'&&r.request().method()==='POST'),
   page.locator('form button').click()
  ])
  console.log(role,'form POST',post.status(),'browser origin',origin===base?'same origin':origin==='null'?'null':'other')
  assert.equal(post.status(),303,'Valid access pass did not redirect')
  assert.equal(origin,base)
  assert.equal(shared.status(),200,'Shared link should show login')
  await page.waitForFunction(()=>typeof ROLE==='string'&&document.querySelector('main button')!==null)
  await page.reload()
  await page.waitForFunction(()=>typeof ROLE==='string'&&document.querySelector('main button')!==null)
  assert.equal(await page.evaluate(()=>ROLE),role)
  assert(!(await page.locator('input[name=pass]').count()))
  console.log('PASS',role,'browser login, secure cookie, role and reload')
  return page
 }catch(e){await page.close();throw e}
}
if(require.main===module)(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 try{
  const results=await Promise.allSettled(['admin','provider'].map(r=>openStaff(browser,r)))
  for(const result of results)if(result.status==='rejected')throw result.reason
 }finally{await browser.close()}
})().catch(e=>{console.error(e.name,e.message.slice(0,180));process.exitCode=1})
module.exports=openStaff
