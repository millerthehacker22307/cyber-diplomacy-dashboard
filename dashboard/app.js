"use strict";
/* CYBER ATLAS Phase 1 — evidence-first cyber diplomacy intelligence */
const COLORS={ransomware:"#f87171",destructive:"#ef4444",espionage:"#a78bfa",data_theft:"#2dd4bf",data_breach:"#38bdf8",supply_chain:"#facc15",ddos:"#f472b6",wiper:"#fb923c",sabotage:"#facc15",malware:"#fb923c",theft:"#34d399",outage:"#93a4bd"};
let all=[],map=null,markers=null,shown=50,filtered=[];
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&#34;").replaceAll("'","&#39;");
const pretty=t=>String(t||"").replaceAll("_"," ");
function sourceLevel(i){
  const s=(i.source_name||"").toLowerCase();
  if(i.attribution_status==="disputed")return["D","Unverified / disputed"];
  if(/cert|cisa|sec|house|oversight|crs|government|ministry|un |unidir|enisa/.test(s)&&!/eurepoc/.test(s))return["A","Primary official"];
  if(/eurepoc|enisa|unidir|repository/.test(s))return["B","Institutional"];
  return["C","Secondary reporting"];
}
const AGREEMENTS=[
 ["Budapest Convention on Cybercrime","Council of Europe treaty opened for signature 23 November 2001; in force 1 July 2004. Harmonises cybercrime law and international cooperation. India is not a party.","https://www.coe.int/en/web/cybercrime/the-budapest-convention"],
 ["UN Convention against Cybercrime","Adopted by the UN General Assembly in December 2024; opened for signature in Hanoi on 25 October 2025. Enters into force 90 days after the 40th ratification — check current status before relying on it.","https://www.unodc.org/unodc/en/cybercrime/convention/home.html"],
 ["Paris Call for Trust and Security in Cyberspace","Launched by France in November 2018. Nine voluntary principles supported by states, companies and civil society.","https://pariscall.international/en/"],
 ["India–EU Cyber Dialogue","Eighth dialogue held 20 March 2025 in New Delhi (MEA Cyber Diplomacy Division with EEAS/DG CONNECT), covering threat landscape, critical infrastructure, 6G standardisation and capacity building.","https://www.mea.gov.in/press-releases?dtl/39250/Eighth_IndiaEU_Cyber_Dialogue_March_20_2025"],
 ["U.S.–India Cyber Dialogue","Bilateral cyber cooperation covering norms of responsible state behaviour, combating cybercrime, technical/law-enforcement cooperation and capacity building (resumption commended in the 2015 Strategic & Commercial Dialogue joint statement).","https://www.mea.gov.in/bilateral-documents?dtl/25834/Joint_Statement_on_the_First_USIndia_Strategic_and_Commercial_Dialogue_Washington_DC_September_22_2015"],
 ["Tallinn Manual","Academic, non-binding study (NATO CCDCOE) of how existing international law applies to cyber operations. Guidance, not a treaty.","https://ccdcoe.org/research/tallinn-manual/"],
];
const GOVERNANCE=[
 ["UN Group of Governmental Experts (GGE)","Expert process whose 2013 report affirmed international law applies in cyberspace and whose 2015 report set out the 11 voluntary norms of responsible State behaviour.","https://disarmament.unoda.org/group-of-governmental-experts/"],
 ["UN Open-Ended Working Group (OEWG)","Inclusive process open to all UN member states; the 2021–2025 OEWG adopted its final consensus report in July 2025 and recommended a permanent Global Mechanism.","https://meetings.unoda.org/open-ended-working-group-on-information-and-communication-technologies-2021"],
 ["UN Global Mechanism","Permanent institutional framework for continued dialogue on ICT security and responsible State behaviour, succeeding the OEWG process from 2026.","https://meetings.unoda.org/"],
 ["Confidence-Building & Capacity-Building","Two of the five pillars carried through UN processes, alongside threats, norms/international law — practical cooperation to reduce misperception and build state capacity.","https://disarmament.unoda.org/ict-security/"],
];
const INSTITUTIONS=[
 ["CERT-In","Indian Computer Emergency Response Team — national incident response and advisories.","https://www.cert-in.org.in/"],
 ["MeitY","Ministry of Electronics & Information Technology — digital policy and cybersecurity programmes.","https://www.meity.gov.in/"],
 ["NCIIPC","National Critical Information Infrastructure Protection Centre.","https://www.nciipc.gov.in/"],
 ["MEA — Cyber Diplomacy Division","Ministry of External Affairs division leading India's cyber dialogues and multilateral engagement.","https://www.mea.gov.in/"],
];
const LIBRARY=[
 ["UNIDIR Cyber Policy Portal","Profiles of all 193 UN Member States and selected organisations, with linked primary policy documents.","https://cyberpolicyportal.unidir.org/"],
 ["UN Digital Library","UN resolutions, GGE/OEWG reports and official submissions.","https://digitallibrary.un.org/"],
 ["CISA Known Exploited Vulnerabilities","Authoritative catalogue of vulnerabilities known to be exploited.","https://www.cisa.gov/known-exploited-vulnerabilities-catalog"],
 ["National Vulnerability Database","NIST NVD — CVE records and vulnerability data.","https://nvd.nist.gov/"],
 ["ENISA Threat Landscape","EU Agency for Cybersecurity threat categorisation and sector analysis.","https://www.enisa.europa.eu/publications/enisa-threat-landscape-2025"],
 ["CERT-In Advisories","India's official incident advisories and directions.","https://www.cert-in.org.in/"],
 ["EuRepoC","European Repository of Cyber Incidents — source dataset for much of this observatory.","https://eurepoc.eu/"],
];
function cards(id,data){$(id).innerHTML=data.map(([t,p,u])=>`<article class="card"><h3>${esc(t)}</h3><p>${esc(p)}</p><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">Official / source link ↗</a></article>`).join("");}
function countBy(arr,fn){const c={};for(const x of arr){const k=fn(x);if(k)c[k]=(c[k]||0)+1;}return c;}
function bars(id,counts,limit=14){
  const e=Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,limit);
  const max=Math.max(...e.map(x=>x[1]),1);
  $(id).innerHTML=e.map(([l,v])=>`<div class="bar-row"><span title="${esc(l)}">${esc(pretty(l))}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round(v/max*100)}%"></span></span><span class="bar-value">${v.toLocaleString()}</span></div>`).join("")||'<p class="note">No data.</p>';
}
function incidentHtml(i){
  const [lvl]=sourceLevel(i);
  return `<article class="incident" data-id="${i.id}"><h4>${esc(i.title)}</h4>
  <div class="meta"><span class="tag">${esc(pretty(i.incident_type))}</span><span class="tag gold">Source ${lvl}</span><span class="tag">${esc(i.attribution_status)}</span>
  ${esc(i.incident_date)} · ${esc(i.target_country)}${i.target_organisation?" · "+esc(i.target_organisation):""}</div>
  <p>${esc((i.summary||"").slice(0,240))}</p></article>`;
}
function bindIncidents(scope){scope.querySelectorAll(".incident").forEach(el=>el.onclick=()=>openModal(+el.dataset.id));}
function openModal(id){
  const i=all.find(x=>x.id===id);if(!i)return;
  const [lvl,lvlName]=sourceLevel(i);
  $("modalBody").innerHTML=`<p class="kicker">INCIDENT INVESTIGATION · #${i.id}</p><h2>${esc(i.title)}</h2>
  <p>${esc(i.summary||"")}</p>
  <dl class="kv">
  <dt>Date</dt><dd>${esc(i.incident_date)}${i.end_date?" – "+esc(i.end_date):""}</dd>
  <dt>Target country</dt><dd>${esc(i.target_country)}</dd>
  <dt>Sector</dt><dd>${esc(pretty(i.target_sector)||"—")}</dd>
  <dt>Organisation</dt><dd>${esc(i.target_organisation||"—")}</dd>
  <dt>Type</dt><dd>${esc(pretty(i.incident_type))}</dd>
  <dt>Impact</dt><dd>${esc(i.impact||"Not documented in dataset")}</dd>
  <dt>Attribution status</dt><dd>${esc(i.attribution_status)}${i.attributed_actor?" · Actor as reported: "+esc(i.attributed_actor):""}${i.attributed_country?" ("+esc(i.attributed_country)+")":""}</dd>
  <dt>Evidence level</dt><dd><b class="lvl">${lvl}</b> ${esc(lvlName)}</dd>
  <dt>Source</dt><dd><a href="${esc(i.source_url)}" target="_blank" rel="noopener noreferrer">${esc(i.source_name)} ↗</a></dd>
  </dl>
  <h3>Incident → Diplomatic Consequence pipeline</h3>
  <div class="pipeline">
    <div class="pipe"><b>1 · Incident</b>${esc(pretty(i.incident_type))} · ${esc(i.incident_date)}</div><span class="pipe-arrow">→</span>
    <div class="pipe"><b>2 · Evidence</b>Level ${lvl} — ${esc(lvlName)} (${esc(i.source_name)})</div><span class="pipe-arrow">→</span>
    <div class="pipe"><b>3 · Attribution claim</b>${esc(i.attribution_status)}${i.attributed_actor?" · "+esc(i.attributed_actor):" · no actor established in dataset"}</div><span class="pipe-arrow">→</span>
    <div class="pipe"><b>4 · Diplomatic consequence</b>Not documented in this dataset — requires a separate official diplomatic record before any claim is published.</div>
  </div>
  <p class="disclaimer">Attribution shown is as publicly reported by the linked source. Attribution to an actor or country is not the same as independently established state responsibility. Verify against the primary source before citing.</p>`;
  $("modal").classList.remove("hidden");
}
$("modalClose").onclick=()=>$("modal").classList.add("hidden");
$("modal").onclick=e=>{if(e.target.id==="modal")$("modal").classList.add("hidden");};
function applyFilters(){
  const q=$("searchBox").value.toLowerCase(),c=$("filterCountry").value,t=$("filterType").value,y=$("filterYear").value;
  filtered=all.filter(i=>(!c||i.target_country===c)&&(!t||i.incident_type===t)&&(!y||String(i.incident_date).startsWith(y))&&
    (!q||[i.title,i.target_organisation,i.target_country,i.attributed_actor,i.summary].join(" ").toLowerCase().includes(q)));
  shown=50;renderObservatory();
}
function renderObservatory(){
  $("listCount").textContent=`${filtered.length.toLocaleString()} incidents`;
  const sorted=[...filtered].sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date)));
  $("incidentList").innerHTML=sorted.slice(0,shown).map(incidentHtml).join("")||'<p class="note">No incidents match.</p>';
  bindIncidents($("incidentList"));
  $("loadMore").style.display=shown<sorted.length?"":"none";
  if(markers){markers.clearLayers();
    const plotted=filtered.filter(i=>typeof i.latitude==="number"&&typeof i.longitude==="number");
    for(const i of plotted.slice(0,2500)){
      L.circleMarker([i.latitude,i.longitude],{radius:6,color:COLORS[i.incident_type]||"#93a4bd",weight:1.5,fillColor:COLORS[i.incident_type]||"#93a4bd",fillOpacity:.55})
       .bindPopup(`<b>${esc(i.title)}</b><br>${esc(i.incident_date)} · ${esc(i.target_country)}<br><a href="${esc(i.source_url)}" target="_blank" rel="noopener noreferrer">Source: ${esc(i.source_name)}</a>`)
       .addTo(markers);
    }
    $("mapNote").textContent=`Showing ${Math.min(plotted.length,2500).toLocaleString()} of ${filtered.length.toLocaleString()} filtered incidents. Bulk rows use country-centroid pins. Click a marker for source.`;
  }
}
function switchView(name){
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));
  document.querySelectorAll("#nav button").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  if(name==="observatory"&&map)setTimeout(()=>map.invalidateSize(),50);
  window.scrollTo({top:0});
}
document.querySelectorAll("#nav button").forEach(b=>b.onclick=()=>switchView(b.dataset.view));
async function load(){
  try{const r=await fetch("/api/incidents");if(!r.ok)throw 0;all=await r.json();$("dataSource").textContent="Live API data";}
  catch{const r=await fetch("data/incidents.json");if(!r.ok)throw new Error("snapshot "+r.status);all=await r.json();$("dataSource").textContent=`Dataset snapshot · ${all.length.toLocaleString()} incidents`;}
  const years=all.map(i=>String(i.incident_date).slice(0,4)).filter(Boolean).sort();
  $("statTotal").textContent=all.length.toLocaleString();
  $("statCountries").textContent=new Set(all.map(i=>i.target_country)).size;
  $("statIndia").textContent=all.filter(i=>i.target_country==="India").length;
  $("statYears").textContent=`${years[0]}–${years[years.length-1]}`;
  $("statTypes").textContent=new Set(all.map(i=>i.incident_type)).size;
  $("statSources").textContent=all.filter(i=>i.source_url).length.toLocaleString();
  bars("chartByType",countBy(all,i=>i.incident_type));
  const byYear=countBy(all,i=>String(i.incident_date).slice(0,4));
  $("chartByYear").innerHTML=Object.entries(byYear).sort().map(([l,v])=>`<div class="bar-row"><span>${l}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round(v/Math.max(...Object.values(byYear))*100)}%"></span></span><span class="bar-value">${v}</span></div>`).join("");
  bars("topCountries",countBy(all.filter(i=>!["Global","Unknown"].includes(i.target_country)),i=>i.target_country),10);
  const latest=[...all].sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date))).slice(0,8);
  $("latestList").innerHTML=latest.map(incidentHtml).join("");bindIncidents($("latestList"));
  // filters
  const fill=(id,vals)=>{for(const v of vals){const o=document.createElement("option");o.value=v;o.textContent=pretty(v);$(id).appendChild(o);}};
  fill("filterCountry",[...new Set(all.map(i=>i.target_country))].sort());
  fill("filterType",[...new Set(all.map(i=>i.incident_type))].sort());
  fill("filterYear",[...new Set(years)].sort().reverse());
  // countries
  const cc=countBy(all,i=>i.target_country);
  const renderCountries=q=>{$("countryGrid").innerHTML=Object.entries(cc).filter(([c])=>c.toLowerCase().includes(q)).sort((a,b)=>b[1]-a[1])
    .map(([c,n])=>{const types=countBy(all.filter(i=>i.target_country===c),i=>i.incident_type);const top=Object.entries(types).sort((a,b)=>b[1]-a[1])[0];
    return `<div class="country" data-country="${esc(c)}"><b>${n.toLocaleString()}</b>${esc(c)}<div class="meta">Top type: ${esc(pretty(top?top[0]:"—"))}</div></div>`;}).join("");
    $("countryGrid").querySelectorAll(".country").forEach(el=>el.onclick=()=>openCountryReport(el.dataset.country));};
  renderCountries("");$("countrySearch").oninput=e=>renderCountries(e.target.value.toLowerCase());
  // india
  const india=all.filter(i=>i.target_country==="India");
  $("indiaSummary").textContent=`${india.length} documented incidents targeting India in this dataset, each linked to its public source, alongside India's national institutions and cyber diplomacy engagement.`;
  bars("indiaByType",countBy(india,i=>i.incident_type),10);
  const iy=countBy(india,i=>String(i.incident_date).slice(0,4));
  $("indiaByYear").innerHTML=Object.entries(iy).sort().map(([l,v])=>`<div class="bar-row"><span>${l}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round(v/Math.max(...Object.values(iy),1)*100)}%"></span></span><span class="bar-value">${v}</span></div>`).join("");
  cards("indiaInstitutions",INSTITUTIONS);
  $("indiaList").innerHTML=[...india].sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date))).slice(0,30).map(incidentHtml).join("");
  bindIncidents($("indiaList"));
  cards("agreementCards",AGREEMENTS);cards("governanceCards",GOVERNANCE);cards("libraryCards",LIBRARY);
  filtered=all;renderCommandCenter();renderObservatory();
  if(window.L){try{
    map=L.map("map",{worldCopyJump:true}).setView([22,10],2);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"&copy; OpenStreetMap contributors"}).addTo(map);
    markers=L.layerGroup().addTo(map);renderObservatory();
  }catch(e){/* map library unavailable — charts and lists above still work */}}
}
for(const id of["searchBox","filterCountry","filterType","filterYear"])$(id).addEventListener("input",applyFilters);
$("filterReset").onclick=()=>{$("searchBox").value="";$("filterCountry").value="";$("filterType").value="";$("filterYear").value="";applyFilters();};
$("loadMore").onclick=()=>{shown+=50;renderObservatory();};
document.addEventListener("DOMContentLoaded",()=>{load().then(()=>{
  document.querySelectorAll(".skeleton").forEach(e=>e.classList.remove("skeleton"));
  const india=all.filter(i=>i.target_country==="India");
  if($("indiaTotal"))$("indiaTotal").textContent=india.length;
  if($("indiaShare"))$("indiaShare").textContent=(india.length/all.length*100).toFixed(1)+"%";
  const cc=countBy(all.filter(i=>!["Global","Unknown"].includes(i.target_country)),i=>i.target_country);
  const max=Math.max(...Object.values(cc));
  const scores=Object.entries(cc).map(([c,n])=>{const types=new Set(all.filter(i=>i.target_country===c).map(i=>i.incident_type)).size;
    return[c,Math.round(60*Math.log10(n+1)/Math.log10(max+1)+40*types/12),n,types];}).sort((a,b)=>b[1]-a[1]).slice(0,15);
  if($("scorecardList"))$("scorecardList").innerHTML=scores.map(([c,sc,n,t])=>`<div class="bar-row"><span>${esc(c)}</span><span class="bar-track"><span class="bar-fill" style="width:${sc}%"></span></span><span class="bar-value">${sc}</span></div><p class="note" style="margin:0 0 8px">${n} documented incidents · ${t} types</p>`).join("");
}).catch(err=>{const b=$("loadError");b.classList.remove("hidden");b.textContent="Data failed to load — check connection and reload. ("+err.message+")";$("dataSource").textContent="Data failed to load";});});
document.addEventListener("click",e=>{if(e.target.id==="simReveal")$("simNotes").classList.toggle("hidden");});

