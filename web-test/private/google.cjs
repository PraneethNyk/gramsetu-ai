'use strict'
// Google Identity Services web credentials. No secrets or user credentials
// are placed in client source. The only external lookup is Google's public keys.
const {createPublicKey,verify,createHash}=require('node:crypto')
const hash=s=>createHash('sha256').update(s.trim().toLowerCase()).digest('hex')
let keys=new Map(),expires=0,lastFetch=0,loading
async function keyFor(kid){
 const now=Date.now()
 if(keys.has(kid)&&expires>now)return keys.get(kid)
 if(!loading&&now-lastFetch>15000){
  lastFetch=now
  loading=(async()=>{
   const r=await fetch('https://www.googleapis.com/oauth2/v3/certs',{signal:AbortSignal.timeout(7500),redirect:'error'})
   if(!r.ok)throw Error('keys')
   const data=await r.json(),next=new Map()
   for(const item of data.keys){
    if(item.kty==='RSA'&&item.use==='sig'&&item.alg==='RS256')next.set(item.kid,createPublicKey({key:item,format:'jwk'}))
   }
   if(!next.size)throw Error('keys')
   const seconds=Number((r.headers.get('cache-control')||'').match(/max-age=(\d+)/)?.[1]||300)
   expires=Date.now()+Math.min(seconds,3600)*1000
   keys=next
  })().finally(()=>loading=null)
 }
 if(loading)await loading
 if(expires>Date.now())return keys.get(kid)
}
async function googleIdentity(jwt,client,nonce,allowed,getKey=keyFor){
 const reject=()=>{throw Error('identity')}
 if(!client||!nonce||typeof jwt!=='string'||jwt.length>10000)reject()
 const parts=jwt.split('.')
 if(parts.length!==3||!parts.every(x=>/^[a-zA-Z0-9_-]+$/.test(x)))reject()
 const unpack=p=>JSON.parse(Buffer.from(p,'base64url').toString('utf8'))
 const h=unpack(parts[0])
 if(h.alg!=='RS256'||typeof h.kid!=='string'||h.kid.length>256||h.crit)reject()
 const key=await getKey(h.kid)
 if(!key||!verify('RSA-SHA256',Buffer.from(parts[0]+'.'+parts[1]),key,Buffer.from(parts[2],'base64url')))reject()
 const c=unpack(parts[1]),now=Math.floor(Date.now()/1000)
 if(!['accounts.google.com','https://accounts.google.com'].includes(c.iss)||c.aud!==client||
  (c.azp&&c.azp!==client)||c.nonce!==nonce||!Number.isInteger(c.exp)||c.exp<=now||
  !Number.isInteger(c.iat)||c.iat>now+60||c.iat<now-600||c.email_verified!==true||
  typeof c.sub!=='string'||!c.sub||typeof c.email!=='string'||allowed&&hash(c.email)!==allowed)reject()
 // Only Google-managed Gmail or verified Workspace accounts for staff.
 if(allowed&&!c.email.toLowerCase().endsWith('@gmail.com')&&!c.hd)reject()
 return {subject:hash('google:'+c.sub),emailHash:hash(c.email)}
}
module.exports={googleIdentity,hash}
