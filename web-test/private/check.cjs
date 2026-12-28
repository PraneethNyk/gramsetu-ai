const operator=require('./operator.cjs'),{randomBytes}=require('node:crypto'),assert=require('node:assert/strict')
async function test(role){
 const pass=randomBytes(32).toString('hex')
 const srv=operator({role,pass,production:true})
 await new Promise(resolve=>srv.listen(0,'127.0.0.1',resolve))
 try{
  const base='http://127.0.0.1:'+srv.address().port
  const submit=(key,origin='https://127.0.0.1:'+srv.address().port)=>fetch(base+'/unlock',{method:'POST',body:new URLSearchParams({pass:key}),headers:{origin},redirect:'manual'})
  assert.equal((await fetch(base+'/healthz')).status,200)
  const page=await(await fetch(base)).text()
  assert(!page.includes('const ROLE=')&&page.includes('Private access'))
  for(const path of ['/?utm_source=chatgpt.com','/'+role,'/'+role+'/','/'+role+'.html?source=link']){
   const landing=await fetch(base+path)
   assert.equal(landing.status,200)
   assert.equal(landing.headers.get('referrer-policy'),'same-origin')
   assert.equal(await landing.text(),page)
   assert.equal((await fetch(base+path,{method:'HEAD'})).status,200)
  }
  const other=role==='provider'?'admin':'provider'
  for(const path of ['/'+other,'/'+other+'.html','/index.html','/public','/api/sync','/private/operator.cjs'])assert.equal((await fetch(base+path)).status,404)
  assert.equal((await submit(pass,'https://example.invalid')).status,403)
  assert.equal((await submit(pass,'null')).status,403)
  assert.equal((await fetch(base+'/unlock',{method:'POST',body:new URLSearchParams({pass}),redirect:'manual'})).status,403)
  assert.equal((await submit('invalid')).status,401)
  const sign=await submit(' '+pass+' ')
  assert.equal(sign.status,303)
  const c=sign.headers.get('set-cookie');assert(c.includes('Secure')&&c.includes('HttpOnly')&&c.includes('SameSite=Strict'))
  const headers={cookie:c.split(';')[0],origin:'https://127.0.0.1:'+srv.address().port}
  assert((await(await fetch(base,{headers})).text()).includes('const ROLE="'+role+'",HOSTED=false'))
  assert.equal((await fetch(base+'/logout',{method:'POST',headers:{...headers,origin:'https://other.invalid'},redirect:'manual'})).status,403)
  await fetch(base+'/logout',{method:'POST',headers,redirect:'manual'})
  assert(!(await(await fetch(base,{headers})).text()).includes('const ROLE='))
  for(let n=0;n<14;n++)await submit('invalid')
  assert.equal((await submit(pass)).status,429)
  console.log('PASS restricted '+role+' access, invalid logins, role-specific UI, cookie, logout and throttling')
 }finally{srv.close()}
}
Promise.all(['provider','admin'].map(test)).catch(e=>{console.error(e.message);process.exitCode=1})
