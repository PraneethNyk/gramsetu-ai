'use strict'
// Keep the signed APKs intact. Web releases replace the transport and the
// Access screen in the corresponding tested UI from the signed release kit.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process')
const kit=process.env.GS_KIT||path.resolve(__dirname,'../three APKs/GramSetu-Role-Kit.zip')
const entry=p=>execFileSync('unzip',['-p',kit,p],{maxBuffer:4e6,encoding:'utf8'})
const source=p=>fs.readFileSync(path.join(__dirname,p),'utf8')
const admin='https://gramsetu-ai-admin-private.onrender.com'
for(const role of ['admin','customer','provider']){
 let html=entry('dist/'+role+'.html')
 for(const part of ['connect.js','portal.js']){
  const old=entry('src/'+part)
  if(html.split(old).length!==2)throw Error('Base release changed. Review '+part)
  html=html.replace(old,()=>source(part))
 }
 html=html.replace("connect-src 'self' ","connect-src 'self' "+admin+' ')
 if(!html.includes('function listenWeb()')||!html.includes('id="networkNote"'))throw Error('Missing web patches')
 const out=role+'.html'
 if(process.argv.includes('--check')){
  if(source(out)!==html)throw Error(out+' needs to be rebuilt')
 }else fs.writeFileSync(path.join(__dirname,out),html)
 console.log('PASS '+role+' web client derived from release kit')
}
