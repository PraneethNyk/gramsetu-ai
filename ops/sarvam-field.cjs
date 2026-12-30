'use strict'
// Explicitly authorized, synthetic only. Use the shipped adapter with no database
// and no action endpoint. Never print API keys, raw HTTP bodies or audio.
const {isDeepStrictEqual}=require('node:util')
const {execFileSync}=require('node:child_process')
const assistant=require('../web-test/private/assistant.cjs')
const GS=require('../web-test/src/core.js')
const cases=[
 ['en','House help in Wanaparthy tomorrow at 9 am for two hours','helper',2,9],
 ['te','రేపు ఉదయం ఏడు గంటలకు మూడు ఎకరాలు ట్రాక్టర్‌తో దున్నాలి.','tractor',3,7],
 ['hi','कल सुबह 11 बजे दो घंटे के लिए प्लंबर चाहिए।','plumber',2,11],
 ['en','One tractor trolley trip to carry cargo to the market tomorrow at 2 pm.','haul',1,14],
 ['te','రేపు మధ్యాహ్నం రెండు గంటలకు రెండు బాత్రూమ్‌లు శుభ్రం చేయాలి.','bath',2,14],
 ['hi','कल शाम चार बजे दो घंटे के लिए खाना बनाने में मदद चाहिए।','cook',2,16],
 ['en','I need an electrician.','electrician',null,null],
 ['en','Will it rain tomorrow?',null],
 ['en','I need house help tomorrow at 8 am for two hours.','helper',2,null]
]
async function main(){
 const key=process.env.SARVAM_API_KEY
 const extended=process.env.GS_LIVE_FIELD==='fifteen'
 const single={hindi:2,undated:6}[process.env.GS_LIVE_FIELD]
 const recheck=Number.isInteger(single)
 if(!key||(!recheck&&!extended&&process.env.GS_LIVE_FIELD!=='twelve')){
  console.error('Missing authorization or key. No requests sent.')
  process.exitCode=1
  return
 }
 if(extended)cases.push(
  ['en','I need one farm worker tomorrow at 7 am for a day.','workers',1,7],
  ['te','రేపు ఉదయం ఏడు గంటలకు ఒక ఎకరం ట్రాక్టర్‌తో దున్నాలి.','tractor',1,7],
  ['hi','कल सुबह नौ बजे दो घंटे के लिए घर की सफाई में मदद चाहिए।','helper',2,9]
 )
 const limit=recheck?1:extended?15:12,ms=[],customer={id:'resident',signedIn:true,role:'customer'},provider={id:'worker',signedIn:true,role:'provider'}
 let calls=0,ok=0,passed=0,blocked=false,status
 const api=assistant({env:{SARVAM_ENABLED:'yes',SARVAM_API_KEY:key,SARVAM_DAILY_LIMIT:limit},request:async (url,opts)=>{
  if(calls>=limit||blocked||!['v2/chat/completions','text-to-speech','speech-to-text'].some(p=>url==='https://api.sarvam.ai/'+p))throw Error('blocked')
  const started=Date.now()
  calls++
  const res=await fetch(url,opts)
  ms.push(Date.now()-started);status=res.status
  if([401,403,402,429].includes(status))blocked=true
  if(!res.ok)throw Error('no retry')
  ok++
  return res
 }})
 async function sample(label,fn){
  if(blocked)return
  status=0
  const started=Date.now()
  let fields='check failed',good=false
  try{[good,fields]=await fn()}catch{}
  if(good)passed++
  console.log('FIELD',label,'HTTP',status,'ms',Date.now()-started,good?'PASS':'REVIEW',JSON.stringify(fields))
 }
 for(const [i,[lang,text,service,qty,hour]] of cases.entries()){
  if(recheck&&i!==single)continue
  await sample('plan-'+lang+'-'+(i+1),async()=>{
   const date=i===6?null:GS.day(1)
   const expected=service?{service,qty,hour,date}:{service:null}
   const plan=await api.handle('assist',{task:'plan',text,lang,consent:true},customer,{})
   return [isDeepStrictEqual(plan,expected),{expected,plan}]
  })
 }
 if(!recheck)await sample('provider-draft-en',async()=>{
  const job={id:'synthetic',service:'helper',qty:2,date:GS.day(1),hour:9,total:480,customer:customer.id,worker:provider.id,scope:'Sweep two rooms'}
  const {answer}=await api.handle('assist',{job:job.id,lang:'en',consent:true},provider,{jobs:[job]})
  const checked={total:/\b480\b/.test(answer),time:/\b0?9(?::00)?\s*(?:a\.?m\.?|IST)|09:00/i.test(answer),agreement:/confirm|agree|correct|okay|acceptable|let me know|\?/i.test(answer),uncommitted:!/(?:booking|job|work) (?:is |has been )?(?:confirmed|approved|booked)/i.test(answer)}
  return [Object.values(checked).every(Boolean),{...checked,draft:answer}]
 })
 let audio
 if(!recheck)await sample('bulbul-v3-te',async()=>{
  const r=await api.handle('speak',{text:'రేపు ఉదయం తొమ్మిది గంటలకు రెండు గంటల పాటు ఇంటి పని చేయడానికి సహాయం కావాలి.',lang:'te',consent:true},customer,{})
  const wav=execFileSync('ffmpeg',['-loglevel','error','-i','pipe:0','-ac','1','-ar','16000','-f','wav','pipe:1'],{input:Buffer.from(r.audio,'base64'),maxBuffer:1000000,stdio:['pipe','pipe','ignore']})
  audio=wav.toString('base64')
  return [wav.length>16000,{wavBytes:wav.length}]
 })
 if(audio)await sample('saaras-v4-te',async()=>{
  const {transcript}=await api.handle('transcribe',{type:'audio/wav',audio,lang:'te',consent:true},customer,{})
  const normalized=GS.digits(transcript)
  const checked={tomorrow:/రేపు/.test(normalized),hour:/తొమ్మిది|9/.test(normalized),duration:/రెండు|2/.test(normalized),house:/ఇంటి|ఇంటిపని/.test(normalized)}
  return [Object.values(checked).every(Boolean),{...checked,transcript}]
 })
 ms.sort((a,b)=>a-b)
 console.log('FIELD totals',JSON.stringify({calls,httpOK:ok,passed,expected:limit,medianHeadersMs:ms[Math.floor(ms.length/2)],maxHeadersMs:ms.at(-1)}))
 if(ok!==limit||passed!==limit)process.exitCode=1
}
main().catch(()=>{console.error('Synthetic checks interrupted');process.exitCode=1})
