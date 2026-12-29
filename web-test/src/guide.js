const guides={farm:'Crop advice|పంట సలహా|फ़सल सलाह',student:'Study help|చదువు|पढ़ाई',exam:'Government jobs|ప్రభుత్వ ఉద్యోగాలు|सरकारी नौकरी',pension:'Pension|పింఛను|पेंशन',bank:'Bank visit|బ్యాంకు|बैंक',forms:'Applications|దరఖాస్తులు|आवेदन'}
let guideTopic='',guideResponse='',guideSearch='',found={}
function guideCards(){
 const term=guideSearch.trim().toLowerCase()
 return Object.keys(paths).filter(k=>!term||term.split(/\s+/).some(w=>(paths[k].keys+' '+paths[k].name).toLowerCase().includes(w))).map(k=>{
  const p=paths[k];return btn('lesson','<span class="glyph">'+p.icon+'</span><span class="wide">'+t(p.name)+(get('saved.'+k,false)?' ★':'')+hint(t('Open guide & resources|మార్గదర్శకం|मार्गदर्शन देखें'))+'</span>›','left full',k)
 }).join('')||hint(t('Try SSC, railway, IBPS, school or local jobs.|SSC, బ్యాంక్ లేదా స్కూల్ వెతకండి.|SSC, रेलवे या स्कूल खोजें।'))
}
function guideUI(){
 const extras={farm:['https://agriwelfare.gov.in/','Agriculture'],bank:['https://www.npci.org.in/','NPCI'],pension:['https://www.myscheme.gov.in/','myScheme'],forms:['https://www.india.gov.in/','India.gov.in']}
 return title(t(groups.guide[0]))+'<input id="guideFind" type="search" value="'+e(guideSearch)+'" placeholder="SSC, IBPS, NCERT…"><div id="paths" class="list">'+guideCards()+'</div>'+Object.keys(extras).map(k=>'<details><summary>'+desk[k][0]+' '+t(guides[k])+'</summary>'+desk[k].slice(1).map(x=>box(t(x))).join('')+anchor(...extras[k],'btn full')+'</details>').join('')
}
async function loadResources(){
 const id=guideTopic
 if($('resources'))$('resources').textContent=t('Checking official portal…|అధికారిక పోర్టల్ చూస్తున్నాం|आधिकारिक वेबसाइट देख रहे हैं…')
 try{
  const r=await wire('guide',{topic:id})
  if(r.records.length)found[id]=r
  else if(r.pending){
   setTimeout(async()=>{if(id!==guideTopic||!$('resources'))return
    try{const update=await wire('guide',{topic:id});if(update.records.length&&id===guideTopic&&$('resources')){found[id]=update;$('resources').innerHTML=showResources()}}catch{}
   },4300)
  }
 }catch{}
 if(id===guideTopic&&$('resources'))$('resources').innerHTML=showResources()
}
function showResources(){
 const r=found[guideTopic]||bundled[guideTopic]
 if(!r?.records?.length)return hint(t('No fresh results. Check the official portal above.|కొత్త ఫలితాలు లేవు. అధికారిక లింక్ చూడండి.|नए नतीजे नहीं मिले। ऊपर का पोर्टल देखें।'))
 return hint(t('Official page links checked|అధికారిక లింకులు|आधिकारिक लिंक जाँचे')+' · '+new Date(r.at).toLocaleDateString(locale()))+r.records.slice().sort((a,b)=>Number(b.title.toLowerCase().includes(guideSearch.toLowerCase()))-Number(a.title.toLowerCase().includes(guideSearch.toLowerCase()))).slice(0,6).map(x=>anchor(x.url,e(x.title),'btn full left')).join('')
}
function lessonUI(){
 const id=guideTopic,p=paths[id],school=id==='school'
 return line(title(t(p.name)),btn('bookmark',get('saved.'+id,false)?'★':'☆','compact'))+
 box(h(t(school?'Choose your lesson|పాఠం ఎంచుకోండి|पाठ चुनें':'1 · Read the notice|1 · ప్రకటన|1 · सूचना'))+
 (school?'':hint(t('Check the year, dates and corrections. Older notices may be closed.|సంవత్సరం, తేదీలు, మార్పులు చూడండి.|वर्ष, तिथि और संशोधन जाँचें।'))) +anchor(p.url,school?'NCERT':t('Official notices|ప్రకటనలు|सूचनाएँ'),'btn full')+
 h(t(school?'Open the lesson|పాఠం|पाठ खोलें':'2 · How to apply|2 · దరఖాస్తు|2 · आवेदन'))+t(p.how)+anchor(p.apply,school?'DIKSHA':t('Open application portal|దరఖాస్తు పోర్టల్|आवेदन पोर्टल'),'btn full primary')+
 h(t('3 · Practise|3 · సాధన|3 · अभ्यास'))+t(p.learn)+anchor(p.study,id==='upsc'?'UPSC · Previous papers':id==='rail'?'RRB · Mock tests':'SWAYAM · Courses','btn full')+
 (school?btn('studyBooking',t('Find a tutor with a parent|తల్లిదండ్రులతో ట్యూటర్|माता-पिता के साथ शिक्षक खोजें'),'full'):'')+
 check(id+'study',t('I completed a practice session|సాధన చేశాను|अभ्यास किया'),get('guide'+id+'study',false),'data-guide="1"'))+
 box(h(t('From the official website|అధికారిక వెబ్‌సైట్|आधिकारिक वेबसाइट'))+'<div class="stack" id="resources">'+showResources()+'</div>'+btn('searchAgain',T('refresh')))+
 box(h(callReady?t('Ask Sarvam|సార్వమ్‌ని అడగండి|सार्वम से पूछें'):t('Built-in guidance|మార్గదర్శకం|मार्गदर्शन'))+
 form('guideAsk',select('intent',t('Explain|వివరించండి|समझाएँ'),[['how',t('How to apply|దరఖాస్తు|आवेदन')],['learn',t('How to prepare|సాధన|तैयारी')]],'how')+(callReady?input('question',t('Question for Sarvam · no personal details|ప్రశ్న మాత్రమే|बिना निजी जानकारी के प्रश्न'),'','maxlength="210"'):''),t('Explain to me|వివరించండి|समझाएँ'),'stack')+
 '<p id="response">'+e(guideResponse)+'</p>'+btn('listenGuide',icon('voice')+t('Listen|వినండి|सुनें')))
}
async function guideAsk(){
 $('question')?.blur()
 let question=val('question')||$('intent').selectedOptions[0].textContent
 guideResponse=t(paths[guideTopic][val('intent')])
 if(aiMode()==='allow')try{if(!me?.signedIn)return gate('lesson');guideResponse=(await askAI('assist',{topic:guideTopic,lang:langCodes[lang],question})).answer}catch{guideResponse=t('Built-in guide · |స్థానిక సహాయం • |स्थानीय मदद • ')+guideResponse}
 if($('response')){
  $('response').textContent=guideResponse
  $('response').scrollIntoView({block:'nearest',behavior:'instant'})
 }
}
