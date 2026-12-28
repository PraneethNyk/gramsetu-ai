Object.assign(tr,{work:'Requests|పనులు|अनुरोध',device:'Access|యాక్సెస్|प्रवेश',guide:'Learn & jobs|చదువు|नौकरी',listings:'My services|సేవలు|सेवाएँ',ledger:'Ledger|లెక్కలు|खाता'})
Object.assign(errors,{badcode:'Check the code with the owner.|కోడ్ సరిచూడండి.|कोड जाँचें।',locked:'Sign in again|మళ్లీ లాగిన్ అవ్వండి|दोबारा प्रवेश करें',offline:'Could not connect. Keep Admin online and try again.|అడ్మిన్ తెరిచి ఉంచి మళ్లీ ప్రయత్నించండి.|एडमिन खुला रखें और फिर कोशिश करें।',private:'Leave phone numbers, links and OTPs out of messages.|ఫోన్ నంబర్లు, ఓటీపీలు పంపవద్దు.|फ़ोन नंबर व ओटीपी न भेजें।',load:'Check stock, pickup and tractor timing. Confirm both bookings before starting. Mark the bags ready before dispatch.|స్టాక్, సమయం చూడండి. రెండు బుకింగ్‌లు ఖరారు చేసి సంచులు సిద్ధం చేయండి.|स्टॉक और समय देखें। दोनों बुकिंग पक्की करें और सामान तैयार करें।',invite:'Enter your tester code|కోడ్ ఇవ్వండి|कोड भरें'})
Object.assign(images,{guide:'<path d="M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1zM12 6v14"/>',device:images.more,listings:images.jobs,admin:images.home,ledger:images.jobs})
Object.assign(statusText,{enquiry:'Checking conditions|పని షరతులు|शर्तों पर चर्चा',quoted:'Quote ready|ధర సిద్ధం|प्रस्ताव तैयार'})
const inviteText='Tester invite code|ఆహ్వాన కోడ్|आमंत्रण कोड'
const intro=()=>t(customer?'Customer|వినియోగదారు|ग्राहक':provider?'Provider|సేవాదారు|प्रदाता':'Admin|నిర్వాహకులు|प्रशासन')
function navigate(to){stopSound();screen=to;render();document.documentElement.scrollTop=0;document.body.scrollTop=0}
function gate(to){if(me?.invited)return navigate(to);nextView=to;navigate('unlock')}
function fieldBack(){if(!me||screen===landing)return false;navigate(({address:'location',map:'address',lesson:'guide',catalog:'home',detail:replacing?'job':'catalog',checkout:'cart',review:'checkout',job:customer?'jobs':landing,signup:'listings',roster:'listings',zone:'admin',unlock:nextView==='review'?'review':'home'})[screen]||landing);return true}
function authUI(){
 if(webLink&&provider){
  const note=connectState==='another'?errors.another:connectState==='cold'?errors.cold:'Open Admin and keep it online. Your jobs will appear here automatically.|అడ్మిన్ తెరిచి ఉంచండి. మీ పనులు ఇక్కడ కనిపిస్తాయి.|एडमिन खुला रखें। आपके काम यहाँ दिखेंगे।'
  return title(t('Connecting to Admin|అడ్మిన్‌కు కలుపుతున్నాం|एडमिन से जोड़ रहे हैं'))+box(hint(t(note))+btn('attachNow',t('Try again|మళ్లీ ప్రయత్నించండి|फिर कोशिश करें'),'primary full'))+signOut()
 }
 if(webLink&&admin)return title(intro())+box(hint(t('Allow site storage and reload in your usual browser. Keep your existing data.|బ్రౌజర్ నిల్వను అనుమతించి మళ్లీ తెరవండి.|ब्राउज़र स्टोरेज की अनुमति देकर फिर खोलें।'))+btn('retry',T('refresh'),'full'))+signOut()
 return title(customer?t(inviteText):intro())+box(hint(t(customer?'Browse freely. Enter the invite from the organiser to send a request.|చూడటానికి కోడ్ అవసరం లేదు. బుక్ చేయడానికి కోడ్ ఇవ్వండి.|बिना कोड देख सकते हैं। बुक करने के लिए कोड दें।':admin?'Enter the owner code from your server.|మీ సర్వర్ కోడ్ ఇవ్వండి.|सर्वर का कोड भरें।':'In Admin → Access, choose New one-use code. Enter all 18 characters here within 5 minutes.|అడ్మిన్ ఇచ్చే కోడ్ ఐదు నిమిషాల్లో వాడండి.|एडमिन का प्रदाता कोड पाँच मिनट में भरें।'))+
 form('unlock',input('accessCode',t('Access code|కోడ్|कोड'),'','autocomplete="off" required maxlength="80" autocapitalize="characters" spellcheck="false"'),t('Connect|కలవండి|जोड़ें'),'stack')+
 (creds.token?btn('retry',T('refresh'))+btn('logout',t('Forget device|తొలగించు|हटाएँ')):'')+hint(t('Use test details only. Do not enter an OTP.|నమూనా వివరాలే ఇవ్వండి.|केवल परीक्षण का डेटा दें।')))
}
const signOut=()=>webLink&&!customer?btn('staffLogout',t('Sign out|లాగ్ అవుట్|साइन आउट'),'danger full'):btn('logout',t('Disconnect this device|తొలగించు|डिवाइस हटाएँ'),'danger full')
function deviceUI(){
 if(provider)return title(intro())+box(h(T('listings'))+go('listings',T('apply'),'primary full')+hint(t('This desk handles all pilot crews. Keep access private.|నమూనా పనుల డెస్క్. కోడ్ ఎవరికీ ఇవ్వవద్దు.|यह सभी नमूना टीमों का डेस्क है। कोड निजी रखें।')))+signOut()
 if(webLink)return title(T('device'))+
  box('<b id="networkNote" role="status"></b><div id="relink">'+btn('relink',t('Reconnect|మళ్లీ కలపండి|फिर जोड़ें'),'full')+'</div>','notice')+
  box(h(t('Invite a customer|కస్టమర్‌ను ఆహ్వానించండి|ग्राहक को बुलाएँ'))+hint(t('Send this private link to your tester. It opens booking automatically.|ఈ లింకు పంపితే నేరుగా బుక్ చేయవచ్చు.|यह लिंक भेजें। बुकिंग अपने आप खुलती है।'))+
  btn('copyInviteLink',t('Copy invite link|లింకు కాపీ|लिंक कॉपी करें'),'primary full')+
  btn('rotate',t('Replace link and sign out testers|లింకు మార్చండి|लिंक बदलें और साइन आउट करें'),'flat'))+
  box(h(t('Provider access|సేవాదారు ప్రవేశం|प्रदाता का प्रवेश'))+hint(t('Sign in to the Provider website with the approved account. This desk connects automatically.|సేవాదారు వెబ్‌సైట్‌లో లాగిన్ అయితే నేరుగా కలుస్తుంది.|प्रदाता वेबसाइट पर स्वीकृत खाते से साइन इन करें। यह अपने आप जुड़ेगा।')))+
  '<details><summary>'+t('Older Android apps|పాత యాప్‌లు|पुराने ऐप')+'</summary>'+box(h(t(inviteText))+'<strong class="code">'+e(invite)+'</strong>'+btn('copyCustomer',t('Copy code|కాపీ|कॉपी करें'),'full')+(pair?'<strong class="code">'+e(pair)+'</strong>'+btn('copyPair',t('Copy provider code|కాపీ|कॉपी करें'),'full'):'')+btn('pair',t('Legacy Provider code · 5 min|పాత యాప్ కోడ్|पुराने ऐप का कोड'),'full'))+'</details>'+signOut()
 const codeBox=(code,k)=>'<strong class="code">'+e(code)+'</strong>'+btn(k,t('Copy code|కాపీ|कॉपी करें'),'full')
 return title(T('device'))+(webLink?box('<span id="networkNote" role="status"></span><div id="relink">'+btn('relink',t('Reconnect|మళ్లీ కలపండి|फिर जोड़ें'),'full')+'</div>','notice'):box(t('Keep Admin open during testing.|ఈ పేజీ తెరిచి ఉంచండి.|एडमिन खुला रखें।'),'notice'))+box(h(t(inviteText))+codeBox(invite,'copyCustomer')+hint(t('Share only this code and the customer app with the tester.|ఈ కోడ్ కస్టమర్‌కే ఇవ్వండి.|परीक्षक को केवल यह कोड दें।'))+btn('rotate',t('Replace code and sign out testers|కోడ్ మార్చి పరీక్షకులను తొలగించు|कोड बदलें और परीक्षकों को हटाएँ'),'flat'))+
 box(h(t('Pair Provider|సేవాదారు కోడ్|प्रदाता जोड़ें'))+(pair?codeBox(pair,'copyPair'):'')+btn('pair',t('New one-use code · 5 min|కొత్త కోడ్ • 5 నిమిషాలు|नया कोड • 5 मिनट'),'primary full')+hint(t('Keep this one private. Pairing gives the provider access to the pilot queue for 12 hours.|ఈ కోడ్ రహస్యం. 12 గంటల యాక్సెస్.|इसे निजी रखें। 12 घंटे का प्रवेश।')))+(HOSTED?signOut():'')
}
function moreUI(){return title(T('more'))+placeButton()+(me.invited?box(h(t('Tester connected|కలిసింది|जुड़ गया'))+hint(t('Use this browser or app for previous orders. A new invite session has its own history.|పాత పనుల కోసం ఇదే యాప్ వాడండి.|पुराने काम इसी ऐप पर देखें।'))+signOut()):go('unlock',t(inviteText),'primary full'))+box(t('Pilot only. Use a test name and landmark. No real payments.|నమూనా మాత్రమే. డబ్బు పంపవద్దు.|केवल परीक्षण। पैसे न भेजें।'))}
function render(){
 document.documentElement.lang=langCodes[lang]
 const nav=customer?['home','jobs','guide','health','more']:provider?['work','listings','device']:['admin','ledger','device']
 let page=screen==='home'&&!active?'location':screen
 const pages=customer?{home:homeUI,location:locationUI,address:addressUI,map:mapUI,cart:cartUI,detail:detailUI,catalog:catalogUI,checkout:checkoutUI,review:reviewUI,health:healthUI,guide:guideUI,lesson:lessonUI,job:jobUI,jobs:jobsUI,unlock:authUI,more:moreUI}:provider?{work:workUI,job:jobUI,signup:providerUI,roster:providerUI,listings:listingUI,device:deviceUI}:{admin:adminUI,zone:zoneUI,job:jobUI,ledger:ledgerUI,device:deviceUI}
 let content=!me?authUI():(!nav.includes(screen)?line(btn('back',icon('back',19)+T('back'),'flat compact'),btn('refresh',T('refresh'),'flat compact')):'')+(pages[page]||pages[landing])()
 $('app').innerHTML='<header>'+logo+select('lang','',[['0','English'],['1','తెలుగు'],['2','हिन्दी']],lang)+'</header><div class="roleBar '+ROLE+'"><b>'+intro()+'</b><span>'+t('Test · No money moves|పరీక్ష • చెల్లింపులు లేవు|परीक्षण • पैसे नहीं कटते')+'</span><b id="status"></b></div><div id="updates"></div><main>'+content+'</main>'+(me?'<nav class="bar '+ROLE+'">'+nav.map(k=>go(k,icon(k)+T(k),page===k?'sel':'')).join('')+'</nav>':'')
 $('lang').setAttribute('aria-label','Language • భాష • भाषा');status(online)
 if(page==='map')setupMap()
 paintCalls()
}
function listingUI(){
 let list=d.listings.filter(l=>l.service===editor.filter||!l.sample)
 return title(T('listings'))+btn('join','＋ '+T('apply'),'primary full')+select('listService',T('service'),GS.catalogue.map(x=>[x.id,t(x.title)]),editor.filter)+list.map(l=>box(line('<b>'+sname(l.service)+'</b>',tag(state(l.status)))+e(l.name)+' · '+money(l.price)+' / '+unit(l.service)+hint(l.areas.map(label).join(', '))+(l.stock!=null?form('stock',input('stock'+l.id,t('Bags in stock|సంచులు|बोरियाँ'),l.stock,'type="number" min="0" max="5000" required'),T('save'),'stack',l.id):'')+line(btn('editRoster',t('Areas & hours|పరిధి, సమయం|क्षेत्र और समय'),'wide',l.id),l.status==='approved'?btn('pause',l.active?t('Pause|ఆపు|रोकें'):t('Resume|ప్రారంభించు|चालू करें'),'wide',l.id):''))).join('')
}
const earnings=()=>box(hint(t('Received after work|పని తర్వాత అందినది|काम के बाद प्राप्त'))+'<b class="num">'+money(d.jobs.reduce((n,j)=>n+(j.receipt?.amount||0),0))+'</b>')
function workUI(){
 return line(title(T('work')),btn('refresh',T('refresh'),'compact'))+earnings()+go('listings',T('listings'),'full')+h(t('Need a reply|సమాధానం కావాలి|जवाब देना है'))+jobList(d.jobs.filter(j=>['enquiry','requested'].includes(j.state)))+h(T('jobs'))+jobList(d.jobs.filter(j=>!['enquiry','requested'].includes(j.state)))
}
function ledgerUI(){return title(T('ledger'))+earnings()+jobList(d.jobs)}
async function extra(k,x){
 switch(k){
 case 'staffLogout':return staffSignOut()
 case 'attachNow':return attachProvider()
 case 'copyInviteLink':{
  const url='https://gramsetu-ai-customer-pilot.onrender.com/#invite='+encodeURIComponent(invite)
  try{await navigator.clipboard.writeText(url);toast(t('Invite copied|కాపీ అయింది|लिंक कॉपी हुआ'))}catch{window.prompt(t('Copy the private link|లింకు కాపీ|लिंक कॉपी करें'),url)}
  return}
 case 'relink':reconnectDesk();return
 case 'retry':location.reload();return
 case 'logout':if(ask())await disconnect();return
 case 'copyPair':case 'copyCustomer':{
  const code=k==='copyCustomer'?invite:pair
  if(window.PhoneVoice?.copyCode)PhoneVoice.copyCode(code);else await navigator.clipboard.writeText(code)
  return toast(t('Copied|కాపీ అయింది|कॉपी हुआ'))}
 case 'rotate':if(!ask())return;await api('rotate');return render()
 case 'pair':await api('pair');return render()
 case 'inviteReview':return gate('review')
 case 'sendBrief':return updateJob('message',{text:$('brief').textContent.slice(0,270)})
 case 'askWork':{const r=await wire('assist',{job:current,lang:langCodes[lang]});if($('brief'))$('brief').textContent=r.answer;return}
 case 'dialWeb':return callStart(x)
 case 'pickUp':return callStart(x,rings.find(y=>y.job===x))
 case 'declineRing':{const incoming=rings.find(y=>y.job===x);if(incoming)await wire('signal',{act:'hangup',id:x,room:incoming.room});rings=[];paintCalls();return}
 case 'hangup':return hangup()
 case 'mute':if(live?.stream){for(let track of live.stream.getAudioTracks())track.enabled=!track.enabled;live.muted=!live.muted;paintCalls()}return
 case 'lesson':guideTopic=x;guideResponse='';navigate('lesson');return loadResources()
 case 'listenGuide':return play('device',($('response')?.textContent||t(paths[guideTopic].how)).slice(0,430))
 case 'searchAgain':return loadResources()
 case 'studyBooking':if(!active)return navigate('location');return openService('tutor')
 case 'bookmark':save('saved.'+guideTopic,!get('saved.'+guideTopic,false));return render()
 }
}