'use strict'
// Loopback test fixture only. No private keys or credentials are loaded.
const {googleIdentity,hash}=require('./google.cjs')
const {generateKeyPairSync,sign}=require('node:crypto')
const client='123456-qa.apps.googleusercontent.com'
const {publicKey,privateKey}=generateKeyPairSync('rsa',{modulusLength:2048})
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url')
const issue=(nonce,patch={})=>{
 const now=Math.floor(Date.now()/1000)
 const data=encode({alg:'RS256',kid:'local'})+'.'+encode({iss:'https://accounts.google.com',aud:client,sub:'recipient',exp:now+90,iat:now,email_verified:true,email:'recipient@example.invalid',nonce,...patch})
 return data+'.'+sign('RSA-SHA256',Buffer.from(data),privateKey).toString('base64url')
}
const validate=(token,aud,nonce,allowed='')=>googleIdentity(token,aud,nonce,allowed,async kid=>kid==='local'?publicKey:null)
const script=`
   let cfg
   window.google={accounts:{id:{
    initialize(options){cfg=options},
    renderButton(host){const b=document.createElement('button');b.id='localIdentity';b.textContent='Simulated account';b.onclick=()=>cfg.callback({credential:cfg.nonce});host.replaceChildren(b)}
   }}}
   `
module.exports={client,issue,validate,hash,script}
