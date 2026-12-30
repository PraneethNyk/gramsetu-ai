let bigText=get('bigText',false)
function easeSettings(){
 const on=t('On|ఆన్|चालू'),off=t('Off|ఆఫ్|बंद')
 return box(h(t('Display and calls|అక్షరాలు, కాల్స్|स्क्रीन और कॉल'))+
  btn('textMode','Aa '+t('Larger text|పెద్ద అక్షరాలు|बड़े अक्षर')+' · '+(bigText?on:off),'full')+
  (admin?'':btn('soundMode',icon('call')+t('Ringtone|రింగ్‌టోన్|रिंगटोन')+' · '+(audible?on:off),'full')+
   btn('testRing',t('Turn on and test sound|శబ్దం ఆన్ చేసి వినండి|आवाज़ चालू करके सुनें'),'full')+
   hint(t('Keep this page open. Tap once after opening it to enable sound. Calls use the internet.|ఈ పేజీ తెరిచి ఉంచండి. శబ్దం కోసం ఒకసారి తాకండి. కాల్స్‌కు ఇంటర్నెట్ అవసరం.|यह पेज खुला रखें। आवाज़ के लिए एक बार टैप करें। कॉल इंटरनेट से आती हैं।'))),'box ease')
}
function progressUI(page){
 const stages=['detail','cart','checkout','review'],i=stages.indexOf(page)
 if(!customer||i<0||replacing||(!cart.length&&i>0))return ''
 const labels=['Service|సేవ|सेवा','Cart|కార్ట్|कार्ट','Details|వివరాలు|विवरण','Review|సమీక్ష|जाँच']
 return '<ol class="steps">'+labels.map((x,n)=>'<li '+(n===i?'aria-current="step"':n<i?'class="done"':'')+'><span>'+(n<i?'✓':n+1)+'</span>'+t(x)+'</li>').join('')+'</ol>'
}
function improveControls(page){
 document.documentElement.classList.toggle('bigText',bigText)
 document.body.dataset.role=ROLE
 const main=document.querySelector('main')
 main.dataset.page=page
 const names={drop:'Remove service|సేవ తొలగించు|सेवा हटाएँ',back:T('back'),mic:'Speak|మాట్లాడండి|बोलें'}
 main.querySelectorAll('[data-act]').forEach(b=>{
  const k=b.dataset.act,x=b.dataset.arg
  if(k==='qty')b.setAttribute('aria-label',t(x==='1'?'Increase quantity|పరిమాణం పెంచు|मात्रा बढ़ाएँ':'Decrease quantity|పరిమాణం తగ్గించు|मात्रा घटाएँ'))
  if(names[k])b.setAttribute('aria-label',t(names[k])+(k==='drop'&&cart[x]?' '+sname(cart[x].service):''))
  if(['date','hour','provider'].includes(k))b.setAttribute('aria-pressed',String(b.classList.contains('on')))
  if(k==='textMode'||k==='soundMode')b.setAttribute('aria-pressed',String(k==='textMode'?bigText:audible))
 })
 document.querySelector('.bar .sel')?.setAttribute('aria-current','page')
 document.querySelectorAll('button svg,header svg').forEach(svg=>svg.setAttribute('aria-hidden','true'))
 const headline=main.querySelector('h1')
 document.title=(headline?headline.textContent+' · ':'')+'GramSetu AI'
}
// Give pointer and keyboard actions immediate, non-blocking feedback, even
// when a navigation replaces the original element on the next paint.
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button,summary,.btn')
 if(!b||b.disabled||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const pos=b.getBoundingClientRect(),mark=document.createElement('i')
 mark.className='tapEcho';mark.setAttribute('aria-hidden','true')
 mark.style.left=(ev.detail?ev.clientX:pos.left+pos.width/2)+'px'
 mark.style.top=(ev.detail?ev.clientY:pos.top+pos.height/2)+'px'
 document.body.appendChild(mark);setTimeout(()=>mark.remove(),340)
},true)
