// Jelly World — accessible, lightweight portfolio interactions
(function(){'use strict';
document.documentElement.classList.remove('no-js');
if(document.querySelector('.home-page'))document.documentElement.classList.add('home-assembling');
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.year').forEach(function(e){e.textContent=new Date().getFullYear()});
var loader=document.createElement('div');loader.className='liquid-loader';loader.setAttribute('aria-hidden','true');loader.innerHTML='<div class="loader-jelly"></div><span class="loader-caption">HELLO, HUMAN</span>';document.body.appendChild(loader);
var done=false;function hide(){if(done)return;done=true;if(document.querySelector('.home-page'))document.documentElement.classList.add('home-ready');loader.classList.add('done');setTimeout(function(){loader.remove()},800)}if(document.readyState==='complete')setTimeout(hide,300);else addEventListener('load',function(){setTimeout(hide,300)},{once:true});setTimeout(hide,5000);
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

/* Friendly mascots stay independent from the user's cursor. */
/* Shared mascot source and pointer capability (native cursor remains visible). */
var sourceMascot=document.querySelector('.hero-art .mascot');
var finePointer=matchMedia('(hover:hover) and (pointer:fine)').matches;

/* One shared Taddy only — no split copies or repeated mascots. */
/* Soft water lens follows the pointer only over submerged sections */
if(finePointer&&!reduce){var lens=document.createElement('div');lens.className='water-lens';lens.setAttribute('aria-hidden','true');document.body.appendChild(lens);document.addEventListener('pointermove',function(e){lens.style.transform='translate3d('+(e.clientX-64)+'px,'+(e.clientY-64)+'px,0)';var over=underwaterSections.some(function(s){var r=s.getBoundingClientRect();return e.clientY>=r.top&&e.clientY<=r.bottom});lens.classList.toggle('active',over)},{passive:true})}

/* Headings reveal naturally as they enter the viewport; no cursor attraction. */
function splitHeading(el){if(el.dataset.kinetic==='1')return;el.dataset.kinetic='1';var walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),nodes=[],n;while(n=walker.nextNode())nodes.push(n);nodes.forEach(function(node){var frag=document.createDocumentFragment();Array.from(node.nodeValue).forEach(function(ch){var span=document.createElement('span');span.className='kinetic-char';span.textContent=ch;frag.appendChild(span)});node.parentNode.replaceChild(frag,node)})}
document.querySelectorAll('.hero h1,.story-title,.section-head h2').forEach(splitHeading);

/* One Taddy companion is reused across sections. It is never cloned per section. */
var storySections=[].slice.call(document.querySelectorAll('.story-section'));
var buddy=null,activeBuddySection=null;
if(sourceMascot&&storySections.length){
 buddy=document.createElement('div');buddy.className='story-buddy';buddy.setAttribute('aria-hidden','true');
 var rope=document.createElement('span');rope.className='buddy-rope';
 var grip=document.createElement('span');grip.className='buddy-grip';
 buddy.appendChild(rope);buddy.appendChild(grip);buddy.appendChild(sourceMascot.cloneNode(true));
}
var buddyLastScroll=scrollY,buddyVelocity=0,buddyAudio=null;
function buddySound(){if(reduce)return;try{buddyAudio=buddyAudio||new(window.AudioContext||window.webkitAudioContext)();if(buddyAudio.state==='suspended')buddyAudio.resume();var o=buddyAudio.createOscillator(),g=buddyAudio.createGain();o.type='sine';o.frequency.setValueAtTime(620,buddyAudio.currentTime);o.frequency.exponentialRampToValueAtTime(880,buddyAudio.currentTime+.09);o.frequency.exponentialRampToValueAtTime(520,buddyAudio.currentTime+.2);g.gain.setValueAtTime(.0001,buddyAudio.currentTime);g.gain.exponentialRampToValueAtTime(.035,buddyAudio.currentTime+.035);g.gain.exponentialRampToValueAtTime(.0001,buddyAudio.currentTime+.24);o.connect(g);g.connect(buddyAudio.destination);o.start();o.stop(buddyAudio.currentTime+.25)}catch(_){}}
function updateScrollPlay(){
 if(!buddy)return;
 var vh=innerHeight,delta=scrollY-buddyLastScroll;buddyLastScroll=scrollY;buddyVelocity=Math.max(-24,Math.min(24,delta));
 var chosen=null,best=Infinity;
 storySections.forEach(function(section){var title=section.querySelector('.story-title');if(!title)return;var r=section.getBoundingClientRect();if(r.bottom>vh*.18&&r.top<vh*.78){var score=Math.abs((r.top+r.height*.38)-vh*.48);if(score<best){best=score;chosen=section}}});
 if(chosen&&chosen!==activeBuddySection){chosen.appendChild(buddy);activeBuddySection=chosen}
 if(!activeBuddySection)return;
 var section=activeBuddySection,title=section.querySelector('.story-title'),r=section.getBoundingClientRect(),tr=title.getBoundingClientRect();
 var progress=Math.max(0,Math.min(1,(vh-r.top)/(vh+r.height)));
 var pull=Math.max(0,Math.min(1,(vh-r.top)/(vh*.72)));
 buddy.style.setProperty('--buddy-pull',(pull*42)+'px');
 buddy.style.setProperty('--buddy-swing',(Math.sin(progress*9)*11+buddyVelocity*.65)+'deg');
 buddy.style.setProperty('--buddy-x',Math.max(12,Math.min(section.clientWidth-190,tr.right-r.left-128))+'px');
 buddy.classList.toggle('buddy-active',r.bottom>80&&r.top<vh-50);
}
addEventListener('scroll',updateScrollPlay,{passive:true});addEventListener('resize',updateScrollPlay);updateScrollPlay();
var lastBuddySound=0,lastSoundScroll=scrollY;addEventListener('scroll',function(){var now=Date.now(),travel=Math.abs(scrollY-lastSoundScroll);lastSoundScroll=scrollY;if(travel>65&&now-lastBuddySound>850){lastBuddySound=now;buddySound()}},{passive:true});

/* Taddy notices the pointer nearby, looks at it, waves and playfully hops in place. */
if(finePointer&&sourceMascot&&!reduce){var mouseX=-999,mouseY=-999;document.addEventListener('pointermove',function(e){mouseX=e.clientX;mouseY=e.clientY;document.querySelectorAll('.story-buddy,.hero-art .mascot-scene').forEach(function(host){var rect=host.getBoundingClientRect(),cx=rect.left+rect.width/2,cy=rect.top+rect.height/2,near=Math.max(0,1-Math.hypot(mouseX-cx,mouseY-cy)/210);host.style.setProperty('--mouse-near',near.toFixed(2));host.style.setProperty('--look-x',Math.max(-8,Math.min(8,(mouseX-cx)/24))+'deg');host.style.setProperty('--look-y',Math.max(-6,Math.min(6,(mouseY-cy)/28))+'px');host.classList.toggle('mouse-play',near>.08)})},{passive:true});}

/* Animated wallet-style photo viewer */
var galleryImgs=[].slice.call(document.querySelectorAll('.ph img'));
if(galleryImgs.length){var wallet=document.createElement('div');wallet.className='photo-wallet';wallet.hidden=true;wallet.setAttribute('role','dialog');wallet.setAttribute('aria-modal','true');wallet.setAttribute('aria-label','Photo viewer');wallet.innerHTML='<div class="wallet-backdrop"></div><div class="wallet-stage"><button class="wallet-close" type="button" aria-label="Close photo">×</button><img class="wallet-image" alt=""><p class="wallet-caption"></p></div>';document.body.appendChild(wallet);var wimg=wallet.querySelector('.wallet-image'),wcap=wallet.querySelector('.wallet-caption');function closeWallet(){wallet.classList.remove('open');setTimeout(function(){wallet.hidden=true},380)}galleryImgs.forEach(function(img,i){var card=img.closest('.ph');card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','Open photo '+(i+1));function open(){wimg.src=img.currentSrc||img.src;wimg.alt=img.alt;wcap.textContent='Photo '+(i+1)+' · Dilshan Ansari';wallet.hidden=false;requestAnimationFrame(function(){wallet.classList.add('open')})}card.addEventListener('click',open);card.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});wallet.querySelector('.wallet-close').addEventListener('click',closeWallet);wallet.querySelector('.wallet-backdrop').addEventListener('click',closeWallet);document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!wallet.hidden)closeWallet()})}
/* Soft synthesized click sound, no external audio asset */
var clickAudio=null,lastTap=0;document.addEventListener('click',function(e){if(reduce||!e.target.closest('a,button,[role="button"]'))return;var now=Date.now();if(now-lastTap<85)return;lastTap=now;try{clickAudio=clickAudio||new(window.AudioContext||window.webkitAudioContext)();if(clickAudio.state==='suspended')clickAudio.resume();var o=clickAudio.createOscillator(),g=clickAudio.createGain();o.type='sine';o.frequency.setValueAtTime(640,clickAudio.currentTime);o.frequency.exponentialRampToValueAtTime(420,clickAudio.currentTime+.055);g.gain.setValueAtTime(.025,clickAudio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,clickAudio.currentTime+.07);o.connect(g);g.connect(clickAudio.destination);o.start();o.stop(clickAudio.currentTime+.075)}catch(_){}});
})();