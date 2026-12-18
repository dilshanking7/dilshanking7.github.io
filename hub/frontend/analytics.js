(()=> {
  const API="https://dk7-hub-api.dropping-ai.workers.dev";
  const KEY="dk7_analytics_visitor_v1";
  try {
    let id=localStorage.getItem(KEY);
    if(!id || !/^[a-zA-Z0-9-]{20,80}$/.test(id)){id=crypto.randomUUID();localStorage.setItem(KEY,id)}
    const path=location.pathname.replace(/\/$/,"")||"/";
    fetch(API+"/api/analytics/collect",{method:"POST",mode:"cors",credentials:"omit",keepalive:true,headers:{"content-type":"application/json"},body:JSON.stringify({visitor_id:id,path})}).catch(()=>{});
  } catch (_) { /* Analytics must never interrupt the site. */ }
})();