'use strict'
// Production cookie and origin rules, isolated loopback servers, disposable passes.
// Never load deployed credentials or print a pass, cookie or pairing code.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path')
const https=require('node:https'),assert=require('node:assert/strict')
const {execFileSync}=require('node:child_process')
const {randomBytes}=require('node:crypto')
const {operator,sites}=require('./operator.cjs')
const {chromium}=require('playwright')

function credentials(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'gs-login-'))
 try{
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout','key.pem','-out','cert.pem','-days','1','-subj','/CN=localhost'],{cwd:dir,stdio:'ignore'})
  return {key:fs.readFileSync(path.join(dir,'key.pem')),cert:fs.readFileSync(path.join(dir,'cert.pem'))}
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
const {hash}=require('./google.cjs')
const openStore=require('./store.cjs')
const {passwordHash}=require('./auth.cjs')
async function fixture({client,identity,request,identityScript}={}){
 const servers=[],origins={},cert=credentials()
 const pass=randomBytes(24).toString('hex'),replacement=randomBytes(24).toString('hex')
 const email='owner@example.invalid'
 const env={GOOGLE_CLIENT_ID:client,GS_OPERATOR_EMAIL_SHA256:hash(email),GS_ADMIN_PASSWORD_HASH:await passwordHash(pass),GS_TEAM_SECRET:randomBytes(32).toString('hex')}
 if(request)Object.assign(env,{SARVAM_ENABLED:'yes',SARVAM_API_KEY:randomBytes(20).toString('hex')})
 let store,cleanup=async()=>{}
 if(process.env.PGQA){
  const cfg=new URL(process.env.PGQA)
  assert(!process.env.RENDER&&['127.0.0.1','localhost'].includes(cfg.hostname))
  const schema='browser_'+randomBytes(10).toString('hex')
  const pool=new(require('pg').Pool)({connectionString:cfg.href})
  await pool.query('CREATE SCHEMA '+schema)
  cfg.searchParams.set('options','-c search_path='+schema)
  store=await openStore({url:cfg.href,secret:env.GS_TEAM_SECRET})
  cleanup=async()=>{await pool.query('DROP SCHEMA '+schema+' CASCADE');await pool.end()}
 }else store=await openStore({dbfile:':memory:',secret:env.GS_TEAM_SECRET})
 const start=async(role,handler)=>{
  const srv=https.createServer(cert,handler)
  servers.push(srv)
  await new Promise(done=>srv.listen(0,'127.0.0.1',done))
  origins[role]='https://127.0.0.1:'+srv.address().port
 }
 const html=role=>{
  const page=Object.keys(sites).reduce((out,k)=>out.replaceAll(sites[k],origins[k]),fs.readFileSync('web-test/'+role+'.html','utf8'))
  return identityScript?page.replaceAll('https://accounts.google.com/gsi/client',origins.customer+'/test-google.js'):page
 }
 const listeners={}
 for(const role of ['admin','provider','customer'])await start(role,(req,res)=>listeners[role](req,res))
 for(const role of ['admin','provider','customer']){
  let listener
  if(role==='customer')listener=(req,res)=>{
   if(identityScript&&req.url==='/test-google.js'){
    res.writeHead(200,{'Content-Type':'text/javascript'});res.end(identityScript);return
   }
   const page=req.url.split('?')[0]==='/provider.html'?'public/provider':role
   res.writeHead(200,{'Content-Type':'text/html','Cache-Control':'no-store'});res.end(html(page))
  }
  else{
   const s=operator({role,env,store,origins,identity,request,html:html(role)})
   listener=(req,res)=>s.emit('request',req,res)
  }
  listeners[role]=listener
 }
 return {origins,pass,email,replacement,async close(){for(const s of servers){s.close();s.closeAllConnections()}await store.close();await cleanup()}}
}
module.exports={fixture,chromium}
