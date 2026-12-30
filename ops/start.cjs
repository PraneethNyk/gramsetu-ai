'use strict'
// Three local origins, isolated memory-only data. Never reads the production database or credentials.
const {readFileSync}=require('node:fs')
const {resolve}=require('node:path')
const {randomBytes}=require('node:crypto')
const http=require('node:http')
const {operator,sites}=require('../web-test/private/operator.cjs')
const {hash}=require('../web-test/private/google.cjs')
const {passwordHash}=require('../web-test/private/auth.cjs')
async function main(){
 if(process.env.RENDER||!process.env.GS_LOCAL_BOOTSTRAP||process.env.GS_LOCAL_BOOTSTRAP.trim().length<12)throw Error('Set GS_LOCAL_BOOTSTRAP to a temporary local password of at least 12 characters.')
 const ports={admin:8840,customer:8841,provider:8842}
 const origins=Object.fromEntries(Object.entries(ports).map(([k,p])=>[k,'http://localhost:'+p]))
 const env={GS_ADMIN_PASSWORD_HASH:await passwordHash(process.env.GS_LOCAL_BOOTSTRAP),GS_OPERATOR_EMAIL_SHA256:hash('owner@example.invalid'),GS_TEAM_SECRET:randomBytes(32).toString('hex')}
 const store=await require('../web-test/private/store.cjs')({dbfile:':memory:',secret:env.GS_TEAM_SECRET})
 const servers=[]
 for(const role of Object.keys(ports)){
  let html=readFileSync(resolve(__dirname,'../web-test/'+role+'.html'),'utf8')
  for(const key of Object.keys(ports))html=html.replaceAll(sites[key],origins[key])
  const server=role==='customer'?http.createServer((req,res)=>{
   let page=html
   if(req.url.split('?')[0]==='/provider.html'){
    page=readFileSync(resolve(__dirname,'../web-test/public/provider.html'),'utf8')
    for(const key of Object.keys(ports))page=page.replaceAll(sites[key],origins[key])
   }
   res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});res.end(page)
  }):operator({role,env,store,origins,html})
  await new Promise((ok,no)=>{server.once('error',no);server.listen(ports[role],'127.0.0.1',ok)})
  servers.push(server)
  console.log(role,origins[role])
 }
 console.log('Local Admin email owner@example.invalid. Data expires when this process exits.')
 const close=async()=>{for(const s of servers){s.stopEvents?.();s.close();s.closeAllConnections()}await store.close()}
 process.once('SIGINT',close);process.once('SIGTERM',close)
}
main().catch(e=>{console.error(e.message);process.exit(1)})
