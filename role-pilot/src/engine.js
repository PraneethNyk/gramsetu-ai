'use strict'
// Works in a single Node process, or on the owner device for a short field test.
function createDesk(GS,load,persist,settings={}){
 const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('')
 const check=(v,code='invalid')=>{if(!v)throw Error(code)}
 const access={customer:['order','requestArea','cancel','replace','agree','complete','paidByUser','rate','message','issue'],provider:['apply','roster','availability','stock','accept','decline','counter','go','start','finish','release','message','issue'],admin:['place','link','switch','verify','addArea','health','resolve','verifyFunds','release']}
 let root=load()
 if(!root){
  const db=GS.initial(true);db.demo=false;db.pilot=true
  root={db,sessions:{},replays:[],room:random(8),invite:settings.invite||random(10),pair:'',until:0}
  persist(root)
 }
 const calls=new Map(),allowed=(j,m)=>j&&(m.role==='provider'||m.role==='customer'&&j.customer===m.id)&&['enquiry','quoted','requested','changed','confirmed','travelling','working','review'].includes(j.state)&&GS.by(root.db.listings,j.provider)?.status==='approved'
 const update=patch=>{const next={...root,...patch};persist(next);root=next}
 function user(token,owner=false){
  if(owner)return {id:'admin',role:'admin',admin:true,invited:true}
  if(!token)return {id:'visitor',role:'customer',invited:false}
  const s=root.sessions[token];check(Object.hasOwn(root.sessions,token)&&s?.until>Date.now(),'locked')
  return {id:s.id,role:s.role,admin:s.role==='admin',invited:true}
 }
 function unlock({role,code}){
  code=String(code||'').replace(/[\s-]/g,'').toUpperCase()
  const stamp=Date.now(),paired=role==='provider'&&root.pair&&root.until>stamp&&code===root.room+root.pair
  check(role==='customer'&&code===root.room+root.invite||paired||role==='admin'&&settings.admin&&code===settings.admin||role==='provider'&&settings.provider&&code===settings.provider,'badcode')
  const token=random(40),sessions=Object.fromEntries(Object.entries(root.sessions).filter(([,s])=>s.until>stamp))
  check(Object.keys(sessions).length<180,'limit')
  sessions[token]={id:role==='customer'?'u'+random(14):role,role,until:stamp+(role==='customer'?168:12)*3600000}
  update({sessions,...(paired?{pair:'',until:0}:{})})
  return {token}
 }
 function snapshot(me,rev=-1,result){
  let db=root.db,rings=[]
  for(let [id,r] of calls){
   const j=GS.by(db.jobs,id)
   if(r.until<=Date.now()||!j||r.worker!==j.worker){calls.delete(id);continue}
   if(allowed(j,me)&&me.role!==r.from&&!r.answer)rings.push({job:id,room:r.room})
  }
  const base={me,rings,result,ai:!!settings.ai,invite:me.admin?root.room+root.invite:'',pair:me.admin&&root.until>Date.now()?root.room+root.pair:''}
  if(db.rev===rev)return base
  const view=GS.view(db,me)
  if(me.role==='customer')for(const j of view.jobs){
   const l=GS.by(db.listings,j.provider);j.voiceReady=!!(l?.opt&&settings.voice?.(l,db))
  }
  return {...base,view}
 }
 function command(me,{command:c,key}){
  check(me.invited,'invite');check(c&&access[me.role]?.includes(c.op),'forbidden')
  check(typeof key==='string'&&/^[a-z0-9-]{16,80}$/i.test(key))
  const previous=root.replays.find(r=>r.actor===me.id&&r.key===key)
  const body=JSON.stringify(c)
  if(previous){check(previous.body===body,'duplicate');return snapshot(me,-1,previous.result)}
  if(c.op==='order')check(root.db.jobs.filter(j=>j.customer===me.id&&j.created>Date.now()-86400000).length<35,'limit')
  let actor=me
  if(me.role==='provider'){
   const job=GS.by(root.db.jobs,c.id),l=GS.by(root.db.listings,c.id)
   actor={...me,id:job?.worker||l?.owner||me.id}
  }
  const {db,result}=GS.apply(root.db,actor,c)
  db.events=db.events.slice(-500)
  update({db,replays:[...root.replays.slice(-249),{actor:me.id,key,body,result}]})
  return snapshot(me,-1,result)
 }
 function signal(me,{id,act,sdp,room}){
  const j=GS.by(root.db.jobs,id);check(allowed(j,me),'forbidden')
  let r=calls.get(id),now=Date.now()
  if(act==='offer'||act==='answer')check(typeof sdp==='string'&&sdp.length<22000&&sdp.includes('m=audio')&&!/m=(video|application)/.test(sdp))
  if(act==='offer'){
   check(!r||r.until<=now||r.worker!==j.worker,'busy')
   r={room:random(18),worker:j.worker,from:me.role,offer:sdp,until:now+60000}
   calls.set(id,r);return {room:r.room}
  }
  if(!r||r.room!==room||r.until<=now||r.worker!==j.worker)return {ended:true}
  if(act==='hangup'){calls.delete(id);return {ended:true}}
  if(act==='answer'){check(r.from!==me.role&&!r.answer);r.answer=sdp;r.until=now+600000;return {ok:true}}
  return r.from===me.role?{answer:r.answer}:{offer:r.offer}
 }
 function dispatch(op,b={},token='',owner=false){
  if(op==='unlock')return unlock(b)
  const m=user(token,owner)
  if(op==='sync')return snapshot(m,b.rev)
  if(op==='action')return command(m,b)
  if(op==='signal')return signal(m,b)
  if(op==='logout'){let sessions={...root.sessions};delete sessions[token];update({sessions});return {}}
  if(op==='pair'){check(m.admin,'forbidden');update({pair:random(10),until:Date.now()+300000});return snapshot(m)}
  if(op==='rotate'){check(m.admin,'forbidden');update({invite:random(10),sessions:Object.fromEntries(Object.entries(root.sessions).filter(([,s])=>s.role!=='customer'))});return snapshot(m)}
  throw Error('invalid')
 }
 return {dispatch,user,get data(){return root.db},allowed,get room(){return root.room}}
}
if(typeof module!=='undefined')module.exports=createDesk
