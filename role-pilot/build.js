'use strict'
const fs=require('node:fs'),path=require('node:path'),{paths,lookup}=require('./src/resources')
process.chdir(__dirname)
if(!fs.existsSync('vendor/india.txt.gz')){
 const zip='../GramSetu-3-Kit.zip'
 const {execFileSync}=require('node:child_process')
 for(const item of ['vendor/india.txt.gz','vendor/fflate.js','vendor/LICENSE-fflate','vendor/GeoNames-README.txt',...['en','te','hi'].flatMap(lang=>['review','tractor'].map(k=>'audio/'+lang+'-'+k+'.mp3'))]){
  fs.mkdirSync(path.dirname(item),{recursive:true})
  fs.writeFileSync(item,execFileSync('unzip',['-p',zip,item],{maxBuffer:4000000}))
 }
}
const read=f=>fs.readFileSync(f,'utf8'), b64=f=>fs.readFileSync(f).toString('base64'), js=o=>JSON.stringify(o).replaceAll('<','\\u003c')
const clips=Object.fromEntries(['en','te','hi'].flatMap(lang=>['review','tractor'].map(k=>[lang+'-'+k,b64('audio/'+lang+'-'+k+'.mp3')])))
async function build(){
 const cache={}
 if(process.argv.includes('--refresh'))await Promise.all(Object.keys(paths).map(async id=>{
  try{const r=await lookup(id);cache[id]=r;console.log(id,r.records.length,'official links')}catch{console.log(id,'direct portal fallback')}
 }))
 fs.mkdirSync('dist',{recursive:true})
 const peer=read('node_modules/peerjs/dist/peerjs.min.js')
 for(const role of ['customer','provider','admin'])for(const hosted of [true,false]){
 const client="const ROLE="+js(role)+",HOSTED="+hosted+",bundled="+js(cache)+",postalData="+js(role==='customer'?b64('vendor/india.txt.gz'):'')+",sounds="+js(role==='customer'?clips:{})+";\n"+
 ['core','engine','resources','art','app','connect','portal','orders','guide','calls'].map(k=>read('src/'+k+'.js')).join('\n')+
 '\nboot();setInterval(refreshDesk,3600);'
 new Function(client)
 const header='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#075643"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: https://tile.openstreetmap.org; media-src data: blob:; connect-src \'self\' wss://0.peerjs.com https://0.peerjs.com '+Object.values(paths).map(x=>new URL(x.url).origin).join(' ')+'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>GramSetu AI · '+role+'</title><style>'+read('src/style.css')+'\n'+read('src/extra.css')+'</style></head><body><div id="app"><main><h1>GramSetu AI</h1><p>Connecting…</p></main></div><div id="phoneBar" hidden></div><audio id="remoteVoice" controls autoplay playsinline hidden></audio><div id="toast" role="status" aria-live="polite"></div>'
 const script=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>'
 const html=header+script(read('vendor/fflate.js'))+(hosted?'':script(peer))+script(client)+'</body></html>'
 fs.writeFileSync('dist/'+role+(hosted?'-hosted':'')+'.html',html)
 }
}
build().catch(e=>{console.error(e.message);process.exitCode=1})
