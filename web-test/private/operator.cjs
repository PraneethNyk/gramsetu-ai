'use strict'
// One service per staff role. No static file server or unauthenticated asset route.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const {randomBytes,createHash,timingSafeEqual}=require('node:crypto')
const digest=s=>createHash('sha256').update(s,'utf8').digest()
function operator({role,pass,production=true,publicUrl,ttl=12*3600000}){
 if(!['admin','provider'].includes(role)||typeof pass!=='string'||pass.length<28)throw Error('Private access configuration required')
 const name=role==='admin'?'Admin':'Provider'
 const expected=digest(pass)
 const site=publicUrl?new URL(publicUrl).origin:null
 if(site&&!site.startsWith('https://'))throw Error('HTTPS required')
 const entryPaths=new Set(['/', '/'+role, '/'+role+'/', '/'+role+'.html'])
 const page=fs.readFileSync(path.resolve(__dirname,'..',role+'.html'))
 const cookie=production?'__Host-GramSetu':'GramSetuLocal'
 const sessions=new Map(),minute=60000
 let failed=0,reset=Date.now()+5*minute
 // A no-referrer policy makes browsers send Origin: null on form POST.
 // Keep the origin on our own form while withholding it on external navigation.
 const controls={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'same-origin','X-Robots-Tag':'noindex, nofollow','Permissions-Policy':'microphone=(self),camera=(),geolocation=()','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}
 const login=msg=>'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Private access · GramSetu '+name+'</title><style>*{box-sizing:border-box}body{margin:0;background:#edf4ef;color:#173d35;font:17px/1.5 system-ui;padding:24px}main{max-width:430px;margin:10vh auto 0;background:white;padding:28px;border-radius:24px;box-shadow:0 8px 50px #14393010}b{color:#08614b}h1{font-size:28px}input,button{border:1px solid #b7c9c4;border-radius:12px;font:inherit;padding:13px;width:100%;margin:7px 0 16px}button{background:#08614b;border:0;color:white;font-weight:bold}small{color:#45645e}p{color:#9b3529}</style><main><b>GramSetu AI · '+name+'</b><h1>Private access</h1><form method="post" action="/unlock"><label>'+name+' access pass<input name="pass" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required maxlength="100" autofocus></label><button>Open '+name+'</button></form><small>Use the '+name+' website pass from the site owner. Customer invites and one-use pairing codes only work inside the app.</small><p role="status">'+msg+'</p></main></html>'
 function handle(req,res){
  const respond=(status,text,headers={})=>{res.writeHead(status,{...controls,'Content-Type':'text/html; charset=utf-8',...headers});res.end(text)}
  const read=req.method==='GET'||req.method==='HEAD'
  const pathname=req.url.split('?',1)[0]
  if(pathname==='/healthz'&&read)return respond(200,'ready',{'Content-Type':'text/plain'})
  const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)
  const now=Date.now()
  for(const [key,until] of sessions)if(until<=now)sessions.delete(key)
  if(now>reset){failed=0;reset=now+5*minute}
  const secure=production?'; Secure':''
  const set=(v,seconds)=>cookie+'='+v+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+seconds+secure
  if(read&&entryPaths.has(pathname)){
   if(!sessions.has(token))return respond(200,login(''))
   return respond(200,page)
  }
  if(req.method!=='POST'||!['/unlock','/logout'].includes(req.url))return respond(404,'No resource')
  if(production&&req.headers.origin!==(site||'https://'+req.headers.host))
   return respond(403,login('Could not verify the sign-in page. Open this site directly in Chrome or Safari, reload it and try again.'))
  if(req.url==='/logout'){sessions.delete(token);return respond(303,'',{Location:'/','Set-Cookie':set('',0)})}
  if(failed>=14)return respond(429,login('Too many attempts. Please wait five minutes.'))
  if(!req.headers['content-type']?.startsWith('application/x-www-form-urlencoded'))return respond(415,'Invalid form')
  let data='',size=0
  req.on('data',chunk=>{size+=chunk.length;if(size<=512)data+=chunk.toString('utf8')})
  req.on('end',()=>{
   if(size>512||failed>=14||!timingSafeEqual(digest((new URLSearchParams(data).get('pass')||'').trim()),expected)){
    failed++;return respond(401,login('Check the '+name+' website pass and try again.'))
   }
   if(sessions.size>=32)sessions.delete(sessions.keys().next().value)
   const next=randomBytes(32).toString('hex')
   sessions.set(next,Date.now()+ttl)
   respond(303,'',{Location:'/','Set-Cookie':set(next,Math.floor(ttl/1000))})
  })
 }
 return http.createServer(handle)
}
if(require.main===module){
 const srv=operator({role:process.env.GS_ROLE,pass:process.env.GS_OPERATOR_PASS,publicUrl:process.env.RENDER_EXTERNAL_URL})
 srv.listen(Number(process.env.PORT)||10000,'0.0.0.0',()=>console.log('Private operator gateway ready'))
}
module.exports=operator
