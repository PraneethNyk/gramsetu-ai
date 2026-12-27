// Node 22+ and jsdom. This tests the bundled app with a simulated DOM, not a person or phone.
const {JSDOM,VirtualConsole}=require('jsdom');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const issues=[],played=[];
const vc=new VirtualConsole();
vc.on('jsdomError',err=>issues.push(err.message));
const {window:w}=new JSDOM(html,{runScripts:'dangerously',virtualConsole:vc,beforeParse(w){
 w.scrollTo=()=>{};
 w.Audio=class {
  constructor(src){assert(src.startsWith('data:audio/mpeg;base64,'));assert(src.length>30000)}
  play(){played.push(this);return Promise.resolve()}
  pause(){this.paused=true}
 }
}});
const doc=w.document;
const find=a=>doc.querySelector('[data-act="'+a+'"]');
function tap(a){const b=find(a);assert(b&&!b.disabled,'Expected enabled button '+a);b.click();assert.deepEqual(issues,[]);assert(!/undefined|NaN|\[object/.test(doc.body.textContent.split('const images=')[0]))}
const clip=()=>find('sound').dataset.clip;
const amount=()=>doc.querySelector('.total').textContent;
let passed=0;
function test(title,run){run();passed++;console.log('ok',title)}
function fresh(language,job){if(!find('lang-te')){while(w.fieldBack()){} }tap('lang-'+language);tap('service-'+job)}
test('No network, input gathering or secret needed',()=>{
 assert.deepEqual(issues,[]);
 assert.equal(doc.querySelectorAll('script[src],iframe,input,form,textarea').length,0);
 assert(!/api-subscription-key|SARVAM_API_KEY|getUserMedia|localStorage|fetch\(|XMLHttpRequest/.test(html));
 assert.equal(doc.querySelectorAll('[data-act^="lang-"]').length,3)
});
for(const l of ['en','te','hi']){
 for(const [job,first,next] of [['tractor','₹3,600','₹3,750'],['harvester','₹4,000','₹4,200'],['workers','₹2,000','₹2,120'],['tailor','₹300','₹320']]){
  test(l+' '+job+' quote, approval, replacement, cancellation and reset',()=>{
   tap('lang-'+l);assert.equal(doc.documentElement.lang,l);assert.equal(clip(),l+'-home');
   tap('sound');tap('service-'+job);assert(played.at(-1).paused);assert.equal(amount(),first);
   tap('review');assert.equal(clip(),l+(job==='tractor'?'-tractor':'-review'));tap('sound');tap('sound');
   assert(find('accept'));tap('accept');assert.equal(amount(),first);
   tap('withdraw');assert.equal(amount(),next);assert.equal(clip(),l+(job==='tractor'?'-replacement':'-review'));
   assert(doc.querySelector('.muted').textContent.includes(first));assert(doc.querySelector('.tile').textContent.includes('7:30'));
   assert(!find('withdraw')&&!find('cancel'));tap('accept-new');assert.equal(amount(),next);
   assert(!find('withdraw'));tap('cancel');tap('keep');assert.equal(amount(),next);tap('cancel');tap('cancel-yes');
   assert(!find('cancel'));tap('reset');assert(find('lang-te'))
  })
 }
 test(l+' editing time or acreage never plays the fixed price',()=>{
  fresh(l,'tractor');tap('plus');tap('review');assert.equal(amount(),'₹4,800');assert.equal(clip(),l+'-review');
  tap('edit');tap('minus');tap('day-2');tap('time-9');tap('review');assert.equal(clip(),l+'-review');
  tap('language');tap('lang-'+(l==='en'?'te':'en'));assert(doc.querySelector('.tile').textContent.includes('9:00'));
  tap('edit');assert.equal(find('day-2').getAttribute('aria-pressed'),'true');tap('review');tap('accept');tap('withdraw');
  assert(doc.querySelector('.tile').textContent.includes('9:30'));tap('decline');assert(!find('accept-new'));tap('reset')
 })
}
for(const [job,qty] of [['workers',10],['tailor',30],['harvester',6],['tractor',5]]){
 test(job+' limits and backup capacity',()=>{
  fresh('en',job);
  while(!find('minus').disabled)tap('minus');
  assert.equal(doc.querySelector('output').textContent,'1');
  while(!find('plus').disabled)tap('plus');
  assert.equal(doc.querySelector('output').textContent,String(qty));
  tap('review');tap('accept');tap('withdraw');
  if(job==='workers'||job==='tailor'){assert(!find('accept-new'));assert(doc.querySelector('main').textContent.includes('No other group'))}
  else tap('decline');
  tap('reset')
 })
}
test('Back and audio error keep control with the resident',()=>{
 fresh('te','tractor');tap('review');tap('sound');played.at(-1).onerror();
 assert(doc.querySelector('#status').textContent);assert(find('accept'));assert(w.fieldBack());assert(find('review'));
 assert(w.fieldBack());assert(find('service-tractor'));assert(w.fieldBack());assert.equal(w.fieldBack(),false)
});
test('All fixed audio keys exist and are unique',()=>{
 const data=JSON.parse(html.match(/const clips=(\{[^\n]+\});/)[1]);
 assert.equal(new Set(Object.values(data)).size,12);
 for (const lang of ['te','hi','en']) for(const kind of ['home','review','tractor','replacement']) assert(data[lang+'-'+kind].length>30000);
});
console.log(passed+' field checks passed. Audio playback simulated in these checks.');
w.close();
