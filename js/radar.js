/* ==========================================================================
   Carte radar — modèle Overmorrow (lib/radar.dart) :
   tuiles RainViewer /256/{z}/{x}/{y}/2/1_1.png sur fond cartographique,
   miniature cliquable sous le Quotidien, plein écran animé avec légende
   « light → heavy » et lecture des frames passé + futur (+3h WeatherAPI).

   Plein écran : couches séparées (fond fixe rendu une fois, deux couches
   de frames en fondu enchaîné) pour un mouvement continu sans accros.
   ========================================================================== */
const BreetherRadar = (() => {
  const TILE = 256;
  let city = null;
  let frames = [];            // [{t: ms, p: "/v2/radar/..."} | {t: ms, wx: "2026121117"}]
  let frameIdx = 0;
  let playing = null;
  let framesPromise = null;
  let miniRenderedFor = null;
  // Couches du plein écran : pluie (RainViewer + prévision WeatherAPI),
  // vent et pression (tuiles horaires WeatherAPI, mêmes stamps que precip).
  let layer = "rain";
  const wxFramesCache = {};
  function wxFramesFor(layerKey) {
    if (wxFramesCache[layerKey]) return wxFramesCache[layerKey];
    const nowH = new Date();
    nowH.setMinutes(0, 0, 0);
    const list = [];
    for (let k = -2; k <= 3; k++) {
      const d = new Date(nowH.getTime() + k * 3600 * 1000);
      list.push({ t: d.getTime(), wx: d.toISOString().slice(0, 13).replace(/[-T:]/g, ""), kind: "wxapi", wxLayer: layerKey });
    }
    wxFramesCache[layerKey] = list;
    return list;
  }
  function activeFrames() {
    return layer === "rain" ? frames : wxFramesFor(layer);
  }
  const full = { zoom: 7, panX: 0, panY: 0, open: false, front: "a" };

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function fetchFrames() {
    if (frames.length) return Promise.resolve();
    if (framesPromise) return framesPromise;
    return framesPromise = fetch("https://api.rainviewer.com/public/weather-maps.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((json) => {
        const radar = json?.radar || {};
        const past = []
          .concat(radar.past || [], radar.nowcast || [])
          .map((f) => ({ t: (f.time || 0) * 1000, p: f.path, kind: "rainviewer" }))
          .filter((f) => f.p && f.t > 0)
          .sort((a, b) => a.t - b.t);
        frames = past.slice();
        frameIdx = Math.max(0, frames.length - 1);
        // Futur +1h/+2h/+3h : tuiles prévision WeatherAPI (zoom 6 max)
        const nowH = new Date();
        nowH.setMinutes(0, 0, 0);
        for (let k = 1; k <= 3; k++) {
          const d = new Date(nowH.getTime() + k * 3600 * 1000);
          const ds = d.toISOString().slice(0, 13).replace(/[-T:]/g, "");
          frames.push({ t: d.getTime(), wx: ds, kind: "wxapi", wxLayer: "precip" });
        }
      })
      .catch(() => { frames = []; framesPromise = null; });
  }

  function worldPx(lat, lon, z) {
    const n = TILE * Math.pow(2, z);
    const x = (lon + 180) / 360 * n;
    const sin = Math.sin(lat * Math.PI / 180);
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * n;
    return { x, y };
  }

  // Tuiles couvrant le conteneur, centrées sur (lat,lon) au zoom d'AFFICHAGE.
  // tileZ peut différer (WeatherAPI plafonné à 6) : les tuiles sont alors
  // agrandies proportionnellement (scale = 2^(displayZ-tileZ)).
  function tilesHtml(lat, lon, displayZ, W, H, bufferPx, urlFor) {
    const c = worldPx(lat, lon, displayZ);
    const originX = c.x - W / 2;
    const originY = c.y - H / 2;
    const sample = urlFor(0, 0);
    const tileZ = sample && sample.z != null ? sample.z : displayZ;
    const scale = Math.pow(2, displayZ - tileZ);
    const tilePx = TILE * scale;
    const x0 = Math.floor((originX - bufferPx) / tilePx);
    const x1 = Math.floor((originX + W + bufferPx) / tilePx);
    const y0 = Math.floor((originY - bufferPx) / tilePx);
    const y1 = Math.floor((originY + H + bufferPx) / tilePx);
    const maxT = Math.pow(2, tileZ);
    let html = "";
    for (let tx = x0; tx <= x1; tx++) {
      for (let ty = y0; ty <= y1; ty++) {
        if (ty < 0 || ty >= maxT) continue;
        const wx = ((tx % maxT) + maxT) % maxT;
        const info = urlFor(wx, ty);
        if (!info || !info.url) continue;
        const lx = tx * tilePx - originX;
        const ly = ty * tilePx - originY;
        html += `<img class="${info.cls}" src="${info.url}" alt="" loading="lazy" draggable="false" style="left:${lx}px;top:${ly}px;width:${tilePx}px;height:${tilePx}px">`;
      }
    }
    return html;
  }

  function subFor(x, y) {
    return ["a", "b", "c", "d"][Math.abs(x + y) % 4];
  }

  function osmUrl(kind, dark) {
    if (kind === "labels") {
      return dark
        ? (x, y, z) => ({ url: `https://${subFor(x, y)}.basemaps.cartocdn.com/dark_only_labels/${z}/${x}/${y}.png`, cls: "radar-tile labels-layer" })
        : (x, y, z) => ({ url: `https://${subFor(x, y)}.basemaps.cartocdn.com/light_only_labels/${z}/${x}/${y}.png`, cls: "radar-tile labels-layer" });
    }
    // Fond : OpenStreetMap (labels intégrés). CartoDB sans labels servait
    // le fond ; les labels séparés ne servent que sur le plein écran.
    return (x, y, z) => ({ url: `https://tile.openstreetmap.org/${z}/${x}/${y}.png`, cls: "radar-tile base" });
  }

  function frameUrlFor(frame, displayZ) {
    if (!frame) return null;
    if (frame.kind === "wxapi") {
      const tz = Math.min(6, displayZ);
      return (x, y) => {
        const fx = x;
        const fy = y;
        return { url: `https://weathermaps.weatherapi.com/${frame.wxLayer || "precip"}/tiles/${frame.wx}/${tz}/${fx}/${fy}.png`, cls: "radar-tile radar-layer", z: tz };
      };
    }
    return (x, y) => ({
      url: `https://tilecache.rainviewer.com${frame.p}/${TILE}/${displayZ}/${x}/${y}/2/1_1.png`,
      cls: "radar-tile radar-layer",
      z: displayZ,
    });
  }

  function pinSvg(size) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z" fill="#1A1A1A"/></svg>`;
  }

  // --- Miniature (accueil, sous le Quotidien) -------------------------------
  function renderTiles(container, lat, lon, z, frame, withLabels, panX, panY, bufferPx) {
    if (!container) return;
    const W = container.clientWidth || 320;
    const H = container.clientHeight || 200;
    const dark = isDark();
    let html = tilesHtml(lat, lon, z, W, H, bufferPx, (x, y) => { const u = osmUrl("base", dark)(x, y, z); return u; });
    if (frame) html += tilesHtml(lat, lon, z, W, H, bufferPx, frameUrlFor(frame, z));
    if (withLabels) html += tilesHtml(lat, lon, z, W, H, bufferPx, (x, y) => osmUrl("labels", dark)(x, y, z));
    container.innerHTML = `<div class="radar-inner">${html}</div>`;
  }

  function refreshMini(c) {
    if (c) city = c;
    const box = document.getElementById("radarMiniTiles");
    if (!box || !city) return;
    const render = () => {
      if (!frames.length) {
        box.innerHTML = `<div class="radar-unavailable">Radar indisponible</div>`;
        return;
      }
      const pastFrames = frames.filter((f) => f.kind !== "wxapi");
      const fr = pastFrames.length ? pastFrames[pastFrames.length - 1] : frames[frameIdx];
      renderTiles(box, city.lat, city.lon, 6, fr, true, 0, 0, 0);
      miniRenderedFor = city.key + "|" + fr.t;
    };
    if (!frames.length) fetchFrames().then(render);
    else render();
  }

  function setCity(c) {
    city = c;
    miniRenderedFor = null;
    refreshMini(c);
    if (full.open) buildFullStructure();
  }

  // --- Plein écran : couches séparées + fondu enchaîné -----------------------
  function frameLabel() {
    const list = activeFrames();
    if (!list.length) return "—";
    const d = new Date(list[frameIdx].t);
    return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }

  function layerEls() {
    return {
      base: document.querySelector("#radarFullTiles .radar-base-layer"),
      labels: document.querySelector("#radarFullTiles .radar-labels-layer"),
      a: document.querySelector("#radarFullTiles .radar-frame-a"),
      b: document.querySelector("#radarFullTiles .radar-frame-b"),
      inner: document.querySelector("#radarFullTiles .radar-inner"),
    };
  }

  function buildFullStructure() {
    const box = document.getElementById("radarFullTiles");
    if (!box || !city) return;
    box.innerHTML = `<div class="radar-inner">
      <div class="radar-layer radar-base-layer"></div>
      <div class="radar-layer radar-frame-a"></div>
      <div class="radar-layer radar-frame-b"></div>
      <div class="radar-layer radar-labels-layer"></div>
      <div class="radar-pin" id="radarFullPin">${pinSvg(44)}</div>
    </div>`;
    const W = box.clientWidth || window.innerWidth || 360;
    const H = box.clientHeight || window.innerHeight || 640;
    const dark = isDark();
    const els = layerEls();
    if (els.base) els.base.innerHTML = tilesHtml(city.lat, city.lon, full.zoom, W, H, 256, (x, y) => osmUrl("base", dark)(x, y, full.zoom));
    if (els.labels) els.labels.innerHTML = tilesHtml(city.lat, city.lon, full.zoom, W, H, 256, (x, y) => osmUrl("labels", dark)(x, y, full.zoom));
    full.front = "a";
    if (els.a) { els.a.style.opacity = "0"; els.a.innerHTML = ""; }
    if (els.b) { els.b.style.opacity = "0"; els.b.innerHTML = ""; }
    showFrame(frameIdx, false);
    applyPan();
  }

  function applyPan() {
    const inner = document.querySelector("#radarFullTiles .radar-inner");
    if (inner) inner.style.transform = `translate(${full.panX}px, ${full.panY}px)`;
  }

  function showFrame(idx, animate) {
    const box = document.getElementById("radarFullTiles");
    const els = layerEls();
    if (!box || !els.a || !els.b || !city) return;
    const frame = activeFrames()[idx];
    const back = full.front === "a" ? els.b : els.a;
    const frontEl = full.front === "a" ? els.a : els.b;
    const W = box.clientWidth || window.innerWidth || 360;
    const H = box.clientHeight || window.innerHeight || 640;
    if (!frame) {
      box.querySelector(".radar-inner").insertAdjacentHTML("beforeend", `<div class="radar-unavailable">Radar indisponible</div>`);
      return;
    }
    back.innerHTML = tilesHtml(city.lat, city.lon, full.zoom, W, H, 256, frameUrlFor(frame, full.zoom));
    back.style.transition = "none";
    back.style.opacity = "0";
    // Force le reflow pour que la transition parte de 0
    void back.offsetWidth;
    back.style.transition = "opacity 600ms linear";
    back.style.opacity = "0.88";
    frontEl.style.transition = "opacity 600ms linear";
    frontEl.style.opacity = "0";
    full.front = full.front === "a" ? "b" : "a";
    const slider = document.getElementById("radarSlider");
    if (slider) { slider.max = Math.max(0, activeFrames().length - 1); slider.value = idx; }
    const lab = document.getElementById("radarTimeLabel");
    if (lab) lab.textContent = frameLabel();
    updatePlayIcon();
  }

  function renderFull() {
    if (!full.open) return;
    buildFullStructure();
  }

  function updatePlayIcon() {
    const playBtn = document.getElementById("radarPlayBtn");
    if (playBtn) playBtn.innerHTML = playing
      ? `<svg width="20" height="20" viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>`
      : `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`;
  }

  function stopPlay() {
    if (playing) { clearInterval(playing); playing = null; }
  }

  function togglePlay() {
    if (playing) { stopPlay(); updatePlayIcon(); return; }
    const n = activeFrames().length;
    if (!n) return;
    if (frameIdx >= n - 1) frameIdx = 0;
    playing = setInterval(() => {
      frameIdx += 1;
      if (frameIdx >= activeFrames().length) frameIdx = 0;
      showFrame(frameIdx, true);
    }, 700);
    updatePlayIcon();
  }

  function setFrame(i) {
    stopPlay();
    frameIdx = Math.max(0, Math.min(Math.max(0, activeFrames().length - 1), i | 0));
    showFrame(frameIdx, true);
    updatePlayIcon();
  }

  function setLayer(next) {
    if (!["rain", "wind", "pressure"].includes(next)) return;
    stopPlay();
    layer = next;
    document.querySelectorAll("[data-radar-layer]").forEach((b) => b.classList.toggle("active", b.dataset.radarLayer === next));
    const en = String(document.documentElement.lang || "").startsWith("en");
    const legends = {
      rain: ["light", "heavy"],
      wind: en ? ["Light", "Strong"] : ["Faible", "Fort"],
      pressure: en ? ["Low pressure", "High pressure"] : ["Basses pressions", "Hautes pressions"],
    };
    const mn = document.getElementById("radarLegendMin"), mx = document.getElementById("radarLegendMax");
    if (mn) mn.textContent = legends[next][0];
    if (mx) mx.textContent = legends[next][1];
    const rebuild = () => { if (full.open) buildFullStructure(); };
    if (next === "rain") {
      fetchFrames().then(() => { frameIdx = Math.max(0, frames.length - 4); rebuild(); });
    } else {
      wxFramesFor(next);
      frameIdx = 2; // heure courante (frames -2h..+3h)
      rebuild();
    }
    updatePlayIcon();
  }

  function open() {
    if (!city) return;
    full.open = true;
    full.panX = 0; full.panY = 0;
    const view = document.getElementById("view-radar");
    if (view) view.classList.remove("hidden");
    document.body.classList.add("radar-open");
    if (window.BreetherWeatherView?.setPaused) BreetherWeatherView.setPaused(true);
    const done = () => {
      if (full.open) buildFullStructure();
    };
    fetchFrames().then(done);
    done();
    window.scrollTo(0, 0);
  }

  function close() {
    stopPlay();
    full.open = false;
    const view = document.getElementById("view-radar");
    if (view) view.classList.add("hidden");
    document.body.classList.remove("radar-open");
    if (window.BreetherWeatherView?.setPaused) {
      BreetherWeatherView.setPaused(document.body.classList.contains("detail-open"));
    }
  }

  function zoomBy(dz) {
    full.zoom = Math.max(5, Math.min(9, full.zoom + dz));
    if (full.open) buildFullStructure();
  }

  function setupPan() {
    const box = document.getElementById("radarFullTiles");
    if (!box) return;
    let dragging = false, startX = 0, startY = 0, baseX = 0, baseY = 0;
    box.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.target.closest("input")) return;
      dragging = true; startX = e.clientX; startY = e.clientY; baseX = full.panX; baseY = full.panY;
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      full.panX = baseX + (e.clientX - startX);
      full.panY = baseY + (e.clientY - startY);
      applyPan();
    });
    const end = () => { dragging = false; };
    box.addEventListener("pointerup", end);
    box.addEventListener("pointercancel", end);
  }

  function init() {
    const card = document.getElementById("radarCard");
    if (card) card.addEventListener("click", () => open());
    setupPan();
    const slider = document.getElementById("radarSlider");
    if (slider) slider.addEventListener("input", () => setFrame(Number(slider.value)));
  }

  const api = {
    init, setCity, refreshMini, open, close, togglePlay, setFrame, setLayer, zoomBy,
    getState: () => ({ frames: frames.length, frameIdx, playing: !!playing, cityKey: city?.key || null }),
  };
  window.BreetherRadar = api;
  return api;
})();

document.addEventListener("DOMContentLoaded", BreetherRadar.init);
