# AI World Pulse

**Live site:** https://ai-world-pulse.vercel.app

An interactive, Google-Maps-style world map of the global AI moment, with four explorable layers:

- **AI Usage** — a heatmap plus country markers showing where AI apps (ChatGPT, Gemini, DeepSeek, local champions) are used most. Clicking a country also lists the experiments people there are building on Claude, Cursor and OpenAI — live ones link to the real site, in-progress ones show the topic, what it can do, who it's for, and a prompt to explore it yourself.
- **Ideas** — what people everywhere are using AI to ideate on, with each idea showing what it could become ("can be part of") and the existing problem it grew out of.
- **Learning & Talk** — what each world region is currently learning and talking about in AI, from agent orchestration to vernacular voice models.
- **Designers** — pins for standout designers around the world (with real photos where freely licensed ones exist on Wikipedia), covering who they are, where they're based, and selected work.

The UI follows Google Maps conventions: light Voyager basemap, a floating search bar that filters the current layer, Material-style category chips, a results list, and place-style detail cards.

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
