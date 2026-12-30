/* Portfolio motion controller — no dependencies, accessible and low overhead */
(()=>{'use strict';
 const reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const fine=window.matchMedia('(hover:hover) and (pointer:fine)').matches;
 const header=document.querySelector('#portfolio-header,.nav');
 if(header){
  let queued=false;
  const updateHeader=()=>{header.classList.toggle('is-scrolled',window.scrollY>24);queued=false};
  updateHeader();
  window.addEventListener('scroll',()=>{if(!queued){requestAnimationFrame(updateHeader);queued=true}},{passive:true});
 }
 const revealTargets=[...document.querySelectorAll('main section,main .section-head,main .card,main .timeline-item,main .ai-lab-card,main .connect-form,main .java-js-ribbon,main .cinema-reel')];
 revealTargets.forEach((el,index)=>{
  if(el.classList.contains('reveal-motion'))return;
  el.classList.add('reveal-motion');
  const parent=el.parentElement;
  const siblings=parent?[...parent.children].filter(node=>node.matches(' .card, .timeline-item, .ai-lab-card, .java-js-ribbon > *, .cinema-reel')||node.classList.contains('card')||node.classList.contains('timeline-item')||node.classList.contains('ai-lab-card')):[];
  const siblingIndex=siblings.indexOf(el);
  if(siblingIndex>=0)el.style.setProperty('--motion-delay',Math.min(siblingIndex*75,375)+'ms');
  if(el.matches('.section-head'))el.classList.add('from-left');
 });
 if(reduce||!('IntersectionObserver'in window)){revealTargets.forEach(el=>el.classList.add('is-visible'))}
 else{
  const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('is-visible');observer.unobserve(entry.target)}
  }),{threshold:.08,rootMargin:'0px 0px -36px 0px'});
  revealTargets.forEach(el=>observer.observe(el));
 }
 const navLinks=[...document.querySelectorAll('#portfolio-header a[href^="#"],.links a[href^="#"]')];
 const sectionLinks=navLinks.map(link=>({link,target:document.querySelector(link.getAttribute('href'))})).filter(x=>x.target);
 if('IntersectionObserver'in window&&sectionLinks.length){
  const activeObserver=new IntersectionObserver(entries=>{
   entries.forEach(entry=>{if(entry.isIntersecting){sectionLinks.forEach(({link,target})=>{const active=target===entry.target;link.classList.toggle('is-current',active);if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current')})}});
  },{rootMargin:'-24% 0px -62% 0px',threshold:0});
  sectionLinks.forEach(({target})=>activeObserver.observe(target));
 }
 if(!document.getElementById('motion-back-top')){
  const back=document.createElement('button');back.id='motion-back-top';back.type='button';back.setAttribute('aria-label','Back to top');back.title='Back to top';back.innerHTML='↑';document.body.appendChild(back);
  back.addEventListener('click',()=>window.scrollTo({top:0,behavior:reduce?'auto':'smooth'}));
  let queued=false;const update=()=>{back.classList.toggle('is-visible',window.scrollY>520);queued=false};
  update();window.addEventListener('scroll',()=>{if(!queued){requestAnimationFrame(update);queued=true}},{passive:true});
 }
 if(fine&&!reduce){
  document.querySelectorAll('main .card,main .ai-lab-card,main .connect-form').forEach(el=>{
   el.addEventListener('pointermove',event=>{const r=el.getBoundingClientRect();el.style.setProperty('--motion-x',(event.clientX-r.left)+'px');el.style.setProperty('--motion-y',(event.clientY-r.top)+'px')},{passive:true});
  });
 }


 /* Add a restrained ambient visual field and a real reading-progress indicator. */
 if(!document.getElementById('motion-ambient')){
  const ambient=document.createElement('div');ambient.id='motion-ambient';ambient.setAttribute('aria-hidden','true');
  ambient.innerHTML='<span class="ambient-grain"></span><span class="ambient-line"></span>';
  document.body.prepend(ambient);
 }
 if(!document.getElementById('immersive-progress')){
  const progress=document.createElement('div');progress.id='immersive-progress';progress.setAttribute('aria-hidden','true');
  progress.innerHTML='<span></span>';document.body.appendChild(progress);
 }
 let framePending=false;
 const paintScroll=()=>{
  const root=document.documentElement;
  const max=root.scrollHeight-window.innerHeight;
  root.style.setProperty('--scroll-progress',(max>0?(window.scrollY/max)*100:0)+'%');
  framePending=false;
 };
 paintScroll();
 window.addEventListener('scroll',()=>{if(!framePending){requestAnimationFrame(paintScroll);framePending=true}},{passive:true});
 if(fine&&!reduce){
  let pointerPending=false,lastPointer=null;
  window.addEventListener('pointermove',event=>{
   lastPointer=event;
   if(!pointerPending){requestAnimationFrame(()=>{
    if(lastPointer){document.documentElement.style.setProperty('--pointer-x',lastPointer.clientX+'px');document.documentElement.style.setProperty('--pointer-y',lastPointer.clientY+'px')}
    pointerPending=false;
   });pointerPending=true}
  },{passive:true});
 }
 /* Stagger grouped tiles for a more deliberate cinematic reveal. */
 document.querySelectorAll('main .grid,main .chips,main .java-js-ribbon').forEach(group=>{
  [...group.children].forEach((item,index)=>item.style.setProperty('--motion-delay',Math.min(index*95,475)+'ms'));
 });
 document.documentElement.classList.add('motion-enhanced');
})();

