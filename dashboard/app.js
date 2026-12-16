"use strict";

/* Cyber Diplomacy Research Dashboard — frontend logic.
 *
 * Data flow: try the FastAPI backend first (/api/incidents). If the API
 * is unreachable — for example when index.html is opened directly from
 * disk — fall back to the generated data/incidents.json snapshot, which
 * is produced from the same verified seed CSV. Either way, every record
 * shown keeps its public source link.
 */

const TYPE_COLORS = {
  ransomware: "#f87171",
  wiper: "#fb923c",
  destructive: "#ef4444",
  sabotage: "#facc15",
  espionage: "#a78bfa",
  theft: "#34d399",
  data_theft: "#2dd4bf",
  supply_chain: "#38bdf8",
  ddos: "#f472b6",
};
const DEFAULT_COLOR = "#93a4bd";

let allIncidents = [];
let map = null;
let markerLayer = null;

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function prettyType(type) {
  return String(type || "").replaceAll("_", " ");
}

async function loadIncidents() {
  const badge = document.getElementById("dataSource");
  try {
    const response = await fetch("/api/incidents");
    if (!response.ok) throw new Error(`API returned ${response.status}`);
    const data = await response.json();
    badge.textContent = "Live API data";
    return data;
  } catch (apiError) {
    const response = await fetch("data/incidents.json");
    if (!response.ok) throw new Error("Could not load incident data");
    const data = await response.json();
    badge.textContent = "Offline snapshot (data/incidents.json)";
    return data;
  }
}

function uniqueSorted(values) {
  return [...new Set(values.filter(Boolean))].sort((a, b) =>
    String(a).localeCompare(String(b))
  );
}

function fillFilter(selectId, values, labelFn = (v) => v) {
  const select = document.getElementById(selectId);
  for (const value of values) {
    const option = document.createElement("option");
    option.value = value;
    option.textContent = labelFn(value);
    select.appendChild(option);
  }
}

function currentFilters() {
  return {
    country: document.getElementById("filterCountry").value,
    type: document.getElementById("filterType").value,
    year: document.getElementById("filterYear").value,
  };
}

function applyFilters(incidents) {
  const { country, type, year } = currentFilters();
  return incidents.filter((incident) => {
    if (country && incident.target_country !== country) return false;
    if (type && incident.incident_type !== type) return false;
    if (year && !String(incident.incident_date || "").startsWith(year)) return false;
    return true;
  });
}

function renderStats(incidents) {
  const years = incidents
    .map((i) => String(i.incident_date || "").slice(0, 4))
    .filter(Boolean)
    .sort();
  document.getElementById("statTotal").textContent = incidents.length;
  document.getElementById("statCountries").textContent =
    uniqueSorted(incidents.map((i) => i.target_country)).length;
  document.getElementById("statTypes").textContent =
    uniqueSorted(incidents.map((i) => i.incident_type)).length;
  document.getElementById("statYears").textContent = years.length
    ? `${years[0]}–${years[years.length - 1]}`
    : "–";
}

function initMap() {
  map = L.map("map", { worldCopyJump: true }).setView([22, 10], 2);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  markerLayer = L.layerGroup().addTo(map);
}

function popupHtml(incident) {
  const actor = incident.attributed_actor
    ? `<br><strong>Attributed actor:</strong> ${escapeHtml(incident.attributed_actor)}` +
      (incident.attributed_country
        ? ` (${escapeHtml(incident.attributed_country)})`
        : "")
    : "";
  return `
    <h3>${escapeHtml(incident.title)}</h3>
    <strong>Date:</strong> ${escapeHtml(incident.incident_date)}
    <br><strong>Target:</strong> ${escapeHtml(incident.target_country)}
    <br><strong>Type:</strong> ${escapeHtml(prettyType(incident.incident_type))}
    <br><strong>Attribution:</strong> ${escapeHtml(incident.attribution_status)}
    ${actor}
    <p>${escapeHtml(incident.summary)}</p>
    <a href="${escapeHtml(incident.source_url)}" target="_blank" rel="noopener noreferrer">
      Source: ${escapeHtml(incident.source_name)}
    </a>`;
}

function renderMap(incidents) {
  markerLayer.clearLayers();
  const plotted = incidents.filter(
    (i) => typeof i.latitude === "number" && typeof i.longitude === "number"
  );
  for (const incident of plotted) {
    L.circleMarker([incident.latitude, incident.longitude], {
      radius: 8,
      color: TYPE_COLORS[incident.incident_type] || DEFAULT_COLOR,
      weight: 2,
      fillColor: TYPE_COLORS[incident.incident_type] || DEFAULT_COLOR,
      fillOpacity: 0.55,
    })
      .bindPopup(popupHtml(incident))
      .addTo(markerLayer);
  }
  document.getElementById("mapNote").textContent =
    `Showing ${plotted.length} of ${incidents.length} filtered incidents on the map. ` +
    "Marker colour indicates incident type; click a marker for details and its source.";
}

