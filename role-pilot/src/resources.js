const courses='https://swayam.gov.in/'
const paths={
 ssc:{name:'SSC • CGL, CHSL, MTS|ఎస్‌ఎస్‌సీ • CGL, CHSL|एसएससी • CGL, CHSL',keys:'ssc government graduate exam mts chsl cgl jobs ఉద్యోగ कर्मचारी',icon:'📝',url:'https://ssc.gov.in/',apply:'https://ssc.gov.in/',study:courses,
 how:'Choose your exam on the SSC notice board. Check the year, qualification and closing date. Sign in or register on SSC, choose Apply and match the exam name. Save the receipt.|SSC నోటీసు బోర్డులో పరీక్ష, సంవత్సరం, అర్హత, చివరి తేదీ చూడండి. నమోదు చేసి సరైన పరీక్షకు దరఖాస్తు చేయండి. రసీదు ఉంచండి.|SSC के नोटिस में परीक्षा, वर्ष, योग्यता और अंतिम तिथि जाँचें। पंजीकरण के बाद सही परीक्षा चुनें और आवेदन की रसीद रखें।',
 learn:'Read the syllabus in the notice. Try ten arithmetic and reasoning questions. Review errors before the next timed set.|ప్రకటనలో సిలబస్ చూడండి. పది గణితం, తార్కిక ప్రశ్నలు సాధన చేసి తప్పులు సరిదిద్దండి.|विज्ञापन का पाठ्यक्रम पढ़ें। गणित और तर्क के दस प्रश्न हल करके गलतियाँ देखें।'},
 upsc:{name:'UPSC • Civil Services|యూపీఎస్సీ • సివిల్స్|यूपीएससी • सिविल सेवा',keys:'upsc civil services ias ips prelims mains government',icon:'🏛️',url:'https://www.upsc.gov.in/examinations/exam-notifications',apply:'https://upsconline.nic.in/',study:'https://www.upsc.gov.in/examinations/previous-question-papers',
 how:'Find the exam name and year under UPSC notifications. Read eligibility and instructions. Complete the profile on the UPSC portal and submit the exam-specific form. Save the acknowledgement.|UPSC ప్రకటనలో పరీక్ష, సంవత్సరం, అర్హత చూడండి. పోర్టల్‌లో ప్రొఫైల్ పూర్తి చేసి పరీక్ష ఫారం పంపండి. రసీదు ఉంచండి.|UPSC अधिसूचना में वर्ष और पात्रता देखें। पोर्टल पर प्रोफ़ाइल पूरी करें, परीक्षा फ़ॉर्म भरें और पावती रखें।',
 learn:'Open the previous papers. Choose one Prelims paper. Solve one section under a timer, then list the topics to revise.|పాత ప్రిలిమ్స్ పేపర్ తీసుకుని సమయం పెట్టి ఒక భాగం రాయండి. మళ్లీ చదవాల్సిన అంశాలు గుర్తించండి.|पुराना प्रारंभिक प्रश्नपत्र खोलें। समय बाँधकर एक भाग हल करें। दोहराने वाले विषय लिखें।'},
 bank:{name:'IBPS • Bank jobs|బ్యాంకు ఉద్యోగాలు|बैंक नौकरियाँ',keys:'ibps bank po clerk regional rural bank banking rrb बैंक బ్యాంకు',icon:'🏦',url:'https://www.ibps.in/',apply:'https://www.ibps.in/',study:courses,
 how:'Choose the IBPS recruitment cycle and role. Read the detailed notice and updates. Use its application link, check your entries and keep the confirmation.|IBPS లో సరైన నియామకం ఎంచుకోండి. ప్రకటన, మార్పులు చదవండి. అందులోని లింక్ ద్వారా దరఖాస్తు చేసి రసీదు ఉంచండి.|IBPS भर्ती चक्र और पद चुनें। सूचना व बदलाव पढ़ें। दिए लिंक से आवेदन करके पुष्टि रखें।',
 learn:'Use the exam pattern in the notice. Practise timed sets in reasoning, numbers and language, and review weak topics.|పరీక్ష విధానం చూడండి. రీజనింగ్, సంఖ్యలు, భాష ప్రశ్నలు సమయం పెట్టి సాధన చేయండి.|परीक्षा का प्रारूप पढ़ें। तर्क, गणित और भाषा का समयबद्ध अभ्यास करें।'},
 rail:{name:'Railways • RRB|రైల్వే ఉద్యోగాలు|रेलवे भर्ती',keys:'railway rrb railway ntpc alp group d jobs रेल రైలు',icon:'🚆',url:'https://www.rrbcdg.gov.in/',apply:'https://www.rrbapply.gov.in/',study:'https://www.rrbcdg.gov.in/',
 how:'Match the CEN number and the Railway Recruitment Board in the original notice. Check corrections, dates and eligibility. Follow the official apply link for that CEN.|ప్రకటనలో CEN నంబర్, బోర్డు చూడండి. మార్పులు, అర్హత చూసి సంబంధిత లింకు ద్వారా దరఖాస్తు చేయండి.|CEN संख्या और भर्ती बोर्ड मिलाएँ। सुधार और पात्रता पढ़कर उसी CEN के लिंक से आवेदन करें।',
 learn:'Find the mock test for the matching recruitment on the board page when available. Compare each mistake against the syllabus.|బోర్డు పేజీలో అందుబాటులో ఉంటే సంబంధిత మాక్ టెస్ట్ రాయండి. తప్పులను సిలబస్‌తో పోల్చండి.|उसी भर्ती का मॉक टेस्ट उपलब्ध हो तो दें। गलतियों को पाठ्यक्रम से मिलाएँ।'},
 local:{name:'Local jobs • NCS|స్థానిక ఉద్యోగాలు|स्थानीय नौकरियाँ',keys:'ncs national career local plumber electrician solar carpenter tailor construction labour skilled helper driver job',icon:'🛠️',url:'https://www.ncs.gov.in/',apply:'https://www.ncs.gov.in/',study:courses,
 how:'Open job search on National Career Service. Filter by district and skill. Review the employer, duties, location and pay. Apply through the portal and save the job ID.|NCS లో జిల్లా, నైపుణ్యం ఎంచుకోండి. యజమాని, పని, జీతం చూసి దరఖాస్తు చేయండి. జాబ్ ఐడీ ఉంచండి.|NCS पर ज़िला और कौशल चुनें। कंपनी, काम और वेतन जाँचें। पोर्टल पर आवेदन करें और जॉब आईडी रखें।',
 learn:'Write down your tools, skills and examples of past work. Practise a short introduction and compare your skills against the listing.|మీ నైపుణ్యాలు, పనుల ఉదాహరణలు రాయండి. పరిచయం సాధన చేయండి.|कौशल और पिछले काम के उदाहरण लिखें। अपना परिचय देने का अभ्यास करें।'},
 school:{name:'School • NCERT & DIKSHA|పాఠశాల చదువు|स्कूल की पढ़ाई',keys:'school ncert diksha tuition study student teacher maths science english class పిల్లలు पढ़ाई',icon:'📚',url:'https://ncert.nic.in/textbook.php',apply:'https://diksha.gov.in/',study:courses,
 how:'Choose the class, subject, language and textbook. Read a chapter. Find a related lesson on DIKSHA. Ask a parent to help with tutor bookings.|తరగతి, విషయం, భాష, పుస్తకం ఎంచుకోండి. ఒక పాఠం చదివి DIKSHA లో వీడియో చూడండి. ట్యూటర్ కోసం తల్లిదండ్రుల సహాయం తీసుకోండి.|कक्षा, विषय और पुस्तक चुनें। एक पाठ पढ़ें और DIKSHA पर उससे जुड़ा पाठ देखें। शिक्षक के लिए माता-पिता की मदद लें।',
 learn:'Solve three textbook questions and explain one answer aloud. Save one question for a teacher.|మూడు ప్రశ్నలకు సమాధానాలు రాయండి. ఒకటి చెప్పండి. ఒక సందేహం టీచరును అడగండి.|तीन प्रश्न हल करें। एक जवाब बोलकर समझाएँ। शिक्षक से एक सवाल पूछें।'}
}
function parsePage(text,base){
 let out=[],seen=new Set(),host=new URL(base).hostname.replace(/^www\./,'')
 for(const row of text.matchAll(/<a\b[^>]*?\bhref\s*=\s*["']([^"'<>]{1,460})["'][^>]*>([\s\S]{0,1200}?)<\/a\s*>/gi)){
  let title=row[2].replace(/<[^>]+>|&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim().slice(0,160)
  if(title.length<5||!/(exam|recruit|vacanc|application|question|paper|notice|notification|CEN|syllab|curricul|course|textbook|student|training|job|CRP|apply|result|class )/i.test(title))continue
  try{
   let url=new URL(row[1].replace(/&amp;/g,'&'),base)
   if(url.protocol!=='https:'||url.username||url.password||url.port||!(url.hostname===host||url.hostname.endsWith('.'+host))||seen.has(url.href)||row[1][0]==='#')continue
   seen.add(url.href);out.push({title,url:url.href});if(out.length>=30)break
  }catch{}
 }
 return out
}
async function lookup(topic,send=fetch){
 if(!Object.hasOwn(paths,topic))throw Error('invalid')
 const p=paths[topic],resp=await send(p.url,{redirect:'error',signal:AbortSignal.timeout(6500),headers:{Accept:'text/html'}})
 if(!resp.ok||Number(resp.headers.get('content-length'))>2600000)throw Error('offline')
 return {at:Date.now(),records:parsePage((await resp.text()).slice(0,1600000),p.url)}
}
if(typeof module!=='undefined')module.exports={paths,lookup,parsePage}
