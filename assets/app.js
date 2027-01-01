const MODES = ["Spearmace", "Mace", "Diamond SMP", "Sword", "UHC", "High Tier Cart", "Vanilla"];
const SHORT = {"Spearmace":"Spear", "Mace":"Mace", "Diamond SMP":"DiaSMP", "Sword":"Sword", "UHC":"UHC", "High Tier Cart":"HT Cart", "Vanilla":"Vanilla"};
const MODE_ICON = {"Spearmace":"⚡", "Mace":"🔨", "Diamond SMP":"💎", "Sword":"🗡️", "UHC":"🍎", "High Tier Cart":"🛒", "Vanilla":"⛏️"};
const modeLabel = mode => mode === "Overall" ? "🏆 Overall" : `${MODE_ICON[mode]} ${mode}`;
const POINTS = {HT1:60, LT1:45, HT2:30, LT2:20, HT3:10, LT3:6, HT4:4, LT4:3, HT5:2, LT5:1, "N/A":0};
const TITLES = ["Combat Grandmaster", "Combat Master", "Combat Ace"];
const INITIAL = [
  {player:"Chronovar",tiers:{"Spearmace":"LT4",Mace:"LT5","Diamond SMP":"LT4",Sword:"LT4",UHC:"HT4"}},
  {player:"gigabagga",tiers:{"Spearmace":"LT4",Mace:"LT3","Diamond SMP":"HT5",Sword:"LT3",UHC:"LT5"}},
  {player:"wxrple",tiers:{"Spearmace":"LT3",Mace:"LT4","Diamond SMP":"LT4",Sword:"HT5",UHC:"HT5","High Tier Cart":"LT4"}},
  {player:"glidestriker",tiers:{"Spearmace":"HT3",Mace:"LT2","Diamond SMP":"LT3",Sword:"LT3",UHC:"HT4","High Tier Cart":"LT3",Vanilla:"LT3"}},
  {player:"miniiionen",tiers:{"Spearmace":"LT4",Mace:"N/A","Diamond SMP":"N/A",Sword:"HT5",UHC:"HT5","High Tier Cart":"N/A"}},
  {player:"Hieuphoria",tiers:{"Spearmace":"LT3",Mace:"LT4","Diamond SMP":"HT5",Sword:"HT5",UHC:"LT4","High Tier Cart":"HT5"}},
  {player:"Offline875A",tiers:{"Spearmace":"LT4",Mace:"HT5","Diamond SMP":"LT4",Sword:"HT4",UHC:"LT4","High Tier Cart":"HT5"}},
  {player:"Happypickels",tiers:{"Spearmace":"HT4",Mace:"LT4","Diamond SMP":"HT3",Sword:"LT3",UHC:"HT3","High Tier Cart":"HT4",Vanilla:"HT3"}}
];
let players = INITIAL, activeMode = "Overall";
const pointsForTier = tier => POINTS[String(tier || "N/A").toUpperCase()] || 0;
const totalPoints = player => MODES.reduce((sum,mode)=>sum+pointsForTier(player.tiers[mode]),0);
const overallOrder = () => [...players].sort((a,b)=>totalPoints(b)-totalPoints(a)||a.player.localeCompare(b.player));
const titleFor = player => { const place=overallOrder().findIndex(p=>p.player===player.player); return place<3?TITLES[place]:""; };
const esc = value => String(value ?? "").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const tierClass = tier => tier&&tier!=="N/A"?`tier-${String(tier).toLowerCase()}`:"unranked";
const tierMarkup = (mode,tier) => `<span class="tier-cell"><small>${esc(SHORT[mode])}</small><b class="tier ${tierClass(tier)}">${esc(tier||"N/A")}</b></span>`;

document.querySelectorAll("[data-screen]").forEach(el=>el.addEventListener("click",event=>{
  event.preventDefault(); const screen=el.dataset.screen;
  document.querySelectorAll(".screen").forEach(s=>s.classList.toggle("active-screen",s.id===`${screen}-screen`));
  document.querySelectorAll(".nav-tab").forEach(t=>t.classList.toggle("active",t.dataset.screen===screen));
  window.scrollTo({top:0,behavior:"smooth"});
}));

function modeTabs(){
  const items=["Overall",...MODES];
  document.querySelector("#filters").innerHTML=items.map(mode=>`<button class="filter ${activeMode===mode?"active":""}" data-mode="${esc(mode)}"><span class="filter-icon">${mode === "Overall" ? "🏆" : MODE_ICON[mode]}</span>${esc(mode)}</button>`).join("");
  document.querySelector("#board-title").innerHTML=`<span class="active-mode-icon">${activeMode === "Overall" ? "🏆" : MODE_ICON[activeMode]}</span>${esc(activeMode)}`;
  document.querySelectorAll(".filter").forEach(button=>button.addEventListener("click",()=>{
    activeMode=button.dataset.mode; modeTabs(); render();
  }));
}

