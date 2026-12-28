// Only public, signed-out GETs. Credentials must never enter CI.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const urls={
  "customer": "https://gramsetu-ai-customer-pilot.onrender.com",
  "provider": "https://gramsetu-ai-provider-private.onrender.com",
  "admin": "https://gramsetu-ai-admin-private.onrender.com"
}
async function verify([role,origin]){
 let r
 for(let i=0;i<3;i++){
   r=await fetch(origin+'/',{redirect:'error',signal:AbortSignal.timeout(80000)})
   if(r.status===200)break
   await new Promise(done=>setTimeout(done,5000))
 }
 assert.equal(r.status,200)
 const html=await r.text()
 if(role==='customer'){
  const same=html===fs.readFileSync('web-test/customer.html','utf8')
  if(!same)assert(html===require('node:child_process').execFileSync('unzip',['-p','three APKs/GramSetu-Role-Kit.zip','dist/customer.html'],{encoding:'utf8',maxBuffer:4e6}))
  console.log(same?'PASS customer URL serves upgraded web client':'Pre-deployment check. Previous version of customer is still live.')
 }else{
  assert(html.includes('Private access')&&(html.includes('type="password"')||html.includes('accounts.google.com/gsi/client')))
  assert(!html.includes('const ROLE=')&&!html.includes('const postalData='))
  assert(r.headers.get('cache-control')?.includes('no-store'))
  console.log('PASS only the access screen is served at the '+role+' URL')
 }
}
Promise.all(Object.entries(urls).map(verify)).catch(e=>{console.error(e.name,e.message.slice(0,180));process.exitCode=1})
