'use strict'
const {randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto')
const stretch=require('node:util').promisify(scrypt)
const {googleIdentity,hash}=require('./google.cjs')
const random=()=>randomBytes(32).toString('hex')
const digest=s=>createHash('sha256').update(s).digest('hex')
const check=(c,m='invalid')=>{if(!c)throw Error(m)}
async function passwordHash(pass,salt=random()){
 check(typeof pass==='string'&&pass.length>0&&pass.length<=160,'credentials')
 const out=await stretch(pass,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024})
 return salt+'.'+out.toString('hex')
}
async function valid(pass,encoded){
 const other=await passwordHash(pass,encoded?.split('.')[0]||random())
 return !!encoded&&encoded.length===other.length&&timingSafeEqual(Buffer.from(encoded),Buffer.from(other))
}
function normalizeMobile(x){
 const phone=require('../src/core.js').mobileNumber(x)
 check(phone,'mobile')
 return phone
}
function accounts(store,env,verify=googleIdentity){
 const staff=JSON.parse(env.GS_ADDITIONAL_ADMINS||'{}')
 const config=require('./settings.cjs')(store,env)

 let working=0
 async function signIn(role,b,ip){
  const {client}=await config.read()
  const admin=role==='admin'
  const email=String(b.email||'').trim().toLowerCase()
  const accountHash=hash(email)
  const bucket='login:'+role+':'+ip,now=Date.now()
  check(working<5&&await store.rate(bucket,admin?6:18,300000),'limit')
  working++
  try{
   let user
   if(b.method==='google'||b.method==='finishGoogle'){
    check(!admin&&client,'disabled')
    // A Google result is used once. A first-time account may only finish the
    // role and subject already verified by this server, for this client ID.
    const purpose='profile:'+role+':'+digest(client)
    let account,phone
    if(b.method==='google'){
     check(typeof b.challenge==='string'&&/^[a-f0-9]{64}$/.test(b.challenge),'credentials')
     const ch=await store.consume(b.challenge)
     check(ch&&ch.role===role&&ch.expires>now,'credentials')
     let identity
     try{identity=(await verify(b.credential,client,ch.nonce,'')).subject}catch{throw Error('credentials')}
     check(identity,'credentials')
     account=role+':google:'+identity
     user=await store.find(account)
     if(!user&&!b.phone){
      const pending=random(),expires=Date.now()+600000
      await store.challenge(pending,purpose,account,expires)
      return {needsMobile:true,pending,expires}
     }
    }else{
     phone=normalizeMobile(b.phone)
     check(typeof b.pending==='string'&&/^[a-f0-9]{64}$/.test(b.pending),'credentials')
     const pending=await store.consume(b.pending)
     check(pending&&pending.role===purpose&&pending.expires>now&&pending.nonce.startsWith(role+':google:'),'profileExpired')
     account=pending.nonce
    }
    if(!user)user=await store.create({id:random(),role,identity:account,mobile:phone||normalizeMobile(b.phone)})||await store.find(account)
   }else{
    check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&email.length<=254,'credentials')
    const identity=admin?'owner:'+accountHash:role+':email:'+hash(email)
    user=await store.find(identity)
    if(admin){
     check(b.method==='password'&&env.GS_OPERATOR_EMAIL_SHA256,'credentials')
     const primary=accountHash===env.GS_OPERATOR_EMAIL_SHA256
     const pw=user?.password_hash||staff[accountHash]||env.GS_ADMIN_PASSWORD_HASH
     check(await valid(b.password,pw)&&(primary||Object.hasOwn(staff,accountHash)),'credentials')
     if(!user){
      // A short setup password may be used exactly once to choose a private password.
      check(b.newPassword,'rotate')
      check(typeof b.newPassword==='string'&&b.newPassword.trim().length>=12&&b.newPassword!==b.password,'longer')
      user=await store.create({id:random(),identity,role,password:await passwordHash(b.newPassword),mobile:''})
     }
    }else if(b.method==='create'){
     check(!client,'googleOnly')
     check(typeof b.password==='string'&&b.password.trim().length>=10,'longer')
     const mobile=normalizeMobile(b.phone)
     const password=await passwordHash(b.password)
     check(!user,'exists')
     user=await store.create({id:random(),role,identity,password,mobile})
    }else{
     check(b.method==='password'&&await valid(b.password,user?.password_hash),'credentials')
    }
   }
   check(user&&user.role===role,'credentials')
   const token=random(),expires=now+(admin?8:168)*3600000
   await store.issue(user.id,digest(token),expires)
   await store.clearRate(bucket,300000)
   return {token,expires}
  }finally{working--}
 }
 return {signIn,async challenge(role){
  const {client}=await config.read()
  if(!client||role==='admin')return {client:''}
  const id=random(),nonce=random()
  await store.challenge(id,role,nonce,Date.now()+300000)
  return {client,nonce,challenge:id}
 },async user(role,token){
  if(!token&&role==='customer')return {role,id:'visitor',signedIn:false}
  check(typeof token==='string'&&/^[a-f0-9]{64}$/.test(token),'locked')
  const row=await store.session(digest(token))
  check(row&&row.role===role,'locked')
  return {role,id:row.id,admin:role==='admin',signedIn:true,phone:row.mobile}
 },logout:t=>store.revoke(digest(t))}
}
module.exports={accounts,check,passwordHash,digest}
