'use strict'
const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const read=f=>fs.readFileSync(f,'utf8')
const data=fs.readFileSync('vendor/india.txt.gz').toString('base64')
const script=s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>'
const src=['src/core','src/resources','src/art','src/app','connect','portal','src/orders','src/guide','src/calls','src/work','src/ease','src/voice','src/recovery','src/requests','src/practice','src/viewport'].map(x=>read(x+'.js')).join('\n')
const css=read('src/style.css')+'\n'+read('src/extra.css')+'\n'+read('src/ease.css')
const policy="default-src 'none'; img-src data: https://tile.openstreetmap.org https://*.googleusercontent.com; media-src data: blob:; connect-src 'self' https://gramsetu-ai-admin-private.onrender.com https://accounts.google.com https://*.googleapis.com; frame-src https://accounts.google.com; style-src 'unsafe-inline' https://accounts.google.com; script-src 'unsafe-inline' https://accounts.google.com/gsi/client; base-uri 'none'; form-action 'none'"
for(const role of ['customer','admin','provider']){
 const client='const ROLE='+JSON.stringify(role)+',postalData='+JSON.stringify(role==='customer'?data:'')+',bundled={},sounds={};\n'+src+'\nif(practice)practiceApp();else{boot();setInterval(pulse,500)}'
 new Function(client)
 const out='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,interactive-widget=resizes-content"><meta name="color-scheme" content="only light"><meta name="theme-color" content="#075643"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="strict-origin-when-cross-origin"><meta http-equiv="Content-Security-Policy" content="'+policy+'"><title>GramSetu AI · '+role+'</title><style>'+css+'</style></head><body><div id="app"><main>GramSetu AI</main></div><div id="phoneBar" role="region" aria-live="polite" hidden></div><audio id="remoteVoice" controls autoplay playsinline hidden></audio><div id="toast" role="status" aria-live="polite"></div>'+(role==='customer'?script(read('vendor/fflate.js')):'')+script(client)+'</body></html>'
 if(/tester invite|demoPlace|accessCode|test · no money|sample booking|pilot only|new one-use code|enter invite|pair provider/i.test(out))throw Error('Legacy entry in '+role)
 const pages=[role+'.html']
 if(role==='provider')pages.push('public/provider.html')
 for(const page of pages){
  if(process.argv.includes('--check')){
   if(read(page)!==out)throw Error('Run build-web.cjs for '+page)
  }else fs.writeFileSync(page,out)
 }
 console.log('PASS',role,'release content and syntax')
}
