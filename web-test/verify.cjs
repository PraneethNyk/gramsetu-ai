// Fetch the public customer page as data, compare it to the checked-in build and
// sign in to isolated HTTPS replicas of the operator sites with disposable passes.
const openStaff=require('./private/browser.cjs')
const fs=require('node:fs'),{chromium}=require('playwright'),assert=require('node:assert/strict')
const link='https://gramsetu-ai-customer-pilot.onrender.com/'
async function run(){
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome'})
 try{
  const res=await fetch(link,{signal:AbortSignal.timeout(12000)}).catch(()=>null)
  let external=false
  if(res?.ok&&res.headers.get('content-type').includes('text/html')){
   external=Buffer.from(await res.arrayBuffer()).equals(fs.readFileSync('web-test/customer.html'))
  }
  console.log(external?'Public customer HTML matches signed package UI':'Use the local copy. Customer site unavailable or changed.',res?.status)
  assert(external,'Expected published customer app')
  let pages=[]
  for(const role of ['admin','provider','customer']){
   const page=role==='customer'?await browser.newPage({viewport:{width:390,height:844}}):await openStaff(browser,role)
   page.setDefaultTimeout(27000)
   page.on('pageerror',e=>console.log('Browser issue',role,e.name))
   if(role==='customer'&&external){
    await page.route(link,async route=>{const response=await route.fetch();if(!(await response.body()).equals(fs.readFileSync('web-test/customer.html')))throw Error('Content changed');await route.fulfill({response})})
    await page.goto(link)
   }
   await page.waitForSelector('main button')
   console.log('PASS opened',role,role==='customer'&&external?'public HTTPS':'loopback HTTPS')
   pages.push(page)
  }
  const [a,p,c]=pages
  await a.locator('nav [data-arg=device]').click()
  await a.waitForFunction(()=>online===true)
  console.log('PASS admin signalling registration on the public PeerJS broker')
  await a.locator('[data-act=pair]').click()
  await a.waitForFunction(()=>!!pair)
  async function enter(page,code){
   await page.locator('#accessCode').fill(code)
   await page.locator('[data-submit=unlock] button').click()
   await page.waitForFunction(()=>me?.invited===true)
  }
  await enter(p,await a.evaluate(()=>pair))
  await c.locator('[data-arg=unlock]').click()
  await enter(c,await a.evaluate(()=>invite))
  console.log('PASS customer and staff connect from isolated release clients using real signalling')
  await c.locator('[data-act=demoPlace]').click()
  await c.locator('[data-act=group][data-arg=home]').click()
  await c.locator('[data-act=service][data-arg=helper]').click()
  await c.locator('[data-act=add]').click()
  await c.locator('[data-arg=checkout]').click()
  await c.locator('#person').fill('Sample QA')
  await c.locator('[data-submit=checkout] button').click()
  await c.locator('[data-act=order]').click()
  await p.locator('[data-act=job]').first().click()
  await p.locator('[data-arg=accept]').click()
  // First dismiss the dialog and check that this did not accept a quote.
  c.once('dialog',dialog=>dialog.dismiss())
  await c.locator('[data-arg=agree]').click()
  await c.waitForFunction(()=>!netBusy&&job(current)?.state==='quoted')
  console.log('PASS dismissed confirmation leaves the quote pending')
  c.once('dialog',dialog=>dialog.accept())
  await c.locator('[data-arg=agree]').click()
  await c.waitForFunction(()=>job(current)?.state==='confirmed')
  await a.waitForFunction(()=>d.jobs[0]?.state==='confirmed')
  console.log('PASS confirmed sample enquiry reached the admin, provider and customer')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.name,e.stack.split('\n').filter(s=>s.includes('verify.cjs')).join('\n'));process.exitCode=1})
