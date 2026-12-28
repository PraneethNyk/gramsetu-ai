'use strict'
// Deployment smoke checks never enter a credential, request an OTP or create orders.
const assert=require('node:assert/strict'),fs=require('node:fs')
const customer='https://gramsetu-ai-customer-pilot.onrender.com'
async function load(url,match,opts={}){
 for(let n=0;n<6;n++){
  try{
   const res=await fetch(url,{...opts,signal:AbortSignal.timeout(45000)})
   const html=await res.text()
   if(res.ok&&match(html,res))return {html,res}
   console.log('Retry',new URL(url).pathname,res.status)
  }catch(e){console.log('Retry',e.name)}
  await new Promise(done=>setTimeout(done,4000))
 }
 throw Error('Unavailable or unexpected response from '+new URL(url).host+new URL(url).pathname)
}
async function verify(role){
 const base='https://gramsetu-ai-'+role+'-private.onrender.com'
 const launcher=fs.readFileSync('web-test/public/'+role+'.html','utf8')
 await load(customer+'/'+role+'.html',body=>body===launcher)
 const {res}=await load(base+'/healthz',text=>text.trim()==='ready',{headers:{origin:customer}})
 assert.equal(res.headers.get('access-control-allow-origin'),customer)
 for(const path of ['/','/?utm_source=chatgpt.com','/'+role+'/']){
  const {html,res}=await load(base+path,t=>t.includes('Private access')&&(t.includes('type="password"')||t.includes('accounts.google.com/gsi/client')))
  assert(!html.includes('const ROLE=')&&!html.includes('const postalData='))
  assert(res.headers.get('cache-control')?.includes('no-store'))
  assert.equal(res.headers.get('referrer-policy'),'strict-origin-when-cross-origin')
  if(path==='/')console.log('Live',role,html.includes('gsi/client')?'Google configured':html.includes('name="email"')?'approved email and password':'private password fallback')
 }
 console.log('PASS',role,'live launcher, readiness, private login and role deep links')
 if(role==='admin'){
  const r=await fetch(base+'/bridge/request',{method:'OPTIONS',headers:{origin:customer,'access-control-request-method':'POST','access-control-request-headers':'content-type,x-gramsetu'}})
  assert.equal(r.status,204)
  assert.equal(r.headers.get('access-control-allow-origin'),customer)
  console.log('PASS allowed customer handshake on live HTTPS relay')
 }
}
Promise.all([verify('admin'),verify('provider'),load(customer+'/',html=>html===fs.readFileSync('web-test/customer.html','utf8')).then(()=>console.log('PASS live customer site matches new build'))]).catch(e=>{console.error(e.name,e.message.slice(0,180));process.exitCode=1})