function renderHome(){
  const top=overallOrder().slice(0,4);
  document.querySelector("#home-top").innerHTML=top.map((p,i)=>`<button class="mini-player" data-player="${esc(p.player)}" style="--i:${i}"><span class="mini-rank">${String(i+1).padStart(2,"0")}</span><img src="https://mc-heads.net/avatar/${encodeURIComponent(p.player)}/64" alt="" loading="lazy"><span class="mini-name">${esc(p.player)}</span><b class="mini-points">${totalPoints(p)} pts</b></button>`).join("");
  document.querySelector("#home-player-count").textContent=String(players.length).padStart(2,"0");
  document.querySelector("#home-tier-count").textContent=String(players.reduce((n,p)=>n+Object.values(p.tiers).filter(t=>t!=="N/A").length,0)).padStart(2,"0");
}

function podiumMarkup(player,place){
  const ranks=["GRANDMASTER","MASTER","ACE"];
  const skin=`https://mc-heads.net/body/${encodeURIComponent(player.player)}/128`;
  const tags=MODES.map(mode=>`<span class="podium-mode"><small>${esc(SHORT[mode])}</small><b class="tier ${tierClass(player.tiers[mode])}">${esc(player.tiers[mode]||"N/A")}</b></span>`).join("");
  return `<button class="podium-card podium-${place+1}" data-player="${esc(player.player)}" style="--podium:${place}"><span class="podium-rank">#${place+1} <i>${ranks[place]}</i></span><img class="podium-skin" src="${skin}" alt="${esc(player.player)} Minecraft skin" loading="lazy" onerror="this.onerror=null;this.src='https://mc-heads.net/avatar/${encodeURIComponent(player.player)}/96'"><span class="podium-name">${esc(player.player)}</span><span class="podium-title">${esc(TITLES[place])}</span><strong class="podium-points">${totalPoints(player)} <small>PTS</small></strong><span class="podium-modes">${tags}</span><span class="podium-hint">VIEW PLAYER ↗</span></button>`;
}

function playerMarkup(player,index){
  const position=overallOrder().findIndex(p=>p.player===player.player)+1, title=titleFor(player);
  return `<article class="player-row" data-player="${esc(player.player)}" tabindex="0" role="button" aria-label="View ${esc(player.player)} details"><div class="player-cell"><span class="rank-no">${String(position).padStart(2,"0")}</span><img class="head" src="https://mc-heads.net/avatar/${encodeURIComponent(player.player)}/64" alt="${esc(player.player)} Minecraft skin" loading="lazy" onerror="this.classList.add('head-missing');this.removeAttribute('src')"><span class="player-name">${esc(player.player)}</span>${title?`<span class="honor-badge">${esc(title)}</span>`:""}</div><div class="tier-cells all-modes">${MODES.map(mode=>tierMarkup(mode,player.tiers[mode]||"N/A")).join("")}</div><strong class="points-cell">${totalPoints(player)} <small>PTS</small></strong><span class="profile-link">DETAILS <b>↗</b></span></article>`;
}

function renderTierBoard(shown,selectedTier){
  return Array.from({length:5},(_,idx)=>{
    const n=idx+1;
    const inTier=shown.filter(player=>{const tier=(player.tiers[activeMode]||"N/A").toUpperCase();return tier!=="N/A"&&Number(tier.slice(-1))===n&&(selectedTier==="All"||tier===selectedTier)}).sort((a,b)=>pointsForTier(b.tiers[activeMode])-pointsForTier(a.tiers[activeMode])||a.player.localeCompare(b.player));
    return `<section class="tier-column"><header class="tier-column-head"><span class="tier-column-icon">${n===1?"✦":"✧"}</span><div><h3>Tier ${n}</h3><small>HT${n} / LT${n}</small></div><b>${String(inTier.length).padStart(2,"0")}</b></header><div class="tier-column-list">${inTier.map((player,i)=>`<button class="mode-player" data-player="${esc(player.player)}"><span class="mode-player-no">${String(i+1).padStart(2,"0")}</span><img src="https://mc-heads.net/avatar/${encodeURIComponent(player.player)}/64" alt="" loading="lazy"><span class="mode-player-name">${esc(player.player)}</span><b class="tier ${tierClass(player.tiers[activeMode])}">${esc(player.tiers[activeMode])}</b></button>`).join("")||`<div class="tier-empty">No players<br>in this tier</div>`}</div></section>`;
  }).join("");
}

function wirePlayerClicks(){
  document.querySelectorAll("[data-player]").forEach(el=>{
    el.onclick=()=>openPlayer(el.dataset.player);
    if(el.tagName!=="BUTTON")el.onkeydown=event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();openPlayer(el.dataset.player);}};
  });
}

