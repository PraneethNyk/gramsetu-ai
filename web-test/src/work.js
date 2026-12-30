// A team member never gets an account session or the customer's contact data.
Object.assign(errors,{
 workerName:'Use a name without numbers or contact details.|నంబర్లు లేని పేరు వాడండి.|सिर्फ़ नाम लिखें, नंबर नहीं।',
 sameWorker:'Choose someone else for the second service.|రెండో సేవకు మరొకరిని ఎంచుకోండి.|दूसरी सेवा के लिए किसी और को चुनें।',
 assignment:'Wait for the customer to approve this worker.|కస్టమర్ ఆమోదం కోసం వేచి ఉండండి.|ग्राहक की मंज़ूरी का इंतज़ार करें।',
 wrongCode:'That code does not match this service. Check the six digits.|ఈ సేవ కోడ్ సరిపోలలేదు. ఆరు అంకెలు చూడండి.|इस सेवा का कोड मेल नहीं खाता। छह अंक जाँचें।',
 expiredCode:'Ask the customer for a new completion code.|కొత్త పని పూర్తి కోడ్ అడగండి.|ग्राहक से नया काम पूरा होने का कोड माँगें।'
})
const assignLabels={
 pending:'Waiting for customer approval|కస్టమర్ అనుమతి కోసం వేచి ఉంది|ग्राहक की मंज़ूरी बाकी है',
 accepted:'Approved by customer|కస్టమర్ అంగీకరించారు|ग्राहक ने मंज़ूरी दी',
 declined:'Customer declined this worker|కస్టమర్ ఈ వ్యక్తిని వద్దన్నారు|ग्राहक ने इस व्यक्ति को मना किया'
}
function assignmentUI(j){
 const person=j.assignment,canChange=j.state==='confirmed'
 if(!person&&(!provider||!canChange))return ''
 let content=h(t('Who will come?|ఎవరు వస్తారు?|कौन आएगा?'))+
  hint(sname(j.service)+' · '+e(j.name))
 if(person){
  content+='<strong class="workerName">'+e(person.name)+'</strong>'+tag(t(assignLabels[person.status]))
  if(customer&&canChange&&person.status==='pending'){
   content+=hint(t('The provider remains responsible. Accept only if you agree to this person doing the work.|బాధ్యత సేవాదారుదే. ఈ వ్యక్తి పని చేయడం మీకు ఇష్టమైతేనే అంగీకరించండి.|ज़िम्मेदारी प्रदाता की है। इसी व्यक्ति से काम करवाना हो तभी मंज़ूरी दें।'))+
    btn('workerChoice',t('Approve worker|అంగీకరించండి|मंज़ूर करें'),'primary full','yes')+
    btn('workerChoice',t('Ask for someone else|వేరే వ్యక్తిని అడగండి|किसी और को भेजें'),'full','no')
  }
 }
 if(provider&&canChange){
  if(person)content+=btn('selfAssign',t('I will do this work|ఈ పని నేనే చేస్తాను|यह काम मैं करूँगा'),'full')
  content+='<details><summary>'+t(person?'Change team member|వ్యక్తిని మార్చండి|दूसरा सदस्य चुनें':'Send a team member|మరొకరిని పంపండి|टीम के सदस्य को भेजें')+'</summary>'+
   form('assign',input('workerName',t('First name|పేరు|पहला नाम'),'','required minlength="2" maxlength="40" autocomplete="off"')+
    check('workerConsent',t('They agreed and can do this work. I remain responsible.|వారు అంగీకరించారు, పని చేయగలరు. బాధ్యత నాదే.|उनकी सहमति है और वे काम कर सकते हैं। ज़िम्मेदारी मेरी है।'),false,'required')+
    hint(t('Wait for approval before leaving. This applies to this service only.|బయలుదేరే ముందు అనుమతి కోసం ఆగండి. ఈ సేవకు మాత్రమే.|निकलने से पहले मंज़ूरी लें। यह केवल इस सेवा के लिए है।')),
    t('Ask customer to approve|కస్టమర్ అనుమతి అడగండి|ग्राहक से मंज़ूरी माँगें'),'stack')+'</details>'
 }
 return box(content,'box assignment')
}
function durationText(ms){
 const seconds=Math.max(0,Math.floor(ms/1000)),minutes=Math.floor(seconds/60),hours=Math.floor(minutes/60)
 return [hours?hours+' '+t('hr|గం|घं'):'',minutes?minutes%60+' '+t('min|నిమి|मि'):'',seconds%60+' '+t('sec|సె|से')].filter(Boolean).join(' ')
}
function workTime(j){
 if(!j.startedAt)return ''
 const when=at=>new Date(at).toLocaleTimeString(locale(),{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'})
 return box(h(t(j.finishedAt?'Time taken|పని చేసిన సమయం|काम में लगा समय':'Time on site|పని సమయం|काम का समय'))+
  '<strong id="elapsedWork">'+durationText((j.finishedAt||Date.now())-j.startedAt)+'</strong>'+
  hint(when(j.startedAt)+(j.finishedAt?' – '+when(j.finishedAt):'')+' IST')+
  (j.verifiedAt?tag('✓ '+t('Completion verified|పూర్తయినట్లు నిర్ధారణ|काम की पुष्टि हुई')):''),'box workTime')
}
const codeTitle='Completion code|పని పూర్తి కోడ్|काम पूरा होने का कोड'
function timeLeft(j){
 const seconds=Math.max(0,Math.ceil((j.codeUntil-Date.now())/1000))
 return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
}
function verificationUI(j){
 if(j.state!=='review'||admin)return ''
 const valid=j.codeUntil>Date.now()
 let content=h(t(codeTitle))+hint(sname(j.service)+' · '+e(j.id))
 if(customer){
  if(valid&&j.completionCode){
   content+='<output class="workCode" dir="ltr" aria-label="'+t(codeTitle)+'">'+e(j.completionCode)+'</output>'+
    hint(t('Show this code only to the provider for this service. Never share a bank OTP.|ఈ సేవకు ఈ కోడ్ మాత్రమే చూపండి. బ్యాంకు OTP ఎప్పుడూ ఇవ్వకండి.|सिर्फ़ इस सेवा का कोड प्रदाता को दिखाएँ। बैंक का ओटीपी कभी न दें।'))+
    btn('revokeCode',t('Withdraw code|కోడ్ రద్దు|कोड रद्द करें'),'full')
  }else{
   content+=hint(t('After checking the work, show the code to the provider. This confirms completion only. Pay separately.|పని తనిఖీ చేసి కోడ్ చూపండి. ఇది పని నిర్ధారణ మాత్రమే. డబ్బు వేరుగా చెల్లించండి.|काम जाँचकर प्रदाता को कोड दिखाएँ। इससे सिर्फ़ काम पूरा होने की पुष्टि होगी। भुगतान अलग से करें।'))+
    form('issueCode',check('inspected',t('I checked this work and accept it|పని తనిఖీ చేశాను, అంగీకరిస్తున్నాను|मैंने काम जाँच लिया और स्वीकार करता हूँ'),false,'required'),
     t('Show completion code|కోడ్ చూపండి|कोड दिखाएँ'),'stack')
  }
 }else if(valid){
  content+=form('verifyCode',input('workOtp',t('Six digits from the customer|కస్టమర్ చూపించే ఆరు అంకెలు|ग्राहक के छह अंक'),'','required inputmode="numeric" autocomplete="off" minlength="6" maxlength="6" dir="ltr"')+
   '<div id="codeError" role="alert"></div>',t('Verify completion|పని నిర్ధారించండి|काम पूरा होने की पुष्टि करें'),'stack')
 }else content+=hint(t('The customer can show a code after checking the work.|పని తనిఖీ చేశాక కస్టమర్ కోడ్ చూపగలరు.|ग्राहक काम जाँचने के बाद कोड दिखा सकते हैं।'))
 if(valid)content+='<small>'+t('Time left|మిగిలిన సమయం|समय बाकी')+' <b id="codeClock" dir="ltr">'+timeLeft(j)+'</b></small>'
 return box(content,'box completion')
}
async function checkCompletion(){
 const code=GS.digits(val('workOtp'))
 try{await updateJob('verifyCode',{code})}catch(err){
  if(!['wrongCode','expiredCode'].includes(err.message))throw err
  pendingMove=null
  if(err.message==='expiredCode'){await api('sync');render();return toast(t(errors.expiredCode))}
  if($('workOtp')){
   $('codeError').textContent=t(errors.wrongCode)
   $('workOtp').value='';$('workOtp').setAttribute('aria-invalid','true');$('workOtp').focus()
  }
 }
}
function tickWork(){
 if(screen!=='job'||document.hidden||!d)return
 const j=job(current)
 if(!j)return
 if($('elapsedWork')&&!j.finishedAt)$('elapsedWork').textContent=durationText(Date.now()-j.startedAt)
 if($('codeClock')){
  if(!j.completionCode&&customer||!(j.codeUntil>Date.now())||j.state!=='review'){
   const panel=document.querySelector('.completion')
   if(panel)panel.outerHTML=verificationUI(j)
  }else $('codeClock').textContent=timeLeft(j)
 }
}
setInterval(tickWork,1000)
