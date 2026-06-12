# AI World Pulse

**Live site:** https://ai-world-pulse.vercel.app

An interactive world map of the global AI moment, with three explorable layers:

- **AI Usage** — a heatmap plus country markers showing where AI apps (ChatGPT, Gemini, DeepSeek, local champions) are used most, with estimated monthly users and top apps per country.
- **Learning & Talk** — what each world region is currently learning and talking about in AI, from agent orchestration to vernacular voice models.
- **Top Designers** — pins for standout designers around the world, with profile cards covering who they are, where they're based, and selected work.

## Run it

No build step required. From this folder:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080

(Or just open `index.html` directly in a browser — an internet connection is needed for map tiles, fonts, and the Leaflet CDN.)

## Stack

- [Leaflet](https://leafletjs.com/) + [leaflet.heat](https://github.com/Leaflet/Leaflet.heat) via CDN
- CARTO dark basemap tiles
- Vanilla HTML/CSS/JS — no framework, no build

## Data

The dataset in `data.js` is curated and illustrative (directional estimates as of June 2026), intended for visualization rather than as official statistics. Edit `data.js` to add countries, regions, or designers — the UI picks changes up automatically.
