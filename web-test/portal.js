Object.assign(tr,{work:'Requests|పనులు|अनुरोध',device:'Account|ఖాతా|खाता',guide:'Learn & jobs|చదువు|नौकरी',listings:'My services|సేవలు|सेवाएँ',ledger:'Ledger|లెక్కలు|खाता'})
Object.assign(errors,{private:'Keep phone numbers, links and OTPs out of messages.|ఫోన్ నంబర్లు, లింకులు, OTP పంపవద్దు.|नंबर, लिंक और ओटीपी न भेजें।',load:'Check stock, pickup and transport times.|స్టాక్, సమయం చూడండి.|स्टॉक और समय जाँचें।'})
Object.assign(images,{guide:'<path d="M2 5q5-2 10 1 5-3 10-1v14q-5-2-10 1-5-3-10-1zM12 6v14"/>',device:images.more,listings:images.jobs,admin:images.home,ledger:images.jobs})
Object.assign(statusText,{enquiry:'Checking conditions|పని షరతులు|शर्तों पर चर्चा',quoted:'Quote ready|ధర సిద్ధం|प्रस्ताव तैयार'})
const intro=()=>t(customer?'Customer|వినియోగదారు|ग्राहक':provider?'Provider|సేవాదారు|प्रदाता':'Admin|నిర్వాహకులు|प्रशासन')
function navigate(to){cancelAudio?.();stopSound();screen=to;render();document.documentElement.scrollTop=0;document.body.scrollTop=0}
const signLabel=()=>t('Sign in|సైన్ ఇన్|साइन इन')
function gate(to){if(me?.signedIn)return navigate(to);nextView=to;resetLogin();navigate('signin');getLogin()}
function fieldBack(){if(!me||screen===landing)return false;navigate(({address:'location',map:'address',lesson:'guide',catalog:'home',detail:replacing?'job':'catalog',checkout:'cart',review:'checkout',job:customer?'jobs':landing,signup:'listings',roster:'listings',zone:'admin',signin:nextView==='review'?'review':'home'})[screen]||landing);return true}
function phoneField(){
 return '<label for="accountPhone">'+t('Mobile number|మొబైల్ నంబర్|मोबाइल नंबर')+
 '<span class="phoneEntry"><span class="dialCode">+91</span><input id="accountPhone" name="accountPhone" inputmode="tel" type="tel" autocomplete="tel-national" enterkeyhint="done" maxlength="26" required aria-describedby="phoneHint authNote" placeholder="'+t('10 digits|10 అంకెలు|10 अंक')+'"></span></label>'+
 '<small id="phoneHint">'+t('Enter your Indian mobile number. You can also paste it with +91.|మీ 10 అంకెల ఫోన్ నంబర్ ఇవ్వండి. +91తో కూడా పేస్ట్ చేయవచ్చు.|अपना भारतीय मोबाइल नंबर डालें। +91 के साथ भी पेस्ट कर सकते हैं।')+'</small>'
}
function authUI(){
 if(ownerRecovery)return recoveryUI()
 const back=customer&&!finishingSession?btn('back',icon('back',20)+T('back'),'flat compact'):''
 const notice='<p id="authNote" role="status" aria-live="polite">'+e(authNote)+'</p>'
 if(finishingSession&&!authNote)return box('<div class="loginLoading" role="status" aria-busy="true">'+t('Opening your account…|మీ ఖాతా తెరుస్తున్నాం…|आपका खाता खुल रहा है…')+'</div>','box authSheet')
 if(finishingSession)return box(title(t('Open your account|మీ ఖాతా తెరవండి|खाता खोलें'))+notice+btn('retryLogin',t('Try again|మళ్లీ ప్రయత్నించండి|फिर कोशिश करें'),'primary full'),'box authSheet')
 if(profileTicket)return back+box('<span class="verifiedLabel">✓ '+t('Google account confirmed|Google ఖాతా నిర్ధారణ అయింది|Google खाता सत्यापित')+'</span>'+
  title(t('Add your mobile number|మీ మొబైల్ నంబర్ ఇవ్వండి|अपना मोबाइल नंबर जोड़ें'))+
  hint(t('One last step for this account. Next time, just use Google.|ఈ ఖాతాకు ఒక్కసారి చాలు. తర్వాత Google తో సైన్ ఇన్ చేయండి.|सिर्फ़ एक बार। अगली बार सीधे Google से साइन इन करें।'))+
  form('account',phoneField()+notice,t('Finish sign-in|సైన్ ఇన్ పూర్తి చేయండి|साइन इन पूरा करें'),'stack')+
  btn('retryLogin',t('Use a different account|మరో ఖాతా వాడండి|दूसरा खाता चुनें'),'flat full'),'box authSheet')

 const create=authState==='create',changing=authState==='rotate'
 const heading=admin?t('Admin sign-in|నిర్వాహకుల ప్రవేశం|एडमिन साइन इन'):create?t('Create your account|కొత్త ఖాతా|खाता बनाएँ'):provider?t('Provider sign-in|సేవాదారు ప్రవేశం|प्रदाता साइन इन'):t('Sign in to GramSetu|గ్రామసేతులోకి రండి|ग्रामसेतु में साइन इन करें')
 const sub=admin?'Manage providers, villages and bookings.|సేవలు, గ్రామాలు, బుకింగ్‌లు నిర్వహించండి.|सेवाएँ, गाँव और बुकिंग संभालें।':provider?'List your skills and manage local requests.|మీ నైపుణ్యాలతో పని పొందండి.|अपने हुनर से स्थानीय काम पाएँ।':'Save your bookings and get updates on your work.|బుకింగ్‌లు, పని వివరాలు చూడండి.|बुकिंग और काम की जानकारी पाएँ।'
 const phone=phoneField()
 const pass=input('accountEmail',t('Email|ఈమెయిల్|ईमेल'),customerEmail,'type="email" inputmode="email" autocomplete="username" required')+
 input('accountPassword',t('Password|పాస్‌వర్డ్|पासवर्ड'),'','type="password" autocomplete="'+(create?'new-password':'current-password')+'" required maxlength="160"'+(create?' minlength="10"':''))+
 (create?hint(t('At least 10 characters|కనీసం 10 అక్షరాలు|कम से कम 10 अक्षर'))+phone:'')+
 (changing?input('newPassword',t('New password · at least 12 characters|కొత్త పాస్‌వర్డ్|नया पासवर्ड'),'','type="password" minlength="12" required autocomplete="new-password"'):'')
 const goPass=form('account',pass,changing?t('Save and sign in|సేవ్ చేసి లాగిన్ అవ్వండి|सहेजकर साइन इन करें'):create?t('Create account|ఖాతా సృష్టించండి|खाता बनाएँ'):signLabel(),'stack')
 const google=!!challenge?.client&&!admin
 const waiting=!admin&&!challenge&&!authNote
 const progress='<div class="loginLoading" role="status">'+t('Loading sign-in options…|సైన్ ఇన్ ఎంపికలు లోడ్ అవుతున్నాయి…|साइन इन विकल्प खुल रहे हैं…')+'</div>'
 return back+box('<div class="accountIcon">'+icon(admin?'admin':provider?'work':'more',27)+'</div>'+title(heading)+hint(t(sub))+
 notice+
 (waiting?progress:google?'<div id="googleBtn">'+progress+'</div><details><summary>'+t('Use an existing password|పాస్‌వర్డ్ వాడండి|मौजूदा पासवर्ड')+'</summary>'+goPass+'</details>':
 goPass+(admin?'':btn('authMode',create?t('Already registered? Sign in|ఇప్పటికే ఖాతా ఉందా?|पहले से खाता है? साइन इन करें'):t('New here? Create account|కొత్త ఖాతా సృష్టించండి|नया खाता बनाएँ'),'flat full')))+
 (admin?anchor(recoveryUrl,t('Forgot admin password?|అడ్మిన్ పాస్‌వర్డ్ మర్చిపోయారా?|एडमिन पासवर्ड भूल गए?'),'btn full'):'')+
 (!admin&&!waiting&&(!challenge||challenge.client)?'<div id="refreshAccount">'+btn('retryLogin',t('Refresh sign-in options|మళ్లీ ప్రయత్నించండి|फिर प्रयास करें'),'compact flat')+'</div>':''),
 'box authSheet')
}
const signOut=()=>btn('logout',t('Sign out|లాగ్ అవుట్|साइन आउट'),'danger full')
let configPage=null
function connectionPanel(){
 if(!configPage)return btn('loadSettings',t('Sign-in & Sarvam settings|సైన్ ఇన్ & సార్వమ్|साइन इन और सार्वम'),'primary full')
 const {client,enabled,cap,spend=[]}=configPage
 return box(h(t('Customer & Provider sign-in|లాగిన్|साइन इन'))+
 hint(t('Register this JavaScript origin in Google Auth Platform for both Customer and Provider.|కస్టమర్, సేవాదారు కోసం Google లో ఈ వెబ్ చిరునామా నమోదు చేయండి.|ग्राहक और प्रदाता के लिए Google में यह वेब पता दर्ज करें।'))+
 '<p class="origin">'+e(publicSite)+'</p>'+
 anchor('https://console.cloud.google.com/auth/clients','Google Auth Platform ↗','btn full')+
 form('settings',input('oauthClient','Google OAuth · Web client ID',client,'autocomplete="off" maxlength="220" placeholder="…apps.googleusercontent.com"')+
 hint('Leave blank for email accounts. Never paste a client secret.')+h('Sarvam AI')+
 tag(enabled?t('Configured|నమోదైంది|सेट है'):t('Off|ఆఫ్|बंद'))+
 hint('Today · estimated AI usage ₹'+(spend.reduce((a,r)=>a+Number(r.micros),0)/1e6).toFixed(3)+' · '+spend.reduce((a,r)=>a+Number(r.calls),0)+' responses')+
 input('modelKey','Sarvam API key','','type="password" maxlength="512" autocomplete="new-password" placeholder="Leave blank to keep current setting"')+
 input('dailyCap','Maximum requests per day · all users',cap,'type="number" min="1" max="80" required')+
 check('modelConsent','Enable use of my Sarvam credits. Usage may incur charges on my account.',false)+
 (enabled?check('clearKey','Disconnect Sarvam and remove saved key',false):'')+
 hint('Bookings work independently of Sarvam. The server never sends your key back to this page.'),T('save'),'stack'))
}
async function saveConfig(){
 configPage=await wire('settings',{save:true,client:val('oauthClient'),key:val('modelKey'),cap:Number(val('dailyCap')),ack:checked('modelConsent'),remove:checked('clearKey')})
 render();toast(T('save')+' ✓')
}
function deviceUI(){
 return title(T('more'))+box(h(intro())+hint(t(provider?'Only your own listings and work requests appear here.|మీ సేవలు, పనులు మాత్రమే.|केवल आपके काम और सेवाएँ।':'Your changes sync automatically with the other apps.|మార్పులు అన్ని యాప్‌లకు చేరతాయి.|बदलाव सभी ऐप में अपने आप दिखेंगे।'))+
 (provider?go('listings',T('listings'),'primary full'):go('admin',T('adminName'),'primary full')))+easeSettings()+(admin?connectionPanel():sarvamSettings())+signOut()
}
function moreUI(){return title(T('more'))+placeButton()+easeSettings()+(me.signedIn?box(h(t('Your account|మీ ఖాతా|आपका खाता'))+hint('+91 ••••••'+e(me.phone?.slice(-4)))+go('jobs',T('jobs'),'primary full'))+sarvamSettings()+signOut():btn('signIn',signLabel(),'primary full'))+box(h(T('payment'))+hint(t('Pay your provider after you check the work. Never share a bank PIN or bank OTP.|పని చూసి డబ్బు ఇవ్వండి. బ్యాంక్ పిన్, బ్యాంక్ OTP ఇవ్వవద్దు.|काम देखकर भुगतान करें। बैंक पिन या बैंक ओटीपी साझा न करें।')))}
function nearServices(){
 const a=chosen()
 if(!a?.open)return ''
 if(scopeLoaded&&scopeLoaded!==a.id)return box(t('Checking providers…|సేవాదారుల కోసం చూస్తున్నాం…|प्रदाता खोज रहे हैं…'),'coverage')
 const items=GS.catalogue.filter(s=>GS.enabled(d,a.id,s.id)&&d.listings.some(l=>l.service===s.id&&l.active&&l.areas.includes(a.id)&&GS.allowed(d,l).includes(a.id)&&GS.enabled(d,l.base,s.id)&&(l.stock==null||l.stock>0)))
 if(!items.length)return box('<b>'+label(a.id)+'</b>'+hint(t('No approved providers here yet. Pick a service to request a time. Track it in Bookings.|ఇంకా సేవాదారులు లేరు. సేవ, సమయం ఎంచుకోండి. బుకింగ్‌లలో చూడండి.|अभी कोई प्रदाता नहीं है। सेवा और समय चुनें। बुकिंग में स्थिति देखें।'))+(a.id==='wana'?sampleLink():''),'coverage stack')
 return h(t('Available in |ఇక్కడ అందుబాటులో • |यहाँ उपलब्ध • ')+e(t(a.name)))+box(catalogueList(items.slice(0,4))+(items.length>4?btn('group',T('all')+' ('+items.length+')','flat full','near'):'') ,'list')
}
function render(){
 setTimeout(updateStream,0)
 document.documentElement.lang=langCodes[lang]
 const nav=customer?['home','jobs','guide','health','more']:provider?['work','listings','device']:['admin','ledger','device']
 let page=screen==='home'&&!active?'location':screen
 const pages=customer?{home:homeUI,location:locationUI,address:addressUI,map:mapUI,cart:cartUI,detail:detailUI,catalog:catalogUI,checkout:checkoutUI,review:reviewUI,health:healthUI,guide:guideUI,lesson:lessonUI,job:jobUI,jobs:jobsUI,signin:authUI,more:moreUI}:provider?{work:workUI,job:jobUI,signup:providerUI,roster:providerUI,listings:listingUI,device:deviceUI}:{admin:adminUI,zone:zoneUI,job:jobUI,ledger:ledgerUI,device:deviceUI}
 let content=isAuth()?authUI():(!nav.includes(screen)?line(btn('back',icon('back',19)+T('back'),'flat compact'),btn('refresh',T('refresh'),'flat compact')):'')+progressUI(page)+(pages[page]||pages[landing])()
 $('app').innerHTML='<header>'+logo+select('lang','',[['0','English'],['1','తెలుగు'],['2','हिन्दी']],lang)+'</header><div class="roleBar '+ROLE+'"><b>'+(ownerRecovery?'Admin':intro())+'</b><span>'+(customer?(me?.signedIn?go('more','✓ '+t('Signed in|సైన్ ఇన్ అయ్యారు|साइन इन हुआ'),'quickLogin'):isAuth()?'':btn('signIn',signLabel(),'quickLogin')):t('GramSetu|గ్రామసేతు|ग्रामसेतु'))+'</span><b id="status"></b></div><div id="updates"></div><main>'+content+'</main>'+(me&&!isAuth()?'<nav class="bar '+ROLE+'">'+nav.map(k=>go(k,icon(k)+T(k)+(k==='work'&&d.jobs.some(j=>['requested','enquiry'].includes(j.state))?' • '+groupedJobs(d.jobs.filter(j=>['requested','enquiry'].includes(j.state))).length:''),page===k?'sel':'')).join('')+'</nav>':'')
 $('lang').setAttribute('aria-label','Language • భాష • भाषा');status(online)
 improveControls(page)
 if(page==='map')setupMap()
 if(isAuth())showGoogle()
 paintCalls()
}
function listingUI(){
 let list=d.listings.filter(l=>!editor.filter||l.service===editor.filter)
 const incoming=d.jobs.filter(j=>['requested','enquiry'].includes(j.state))
 return (incoming.length?box(h(t('New requests|కొత్త పనులు|नए अनुरोध'))+jobList(incoming),'notice'):'')+title(T('listings'))+btn('join','＋ '+T('apply'),'primary full')+select('listService',T('service'),[['',T('all')],...GS.catalogue.map(x=>[x.id,t(x.title)])],editor.filter)+list.map(l=>box(line('<b>'+sname(l.service)+'</b>',tag(state(l.status)))+e(l.name)+' · '+money(l.price)+' / '+unit(l.service)+hint((l.radius!=null?l.radius+' km · ':'')+l.areas.map(label).join(', '))+(l.stock!=null?form('stock',input('stock'+l.id,t('Bags in stock|సంచులు|बोरियाँ'),l.stock,'type="number" min="0" max="5000" required'),T('save'),'stack',l.id):'')+line(btn('editRoster',t('Areas & hours|పరిధి, సమయం|क्षेत्र और समय'),'wide',l.id),l.status==='approved'?btn('pause',l.active?t('Pause|ఆపు|रोकें'):t('Resume|ప్రారంభించు|चालू करें'),'wide',l.id):''))).join('')
}
const earnings=()=>box(hint(t('Received after work|పని తర్వాత అందినది|काम के बाद प्राप्त'))+'<b class="num">'+money(d.jobs.reduce((n,j)=>n+(j.receipt?.amount||0),0))+'</b>')
function workUI(){
 return line(title(T('work')),btn('refresh',T('refresh'),'compact'))+earnings()+go('listings',T('listings'),'full')+h(t('Need a reply|సమాధానం కావాలి|जवाब देना है'))+jobList(d.jobs.filter(j=>['enquiry','requested'].includes(j.state)))+h(T('jobs'))+jobList(d.jobs.filter(j=>!['enquiry','requested'].includes(j.state)))
}
function ledgerUI(){return title(T('ledger'))+earnings()+jobList(d.jobs)}
async function extra(k,x){
 switch(k){
 case 'loadSettings':configPage=await wire('settings');return render()
 case 'testRing':audible=true;save('callSound',true);unlockAlert();await audioContext?.resume();signalTone(true);render();return
 case 'soundMode':audible=!audible;save('callSound',audible);if(audible)unlockAlert();else silence();return render()
 case 'textMode':bigText=!bigText;save('bigText',bigText);return render()
 case 'logout':if(ask())await disconnect();return
 case 'signIn':return gate(screen==='signin'?'home':screen)
 case 'loginBooking':return gate('review')
 case 'authMode':customerEmail=val('accountEmail');authState=authState==='create'?'password':'create';authNote='';return render()
 case 'retryLogin':return retryLogin()
 case 'sarvamMic':return recordVoice()
 case 'endRecording':if(recorder?.state==='recording')recorder.stop();return
 case 'cancelRecording':cancelAudio?.();return
 case 'privacy':chooseSarvam(x);return render()
 case 'smartSearch':return smartSearch(val('find'))
 case 'sendBrief':return updateJob('message',{text:$('brief').textContent.slice(0,270)})
 case 'askWork':{if(aiMode()!=='allow')return toast(t('Use the work summary or enable Sarvam in Account.|పని వివరాలు చూడండి లేదా ఖాతాలో సార్వమ్ ఆన్ చేయండి.|काम का सारांश देखें या खाते से सार्वम चालू करें।'));const r=await askAI('assist',{job:current,lang:langCodes[lang]});if(r.fallback||!r.answer)return toast(t('Check the original work summary before sending.|పంపే ముందు అసలు పని సారాంశం చూడండి.|भेजने से पहले मूल काम का सारांश जाँचें।'));if($('brief'))$('brief').textContent=r.answer;return}
 case 'dialWeb':callStart(x);return
 case 'quietRing':quietRoom=rings[0]?.room;paintCalls();return
 case 'pickUp':{const r=rings.find(y=>y.job===x);if(r)callStart(x,r);return}
 case 'declineRing':{const incoming=rings.find(y=>y.job===x);rings=rings.filter(y=>y.job!==x);paintCalls();if(incoming)await wire('signal',{act:'hangup',id:x,room:incoming.room});return}
 case 'hangup':return hangup()
 case 'mute':if(live?.stream){for(let track of live.stream.getAudioTracks())track.enabled=!track.enabled;live.muted=!live.muted;paintCalls()}return
 case 'lesson':guideTopic=x;guideResponse='';navigate('lesson');return loadResources()
 case 'listenGuide':return speakText(($('response')?.textContent||t(paths[guideTopic].how)).slice(0,430))
 case 'searchAgain':return loadResources()
 case 'studyBooking':if(!active)return navigate('location');return openService('tutor')
 case 'bookmark':save('saved.'+guideTopic,!get('saved.'+guideTopic,false));return render()
 }
}
