'use strict'
// Version 2. All DDL and the backfill run in the same transaction under a writer fence.
const GS=require('../src/core.js')
const crypto=require('node:crypto')
const ddl=[
 'CREATE TABLE IF NOT EXISTS gs_clock(slot INTEGER PRIMARY KEY, rev INTEGER NOT NULL, seq INTEGER NOT NULL, catalog INTEGER NOT NULL)',
 'CREATE TABLE IF NOT EXISTS gs_places(id TEXT PRIMARY KEY, pin TEXT NOT NULL, body TEXT NOT NULL)',
 'CREATE INDEX IF NOT EXISTS gs_pins ON gs_places(pin)',
 'CREATE TABLE IF NOT EXISTS gs_listings(id TEXT PRIMARY KEY, owner TEXT NOT NULL, service TEXT NOT NULL, body TEXT NOT NULL)',
 'CREATE INDEX IF NOT EXISTS gs_owner ON gs_listings(owner,service)',
 'CREATE TABLE IF NOT EXISTS gs_jobs(id TEXT PRIMARY KEY, cart TEXT NOT NULL, customer TEXT NOT NULL, worker TEXT NOT NULL, created BIGINT NOT NULL, workday TEXT NOT NULL, starts INTEGER NOT NULL, stops INTEGER NOT NULL, state TEXT NOT NULL, blocking INTEGER NOT NULL, body TEXT NOT NULL)',
 'CREATE INDEX IF NOT EXISTS gs_customer ON gs_jobs(customer,created DESC)',
 'CREATE INDEX IF NOT EXISTS gs_worker ON gs_jobs(worker,workday)',
 'CREATE INDEX IF NOT EXISTS gs_cart ON gs_jobs(cart)',
 'CREATE INDEX IF NOT EXISTS gs_starts ON gs_jobs(workday,worker) WHERE blocking=1',
 'CREATE INDEX IF NOT EXISTS gs_history ON gs_jobs(created DESC)',
 'CREATE TABLE IF NOT EXISTS gs_replays(actor TEXT NOT NULL, replay TEXT NOT NULL, at BIGINT NOT NULL, body TEXT NOT NULL, PRIMARY KEY(actor,replay))',
 'CREATE INDEX IF NOT EXISTS gs_retry_time ON gs_replays(at)',
 'CREATE TABLE IF NOT EXISTS gs_events(rev INTEGER NOT NULL, n INTEGER NOT NULL, body TEXT NOT NULL, PRIMARY KEY(rev,n))',
 'CREATE TABLE IF NOT EXISTS gs_touches(scope TEXT PRIMARY KEY, rev INTEGER NOT NULL)',
 'CREATE INDEX IF NOT EXISTS gs_notify ON gs_touches(rev)',
 'CREATE TABLE IF NOT EXISTS gs_rooms(id TEXT PRIMARY KEY, recipient TEXT NOT NULL, expires BIGINT NOT NULL, body TEXT NOT NULL)',
 'CREATE INDEX IF NOT EXISTS gs_calls ON gs_rooms(recipient,expires)',
 'CREATE TABLE IF NOT EXISTS gs_challenges(id TEXT PRIMARY KEY, role TEXT NOT NULL, nonce TEXT NOT NULL, expires BIGINT NOT NULL)',
 'CREATE TABLE IF NOT EXISTS gs_limits(bucket TEXT PRIMARY KEY, n INTEGER NOT NULL, expires BIGINT NOT NULL)',
 'CREATE INDEX IF NOT EXISTS gs_expiries ON gs_limits(expires)',
 'CREATE TABLE IF NOT EXISTS gs_costs(day TEXT NOT NULL, product TEXT NOT NULL, calls INTEGER DEFAULT 0, micros BIGINT DEFAULT 0, PRIMARY KEY(day,product))',
 'CREATE TABLE IF NOT EXISTS gs_interest(account TEXT NOT NULL REFERENCES gs_accounts(id),area TEXT NOT NULL,service TEXT NOT NULL,PRIMARY KEY(account,area,service))',
 'CREATE INDEX IF NOT EXISTS gs_need ON gs_interest(area,service)',
 'CREATE TABLE IF NOT EXISTS gs_request_slots(account TEXT NOT NULL, area TEXT NOT NULL, service TEXT NOT NULL, workday TEXT NOT NULL, starts INTEGER NOT NULL, qty INTEGER NOT NULL, PRIMARY KEY(account,area,service), FOREIGN KEY(account,area,service) REFERENCES gs_interest(account,area,service) ON DELETE CASCADE)',
 'CREATE TABLE IF NOT EXISTS gs_tasks(topic TEXT PRIMARY KEY, due BIGINT NOT NULL, tries INTEGER NOT NULL, lease TEXT, body TEXT)',
 'CREATE INDEX IF NOT EXISTS gs_queue ON gs_tasks(due)'
]
function codec(secret){
 const key=secret&&crypto.createHash('sha256').update('gs/private/v2/'+secret).digest()
 const pack=x=>{
  const raw=JSON.stringify(x)
  if(!key)return raw
  const iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv)
  return 'g2.'+Buffer.concat([iv,cipher.update(raw),cipher.final(),cipher.getAuthTag()]).toString('base64')
 }
 const unpack=s=>{
  if(!s.startsWith('g2.'))return JSON.parse(s)
  const b=Buffer.from(s.slice(3),'base64'),c=crypto.createDecipheriv('aes-256-gcm',key,b.subarray(0,12))
  c.setAuthTag(b.subarray(-16))
  return JSON.parse(Buffer.concat([c.update(b.subarray(12,-16)),c.final()]).toString())
 }
 return {pack,unpack}
}
function tables({pack,unpack}){
 const place=(q,p)=>q('INSERT INTO gs_places VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET pin=excluded.pin,body=excluded.body',[p.id,p.pin,pack(p)])
 const listing=(q,l)=>q('INSERT INTO gs_listings VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET body=excluded.body',[l.id,l.owner,l.service,pack(l)])
 const job=(q,j)=>q('INSERT INTO gs_jobs VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET worker=excluded.worker,workday=excluded.workday,starts=excluded.starts,stops=excluded.stops,state=excluded.state,blocking=excluded.blocking,body=excluded.body',[j.id,j.cart,j.customer,j.worker,j.created,j.date,j.hour,j.end,j.state==='hold'?j.held:j.state,+GS.blocking(j),pack(j)])
 const replay=(q,r)=>q('INSERT INTO gs_replays VALUES(?,?,?,?) ON CONFLICT(actor,replay) DO NOTHING',[r.actor,r.key,Date.now(),JSON.stringify(r)])
 const events=async(q,rev,items)=>{for(const [i,x] of items.entries())await q('INSERT INTO gs_events VALUES(?,?,?)',[rev,i,JSON.stringify(x)])}
 async function migrate(q){
  for(const s of ddl)await q(s)
  const [legacy]=await q('SELECT * FROM gs_market WHERE slot=1')
  const [clock]=await q('SELECT * FROM gs_clock WHERE slot=1')
  if(legacy.rev===-2&&clock)return
  if(legacy.rev<1)throw Error('Migration fence mismatch')
  const {db,replays}=JSON.parse(legacy.body)
  if(db.rev!==legacy.rev)throw Error('Check legacy storage')
  if(clock){
   // A deliberate downgrade materialized all records. Rebuild derived rows on re-upgrade.
   for(const name of ['places','listings','jobs','events','replays','touches','clock'])await q('DELETE FROM gs_'+name)
  }
  for(const p of db.places)await place(q,p)
  for(const l of db.listings)await listing(q,l)
  for(const j of db.jobs)await job(q,j)
  for(const r of replays)await replay(q,r)
  await events(q,db.rev,db.events)
  await q('INSERT INTO gs_clock VALUES(1,?,?,?)',[db.rev,db.seq,db.rev])
  // Old versions compare against the revision inside the JSON before every write.
  await q('UPDATE gs_market SET rev=-2 WHERE slot=1')
 }
 const rows=r=>r.map(x=>unpack(x.body))
 async function rollback(q){
  const [{rev,seq}]=await q('SELECT * FROM gs_clock WHERE slot=1')
  const db={rev,seq,places:rows(await q('SELECT body FROM gs_places')),listings:rows(await q('SELECT body FROM gs_listings')),jobs:rows(await q('SELECT body FROM gs_jobs ORDER BY created DESC')),events:rows(await q('SELECT body FROM gs_events ORDER BY rev DESC,n DESC LIMIT 1000')).reverse()}
  const replays=rows(await q('SELECT body FROM gs_replays ORDER BY at DESC LIMIT 500')).reverse()
  const done=await q('UPDATE gs_market SET body=?,rev=? WHERE slot=1 AND rev=-2 RETURNING rev',[JSON.stringify({db,replays}),rev])
  if(!done[0])throw Error('Rollback fence missing')
  await q('DELETE FROM gs_sessions')
  return {rev,jobs:db.jobs.length}
 }
 return {rows,place,listing,job,events,replay,migrate,rollback}
}
module.exports={tables,codec}
