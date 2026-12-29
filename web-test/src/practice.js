// A self-contained exercise using the same marketplace rules as a real order.
// No account, network, browser storage, location or real provider is used.
const practice=customer&&new URLSearchParams(location.search).get('practice')==='wana'
const sampleLink=()=>anchor('/?practice=wana',t('Try a practice booking|నమూనా బుకింగ్ ప్రయత్నించండి|बुकिंग का अभ्यास करें'),'btn full')
function practiceApp(){
 const owner={id:'practice-owner',admin:true},worker={id:'practice-worker'},resident={id:'practice-resident'}
 let state,offer,j,amount=2,at=9,workday=GS.day(1)
 const submit=(actor,op,data)=>GS.execute(state,actor,{op,...data})
 function create(){
  state=GS.initial();j=null
  offer=submit(worker,'apply',{name:'Practice team',service:'helper',phone:'9000000000',base:'wana',areas:['wana'],slots:GS.times,exp:2,price:150,trained:true})
  submit(owner,'verify',{id:offer,checked:true,status:'approved'})
 }
 function draw(){
  const stage=j?.state||'choose'
  const options=select('demoDay',t('Day|తేదీ|दिन'),GS.getDays().slice(1).map(d=>[d,fmt(d)]),workday)+
   select('demoTime',t('Start time · IST|సమయం|समय'),GS.times.map(n=>[n,time(n)]),at)+
   select('demoQty',t('Hours|గంటలు|घंटे'),[1,2,3,4].map(n=>[n,n]),amount)
  const label={choose:'Request a practice quote|నమూనా ధర అడగండి|उदाहरण का भाव पूछें',quoted:'Confirm practice booking|నమూనా బుకింగ్ ఖరారు|अभ्यास बुकिंग पक्की करें',confirmed:'Cancel practice booking|నమూనా రద్దు|अभ्यास बुकिंग रद्द करें',cancelled:'Start again|మళ్లీ చేయండి|फिर शुरू करें'}
  const status={choose:'Choose a time|సమయం ఎంచుకోండి|समय चुनें',quoted:'Practice quote ready|నమూనా ధర సిద్ధం|उदाहरण का भाव तैयार है',confirmed:'Practice booking confirmed|నమూనా బుకింగ్ ఖరారైంది|अभ्यास बुकिंग पक्की हुई',cancelled:'Practice booking cancelled|నమూనా రద్దయింది|अभ्यास बुकिंग रद्द हुई'}
  $('app').innerHTML='<header>'+logo+select('practiceLang','',[['0','English'],['1','తెలుగు'],['2','हिन्दी']],lang)+'</header><main>'+
   box(tag(t('Practice only|నమూనా మాత్రమే|केवल अभ्यास'))+hint(t('Simulated provider and price. No one will visit. No order or payment will be sent.|ఇది నమూనా మాత్రమే. ఎవరూ రారు. ఆర్డర్ లేదా చెల్లింపు జరగదు.|यह उदाहरण है। कोई नहीं आएगा। ऑर्डर या भुगतान नहीं होगा।')),'notice')+
   box('<h1 id="demoState" aria-live="polite">'+t(status[stage])+'</h1>'+h(sname('helper'))+'Wanaparthy · 509103'+
    (j?hint(slotSummary(j)):options)+line(money(150)+' × '+amount,'<strong class="num">'+money(150*amount)+'</strong>')+
    '<button id="demoNext" class="'+(stage==='confirmed'?'danger':'primary')+' full">'+t(label[stage])+'</button>')+
   '<a class="btn full" href="/">'+t('Exit practice|నమూనా ముగించు|अभ्यास से बाहर जाएँ')+'</a></main>'
  $('practiceLang').onchange=()=>{lang=+val('practiceLang');document.documentElement.lang=langCodes[lang];draw()}
  if(!j){
   for(const id of ['demoDay','demoQty','demoTime'])$(id).onchange=()=>{
    workday=val('demoDay');amount=+val('demoQty');at=+val('demoTime');draw()
   }
  }
  $('demoNext').onclick=()=>{
   if(!j){
    submit(resident,'order',{area:'wana',date:workday,method:'cash',consult:true,address:{name:'Practice',landmark:'Example home'},
     lines:[{provider:offer,service:'helper',qty:amount,hour:at,total:150*amount}]})
    j=state.jobs[0];submit(worker,'accept',{id:j.id,rev:j.rev})
   }else if(stage==='quoted')submit(resident,'agree',{id:j.id,rev:j.rev,total:j.total})
   else if(stage==='confirmed')submit(resident,'cancel',{id:j.id,rev:j.rev})
   else create()
   draw()
  }
 }
 create();draw()
}
