"use strict";
/* CYBER ATLAS Phase 1 — evidence-first cyber diplomacy intelligence */
let all=[],shown=150,filtered=[];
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
function countBy(arr,fn){const c=Object.create(null);for(const x of arr){const k=fn(x);if(k)c[k]=(c[k]||0)+1;}return c;}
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
  <dt>Source</dt><dd><a href="${esc(/^https?:\/\//i.test(i.source_url)?i.source_url:"#")}" target="_blank" rel="noopener noreferrer">${esc(i.source_name)} ↗</a></dd>
  </dl>
  <h3>Incident → Diplomatic Consequence pipeline</h3>
  <div class="pipeline">
    <div class="pipe"><b>1 · Incident</b>${esc(pretty(i.incident_type))} · ${esc(i.incident_date)}</div><span class="pipe-arrow">→</span>
    <div class="pipe"><b>2 · Evidence</b>Level ${lvl} — ${esc(lvlName)} (${esc(i.source_name)})</div><span class="pipe-arrow">→</span>
    <div class="pipe"><b>3 · Attribution claim</b>${esc(i.attribution_status)}${i.attributed_actor?" · "+esc(i.attributed_actor):" · no actor established in dataset"}</div><span class="pipe-arrow">→</span>
    <div class="pipe"><b>4 · Diplomatic consequence</b>Not documented in this dataset — requires a separate official diplomatic record before any claim is published.</div>
  </div>
  <p class="disclaimer">Attribution shown is as publicly reported by the linked source. Attribution to an actor or country is not the same as independently established state responsibility. Verify against the primary source before citing.</p>`;
  $("modal").classList.remove("hidden");$("modalClose").focus();$("modal").firstElementChild.scrollTop=0;
}
$("modalClose").onclick=()=>$("modal").classList.add("hidden");
$("modal").onclick=e=>{if(e.target.id==="modal")$("modal").classList.add("hidden");};
function applyFilters(){
  const q=$("searchBox").value.toLowerCase(),c=$("filterCountry").value,t=$("filterType").value,y=$("filterYear").value;
  filtered=all.filter(i=>(!c||i.target_country===c)&&(!t||i.incident_type===t)&&(!y||String(i.incident_date).startsWith(y))&&
    (!q||[i.title,i.target_organisation,i.target_country,i.attributed_actor,i.summary].join(" ").toLowerCase().includes(q)));
  shown=150;renderObservatory();
}
function renderObservatory(){
  $("listCount").textContent=`${filtered.length.toLocaleString()} incidents`;
  const sorted=[...filtered].sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date)));
  $("incidentList").innerHTML=sorted.slice(0,shown).map(incidentHtml).join("")||'<p class="note">No incidents match.</p>';
  bindIncidents($("incidentList"));
  $("loadMore").style.display=shown<sorted.length?"":"none";
  plot("detailMap",filtered);
  $("mapNote").textContent="Select a marker to filter by target. Coordinates are approximate.";
}
function switchView(name){
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("active",v.id==="view-"+name));
  document.querySelectorAll("#nav button").forEach(b=>b.classList.toggle("active",b.dataset.view===name));
  if(location.hash!=="#"+name)history.replaceState(null,"","#"+name);
  window.scrollTo({top:0});
}
document.querySelectorAll("#nav button").forEach(b=>b.onclick=()=>switchView(b.dataset.view));
async function load(){
  for(const path of ["/api/incidents","data/incidents.json"]){
    try{
      const r=await fetch(path,{signal:AbortSignal.timeout?.(12000)});
      if(!r.ok)continue;
      const data=await r.json();
      if(!Array.isArray(data)||!data.every(i=>Number.isInteger(i?.id)))continue;
      addBriefings(data);
      all=data.sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date))||a.id-b.id);
      $("dataSource").textContent=path.startsWith("/")?"Incident API":"Local data snapshot";
      break;
    }catch{}
  }
  if($("dataSource").textContent.startsWith("Loading"))throw Error("Incident archive unavailable");
  const years=all.map(i=>String(i.incident_date||"").slice(0,4)).filter(Boolean).sort();
  // filters
  const fill=(id,vals)=>{for(const v of vals){const o=document.createElement("option");o.value=v;o.textContent=pretty(v);$(id).appendChild(o);}};
  fill("filterCountry",[...new Set(all.map(i=>i.target_country))].sort());
  fill("filterType",[...new Set(all.map(i=>i.incident_type))].sort());
  fill("filterYear",[...new Set(years)].sort().reverse());
  // countries
  const cc=countBy(all.filter(located),i=>i.target_country);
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
  $("indiaList").innerHTML=[...india].sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date))).map(incidentHtml).join("");
  bindIncidents($("indiaList"));
  cards("agreementCards",AGREEMENTS);cards("governanceCards",GOVERNANCE);cards("libraryCards",LIBRARY);
  fill("period",[...new Set(years)].sort().reverse());
  filtered=all;overview();renderObservatory();
  const initial=location.hash.slice(1);
  if($("view-"+initial))switchView(initial);
}
for(const id of["searchBox","filterCountry","filterType","filterYear"])$(id).addEventListener("input",applyFilters);
$("filterReset").onclick=()=>{$("searchBox").value="";$("filterCountry").value="";$("filterType").value="";$("filterYear").value="";applyFilters();};
$("loadMore").textContent="Load more cases";
$("loadMore").onclick=()=>{shown+=150;renderObservatory();};
document.addEventListener("DOMContentLoaded",()=>{load().then(()=>{
  document.querySelectorAll(".skeleton").forEach(e=>e.classList.remove("skeleton"));
  const india=all.filter(i=>i.target_country==="India");
  if($("indiaTotal"))$("indiaTotal").textContent=india.length;
  if($("indiaShare"))$("indiaShare").textContent=(india.length/(all.length||1)*100).toFixed(1)+"%";
  const cc=countBy(all.filter(i=>located(i)),i=>i.target_country);
  const max=Math.max(1,...Object.values(cc));
  const scores=Object.entries(cc).map(([c,n])=>{const types=new Set(all.filter(i=>i.target_country===c).map(i=>i.incident_type)).size;
    return[c,Math.round(60*Math.log10(n+1)/Math.log10(max+1)+40*types/12),n,types];}).sort((a,b)=>b[1]-a[1]).slice(0,15);
  if($("scorecardList"))$("scorecardList").innerHTML=scores.map(([c,sc,n,t])=>`<div class="bar-row"><span>${esc(c)}</span><span class="bar-track"><span class="bar-fill" style="width:${sc}%"></span></span><span class="bar-value">${sc}</span></div><p class="note" style="margin:0 0 8px">${n} documented incidents · ${t} types</p>`).join("");
}).catch(err=>{const b=$("loadError");b.classList.remove("hidden");b.textContent="Data failed to load — check connection and reload. ("+err.message+")";$("dataSource").textContent="Data failed to load";});});
document.addEventListener("click",e=>{if(e.target.id==="simReveal")$("simNotes").classList.toggle("hidden");});

const excluded=new Set("50 companies and government institutions|?|Africa|California|Caucasus|Connecticut|Eastern Europe|England/Wales|European Union|Florida|Global|ISIS|International Association of Athletics Federations|Interpol|Iowa|Maryland|North America|Ohio|Oregon|South America|Syrian government (Syria Files)|Texas|UNICEF|United Nations|United Nations Organization|Unknown|Utah|Various|West Virginia|Western Europe|Wisconsin".split("|"));
function located(i){
 const t=i.target_country;
 return t&&!excluded.has(t)&&!t.includes("(region)")&&Number.isFinite(i.latitude)&&Number.isFinite(i.longitude)&&!(i.latitude===20&&i.longitude===0);
}
function topEntries(counts,n){return Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,n)}
function drill(country="",type="",year=$("period").value){
 $("filterCountry").value=country;$("filterType").value=type;$("filterYear").value=year;$("searchBox").value="";
 applyFilters();switchView("observatory");
}
function plot(id,rows){
 const points=new Map();
 for(const i of rows.filter(located)){
   const name=i.target_country;
   if(!points.has(name))points.set(name,{name,n:0,coords:new Map()});
   const group=points.get(name),key=i.latitude+","+i.longitude;
   group.n++;group.coords.set(key,(group.coords.get(key)||0)+1);
 }
 const pane=$(id);pane.className="globe";pane.replaceChildren();
 for(const {name,n,coords} of [...points.values()].sort((a,b)=>b.n-a.n)){
  const [lat,lon]=[...coords].sort((a,b)=>b[1]-a[1])[0][0].split(",").map(Number);
  const dot=document.createElement("button");
  dot.className="pin"+(name==="India"?" focus":"");
  dot.title=name+" · "+n;dot.setAttribute("aria-label",dot.title);
  dot.style.cssText="left:"+(lon+180)/3.6+"%;top:"+(89-lat)/1.5+"%;--r:"+(4+Math.sqrt(n)*1.1)+"px";
  dot.onclick=()=>{if(id==="world")drill(name);else{$("filterCountry").value=name;applyFilters()}};
  pane.append(dot);
 }
}
function overview(){
 const year=$("period").value,rows=all.filter(i=>!year||i.incident_date?.startsWith(year));
 const mapped=rows.filter(located),byTarget=countBy(mapped,i=>i.target_country),types=countBy(rows,i=>i.incident_type);
 const series=countBy(all,i=>i.incident_date?.slice(0,4)),values=Object.entries(series).sort();
 const metrics=[["Documented incidents",rows.length],["Mapped targets",Object.keys(byTarget).length],["India records",byTarget.India||0],["Ransomware",types.ransomware||0]];
 $("metrics").innerHTML=metrics.map(([title,n],k)=>{
 const line=Object.entries(countBy(all.filter(i=>[true,!!located(i),i.target_country==="India",i.incident_type==="ransomware"][k]),i=>i.incident_date?.slice(0,4))).sort();
 const m=Object.fromEntries(line),max=Math.max(1,...Object.values(m));
 return '<div><span>'+title+'</span><b>'+n.toLocaleString()+'</b><svg aria-hidden="true" viewBox="0 0 100 36"><polyline fill="none" stroke="currentColor" stroke-width="2" points="'+values.map(([y],j)=>j*100/Math.max(1,values.length-1)+','+(33-(m[y]||0)/max*30)).join(' ')+'"/></svg></div>'
 }).join("");
 plot("world",rows);
 $("mapped").textContent=mapped.length.toLocaleString()+" mapped";
 for(const [id,counts,n] of [["ranking",byTarget,8],["breakdown",types,5]]){
 const top=topEntries(counts,n);
 $(id).innerHTML=top.map(([t,v],k)=>`<button class="rank"><span>${String(k+1).padStart(2,"0")}</span><div>${esc(pretty(t))}<i style="width:${100*v/top[0][1]}%"></i></div><b>${v}</b></button>`).join("")||"<p>No mapped targets</p>";
 [...$(id).children].forEach((el,k)=>{if(top[k])el.onclick=()=>id==="ranking"?drill(top[k][0]):drill("",top[k][0])});
 }
 $("history").innerHTML=values.map(([y,v],k)=>`<button aria-label="${y}, ${v} incidents" title="${y} · ${v}" class="${year===y?'chosen':''}" style="height:${Math.max(3,100*v/Math.max(...Object.values(series)))}%">${k%5===0?'<span>'+y+'</span>':''}</button>`).join("");
 [...$("history").children].forEach((el,k)=>el.onclick=()=>{$("period").value=year===values[k][0]?"":values[k][0];overview()});
 $("recent").innerHTML=rows.slice(0,32).map(i=>`<button class="record" data-id="${i.id}"><time>${esc(i.incident_date)}</time><b>${esc(i.title)}</b><span>${esc(i.target_country)}</span><em>${esc(pretty(i.incident_type))}</em>↗</button>`).join("")||"<p>No records available</p>";
 $("recent").querySelectorAll("button").forEach(b=>b.onclick=()=>openModal(+b.dataset.id));
 $("export").onclick=()=>download(rows);
}
function download(rows){
 if(!rows.length)return;
 const keys=Object.keys(rows[0]);
 const quote=v=>'"'+String(v??"").replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""')+'"';
 const text=[keys,...rows.map(r=>keys.map(k=>r[k]))].map(r=>r.map(quote).join(",")).join("\r\n");
 const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\uFEFF",text],{type:"text/csv;charset=utf-8"}));a.download="cyber-atlas.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$("period").onchange=overview;$("explore").onclick=()=>drill();
$("saveResults").onclick=()=>download(filtered);
document.addEventListener("keydown",e=>{if(e.key==="Escape")$("modalClose").click()});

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
  const latest=[...rows].sort((a,b)=>String(b.incident_date).localeCompare(String(a.incident_date))).slice(0,25);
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
   <div id="tab-summary"><p class="lede">${rows.length.toLocaleString()} documented incidents target ${esc(name)} in this dataset (${share}% of ${all.length.toLocaleString()} records), spanning ${years.length?years[0][0]+"–"+years[years.length-1][0]:"—"}. Most documented type: ${types.length?esc(pretty(types[0][0]))+" ("+types[0][1]+")":"—"}. Counts reflect public documentation, not total real-world activity.</p>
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
  $("reportFilter").onclick=()=>{$("filterReset").click();$("filterCountry").value=name;switchView("observatory");applyFilters();};
  const c=$("countryMiniMap"),ctx=c.getContext("2d");c.style.background="url(world.svg) center/100% 100% no-repeat";
  ctx.strokeStyle="rgba(53,211,153,.15)";
  for(let lon=-180;lon<=180;lon+=30){ctx.beginPath();ctx.moveTo((lon+180)/360*440,0);ctx.lineTo((lon+180)/360*440,260);ctx.stroke();}
  for(const i of rows){if(typeof i.latitude!=="number")continue;
    ctx.fillStyle="rgba(214,181,109,.9)";ctx.shadowColor="#D6B56D";ctx.shadowBlur=8;
    ctx.beginPath();ctx.arc((i.longitude+180)/360*440,(89-i.latitude)/150*260,3.5,0,7);ctx.fill();}
  $("countryReport").scrollIntoView({behavior:"smooth"});
}
function addBriefings(records){
 const briefings=[
 ['2015-12','Ukraine',49,32,'BlackEnergy power outage','Regional electricity distributors','energy','sabotage','About 230,000 customers lost power for one to six hours.','blackenergy|ukrain.*grid|power grid'],
 ['2016-12','Ukraine',49,32,'Industroyer disruption in Kyiv','Kyiv electricity grid','energy','sabotage','The outage affected a fifth of Kyiv for about an hour.','industroyer|crashoverride|power grid|kyiv.*power'],
 ['2017-06','Ukraine',49,32,'NotPetya disruption','Financial, energy and government organisations','multiple','sabotage','The disruption spread from Ukrainian targets to companies elsewhere in Europe.','not.?petya|ex.?petr'],
 ['2017-10','Ukraine',49,32,'Bad Rabbit transport disruption','Kyiv Metro and Odesa airport','transport','ransomware','Transport operators reported disruption as encrypted systems became unavailable.','bad.?rabbit|odessa airport|odesa airport'],
 ['2017-10','Global',20,0,'VPNFilter router infections','Households and small businesses','telecommunications','espionage','Infected network equipment put communications at risk of interception.','vpnfilter'],
 ['2018-02','South Korea',36,128,'Olympic Destroyer at the Winter Games','Pyeongchang Winter Games','sports','sabotage','The UK assessed that the campaign aimed to disrupt the Games by disabling systems.','olympic destroyer|pyeongchang|winter olympic'],
 ['2018-03','United Kingdom',54,-2,'Attempted compromise of British diplomats','Foreign and Commonwealth Office','government','espionage','The UK reported an attempt to compromise Foreign Office systems. Successful access was not established in the cited account.','foreign and commonwealth|foreign office|\\bfco\\b'],
 ['2018-04','United Kingdom',54,-2,'Attempted intrusion at DSTL','Defence Science and Technology Laboratory','research','espionage','The UK reported an attempt to access laboratory systems following the Salisbury poisonings.','dstl|defence science|porton down'],
 ['2019-10-28','Georgia',42,43.5,'Georgian websites and broadcasters disrupted','Hosting providers and broadcasters','media','sabotage','Website defacements affected public agencies, courts and businesses. Several broadcasters lost service.','georgia.*(defac|broadcast|hosting|website)|georgian.*cyber'],
 ['2020','Japan',36,138,'Tokyo Games targeting','Olympic and Paralympic organisers','sports','espionage','Before postponement, organisers and suppliers faced reconnaissance. The UK report does not establish a successful compromise.','tokyo.*(games|olympic)|2020 olympic']
 ];
 const index=records.map(r=>[r.incident_date,[r.title,r.summary,r.target_organisation].join(' ')]);
 briefings.forEach(([date,target_country,latitude,longitude,title,target_organisation,target_sector,incident_type,impact,pattern],k)=>{
 if(records.some(r=>r.id===910000+k)||index.some(([d,s])=>d?.startsWith(date.slice(0,4))&&new RegExp(pattern,'i').test(s)))return;
 records.push({id:910000+k,title,incident_date:date,end_date:null,incident_type,target_country,target_organisation,target_sector,latitude,longitude,summary:impact+' The UK government attributed this activity to Russia’s GRU.',impact,attribution_status:'official',attributed_country:'Russia',attributed_actor:'GRU (UK assessment)',source_name:'UK Government · Foreign, Commonwealth & Development Office, 19 October 2020',source_url:'https://www.gov.uk/government/news/uk-exposes-series-of-russian-cyber-attacks-against-olympic-and-paralympic-games'});
 });
}
