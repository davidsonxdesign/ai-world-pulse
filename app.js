/* AI World Pulse — map + UI logic */

const map = L.map("map", {
  center: [24, 12],
  zoom: 2.4,
  minZoom: 2,
  maxZoom: 12,
  zoomControl: false,
  worldCopyJump: true,
  zoomSnap: 0.2,
});

L.control.zoom({ position: "bottomright" }).addTo(map);

L.tileLayer("https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  subdomains: "abcd",
  maxZoom: 19,
}).addTo(map);

/* ---------- Layer groups ---------- */

const usageLayer = L.layerGroup();
const topicsLayer = L.layerGroup();
const designersLayer = L.layerGroup();

/* Usage: heatmap + glowing circle markers */
const heat = L.heatLayer(
  AI_USAGE.map((d) => [d.lat, d.lng, d.intensity]),
  {
    radius: 55,
    blur: 45,
    minOpacity: 0.25,
    maxZoom: 6,
    gradient: { 0.2: "#1e3a8a", 0.4: "#7c3aed", 0.6: "#db2777", 0.8: "#f97316", 1.0: "#fde047" },
  }
);
usageLayer.addLayer(heat);

AI_USAGE.forEach((d) => {
  const r = 6 + d.intensity * 16;
  const marker = L.circleMarker([d.lat, d.lng], {
    radius: r,
    color: "rgba(253, 224, 71, 0.9)",
    weight: 1.2,
    fillColor: "#f97316",
    fillOpacity: 0.18,
  });
  marker.bindTooltip(`<strong>${d.country}</strong><br/>~${d.users}M monthly AI users`, { className: "pulse-tooltip", direction: "top" });
  marker.on("click", () => showUsageCard(d));
  usageLayer.addLayer(marker);
});

/* Topics: chat-bubble div icons */
TOPICS.forEach((t) => {
  const icon = L.divIcon({
    className: "",
    html: `<div class="topic-pin"><span>💬</span></div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
  const marker = L.marker([t.lat, t.lng], { icon });
  marker.bindTooltip(`<strong>${t.region}</strong><br/><em>"${t.vibe}"</em>`, { className: "pulse-tooltip", direction: "top" });
  marker.on("click", () => showTopicCard(t));
  topicsLayer.addLayer(marker);
});

/* Designers: photo pins (real photos via Wikipedia where available, initials otherwise) */
const designerMarkers = {};

function initialsOf(p) {
  return p.name.split(" ").map((w) => w[0]).slice(0, 2).join("");
}

function designerPinHTML(p) {
  return p.photo
    ? `<div class="designer-pin photo" style="background-image:url('${p.photo}')"></div>`
    : `<div class="designer-pin">${initialsOf(p)}</div>`;
}

function designerIcon(p) {
  return L.divIcon({ className: "", html: designerPinHTML(p), iconSize: [36, 36], iconAnchor: [18, 18] });
}

DESIGNERS.forEach((p) => {
  const marker = L.marker([p.lat, p.lng], { icon: designerIcon(p) });
  marker.bindTooltip(`<strong>${p.name}</strong><br/>${p.city} · ${p.role.split("—")[0].trim()}`, { className: "pulse-tooltip", direction: "top" });
  marker.on("click", () => showDesignerCard(p));
  designerMarkers[p.name] = marker;
  designersLayer.addLayer(marker);
});

/* Fetch freely-licensed portrait thumbnails from Wikipedia, then refresh pins & list */
async function loadDesignerPhotos() {
  await Promise.all(
    DESIGNERS.filter((p) => p.wiki).map(async (p) => {
      try {
        const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${p.wiki}`);
        if (!res.ok) return;
        const json = await res.json();
        if (json.thumbnail && json.thumbnail.source) p.photo = json.thumbnail.source;
      } catch (_) {
        /* offline or blocked — initials fallback stays */
      }
    })
  );
  DESIGNERS.forEach((p) => {
    if (p.photo) designerMarkers[p.name].setIcon(designerIcon(p));
  });
  if (activeLayerName === "designers") itemList.innerHTML = LAYERS.designers.renderList();
}

/* ---------- Detail card ---------- */

const detailCard = document.getElementById("detailCard");
const cardContent = document.getElementById("cardContent");
document.getElementById("cardClose").addEventListener("click", () => detailCard.classList.add("hidden"));

function openCard(html) {
  cardContent.innerHTML = html;
  detailCard.classList.remove("hidden");
}

function showUsageCard(d) {
  openCard(`
    <span class="card-kicker">AI usage</span>
    <h2>${d.country}</h2>
    <div class="big-stat">~${d.users}M <small>monthly AI app users</small></div>
    <div class="meter"><div class="meter-fill" style="width:${Math.round(d.intensity * 100)}%"></div></div>
    <h3>Most-used apps</h3>
    <div class="chips">${d.topApps.map((a) => `<span class="chip">${a}</span>`).join("")}</div>
    <p>${d.note}</p>
  `);
}

function showTopicCard(t) {
  openCard(`
    <span class="card-kicker">Learning &amp; talking about</span>
    <h2>${t.region}</h2>
    <div class="vibe">"${t.vibe}"</div>
    <p>${t.summary}</p>
    <h3>What people are learning</h3>
    <ul>${t.learning.map((x) => `<li>${x}</li>`).join("")}</ul>
    <h3>What people are talking about</h3>
    <div class="chips">${t.talking.map((x) => `<span class="chip chip-pink">${x}</span>`).join("")}</div>
  `);
}

