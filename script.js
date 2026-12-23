'use strict';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(pointer: fine)');
const nav = document.getElementById('navigation');
const menu = document.getElementById('menuToggle');
menu.addEventListener('click', () => {
  const opened = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', opened);
  menu.setAttribute('aria-label', opened ? 'Close navigation' : 'Open navigation');
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label','Open navigation');
}));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    nav.classList.remove('open'); menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open navigation');menu.focus();
  }
});
const progress = document.getElementById('progress');
const hero = document.querySelector('.hero');
let pointerX = 0, pointerY = 0, scrollYValue = 0, queued = false;
function paintParallax() {
  queued = false;
  if (!reduced.matches) {
    document.documentElement.style.setProperty('--hero-x', pointerX * -9 + 'px');
    document.documentElement.style.setProperty('--hero-y', (pointerY * -8 + Math.min(scrollYValue, hero.offsetHeight) * .045) + 'px');
  }
}
function scheduleParallax() { if (!queued) {queued = true;requestAnimationFrame(paintParallax);} }
function updateScroll() {
  scrollYValue = window.scrollY;
  const maxScroll = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = (maxScroll > 0 ? scrollYValue / maxScroll * 100 : 0) + '%';
  let active = 'home';
  for (const section of document.querySelectorAll('main section[id]')) {
    if (section.getBoundingClientRect().top <= 150) active = section.id;
  }
  if (active === 'services') active = 'achievements';
  nav.querySelectorAll('a').forEach(a => {
    const current = a.hash === '#' + active;
    a.classList.toggle('active', current);
    if(current) a.setAttribute('aria-current','location'); else a.removeAttribute('aria-current');
  });
  scheduleParallax();
}
window.addEventListener('scroll', updateScroll, {passive: true});
window.addEventListener('resize', updateScroll, {passive:true});
updateScroll();
const glow = document.querySelector('.cursor-glow');
document.addEventListener('pointermove',e => {
  if (reduced.matches || !finePointer.matches || e.pointerType === 'touch') return;
  pointerX = (e.clientX / innerWidth - .5) * 2;
  pointerY = (e.clientY / innerHeight - .5) * 2;
  glow.classList.add('visible');
  glow.style.transform = 'translate3d(' + (e.clientX - 11) + 'px,' + (e.clientY - 11) + 'px,0)';
  scheduleParallax();
}, {passive:true});
document.documentElement.addEventListener('pointerleave',()=>glow.classList.remove('visible'));
if ('IntersectionObserver' in window && !reduced.matches) {
  const io = new IntersectionObserver(entries => {
    for(const entry of entries) if(entry.isIntersecting){entry.target.classList.add('in-view');io.unobserve(entry.target);}
  }, {threshold: .09});
  document.querySelectorAll('.reveal').forEach(el => {el.classList.add('reveal-enhanced');io.observe(el);});
}
reduced.addEventListener('change',() => {if(reduced.matches){document.querySelectorAll('.reveal-enhanced').forEach(el=>el.classList.add('in-view'));document.documentElement.style.setProperty('--hero-x','0px');document.documentElement.style.setProperty('--hero-y','0px');glow.classList.remove('visible');}});
const canvas = document.getElementById('stars'), ctx = canvas.getContext('2d');
let starParticles = [], starVisible = true, starFrame = 0, width=0,height=0;
function resizeStars() {
  const r = canvas.getBoundingClientRect();
  width=r.width;height=r.height;
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = width * dpr; canvas.height = height * dpr;
  if (!ctx) return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  starParticles = Array.from({length:Math.min(75,Math.floor(width/14))},()=>({x:Math.random()*width,y:Math.random()*height*.64,r:Math.random()*1.5+.35,phase:Math.random()*7,rate:Math.random()*.3+.1}));
}
function renderStars(t=0) {
  if(!ctx)return;
  ctx.clearRect(0,0,width,height);
  for(const p of starParticles) {
    const alpha = reduced.matches ? .45 : .35+.3*Math.sin(t*.001*p.rate+p.phase);
    ctx.fillStyle = 'rgba(193,214,255,'+alpha+')';
    ctx.beginPath();ctx.arc(p.x+pointerX*4,p.y+pointerY*3,p.r,0,7);ctx.fill();
  }
  if(starVisible&&!reduced.matches&&!document.hidden) starFrame=requestAnimationFrame(renderStars);
}
function restartStars(){cancelAnimationFrame(starFrame);if(starVisible&&!document.hidden)renderStars();}
resizeStars();restartStars();
window.addEventListener('resize',()=>{resizeStars();restartStars()},{passive:true});
document.addEventListener('visibilitychange',restartStars);
reduced.addEventListener('change',restartStars);
if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{starVisible=e.isIntersecting;restartStars()}).observe(hero);
const projects = window.PORTFOLIO_PROJECTS || [];
let selected = 'all', opener = null;
const projectGrid = document.getElementById('projects');
const dialog = document.getElementById('projectDialog');
const title = document.getElementById('dialogTitle'), description = document.getElementById('dialogDescription'), image = document.getElementById('dialogImage'), category = document.getElementById('dialogCategory');
function displayProject(p,card) {
  opener=card; title.textContent=p.title;description.textContent=p.description;image.src=p.image;image.alt=p.alt;category.textContent=p.label;dialog.querySelector('.concept-note').hidden=!p.concept;
  dialog.showModal();document.body.style.overflow='hidden';dialog.querySelector('.close-dialog').focus();
}
dialog.querySelector('.close-dialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});
dialog.addEventListener('close',()=>{document.body.style.overflow='';opener?.focus()});
function renderProjects() {
  projectGrid.replaceChildren();
  const items = projects.filter(p => selected === 'all' || p.category === selected);
  for (const p of items) {
    const card = document.createElement('button');card.className='project-card';card.type='button';card.setAttribute('aria-label','Preview '+p.title);
    const img = new Image();img.src=p.image;img.alt=p.alt;img.loading='lazy';img.decoding='async';img.width=1200;img.height=900;
    const info=document.createElement('div');info.className='project-info';
    const copy=document.createElement('div'),label=document.createElement('small'),h=document.createElement('h3'),icon=document.createElement('span');
    label.textContent=p.label+(p.concept?' · Concept':'');h.textContent=p.title;icon.className='view-icon';icon.textContent='⤢';icon.setAttribute('aria-hidden','true');
    copy.append(label,h);info.append(copy,icon);card.append(img,info);
    card.addEventListener('click',()=>displayProject(p,card));
    card.addEventListener('pointermove',e=>{
      if(reduced.matches||!finePointer.matches||e.pointerType==='touch')return;
      const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      card.style.transform='perspective(1000px) rotateX('+(-y*8)+'deg) rotateY('+(x*8)+'deg) translateY(-5px)';
    });card.addEventListener('pointerleave',()=>card.style.transform='');
    projectGrid.append(card);
  }
}
renderProjects();
document.querySelectorAll('.filter').forEach(btn=>btn.addEventListener('click',()=>{
  selected=btn.dataset.filter; document.querySelectorAll('.filter').forEach(b=>{const on=b===btn;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);});renderProjects();
}));
document.getElementById('contactForm').addEventListener('submit',e=>{
  e.preventDefault();
  const form=e.currentTarget;if(!form.reportValidity())return;
  const values=new FormData(form);
  const subject='Portfolio inquiry — '+values.get('service');
  const body='Hi Rohit,\n\n'+values.get('message')+'\n\nService: '+values.get('service')+'\nName: '+values.get('name')+'\nEmail: '+values.get('email');
  const url='mailto:sr25102019@gmail.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  document.getElementById('formStatus').textContent='Your message is ready in your email app. Review it and press Send there. If it did not open, email sr25102019@gmail.com directly.';
  window.location.href=url;
});
// Original ambient synthesizer, only plays when the visitor explicitly enables sound.
const music=document.getElementById('music');let audio=null, gain=null, oscillators=[], playing=false, busy=false;
async function toggleMusic(){
  if(busy)return;busy=true;
  try{
    if(!playing){
      const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)throw Error('Audio not supported');
      audio=audio||new AudioContext();await audio.resume();
      gain=audio.createGain();gain.gain.value=0;gain.connect(audio.destination);
      // A soft, original layered ambient chord with slowly modulated overtones.
      [110,164.81,220,277.18,329.63].forEach((f,i)=>{
        const o=audio.createOscillator(),v=audio.createGain();o.type=i%2?'sine':'triangle';o.frequency.value=f;v.gain.value=i===0?.12:.035;o.connect(v);v.connect(gain);o.start();oscillators.push(o);
      });
      gain.gain.linearRampToValueAtTime(.24,audio.currentTime+1.6);playing=true;
    }else{
      gain.gain.cancelScheduledValues(audio.currentTime);gain.gain.setTargetAtTime(0,audio.currentTime,.17);
      const ending=oscillators.slice();oscillators=[];ending.forEach(o=>o.stop(audio.currentTime+.8));playing=false;
    }
    music.setAttribute('aria-pressed',String(playing));music.setAttribute('aria-label',playing?'Mute ambient music':'Play ambient music');music.querySelector('.music-label').textContent=playing?'Sound on':'Sound off';
  }catch(error){music.querySelector('.music-label').textContent='Unavailable';music.setAttribute('aria-label','Ambient music unavailable');}
  finally{busy=false}
}
music.addEventListener('click',toggleMusic);
window.addEventListener('pagehide',()=>{if(audio)audio.close().catch(()=>{});});
