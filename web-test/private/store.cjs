'use strict'
const GS=require('../src/core.js')
async function openMarket({url,dbfile}){
 let sql,close
 if(url){
  const {Pool}=require('pg')
  const pool=new Pool({connectionString:url,max:5,connectionTimeoutMillis:8000,statement_timeout:10000})
  pool.on('error',()=>console.error('Database connection closed'))
  sql=async(q,args=[])=>{let n=0;return (await pool.query(q.replace(/\?/g,()=>'$'+ ++n),args)).rows}
  close=()=>pool.end()
 }else{
  if(!dbfile)throw Error('No store configured')
  const db=new(require('node:sqlite').DatabaseSync)(dbfile)
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;')
  sql=async(q,args=[])=>db.prepare(q).all(...args)
  close=()=>db.close()
 }
 for(const ddl of [
  'CREATE TABLE IF NOT EXISTS gs_accounts(id TEXT PRIMARY KEY, role TEXT NOT NULL, identity_key TEXT UNIQUE NOT NULL, password_hash TEXT, mobile TEXT NOT NULL, created_at BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS gs_sessions(key_hash TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES gs_accounts(id), expires BIGINT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS gs_session_expiry ON gs_sessions(expires)',
  'CREATE TABLE IF NOT EXISTS gs_settings(slot INTEGER PRIMARY KEY, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS gs_usage(day TEXT PRIMARY KEY, calls INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS gs_market(slot INTEGER PRIMARY KEY, rev INTEGER NOT NULL, body TEXT NOT NULL)'
 ])await sql(ddl)
 await sql('INSERT INTO gs_market(slot,rev,body) VALUES(1,?,?) ON CONFLICT(slot) DO NOTHING',[1,JSON.stringify({db:GS.initial(),replays:[]})])
 const one=async(q,a)=>(await sql(q,a))[0]
 const load=async()=>JSON.parse((await one('SELECT body FROM gs_market WHERE slot=1')).body)
 const revision=async()=>Number((await one('SELECT rev FROM gs_market WHERE slot=1')).rev)
 // The revision check and write are atomic across deployments. Re-evaluate
 // business constraints against the new version before retrying a conflict.
 async function write(apply){
  for(let i=0;i<5;i++){
   const root=await load(),base=root.db.rev
   const {next,value}=apply(root)
   if(!next)return value
   const ok=await one('UPDATE gs_market SET rev=?,body=? WHERE slot=1 AND rev=? RETURNING rev',[next.db.rev,JSON.stringify(next),base])
   if(ok)return value
  }
  throw Error('stale')
 }
 return {load,revision,write,close,
  settings:async()=> (await one('SELECT data FROM gs_settings WHERE slot=1'))?.data,
  saveSettings:data=>sql('INSERT INTO gs_settings(slot,data) VALUES(1,?) ON CONFLICT(slot) DO UPDATE SET data=excluded.data',[data]),
  allowAi:async cap=>!!(await one("INSERT INTO gs_usage(day,calls) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET calls=gs_usage.calls+1 WHERE gs_usage.calls<? RETURNING calls",[new Date(Date.now()+19800000).toISOString().slice(0,10),cap])),
  find:key=>one('SELECT * FROM gs_accounts WHERE identity_key=?',[key]),
  create:({id,role,identity,password,mobile})=>one('INSERT INTO gs_accounts(id,role,identity_key,password_hash,mobile,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(identity_key) DO NOTHING RETURNING *',[id,role,identity,password||null,mobile,Date.now()]),
  updatePassword:(id,expected,next)=>one('UPDATE gs_accounts SET password_hash=? WHERE id=? AND password_hash=? RETURNING id',[next,id,expected]),
  clearUser:id=>sql('DELETE FROM gs_sessions WHERE account=?',[id]),
  revoke:key=>sql('DELETE FROM gs_sessions WHERE key_hash=?',[key]),
  async issue(id,key,until){
   await sql('DELETE FROM gs_sessions WHERE expires<=?',[Date.now()])
   await sql('INSERT INTO gs_sessions(key_hash,account,expires) VALUES(?,?,?)',[key,id,until])
  },
  session:key=>one('SELECT a.id,a.role,a.mobile FROM gs_accounts a JOIN gs_sessions s ON s.account=a.id WHERE s.key_hash=? AND s.expires>?',[key,Date.now()])
 }
}
module.exports=openMarket
