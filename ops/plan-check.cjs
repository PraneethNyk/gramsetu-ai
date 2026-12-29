'use strict'
// Explicit opt-in only. One synthetic request, no accounts, orders or retries.
const assert=require('node:assert/strict')
const assistant=require('../web-test/private/assistant.cjs')
const GS=require('../web-test/src/core.js')
async function check(){
 const key=process.env.SARVAM_API_KEY
 if(!key||process.env.GS_VERIFY_PLAN!=='once'){
  console.error('Live plan check not enabled or key missing. No request sent.')
  process.exitCode=1
  return
 }
 let used=false
 const api=assistant({
  env:{SARVAM_API_KEY:key,SARVAM_ENABLED:'yes',SARVAM_DAILY_LIMIT:1},
  request:async(url,opts)=>{
   assert(!used&&url==='https://api.sarvam.ai/v2/chat/completions')
   used=true
   const res=await fetch(url,opts)
   console.log('Sarvam HTTP',res.status)
   if(!res.ok)throw Error('service unavailable')
   return res
  }
 })
 const text='House help in Wanaparthy tomorrow at 9 am for two hours'
 const expected={service:'helper',date:GS.day(1),hour:9,qty:2}
 const plan=await api.handle('assist',{task:'plan',lang:'en',text,consent:true},{role:'customer',id:'plan-check',signedIn:true},{})
 console.log('Validated fields',plan)
 assert.deepEqual(plan,expected)
 assert(used&&GS.requestable(plan.service,plan.date,plan.hour,plan.qty))
 console.log('PASS one live Sarvam 105B request, Wanaparthy House help tomorrow 09:00 IST for 2 hours, no order')
}
check().catch(()=>{console.error('Live planner did not return the expected result. No retry.');process.exitCode=1})
