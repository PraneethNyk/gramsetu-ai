'use strict'
// The Admin tab is still the only database and authorisation authority. This
// short-lived HTTPS mailbox lets it talk to browsers behind restrictive NATs.
// Neither requests nor replies are logged, placed in URLs, or written to disk.
const {randomBytes}=require('node:crypto')
const clients={
 customer:'https://gramsetu-ai-customer-pilot.onrender.com',
 provider:'https://gramsetu-ai-provider-private.onrender.com'
}
const validRoom=x=>typeof x==='string'&&/^[A-HJ-NP-Z2-9]{8}$/.test(x)
const sid=()=>randomBytes(16).toString('hex')
async function read(req,limit){
 let raw='',size=0
 req.setEncoding('utf8')
 for await(const bytes of req){
  if((size+=Buffer.byteLength(bytes))>limit)throw Error('oversize')
  raw+=bytes
 }
 const o=JSON.parse(raw)
 if(!o||typeof o!=='object'||Array.isArray(o))throw Error('bad request')
 return o
}
function bridge({origins=clients,wait=12000,deadline=18000,secret}={}){
 const rooms=new Map()
 function respond(res,code,body){
  if(res.writableEnded||res.destroyed)return
  res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'})
  res.end(JSON.stringify(body))
 }
 function drain(r){
  if(!r.send||!r.queue.size)return
  for(const [id,item] of r.queue){
   if(!item.sent){
    item.sent=true
    r.send({id,request:item.packet})
    return
   }
  }
 }
 function settle(r,id,body){
  const item=r.queue.get(id)
  if(!item)return
  r.queue.delete(id)
  clearTimeout(item.timer)
  respond(item.res,200,body)
 }
 function drop(r){
  if(r.send)r.send({error:'reconnect'})
  for(const id of r.queue.keys())settle(r,id,{error:'offline'})
  rooms.delete(r.room)
 }
 function host(room,owner,reply,res,now){
  let r=rooms.get(room)
  if(r&&r.owner!==owner){
   // A second active owner cannot silently take over the test. An abandoned
   // long-poll is released on disconnect, or after its bounded lease.
   if(r.send&&r.until>now)return respond(res,409,{error:'another'})
   drop(r);r=null
  }
  if(!r){
   if(rooms.size>=32)return respond(res,429,{error:'limit'})
   r={room,owner,queue:new Map(),until:0,window:now,attempts:0,total:0}
   rooms.set(room,r)
  }
  r.until=now+wait+9000
  if(r.send)r.send({error:'reconnect'})
  if(reply?.id)settle(r,reply.id,reply.result)
  if(!reply)return respond(res,200,{ready:true})
  let timer
  const finish=value=>{
   if(r.send!==finish)return
   r.send=null;clearTimeout(timer)
   if(value)respond(res,200,value)
  }
  r.send=finish
  res.on('close',()=>finish(null))
  timer=setTimeout(()=>finish({ready:true}),wait)
  drain(r)
 }
 return async function route(req,res,{signed,site}){
  const origin=req.headers.origin,owner=req.url==='/bridge/host'
  const staff=req.url==='/bridge/staff'&&secret&&req.headers.authorization==='Bearer '+secret
  const role=Object.keys(origins).find(k=>origins[k]===origin)
  const fail=(status,error)=>respond(res,status,{error})
  if(owner){
   if(!signed||!site||origin!==site)return fail(403,'locked')
  }else if(!staff){
   if(req.url!=='/bridge/request'||!role)return fail(403,'forbidden')
   res.setHeader('Vary','Origin')
   res.setHeader('Access-Control-Allow-Origin',origin)
   if(req.method==='OPTIONS'){
    res.writeHead(204,{'Access-Control-Allow-Methods':'POST','Access-Control-Allow-Headers':'Content-Type, X-GramSetu','Access-Control-Max-Age':'600'})
    return res.end()
   }
  }
  if(req.method!=='POST'||req.headers['x-gramsetu']!=='4'||req.headers['content-type']?.split(';')[0]!=='application/json')return fail(403,'forbidden')
  try{
   const packet=await read(req,owner?2400000:40000),{room,op,token,body}=packet
   if(!staff&&!validRoom(room))return fail(400,'badcode')
   const now=Date.now()
   for(const r of rooms.values())if(r.until<now)drop(r)
   if(owner){
    if(typeof packet.owner!=='string'||!/^[a-f0-9]{32}$/.test(packet.owner))return fail(400,'invalid')
    return host(room,packet.owner,packet.reply,res,now)
   }
   if(staff){
    const hosts=[...rooms.values()].filter(r=>r.send||now<r.until-6000)
    if(hosts.length!==1)return fail(409,hosts.length?'another':'waiting')
    const r=hosts[0]
    if(r.queue.size>=32)return fail(429,'limit')
    const id=sid(),timer=setTimeout(()=>settle(r,id,{error:'offline'}),deadline)
    r.queue.set(id,{packet:{op:'joinStaff',role:'provider'},res,timer,sent:false})
    res.on('close',()=>{clearTimeout(timer);r.queue.delete(id)})
    return drain(r)
   }
   if(!['sync','unlock','action','logout','signal'].includes(op)||!body||typeof body!=='object'||Array.isArray(body))return fail(403,'forbidden')
   if(op==='unlock'){
    if(body.role!==role||typeof body.code!=='string'||body.code.length!==18||!body.code.startsWith(room))return fail(400,'badcode')
   }else if(typeof token!=='string'||!/^[A-HJ-NP-Z2-9]{40}$/.test(token))return fail(403,'locked')
   const r=rooms.get(room)
   if(!r)return fail(404,'direct')
   if(now-r.window>=60000){r.window=now;r.total=r.attempts=0}
   if(++r.total>650||r.queue.size>=32||op==='unlock'&&++r.attempts>40)return fail(429,'limit')
   const id=sid()
   const timer=setTimeout(()=>settle(r,id,{error:'offline'}),deadline)
   r.queue.set(id,{packet:{op,body,token:token||'',role},res,timer,sent:false})
   res.on('close',()=>{clearTimeout(timer);r.queue.delete(id)})
   drain(r)
  }catch{return fail(400,'invalid')}
 }
}
module.exports={bridge,clients}
