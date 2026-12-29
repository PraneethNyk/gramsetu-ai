'use strict'
// Only for a coordinated downgrade to the legacy JSON reader, never during rolling traffic.
const open=require('../web-test/private/store.cjs')
async function main(){
 if(!process.env.DATABASE_URL||!process.env.GS_TEAM_SECRET||process.env.GS_DRAINED!=='backup-verified'||process.argv[2]!=='--legacy-format')throw Error('Drain and verify a private backup first')
 const store=await open({url:process.env.DATABASE_URL,secret:process.env.GS_TEAM_SECRET})
 try{console.log(await store.rollback())}finally{await store.close()}
}
main().catch(()=>{console.error('Revert did not complete. Keep traffic drained and inspect the migration fence.');process.exitCode=1})
