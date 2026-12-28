const {hash,googleIdentity}=require('./google.cjs'),{generateKeyPairSync,sign:signJwt}=require('node:crypto')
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
   assert.equal(landing.headers.get('referrer-policy'),'strict-origin-when-cross-origin')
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
  const mid=await(await fetch(base,{headers})).text()
  assert(mid.includes('Mobile number')&&!mid.includes('const ROLE='))
  const profile=phone=>fetch(base+'/mobile',{method:'POST',headers,body:new URLSearchParams({phone}),redirect:'manual'})
  assert.equal((await profile('1234')).status,400)
  assert.equal((await profile('')).status,400)
  const result=await profile('+91 90000 00000')
  assert.equal(result.status,303)
  assert(!(await(await fetch(base,{headers})).text()).includes('const ROLE='))
  headers.cookie=result.headers.get('set-cookie').split(';')[0]
  for(const path of ['/bridge/host','/bridge/staff','/bridge/request','/staff/connect']){
   const r=await fetch(base+path,{method:'POST',headers:{origin:'https://example.invalid','content-type':'application/json','x-gramsetu':'4'},body:'{}'})
   assert([403,404].includes(r.status))
  }
  assert((await(await fetch(base,{headers})).text()).includes('const ROLE="'+role+'",HOSTED=false'))
  assert.equal((await fetch(base+'/logout',{method:'POST',headers:{...headers,origin:'https://other.invalid'},redirect:'manual'})).status,403)
  await fetch(base+'/logout',{method:'POST',headers,redirect:'manual'})
  assert(!(await(await fetch(base,{headers})).text()).includes('const ROLE='))
  for(let n=0;n<14;n++)await submit('invalid')
  assert.equal((await submit(pass)).status,429)
  console.log('PASS restricted '+role+' access, invalid logins, role-specific UI, cookie, logout and throttling')
 }finally{srv.close()}
}
async function googleTest(){
 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048})
 const client='12345-test.apps.googleusercontent.com',email='demo-unreal@gmail.com',allowed=hash(email)
 const jwt=(o={})=>{
  const b=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
  const now=Math.floor(Date.now()/1000)
  const content=b({alg:'RS256',kid:'local'})+'.'+b({email,sub:'account1',iat:now,exp:now+240,iss:'https://accounts.google.com',email_verified:true,aud:client,nonce:'challenge',...o})
  return content+'.'+signJwt('RSA-SHA256',Buffer.from(content),privateKey).toString('base64url')
 }
 const testId=body=>googleIdentity(jwt(body),client,'challenge',allowed,async()=>publicKey)
 assert.equal((await testId({})).emailHash,allowed)
 for(const invalid of [{email:'other@gmail.com'},{nonce:'bad'},{aud:'wrong'},{iss:'bad'},{exp:5},{email_verified:false},{sub:''}])await assert.rejects(()=>testId(invalid))
 const role='admin',pass=randomBytes(32).toString('hex')
 const app=operator({role,pass,client,allowed,identity:(s,c,n,h)=>googleIdentity(s,c,n,h,async()=>publicKey)})
 await new Promise(done=>app.listen(0,'127.0.0.1',done))
 try{
  const url='http://127.0.0.1:'+app.address().port
  const landing=await fetch(url),html=await landing.text()
  assert(html.includes('accounts.google.com/gsi/client')&&!html.includes('name="pass"'))
  const nonce=html.match(/nonce:"([0-9a-f]+)"/)[1]
  const headers={origin:url.replace('http:','https:'),cookie:landing.headers.get('set-cookie').split(';')[0]}
  const attempt=path=>fetch(url+path,{method:'POST',headers,body:new URLSearchParams({pass,credential:jwt({nonce})}),redirect:'manual'})
  assert.equal((await attempt('/unlock')).status,403)
  const good=await attempt('/google')
  assert.equal(good.status,303)
  assert.equal((await attempt('/google')).status,403)
  headers.cookie=good.headers.get('set-cookie').split(';')[0]
  assert((await(await fetch(url,{headers})).text()).includes('Mobile number'))
  console.log('PASS simulated Google identity, account restrictions, replay denial, password disabled and required profile')
 }finally{app.close()}
}
Promise.all([test('provider'),test('admin'),googleTest()]).catch(e=>{console.error(e.message);process.exitCode=1})
