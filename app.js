(function(){
  const APP_VERSION = "20261130-1439-goal65";
  const MILESTONES = [{"value": 2.04, "label": "+50%"}, {"value": 2.72, "label": "2\u00d7"}, {"value": 4.08, "label": "3\u00d7"}, {"value": 10.0, "label": "$10"}, {"value": 20.0, "label": "$20"}, {"value": 40.0, "label": "$40"}, {"value": 67.13, "label": "Goal"}];
  const REFRESH_MS = 15000;
  const root = document.querySelector("main");
  const mint = root.dataset.mint;
  const qty = Number(root.dataset.qty);
  const cost = Number(root.dataset.cost);
  const cash = Number(root.dataset.cash);
  const target = Number(root.dataset.target);
  const fallbackPrice = Number(root.dataset.price);
  const fallbackUpdated = root.dataset.updated;
  const money = n => (n<0?"-":"") + "$" + Math.abs(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  const madrid = d => d.toLocaleString("en-GB",{timeZone:"Europe/Madrid",day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).replace(",", "") + " Madrid";
  function setText(id, t){ const el=document.getElementById(id); if(el) el.textContent=t; }
  function render(price, live){
    if(!(price>0)) price = fallbackPrice;
    const hold = qty * price;
    const holdShow = Math.round(hold * 100) / 100;
    const total = Math.round((hold + cash) * 100) / 100;
    const toGo = Math.round((target - total) * 100) / 100;
    const pct = target>0 ? Math.max(0, Math.min(100, total/target*100)) : 0;
    const pnl = holdShow - cost;
    const pnlPct = cost ? (pnl/cost*100) : 0;
    let pnlTxt, cls="";
    if(pnl>0){ pnlTxt = "+"+money(pnl)+" ("+(pnlPct>=0?"+":"")+pnlPct.toFixed(0)+"%) vs "+money(cost)+" cost"; cls="up"; }
    else if(pnl<0){ pnlTxt = "−"+money(Math.abs(pnl))+" ("+pnlPct.toFixed(0)+"%) vs "+money(cost)+" cost"; cls="dn"; }
    else { pnlTxt = money(0)+" vs "+money(cost)+" cost"; }
    setText("total", money(total));
    setText("of", money(total)+" of "+money(target));
    setText("togo", money(toGo)+" to go");
    setText("hold", money(holdShow));
    const pnlEl=document.getElementById("pnl");
    if(pnlEl){ pnlEl.textContent=pnlTxt; pnlEl.className="pnl "+cls; }
    const bar=document.getElementById("bar");
    const wrap=document.getElementById("barwrap");
    if(bar) bar.style.width=pct.toFixed(2)+"%";
    if(wrap) wrap.setAttribute("aria-valuenow", pct.toFixed(1));
    let html="";
    let seenNext=false;
    for(const m of MILESTONES){
      const t=Number(m.value);
      const hit=total+1e-9>=t;
      let state="soon", right=money(Math.max(0,t-total))+" to go";
      if(hit){ state="hit"; right="Reached"; }
      else if(!seenNext){ state="next"; seenNext=true; }
      html += '<div class="ms '+state+'"><div class="ms-l"><span class="pip"></span><span class="ms-val">'+money(t)+'</span><span class="ms-tag">'+String(m.label||"").replace(/</g,"")+'</span></div><div class="ms-r">'+right+'</div></div>';
    }
    const ms=document.getElementById("ms"); if(ms) ms.innerHTML=html;
    const upd=document.getElementById("upd");
    if(upd) upd.textContent = live ? ("Updated "+madrid(new Date())) : ("Updated "+fallbackUpdated+" · snapshot");
  }
  async function tick(){
    const warn=document.getElementById("warn");
    try{
      const r=await fetch("https://lite-api.jup.ag/price/v3?ids="+encodeURIComponent(mint),{cache:"no-store"});
      if(!r.ok) throw new Error("price "+r.status);
      const d=await r.json();
      const px=d && d[mint] && d[mint].usdPrice;
      if(!(typeof px==="number" && px>0)) throw new Error("no price");
      render(px, true);
      if(warn) warn.style.display="none";
    }catch(e){
      render(fallbackPrice, false);
      if(warn){ warn.style.display="block"; warn.textContent="Live price unavailable — showing last snapshot."; }
    }
  }
  async function checkUpdate(){
    try{
      const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});
      if(!r.ok) return;
      const remote=(await r.json()).version;
      if(remote && remote!==APP_VERSION && sessionStorage.getItem("fomo-updated-to")!==remote){
        sessionStorage.setItem("fomo-updated-to", remote);
        location.replace(location.pathname+"?u="+encodeURIComponent(remote));
      }
    }catch(e){}
  }
  tick();
  setInterval(tick, REFRESH_MS);
  document.addEventListener("visibilitychange", ()=>{ if(!document.hidden){ checkUpdate(); tick(); } });
  if(location.protocol!=="file:") checkUpdate();
})();

