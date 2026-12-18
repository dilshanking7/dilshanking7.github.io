// Jelly World — accessible, lightweight portfolio interactions
(function(){'use strict';
document.documentElement.classList.remove('no-js');
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.year').forEach(function(e){e.textContent=new Date().getFullYear()});
var loader=document.createElement('div');loader.className='liquid-loader';loader.setAttribute('aria-hidden','true');loader.innerHTML='<div class="loader-jelly"></div><span class="loader-caption">HELLO, HUMAN</span>';document.body.appendChild(loader);
var done=false;function hide(){if(done)return;done=true;loader.classList.add('done');setTimeout(function(){loader.remove()},800)}if(document.readyState==='complete')setTimeout(hide,300);else addEventListener('load',function(){setTimeout(hide,300)},{once:true});setTimeout(hide,5000);
var bar=document.createElement('div');bar.className='scroll-progress';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
function update(){var max=document.documentElement.scrollHeight-innerHeight;bar.style.width=(max>0?Math.min(100,scrollY/max*100):0)+'%'}addEventListener('scroll',update,{passive:true});update();
var toggle=document.getElementById('navToggle'),links=document.getElementById('navLinks');if(toggle&&links){toggle.addEventListener('click',function(){var open=links.classList.toggle('open');toggle.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open))});links.addEventListener('click',function(e){if(e.target.closest('a')){links.classList.remove('open');toggle.classList.remove('open');toggle.setAttribute('aria-expanded','false')}});addEventListener('resize',function(){if(innerWidth>900){links.classList.remove('open');toggle.classList.remove('open');toggle.setAttribute('aria-expanded','false')}})}
var reveal=document.querySelectorAll('.fade,.will-type,.story-section,.story-card,.proj,.card,.skill,.contact-card,.post,.article');if('IntersectionObserver'in window&&!reduce){var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in','visible');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -35px 0px'});reveal.forEach(function(el){el.classList.add('pre');io.observe(el)})}else reveal.forEach(function(el){el.classList.add('in','visible')});
document.querySelectorAll('.will-type[data-text]').forEach(function(el){if(!el.textContent.trim())el.textContent=el.getAttribute('data-text')});

