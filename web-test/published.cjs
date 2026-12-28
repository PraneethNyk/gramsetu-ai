'use strict'
// Live smoke checks never use credentials, sign anyone in, or write bookings.
const assert=require('node:assert/strict'),fs=require('node:fs')
const {sites}=require('./private/operator.cjs')
async function load(url,match,opts={}){
 for(let n=0;n<5;n++){
  try{
   const res=await fetch(url,{...opts,signal:AbortSignal.timeout(65000)})
   const html=await res.text()
   if(match(html,res))return
   console.log('Retry',new URL(url).pathname,res.status)
  }catch(e){console.log('Retry',e.name)}
  await new Promise(done=>setTimeout(done,4500))
 }
 throw Error('Unexpected result at '+url)
}
async function verify([role,base]){
 const body=fs.readFileSync('web-test/'+role+'.html','utf8')
 assert(!/tester invite|test · no money|accessCode|pair provider/i.test(body))
 await load(base+'/',(h,r)=>r.ok&&h===body)
 if(role!=='customer'){
  await load(sites.customer+'/'+role+'.html',(h,r)=>r.ok&&h===fs.readFileSync('web-test/public/'+role+'.html','utf8'))
  await load(base+'/healthz',(h,r)=>h==='ready'&&r.headers.get('access-control-allow-origin')===sites.customer,{headers:{origin:sites.customer}})
 }
 const headers={origin:base,'X-GramSetu':'5','Content-Type':'application/json'}
 await load(sites.admin+'/api/sync',(h,r)=>{
  if(r.headers.get('access-control-allow-origin')!==base)return false
  const obj=JSON.parse(h)
  if(role!=='customer')return r.status===401&&obj.error==='locked'&&!obj.view
  return r.status===200&&obj.me.id==='visitor'&&!obj.me.signedIn&&obj.view?.rev>0&&!obj.view.jobs.length&&obj.view.listings.every(l=>!l.phone&&l.status==='approved'&&l.active)
 },{method:'POST',headers,body:'{}'})
 console.log('PASS deployed',role,'current UI and signed-out access policy')
}
Promise.all(Object.entries(sites).map(verify)).catch(e=>{console.error(e.message.slice(0,180));process.exitCode=1})
