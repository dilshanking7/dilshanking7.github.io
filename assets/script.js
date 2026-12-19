// Jelly World — accessible, lightweight portfolio interactions
(function(){'use strict';
document.documentElement.classList.remove('no-js');
var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
document.querySelectorAll('.year').forEach(function(e){e.textContent=new Date().getFullYear()});
/* Mark the current page in the nav for screen readers and wayfinding. */
(function(){
  var self = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.nav-links a[href]').forEach(function(a){
    var href = a.getAttribute('href');
    if (!href || href.indexOf('http') === 0) return;
    var target = href.split('#')[0];
    if (target === self || (self === 'index.html' && target === 'index.html')) {
      a.setAttribute('aria-current', 'page');
    }
  });
})();
/* Clean landing: content appears directly without an intro overlay. */
var bar=document.createElement('div');bar.className='scroll-progress';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
function update(){var max=document.documentElement.scrollHeight-innerHeight;bar.style.width=(max>0?Math.min(100,scrollY/max*100):0)+'%'}addEventListener('scroll',update,{passive:true});update();
var toggle=document.getElementById('navToggle'),links=document.getElementById('navLinks');if(toggle&&links){toggle.addEventListener('click',function(){var open=links.classList.toggle('open');toggle.classList.toggle('open',open);toggle.setAttribute('aria-expanded',String(open))});links.addEventListener('click',function(e){if(e.target.closest('a')){links.classList.remove('open');toggle.classList.remove('open');toggle.setAttribute('aria-expanded','false')}});addEventListener('resize',function(){if(innerWidth>1100){links.classList.remove('open');toggle.classList.remove('open');toggle.setAttribute('aria-expanded','false')}})}
var reveal=document.querySelectorAll('.fade,.will-type,.story-section,.story-card,.proj,.card,.skill,.contact-card,.post,.article');if('IntersectionObserver'in window&&!reduce){var io=new IntersectionObserver(function(entries){entries.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in','visible');io.unobserve(e.target)}})},{threshold:.12,rootMargin:'0px 0px -35px 0px'});reveal.forEach(function(el){el.classList.add('pre');io.observe(el)})}else reveal.forEach(function(el){el.classList.add('in','visible')});
document.querySelectorAll('.will-type[data-text]').forEach(function(el){if(!el.textContent.trim())el.textContent=el.getAttribute('data-text')});

/* The hero mascot is promoted to a viewport-level pointer follower below. */
/* No per-section duplicate mascots: one continuous mascot follows the pointer. */
if(!reduce&&matchMedia('(hover:hover) and (pointer:fine)').matches){document.querySelectorAll('.proj,.story-card,.card,.contact-card,.ph').forEach(function(el){el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect(),px=(e.clientX-r.left)/r.width-.5,py=(e.clientY-r.top)/r.height-.5;el.style.transform='perspective(900px) rotateX('+(-py*5)+'deg) rotateY('+(px*6)+'deg) translateY(-4px)'});el.addEventListener('pointerleave',function(){el.style.transform=''})})}
document.querySelectorAll('.skill').forEach(function(el){el.classList.add('in')});
var stack=document.getElementById('stack'),dots=document.getElementById('stackDots');if(stack&&dots){var imgs=(stack.getAttribute('data-imgs')||'').split(',').filter(Boolean),cards=[],buttons=[],current=0;imgs.forEach(function(src,i){var card=document.createElement('div');card.className='stack-card';var img=document.createElement('img');img.src=src.trim();img.alt='Dilshan Ansari photo '+(i+1);img.loading='lazy';card.appendChild(img);stack.appendChild(card);cards.push(card);var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Show photo '+(i+1));b.addEventListener('click',function(){current=i;render()});dots.appendChild(b);buttons.push(b)});function render(){cards.forEach(function(c,i){var off=(i-current+imgs.length)%imgs.length;if(off>imgs.length/2)off-=imgs.length;c.style.opacity=String(Math.max(.1,1-Math.abs(off)*.25));c.style.transform='translateX('+(off*58)+'px) translateZ('+(-Math.abs(off)*80)+'px) rotateY('+(-off*4)+'deg) scale('+(1-Math.abs(off)*.06)+')';c.style.zIndex=String(20-Math.abs(off));c.classList.toggle('active',off===0)});buttons.forEach(function(b,i){b.classList.toggle('active',i===current)})}render();if(!reduce)setInterval(function(){if(!document.hidden&&stack.getBoundingClientRect().top<innerHeight&&stack.getBoundingClientRect().bottom>0){current=(current+1)%imgs.length;render()}},3800)}
var video=document.querySelector('video');if(video){video.preload='metadata';if(!reduce){var play=function(){var p=video.play();if(p&&p.catch)p.catch(function(){})};if(video.readyState>=2)play();else video.addEventListener('canplay',play,{once:true})}}

/* One Taddy climbs onto the real headings — smooth travel, no spinning or rope. */
var sourceMascot=document.querySelector('.hero-art .mascot');
var buddy=null,buddyLastHeading=null,buddyHopTimer=0,buddyAudio=null,lastBuddySound=0,lastSoundScroll=scrollY;
if(sourceMascot){buddy=document.createElement('div');buddy.className='story-buddy global-taddy';buddy.setAttribute('aria-hidden','true');buddy.appendChild(sourceMascot);document.body.appendChild(buddy);var scene=sourceMascot.closest('.mascot-scene');if(scene)scene.classList.add('mascot-moved-out')}
function buddySound(){if(reduce)return;try{buddyAudio=buddyAudio||new(window.AudioContext||window.webkitAudioContext)();if(buddyAudio.state==='suspended')buddyAudio.resume();var o=buddyAudio.createOscillator(),g=buddyAudio.createGain();o.type='sine';o.frequency.setValueAtTime(650,buddyAudio.currentTime);o.frequency.exponentialRampToValueAtTime(850,buddyAudio.currentTime+.09);o.frequency.exponentialRampToValueAtTime(570,buddyAudio.currentTime+.2);g.gain.setValueAtTime(.0001,buddyAudio.currentTime);g.gain.exponentialRampToValueAtTime(.014,buddyAudio.currentTime+.03);g.gain.exponentialRampToValueAtTime(.0001,buddyAudio.currentTime+.22);o.connect(g);g.connect(buddyAudio.destination);o.start();o.stop(buddyAudio.currentTime+.23)}catch(_){}}
var buddyHeadings=[].slice.call(document.querySelectorAll('.hero h1,.story-title'));
function gentleHop(){if(!buddy||reduce)return;buddy.classList.remove('climb-hop');void buddy.offsetWidth;buddy.classList.add('climb-hop');clearTimeout(buddyHopTimer);buddyHopTimer=setTimeout(function(){buddy&&buddy.classList.remove('climb-hop')},720)}
function updateOneTaddy(){if(!buddy||!buddyHeadings.length)return;var chosen=buddyHeadings[0],best=Infinity;buddyHeadings.forEach(function(h){var r=h.getBoundingClientRect(),score=Math.abs((r.top+r.height*.35)-innerHeight*.42);if(r.bottom>0&&r.top<innerHeight&&score<best){best=score;chosen=h}});var r=chosen.getBoundingClientRect(),scale=innerWidth<600?.39:innerWidth<900?.46:.5,width=240*scale,height=270*scale,x=r.right-(240+width)/2;if(x+240>innerWidth-5)x=r.left-(240-width)/2;x=Math.max(5,Math.min(innerWidth-245,x));var y=r.top-height/2;y=Math.max(76,Math.min(innerHeight-height-6,y));buddy.style.setProperty('--climb-x',x+'px');buddy.style.setProperty('--climb-y',y+'px');buddy.style.setProperty('--climb-scale',scale);buddy.classList.toggle('grabbing-left',x<r.left);buddy.classList.toggle('grabbing-right',x>=r.left);if(buddyLastHeading&&buddyLastHeading!==chosen)gentleHop();buddyLastHeading=chosen}
var buddyTick=0;function scheduleTaddy(){if(buddyTick)return;buddyTick=requestAnimationFrame(function(){buddyTick=0;updateOneTaddy()})}
function onBuddyScroll(){scheduleTaddy();var now=Date.now(),travel=Math.abs(scrollY-lastSoundScroll);lastSoundScroll=scrollY;if(travel>180&&now-lastBuddySound>1400){lastBuddySound=now;buddySound()}}
addEventListener('scroll',onBuddyScroll,{passive:true});addEventListener('resize',scheduleTaddy);
if(window.visualViewport){visualViewport.addEventListener('resize',scheduleTaddy,{passive:true});visualViewport.addEventListener('scroll',scheduleTaddy,{passive:true})}
updateOneTaddy();
if(buddy&&matchMedia('(hover:hover) and (pointer:fine)').matches&&!reduce){document.addEventListener('pointermove',function(e){var r=buddy.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;buddy.style.setProperty('--look-x',Math.max(-5,Math.min(5,(e.clientX-cx)/38))+'px');buddy.style.setProperty('--look-y',Math.max(-4,Math.min(4,(e.clientY-cy)/42))+'px')},{passive:true})}
/* Animated wallet-style photo viewer */
var galleryImgs=[].slice.call(document.querySelectorAll('.ph img'));
if(galleryImgs.length){var wallet=document.createElement('div');wallet.className='photo-wallet';wallet.hidden=true;wallet.setAttribute('role','dialog');wallet.setAttribute('aria-modal','true');wallet.setAttribute('aria-label','Photo viewer');wallet.innerHTML='<div class="wallet-backdrop"></div><div class="wallet-stage"><button class="wallet-close" type="button" aria-label="Close photo">×</button><img class="wallet-image" alt=""><p class="wallet-caption"></p></div>';document.body.appendChild(wallet);var wimg=wallet.querySelector('.wallet-image'),wcap=wallet.querySelector('.wallet-caption');function closeWallet(){wallet.classList.remove('open');setTimeout(function(){wallet.hidden=true},380)}galleryImgs.forEach(function(img,i){var card=img.closest('.ph');card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','Open photo '+(i+1));function open(){wimg.src=img.currentSrc||img.src;wimg.alt=img.alt;wcap.textContent='Photo '+(i+1)+' · Dilshan Ansari';wallet.hidden=false;requestAnimationFrame(function(){wallet.classList.add('open')})}card.addEventListener('click',open);card.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}})});wallet.querySelector('.wallet-close').addEventListener('click',closeWallet);wallet.querySelector('.wallet-backdrop').addEventListener('click',closeWallet);document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!wallet.hidden)closeWallet()})}
/* Soft synthesized click sound, no external audio asset */
var clickAudio=null,lastTap=0;document.addEventListener('click',function(e){if(reduce||!e.target.closest('a,button,[role="button"]'))return;var now=Date.now();if(now-lastTap<85)return;lastTap=now;try{clickAudio=clickAudio||new(window.AudioContext||window.webkitAudioContext)();if(clickAudio.state==='suspended')clickAudio.resume();var o=clickAudio.createOscillator(),g=clickAudio.createGain();o.type='sine';o.frequency.setValueAtTime(640,clickAudio.currentTime);o.frequency.exponentialRampToValueAtTime(420,clickAudio.currentTime+.055);g.gain.setValueAtTime(.025,clickAudio.currentTime);g.gain.exponentialRampToValueAtTime(.0001,clickAudio.currentTime+.07);o.connect(g);g.connect(clickAudio.destination);o.start();o.stop(clickAudio.currentTime+.075)}catch(_){}});

/* ===== Glassworm water field + scroll motion ===== */
(function glassworm(){
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var layers = [];
  var pointer = {x:.5, y:.5, tx:.5, ty:.5};
  var hasPointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches && !reduceMotion;
  var resizeTimer = 0;

  function makeBubbles(n){
    var arr = [];
    for (var i=0; i<n; i++){
      arr.push({
        x: Math.random(),
        y: Math.random(),
        r: 6 + Math.random()*24,
        vy: 16 + Math.random()*38,
        ph: Math.random()*Math.PI*2,
        hue: Math.random() < .5 ? 190 : 330
      });
    }
    return arr;
  }

  function initLayer(box, options){
    var c = box.querySelector('canvas') || document.createElement('canvas');
    if (c.parentNode !== box) box.appendChild(c);
    var ctx = c.getContext('2d');
    if (!ctx) return null;
    var s = {
      box: box, canvas: c, ctx: ctx, w: 1, h: 1, dpr: 1,
      hue: options.hue || 265, hue2: options.hue2 || 190,
      bubbles: makeBubbles(options.bubbles || 16),
      isHero: !!options.isHero, parallax: 0, static: reduceMotion
    };
    layers.push(s);
    resizeLayer(s);
    return s;
  }

  function resizeLayer(s){
    var rect = s.box.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    s.w = Math.max(1, rect.width);
    s.h = Math.max(1, rect.height);
    s.dpr = dpr;
    s.canvas.width = Math.floor(s.w * dpr);
    s.canvas.height = Math.floor(s.h * dpr);
    s.canvas.style.width = s.w + 'px';
    s.canvas.style.height = s.h + 'px';
    s.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (s.static) drawLayer(s, 0);
  }

  function drawWorm(ctx, pts, hue, alpha){
    if (!pts.length) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'hsla(' + hue + ', 95%, 72%, ' + (alpha * .20) + ')';
    ctx.lineWidth = 96;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i=1; i<pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    for (var j=0; j<pts.length; j++){
      var p = pts[j];
      var g = ctx.createRadialGradient(
        p.x - p.r*.35, p.y - p.r*.40, p.r*.04,
        p.x, p.y, p.r
      );
      g.addColorStop(0, 'rgba(255,255,255,.98)');
      g.addColorStop(.16, 'hsla(' + hue + ', 100%, 94%, .94)');
      g.addColorStop(.46, 'hsla(' + hue + ', 95%, 74%, .58)');
      g.addColorStop(.80, 'hsla(' + (hue+35) + ', 92%, 62%, .34)');
      g.addColorStop(1, 'hsla(' + (hue+65) + ', 90%, 52%, .10)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.52)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(p.x - p.r*.32, p.y - p.r*.38, p.r*.30, p.r*.15, -.7, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(255,255,255,.72)';
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLayer(s, now){
    var ctx = s.ctx, w = s.w, h = s.h;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);
    var t = now / 1000;
    var mx = (pointer.x - .5) * 26;
    var my = (pointer.y - .5) * 20;

    ctx.save();
    ctx.translate(0, -s.parallax);

    var pts2 = [];
    var n2 = 16;
    for (var i2=0; i2<n2; i2++){
      var p2 = i2/(n2-1);
      pts2.push({
        x: w * (0.18 + p2*0.78) + Math.sin(p2*6 + t*.21)*18 + mx*.4,
        y: h * (0.68 + Math.sin(p2*5 + 1.2 + t*.16)*.07) + my*.4,
        r: (20 + Math.sin(p2*7 + 1)*9) * Math.min(1, h/900)
      });
    }
    drawWorm(ctx, pts2, s.hue2, .55);

    var pts = [];
    var n = 24;
    for (var i=0; i<n; i++){
      var p = i/(n-1);
      pts.push({
        x: w * (0.42 + p*0.72) + Math.sin(p*5.5 + t*.28)*24 + mx,
        y: h * (0.50 + Math.sin(p*4.2 + t*.22)*.10 + Math.sin(p*9 - t*.15)*.025) + my,
        r: (34 + Math.sin(p*6 + t*.15)*12 + Math.sin(p*13)*5) * Math.min(1.15, h/850)
      });
    }
    drawWorm(ctx, pts, s.hue, .95);

    for (var b=0; b<s.bubbles.length; b++){
      var bu = s.bubbles[b];
      var bx = (bu.x + Math.sin(t*.35 + bu.ph)*.012 + (pointer.x-.5)*.03) * w;
      var span = h + 220;
      var by = ((bu.y*h - t*bu.vy) % span + span) % span - 110;
      var br = bu.r * Math.min(1.3, h/900);
      var g2 = ctx.createRadialGradient(
        bx - br*.35, by - br*.4, br*.05,
        bx, by, br
      );
      g2.addColorStop(0, 'rgba(255,255,255,.95)');
      g2.addColorStop(.22, 'hsla(' + bu.hue + ', 100%, 88%, .62)');
      g2.addColorStop(.62, 'hsla(' + (bu.hue+40) + ', 95%, 70%, .18)');
      g2.addColorStop(1, 'hsla(' + (bu.hue+70) + ', 90%, 60%, .04)');
      ctx.fillStyle = g2;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI*2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.45)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.restore();
  }

  function frame(now){
    if (document.hidden){
      requestAnimationFrame(frame);
      return;
    }
    pointer.x += (pointer.tx - pointer.x) * .055;
    pointer.y += (pointer.ty - pointer.y) * .055;
    var y = window.scrollY || 0;
    for (var i=0; i<layers.length; i++){
      var s = layers[i];
      if (s.isHero){
        var r = s.box.getBoundingClientRect();
        if (r.bottom < 0 || r.top > window.innerHeight) continue;
      }
      s.parallax = s.isHero ? Math.min(y, 900) * .12 : y * .025;
      drawLayer(s, now);
    }
    requestAnimationFrame(frame);
  }

  function resizeAll(){
    for (var i=0; i<layers.length; i++) resizeLayer(layers[i]);
  }

  var hero = document.querySelector('.home-page .hero');
  if (hero){
    var heroBox = hero.querySelector('.glassworm-hero');
    if (!heroBox){
      heroBox = document.createElement('div');
      heroBox.className = 'glassworm-hero';
      heroBox.setAttribute('aria-hidden','true');
      hero.insertBefore(heroBox, hero.firstChild);
    }
    initLayer(heroBox, {hue:265, hue2:190, bubbles:18, isHero:true});
  }

  if (!document.querySelector('.glassworm-bg')){
    var bg = document.createElement('div');
    bg.className = 'glassworm-bg';
    bg.setAttribute('aria-hidden','true');
    document.body.appendChild(bg);
    initLayer(bg, {hue:285, hue2:190, bubbles:12});
  }

  if (hasPointer){
    window.addEventListener('pointermove', function(e){
      pointer.tx = e.clientX / Math.max(1, window.innerWidth);
      pointer.ty = e.clientY / Math.max(1, window.innerHeight);
    }, {passive:true});
  }

  window.addEventListener('resize', function(){
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(resizeAll, 150);
  }, {passive:true});
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resizeAll, {passive:true});

  if ('ResizeObserver' in window){
    var roTimer = 0;
    var ro = new ResizeObserver(function(){
      clearTimeout(roTimer);
      roTimer = setTimeout(resizeAll, 120);
    });
    if (hero) ro.observe(hero);
    var bgEl = document.querySelector('.glassworm-bg');
    if (bgEl) ro.observe(bgEl);
  }

  if (!reduceMotion) requestAnimationFrame(frame);

  var reveals = document.querySelectorAll('.scroll-in');
  if (reveals.length){
    if ('IntersectionObserver' in window && !reduceMotion){
      var rio = new IntersectionObserver(function(entries){
        entries.forEach(function(e){
          if (e.isIntersecting){
            e.target.classList.add('in');
            rio.unobserve(e.target);
          }
        });
      }, {threshold:.16, rootMargin:'0px 0px -35px 0px'});
      reveals.forEach(function(el){ el.classList.add('pre'); rio.observe(el); });
    } else {
      reveals.forEach(function(el){ el.classList.add('in'); });
    }
  }
})();
})();