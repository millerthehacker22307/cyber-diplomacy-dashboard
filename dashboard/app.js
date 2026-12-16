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
    $("countryGrid").querySelectorAll(".country").forEach(el=>el.onclick=()=>{$("filterCountry").value=el.dataset.country;switchView("observatory");applyFilters();});};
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
  map=L.map("map",{worldCopyJump:true}).setView([22,10],2);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:18,attribution:"&copy; OpenStreetMap contributors"}).addTo(map);
  markers=L.layerGroup().addTo(map);
  filtered=all;renderObservatory();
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
