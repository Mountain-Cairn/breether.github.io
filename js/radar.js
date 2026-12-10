/* ==========================================================================
   Carte radar — modèle Overmorrow (lib/radar.dart) :
   tuiles RainViewer /256/{z}/{x}/{y}/2/1_1.png sur fond CartoDB,
   miniature cliquable sous le Quotidien, plein écran animé avec légende
   « light → heavy » et lecture des frames (past + nowcast).
   ========================================================================== */
const BreetherRadar = (() => {
  const TILE = 256;
  let city = null;
  let frames = [];           // [{t: ms, p: "/v2/radar/123"}]
  let frameIdx = 0;
  let playing = null;
  let miniRenderedFor = null;
  const full = { zoom: 7, panX: 0, panY: 0, open: false };

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  let framesPromise = null;
  function fetchFrames() {
    if (frames.length) return Promise.resolve();
    if (framesPromise) return framesPromise;
    return framesPromise = fetch("https://api.rainviewer.com/public/weather-maps.json")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((json) => {
        const radar = json?.radar || {};
        const all = []
          .concat(radar.past || [], radar.nowcast || [])
          .map((f) => ({ t: (f.time || 0) * 1000, p: f.path }))
          .filter((f) => f.p && f.t > 0)
          .sort((a, b) => a.t - b.t);
        frames = all;
        if (frames.length) frameIdx = frames.length - 1;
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

  function sub(x, y) {
    return ["a", "b", "c", "d"][Math.abs(x + y) % 4];
  }

  function renderTiles(container, lat, lon, z, framePath, withLabels, panX, panY, bufferPx) {
    if (!container) return;
    const W = container.clientWidth || 320;
    const H = container.clientHeight || 200;
    const c = worldPx(lat, lon, z);
    // Origine monde visible (avec marge pour le déplacement)
    const leftPx = c.x - W / 2 - (panX || 0) - (bufferPx || 0);
    const topPx = c.y - H / 2 - (panY || 0) - (bufferPx || 0);
    const x0 = Math.floor(leftPx / TILE), x1 = Math.floor((leftPx + W + 2 * (bufferPx || 0)) / TILE);
    const y0 = Math.floor(topPx / TILE), y1 = Math.floor((topPx + H + 2 * (bufferPx || 0)) / TILE);
    const dark = isDark();
    const baseTpl = dark
      ? `https://${"${s}"}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png`
      : `https://${"${s}"}.basemaps.cartocdn.com/light_nolabels/{z}/{x}/{y}.png`;
    const labelsTpl = dark
      ? `https://${"${s}"}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}.png`
      : `https://${"${s}"}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}.png`;
    let html = "";
    const tileImg = (tpl, tx, ty, cls) => {
      const maxT = Math.pow(2, z);
      const wx = ((tx % maxT) + maxT) % maxT;
      if (ty < 0 || ty >= maxT) return "";
      const url = tpl.replace("{s}", sub(tx, ty)).replace("{z}", z).replace("{x}", wx).replace("{y}", ty);
      const lx = tx * TILE - leftPx + (panX || 0) - (bufferPx || 0) + (panX ? 0 : 0);
      const ly = ty * TILE - topPx + (panY || 0) - (bufferPx || 0);
      // Position dans le conteneur : on compensera le pan via le parent transformé
      return `<img class="${cls}" src="${url}" alt="" loading="lazy" draggable="false" style="left:${tx * TILE - (c.x - W / 2 - (bufferPx || 0))}px;top:${ty * TILE - (c.y - H / 2 - (bufferPx || 0))}px">`;
    };
    // Fond de carte
    for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) html += tileImg(baseTpl, tx, ty, "radar-tile base");
    // Radar
    if (framePath) {
      const radarTpl = `https://tilecache.rainviewer.com${framePath}/${TILE}/{z}/{x}/{y}/2/1_1.png`;
      for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) html += tileImg(radarTpl, tx, ty, "radar-tile radar-layer");
    }
    // Labels par-dessus (plein écran uniquement, comme Overmorrow)
    if (withLabels) {
      for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) html += tileImg(labelsTpl, tx, ty, "radar-tile labels-layer");
    }
    container.innerHTML = `<div class="radar-inner">${html}</div>`;
  }

  function pinSvg(size) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z" fill="#1A1A1A"/></svg>`;
  }

  // --- Miniature (accueil, sous le Quotidien) -------------------------------
  function refreshMini(c) {
    if (c) city = c;
    const box = document.getElementById("radarMiniTiles");
    if (!box || !city) return;
    const render = () => {
      if (!frames.length) {
        box.innerHTML = `<div class="radar-unavailable">Radar indisponible</div>`;
        return;
      }
      renderTiles(box, city.lat, city.lon, 6, frames[frameIdx].p, false, 0, 0, 0);
      miniRenderedFor = city.key + "|" + frameIdx;
    };
    if (!frames.length) {
      fetchFrames().then(render);
    } else {
      render();
    }
  }

  function setCity(c) {
    city = c;
    miniRenderedFor = null;
    refreshMini(c);
    if (full.open) renderFull();
  }

  // --- Plein écran ----------------------------------------------------------
  function frameLabel() {
    if (!frames.length) return "—";
    const d = new Date(frames[frameIdx].t);
    return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  }

  function renderFull() {
    const box = document.getElementById("radarFullTiles");
    if (!box || !city) return;
    if (!frames.length) {
      box.innerHTML = `<div class="radar-unavailable">Radar indisponible</div>`;
      return;
    }
    renderTiles(box, city.lat, city.lon, full.zoom, frames[frameIdx].p, true, 0, 0, 256);
    const inner = box.querySelector(".radar-inner");
    if (inner) {
      inner.style.transform = `translate(${full.panX}px, ${full.panY}px)`;
      const pin = document.createElement("div");
      pin.className = "radar-pin";
      pin.innerHTML = pinSvg(44);
      pin.style.left = (box.clientWidth / 2 + 256) + "px";
      pin.style.top = (box.clientHeight / 2 + 256) + "px";
      inner.appendChild(pin);
    }
    const slider = document.getElementById("radarSlider");
    if (slider) { slider.max = Math.max(0, frames.length - 1); slider.value = frameIdx; }
    const lab = document.getElementById("radarTimeLabel");
    if (lab) lab.textContent = frameLabel();
    const playBtn = document.getElementById("radarPlayBtn");
    if (playBtn) playBtn.innerHTML = playing
      ? `<svg width="20" height="20" viewBox="0 0 24 24"><path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor"/></svg>`
      : `<svg width="22" height="22" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>`;
  }

  function stopPlay() {
    if (playing) { clearInterval(playing); playing = null; }
  }

  function togglePlay() {
    if (playing) { stopPlay(); renderFull(); return; }
    if (frameIdx >= frames.length - 1) frameIdx = 0;
    playing = setInterval(() => {
      frameIdx += 1;
      if (frameIdx >= frames.length) frameIdx = 0;
      renderFull();
    }, 650);
    renderFull();
  }

  function setFrame(i) {
    stopPlay();
    frameIdx = Math.max(0, Math.min(frames.length - 1, i | 0));
    renderFull();
  }

  function open() {
    if (!city) return;
    full.open = true;
    full.panX = 0; full.panY = 0;
    const view = document.getElementById("view-radar");
    if (view) view.classList.remove("hidden");
    document.body.classList.add("radar-open");
    if (window.BreetherWeatherView?.setPaused) BreetherWeatherView.setPaused(true);
    fetchFrames().then(() => renderFull());
    renderFull();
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
    renderFull();
  }

  function setupPan() {
    const box = document.getElementById("radarFullTiles");
    if (!box) return;
    let dragging = false, startX = 0, startY = 0, baseX = 0, baseY = 0;
    box.addEventListener("pointerdown", (e) => {
      dragging = true; startX = e.clientX; startY = e.clientY; baseX = full.panX; baseY = full.panY;
      box.setPointerCapture(e.pointerId);
    });
    box.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      full.panX = baseX + (e.clientX - startX);
      full.panY = baseY + (e.clientY - startY);
      const inner = box.querySelector(".radar-inner");
      if (inner) inner.style.transform = `translate(${full.panX}px, ${full.panY}px)`;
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
    init, setCity, refreshMini, open, close, togglePlay, setFrame, zoomBy,
    getState: () => ({ frames: frames.length, frameIdx, playing: !!playing, cityKey: city?.key || null }),
  };
  window.BreetherRadar = api;
  return api;
})();

document.addEventListener("DOMContentLoaded", BreetherRadar.init);
