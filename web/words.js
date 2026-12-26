// Each row is English | Telugu | Hindi. Keep keys in sync when adding a locale.
const copy = {};
for (const line of `
home|Home|హోమ్|होम
sampleFlag|Demo|నమూనా|डेमो
location|Wanaparthy, Telangana|వనపర్తి, తెలంగాణ|वनपर्थी, तेलंगाना
hero|What do you need tomorrow?|రేపు మీకు ఏం కావాలి?|कल आपको क्या चाहिए?
intro|Choose a service or tell us in your language. You can check the price before you decide.|సేవ ఎంచుకోండి లేదా మీ భాషలో చెప్పండి. ధర తెలుసుకున్న తర్వాత నిర్ణయించుకోండి.|सेवा चुनें या अपनी भाषा में बोलें। दाम जानकर ही फ़ैसला करें।
heroOffer|Hear the price before you agree.|ధర విన్నాకే ఒప్పుకోండి.|दाम सुनकर ही हामी भरें।
offerIntro|Check who’s coming, when they’ll arrive and what you’ll pay. You decide whether to book.|ఎవరు వస్తారు, ఎప్పుడు వస్తారు, ఎంత చెల్లించాలో చూసి బుక్ చేయండి.|कौन आएगा, कब आएगा और कितना देना होगा, देख कर बुक करें।
track|Your service, step by step.|మీ బుకింగ్ వివరాలు|आपकी बुकिंग की जानकारी
trackInfo|You can review every change. If a provider cancels, you choose whether to accept the new offer.|ప్రతి మార్పును చూడండి. ఎవరైనా రద్దు చేస్తే కొత్త ధరను అంగీకరించాలా వద్దా అనేది మీ నిర్ణయం.|हर बदलाव देखें। कोई रद्द करे तो नया प्रस्ताव स्वीकार करना आपका फ़ैसला है।
demo|Demo only · Sample providers and prices|నమూనా మాత్రమే · నిజమైన బుకింగ్ కాదు|सिर्फ़ डेमो · सभी नाम और दाम काल्पनिक हैं
history|My requests|నా అభ్యర్థనలు|मेरी बुकिंग
title|Choose a service|సేవ ఎంచుకోండి|सेवा चुनें
tractor|Tractor|ట్రాక్టర్|ट्रैक्टर
workers|Farm workers|వ్యవసాయ కూలీలు|खेत मज़दूर
harvester|Harvester|కోత యంత్రం|हार्वेस्टर
tailor|School uniforms|స్కూల్ యూనిఫారాలు|स्कूल यूनिफ़ॉर्म
acre|Acres|ఎకరాలు|एकड़
people|Workers|కూలీలు|मज़दूर
items|Uniforms|యూనిఫారాలు|यूनिफ़ॉर्म
less|One less|ఒకటి తగ్గించండి|एक घटाएँ
more|One more|ఒకటి పెంచండి|एक बढ़ाएँ
day|Date|తేదీ|तारीख़
time|Start time|ప్రారంభ సమయం|शुरू होने का समय
am|AM|ఉదయం|सुबह
check|See price|ధర చూడండి|दाम देखें
speak|Speak or type|చెప్పండి లేదా టైప్ చేయండి|बोलें या लिखें
privacy|A short recording goes to Sarvam for transcription. Send the text separately to fill the form. Leave out personal details.|మీ మాటలను అక్షరాలుగా మార్చడానికి ఆడియో సర్వమ్‌కు వెళ్తుంది. ఫారం నింపడానికి వాక్యాన్ని వేరుగా పంపండి. వ్యక్తిగత వివరాలు చెప్పవద్దు.|आवाज़ से लिखने के लिए रिकॉर्डिंग सर्वम को जाएगी। फ़ॉर्म भरने के लिए लिखी बात अलग से भेजें। निजी जानकारी न दें।
mic|Speak for up to 20 seconds|మాట్లాడండి (20 సెకన్లు)|बोलें (20 सेकंड तक)
stop|Stop and transcribe|ఆపి మాటలను రాయించండి|रोकें और लिखें
example|I need a tractor for 3 acres tomorrow at 7 AM.|రేపు ఉదయం 7 గంటలకు 3 ఎకరాలకు ట్రాక్టర్ కావాలి.|कल सुबह 7 बजे 3 एकड़ के लिए ट्रैक्टर चाहिए।
fill|Fill in details with Sarvam|సర్వమ్‌తో వివరాలు నింపండి|सर्वम से जानकारी भरें
reviewDraft|Review every field before searching. Choose the day and time if missing.|అన్ని వివరాలను సరిచూసి తేదీ, సమయం ఎంచుకోండి.|सभी जानकारी जाँचें और तारीख़ व समय चुनें।
choose|Select|ఎంచుకోండి|चुनें
offered|Your quote|మీ ధర వివరాలు|आपके लिए दाम
replacement|Replacement offer|ప్రత్యామ్నాయ సేవ|दूसरा प्रस्ताव
changed|Provider cancelled. Previous time and price|సేవ రద్దయింది. పాత సమయం, ధర|पहले वाले ने रद्द किया। पुराना समय और दाम
confirmed|Booking confirmed|బుకింగ్ ఖరారైంది|बुकिंग पक्की हुई
started|Work started|పని మొదలైంది|काम शुरू हुआ
review|Is the work finished?|పని పూర్తయిందా?|काम पूरा हुआ?
completed|Work verified|పని పూర్తయింది|काम पूरा हुआ
disputed|Issue saved for review|సమస్య నమోదైంది|शिकायत दर्ज हुई
escalated|No provider available|ప్రస్తుతం ఎవరూ అందుబాటులో లేరు|अभी कोई उपलब्ध नहीं है
cancelled|Request cancelled|రద్దయింది|अनुरोध रद्द हुआ
queue|Saved locally for follow-up. Nobody has been contacted. You can try another time.|వివరాలు ఇక్కడ భద్రపరిచాం. ఎవరినీ సంప్రదించలేదు. మరో సమయాన్ని ప్రయత్నించండి.|जानकारी यहाँ सहेजी गई। किसी से संपर्क नहीं हुआ है। दूसरा समय आज़मा सकते हैं।
t1|Ravi · Tractor|రవి · ట్రాక్టర్|रवि · ट्रैक्टर
t2|Latha · Tractor|లత · ట్రాక్టర్|लता · ट्रैक्टर
h1|Srinivas · Harvester|శ్రీనివాస్ · కోత యంత్రం|श्रीनिवास · हार्वेस्टर
h2|Madhu · Harvester|మధు · కోత యంత్రం|मधु · हार्वेस्टर
w1|Lakshmi’s group|లక్ష్మి బృందం|लक्ष्मी की टोली
w2|Anil’s group|అనిల్ బృందం|अनिल की टोली
s1|Sita Tailors|సీత టైలర్స్|सीता टेलर्स
s2|Rani Tailors|రాణి టైలర్స్|रानी टेलर्स
jobs|jobs completed|పనులు పూర్తి|काम पूरे
sample|Sample record|నమూనా చరిత్ర|नमूना रिकॉर्ड
amount|Total price|మొత్తం ధర|कुल दाम
termsTractor|Ploughing · fuel included|దున్నడం · డీజిల్‌తో సహా|जुताई · डीज़ल सहित
termsHarvester|Harvesting · fuel included|పంట కోత · డీజిల్‌తో సహా|कटाई · डीज़ल सहित
termsWorkers|One 8-hour shift per person|ఒక్కొక్కరికి 8 గంటల పని|हर मज़दूर के लिए 8 घंटे
termsTailor|Measurement visit · stitching only, bring fabric|కొలతలు తీసుకునే సమయం · కుట్టు కూలీ మాత్రమే, బట్ట మీది|नाप लेने का समय · सिर्फ़ सिलाई, कपड़ा आप दें
listen|Hear this quote|ధర వినండి|दाम सुनें
waiting|Connecting to Sarvam…|సర్వమ్‌కు కనెక్ట్ అవుతోంది…|सर्वम से जुड़ रहे हैं…
playing|Reading your quote|ధర వివరాలు వినండి|दाम सुन रहे हैं
spoken|Listen again|మళ్లీ వినండి|फिर सुनें
approve|Confirm for|ఖరారు చేయండి|पक्का करें
valid|Price valid for 15 minutes|ధర 15 నిమిషాలు చెల్లుతుంది|दाम 15 मिनट के लिए मान्य है
timeline|Booking history|బుకింగ్ చరిత్ర|बुकिंग का इतिहास
request|Request saved|అభ్యర్థన నమోదైంది|अनुरोध दर्ज हुआ
offer|Sample provider agreed|నమూనా సేవాదారు అంగీకరించారు|डेमो में सेवा देने वाला राज़ी हुआ
confirm|Price accepted|ధర అంగీకరించారు|दाम स्वीकार हुआ
withdraw|Simulate provider cancellation|సేవాదారు రద్దు చేసినట్లు చూపండి|सेवा देने वाले का रद्द करना दिखाएँ
withdrew|Provider cancelled|సేవాదారు రద్దు చేశారు|सेवा देने वाले ने रद्द किया
start|Simulate work starting|పని మొదలైనట్లు చూపండి|काम शुरू होना दिखाएँ
finish|Simulate work ending|పని ముగిసినట్లు చూపండి|काम खत्म होना दिखाएँ
verify|Yes, work is complete|అవును, పని పూర్తయింది|हाँ, काम पूरा हुआ
dispute|Report a problem|సమస్య తెలపండి|शिकायत करें
cancel|Cancel request|రద్దు చేయండి|अनुरोध रद्द करें
cancelAsk|Cancel this request?|ఈ అభ్యర్థనను రద్దు చేయాలా?|यह अनुरोध रद्द करें?
another|New request|కొత్త అభ్యర్థన|नया अनुरोध
empty|Your requests will appear here.|మీ అభ్యర్థనలు ఇక్కడ కనిపిస్తాయి.|आपके अनुरोध यहाँ दिखेंगे।
offline|Local mode · Choose a service below. Voice needs a Sarvam key.|స్థానిక మోడ్ · కింద సేవను ఎంచుకోండి. వాయిస్‌కి సర్వమ్ కీ కావాలి.|लोकल मोड · नीचे सेवा चुनें। आवाज़ के लिए सर्वम की कुंजी चाहिए।
no_key|Voice needs SARVAM_API_KEY. Use the form or restart with your key.|వాయిస్ కోసం SARVAM_API_KEY అవసరం. ఫారాన్ని వాడండి.|आवाज़ के लिए SARVAM_API_KEY ज़रूरी है। फ़ॉर्म इस्तेमाल करें।
micError|Allow microphone access, or type instead.|మైక్‌కు అనుమతి ఇవ్వండి లేదా టైప్ చేయండి.|माइक की अनुमति दें या लिखें।
invalid|Check the quantity, date and time.|సంఖ్య, తేదీ, సమయం సరిచూడండి.|संख्या, तारीख़ और समय जाँचें।
unclear|Please select the service and quantity manually.|సేవ, సంఖ్య మీరే ఎంచుకోండి.|सेवा और संख्या ख़ुद चुनें।
expired|Quote expired. Start a new request.|ధర గడువు ముగిసింది. మళ్లీ ప్రయత్నించండి.|समय निकल गया। फिर से अनुरोध करें।
busy|Already reserved. Request a new quote.|ఇప్పటికే బుక్ అయింది. కొత్త ధర కోరండి.|बुक हो चुका है। नया प्रस्ताव लें।
stale|This changed. Open My requests to refresh.|వివరాలు మారాయి. నా అభ్యర్థనలు చూడండి.|बदलाव हुआ है। मेरी बुकिंग देखें।
auth|Sarvam rejected the key. Check it locally.|సర్వమ్ కీని సరిచూడండి.|सर्वम की कुंजी जाँचें।
quota|Sarvam limit reached. Try again later.|సర్వమ్ పరిమితి దాటింది. తరువాత ప్రయత్నించండి.|सर्वम की सीमा पूरी हुई। बाद में कोशिश करें।
unavailable|Connection failed. Check My requests before retrying.|కనెక్షన్ విఫలమైంది. మళ్లీ ప్రయత్నించే ముందు నా అభ్యర్థనలు చూడండి.|कनेक्शन नहीं हुआ। फिर कोशिश करने से पहले मेरी बुकिंग देखें।
`.trim().split('\n')){
  const [key,...translations]=line.split('|');
  copy[key]=translations;
}
