// Browser contract test with a local signalling server and a generated microphone track.
// All peers and the synthetic admin are isolated to this runner. No private code is logged.
const {chromium}=require('playwright'),{PeerServer}=require('peer'),fs=require('fs'),http=require('http'),assert=require('node:assert/strict')
const address='http://127.0.0.1:3098'
async function test(){
 const broker=PeerServer({port:3099,host:'127.0.0.1',path:'/'})
 const serve=http.createServer((req,res)=>{
  if(!['/customer','/admin','/provider'].includes(req.url)){res.writeHead(404);return res.end()}
  const s=fs.readFileSync('dist'+req.url+'.html','utf8').replace("host:'0.peerjs.com',port:443,secure:true","host:'127.0.0.1',port:3099,secure:false").replace("wss://0.peerjs.com https://0.peerjs.com","ws://127.0.0.1:3099 http://127.0.0.1:3099").replace("iceServers:[{urls:'stun:stun.l.google.com:19302'}]","iceServers:[]")
  res.writeHead(200,{'content-type':'text/html; charset=utf-8'});res.end(s)
 })
 await new Promise(ok=>serve.listen(3098,'127.0.0.1',ok))
 let browser
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required']})
  const pages=[],errors=[]
  for(const role of ['admin','provider','customer']){
   const page=await browser.newPage({viewport:{width:390,height:844},permissions:['microphone']})
   page.setDefaultTimeout(24000)
   page.on('pageerror',e=>{errors.push(e.message);console.error(role,e.message.slice(0,115))})
   page.on('dialog',d=>d.accept())
   await page.goto(address+'/'+role)
   await page.waitForSelector('main button')
   assert(await page.evaluate(()=>document.body.scrollWidth<=window.innerWidth+1),role+' overflow')
   pages.push(page)
  }
  const [a,p,c]=pages
  const click=(page,act,x)=>page.locator('[data-act="'+act+'"]'+(x?'[data-arg="'+x+'"]':'')).first().click()
  await click(a,'go','device')
  await a.waitForFunction(()=>online===true)
  await click(a,'pair')
  await a.waitForFunction(()=>!!pair)
  async function enter(page,code){await page.locator('#accessCode').fill(code);await page.locator('[data-submit=unlock] button').click();await page.waitForFunction(()=>me?.invited===true)}
  await enter(p,await a.evaluate(()=>pair))
  await click(c,'go','unlock');await enter(c,await a.evaluate(()=>invite))
  console.log('PASS standalone pairing over two browser WebRTC data channels')
  await click(c,'demoPlace');await click(c,'group','home');await click(c,'service','helper')
  await c.locator('#floors').fill('10');await c.locator('#cleanmop').check();await c.locator('#cleandishes').check()
  await click(c,'add');await click(c,'go','checkout')
  await c.locator('#person').fill('Guest QA');await c.locator('[data-submit=checkout] button').click()
  await click(c,'order')
  await c.waitForSelector('[data-act=dialWeb]')
  await click(p,'job')
  await click(p,'jobAction','accept')
  await click(c,'jobAction','agree')
  await c.waitForFunction(()=>job(current)?.state==='confirmed')
  console.log('PASS standalone enquiry, provider acceptance and customer confirmation')
  await click(c,'dialWeb')
  await click(p,'pickUp')
  for(const page of [p,c]){
   await page.waitForFunction(()=>live?.connected&&document.getElementById('remoteVoice').srcObject?.getAudioTracks()?.length===1)
   await page.waitForFunction(async()=>Array.from((await live.pc.getStats()).values()).some(s=>s.type==='inbound-rtp'&&s.kind==='audio'&&s.bytesReceived>0))
  }
  await click(c,'hangup')
  await p.waitForFunction(()=>live===null)
  console.log('PASS WebRTC audio packets sent and received both ways with generated microphone input and hang-up')
  assert(!errors.length)
 }finally{if(browser)await browser.close();serve.close();if(broker.close)broker.close()}
}
test().then(()=>process.exit(0)).catch(e=>{console.error(e.message.slice(0,330),e.stack?.split('\n').filter(x=>x.includes('browsers.cjs')).join('\n'));process.exit(1)})