/* The hero mascot is promoted to a viewport-level pointer follower below. */
/* No per-section duplicate mascots: one continuous mascot follows the pointer. */
if(!reduce&&matchMedia('(hover:hover) and (pointer:fine)').matches){document.querySelectorAll('.proj,.story-card,.card,.contact-card,.ph').forEach(function(el){el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;el.style.transform='perspective(900px) rotateX('+(-py*5)+'deg) rotateY('+(px*6)+'deg) translateY(-4px)'});el.addEventListener('pointerleave',function(){el.style.transform=''})})}
document.querySelectorAll('.skill').forEach(function(el){el.classList.add('in')});
var stack=document.getElementById('stack'),dots=document.getElementById('stackDots');if(stack&&dots){var imgs=(stack.getAttribute('data-imgs')||'').split(',').filter(Boolean),cards=[],buttons=[],current=0;imgs.forEach(function(src,i){var card=document.createElement('div');card.className='stack-card';var img=document.createElement('img');img.src=src.trim();img.alt='Dilshan Ansari photo '+(i+1);img.loading='lazy';card.appendChild(img);stack.appendChild(card);cards.push(card);var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Show photo '+(i+1));b.addEventListener('click',function(){current=i;render()});dots.appendChild(b);buttons.push(b)});function render(){cards.forEach(function(c,i){var off=(i-current+imgs.length)%imgs.length;if(off>imgs.length/2)off-=imgs.length;c.style.opacity=String(Math.max(.1,1-Math.abs(off)*.25));c.style.transform='translateX('+(off*58)+'px) translateZ('+(-Math.abs(off)*80)+'px) rotateY('+(-off*4)+'deg) scale('+(1-Math.abs(off)*.06)+')';c.style.zIndex=String(20-Math.abs(off));c.classList.toggle('active',off===0)});buttons.forEach(function(b,i){b.classList.toggle('active',i===current)})}render();if(!reduce)setInterval(function(){if(!document.hidden&&stack.getBoundingClientRect().top<innerHeight&&stack.getBoundingClientRect().bottom>0){current=(current+1)%imgs.length;render()}},3800)}
var video=document.querySelector('video');if(video){video.preload='metadata';if(!reduce){var play=function(){var p=video.play();if(p&&p.catch)p.catch(function(){})};if(video.readyState>=2)play();else video.addEventListener('canplay',play,{once:true})}}

/* Smooth cursor follower, glossy dart pointer, underwater mitosis and kinetic type */
var sourceMascot=document.querySelector('.mascot');
var finePointer=matchMedia('(hover:hover) and (pointer:fine)').matches;
if(sourceMascot&&finePointer&&!reduce){
  var follower=document.createElement('div');follower.className='mascot-follower';follower.setAttribute('aria-hidden','true');
  var mascotCopy=sourceMascot.cloneNode(true);follower.appendChild(mascotCopy);document.body.appendChild(follower);
  var pointer=document.createElement('div');pointer.className='dk7-pointer';pointer.setAttribute('aria-hidden','true');
  pointer.innerHTML='<svg viewBox="0 0 40 48" role="presentation"><defs><linearGradient id="dk7Blue" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".22" stop-color="#b9f1ff"/><stop offset=".58" stop-color="#48c7f4"/><stop offset="1" stop-color="#0879c7"/></linearGradient><linearGradient id="dk7Edge" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffffff"/><stop offset="1" stop-color="#126aa9"/></linearGradient></defs><path d="M4 3 Q2 1 2 6 L2 37 Q2 42 6 38 L12 32 L19 44 Q21 48 25 45 L30 42 Q33 40 30 36 L24 26 L34 22 Q39 20 34 17 Z" fill="url(#dk7Blue)" stroke="url(#dk7Edge)" stroke-width="1.5"/><path d="M6 7 Q5 5 7 7 L28 18 Q31 20 27 21 L18 24 L9 32 Q7 34 7 30 Z" fill="#ffffff" opacity=".58"/><path d="M17 30 L23 41 Q24 43 26 41 L27 40" fill="none" stroke="#ffffff" stroke-opacity=".78" stroke-width="1.4" stroke-linecap="round"/></svg>';
document.body.appendChild(pointer);
var px=innerWidth*.72,py=innerHeight*.42,tx=px,ty=py,vx=0,vy=0,raf=0,scrollSpin=0,lastScroll=scrollY;addEventListener('scroll',function(){scrollSpin+=Math.min(55,Math.abs(scrollY-lastScroll)*.85);lastScroll=scrollY},{passive:true});
function move(e){tx=e.clientX;ty=e.clientY;pointer.classList.add('is-visible')}
document.addEventListener('pointermove',move,{passive:true});
document.addEventListener('pointerdown',function(){pointer.classList.add('is-pressing')});
document.addEventListener('pointerup',function(){pointer.classList.remove('is-pressing')});
function animateFollower(){
  var dx=tx-px,dy=ty-py;vx=(vx+dx*.105)*.76;vy=(vy+dy*.105)*.76;px+=vx;py+=vy;
  var angle=Math.max(-18,Math.min(18,Math.atan2(vy,vx)*180/Math.PI));scrollSpin*=.91;
  follower.style.transform='translate3d('+(px-120)+'px,'+(py-135)+'px,0) rotate('+(angle*.18+scrollSpin)+'deg) scale(.72)';
  var mx=Math.max(-1,Math.min(1,dx/180)),my=Math.max(-1,Math.min(1,dy/180));
  mascotCopy.style.transform='translate(-50%,-50%) rotateX('+(-my*12)+'deg) rotateY('+(mx*18)+'deg) scale('+(1+Math.min(.05,Math.hypot(dx,dy)/1800))+')';
  mascotCopy.querySelector('.mascot-face').style.transform='translateZ(46px) translate('+(-mx*5)+'px,'+(-my*4)+'px)';
  pointer.style.transform='translate3d('+(tx+7)+'px,'+(ty+5)+'px,0) rotate('+(Math.atan2(vy,vx)*180/Math.PI*.12)+'deg)';
  follower.classList.add('ready');raf=requestAnimationFrame(animateFollower);
}
animateFollower();
}
 
/* Underwater bottom scenes, bubbles and pastel mini-mascot split */
var underwaterSections=[].slice.call(document.querySelectorAll('.story-section.blue,.story-section.peach'));
underwaterSections.forEach(function(section){section.classList.add('underwater-zone');for(var b=0;b<9;b++){var bubble=document.createElement('i');bubble.className='water-bubble';bubble.style.setProperty('--left',(6+b*10)+'%');bubble.style.setProperty('--size',(10+(b%4)*8)+'px');bubble.style.setProperty('--duration',(10+(b%5)*2)+'s');bubble.style.setProperty('--delay',(-b*1.7)+'s');section.appendChild(bubble)}});
var splitDone=false,miniBodies=[],miniColors=[['#c8f5df','#62c9a7'],['#c9f0ff','#65bde7'],['#ded3ff','#9b82e9'],['#ffe0d0','#f5a47e'],['#fff0ad','#edc65b']];
function spawnMinis(){
  if(splitDone||!underwaterSections.length||reduce)return;splitDone=true;
  var host=underwaterSections[0];
  miniColors.forEach(function(colors,i){var wrap=document.createElement('div');wrap.className='mini-jelly';wrap.style.left='0px';wrap.style.top='0px';wrap.style.setProperty('--mini-a',colors[0]);wrap.style.setProperty('--mini-b',colors[1]);var clone=sourceMascot?sourceMascot.cloneNode(true):null;if(clone){clone.classList.add('mini-copy');wrap.appendChild(clone);host.appendChild(wrap);var hw=host.clientWidth,hh=host.clientHeight;var body={el:wrap,x:hw*(.12+i*.17),y:hh*(.2+(i%2)*.42),vx:(i%2?1:-1)*(0.65+i*.12),vy:(i%2?-1:1)*(0.45+i*.09),r:43};miniBodies.push(body);wrap.addEventListener('pointerdown',function(){body.vx+=(i%2?2:-2);body.vy-=2.4;wrap.style.filter='brightness(1.12) drop-shadow(0 14px 18px #337f9630)'})}});
  function moveMiniJellies(){var w=host.clientWidth,h=host.clientHeight;miniBodies.forEach(function(o){o.x+=o.vx;o.y+=o.vy;if(o.x<0||o.x>w-88){o.vx*=-1;o.x=Math.max(0,Math.min(w-88,o.x))}if(o.y<0||o.y>h-100){o.vy*=-1;o.y=Math.max(0,Math.min(h-100,o.y))}o.vx*=.999;o.vy*=.999});for(var a=0;a<miniBodies.length;a++){for(var b=a+1;b<miniBodies.length;b++){var A=miniBodies[a],B=miniBodies[b],dx=B.x-A.x,dy=B.y-A.y,dist=Math.hypot(dx,dy)||1,min=A.r+B.r;if(dist<min){var nx=dx/dist,ny=dy/dist,imp=(A.vx-B.vx)*nx+(A.vy-B.vy)*ny;if(imp>0){A.vx+=imp*nx;A.vy+=imp*ny;B.vx-=imp*nx;B.vy-=imp*ny}var push=(min-dist)/2;A.x-=nx*push;A.y-=ny*push;B.x+=nx*push;B.y+=ny*push}}}miniBodies.forEach(function(o){o.el.style.transform='translate3d('+o.x+'px,'+o.y+'px,0) rotate('+(o.vx*4)+'deg)' });if(!document.hidden)requestAnimationFrame(moveMiniJellies)}
  requestAnimationFrame(moveMiniJellies);
}
if(underwaterSections.length&&'IntersectionObserver'in window){var splitObserver=new IntersectionObserver(function(entries){entries.forEach(function(entry){if(entry.isIntersecting){spawnMinis();splitObserver.disconnect()}})},{threshold:.22});splitObserver.observe(underwaterSections[0])}else if(underwaterSections.length)spawnMinis();

/* Soft water lens follows the pointer only over submerged sections */
if(finePointer&&!reduce){var lens=document.createElement('div');lens.className='water-lens';lens.setAttribute('aria-hidden','true');document.body.appendChild(lens);document.addEventListener('pointermove',function(e){lens.style.transform='translate3d('+(e.clientX-64)+'px,'+(e.clientY-64)+'px,0)';var over=underwaterSections.some(function(s){var r=s.getBoundingClientRect();return e.clientY>=r.top&&e.clientY<=r.bottom});lens.classList.toggle('active',over)},{passive:true})}

/* Character-level magnetic shimmer on headings */
function splitHeading(el){if(el.dataset.kinetic==='1')return;el.dataset.kinetic='1';var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[],n;while(n=walker.nextNode())nodes.push(n);nodes.forEach(function(node){var frag=document.createDocumentFragment();Array.from(node.nodeValue).forEach(function(ch){var span=document.createElement('span');span.className='kinetic-char';span.textContent=ch;frag.appendChild(span)});node.parentNode.replaceChild(frag,node)})}
var kineticHeads=[].slice.call(document.querySelectorAll('.hero h1,.story-title,.section-head h2'));
kineticHeads.forEach(splitHeading);
if(finePointer&&!reduce){var kineticRaf=0;document.addEventListener('pointermove',function(e){if(kineticRaf)return;kineticRaf=requestAnimationFrame(function(){kineticRaf=0;document.querySelectorAll('.kinetic-char').forEach(function(ch){var r=ch.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,d=Math.hypot(e.clientX-cx,e.clientY-cy),near=Math.max(0,1-d/105);ch.style.setProperty('--char-y',(-near*7)+'px');ch.style.setProperty('--char-scale',(1+near*.12));ch.classList.toggle('is-near',near>.12)})})},{passive:true})}

/* Animated wallet-style photo viewer */
var galleryImgs=[].slice.call(document.querySelectorAll('.ph img'));
if(galleryImgs.length){var wallet=document.createElement('div');wallet.className='photo-wallet';wallet.hidden=true;wallet.setAttribute('role','dialog');wallet.setAttribute('aria-modal','true');wallet.setAttribute('aria-label','Photo viewer');wallet.innerHTML='<div class="wallet-backdrop"></div><div class="wallet-stage"><button class="wallet-close" type="button" aria-label="Close photo">×</button><img class="wallet-image" alt=""><p class="wallet-caption"></p></div>';document.body.appendChild(wallet);var wimg=wallet.querySelector('.wallet-image'),wcap=wallet.querySelector('.wallet-caption');function closeWallet(){wallet.classList.remove('open');setTimeout(function(){wallet.hidden=true},380)}galleryImgs.forEach(function(img,i){var card=img.closest('.ph');card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','Open photo '+(i+1));function open(){wimg.src=img.currentSrc||img.src;wimg.alt=img.alt;wcap.textContent='Photo '+(i+1)+' · Dilshan Ansari';wallet.hidden=false;requestAnimationFrame(function(){wallet.classList.add('open')})}card.addEventListener('click',open);card.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});wallet.querySelector('.wallet-close').addEventListener('click',closeWallet);wallet.querySelector('.wallet-backdrop').addEventListener('click',closeWallet);document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!wallet.hidden)closeWallet()})}
/* Soft synthesized click sound, no external audio asset */
var clickAudio=null,lastTap=0;document.addEventListener('click',function(e){if(reduce||!e.target.closest('a,button,[role="button"]'))return;var now=Date.now();if(now-lastTap<85)return;lastTap=now;try{clickAudio=clickAudio||new(window.AudioContext||window.webkitAudioContext)();if(clickAudio.state==='suspended')clickAudio.resume();var o=clickAudio.createOscillator(),g=clickAudio.createGain();o.type='sine';o.frequency.setValueAtTime(640,clickAudio.currentTime);o.frequency.exponentialRampToValueAtTime(420,clickAudio.currentTime+.055);g.gain.setValueAtTime(.025,clickAudio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,clickAudio.currentTime+.07);o.connect(g);g.connect(clickAudio.destination);o.start();o.stop(clickAudio.currentTime+.075)}catch(_){}});
})();