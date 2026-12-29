'use strict'
// Only ephemeral loopback schemas. Never takes a target site, credential or customer data.
const {Pool}=require('pg'),http=require('node:http'),crypto=require('node:crypto')
const {join,resolve}=require('node:path')
const root=resolve(process.argv[2]||'web-test')
const {operator,sites}=require(join(root,'private/operator.cjs'))
const open=require(join(root,'private/store.cjs'))
const GS=require(join(root,'src/core.js'))
const rnd=()=>crypto.randomBytes(32).toString('hex'), hash=s=>crypto.createHash('sha256').update(s).digest('hex')
const {setTimeout:wait}=require('node:timers/promises')
const assert=require('node:assert/strict')
const cfg=new URL(process.env.PGQA)
assert(['127.0.0.1','localhost'].includes(cfg.hostname)&&!process.env.RENDER)
const pct=(v,p)=>Math.round(v.slice().sort((a,b)=>a-b)[Math.ceil(v.length*p)-1]||0)
async function test(n){
 const schema='qa_'+rnd().slice(0,14),master=new Pool({connectionString:cfg.href})
 await master.query('CREATE SCHEMA '+schema)
 const uri=new URL(cfg);uri.searchParams.set('options','-c search_path='+schema)
 const pg=new Pool({connectionString:uri.href}),tokens=Array.from({length:5000},rnd)
 let store,srv
 const streams=[],replicas=[],ports=[],secret=rnd()
 const agent=new http.Agent({keepAlive:true,maxSockets:n,maxFreeSockets:n})
 try{
  await pg.query('CREATE TABLE gs_market(slot INTEGER PRIMARY KEY, rev INTEGER NOT NULL, body TEXT NOT NULL)')
  const db=GS.initial()
  for(let i=0;i<1100;i++){
   const area=db.places[i%8].id
   db.listings.push({id:'P'+i,owner:'u'+(3900+i),status:'approved',active:true,service:'tractor',base:area,areas:[area],price:500,exp:3,slots:GS.times,name:'QA '+i})
  }
  db.seq=6000
  await pg.query('INSERT INTO gs_market VALUES(1,1,$1)',[JSON.stringify({db,replays:[]})])
  store=await open({url:uri.href,secret})
  await pg.query("INSERT INTO gs_accounts SELECT 'u'||i,case when i<3900 then 'customer' else 'provider' end,'acct'||i,NULL,'9000000000',0 FROM generate_series(0,4999)i")
  await pg.query("INSERT INTO gs_sessions SELECT h,'u'||(i-1),$2 FROM unnest($1::text[]) WITH ORDINALITY as t(h,i)",[tokens.map(hash),Date.now()+600000])
  const count=Number(process.env.QA_PROCESSES||0)
  assert([0,1,2,3].includes(count))
  for(let i=0;i<count;i++){
   const child=require('node:child_process').fork(join(__dirname,'replica.cjs'),[],{env:{PATH:process.env.PATH,NODE_PATH:process.env.NODE_PATH||''}})
   replicas.push(child)
   const port=await new Promise((ok,no)=>{
    child.once('message',ok);child.once('error',no);child.once('exit',()=>no(Error('Benchmark API exited')))
    child.send({url:uri.href,root,secret})
   })
   ports.push(port)
  }
  if(!count){
  const env={GS_TEAM_SECRET:secret}
  srv=operator({role:'admin',store,env})
  await new Promise(ok=>srv.listen({host:'127.0.0.1',port:0,backlog:4096},ok))
  ports.push(srv.address().port)
  }
  const hold=process.env.QA_HOLD==='yes'
  if(hold)for(let first=0;first<n;first+=50)await Promise.all(Array.from({length:Math.min(50,n-first)},(_,k)=>new Promise((ok,no)=>{
   const i=first+k,provider=i%10===9
   const req=http.request({method:'POST',host:'127.0.0.1',port:ports[Math.floor(i/7)%ports.length],agent:false,path:'/api/events',headers:{Origin:provider?sites.provider:sites.customer,'Content-Type':'application/json','X-GramSetu':'5','X-Session':tokens[provider?3900+i%1100:i],'X-Forwarded-For':'192.0.'+Math.floor(i/250)+'.'+i%250}},res=>{
    if(res.statusCode!==200)return no(Error('stream '+res.statusCode))
    res.once('data',()=>{streams.push(res);ok()});res.resume()
   })
   req.on('error',no);req.end(JSON.stringify({area:db.places[i%8].id,rev:1}))
  })))
  // Optional steady-state connection pool. Establish sockets before the timed interval.
  const warm=process.env.QA_WARM==='yes'
  if(warm){
   await Promise.all(tokens.slice(0,n).map((_,i)=>new Promise((ok,no)=>{
    http.get({host:'127.0.0.1',port:ports[Math.floor(i/7)%ports.length],agent,path:'/livez'},r=>{r.resume();r.once('end',()=>r.statusCode===200?ok():no(Error('warmup'))) }).on('error',no)
   })))
   await wait(250)
  }
  const outcomes=[],sizes=[],bad={},last=Array(n).fill(1),catalog=Array(n).fill(1)
  let inFlight=0,peak=0
  function send(i,k){
   const write=i%50===0, fresh=i%5===1, provider=i%10===9
   const account=provider?3900+i%1100:i
   const idx=Math.floor(i/50)+k*50
   const body=write?{area:db.places[idx%8].id,key:rnd(),command:{op:'order',method:'cash',area:db.places[idx%8].id,date:GS.day(1),address:{name:'Load QA',landmark:'QA gate'},lines:[{provider:'P'+idx,service:'tractor',qty:1,hour:9,total:500}]}}:{rev:fresh?-1:last[i],catalog:fresh?null:catalog[i],area:db.places[i%8].id}
   const t=performance.now()
   inFlight++;peak=Math.max(inFlight,peak)
   return new Promise(ok=>{
    function finish(code,len){
     outcomes.push({t:performance.now()-t,write,fresh});sizes.push(len);inFlight--
     if(code!==200)bad[code]=(bad[code]||0)+1
     ok()
    }
    const req=http.request({method:'POST',agent,host:'127.0.0.1',port:ports[Math.floor(i/7)%ports.length],path:'/api/'+(write?'action':'sync'),headers:{Origin:provider?sites.provider:sites.customer,'Content-Type':'application/json','X-GramSetu':'5','X-Session':tokens[account],'X-Forwarded-For':'192.0.'+Math.floor(i/250)+'.'+i%250}},r=>{
     let size=0;const chunks=[]
     r.on('data',x=>{size+=x.length;chunks.push(x)})
     r.on('end',()=>{try{const v=JSON.parse(Buffer.concat(chunks));if(v.view){last[i]=v.view.rev;catalog[i]=v.view.catalog||catalog[i]}finish(r.statusCode===200&&(!v.me||(write&&!v.result?.length)||(fresh&&!v.view))?'invalid':r.statusCode,size)}catch{finish('parse',0)}})
    })
    req.once('error',e=>finish(e.code,0));req.setTimeout(30000,()=>req.destroy());req.end(JSON.stringify(body))
   })
  }
  const start=performance.now(),period=Number(process.env.QA_PERIOD||4000),rounds=Number(process.env.QA_ROUNDS||3)
  await Promise.all(last.map(async(_,i)=>{
   await wait(period*i/n)
   for(let k=0;k<rounds;k++){
    const a=performance.now();await send(i,k)
    if(k+1<rounds)await wait(Math.max(0,period-performance.now()+a))
   }
  }))
  const duration=performance.now()-start,t=outcomes.map(x=>x.t)
  console.log(JSON.stringify({users:n,warm,streams:streams.filter(r=>!r.destroyed).length,period,rounds,apiProcesses:count||'inline',requests:t.length,seconds:+(duration/1000).toFixed(2),rps:Math.round(t.length*1000/duration),peakRequests:peak,errors:bad,errPct:+(Object.values(bad).reduce((a,x)=>a+x,0)*100/t.length).toFixed(3),p50:pct(t,.5),p95:pct(t,.95),p99:pct(t,.99),writeP95:pct(outcomes.filter(x=>x.write).map(x=>x.t),.95),fullP95:pct(outcomes.filter(x=>x.fresh).map(x=>x.t),.95),mb:Math.round(sizes.reduce((a,x)=>a+x,0)/1e6)}))
 }finally{
  streams.forEach(s=>s.destroy());agent.destroy();srv?.stopEvents?.();srv?.close();await Promise.all(replicas.map(c=>new Promise(done=>{if(c.exitCode!=null)return done();c.once('exit',done);if(c.connected)c.disconnect()})))
  await store?.close();await pg.end()
  await master.query('DROP SCHEMA '+schema+' CASCADE');await master.end()
 }
}
;(async()=>{for(const n of [1000,2000])await test(n)})().catch(e=>{console.error(e);process.exitCode=1})
