'use strict'
const GS=require('../src/core.js')
const {tables,codec}=require('./storage-v2.cjs')
const {digest,check}=require('./auth.cjs')
const {randomUUID,randomInt}=require('node:crypto')
const day=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
const params=a=>a.map(()=>'?').join(',')
async function openMarket({url,dbfile,secret=process.env.GS_TEAM_SECRET}){
 const {pack,unpack}=codec(secret),t=tables({pack,unpack})
 let sql,close,tx
 if(url){
  const {Pool}=require('pg')
  const pool=new Pool({connectionString:url,max:Math.min(32,Number(process.env.GS_POOL||10)),connectionTimeoutMillis:6500,statement_timeout:10000,idle_in_transaction_session_timeout:15000})
  pool.on('error',()=>console.error(JSON.stringify({event:'db_disconnect'})))
  const bind=c=>async(q,args=[])=>{let n=0;return (await c.query(q.replace(/\?/g,()=>'$'+ ++n),args)).rows}
  sql=bind(pool)
  close=()=>pool.end()
  tx=async fn=>{
   const c=await pool.connect(),q=bind(c)
   try{await q('BEGIN');const r=await fn(q);await q('COMMIT');return r}
   catch(e){await q('ROLLBACK').catch(()=>{});throw e}finally{c.release()}
  }
 }else{
  if(!dbfile)throw Error('No store configured')
  const db=new(require('node:sqlite').DatabaseSync)(dbfile)
  db.exec('PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;')
  const raw=async(q,args=[])=>db.prepare(q).all(...args)
  let tail=Promise.resolve()
  const queue=fn=>{const r=tail.then(fn);tail=r.catch(()=>{});return r}
  sql=(...a)=>queue(()=>raw(...a))
  tx=fn=>queue(async()=>{db.exec('BEGIN IMMEDIATE');try{const v=await fn(raw);db.exec('COMMIT');return v}catch(e){db.exec('ROLLBACK');throw e}})
  close=()=>db.close()
 }
 const lock=url?' FOR UPDATE':''
 try{await tx(async sql=>{
 if(url)await sql('SELECT pg_advisory_xact_lock(731901)')
 for(const ddl of [
  'CREATE TABLE IF NOT EXISTS gs_accounts(id TEXT PRIMARY KEY, role TEXT NOT NULL, identity_key TEXT UNIQUE NOT NULL, password_hash TEXT, mobile TEXT NOT NULL, created_at BIGINT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS gs_sessions(key_hash TEXT PRIMARY KEY, account TEXT NOT NULL REFERENCES gs_accounts(id), expires BIGINT NOT NULL)',
  'CREATE INDEX IF NOT EXISTS gs_session_expiry ON gs_sessions(expires)',
  'CREATE TABLE IF NOT EXISTS gs_settings(slot INTEGER PRIMARY KEY, data TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS gs_usage(day TEXT PRIMARY KEY, calls INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS gs_market(slot INTEGER PRIMARY KEY, rev INTEGER NOT NULL, body TEXT NOT NULL)'
 ])await sql(ddl)
 await sql('INSERT INTO gs_market(slot,rev,body) VALUES(1,?,?) ON CONFLICT(slot) DO NOTHING',[1,JSON.stringify({db:GS.initial(),replays:[]})])

 await sql('SELECT rev FROM gs_market WHERE slot=1'+lock)
 await t.migrate(sql)
 if(secret)for(const a of await sql("SELECT id,mobile FROM gs_accounts WHERE mobile<>'' AND mobile NOT LIKE 'g2.%'"))await sql('UPDATE gs_accounts SET mobile=? WHERE id=?',[pack(a.mobile),a.id])
 })}catch(e){await close();throw e}
 const one=async(q,a)=>(await sql(q,a))[0]
 const revision=async()=>Number((await one('SELECT rev FROM gs_clock WHERE slot=1')).rev)
 const mobile=a=>{if(a?.mobile?.startsWith('g2.'))a.mobile=unpack(a.mobile);return a}
 const rollback=()=>tx(async q=>{
  await q('SELECT rev FROM gs_clock WHERE slot=1'+lock)
  const summary=await t.rollback(q)
  for(const a of await q("SELECT * FROM gs_accounts WHERE mobile LIKE 'g2.%'"))await q('UPDATE gs_accounts SET mobile=? WHERE id=?',[mobile(a).mobile,a.id])
  return summary
 })
 let cache,loading
 async function catalog(q,version){
  if(cache?.version===version)return cache
  if(q!==sql)return buildCatalog(q,version)
  if(loading?.version===version)return loading.promise
  const promise=buildCatalog(q,version)
  loading={version,promise}
  try{return await promise}finally{if(loading?.promise===promise)loading=null}
 }
 async function buildCatalog(q,version){
  const places=t.rows(await q('SELECT body FROM gs_places ORDER BY id')).sort((a,b)=>Number(b.id==='wana')-Number(a.id==='wana'))
  const listings=t.rows(await q('SELECT body FROM gs_listings')).sort((a,b)=>Number(b.id.slice(1))-Number(a.id.slice(1)))
  const byId=new Map(listings.map(l=>[l.id,l])),areas=new Map()
  for(const l of listings){
   if(l.status!=='approved'||!l.active||!GS.enabled({places},l.base,l.service))continue
   for(const id of GS.allowed({places},l)){
    if(!l.areas.includes(id)||!GS.enabled({places},id,l.service))continue
    if(!areas.has(id))areas.set(id,[])
    areas.get(id).push(l)
   }
  }
  const workersByArea=new Map([...areas].map(([id,ls])=>[id,new Set(ls.map(l=>l.owner))]))
  const publicAreas=new Map()
  for(const [id,rows] of areas)publicAreas.set(id,rows.map(({phone,opt,...l})=>l))
  const result={places,listings,areas,byId,version,publicAreas,workersByArea}
  if(!cache||cache.version<version)cache=result
  return result
 }
 const scope=(me,area)=>[me.admin?'all':'catalog','user:'+me.id,me.role==='customer'?(area?'area:'+area:'schedule'):'user:'+me.id]
 // Collapse auth, grants, configuration flag and the user's rows into a single PG round trip.
 async function hydrate(role,token,b){
  const area=b.area||''
  check(typeof area==='string'&&area.length<60)
  const visitor=!token&&role==='customer'
  if(!visitor)check(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token),'locked')
  const field=role==='customer'?'customer':'worker'
  const row=await one(`SELECT a.id,a.mobile,cl.rev,cl.catalog,
  (SELECT MAX(rev) FROM gs_touches WHERE scope IN ('catalog','user:'||a.id,?)) AS touched,
  (SELECT data FROM gs_settings WHERE slot=1) AS settings,
  ARRAY(SELECT json_build_array(i.area,i.service,p.workday,p.starts,p.qty)::text FROM gs_interest i
   LEFT JOIN gs_request_slots p USING(account,area,service) WHERE i.account=a.id) AS wanted,
  ARRAY(SELECT j.body FROM gs_jobs j WHERE j.${field}=a.id ORDER BY j.created DESC) AS jobs,
  ARRAY(SELECT json_build_array(r.id,r.body)::text FROM gs_rooms r JOIN gs_jobs j ON j.id=r.id
  WHERE r.recipient=a.id AND r.expires>? AND j.blocking=1 AND (j.customer=a.id OR j.worker=a.id)) AS calls
  FROM gs_clock cl CROSS JOIN ${visitor?"(SELECT 'visitor' AS id, '' AS mobile) a":"gs_accounts a JOIN gs_sessions s ON a.id=s.account"}
  WHERE cl.slot=1 ${visitor?'':'AND s.key_hash=? AND s.expires>? AND a.role=?'}`,
  [role==='customer'?(area?'area:'+area:'schedule'):'catalog',Date.now(),...(visitor?[]:[digest(token),Date.now(),role])])
  check(row,'locked')
  const me=visitor?{role,id:'visitor',signedIn:false}:{role,id:row.id,phone:mobile(row).mobile,admin:false,signedIn:true}
  const rings=row.calls.map(x=>{const [job,body]=JSON.parse(x);return {job,...unpack(body)}}).filter(r=>!r.answer).map(({job,room,until})=>({job,room,until}))
  return {me,rings,settings:row.settings,view:await view(me,b.rev,area,row,b.catalog)}
 }
 let schedule
 function calendar(rev){
  if(!schedule||schedule.rev!==rev){
   const promise=sql('SELECT id,worker,workday AS date,starts AS hour,stops AS stop,state FROM gs_jobs WHERE blocking=1 AND workday>=?',[GS.day(0)]).then(rows=>rows.map(x=>({...x,end:x.stop})))
   schedule={rev,promise}
   promise.catch(()=>{if(schedule?.promise===promise)schedule=null})
  }
  return schedule.promise
 }
 async function view(me,prev,area,preload,known){
  check(area==null||typeof area==='string'&&area.length<60)
  const [{rev,catalog:v,touched}]=preload?[preload]:await sql('SELECT rev,catalog,(SELECT MAX(rev) FROM gs_touches WHERE scope IN (?,?,?)) AS touched FROM gs_clock WHERE slot=1',scope(me,area))
  if(Number.isSafeInteger(prev)&&prev>=v&&prev<=rev&&prev>=Number(touched||0))return
  const catalogData=await catalog(sql,v)
  const {places}=catalogData
  const where=me.admin?'':me.role==='customer'?'WHERE customer=?':'WHERE worker=?'
  const jobs=preload?preload.jobs.map(unpack):me.signedIn?t.rows(await sql('SELECT body FROM gs_jobs '+where+' ORDER BY created DESC',me.admin?[]:[me.id])):[]
  const listings=me.role==='customer'&&area?(catalogData.areas.get(area)||[]).slice():catalogData.listings
  if(me.role==='customer'&&area)for(const j of jobs){
   const l=catalogData.byId.get(j.provider)
   if(l&&!listings.includes(l))listings.push(l)
  }
  let blocks=me.role==='customer'?await calendar(rev):jobs
  if(me.role==='customer'&&area){
   const workers=catalogData.workersByArea.get(area)
   blocks=blocks.filter(b=>workers?.has(b.worker))
  }
  const events=me.admin?t.rows(await sql('SELECT body FROM gs_events ORDER BY rev DESC,n DESC LIMIT 50')).reverse():[]
  const delta=known===v&&Number.isInteger(prev)&&prev>=v
  const cached=me.role==='customer'&&area&&jobs.length===0
  const view=GS.view({rev,places,listings:cached?[]:listings,jobs,blocks,events},me,delta)
  if(!delta&&cached)view.listings=catalogData.publicAreas.get(area)||[]
  if(me.admin)view.interest=await sql('SELECT area,service,COUNT(*) AS count FROM gs_interest GROUP BY area,service ORDER BY count(*) DESC')
  else if(me.signedIn&&me.role==='customer')view.interest=preload?preload.wanted.map(x=>{
   const [area,service,date,hour,qty]=JSON.parse(x)
   return {area,service,date,hour,qty}
  }):await sql('SELECT i.area,i.service,p.workday AS date,p.starts AS hour,p.qty FROM gs_interest i LEFT JOIN gs_request_slots p USING(account,area,service) WHERE i.account=?',[me.id])
  if(delta){delete view.listings;delete view.places}
  else view.catalog=v
  return view
 }
 const getJob=async id=>{check(typeof id==='string');const j=await one('SELECT body FROM gs_jobs WHERE id=?',[id]);return j&&unpack(j.body)}
 async function command(me,c,key){
  const fp=digest(JSON.stringify(c))
  return tx(async q=>{
   const [clock]=await q('SELECT * FROM gs_clock WHERE slot=1'+lock)
   check(clock&&Number.isSafeInteger(clock.rev),'stale')
   const [r]=await q('SELECT body FROM gs_replays WHERE actor=? AND replay=?',[me.id,key])
   if(r){const saved=JSON.parse(r.body);check(saved.fp===fp,'duplicate');return saved.result}
   const {places,listings,byId}=await catalog(q,clock.catalog)
   if(c.op==='interest'){
    check(me.role==='customer'&&me.signedIn,'forbidden')
    const place=GS.by(places,c.area)
    check(place&&!place.requested&&GS.item(c.service)&&typeof c.active==='boolean')
    if(c.active){
     check(GS.enabled({places},c.area,c.service),'range')
     await q('INSERT INTO gs_interest VALUES(?,?,?) ON CONFLICT(account,area,service) DO NOTHING',[me.id,c.area,c.service])
     if(c.date!==undefined||c.hour!==undefined||c.qty!==undefined){
      check(GS.requestable(c.service,c.date,c.hour,c.qty),'busy')
      await q('INSERT INTO gs_request_slots VALUES(?,?,?,?,?,?) ON CONFLICT(account,area,service) DO UPDATE SET workday=excluded.workday,starts=excluded.starts,qty=excluded.qty',[me.id,c.area,c.service,c.date,c.hour,c.qty])
     }
    }else await q('DELETE FROM gs_interest WHERE account=? AND area=? AND service=?',[me.id,c.area,c.service])
    const rev=clock.rev+1
    await q("INSERT INTO gs_touches(scope,rev) VALUES ('all',?),(?,?) ON CONFLICT(scope) DO UPDATE SET rev=excluded.rev",[rev,'user:'+me.id,rev])
    await q('UPDATE gs_clock SET rev=? WHERE slot=1',[rev])
    await t.replay(q,{actor:me.id,key,fp,result:c.active})
    return c.active
   }
   const catOp=['place','centre','link','health','addArea','requestArea','switch','apply','verify','roster','availability','stock'].includes(c.op)
   const db={rev:clock.rev,seq:clock.seq,places:catOp?structuredClone(places):places,listings:[],jobs:[],events:[]}
   const ids=new Set()
   if(c.op==='order'){
    check(c.method==='cash'&&Array.isArray(c.lines)&&c.lines.length>0&&c.lines.length<=8&&c.lines.every(x=>x&&typeof x.provider==='string'))
    const [count]=await q('SELECT COUNT(*) AS n FROM gs_jobs WHERE customer=? AND created>?',[me.id,Date.now()-86400000])
    check(Number(count.n)<35,'limit')
    c.lines.forEach(x=>ids.add(x.provider))
   }else if(!catOp){
    check(typeof c.id==='string')
    db.jobs=t.rows(await q('SELECT body FROM gs_jobs WHERE cart=(SELECT cart FROM gs_jobs WHERE id=?)',[c.id]))
    for(const j of db.jobs)ids.add(j.provider)
    if(c.provider)ids.add(c.provider)
   }
   if(c.op==='apply')check(c.phone===me.phone,'mobile')
   db.listings=structuredClone(catOp?listings.filter(l=>l.id===c.id||l.owner===me.id):[...ids].map(id=>byId.get(id)).filter(Boolean))
   const workers=[...new Set(db.listings.map(l=>l.owner))]
   if(!catOp&&workers.length){
    const rows=await q('SELECT id,worker,workday AS date,starts AS hour,stops AS stop,state FROM gs_jobs WHERE blocking=1 AND worker IN ('+params(workers)+')',workers)
    for(const x of rows)if(!GS.by(db.jobs,x.id))db.jobs.push({...x,end:x.stop,shadow:true})
   }
   const before=new Map([...db.listings,...db.places,...db.jobs].map(x=>[x.id,JSON.stringify(x)]))
   const changed=x=>before.get(x.id)!==JSON.stringify(x)
   const result=GS.execute(db,me,c,()=>String(randomInt(100000,1000000)))
   // Clear only the preferred slot that actually made it into a submitted order.
   if(c.op==='order')for(const line of c.lines){
    await q('DELETE FROM gs_interest WHERE account=? AND area=? AND service=? AND EXISTS (SELECT 1 FROM gs_request_slots p WHERE p.account=gs_interest.account AND p.area=gs_interest.area AND p.service=gs_interest.service AND p.workday=? AND p.starts=? AND p.qty=?)',[me.id,c.area,line.service,c.date,line.hour,line.qty])
   }
   const rev=clock.rev+1,targets=new Set(['all','user:'+me.id])
   let dirty=catOp
   if(catOp)for(const p of db.places.filter(changed))await t.place(q,p)
   for(const l of db.listings.filter(changed)){dirty=true;await t.listing(q,l)}
   for(const j of db.jobs.filter(x=>!x.shadow&&changed(x))){
    await t.job(q,j)
    const prev=before.has(j.id)&&JSON.parse(before.get(j.id))
    for(const row of [prev,j].filter(Boolean)){
     targets.add('user:'+row.worker);targets.add('user:'+row.customer)
     if(!prev||prev.state!==j.state||prev.hour!==j.hour||prev.worker!==j.worker||prev.date!==j.date){
      targets.add('schedule')
      for(const l of listings)if(l.owner===row.worker)for(const id of l.areas)targets.add('area:'+id)
     }
    }
   }
   if(dirty)targets.add('catalog')
   await t.replay(q,{actor:me.id,key,fp,result})
   await t.events(q,rev,db.events)
   const list=[...targets]
   await q('INSERT INTO gs_touches(scope,rev) VALUES '+list.map(()=>'(?,?)').join(',')+' ON CONFLICT(scope) DO UPDATE SET rev=excluded.rev',list.flatMap(x=>[x,rev]))
   await q('UPDATE gs_clock SET rev=?,seq=?,catalog=? WHERE slot=1',[rev,db.seq,dirty?rev:clock.catalog])
   if(rev%256===0){await q('DELETE FROM gs_replays WHERE at<?',[Date.now()-604800000]);await q('DELETE FROM gs_events WHERE rev<?',[rev-5000])}
   return result
  })
 }
 async function rate(bucket,n,ms,q=sql){
  const key=digest(bucket+':'+(ms===172800000?day():Math.floor(Date.now()/ms)))
  return !!(await q('INSERT INTO gs_limits VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET n=gs_limits.n+1 WHERE gs_limits.n<? RETURNING n',[key,Date.now()+ms,n]))[0]
 }
 const cleanup=async()=>{for(const table of ['challenges','limits','rooms','sessions'])await sql('DELETE FROM gs_'+table+' WHERE expires<=?',[Date.now()])}
 async function signal(id,fn,notify=false){
  return tx(async q=>{
   // Match the booking writer lock order. Wake both clients on call changes only.
   if(notify)await q('SELECT rev FROM gs_clock WHERE slot=1'+lock)
   const [item]=await q('SELECT * FROM gs_jobs WHERE id=?'+lock,[id])
   check(item,'forbidden')
   const j=unpack(item.body)
   const [old]=await q('SELECT body FROM gs_rooms WHERE id=?',[id])
   const {room,value,save}=fn(j,old&&unpack(old.body))
   if(save){
    if(room)await q('INSERT INTO gs_rooms VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET recipient=excluded.recipient,expires=excluded.expires,body=excluded.body',[id,room.from==='customer'?j.worker:j.customer,room.until,pack(room)])
    else await q('DELETE FROM gs_rooms WHERE id=?',[id])
    if(notify){
     const [{rev}]=await q('UPDATE gs_clock SET rev=rev+1 WHERE slot=1 RETURNING rev')
     for(const account of [j.customer,j.worker])await q('INSERT INTO gs_touches(scope,rev) VALUES(?,?) ON CONFLICT(scope) DO UPDATE SET rev=excluded.rev',['user:'+account,rev])
    }
   }
   return value
  })
 }
 const rings=async id=>(await sql('SELECT r.id,r.body FROM gs_rooms r JOIN gs_jobs j ON j.id=r.id WHERE r.recipient=? AND r.expires>? AND j.blocking=1 AND (j.customer=? OR j.worker=?)',[id,Date.now(),id,id])).map(x=>({id:x.id,...unpack(x.body)})).filter(x=>!x.answer).map(x=>({job:x.id,room:x.room,until:x.until}))
 return {hydrate:url?hydrate:null,view,getJob,signal,rings,revision,command,close,rollback,rate,cleanup,
  since:rev=>sql('SELECT scope,rev FROM gs_touches WHERE rev>?',[rev]),scope,
  challenge:(id,role,nonce,expires)=>sql('INSERT INTO gs_challenges VALUES(?,?,?,?)',[digest(id),role,nonce,expires]),
  consume:id=>one('DELETE FROM gs_challenges WHERE id=? RETURNING *',[digest(id)]),
  clearRate:(id,ms)=>sql('DELETE FROM gs_limits WHERE bucket=?',[digest(id+':'+Math.floor(Date.now()/ms))]),
  settings:async()=> (await one('SELECT data FROM gs_settings WHERE slot=1'))?.data,
  saveSettings:data=>tx(async q=>{
   await q('INSERT INTO gs_settings(slot,data) VALUES(1,?) ON CONFLICT(slot) DO UPDATE SET data=excluded.data',[data])
   const [c]=await q('UPDATE gs_clock SET rev=rev+1,catalog=rev+1 WHERE slot=1 RETURNING rev')
   await q("INSERT INTO gs_touches VALUES('catalog',?) ON CONFLICT(scope) DO UPDATE SET rev=excluded.rev",[c.rev])
  }),
  allowAi:(cap,id,op)=>tx(async q=>{
   check(await rate('account:'+day()+id,20,172800000,q),'limit')
   check(await rate('model:'+op,op==='assist'?55:140,60000,q),'limit')
   check((await q("INSERT INTO gs_usage(day,calls) VALUES(?,1) ON CONFLICT(day) DO UPDATE SET calls=gs_usage.calls+1 WHERE gs_usage.calls<? RETURNING calls",[day(),cap]))[0],'limit')
   return true
  }),
  charge:(model,micros)=>sql('INSERT INTO gs_costs VALUES(?,?,1,?) ON CONFLICT(day,product) DO UPDATE SET calls=gs_costs.calls+1,micros=gs_costs.micros+excluded.micros',[day(),model,Math.ceil(micros)]),
  spend:()=>sql('SELECT product,calls,micros FROM gs_costs WHERE day=?',[day()]),
  async resource(topic){
   await sql('INSERT INTO gs_tasks(topic,due,tries) VALUES(?,0,0) ON CONFLICT(topic) DO NOTHING',[topic])
   const r=await one('SELECT body FROM gs_tasks WHERE topic=?',[topic])
   return r?.body&&JSON.parse(r.body)
  },
  async work(fetcher){
   const now=Date.now(),lease=randomUUID()
   const task=await one('UPDATE gs_tasks SET lease=?,due=? WHERE topic=(SELECT topic FROM gs_tasks WHERE due<=? ORDER BY due LIMIT 1'+(url?' FOR UPDATE SKIP LOCKED':'')+') AND due<=? RETURNING *',[lease,now+45000,now,now])
   if(!task)return
   let data
   try{data=await fetcher(task.topic)}catch{}
   if(data?.records?.length)await sql('UPDATE gs_tasks SET due=?,tries=0,body=? WHERE topic=? AND lease=?',[now+1800000,JSON.stringify(data),task.topic,lease])
   else await sql('UPDATE gs_tasks SET due=?,tries=tries+1 WHERE topic=? AND lease=?',[now+Math.min(1800000,15000*2**task.tries),task.topic,lease])
  },
  find:key=>one('SELECT * FROM gs_accounts WHERE identity_key=?',[key]).then(mobile),
  create:({id,role,identity,password,mobile})=>one('INSERT INTO gs_accounts(id,role,identity_key,password_hash,mobile,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(identity_key) DO NOTHING RETURNING *',[id,role,identity,password||null,secret&&mobile?pack(mobile):mobile,Date.now()]),
  updatePassword:(id,expected,next)=>one('UPDATE gs_accounts SET password_hash=? WHERE id=? AND password_hash=? RETURNING id',[next,id,expected]),
  clearUser:id=>sql('DELETE FROM gs_sessions WHERE account=?',[id]),
  revoke:key=>sql('DELETE FROM gs_sessions WHERE key_hash=?',[key]),
  hasGrant:(pending,role)=>one('SELECT 1 FROM gs_challenges WHERE id=? AND role=? AND expires>?',[digest(pending),role,Date.now()]),
  resetOwner:(identity,password,scope,id,pending)=>tx(async q=>{
   // Serialize resets and consume the ticket in the same transaction as revocation.
   if(url)await q('SELECT pg_advisory_xact_lock(731902)')
   const [proof]=await q('DELETE FROM gs_challenges WHERE id=? AND role=? AND expires>? RETURNING id',[digest(pending),scope+':verified',Date.now()])
   check(proof,'profileExpired')
   const [account]=await q("INSERT INTO gs_accounts(id,role,identity_key,password_hash,mobile,created_at) VALUES(?,'admin',?,?,'',?) ON CONFLICT(identity_key) DO UPDATE SET password_hash=excluded.password_hash WHERE gs_accounts.role='admin' RETURNING id",[id,identity,password,Date.now()])
   check(account,'credentials')
   await q('DELETE FROM gs_sessions WHERE account=?',[account.id])
   await q('DELETE FROM gs_challenges WHERE role IN (?,?)',[scope,scope+':verified'])
  }),
  async issue(id,key,until,expected){
   if(expected)return tx(async q=>{
    const [account]=await q("SELECT id FROM gs_accounts WHERE id=? AND role='admin' AND password_hash=?"+lock,[id,expected])
    check(account,'credentials')
    await q('INSERT INTO gs_sessions VALUES(?,?,?)',[key,id,until])
   })
   await sql('DELETE FROM gs_sessions WHERE expires<=?',[Date.now()])
   await sql('INSERT INTO gs_sessions(key_hash,account,expires) VALUES(?,?,?)',[key,id,until])
  },
  session:key=>one('SELECT a.id,a.role,a.mobile FROM gs_accounts a JOIN gs_sessions s ON s.account=a.id WHERE s.key_hash=? AND s.expires>?',[key,Date.now()]).then(mobile)
 }
}
module.exports=openMarket
