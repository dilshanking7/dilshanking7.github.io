(() => {
 const root=document.querySelector("[data-hub]"); if(!root)return;
 const grid=root.querySelector("#projectGrid"), search=root.querySelector("#projectSearch"), filter=root.querySelector("#categoryFilter"), status=root.querySelector("#apiStatus"), count=root.querySelector("#projectCount"), empty=root.querySelector("#emptyState");
 let projects=[];
 const safe=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 function render(){
  const q=search.value.trim().toLowerCase(), cat=filter.value;
  const visible=projects.filter(p=>(!q||[p.name,p.category,p.description,...(p.tags||[])].join(" ").toLowerCase().includes(q))&&(!cat||p.category===cat));
  grid.innerHTML=visible.map(p=>'<article class="project-card"><div class="project-meta"><span>'+safe(p.category)+'</span><span class="project-status">'+safe(p.status)+'</span></div><h3>'+safe(p.name)+'</h3><p>'+safe(p.description)+'</p><div class="tags">'+(p.tags||[]).map(t=>'<span>'+safe(t)+'</span>').join("")+'</div><a class="project-link" href="'+safe(p.url)+'" target="_blank" rel="noopener noreferrer">Visit project ↗</a></article>').join("");
  count.textContent=visible.length+" project"+(visible.length===1?"":"s"); empty.hidden=visible.length!==0;
 }
 async function load(){
  try{
   const r=await fetch("./frontend/projects.json",{cache:"no-cache"}); if(!r.ok)throw Error("Project catalogue could not be loaded");
   projects=await r.json(); const cats=[...new Set(projects.map(p=>p.category))].sort();
   filter.innerHTML='<option value="">All categories</option>'+cats.map(c=>'<option value="'+safe(c)+'">'+safe(c)+'</option>').join(""); render();
  }catch(e){status.textContent=e.message;status.dataset.state="error";empty.hidden=false;empty.textContent=e.message;}
 }
 async function checkApi(){
  const base=(window.DK7_API_BASE||"").replace(/\/$/,"");
  if(!base){status.textContent="Catalogue online · Rust API not connected yet";status.dataset.state="local";return;}
  try{const r=await fetch(base+"/api/health",{headers:{Accept:"application/json"}});if(!r.ok)throw Error();const d=await r.json();status.textContent=d.ok?"Rust API connected":"API needs attention";status.dataset.state=d.ok?"ok":"error";}
  catch(_){status.textContent="API unavailable · Static catalogue still works";status.dataset.state="error";}
 }
 search.addEventListener("input",render);filter.addEventListener("change",render);load();checkApi();
})();
