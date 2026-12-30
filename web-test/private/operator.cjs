'use strict'
const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const openMarket=require('./store.cjs')
const createMarket=require('./market.cjs')
const sites={admin:'https://gramsetu-ai-admin-private.onrender.com',provider:'https://gramsetu-ai-provider-private.onrender.com',customer:'https://gramsetu-ai-customer-pilot.onrender.com'}
const exposed=new Set('invalid credentials profileExpired mobile longer rotate locked limit disabled exists consent forbidden private busy stale price state early load duplicate range verify unconfirmed phone wrongCode expiredCode assignment sameWorker workerName aiUnavailable googleOnly oauthFormat'.split(' '))
function operator({role,env,store,origins=sites,identity,request,html}){
 if(!['admin','provider'].includes(role))throw Error('Invalid service role')
 const market=role==='admin'?createMarket(store,{env,identity,request}):null
 const page=html||fs.readFileSync(path.join(__dirname,'..',role+'.html'))
 const ops=require('./operations.cjs')(store,env,request)
 ops.start()
 const counters=new Map()
 const common={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'strict-origin-when-cross-origin','X-Robots-Tag':'noindex, nofollow','Permissions-Policy':'microphone=(self),camera=(),geolocation=(self)','Cross-Origin-Opener-Policy':'same-origin-allow-popups','Content-Security-Policy':"frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}
 const server=http.createServer({keepAliveTimeout:15000},async(req,res)=>{
  const reply=(code,obj,type='application/json; charset=utf-8')=>{
   if(res.writableEnded||res.destroyed)return
   res.writeHead(code,{...common,'Content-Type':type})
   res.end(type.startsWith('application/json')?JSON.stringify(obj):obj)
  }
  const url=req.url.split('?',1)[0],origin=req.headers.origin
  const site=Object.keys(origins).find(k=>origins[k]===origin)
  // Only customer and provider can share an origin. Session checks still
  // require the account's exact role for both sync and live events.
  const chosen=req.headers['x-gramsetu-role']
  const client=chosen===undefined?site:site==='customer'&&chosen==='provider'?'provider':null
  const read=req.method==='GET'||req.method==='HEAD'
  const started=performance.now()
  if(url!=='/api/events')res.once('finish',()=>ops.observe(url,res.statusCode,Math.round(performance.now()-started)))
  try{
   if(read&&url==='/livez')return reply(200,'live','text/plain')
   if(read&&url==='/healthz'){
    if(market)await store.revision()
    res.setHeader('Access-Control-Allow-Origin',origins.customer)
    res.setHeader('X-GramSetu-Role',role)
    return reply(200,'ready','text/plain')
   }
   if(read&&['/','/'+role,'/'+role+'/','/'+role+'.html'].includes(url))return reply(200,page,'text/html; charset=utf-8')
   if(!market||!/^\/api\/(events|metrics|config|settings|signin|sync|action|logout|signal|guide|speak|transcribe|assist)$/.test(url))return reply(404,{error:'missing'})
   if(!client)return reply(403,{error:'forbidden'})
   res.setHeader('Vary','Origin')
   res.setHeader('Access-Control-Allow-Origin',origin)
   if(req.method==='OPTIONS'){
    res.setHeader('Access-Control-Allow-Methods','POST')
    res.setHeader('Access-Control-Allow-Headers','content-type,x-gramsetu,x-session'+(site==='customer'?',x-gramsetu-role':''))
    res.setHeader('Access-Control-Max-Age','1200')
    return reply(204,{})
   }
   if(req.method!=='POST'||req.headers['x-gramsetu']!=='5'||req.headers['content-type']?.split(';')[0]!=='application/json')return reply(403,{error:'forbidden'})
   const op=url.slice(5),max=op==='transcribe'?1150000:42000
   const ip=String(req.headers['x-forwarded-for']||req.socket.remoteAddress).split(',').at(-1).trim().slice(0,100)
   const id=ip+':'+op,now=Date.now()
   const c=counters.get(id)
   if(!c||c.end<=now)counters.set(id,{n:0,end:now+60000})
   if(counters.size>3000)for(const [k,v] of counters)if(v.end<=now)counters.delete(k)
   if(++counters.get(id).n>({signin:20,config:100,action:160,sync:900,guide:70,signal:380}[op]||40))return reply(429,{error:'limit'})
   let raw=''
   req.setEncoding('utf8')
   for await(const part of req){raw+=part;if(Buffer.byteLength(raw)>max)return reply(413,{error:'invalid'})}
   let body
   try{body=JSON.parse(raw)}catch{return reply(400,{error:'invalid'})}
   if(!body||typeof body!=='object'||Array.isArray(body))return reply(400,{error:'invalid'})
   const cookie='__Host-GramSetuMain'
   const token=client==='admin'?(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookie+'='))?.slice(cookie.length+1)||'':req.headers['x-session']||''
   if(['signin','config','assist','speak','transcribe','action'].includes(op)){
    const cap={signin:20,config:100,action:160}[op]||40
    if(!await store.rate('edge:'+id,cap,60000))return reply(429,{error:'limit'})
   }
   const stream=op==='assist'&&!body.job&&body.stream===true&&!['match','plan'].includes(body.task)
   function emit(chunk){
    if(res.destroyed||res.writableEnded)return
    if(!res.headersSent)res.writeHead(200,{...common,'Content-Type':'application/x-ndjson','Cache-Control':'private, no-store, no-transform','X-Accel-Buffering':'no'})
    res.write(JSON.stringify(chunk)+'\n')
   }
   const data=await market.run(client,op==='metrics'?'events':op,body,token,ip,stream?emit:null)
   if(op==='metrics')return data.me.admin?reply(200,ops.stats()):reply(403,{error:'forbidden'})
   if(op==='events')return ops.watch(res,data.me,body,common)
   if(stream){emit({done:true,...data});return res.end()}
   if(client==='admin'&&['signin','logout'].includes(op)){
    res.setHeader('Set-Cookie',cookie+'='+(data.token||'')+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+(op==='logout'?0:28800))
    delete data.token
   }
   return reply(200,data)
  }catch(err){
   const e=exposed.has(err.message)?err.message:'offline'
   if(e==='offline')console.error('Request could not complete',err.name,typeof err.code==='string'&&/^[A-Z0-9_]{1,20}$/.test(err.code)?err.code:'')
   if(res.headersSent)return res.end(JSON.stringify({error:e})+'\n')
   return reply(e==='offline'?503:e==='limit'?429:e==='locked'||e==='credentials'?401:e==='forbidden'?403:400,{error:e})
  }
 })
 server.stopEvents=ops.stop
 server.on('close',ops.stop)
 return server
}
if(require.main===module)(async()=>{
 const env=process.env,role=env.GS_ROLE
 let store
 if(role==='admin'){
  if(!env.GS_OPERATOR_EMAIL_SHA256||!env.GS_ADMIN_PASSWORD_HASH)throw Error('Staff account missing')
  if(env.RENDER&&(!env.GS_TEAM_SECRET||!env.DATABASE_URL))throw Error('Persistent storage configuration missing')
  store=await openMarket({url:env.DATABASE_URL,dbfile:env.RENDER?null:env.GS_DB||'gramsetu.sqlite'})
  const settings=await require('./settings.cjs')(store,env).read()
  console.log(JSON.stringify({event:'features',googleConfigured:!!settings.client,sarvamConfigured:!!settings.sarvam}))
 }
 const srv=operator({role,env,store})
 srv.listen(Number(env.PORT)||10000,'0.0.0.0',()=>console.log(JSON.stringify({event:'ready',role,version:6})))
 process.on('SIGTERM',()=>{srv.stopEvents();srv.close(async()=>{if(store)await store.close();process.exit(0)})})
})().catch(e=>{console.error('Startup failed. Check service configuration and database connectivity.',e.name);process.exit(1)})
module.exports={operator,sites}
