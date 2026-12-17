(() => {
 const root=document.querySelector("[data-hub]"); if(!root)return;
 const grid=root.querySelector("#projectGrid"), search=root.querySelector("#projectSearch"), filter=root.querySelector("#categoryFilter"), status=root.querySelector("#apiStatus"), count=root.querySelector("#projectCount"), empty=root.querySelector("#emptyState");
 let projects=[];
 const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const safeHref=value=>{try{const u=new URL(String(value||""),location.origin);return ["https:","http:"].includes(u.protocol)?u.href:"#";}catch(_){return "#";}};
 function render(){
  const q=search.value.trim().toLowerCase(), cat=filter.value;
  const visible=projects.filter(p=>(!q||[p.name,p.category,p.description,...(p.tags||[])].join(" ").toLowerCase().includes(q))&&(!cat||p.category===cat));
  grid.innerHTML=visible.map(p=>'<article class="project-card"><div class="project-meta"><span>'+safe(p.category)+'</span><span class="project-status">'+safe(p.status)+'</span></div><h3>'+safe(p.name)+'</h3><p>'+safe(p.description)+'</p><div class="tags">'+(p.tags||[]).map(t=>'<span>'+safe(t)+'</span>').join("")+'</div><a class="project-link" href="'+safe(safeHref(p.url))+'" target="_blank" rel="noopener noreferrer">Visit project ↗</a></article>').join("");
  count.textContent=visible.length+" project"+(visible.length===1?"":"s"); empty.hidden=visible.length!==0;
 }
 function setCategories(){
  const cats=[...new Set(projects.map(p=>p.category).filter(Boolean))].sort(),previous=filter.value;
  filter.innerHTML='<option value="">All categories</option>'+cats.map(c=>'<option value="'+safe(c)+'">'+safe(c)+'</option>').join("");
  if(cats.includes(previous))filter.value=previous;
 }
 async function load(){
  try{
   const r=await fetch("./frontend/projects.json",{cache:"no-cache"});if(!r.ok)throw Error("Project catalogue could not be loaded");
   projects=await r.json();
   const base=(window.DK7_API_BASE||"").replace(/\/$/,"");
   if(base){
    try{
     const api=await fetch(base+"/api/projects",{headers:{Accept:"application/json"}});
     if(api.ok){const payload=await api.json();if(payload.ok&&Array.isArray(payload.data)){
      const remote=payload.data.map(p=>({name:p.name,category:p.category||"Other",status:p.status==="published"?"Published":p.status||"Listed",url:p.demo_url||p.source_url||"#",description:p.description||p.tagline||"",tags:[]}));
      const names=new Set(remote.map(p=>p.name.toLowerCase()));projects=[...remote,...projects.filter(p=>!names.has(String(p.name).toLowerCase()))];
     }}
    }catch(_){/* Preserve the static catalogue if the API is offline. */}
   }
   setCategories();render();
  }catch(e){status.textContent=e.message;status.dataset.state="error";empty.hidden=false;empty.textContent=e.message;}
 }
 async function checkApi(){
  const base=(window.DK7_API_BASE||"").replace(/\/$/,"");
  if(!base){status.textContent="Catalogue online · Rust API deployment pending";status.dataset.state="local";return;}
  try{const r=await fetch(base+"/api/health",{headers:{Accept:"application/json"}});if(!r.ok)throw Error();const d=await r.json();status.textContent=d.ok&&d.database_connected?"Rust API + D1 connected":d.ok?"Rust API online · checking database":"API needs attention";status.dataset.state=d.ok&&d.database_connected?"ok":"error";}
  catch(_){status.textContent="Rust API deployment pending · Static catalogue still works";status.dataset.state="error";}
 }
 search.addEventListener("input",render);filter.addEventListener("change",render);load();checkApi();

 // Browser memory game: guest play, with progress stored only on this device.
 const board=document.getElementById("memoryBoard");
 if(board){
  const symbols=["🚀","🎮","🌈","🧩","⚡","🎧"];
  const bestNode=document.getElementById("gameBest");
  const bestKey="dk7hub_memory_best_v1";
  let deck=[],first=null,locked=false,moves=0,pairs=0,turn=0;
  const best=Number(localStorage.getItem(bestKey)||0);
  bestNode.textContent=best?best+" moves":"—";
  function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=crypto.getRandomValues(new Uint32Array(1))[0]%(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
  function updateStats(){document.getElementById("gameMoves").textContent=moves;document.getElementById("gamePairs").textContent=pairs+"/6";}
  function startGame(){
   deck=shuffle([...symbols,...symbols]);first=null;locked=false;moves=0;pairs=0;turn++;
   document.getElementById("gameMessage").textContent="Ready? Find the matching pairs.";
   board.innerHTML=deck.map((symbol,index)=>'<button class="memory-card" type="button" data-index="'+index+'" aria-label="Hidden card '+(index+1)+'"><span class="memory-face memory-back">?</span><span class="memory-face memory-front" aria-hidden="true">'+symbol+'</span></button>').join("");
   updateStats();
  }
  board.addEventListener("click",event=>{
   const card=event.target.closest(".memory-card");
   if(!card||locked||card.classList.contains("revealed")||card.classList.contains("matched"))return;
   const index=Number(card.dataset.index);card.classList.add("revealed");card.setAttribute("aria-label","Revealed card "+deck[index]);
   if(!first){first=card;return;}
   moves++;updateStats();
   const firstIndex=Number(first.dataset.index);
   if(deck[firstIndex]===deck[index]){
    first.classList.add("matched");card.classList.add("matched");first=null;pairs++;updateStats();
    if(pairs===6){
     const old=Number(localStorage.getItem(bestKey)||0);
     if(!old||moves<old){localStorage.setItem(bestKey,String(moves));bestNode.textContent=moves+" moves";}
     document.getElementById("gameMessage").textContent="All pairs matched! Great round — "+moves+" moves.";
    }
   }else{
    locked=true;const previous=first;first=null;
    window.setTimeout(()=>{previous.classList.remove("revealed");card.classList.remove("revealed");previous.setAttribute("aria-label","Hidden card");card.setAttribute("aria-label","Hidden card");locked=false;},720);
   }
  });
  document.getElementById("restartGame").addEventListener("click",startGame);
  startGame();
 }
 // Subtle 3D pointer response for project and creator tiles; disabled for touch/reduced motion.
 if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches && matchMedia("(hover: hover) and (pointer: fine)").matches){
  document.querySelectorAll(".project-card,.ecosystem-grid article,.creator-lock").forEach(card=>{
   card.addEventListener("pointermove",event=>{
    const r=card.getBoundingClientRect(),x=(event.clientX-r.left)/r.width,y=(event.clientY-r.top)/r.height;
    card.style.setProperty("--mx",(x*100)+"%");card.style.setProperty("--my",(y*100)+"%");
    card.style.setProperty("--tilt-y",((x-.5)*5)+"deg");card.style.setProperty("--tilt-x",((.5-y)*4)+"deg");
   });
   card.addEventListener("pointerleave",()=>{card.style.setProperty("--tilt-x","0deg");card.style.setProperty("--tilt-y","0deg");});
  });
 }

})();