/* Command-center charts — all computed from real dataset */
function topEntries(counts,n){return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,n);}
function renderCommandCenter(){
  const byType=countBy(all,i=>i.incident_type), byYear=countBy(all,i=>String(i.incident_date).slice(0,4));
  const total=all.length;
  if($("statRansom"))$("statRansom").textContent=(byType.ransomware||0).toLocaleString();
  const yrs=Object.keys(byYear).sort(); if($("ccSpan"))$("ccSpan").textContent=yrs[0]+"–"+yrs[yrs.length-1];
  const asia=new Set(["India","China","Pakistan","Japan","Korea, Republic of","Iran, Islamic Republic of","Israel","Indonesia","Thailand","Vietnam","Philippines","Bangladesh","Sri Lanka","Nepal","Myanmar","Malaysia","Singapore","Taiwan","Hong Kong","Saudi Arabia","United Arab Emirates","Qatar","Kuwait","Iraq","Afghanistan","Kazakhstan","Uzbekistan","Turkey","Türkiye"]);
  if($("stackIndia"))$("stackIndia").textContent=all.filter(i=>i.target_country==="India").length;
  if($("stackAsia"))$("stackAsia").textContent=all.filter(i=>asia.has(i.target_country)).length.toLocaleString();
  if($("stack2020"))$("stack2020").textContent=all.filter(i=>String(i.incident_date)>="2020").length.toLocaleString();
  if($("stackAttr"))$("stackAttr").textContent=all.filter(i=>i.attributed_actor||i.attributed_country).length.toLocaleString();
  // radar (top 6 types, share %)
  const rt=topEntries(byType,6), cx=140,cy=125,R=88;
  const pt=(k,f)=>{const a=-Math.PI/2+k*2*Math.PI/rt.length;return[cx+Math.cos(a)*R*f,cy+Math.sin(a)*R*f];};
  let radar=`<svg viewBox="0 0 280 250" width="100%">`;
  for(const f of[.33,.66,1])radar+=`<polygon points="${rt.map((_,k)=>pt(k,f).join(",")).join(" ")}" fill="none" stroke="#1E3A4A"/>`;
  radar+=`<polygon points="${rt.map(([t,v],k)=>pt(k,v/rt[0][1]).join(",")).join(" ")}" fill="rgba(16,185,129,.28)" stroke="#35D399" stroke-width="2" style="filter:drop-shadow(0 0 8px rgba(53,211,153,.7))"/>`;
  rt.forEach(([t,v],k)=>{const[x,y]=pt(k,1.22);radar+=`<text x="${x}" y="${y}" fill="#D5E8DE" font-size="11" text-anchor="middle">${esc(pretty(t))} ${Math.round(v/total*100)}%</text>`;});
  $("radarChart").innerHTML=radar+"</svg>";
  // donut (top 5 + other)
  const dt=topEntries(byType,5), other=total-dt.reduce((s,x)=>s+x[1],0);
  const segs=[...dt,["other",other]], cols=["#10B981","#D6B56D","#38bdf8","#a78bfa","#f87171","#475569"];
  let a0=-Math.PI/2, donut=`<svg viewBox="0 0 220 220" width="100%">`;
  segs.forEach(([t,v],k)=>{const a1=a0+v/total*2*Math.PI,large=v/total>.5?1:0;
    const P=(a,r)=>[110+Math.cos(a)*r,110+Math.sin(a)*r];
    donut+=`<path d="M${P(a0,92)} A92 92 0 ${large} 1 ${P(a1,92)} L${P(a1,58)} A58 58 0 ${large} 0 ${P(a0,58)} Z" fill="${cols[k]}" opacity=".92"/>`;a0=a1;});
  donut+=`<text x="110" y="106" fill="#fff" font-size="24" font-weight="800" text-anchor="middle">${total.toLocaleString()}</text><text x="110" y="128" fill="#9CB9AA" font-size="11" text-anchor="middle">incidents</text></svg>`;
  $("donutChart").innerHTML=donut;
  $("donutLegend").innerHTML=segs.map(([t,v],k)=>`<span><i style="background:${cols[k]}"></i>${esc(pretty(t))} ${v.toLocaleString()}</span>`).join("");
  // trend line (glowing, by year)
  const ye=Object.entries(byYear).sort(), maxY=Math.max(...ye.map(x=>x[1]));
  const X=k=>34+k*(560-50)/(ye.length-1), Y=v=>190-v/maxY*160;
  const line=ye.map(([,v],k)=>`${X(k)},${Y(v)}`).join(" ");
  $("trendChart").innerHTML=`<svg viewBox="0 0 560 220" width="100%"><polygon points="34,190 ${line} ${X(ye.length-1)},190" fill="rgba(16,185,129,.16)"/><polyline points="${line}" fill="none" stroke="#35D399" stroke-width="2.5" style="filter:drop-shadow(0 0 7px rgba(53,211,153,.9))"/>${ye.map(([y,v],k)=>k%5===0||k===ye.length-1?`<text x="${X(k)}" y="212" fill="#9CB9AA" font-size="10" text-anchor="middle">${y}</text><circle cx="${X(k)}" cy="${Y(v)}" r="3" fill="#D6B56D"/><text x="${X(k)}" y="${Y(v)-8}" fill="#D5E8DE" font-size="10" text-anchor="middle">${v}</text>`:"").join("")}</svg>`;
  // type bars (green vectors)
  const tb=topEntries(byType,8), maxT=tb[0][1];
  $("typeBars").innerHTML=`<svg viewBox="0 0 560 ${tb.length*34}" width="100%">${tb.map(([t,v],k)=>`<text x="0" y="${k*34+16}" fill="#D5E8DE" font-size="12">${esc(pretty(t))}</text><rect x="130" y="${k*34+4}" width="${Math.max(4,v/maxT*360)}" height="16" rx="4" fill="${COLORS[t]||"#10B981"}" style="filter:drop-shadow(0 0 6px rgba(16,185,129,.6))"/><text x="${138+v/maxT*360}" y="${k*34+17}" fill="#D6B56D" font-size="12">${v.toLocaleString()}</text>`).join("")}</svg>`;
  // sector gauges (top 4 sectors, share ring)
  const prettySector=s=>pretty(String(s).split("__")[0]).replace("corporate targets","corporate");
  const sg=topEntries(countBy(all,i=>prettySector(i.target_sector||"unknown")),4);
  $("sectorGauges").innerHTML=sg.map(([s,v])=>{const p=v/total,C=2*Math.PI*34;
    return `<div class="gauge"><svg viewBox="0 0 90 90" width="86"><circle cx="45" cy="45" r="34" fill="none" stroke="#12283D" stroke-width="9"/><circle cx="45" cy="45" r="34" fill="none" stroke="#10B981" stroke-width="9" stroke-linecap="round" stroke-dasharray="${p*C} ${C}" transform="rotate(-90 45 45)" style="filter:drop-shadow(0 0 6px rgba(16,185,129,.7))"/><text x="45" y="50" fill="#fff" font-size="15" font-weight="800" text-anchor="middle">${Math.round(p*100)}%</text></svg><b>${v.toLocaleString()}</b><span>${esc(s)}</span></div>`;}).join("");
  // feed table (latest documented, real records)
  const feed=[...all].sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date))).slice(0,10);
  $("feedTable").innerHTML=`<table class="feed-table"><tr><th>Date</th><th>Incident</th><th>Country</th><th>Type</th><th>Source</th></tr>${feed.map(i=>`<tr data-id="${i.id}"><td>${esc(i.incident_date)}</td><td>${esc(i.title)}</td><td>${esc(i.target_country)}</td><td><span class="tag">${esc(pretty(i.incident_type))}</span></td><td>${esc(i.source_name)}</td></tr>`).join("")}</table>`;
  $("feedTable").querySelectorAll("tr[data-id]").forEach(r=>r.onclick=()=>openModal(+r.dataset.id));
  // sparklines in KPI cards (year trend)
  document.querySelectorAll(".kpi").forEach((card,k)=>{
    const c=document.createElement("canvas");c.width=110;c.height=30;c.className="spark";card.appendChild(c);
    const ctx=c.getContext("2d"),vals=ye.map(x=>x[1]);
    ctx.strokeStyle=k%2?"#D6B56D":"#35D399";ctx.lineWidth=2;ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=6;ctx.beginPath();
    vals.forEach((v,j)=>{const x=j/(vals.length-1)*106+2,y=27-v/maxY*24;j?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();
  });
  drawArcMap();
}
function drawArcMap(){
  const c=$("arcMap");if(!c)return;const ctx=c.getContext("2d"),W=c.width,H=c.height;
  const X=lon=>(lon+180)/360*W, Y=lat=>(90-lat)/180*H;
  ctx.clearRect(0,0,W,H);
  // graticule
  ctx.strokeStyle="rgba(53,211,153,.10)";ctx.lineWidth=1;
  for(let lon=-180;lon<=180;lon+=30){ctx.beginPath();ctx.moveTo(X(lon),0);ctx.lineTo(X(lon),H);ctx.stroke();}
  for(let lat=-60;lat<=75;lat+=30){ctx.beginPath();ctx.moveTo(0,Y(lat));ctx.lineTo(W,Y(lat));ctx.stroke();}
  // India hotspot glow (real India incidents cluster)
  const india=all.filter(i=>i.target_country==="India"&&typeof i.latitude==="number");
  if(india.length){const gx=X(india[0].longitude),gy=Y(india[0].latitude);
    const g=ctx.createRadialGradient(gx,gy,4,gx,gy,95);
    g.addColorStop(0,"rgba(214,181,109,.55)");g.addColorStop(.45,"rgba(16,185,129,.28)");g.addColorStop(1,"rgba(16,185,129,0)");
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(gx,gy,95,0,7);ctx.fill();
    ctx.fillStyle="#D6B56D";ctx.font="700 13px Inter";ctx.fillText("INDIA · "+india.length,gx+14,gy-14);}
  // incident dots
  for(const i of all){if(typeof i.latitude!=="number")continue;
    ctx.fillStyle=i.incident_type==="ransomware"?"rgba(248,113,113,.85)":"rgba(53,211,153,.55)";
    ctx.beginPath();ctx.arc(X(i.longitude),Y(i.latitude),i.target_country==="India"?3:2,0,7);ctx.fill();}
  // arcs between top targeted countries (centroids from data)
  const cc=countBy(all.filter(i=>!["Global","Unknown"].includes(i.target_country)),i=>i.target_country);
  const tops=topEntries(cc,7).map(([name,n])=>{const rows=all.filter(i=>i.target_country===name&&typeof i.latitude==="number");
    return{name,n,lat:rows.reduce((s,r)=>s+r.latitude,0)/rows.length,lon:rows.reduce((s,r)=>s+r.longitude,0)/rows.length};});
  ctx.lineWidth=1.6;
  for(let a=0;a<tops.length;a++)for(let b=a+1;b<tops.length;b++){
    const p=tops[a],q=tops[b],mx=(X(p.lon)+X(q.lon))/2,my=Math.min(Y(p.lat),Y(q.lat))-70;
    ctx.strokeStyle="rgba(214,181,109,.45)";ctx.shadowColor="#D6B56D";ctx.shadowBlur=6;
    ctx.beginPath();ctx.moveTo(X(p.lon),Y(p.lat));ctx.quadraticCurveTo(mx,my,X(q.lon),Y(q.lat));ctx.stroke();}
  ctx.shadowBlur=0;
  for(const t of tops){ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(X(t.lon),Y(t.lat),4,0,7);ctx.fill();
    ctx.fillStyle="#D5E8DE";ctx.font="11px Inter";ctx.fillText(t.name+" "+t.n,X(t.lon)+7,Y(t.lat)-6);}
}

/* Country intelligence estimate report — documentation-based, no invented threat rating */
function openCountryReport(name){
  const rows=all.filter(i=>i.target_country===name);
  const types=topEntries(countBy(rows,i=>i.incident_type),6);
  const years=topEntries(countBy(rows,i=>String(i.incident_date).slice(0,4)),100).sort();
  const sources=topEntries(countBy(rows,i=>i.source_name),6);
  const sectors=topEntries(countBy(rows,i=>pretty(String(i.target_sector||"unknown").split("__")[0])),5);
  const entities=topEntries(countBy(rows.filter(i=>i.target_organisation),i=>i.target_organisation),10);
  const share=(rows.length/all.length*100).toFixed(1);
  const level=rows.length>=100?"EXTENSIVE":rows.length>=40?"SUBSTANTIAL":rows.length>=15?"MODERATE":"LIMITED";
  const latest=[...rows].sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date))).slice(0,8);
  $("countryReport").innerHTML=`<div class="report-grid">
   <div class="panel cc-panel"><p class="kicker">DOCUMENTATION LEVEL</p><div class="rating">${level}</div>
   <p class="note">Based only on documented records in this dataset — <b>not</b> a threat rating or security-strength judgement.</p>
   <canvas id="countryMiniMap" width="440" height="260" style="width:100%;background:#07111F;border-radius:10px"></canvas>
   <div class="kpi-stack" style="margin-top:12px"><div><b>${rows.length.toLocaleString()}</b><span>Documented incidents (${share}% of dataset)</span></div>
   <div><b>${years.length?years[0][0]+"–"+years[years.length-1][0]:"—"}</b><span>Coverage span</span></div>
   <div><b>${types.length?esc(pretty(types[0][0])):"—"}</b><span>Most documented type</span></div></div>
   <button class="gold-btn" id="reportFilter" style="margin-top:12px">Open in Observatory</button></div>
   <div class="panel cc-panel"><p class="kicker">COUNTRY INTELLIGENCE ESTIMATE</p><h2 style="margin:4px 0">${esc(name)}</h2>
   <div class="tabs"><button data-tab="summary" class="active">Summary</button><button data-tab="report">Report</button><button data-tab="entities">Entities</button></div>
   <div id="tab-summary"><p class="lede">${rows.length.toLocaleString()} documented incidents target ${esc(name)} in this dataset (${share}% of 2,191 records), spanning ${years.length?years[0][0]+"–"+years[years.length-1][0]:"—"}. Most documented type: ${types.length?esc(pretty(types[0][0]))+" ("+types[0][1]+")":"—"}. Counts reflect public documentation, not total real-world activity.</p>
   <h3>By type</h3>${types.map(([t,v])=>`<div class="bar-row" style="display:grid;grid-template-columns:150px 1fr 52px;gap:10px;margin:7px 0"><span>${esc(pretty(t))}</span><span class="bar-track"><span class="bar-fill" style="width:${Math.round(v/types[0][1]*100)}%"></span></span><span class="bar-value">${v}</span></div>`).join("")}
   <h3>Top sectors</h3><p class="note">${sectors.map(([s,v])=>esc(s)+" ("+v+")").join(" · ")||"—"}</p></div>
   <div id="tab-report" class="hidden"><h3>Latest documented incidents</h3><div class="list">${latest.map(incidentHtml).join("")||'<p class="note">No records.</p>'}</div></div>
   <div id="tab-entities" class="hidden"><h3>Most documented target organisations</h3><table class="feed-table"><tr><th>Organisation</th><th>Records</th></tr>${entities.map(([e,v])=>`<tr><td>${esc(e)}</td><td>${v}</td></tr>`).join("")||'<tr><td colspan="2">No named organisations in dataset.</td></tr>'}</table></div></div>
   <div class="panel cc-panel"><h3>Contents</h3><div class="toc">1 · Summary<br>2 · Incident report<br>3 · Entities<br>4 · Sources &amp; evidence</div>
   <h3 style="margin-top:16px">Sources</h3>${sources.map(([s,v])=>`<p class="note"><b style="color:#fff">${esc(s)}</b> — ${v} records</p>`).join("")}
   <p class="note">Every record links to its public source in the Observatory. Attribution is shown only as publicly reported; documentation level is not a threat rating.</p></div></div>`;
  bindIncidents($("countryReport"));
  $("countryReport").querySelectorAll(".tabs button").forEach(b=>b.onclick=()=>{
    $("countryReport").querySelectorAll(".tabs button").forEach(x=>x.classList.toggle("active",x===b));
    for(const t of["summary","report","entities"])$("tab-"+t).classList.toggle("hidden",t!==b.dataset.tab);});
  $("reportFilter").onclick=()=>{$("filterCountry").value=name;switchView("observatory");applyFilters();};
  const c=$("countryMiniMap"),ctx=c.getContext("2d");
  ctx.strokeStyle="rgba(53,211,153,.15)";
  for(let lon=-180;lon<=180;lon+=30){ctx.beginPath();ctx.moveTo((lon+180)/360*440,0);ctx.lineTo((lon+180)/360*440,260);ctx.stroke();}
  for(const i of rows){if(typeof i.latitude!=="number")continue;
    ctx.fillStyle="rgba(214,181,109,.9)";ctx.shadowColor="#D6B56D";ctx.shadowBlur=8;
    ctx.beginPath();ctx.arc((i.longitude+180)/360*440,(90-i.latitude)/180*260,3.5,0,7);ctx.fill();}
  $("countryReport").scrollIntoView({behavior:"smooth"});
}
