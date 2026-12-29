// The admin site is not an authorized Google origin. The dedicated customer
// page verifies the owner and never receives or creates an admin session.
const ownerRecovery=customer&&new URLSearchParams(location.search).get('recover')==='owner'
const recoveryUrl='https://gramsetu-ai-customer-pilot.onrender.com/?recover=owner'
let resetTicket='',passwordSaved=false
function recoveryUI(){
 const heading=title(t('Reset admin password|అడ్మిన్ పాస్‌వర్డ్ మార్చండి|एडमिन पासवर्ड बदलें'))
 const back=anchor(endpoint+'/',t('Open Admin|అడ్మిన్ తెరవండి|एडमिन खोलें'),'btn full')
 const notice='<p role="status" id="authNote">'+e(authNote)+'</p>'
 if(passwordSaved)return box(heading+hint(t('Password updated. Use your owner email and new password in Admin.|పాస్‌వర్డ్ మారింది. అడ్మిన్‌లో మీ ఈమెయిల్, కొత్త పాస్‌వర్డ్ వాడండి.|पासवर्ड बदल गया। एडमिन में मालिक का ईमेल और नया पासवर्ड डालें।'))+back,'box authSheet')
 if(resetTicket)return box(heading+hint(t('Owner verified. Choose a new password within five minutes. Saving signs out all admin sessions for this account.|ఐదు నిమిషాల్లో కొత్త పాస్‌వర్డ్ పెట్టండి. ఈ ఖాతా అడ్మిన్ సెషన్లు ముగుస్తాయి.|पाँच मिनट में नया पासवर्ड चुनें। इस खाते के सभी एडमिन सत्र बंद होंगे।'))+
 form('resetOwner',input('newPassword',t('New password · 12 or more characters|కొత్త పాస్‌వర్డ్ · కనీసం 12 అక్షరాలు|नया पासवर्ड · कम से कम 12 अक्षर'),'','type="password" autocomplete="new-password" minlength="12" maxlength="160" required')+
 input('repeatPassword',t('Repeat new password|మరోసారి ఇవ్వండి|नया पासवर्ड फिर डालें'),'','type="password" autocomplete="new-password" minlength="12" maxlength="160" required')+notice,
 t('Save admin password|సేవ్ చేయండి|पासवर्ड सेव करें'),'stack')+back,'box authSheet')
 return box(heading+hint(t('Verify the Google account registered as owner. Your customer sign-in stays separate.|నమోదైన యజమాని Google ఖాతా ఎంచుకోండి.|मालिक का पंजीकृत Google खाता चुनें।'))+notice+
 (challenge?.client?'<div id="googleBtn"></div>':challenge?hint(t('Google sign-in is not configured.|Google సైన్ ఇన్ అమర్చలేదు.|Google साइन इन सेट नहीं है।')):'')+
 btn('retryLogin',T('refresh'),'flat full')+back,'box authSheet')
}
async function checkOwner(credential){
 showAuthNote(t('Checking owner account…|యజమాని ఖాతా తనిఖీ…|मालिक का खाता जाँच रहे हैं…'))
 try{
  const r=await wire('signin',{method:'checkOwner',credential,challenge:challenge?.challenge})
  if(!r.pending)throw Error('credentials')
  challenge=null;authNote='';resetTicket=r.pending;render()
 }catch(err){
  await retryLogin(t(err.message==='credentials'?
   'Choose the registered owner’s Google account and try again.|నమోదైన యజమాని Google ఖాతాతో మళ్లీ ప్రయత్నించండి.|मालिक के पंजीकृत Google खाते से फिर कोशिश करें।':
   authError[err.message]||authError.googleFailed))
 }
}
async function saveOwnerPassword(){
 if(!ownerRecovery||!resetTicket)return
 const next=$('newPassword').value
 if(next!==$('repeatPassword').value)return showAuthNote(t('Passwords do not match.|పాస్‌వర్డ్‌లు ఒకేలా లేవు.|पासवर्ड मेल नहीं खाते।'))
 try{
  const reply=await wire('signin',{method:'resetOwner',pending:resetTicket,newPassword:next})
  if(!reply.reset)throw Error('profileExpired')
  passwordSaved=true;resetTicket='';authNote='';render()
 }catch(err){
  if(err.message==='longer')return showAuthNote(t(authError.longer))
  resetTicket='';await retryLogin(t(authError[err.message]||authError.profileExpired))
 }
}
