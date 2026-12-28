'use strict'
// One service per staff role. No static file server or unauthenticated asset route.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {randomBytes,createHash,timingSafeEqual}=require('node:crypto')
const digest=s=>createHash('sha256').update(s,'utf8').digest()
const {bridge,clients}=require('./bridge.cjs')
const {googleIdentity,hash}=require('./google.cjs')
const signIn=require('./signin.cjs')
function operator({role,pass,production=true,publicUrl,origins=clients,client='',allowed='',secret='',hub='https://gramsetu-ai-admin-private.onrender.com',request=fetch,identity=googleIdentity,ttl=12*3600000}){
 if(!['admin','provider'].includes(role)||typeof pass!=='string'||pass.length<28)throw Error('Private access configuration required')
 if(client&&(!/^[0-9]+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(client)||!/^[a-f0-9]{64}$/.test(allowed)))throw Error('Google client and approved account required')
 if(secret&&secret.length<32)throw Error('Private team configuration required')
 const name=role==='admin'?'Admin':'Provider'
 const expected=digest(pass)
 const site=publicUrl?new URL(publicUrl).origin:null
 if(site&&!site.startsWith('https://'))throw Error('HTTPS required')
 const entryPaths=new Set(['/', '/'+role, '/'+role+'/', '/'+role+'.html'])
 const page=fs.readFileSync(path.resolve(__dirname,'..',role+'.html'))
 const cookie=production?'__Host-GramSetu':'GramSetuLocal'
 const relay=role==='admin'?bridge({origins,secret}):null
 const sessions=new Map(),minute=60000
 let failed=0,reset=Date.now()+5*minute
 // A no-referrer policy makes browsers send Origin: null on form POST.
 // Keep the origin on our own form while withholding it on external navigation.
 const controls={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','Cross-Origin-Opener-Policy':'same-origin-allow-popups','X-Robots-Tag':'noindex, nofollow','Permissions-Policy':'microphone=(self),camera=(),geolocation=()','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}
 const challenges=new Map()
 const key=()=>randomBytes(32).toString('hex')
 async function handle(req,res){
  const respond=(status,text,headers={})=>{res.writeHead(status,{...controls,'Content-Type':'text/html; charset=utf-8',...headers});res.end(text)}
  const json=(code,obj)=>respond(code,JSON.stringify(obj),{'Content-Type':'application/json'})
  const read=req.method==='GET'||req.method==='HEAD'
  const pathname=req.url.split('?',1)[0]
  if(pathname==='/healthz'&&read)return respond(200,'ready',{'Content-Type':'text/plain','Access-Control-Allow-Origin':origins.customer,'X-GramSetu-Role':role})
  const get=name=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)
  const token=get(cookie),now=Date.now(),trusted=site||'https://'+req.headers.host
  for(const [id,s] of sessions)if(s.until<=now)sessions.delete(id)
  for(const [id,s] of challenges)if(s.until<=now)challenges.delete(id)
  if(now>reset){failed=0;reset=now+5*minute}
  const session=sessions.get(token)
  const signed=!!session?.phone
  const set=(v,seconds,n=cookie)=>n+'='+v+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+seconds+(production?'; Secure':'')
  const redirect=values=>respond(303,'',{Location:'/','Set-Cookie':values})
  const login=(code,msg='',mobile=false)=>{
   const nonce=key(),headers={}
   if(client&&!mobile){
    if(challenges.size>=2048)challenges.delete(challenges.keys().next().value)
    const id=key()
    challenges.set(id,{nonce,until:Date.now()+5*minute})
    headers['Set-Cookie']=set(id,300,cookie+'Challenge')
   }
   respond(code,signIn({role,client,nonce,mobile,msg,hasOwner:!!allowed}),headers)
  }
  if(relay&&pathname.startsWith('/bridge/'))return relay(req,res,{signed,site:trusted})
  if(read&&entryPaths.has(pathname)){
   if(!signed)return login(200,'',!!session)
   return respond(200,page)
  }
  if(req.method!=='POST'||!['/unlock','/google','/mobile','/logout','/staff/connect'].includes(req.url))return respond(404,'No resource')
  if(production&&req.headers.origin!==trusted)return login(403,'Open this page directly in Chrome or Safari and try again.')
  if(req.url==='/logout'){sessions.delete(token);return redirect([set('',0),set('',0,cookie+'Challenge')])}
  if(req.url==='/staff/connect'){
   if(role!=='provider'||!signed||req.headers['x-gramsetu']!=='4')return json(403,{error:'locked'})
   if(!secret)return json(409,{error:'waiting'})
   if(session.connecting)return json(429,{error:'waiting'})
   session.connecting=true
   try{
    const response=await request(hub+'/bridge/staff',{method:'POST',headers:{'Content-Type':'application/json','X-GramSetu':'4',Authorization:'Bearer '+secret},body:'{}',redirect:'error',signal:AbortSignal.timeout(21000)})
    const v=await response.json()
    if(v.error||!v.data?.token)return json(409,{error:v.error==='another'?'another':'waiting'})
    return json(200,v.data)
   }catch{return json(502,{error:'cold'})}
   finally{session.connecting=false}
  }
  if(!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return respond(415,'Invalid form')
  let raw=''
  req.setEncoding('utf8')
  for await(const part of req){raw+=part;if(raw.length>15000)return respond(413,'Please reload and try again.')}
  const form=new URLSearchParams(raw)
  if(req.url==='/mobile'){
   if(!session||signed)return login(401,'Sign in to continue.')
   const phone=(form.get('phone')||'').replace(/[()\s-]/g,'').replace(/^(?:\+91|91)(?=\d{10}$)/,'')
   if(!/^[6-9][0-9]{9}$/.test(phone))return login(400,'Enter a 10-digit Indian mobile number beginning with 6, 7, 8 or 9.',true)
   sessions.delete(token)
   const id=key()
   sessions.set(id,{subject:session.subject,phone,until:Date.now()+ttl})
   return redirect(set(id,Math.floor(ttl/1000)))
  }
  let subject
  if(client){
   if(req.url!=='/google')return login(403,'Use the Google account approved for this role.')
   const challenge=get(cookie+'Challenge'),record=challenges.get(challenge)
   challenges.delete(challenge)
   if(!record)return login(403,'This sign-in expired. Please try again.')
   try{
    const identityResult=await identity(form.get('credential'),client,record.nonce,allowed)
    if(!identityResult.subject||identityResult.emailHash!==allowed)throw Error('identity')
    subject=identityResult.subject
   }catch{return login(403,'Could not verify this account. Select the approved Google account and try again.')}
  }else{
   if(req.url!=='/unlock')return login(403,'Google sign-in is awaiting setup.')
   if(failed>=14)return login(429,'Too many attempts. Please wait five minutes.')
   const valid=timingSafeEqual(digest((form.get('pass')||'').trim()),expected)
   if(!valid||allowed&&hash(form.get('email')||'')!==allowed){failed++;return login(401,'Check your private sign-in details and retry.')}
   subject='owner'
  }
  if(sessions.size>=64)sessions.delete(sessions.keys().next().value)
  sessions.delete(token)
  const next=key()
  sessions.set(next,{subject,until:Date.now()+10*minute})
  return redirect([set(next,600),set('',0,cookie+'Challenge')])
 }
 return http.createServer((req,res)=>handle(req,res).catch(()=>{if(!res.headersSent)res.writeHead(400,controls);res.end('Reload and try again.')}))
}
if(require.main===module){
 const env=process.env
 const srv=operator({role:env.GS_ROLE,pass:env.GS_OPERATOR_PASS,publicUrl:env.RENDER_EXTERNAL_URL,client:env.GOOGLE_CLIENT_ID||'',allowed:env.GS_OPERATOR_EMAIL_SHA256||'',secret:env.GS_TEAM_SECRET||''})
 srv.listen(Number(env.PORT)||10000,'0.0.0.0',()=>console.log('Private operator gateway ready'))
}
module.exports=operator
