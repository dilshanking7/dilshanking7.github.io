// Jelly World — accessible, lightweight portfolio interactions
(function(){'use strict';
document.documentElement.classList.remove('no-js');
if(document.querySelector('.home-page'))document.documentElement.classList.add('home-assembling');
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.year').forEach(function(e){e.textContent=new Date().getFullYear()});
/* Full-screen intro is present before the page is revealed. */
var loader=document.createElement('div');
loader.className='liquid-loader';
loader.setAttribute('aria-hidden','true');
loader.innerHTML='<div class="loader-jelly"><span>✳</span></div><span class="loader-caption">DILSHAN · DIGITAL WORLD</span>';
document.body.appendChild(loader);
var done=false;
function hide(){
 if(done)return;done=true;
 if(document.querySelector('.home-page'))document.documentElement.classList.add('home-ready');
 loader.classList.add('done');
 setTimeout(function(){loader.remove()},900);
}
if(document.readyState==='complete')setTimeout(hide,650);
else addEventListener('load',function(){setTimeout(hide,650)},{once:true});
setTimeout(hide,6500);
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

/* One physical Taddy element for the entire page: move the hero mascot, never clone it. */
var sourceMascot=document.querySelector('.hero-art .mascot');
var finePointer=matchMedia('(hover:hover) and (pointer:fine)').matches;
var buddy=null,buddyAudio=null,lastBuddySound=0,lastSoundScroll=scrollY;
if(sourceMascot){
 buddy=document.createElement('div');
 buddy.className='story-buddy global-taddy';
 buddy.setAttribute('aria-hidden','true');
 var rope=document.createElement('span');rope.className='buddy-rope';
 var grip=document.createElement('span');grip.className='buddy-grip';
 buddy.appendChild(rope);buddy.appendChild(grip);
 buddy.appendChild(sourceMascot); // move the original node; do not create a second Taddy
 document.body.appendChild(buddy);
 var scene=sourceMascot.closest('.mascot-scene');
 if(scene)scene.classList.add('mascot-moved-out');
}
function buddySound(){
 if(reduce)return;
 try{
  buddyAudio=buddyAudio||new(window.AudioContext||window.webkitAudioContext)();
  if(buddyAudio.state==='suspended')buddyAudio.resume();
  var o=buddyAudio.createOscillator(),g=buddyAudio.createGain();
  o.type='sine';o.frequency.setValueAtTime(620,buddyAudio.currentTime);
  o.frequency.exponentialRampToValueAtTime(880,buddyAudio.currentTime+.09);
  o.frequency.exponentialRampToValueAtTime(520,buddyAudio.currentTime+.2);
  g.gain.setValueAtTime(.0001,buddyAudio.currentTime);
  g.gain.exponentialRampToValueAtTime(.025,buddyAudio.currentTime+.035);
  g.gain.exponentialRampToValueAtTime(.0001,buddyAudio.currentTime+.24);
  o.connect(g);g.connect(buddyAudio.destination);o.start();o.stop(buddyAudio.currentTime+.25);
 }catch(_){}
}
var buddyFrame=0;
function updateOneTaddy(){
 if(!buddy)return;
 var max=Math.max(1,document.documentElement.scrollHeight-innerHeight);
 var progress=Math.max(0,Math.min(1,scrollY/max));
 var sections=[].slice.call(document.querySelectorAll('.story-section'));
 var active=sections.find(function(s){var r=s.getBoundingClientRect();return r.bottom>innerHeight*.22&&r.top<innerHeight*.78});
 var targetX=innerWidth*.76;
 if(active){
  var title=active.querySelector('.story-title');
  if(title){var tr=title.getBoundingClientRect();targetX=Math.max(innerWidth*.58,Math.min(innerWidth-150,tr.right-90))}
 }
 var y=innerHeight*(.22+progress*.55);
 if(scrollY<40)y=innerHeight*.27;
 buddy.style.setProperty('--buddy-x',Math.max(12,Math.min(innerWidth-190,targetX))+'px');
 buddy.style.setProperty('--buddy-y',Math.max(70,Math.min(innerHeight-210,y))+'px');
 buddy.style.setProperty('--buddy-swing',(Math.sin(progress*22)*8)+'deg');
 buddy.classList.toggle('taddy-scrolling',Math.abs(buddyVelocity)>1);
 buddyFrame=requestAnimationFrame(updateOneTaddy);
}
var buddyLastScroll=scrollY,buddyVelocity=0;
function onBuddyScroll(){
 var delta=scrollY-buddyLastScroll;buddyLastScroll=scrollY;
 buddyVelocity=Math.max(-24,Math.min(24,delta));
 var now=Date.now(),travel=Math.abs(scrollY-lastSoundScroll);lastSoundScroll=scrollY;
 if(travel>90&&now-lastBuddySound>950){lastBuddySound=now;buddySound()}
}
addEventListener('scroll',onBuddyScroll,{passive:true});
addEventListener('resize',function(){if(buddyFrame)cancelAnimationFrame(buddyFrame);updateOneTaddy()});
updateOneTaddy();
/* Taddy notices a nearby pointer, looks toward it and hops in place; cursor stays native. */
if(finePointer&&buddy&&!reduce){
 document.addEventListener('pointermove',function(e){
  var r=buddy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
  var near=Math.max(0,1-Math.hypot(e.clientX-cx,e.clientY-cy)/190);
  buddy.style.setProperty('--look-x',Math.max(-8,Math.min(8,(e.clientX-cx)/24))+'px');
  buddy.style.setProperty('--look-y',Math.max(-6,Math.min(6,(e.clientY-cy)/28))+'px');
  buddy.classList.toggle('mouse-play',near>.08);
 },{passive:true});
}

/* Animated wallet-style photo viewer */
var galleryImgs=[].slice.call(document.querySelectorAll('.ph img'));
if(galleryImgs.length){var wallet=document.createElement('div');wallet.className='photo-wallet';wallet.hidden=true;wallet.setAttribute('role','dialog');wallet.setAttribute('aria-modal','true');wallet.setAttribute('aria-label','Photo viewer');wallet.innerHTML='<div class="wallet-backdrop"></div><div class="wallet-stage"><button class="wallet-close" type="button" aria-label="Close photo">×</button><img class="wallet-image" alt=""><p class="wallet-caption"></p></div>';document.body.appendChild(wallet);var wimg=wallet.querySelector('.wallet-image'),wcap=wallet.querySelector('.wallet-caption');function closeWallet(){wallet.classList.remove('open');setTimeout(function(){wallet.hidden=true},380)}galleryImgs.forEach(function(img,i){var card=img.closest('.ph');card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','Open photo '+(i+1));function open(){wimg.src=img.currentSrc||img.src;wimg.alt=img.alt;wcap.textContent='Photo '+(i+1)+' · Dilshan Ansari';wallet.hidden=false;requestAnimationFrame(function(){wallet.classList.add('open')})}card.addEventListener('click',open);card.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});wallet.querySelector('.wallet-close').addEventListener('click',closeWallet);wallet.querySelector('.wallet-backdrop').addEventListener('click',closeWallet);document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!wallet.hidden)closeWallet()})}
/* Soft synthesized click sound, no external audio asset */
var clickAudio=null,lastTap=0;document.addEventListener('click',function(e){if(reduce||!e.target.closest('a,button,[role="button"]'))return;var now=Date.now();if(now-lastTap<85)return;lastTap=now;try{clickAudio=clickAudio||new(window.AudioContext||window.webkitAudioContext)();if(clickAudio.state==='suspended')clickAudio.resume();var o=clickAudio.createOscillator(),g=clickAudio.createGain();o.type='sine';o.frequency.setValueAtTime(640,clickAudio.currentTime);o.frequency.exponentialRampToValueAtTime(420,clickAudio.currentTime+.055);g.gain.setValueAtTime(.025,clickAudio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,clickAudio.currentTime+.07);o.connect(g);g.connect(clickAudio.destination);o.start();o.stop(clickAudio.currentTime+.075)}catch(_){}});
})();