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
 if(role==='customer'){
  const GS=require('./src/core.js')
  await load(sites.admin+'/api/sync',(h,r)=>{
   if(!r.ok)return false
   const {view}=JSON.parse(h)
   const p=GS.resolve(view,{name:'వనపర్తి',pin:'509103'})
   if(!p||p.id!=='wana'||view.jobs.length||!Number.isInteger(view.catalog))return false
   const visible=view.listings.filter(l=>l.areas.includes(p.id)&&GS.allowed(view,l).includes(p.id)&&GS.enabled(view,p.id,l.service)&&GS.enabled(view,l.base,l.service)&&(l.stock==null||l.stock>0))
   console.log('PUBLIC Wanaparthy 509103 open',p.open,'visible in-stock listings',visible.length,'services',new Set(visible.map(l=>l.service)).size)
   // Count public availability only. Never print account IDs, listing names or bookings.
   const farm=visible.filter(l=>['tractor','workers'].includes(l.service))
   const mornings=GS.getDays().slice(1).map(date=>{
    const slots=service=>GS.options(view,p.id,service,date,7,1,null,'visitor')
    const tractors=slots('tractor'),teams=slots('workers')
    return {both:tractors.length>0&&teams.length>0,independent:tractors.some(a=>teams.some(b=>a.owner!==b.owner))}
   })
   console.log('PUBLIC Wanaparthy farm listings',farm.length,'calendars',new Set(farm.map(l=>l.owner)).size,
    '07:00 mornings with both services',mornings.filter(x=>x.both).length,'on independent calendars',mornings.filter(x=>x.independent).length)
   return true
  },{method:'POST',headers,body:JSON.stringify({area:'wana'})})
 }
 console.log('PASS deployed',role,'current UI and signed-out access policy')
}
Promise.all(Object.entries(sites).map(verify)).catch(e=>{console.error(e.message.slice(0,180));process.exitCode=1})
