const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('node:assert/strict'),{start}=require('../server')
const code=require('node:crypto').randomBytes(20).toString('hex').toUpperCase()
const tick=()=>new Promise(r=>setTimeout(r,3))
let errors=[],wins=[],srv,origin
async function open(role){
 const log=new VirtualConsole()
 for(let x of ['error','warn','jsdomError'])log.on(x,(...a)=>{console.error(role,x,a.map(o=>String(o).slice(0,180)));errors.push(a)})
 const url=origin+'/'+role
 let pending=0
 const w=new JSDOM(await(await fetch(url)).text(),{url,pretendToBeVisual:true,runScripts:'dangerously',virtualConsole:log,beforeParse(w){
  Object.assign(w,{TextEncoder,TextDecoder,confirm:()=>true,setInterval:()=>0})
  w.fetch=async (u,opt)=>{pending++;try{return await fetch(new URL(u,url),{...opt,signal:undefined})}finally{pending--}}
 }}).window
 wins.push(w)
 const $=s=>w.document.querySelector(s)
 const info=()=>role+' '+$('main')?.textContent.slice(0,175)+' '+$('#toast').textContent
 const get=s=>{const e=$(s);assert(e,s+' absent on '+info());return e}
 const wait=async()=>{for(let i=0;i<550;i++){await tick();if(!pending&&!w.eval('netBusy'))return}throw Error('Timed out '+info())}
 await wait()
 assert(w.eval('ready'),info())
 return {w,get,info,$,wait,click:async(k,x)=>{get('[data-act="'+k+'"]'+(x!==undefined?'[data-arg="'+x+'"]':'')).click();await wait()},
  field:(k,x)=>{let el=get('#'+k);if(el.type==='checkbox')el.checked=x;else el.value=x;el.dispatchEvent(new w.Event('input',{bubbles:true}));el.dispatchEvent(new w.Event('change',{bubbles:true}))},
  form:async k=>{const f=get('[data-submit="'+k+'"]');assert(f.checkValidity(),k+' invalid '+[...f.querySelectorAll(':invalid')].map(e=>e.id));f.querySelector('button.primary').click();await wait()},
  refresh:async()=>{await w.eval('refreshDesk()');await wait()},value:s=>w.eval(s)}
}
async function run(){
 srv=await start({env:{GS_ADMIN_CODE:code},memory:true,port:0,bind:'127.0.0.1',send:async()=>new Response('<a href="/exam">Exam notice</a>')})
 origin='http://127.0.0.1:'+srv.server.address().port
 let c=await open('customer'),p=await open('provider'),a=await open('admin')
 a.field('accessCode',code);await a.form('unlock');await a.click('go','device');await a.click('pair')
 p.field('accessCode',a.value('pair'));await p.form('unlock')
 assert(!c.$('[data-arg=admin],[data-arg=work]'));assert(!p.$('nav [data-arg=admin]'));assert(!a.$('nav [data-arg=work]'))
 c.field('lang','1');assert.equal(c.w.document.documentElement.lang,'te');c.field('lang','2');assert.equal(c.w.document.documentElement.lang,'hi');c.field('lang','0')
 c.field('lookup','509103');c.get('[data-act=pick]')
 await c.click('demoPlace');await c.click('group','home');await c.click('service','helper')
 c.field('floors','10');c.field('cleanmop',true);c.field('cleandishes',true);await c.click('qty','1');await c.click('add')
 await c.click('go','checkout');c.field('person','Pilot Test');await c.form('checkout');await c.click('inviteReview')
 c.field('accessCode','BADCODE');await c.form('unlock');assert(!c.value('me.invited'))
 c.field('accessCode',a.value('invite'));await c.form('unlock');await c.click('order')
 assert.match(c.get('main').textContent,/utensils/);const id=c.value('current');assert(id,c.info())
 c.get('[data-act=dialWeb]');await p.refresh();await p.click('job',id)
 assert.match(p.get('main').textContent,/10.*Mop floors/);assert(!p.get('main').textContent.includes('Sample farm'))
 p.field('chatText','I can bring the mop');await p.form('chat');await c.refresh();assert.match(c.get('main').textContent,/bring the mop/)
 p.field('total','575');p.field('counterTime','9');p.field('terms','Includes supplies');await p.form('counter')
 await c.refresh();await c.click('jobAction','agree');await p.refresh();assert.match(p.get('main').textContent,/Sample farm/)
 for(let op of ['go','start','finish'])await p.click('jobAction',op)
 await c.refresh();await c.click('jobAction','complete');c.field('paidOK',true);await c.form('paidByUser');await p.refresh();p.field('checked',true);await p.form('release')
 await a.refresh();await a.click('go','ledger');await a.click('job',id)
 assert.match(a.get('main').textContent,/Receipt/);console.log('PASS 3 browser UIs on HTTP, 3 languages, PIN search, invite on review, booking, messages, quote, approval and receipt')
 await c.click('go','home');await c.click('group','shop');await c.click('service','vermi')
 for(let i=0;i<11;i++)await c.click('qty','1')
 c.field('delivery',c.get('#delivery').options[1].value);await c.click('add');assert.equal(c.value('cart.length'),2);assert.equal(c.value('cart[1].qty'),2)
 await c.click('go','guide');await c.click('lesson','upsc');await c.wait();await c.form('guideAsk')
 assert(c.get('#response').textContent.length>20);assert(c.w.document.querySelectorAll('main a').length>=3)
 await p.click('go','listings');await p.click('join');p.get('#svc')
 await a.click('go','admin');await a.click('zone','wana')
 assert.equal(errors.length,0);console.log('PASS paired operator pages, linked delivery cart and official guide with mock HTML')
}
run().catch(e=>{console.error(e.stack?.slice(0,720));process.exitCode=1}).finally(async()=>{wins.forEach(w=>w.close());if(srv)await srv.stop()})
