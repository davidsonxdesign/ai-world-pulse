/* AI World Pulse — Google-Maps-style map + UI logic */

const map = L.map("map", {
  center: [24, 12],
  zoom: 2.6,
  minZoom: 2,
  maxZoom: 12,
  zoomControl: false,
  worldCopyJump: true,
  zoomSnap: 0.2,
});

L.control.zoom({ position: "bottomright" }).addTo(map);

L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
  subdomains: "abcd",
  maxZoom: 19,
}).addTo(map);

/* ---------- Layer groups ---------- */

const usageLayer = L.layerGroup();
const ideasLayer = L.layerGroup();
const topicsLayer = L.layerGroup();
const designersLayer = L.layerGroup();

/* Usage: heatmap + circle markers (Google color ramp) */
const heat = L.heatLayer(
  AI_USAGE.map((d) => [d.lat, d.lng, d.intensity]),
  {
    radius: 55,
    blur: 45,
    minOpacity: 0.18,
    maxZoom: 6,
    gradient: { 0.25: "#4285f4", 0.5: "#34a853", 0.7: "#fbbc04", 0.9: "#ea4335" },
  }
);
usageLayer.addLayer(heat);

AI_USAGE.forEach((d) => {
  const r = 6 + d.intensity * 16;
  const marker = L.circleMarker([d.lat, d.lng], {
    radius: r,
    color: "#1a73e8",
    weight: 1.5,
    fillColor: "#1a73e8",
    fillOpacity: 0.18,
  });
  marker.bindTooltip(`<strong>${d.country}</strong><br/>~${d.users}M monthly AI users · click for experiments`, { className: "pulse-tooltip", direction: "top" });
  marker.on("click", () => showUsageCard(d));
  usageLayer.addLayer(marker);
});

/* Ideas: lightbulb pins at hub cities */
IDEAS.forEach((idea) => {
  const icon = L.divIcon({
    className: "",
    html: `<div class="idea-pin">${idea.emoji}</div>`,
    iconSize: [38, 38],
    iconAnchor: [19, 19],
  });
  const marker = L.marker([idea.lat, idea.lng], { icon });
  marker.bindTooltip(`<strong>${idea.topic}</strong><br/>${idea.hub} hub`, { className: "pulse-tooltip", direction: "top" });
  marker.on("click", () => showIdeaCard(idea));
  ideasLayer.addLayer(marker);
});

/* Topics: chat-bubble pins */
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

/* Designers: photo / initials pins */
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

