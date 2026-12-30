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



 /* Replace ambient cursor-following graphics with restrained card depth interaction. */
 if(fine&&!reduce){
  document.querySelectorAll('main .card,main .ai-lab-card,main .connect-form').forEach(el=>{
   el.classList.add('motion-tilt','motion-edge');
   const corner=document.createElement('span');corner.className='motion-corner';corner.setAttribute('aria-hidden','true');el.appendChild(corner);
   el.addEventListener('pointermove',event=>{
    const r=el.getBoundingClientRect(),x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
    el.style.setProperty('--tilt-rx',((.5-y)*5).toFixed(2)+'deg');
    el.style.setProperty('--tilt-ry',((x-.5)*6).toFixed(2)+'deg');
   },{passive:true});
   el.addEventListener('pointerleave',()=>{el.style.setProperty('--tilt-rx','0deg');el.style.setProperty('--tilt-ry','0deg')});
  });
 }else{
  document.querySelectorAll('main .card,main .ai-lab-card,main .connect-form').forEach(el=>el.classList.add('motion-edge'));
 }
 /* Stagger grouped tiles for a more deliberate cinematic reveal. */
 document.querySelectorAll('main .grid,main .chips,main .java-js-ribbon').forEach(group=>{
  [...group.children].forEach((item,index)=>item.style.setProperty('--motion-delay',Math.min(index*95,475)+'ms'));
 });
 document.documentElement.classList.add('motion-enhanced');
})();

