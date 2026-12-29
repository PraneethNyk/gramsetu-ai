'use strict'
// Serve the production browser bundles over three loopback HTTPS origins.
// The only accounts, recovery material and listings belong to this fixture.
const {spawn}=require('node:child_process')
const {fixture}=require('./private/browser.cjs')
const assert=require('node:assert/strict')
const GS=require('./src/core.js')
async function main(){
 let calls=0
 const request=async(url,opts)=>{
  if(!url.startsWith('https://api.sarvam.ai/'))return new Response('',{status:503})
  assert(url.endsWith('v2/chat/completions'))
  const post=JSON.parse(opts.body)
  assert.equal(post.model,'sarvam-105b')
  assert.equal(post.response_format.type,'json_object')
  const info=JSON.parse(post.messages[1].content)
  assert.equal(info.request,'House help tomorrow at 9 am for two hours')
  assert(!opts.body.includes('Library gate'))
  calls++
  const plan={service:'helper',qty:2,date:GS.day(1),hour:9,price:1,provider:'ignored',confirmed:true}
  return Response.json({choices:[{message:{content:JSON.stringify(plan)}}]})
 }
 const db=await fixture({request})
 try{
  const child=spawn(process.env.PYTHON||'python3',['-u','web-test/selenium_booking.py'],{stdio:['pipe','inherit','inherit']})
  const exit=new Promise((ok,no)=>{child.once('error',no);child.once('exit',ok)})
  child.stdin.end(JSON.stringify({origins:db.origins,email:db.email,pass:db.pass,replacement:db.replacement,tomorrow:GS.day(1)}))
  assert.equal(await exit,0)
  assert.equal(calls,1)
  console.log('PASS one simulated Sarvam JSON plan, no landmark sent, marketplace determined the quote')
 }finally{await db.close()}
}
main().catch(e=>{console.error(e.message.slice(0,150));process.exitCode=1})