async function loadDesignerPhotos() {
  await Promise.all(
    DESIGNERS.filter((p) => p.wiki).map(async (p) => {
      try {
        const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${p.wiki}`);
        if (!res.ok) return;
        const json = await res.json();
        if (json.thumbnail && json.thumbnail.source) p.photo = json.thumbnail.source;
      } catch (_) {
        /* offline — initials fallback stays */
      }
    })
  );
  DESIGNERS.forEach((p) => {
    if (p.photo) designerMarkers[p.name].setIcon(designerIcon(p));
  });
  if (activeLayerName === "designers") renderItemList();
}

/* ---------- Detail card ---------- */

const detailCard = document.getElementById("detailCard");
const cardContent = document.getElementById("cardContent");
document.getElementById("cardClose").addEventListener("click", () => detailCard.classList.add("hidden"));

function openCard(html) {
  cardContent.innerHTML = html;
  detailCard.classList.remove("hidden");
  detailCard.scrollTop = 0;
}

function experimentHTML(e) {
  const status = e.status === "live"
    ? `<span class="status live">● Live</span>`
    : `<span class="status wip">Building</span>`;
  const tail = e.status === "live" && e.link
    ? `<a class="exp-link" href="${e.link}" target="_blank" rel="noopener">Visit live site ↗</a>`
    : `<div class="exp-prompt"><span>Try this prompt</span>"${e.prompt}"</div>`;
  return `
    <div class="exp">
      <div class="exp-top"><strong>${e.title}</strong>${status}</div>
      <div class="exp-built">Built on <b>${e.builtOn}</b></div>
      <p>${e.capability}</p>
      <div class="exp-meta">For: ${e.audience}</div>
      ${tail}
    </div>`;
}

function showUsageCard(d) {
  const exps = EXPERIMENTS[d.country] || EXPERIMENTS._default;
  openCard(`
    <div class="card-banner banner-usage"><span>🌡</span></div>
    <div class="card-body">
      <span class="card-kicker">AI usage</span>
      <h2>${d.country}</h2>
      <div class="big-stat">~${d.users}M <small>monthly AI app users</small></div>
      <div class="meter"><div class="meter-fill" style="width:${Math.round(d.intensity * 100)}%"></div></div>
      <h3>Most-used apps</h3>
      <div class="chips-row">${d.topApps.map((a) => `<span class="chip">${a}</span>`).join("")}</div>
      <p>${d.note}</p>
      <h3>What people here are building on Claude, Cursor &amp; OpenAI</h3>
      ${exps.map(experimentHTML).join("")}
    </div>
  `);
}

function showIdeaCard(idea) {
  openCard(`
    <div class="card-banner banner-idea"><span>${idea.emoji}</span></div>
    <div class="card-body">
      <span class="card-kicker">Idea generation</span>
      <h2>${idea.topic}</h2>
      <div class="hub-line">📍 Hottest hub: ${idea.hub}</div>
      <h3>Rooted in an existing problem</h3>
      <p>${idea.problem}</p>
      <h3>Can be part of</h3>
      <div class="chips-row">${idea.partOf.map((x) => `<span class="chip chip-green">${x}</span>`).join("")}</div>
      <h3>Who's targeting it</h3>
      <p>${idea.targetedBy}</p>
      <div class="exp-prompt"><span>Explore it yourself</span>"${idea.prompt}"</div>
    </div>
  `);
}

function showTopicCard(t) {
  openCard(`
    <div class="card-banner banner-topic"><span>💬</span></div>
    <div class="card-body">
      <span class="card-kicker">Learning &amp; talking about</span>
      <h2>${t.region}</h2>
      <div class="vibe">"${t.vibe}"</div>
      <p>${t.summary}</p>
      <h3>What people are learning</h3>
      <ul>${t.learning.map((x) => `<li>${x}</li>`).join("")}</ul>
      <h3>What people are talking about</h3>
      <div class="chips-row">${t.talking.map((x) => `<span class="chip chip-red">${x}</span>`).join("")}</div>
    </div>
  `);
}

function showDesignerCard(p) {
  const avatar = p.photo
    ? `<div class="avatar photo" style="background-image:url('${p.photo}')"></div>`
    : `<div class="avatar">${initialsOf(p)}</div>`;
  openCard(`
    <div class="card-banner banner-designer"><span>✦</span></div>
    <div class="card-body">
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
      <div class="chips-row">${p.tags.map((x) => `<span class="chip chip-blue">${x}</span>`).join("")}</div>
    </div>
  `);
}

/* ---------- Panels: chips, legend, list, search ---------- */

const layerDescription = document.getElementById("layerDescription");
const legend = document.getElementById("legend");
const itemList = document.getElementById("itemList");
const searchInput = document.getElementById("searchInput");

const LAYERS = {
  usage: {
    layer: usageLayer,
    description: "Where AI apps are used most. Click a country for its numbers — and the experiments people there are building on Claude, Cursor and OpenAI.",
    legend: `
      <div class="gradient-bar"></div>
      <div class="gradient-labels"><span>fewer users</span><span>more</span></div>`,
    renderList() {
      return [...AI_USAGE]
        .sort((a, b) => b.users - a.users)
        .map((d, i) => `
          <button class="list-item" data-kind="usage" data-key="${d.country}">
            <span class="rank">${i + 1}</span>
            <span class="li-main"><strong>${d.country}</strong><small>${d.topApps[0]} leads · ${(EXPERIMENTS[d.country] || EXPERIMENTS._default).length} experiments</small></span>
            <span class="li-value">${d.users}M</span>
          </button>`)
        .join("");
    },
  },
  ideas: {
    layer: ideasLayer,
    description: "What people everywhere are using AI to ideate on right now — each idea shows what it could become and the real problem it grew out of.",
    legend: `<div class="legend-row"><span class="idea-pin small">💡</span> Idea hub — click to unpack the idea</div>`,
    renderList() {
      return IDEAS.map((idea) => `
        <button class="list-item" data-kind="ideas" data-key="${idea.topic}">
          <span class="li-icon">${idea.emoji}</span>
          <span class="li-main"><strong>${idea.topic}</strong><small>${idea.hub} · ${idea.targetedBy.split(",")[0]}</small></span>
        </button>`).join("");
    },
  },
  topics: {
    layer: topicsLayer,
    description: "What each region is learning and talking about in AI — from agent orchestration in North America to vernacular voice AI in South Asia.",
    legend: `<div class="legend-row"><span class="topic-pin small"><span>💬</span></span> Regional conversation hub</div>`,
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
    description: "Standout designers shaping how the world looks and feels. Click a pin to see who they are and their selected work.",
    legend: `<div class="legend-row"><span class="designer-pin small">AB</span> Designer — click for portfolio</div>`,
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

function renderItemList() {
  itemList.innerHTML = LAYERS[activeLayerName].renderList();
  applySearchFilter();
}

function setLayer(name) {
  if (activeLayerName === name) return;
  if (activeLayerName) map.removeLayer(LAYERS[activeLayerName].layer);
  map.addLayer(LAYERS[name].layer);
  activeLayerName = name;

  document.querySelectorAll(".chip-btn").forEach((b) => b.classList.toggle("active", b.dataset.layer === name));
  layerDescription.innerHTML = LAYERS[name].description;
  legend.innerHTML = LAYERS[name].legend;
  renderItemList();
  detailCard.classList.add("hidden");
}

document.getElementById("layerChips").addEventListener("click", (e) => {
  const btn = e.target.closest(".chip-btn");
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
  } else if (kind === "ideas") {
    const idea = IDEAS.find((x) => x.topic === key);
    map.flyTo([idea.lat, idea.lng], 5.2, { duration: 1.1 });
    showIdeaCard(idea);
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

/* Search filters the visible list (Google-Maps-style quick filter) */
function applySearchFilter() {
  const q = searchInput.value.trim().toLowerCase();
  itemList.querySelectorAll(".list-item").forEach((el) => {
    el.style.display = !q || el.textContent.toLowerCase().includes(q) ? "" : "none";
  });
}
searchInput.addEventListener("input", applySearchFilter);
searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const first = [...itemList.querySelectorAll(".list-item")].find((el) => el.style.display !== "none");
    if (first) first.click();
  }
});

setLayer("usage");
loadDesignerPhotos();