function renderBarChart(elementId, counts) {
  const container = document.getElementById(elementId);
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  if (!entries.length) {
    container.innerHTML = '<p class="empty">No data for the current filters.</p>';
    return;
  }
  const max = Math.max(...entries.map(([, value]) => value));
  container.innerHTML = entries
    .map(
      ([label, value]) => `
      <div class="bar-row">
        <span class="bar-label" title="${escapeHtml(label)}">${escapeHtml(prettyType(label))}</span>
        <span class="bar-track"><span class="bar-fill" style="display:block;width:${Math.round((value / max) * 100)}%"></span></span>
        <span class="bar-value">${value}</span>
      </div>`
    )
    .join("");
}

function countBy(incidents, keyFn) {
  const counts = {};
  for (const incident of incidents) {
    const key = keyFn(incident);
    if (key) counts[key] = (counts[key] || 0) + 1;
  }
  return counts;
}

function renderList(incidents) {
  const list = document.getElementById("incidentList");
  document.getElementById("listCount").textContent =
    `${incidents.length} incident${incidents.length === 1 ? "" : "s"}`;
  if (!incidents.length) {
    list.innerHTML = '<p class="empty">No incidents match the current filters.</p>';
    return;
  }
  const sorted = [...incidents].sort((a, b) =>
    String(b.incident_date).localeCompare(String(a.incident_date))
  );
  list.innerHTML = sorted
    .map((incident) => {
      const actor = incident.attributed_actor
        ? ` · Attributed actor: ${escapeHtml(incident.attributed_actor)}` +
          (incident.attributed_country
            ? ` (${escapeHtml(incident.attributed_country)})`
            : "")
        : "";
      const organisation = incident.target_organisation
        ? ` · ${escapeHtml(incident.target_organisation)}`
        : "";
      const impact = incident.impact
        ? `<p class="incident-impact"><strong>Impact:</strong> ${escapeHtml(incident.impact)}</p>`
        : "";
      return `
      <article class="incident-card">
        <h3>${escapeHtml(incident.title)}</h3>
        <div class="incident-meta">
          <span class="tag">${escapeHtml(prettyType(incident.incident_type))}</span>
          <span class="tag">${escapeHtml(incident.attribution_status)}</span>
          ${escapeHtml(incident.incident_date)} · ${escapeHtml(incident.target_country)}${organisation}${actor}
        </div>
        <p>${escapeHtml(incident.summary)}</p>
        ${impact}
        <p class="incident-source">Source:
          <a href="${escapeHtml(incident.source_url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(incident.source_name)}</a>
        </p>
      </article>`;
    })
    .join("");
}

function render() {
  const filtered = applyFilters(allIncidents);
  renderStats(filtered);
  renderMap(filtered);
  renderBarChart("chartByType", countBy(filtered, (i) => i.incident_type));
  renderBarChart(
    "chartByYear",
    countBy(filtered, (i) => String(i.incident_date || "").slice(0, 4))
  );
  renderList(filtered);
}

async function main() {
  initMap();
  try {
    allIncidents = await loadIncidents();
  } catch (error) {
    document.getElementById("dataSource").textContent = "Data failed to load";
    document.getElementById("incidentList").innerHTML =
      '<p class="empty">Incident data could not be loaded. Start the API with ' +
      "<code>uvicorn app.api:app --reload</code> and reload this page.</p>";
    return;
  }

  fillFilter("filterCountry", uniqueSorted(allIncidents.map((i) => i.target_country)));
  fillFilter(
    "filterType",
    uniqueSorted(allIncidents.map((i) => i.incident_type)),
    prettyType
  );
  fillFilter(
    "filterYear",
    uniqueSorted(allIncidents.map((i) => String(i.incident_date || "").slice(0, 4))).reverse()
  );

  for (const id of ["filterCountry", "filterType", "filterYear"]) {
    document.getElementById(id).addEventListener("change", render);
  }
  document.getElementById("filterReset").addEventListener("click", () => {
    for (const id of ["filterCountry", "filterType", "filterYear"]) {
      document.getElementById(id).value = "";
    }
    render();
  });

  render();
}

document.addEventListener("DOMContentLoaded", main);
