'use strict'
// Isolated benchmark server. Refuses arbitrary target addresses or a non-test search path.
const assert=require('node:assert/strict')
process.once('message',async({url,root,secret})=>{
 const target=new URL(url)
 assert(['127.0.0.1','localhost'].includes(target.hostname)&&/^-c search_path=qa_[0-9a-f]+$/.test(target.searchParams.get('options'))&&!process.env.RENDER)
 const {operator}=require(root+'/private/operator.cjs')
 const store=await require(root+'/private/store.cjs')({url,secret})
 const s=operator({role:'admin',store,env:{GS_TEAM_SECRET:secret}})
 s.listen({host:'127.0.0.1',port:0,backlog:4096},()=>process.send(s.address().port))
 process.once('disconnect',async()=>{
  s.stopEvents?.();s.close();s.closeAllConnections()
  await store.close()
 })
})
