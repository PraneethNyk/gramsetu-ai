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
const {hash}=require('./google.cjs')
const endpoint='https://gramsetu-ai-admin-private.onrender.com'
const client='3210-simulation.apps.googleusercontent.com',account='test-user@gmail.com'
const options={viewport:{width:390,height:844},ignoreHTTPSErrors:true}
async function testSites(){
 const certs=credentials(),secret=randomBytes(32).toString('hex'),origins={},servers=[]
 const counters={startup:0,drop:0,posts:0}
 const pass=randomBytes(26).toString('hex')
 const start=async(role,callback)=>{
  const srv=https.createServer(certs,callback)
  await new Promise(done=>srv.listen(0,'127.0.0.1',done))
  servers.push(srv)
  origins[role]='https://127.0.0.1:'+srv.address().port
 }
 // Only for the loopback test site with its disposable TLS certificate.
 function upstream(url,init){
  assert.equal(url,origins.admin+'/bridge/staff')
  return new Promise((resolve,reject)=>{
   const req=https.request(url,{method:'POST',headers:init.headers,rejectUnauthorized:false},res=>{
    let raw=''
    res.on('data',d=>raw+=d)
    res.on('end',()=>resolve({json:async()=>JSON.parse(raw)}))
   })
   req.on('error',reject);req.end(init.body)
  })
 }
 const render=text=>text.replaceAll(endpoint,origins.admin).replaceAll('https://gramsetu-ai-customer-pilot.onrender.com',origins.customer)
 for(const role of ['admin','provider']){
  const gate=operator({role,pass,secret,origins,hub:origins.admin,request:upstream,allowed:hash(account),
   client:role==='admin'?client:'',identity:async(jwt,c,n,h)=>{
    if(jwt!=='fixture-'+n||client!==c)throw Error('invalid')
    return {subject:'test',emailHash:h}
   }})
  await start(role,(req,res)=>{
   if(req.method==='POST'&&['/google','/unlock','/mobile'].includes(req.url)){
    assert.equal(req.headers.origin,origins[role])
    counters.posts++
   }
   if(role==='admin'&&req.url==='/healthz'&&counters.startup++<2){
    res.writeHead(503,{'Access-Control-Allow-Origin':origins.customer});return res.end('warming up')
   }
   if(role==='admin'&&req.url==='/bridge/host'&&counters.drop++===0){res.writeHead(503);return res.end('temporary outage')}
   if(req.method==='GET'){
    const end=res.end.bind(res)
    res.end=body=>end(Buffer.isBuffer(body)?render(body.toString()):body)
   }
   gate.emit('request',req,res)
  })
 }
 await start('customer',(req,res)=>{
  const launcher=req.url==='/admin.html'
  const html=fs.readFileSync('web-test/'+(launcher?'public/admin':'customer')+'.html','utf8')
  res.writeHead(200,{'Content-Type':'text/html'})
  res.end(render(html))
 })
 return {origins,pass,counters,close(){for(const s of servers){s.close();s.closeAllConnections()}}}
}
async function openPage(browser,blockDirect){
 const page=await browser.newPage(options)
 page.setDefaultTimeout(25000)
 page.on('pageerror',e=>console.log('Browser error',e.name,e.message.slice(0,80)))
 if(blockDirect){
  await page.routeWebSocket('wss://0.peerjs.com/**',ws=>ws.close())
  await page.route('https://0.peerjs.com/**',r=>r.abort())
 }
 return page
}
async function openStaff(browser,role,sites,blockDirect=true){
 const {origins,counters,pass}=sites
 const page=await openPage(browser,blockDirect)
 const base=origins[role]
 if(role==='admin'){
  await page.route('https://accounts.google.com/gsi/client',route=>route.fulfill({contentType:'text/javascript',body:
   'window.google={accounts:{id:{initialize(arg){this.config=arg},renderButton(node){const b=document.createElement("button");b.id="fakeGoogle";b.innerText="Simulate Google";b.onclick=()=>this.config.callback({credential:"fixture-"+this.config.nonce});node.append(b)}}}}'}))
  await page.goto(origins.customer+'/admin.html')
  await page.locator('#fakeGoogle').waitFor()
  assert(counters.startup>=3)
  assert.equal(page.url(),base+'/')
  console.log('PASS startup launcher recovered after two injected 503s')
  await page.click('#fakeGoogle')
 }else{
  const shared=await page.goto(base+'/?utm_source=chatgpt.com')
  assert.equal(shared.status(),200)
  await page.fill('input[name=email]',account)
  await page.fill('input[name=pass]',pass)
  await page.click('form button')
 }
 await page.waitForSelector('#phone')
 assert(!(await page.locator('nav').count()))
 await page.fill('#phone','9000000000')
 await page.locator('form[action="/mobile"] button').click()
 await page.waitForFunction(()=>typeof ROLE==='string'&&document.querySelector('main button')!==null)
 assert.equal(await page.evaluate(()=>ROLE),role)
 console.log('PASS',role,'login, required profile, secure cookie and role')
 return page
}
module.exports={testSites,openStaff,openPage}
