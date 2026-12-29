'use strict'
const crypto=require('node:crypto')
const {check}=require('./auth.cjs')
// The encryption key stays in the service environment, separate from PostgreSQL.
function settings(store,env){
 const key=env.GS_TEAM_SECRET&&crypto.createHash('sha256').update('gramsetu/settings/v1:'+env.GS_TEAM_SECRET).digest()
 function seal(value){
  check(key,'disabled')
  const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key,iv)
  return Buffer.concat([iv,c.update(JSON.stringify(value),'utf8'),c.final(),c.getAuthTag()]).toString('base64')
 }
 async function read(provided){
  const data=provided===undefined?await store.settings():provided
  if(!data)return {client:env.GOOGLE_CLIENT_ID||'',sarvam:env.SARVAM_ENABLED==='yes'?env.SARVAM_API_KEY||'':'',cap:12}
  const raw=Buffer.from(data,'base64')
  const c=crypto.createDecipheriv('aes-256-gcm',key,raw.subarray(0,12))
  c.setAuthTag(raw.subarray(-16))
  return JSON.parse(Buffer.concat([c.update(raw.subarray(12,-16)),c.final()]).toString('utf8'))
 }
 async function update(body){
  const previous=await read()
  const client=String(body.client||'').trim()
  check(!client||/^\d+-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(client),'oauthFormat')
  let sarvam=previous.sarvam
  if(body.remove)sarvam=''
  else if(body.key){
   check(body.ack===true&&typeof body.key==='string'&&/^[!-~]{12,512}$/.test(body.key),'consent')
   sarvam=body.key
  }
  const cap=Number(body.cap)
  check(Number.isInteger(cap)&&cap>=1&&cap<=80)
  await store.saveSettings(seal({client,sarvam,cap}))
  return {client,enabled:!!sarvam,cap}
 }
 return {read,update}
}
module.exports=settings