function render(){
  const selectedTier=document.querySelector("#tier-filter").value, search=document.querySelector("#search").value.trim().toLowerCase();
  let shown=players.filter(player=>player.player.toLowerCase().includes(search));
  if(activeMode==="Overall"){
    if(selectedTier!=="All")shown=shown.filter(player=>MODES.some(mode=>(player.tiers[mode]||"N/A").toUpperCase()===selectedTier));
    shown.sort((a,b)=>totalPoints(b)-totalPoints(a)||a.player.localeCompare(b.player));
  }else{
    shown=shown.filter(player=>{const tier=(player.tiers[activeMode]||"N/A").toUpperCase();return selectedTier==="All"||tier===selectedTier;});
    shown.sort((a,b)=>pointsForTier(b.tiers[activeMode])-pointsForTier(a.tiers[activeMode])||a.player.localeCompare(b.player));
  }
  const overall=activeMode==="Overall", table=document.querySelector(".table-head"), list=document.querySelector("#player-list"), board=document.querySelector("#tier-board"), podium=document.querySelector("#podium");
  table.style.display=overall?"grid":"none"; list.style.display=overall?"flex":"none"; board.style.display=overall?"none":"grid";
  const showPodium=overall&&selectedTier==="All"&&!search;
  podium.style.display=showPodium?"grid":"none";
  if(showPodium){const leaders=overallOrder().slice(0,3);podium.innerHTML=leaders.map((player,place)=>podiumMarkup(player,place)).join("");list.innerHTML=overallOrder().slice(3).map((player,index)=>playerMarkup(player,index+3)).join("")||`<div class="empty">No other players yet.</div>`;}
  else if(overall){list.innerHTML=shown.map((player,index)=>playerMarkup(player,index)).join("")||`<div class="empty">No players match this tier.</div>`;}
  else board.innerHTML=renderTierBoard(shown,selectedTier);
  const earned=players.reduce((n,p)=>n+Object.values(p.tiers).filter(t=>t!=="N/A").length,0);
  document.querySelector("#player-count").textContent=String(players.length).padStart(2,"0");
  document.querySelector("#test-count").textContent=String(earned).padStart(2,"0");
  document.querySelector("#showing-count").textContent=`SHOWING ${shown.length} / ${players.length}`;
  renderHome(); wirePlayerClicks();
}

function openPlayer(name){
  const player=players.find(p=>p.player===name);if(!player)return;
  const place=overallOrder().findIndex(p=>p.player===name), title=place<3?TITLES[place]:"Ranked player";
  document.querySelector("#dialog-head").src=`https://mc-heads.net/avatar/${encodeURIComponent(name)}/96`;
  document.querySelector("#dialog-head").alt=`${name} Minecraft skin`;
  document.querySelector("#dialog-name").textContent=name;
  document.querySelector("#dialog-rank").textContent=`#${place+1} · ${title} · ${totalPoints(player)} PTS`;
  document.querySelector("#dialog-profile").href=`https://namemc.com/search?q=${encodeURIComponent(name)}`;
  document.querySelector("#dialog-tiers").innerHTML=MODES.map(mode=>`<div class="dialog-tier"><span>${esc(mode)}</span><b class="tier ${tierClass(player.tiers[mode])}">${esc(player.tiers[mode]||"N/A")} <small>${pointsForTier(player.tiers[mode])} pts</small></b></div>`).join("");
  document.querySelector("#player-dialog").showModal();
}

modeTabs();render();
document.querySelector("#search").addEventListener("input",render);
document.querySelector("#tier-filter").addEventListener("change",render);
document.querySelector(".dialog-close").addEventListener("click",()=>document.querySelector("#player-dialog").close());
document.querySelector("#player-dialog").addEventListener("click",event=>{if(event.target===event.currentTarget)event.currentTarget.close();});
fetch("data/results.json").then(response=>response.ok?response.json():Promise.reject()).then(rows=>{
  if(rows.length&&rows[0].tiers){players=rows.map(player=>({player:player.player,tiers:player.tiers}));render();}
  else{const grouped=new Map();rows.forEach(row=>{if(!grouped.has(row.player))grouped.set(row.player,{player:row.player,tiers:{}});grouped.get(row.player).tiers[row.mode]=row.tier.toUpperCase();});if(grouped.size){players=[...grouped.values()];render();}}
}).catch(()=>fetch("/api/results").then(response=>response.ok?response.json():Promise.reject()).then(rows=>{
  const grouped=new Map();
  rows.forEach(row=>{if(!grouped.has(row.player))grouped.set(row.player,{player:row.player,tiers:{}});grouped.get(row.player).tiers[row.mode]=row.tier.toUpperCase();});
  if(grouped.size){players=[...grouped.values()];render();}
}).catch(()=>{}));
