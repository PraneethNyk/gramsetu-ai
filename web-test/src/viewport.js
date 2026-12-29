// Some mobile browsers resize the page, others only the visible viewport.
// Leave manual scrolling alone and reveal the active control after resize.
;(()=>{
 const root=document.documentElement,vv=window.visualViewport
 const field=()=>{
  const el=document.activeElement
  return el?.matches('textarea,input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=range],[type=file])')?el:null
 }
 let full=innerHeight,width=innerWidth,frame,settled
 function update(reveal){
  const el=field(),top=vv?.offsetTop||0,height=vv?.height||innerHeight
  if(Math.abs(innerWidth-width)>70){width=innerWidth;full=innerHeight}
  if(!el)full=innerHeight
  // Android can pan the visual viewport up to the end of the page. Its
  // height still shrinks even when there is no covered space below it.
  const hidden=Math.max(0,innerHeight-top-height)
  const open=!!el&&(full-innerHeight>75||(innerHeight-height>75&&(vv?.scale||1)<=1.01))
  root.classList.toggle('typing',open)
  root.style.setProperty('--covered',open?Math.ceil(hidden)+'px':'0px')
  root.style.setProperty('--usable',Math.floor(height)+'px')
  if(!el||!reveal)return
  const area=el.getBoundingClientRect()
  const action=el.form?.querySelector('button.primary')?.getBoundingClientRect()
  let bottom=area.bottom
  // Keep the next action visible if it fits comfortably next to the field.
  if(action&&action.top>=bottom&&action.bottom-area.top<height-46)bottom=action.bottom
  const extra=open?14:(document.querySelector('.bar')?.offsetHeight||0)+14
  const dy=area.top<top+14?area.top-top-14:
   Math.min(area.top-top-14,Math.max(0,bottom-(top+height-extra)))
  if(Math.abs(dy)>1)window.scrollBy({top:dy,behavior:'instant'})
 }
 function fit(){
  cancelAnimationFrame(frame);clearTimeout(settled)
  const start=scrollY
  let positioned=start
  frame=requestAnimationFrame(()=>{update(scrollY===start);positioned=scrollY})
  // A delayed keyboard correction must not drag a user back to the input
  // after they scrolled to the next control.
  settled=setTimeout(()=>update(scrollY===positioned),260)
 }
 document.addEventListener('focusin',fit)
 document.addEventListener('focusout',fit)
 window.addEventListener('resize',fit)
 vv?.addEventListener('resize',fit)
 vv?.addEventListener('scroll',()=>{if(field())update(false)},{passive:true})
 update(false)
})()