function showDesignerCard(p) {
  const avatar = p.photo
    ? `<div class="avatar photo" style="background-image:url('${p.photo}')"></div>`
    : `<div class="avatar">${initialsOf(p)}</div>`;
  openCard(`
    <span class="card-kicker">Top designer</span>
    <div class="designer-head">
      ${avatar}
      <div>
        <h2>${p.name}</h2>
        <div class="designer-meta">${p.city}, ${p.country}</div>
      </div>
    </div>
    <div class="role">${p.role}</div>
    <p>${p.knownFor}</p>
    <h3>Selected work</h3>
    <ul>${p.works.map((w) => `<li>${w}</li>`).join("")}</ul>
    <div class="chips">${p.tags.map((x) => `<span class="chip chip-violet">${x}</span>`).join("")}</div>
  `);
}

/* ---------- Sidebar: tabs, legend, list ---------- */

const layerDescription = document.getElementById("layerDescription");
const legend = document.getElementById("legend");
const itemList = document.getElementById("itemList");
const globalStats = document.getElementById("globalStats");

const LAYERS = {
  usage: {
    layer: usageLayer,
    description: "A heat view of where AI apps are used most. Brighter = more monthly active users of assistants like ChatGPT, Gemini, DeepSeek and local champions.",
    legend: `
      <div class="legend-title">Monthly AI users</div>
      <div class="gradient-bar"></div>
      <div class="gradient-labels"><span>fewer</span><span>more</span></div>`,
    renderList() {
      return [...AI_USAGE]
        .sort((a, b) => b.users - a.users)
        .map((d, i) => `
          <button class="list-item" data-kind="usage" data-key="${d.country}">
            <span class="rank">${i + 1}</span>
            <span class="li-main"><strong>${d.country}</strong><small>${d.topApps[0]} leads</small></span>
            <span class="li-value">${d.users}M</span>
          </button>`)
        .join("");
    },
  },
  topics: {
    layer: topicsLayer,
    description: "What each region is learning and talking about in AI right now — from agent orchestration in North America to vernacular voice AI in South Asia.",
    legend: `
      <div class="legend-title">Marker</div>
      <div class="legend-row"><span class="topic-pin small"><span>💬</span></span> Regional conversation hub</div>`,
    renderList() {
      return TOPICS.map((t) => `
        <button class="list-item" data-kind="topics" data-key="${t.region}">
          <span class="li-icon">💬</span>
          <span class="li-main"><strong>${t.region}</strong><small>"${t.vibe}"</small></span>
        </button>`).join("");
    },
  },
  designers: {
    layer: designersLayer,
    description: "A map of standout designers shaping how the world looks and feels — from AI hardware in San Francisco to vernacular fintech UX in Bengaluru. Click a pin to see their work.",
    legend: `
      <div class="legend-title">Marker</div>
      <div class="legend-row"><span class="designer-pin small">AB</span> Designer — click for portfolio</div>`,
    renderList() {
      return DESIGNERS.map((p) => `
        <button class="list-item" data-kind="designers" data-key="${p.name}">
          ${p.photo
            ? `<span class="li-avatar photo" style="background-image:url('${p.photo}')"></span>`
            : `<span class="li-avatar">${initialsOf(p)}</span>`}
          <span class="li-main"><strong>${p.name}</strong><small>${p.city} · ${p.tags[0]}</small></span>
        </button>`).join("");
    },
  },
};

let activeLayerName = null;

function setLayer(name) {
  if (activeLayerName === name) return;
  if (activeLayerName) map.removeLayer(LAYERS[activeLayerName].layer);
  map.addLayer(LAYERS[name].layer);
  activeLayerName = name;

  document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b.dataset.layer === name));
  layerDescription.innerHTML = `<p>${LAYERS[name].description}</p>`;
  legend.innerHTML = LAYERS[name].legend;
  itemList.innerHTML = LAYERS[name].renderList();
  detailCard.classList.add("hidden");
}

document.getElementById("layerTabs").addEventListener("click", (e) => {
  const btn = e.target.closest(".tab");
  if (btn) setLayer(btn.dataset.layer);
});

itemList.addEventListener("click", (e) => {
  const btn = e.target.closest(".list-item");
  if (!btn) return;
  const { kind, key } = btn.dataset;
  if (kind === "usage") {
    const d = AI_USAGE.find((x) => x.country === key);
    map.flyTo([d.lat, d.lng], 4.6, { duration: 1.1 });
    showUsageCard(d);
  } else if (kind === "topics") {
    const t = TOPICS.find((x) => x.region === key);
    map.flyTo([t.lat, t.lng], 3.6, { duration: 1.1 });
    showTopicCard(t);
  } else {
    const p = DESIGNERS.find((x) => x.name === key);
    map.flyTo([p.lat, p.lng], 6.5, { duration: 1.1 });
    showDesignerCard(p);
  }
});

/* ---------- Global stats ticker ---------- */

const totalUsers = AI_USAGE.reduce((s, d) => s + d.users, 0);
globalStats.innerHTML = `
  <div class="stat"><span class="stat-num">${totalUsers.toLocaleString()}M+</span><span class="stat-label">monthly AI users tracked</span></div>
  <div class="stat"><span class="stat-num">${AI_USAGE.length}</span><span class="stat-label">countries</span></div>
  <div class="stat"><span class="stat-num">${TOPICS.length}</span><span class="stat-label">regions</span></div>
  <div class="stat"><span class="stat-num">${DESIGNERS.length}</span><span class="stat-label">designers</span></div>
`;

setLayer("usage");
loadDesignerPhotos();
