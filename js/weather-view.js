/* ==========================================================================
   MaterialWeatherView — portage web des implementors Android de Breezy Weather
   (ui-weather-view/.../materialWeatherView/implementor/*.kt)

   Mapping (WeatherImplementorFactory) :
     clear jour  -> SunImplementor        (carrés blancs tournants, alpha .16/.08/.04)
     clear nuit  -> MeteorShowerImplementor (étoiles + météores)
     partly      -> CloudImplementor TYPE_CLOUD
     cloudy      -> CloudImplementor TYPE_CLOUDY
     fog / haze  -> CloudImplementor TYPE_FOG / TYPE_HAZE (9 grands cercles)
     rain        -> RainImplementor (75 gouttes, rotation 8°)
     sleet       -> RainImplementor TYPE_SLEET (45)
     thunderstorm-> RainImplementor TYPE_THUNDERSTORM (flash 300 ms)
     snow        -> SnowImplementor (50 flocons)
     hail        -> HailImplementor (51)
     wind        -> WindImplementor (160 rectangles)
   Fond = dégradés weather_background_*.xml (jour + drawable-night).
   ========================================================================== */
const BreetherWeatherView = (() => {
  const canvas = document.getElementById("weatherCanvas");
  const ctx = canvas?.getContext("2d");
  if (!canvas || !ctx) {
    window.BreetherWeatherView = { setCondition() {}, registerMini() {}, setPaused() {}, setBgMode() {}, startWelcomeCycle() {}, stopWelcomeCycle() {}, getState: () => ({ kind: "cloudy", isDay: true, bgMode: "breezy" }) };
    return window.BreetherWeatherView;
  }

  const GRADIENTS = {
    clearDay: ["#FFBA5E", "#FFC67E", "#FFF0E2"],
    clearNight: ["#171D52", "#3F4DBA", "#5E68BD"],
    partly: ["#64DBFF", "#D6DEE0", "#E2F0F6"],
    partlyNight: ["#1C2F75", "#585D6D", "#747B99"],
    cloudy: ["#AFBCC7", "#D2D6DB", "#EBEFF8"],
    cloudyNight: ["#23262C", "#525D66", "#6B8394"],
    rain: ["#97B6D1", "#A6BBCE", "#97A8D7"],
    rainNight: ["#233361", "#2F4997", "#252731"],
    sleet: ["#B4D3ED", "#C5D2DC", "#ADC3DE"],
    sleetNight: ["#23306B", "#3549A4", "#23262F"],
    snow: ["#93A2AD", "#E3E7EB", "#EDF2F6"],
    snowNight: ["#353A47", "#455762", "#414F83"],
    thunder: ["#C697D7", "#C1A3CE", "#AB90DB"],
    thunderNight: ["#2F2B38", "#50406D", "#2C1C4D"],
    fog: ["#A2C3FF", "#B3AFD1", "#E7BEB0"],
    fogNight: ["#131B45", "#2A5476", "#918EAF"],
    haze: ["#FFDDA1", "#D1C3AF", "#B5E8EF"],
    hazeNight: ["#4D3314", "#755125", "#C5AF9D"],
    wind: ["#96D0A3", "#DFFAE7", "#E8F4EE"],
    windNight: ["#313E3A", "#529B73", "#638170"],
    hail: ["#DDF7FF", "#E1E5E9", "#A0AFC1"],
    default: ["#DCE1FC", "#FDFBFF", "#FDFBFF"],
  };

  const rand = (a, b) => a + Math.random() * (b - a);

  let W = 0, H = 0, diag = 0;
  // Référence de taille des particules : sur grand écran, on garde la taille
  // absolue d'un écran de 640px de large (comme avant), mais SANS réduire les
  // positions vers le centre — sinon tout le fond animé se retrouve confiné
  // au milieu de l'écran desktop. Mobile (<640px) : inchangé (s = 1).
  let refW = 0, refDiag = 0;
  let kind = "cloudy", isDay = true;
  let parts = [], startedAt = performance.now(), raf = null, flash = null;
  let bgCacheKey = "", bgBitmap = null;
  let bgMode = "breezy";
  let curDpr = 1;
  let fadeFrom = null, fadeStart = 0, hasDrawn = false;
  const FADE_MS = 800;

  function resize() {
    const vv = window.visualViewport;
    const vw = vv ? vv.width : window.innerWidth;
    const vh = vv ? vv.height : window.innerHeight;
    // DPR=1 partout : le fond animé est fait de dégradés/particules souples,
    // le gain de netteté du 1,25 mobile ne justifie pas ~56 % de pixels en plus.
    const dpr = 1;
    curDpr = dpr;
    W = Math.round(vw); H = Math.round(vh);
    diag = Math.hypot(W, H);
    const refScale = Math.min(1, 640 / Math.max(1, W));
    refW = W * refScale; refDiag = diag * refScale;
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function bgColorsFor(k, day) {
    const n = !day;
    switch (k) {
      case "clear": return n ? GRADIENTS.clearNight : GRADIENTS.clearDay;
      case "partly": return n ? GRADIENTS.partlyNight : GRADIENTS.partly;
      case "cloudy": return n ? GRADIENTS.cloudyNight : GRADIENTS.cloudy;
      case "rain": return n ? GRADIENTS.rainNight : GRADIENTS.rain;
      case "sleet": return n ? GRADIENTS.sleetNight : GRADIENTS.sleet;
      case "snow": return n ? GRADIENTS.snowNight : GRADIENTS.snow;
      case "thunder": case "thunderstorm": return n ? GRADIENTS.thunderNight : GRADIENTS.thunder;
      case "fog": return n ? GRADIENTS.fogNight : GRADIENTS.fog;
      case "haze": return n ? GRADIENTS.hazeNight : GRADIENTS.haze;
      case "wind": return n ? GRADIENTS.windNight : GRADIENTS.wind;
      case "hail": return GRADIENTS.hail;
      default: return GRADIENTS.cloudy;
    }
  }

  function bgColors() {
    return bgColorsFor(kind, isDay);
  }

  // ---- Fabriques de particules (constantes Android) ----
  function buildClouds(type) {
    const w = W;
    // Hauteur de référence des nuages : sur mobile = largeur (inchangé) ;
    // sur desktop paysage, bornée à 1,35×H pour ne pas les pousser hors écran.
    const yRef = Math.min(w, H * 1.35 || w);
    const day = isDay;
    let specs;
    if (type === "fog" || type === "haze") {
      const c = type === "fog" ? (day ? "#93B9FF" : "#2A5476") : (day ? "#FFDDA1" : "#4D3314");
      const R = (x, y, r, sr, mf, dur) => ({ x: w * x, y: yRef * y, r: refW * r, sr, mf, dur, color: c, alpha: 0.3 });
      specs = [
        R(1.0699, 1.19 * 0.2286 + 0.11, 0.4694 * 0.9, 1.10, rand(1.3, 1.8), 9000),
        R(0.4866, 0.4866 * 0.6064 + 0.085, 0.3946 * 0.9, 1.10, rand(1.3, 1.8), 10500),
        R(0.0351, 0.1701 * 1.4327 + 0.11, 0.4627 * 0.9, 1.10, rand(1.3, 1.8), 9000),
        R(0.8831, 1.027 * 0.1671 + 0.07, 0.3238 * 0.9, 1.15, rand(1.6, 2.0), 7000),
        R(0.4663, 0.4663 * 0.352 + 0.05, 0.2906 * 0.9, 1.15, rand(1.6, 2.0), 8500),
        R(0.1229, 0.0234 * 5.7648 + 0.07, 0.2972 * 0.9, 1.15, rand(1.6, 2.0), 7000),
        R(0.925, 0.925 * 0.0249 + 0.15, 0.3166, 1.15, rand(1.8, 2.2), 7000),
        R(0.4694, 0.4694 * 0.0489 + 0.15, 0.3166, 1.15, rand(1.8, 2.2), 8200),
        R(0.025, 0.025 * 0.682 + 0.15, 0.3166, 1.15, rand(1.8, 2.2), 7700),
      ];
    } else if (type === "cloudy" || type === "thunder") {
      const c = type === "thunder" ? (day ? "#AB90DB" : "#2C1C4D") : (day ? "#A0B3BF" : "#5F686C");
      const R = (x, y, r, sr, mf, a, dur) => ({ x: w * x, y: yRef * y, r: refW * r, sr, mf, dur, color: c, alpha: a });
      specs = [
        R(1.0699, 1.19 * 0.2286 + 0.11, 0.4694 * 0.9, 1.10, rand(1.3, 1.8), 0.3, 9000),
        R(0.4866, 0.4866 * 0.6064 + 0.085, 0.3946 * 0.9, 1.10, rand(1.3, 1.8), 0.3, 10500),
        R(0.0351, 0.1701 * 1.4327 + 0.11, 0.4627 * 0.9, 1.10, rand(1.3, 1.8), 0.3, 9000),
        R(0.8831, 1.027 * 0.1671 + 0.07, 0.3238 * 0.9, 1.15, rand(1.6, 2.0), 0.3, 7000),
        R(0.4663, 0.4663 * 0.352 + 0.05, 0.2906 * 0.9, 1.15, rand(1.6, 2.0), 0.3, 8500),
        R(0.1229, 0.0234 * 5.7648 + 0.07, 0.2972 * 0.9, 1.15, rand(1.6, 2.0), 0.3, 7000),
      ];
    } else { // partly (TYPE_CLOUD)
      const c = day ? "#CBF5FF" : "#97A8CA";
      const R = (x, y, r, sr, mf, a, dur) => ({ x: w * x, y: yRef * y, r: refW * r, sr, mf, dur, color: c, alpha: a });
      specs = [
        R(0.1529, 0.1529 * 0.5568 + 0.05, 0.2649, 1.20, rand(1.5, 1.8), 0.40, 7000),
        R(0.4793, 0.4793 * 0.2185 + 0.05, 0.2426, 1.20, rand(1.5, 1.8), 0.40, 8500),
        R(0.8531, 0.8531 * 0.1286 + 0.05, 0.2970, 1.20, rand(1.5, 1.8), 0.40, 7050),
        R(0.0551, 0.0551 * 2.86 + 0.05, 0.4125, 1.15, rand(1.3, 1.5), 0.10, 9500),
        R(0.4928, 0.4928 * 0.3897 + 0.05, 0.3521, 1.15, rand(1.3, 1.5), 0.10, 10500),
        R(1.0499, 1.0499 * 0.1875 + 0.05, 0.4186, 1.15, rand(1.3, 1.5), 0.10, 9000),
      ];
    }
    parts = specs.map((s, i) => ({ ...s, phase: (i * 0.37) % 1 }));
    if (!isDay && type === "partly") {
      const cols = ["#D2F7FF", "#D0E9FF", "#AFC9E4", "#A4C2DC", "#61ABDC", "#4A8DC1", "#364277", "#22304A", "#ECEAD5", "#F0DC97"];
      for (let i = 0; i < 50; i++) parts.push({ star: true, x: rand(0, W), y: rand(0, Math.max(H * 0.6, 200)), r: rand(0.7, 2.2), color: cols[i % cols.length], dur: rand(2500, 5000), phase: Math.random() });
    }
  }

  function buildRain(type) {
    const count = type === "sleet" ? 45 : 75;
    const cols = type === "sleet"
      ? (isDay ? ["#28669B", "#6390B6", "#FFFFFF"] : ["#28669B", "#6390B6", "#FFFFFF"])
      : (isDay ? ["#80C5FF", "#B9DEFF", "#FFFFFF"] : ["#28669B", "#6390B6", "#FFFFFF"]);
    const vel = type === "sleet" ? 3.0 : 5.0;
    parts = Array.from({ length: count }, (_, i) => {
      const maxW = (type === "sleet" ? 0.006 : 0.003) * refDiag;
      const minW = (type === "sleet" ? 0.004 : 0.002) * refDiag;
      const wdt = rand(minW, maxW);
      return {
        x: rand(0, diag), y: rand(-diag, H),
        w: wdt, h: rand(wdt * 6, wdt * 10),
        speed: refDiag / (1000 * rand(1.75, 2.75)) * vel * 1000,
        color: cols[Math.floor(i * 3 / count)], scale: [0.6, 0.8, 1][Math.floor(i * 3 / count)],
      };
    });
    flash = type === "thunder" ? { next: performance.now() + rand(2000, 7000), start: 0 } : null;
  }

  function buildSnow() {
    const cols = isDay ? ["#BEE1FF", "#D3E9FF", "#FFFFFF"] : ["#6F859B", "#8CA1B6", "#FFFFFF"];
    parts = Array.from({ length: 50 }, (_, i) => ({
      x: rand(0, W), y: rand(-H, H), scale: [0.6, 0.8, 1][Math.floor(i * 3 / 50)],
      color: cols[Math.floor(i * 3 / 50)], phase: rand(0, Math.PI * 2), speed: rand(0.7, 1.3),
    }));
  }

  function buildWind() {
    const cols = isDay ? ["#F0C894", "#EDB264", "#D18E36"] : ["#F0C894", "#EDB264", "#D18E36"];
    parts = Array.from({ length: 160 }, (_, i) => ({
      x: rand(0, W), y: rand(0, H),
      w: rand(8, 42) * [0.6, 0.8, 1][Math.floor(i * 3 / 160)],
      h: rand(1, 2.4), color: cols[Math.floor(i * 3 / 160)], speed: rand(0.6, 1.4),
    }));
  }

  function buildHail() {
    parts = Array.from({ length: 51 }, () => ({
      x: rand(0, W), y: rand(-H, H), r: rand(1.5, 4),
      color: isDay ? "#80C5FF" : "#28669B", speed: rand(0.8, 1.3),
    }));
  }

  function buildMeteors() {
    parts = [];
    const cols = ["#D2F7FF", "#D0E9FF", "#AFC9E4", "#A4C2DC", "#61ABDC", "#4A8DC1", "#364277", "#22304A", "#ECEAD5", "#F0DC97"];
    for (let i = 0; i < 80; i++) parts.push({ star: true, x: rand(0, W), y: rand(0, H * 0.7), r: rand(0.6, 2), color: cols[i % cols.length], dur: rand(2000, 4500), phase: Math.random() });
    parts.push({ meteor: true, active: false, next: performance.now() + 1500, x: 0, y: 0, t: 0 });
  }

  function build() {
    parts = []; flash = null;
    if (kind === "clear") isDay ? null : buildMeteors();
    else if (kind === "partly") buildClouds("partly");
    else if (kind === "cloudy") buildClouds("cloudy");
    else if (kind === "fog") buildClouds("fog");
    else if (kind === "haze") buildClouds("haze");
    else if (kind === "thunder") { buildClouds("thunder"); }
    else if (kind === "thunderstorm") buildRain("thunder");
    else if (kind === "rain") buildRain("rain");
    else if (kind === "sleet") buildRain("sleet");
    else if (kind === "snow") buildSnow();
    else if (kind === "wind") buildWind();
    else if (kind === "hail") buildHail();
  }

  function drawBackground() {
    const [c1, c2, c3] = bgColors();
    const key = [kind, isDay, W, H, c1, c2, c3].join("|");
    if (key !== bgCacheKey || !bgBitmap) {
      const rootStyle = document.documentElement.style;
      rootStyle.setProperty("--sky-top", c1);
      rootStyle.setProperty("--sky-mid", c2);
      rootStyle.setProperty("--sky-bot", c3);
      // Dégradé rendu UNE fois dans un bitmap hors écran : drawImage d'un
      // bitmap plein écran coûte bien moins cher qu'un fillRect en dégradé
      // à chaque frame sur les GPU/navigateurs lents.
      bgBitmap = document.createElement("canvas");
      bgBitmap.width = Math.max(1, W * curDpr);
      bgBitmap.height = Math.max(1, H * curDpr);
      const bctx = bgBitmap.getContext("2d");
      const g = bctx.createLinearGradient(0, 0, 0, bgBitmap.height);
      g.addColorStop(0, c1); g.addColorStop(0.5, c2); g.addColorStop(1, c3);
      bctx.fillStyle = g;
      bctx.fillRect(0, 0, bgBitmap.width, bgBitmap.height);
      bgCacheKey = key;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bgBitmap, 0, 0);
    ctx.restore();
  }

  function drawSun(t) {
    // SunImplementor : 3 couches de carrés tournants (vitesses 90/(3000+1000i) °/ms)
    const cx = W, cy = Math.min(0.5 * W, 0.55 * H);
    const alphas = [0.16, 0.08, 0.04];
    const units = [0.5 * 0.47 * refW, 1.7794 * 0.5 * 0.47 * refW, 3.0594 * 0.5 * 0.47 * refW];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = "#FFFFFF";
    alphas.forEach((a, i) => {
      ctx.globalAlpha = a;
      const ang = (90 / (3000 + 1000 * i)) * t;
      const u = units[i];
      for (let k = 0; k < 4; k++) {
        ctx.save();
        ctx.rotate((ang + k * 22.5) * Math.PI / 180);
        ctx.fillRect(-u, -u, u * 2, u * 2);
        ctx.restore();
      }
    });
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  function drawClouds(t) {
    for (const p of parts) {
      if (p.star) {
        const pr = ((t / p.dur + p.phase) % 1);
        const a = pr < 0.5 ? pr * 2 : (1 - pr) * 2;
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      const pr = ((t / p.dur + p.phase) % 1);
      const scale = pr < 0.5 ? 1 + (p.sr - 1) * (pr * 2) : p.sr - (p.sr - 1) * ((pr - 0.5) * 2);
      const dx = Math.sin(t * 0.00007 * p.mf) * 0.40 * p.r * p.mf;
      const dy = Math.cos(t * 0.00006 * p.mf) * 0.50 * p.r * p.mf;
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x + dx, p.y + dy, p.r * scale, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawRain(dt, t) {
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.rotate(8 * Math.PI / 180); ctx.translate(-W / 2, -H / 2);
    for (const p of parts) {
      p.y += p.speed * dt;
      p.x -= p.speed * 0.14 * dt;
      if (p.y > H + p.h) { p.y = -p.h * rand(1, 3); p.x = rand(0, diag); }
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = p.color;
      const r = p.w / 2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(p.x, p.y, p.w, p.h, r); else ctx.rect(p.x, p.y, p.w, p.h);
      ctx.fill();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // Flash orage (Thunder : 300 ms, double pulsation, toutes les 2-7 s)
    if (flash) {
      if (t > flash.next) { flash.start = t; flash.next = t + rand(2000, 7000); }
      const el = t - flash.start;
      if (flash.start && el < 300) {
        let a = 0;
        if (el < 75) a = el / 75; else if (el < 150) a = 1 - (el - 75) / 75;
        else if (el < 225) a = (el - 150) / 75; else a = 1 - (el - 225) / 75;
        ctx.fillStyle = `rgba(81,67,168,${(a * 0.66).toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  function drawSnow(dt, t) {
    for (const p of parts) {
      p.y += refDiag * 0.028 * p.speed * dt + Math.sin(t * 0.001 + p.phase) * 0.4;
      p.x += Math.sin(t * 0.0008 + p.phase) * 0.6;
      if (p.y > H + 6) { p.y = -6; p.x = rand(0, W); }
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, (1.1 + p.scale * 2.4) * (refDiag / 900 + 0.4), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWind(dt) {
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.rotate(-16 * Math.PI / 180); ctx.translate(-W / 2, -H / 2);
    for (const p of parts) {
      p.x += refDiag * 0.22 * p.speed * dt;
      if (p.x > W + 50) { p.x = -50; p.y = rand(0, H); }
      ctx.globalAlpha = isDay ? 0.55 : 0.3;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawHail(dt) {
    for (const p of parts) {
      p.y += refDiag * 0.35 * p.speed * dt;
      if (p.y > H + 8) { p.y = -8; p.x = rand(0, W); }
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMeteors(dt, t) {
    for (const p of parts) {
      if (p.star) {
        const pr = ((t / p.dur + p.phase) % 1);
        ctx.globalAlpha = (pr < 0.5 ? pr * 2 : (1 - pr) * 2) * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      } else if (p.meteor) {
        if (!p.active && t > p.next) { p.active = true; p.t = 0; p.x = rand(W * 0.15, W * 0.95); p.y = rand(0, H * 0.25); }
        if (p.active) {
          p.t += dt;
          const len = refDiag * 0.16, vx = Math.sin(Math.PI / 3) * 0, vy = refDiag * 0.32 * dt;
          p.y += vy; p.x -= vy * 0.577;
          ctx.save();
          ctx.translate(p.x, p.y); ctx.rotate(60 * Math.PI / 180);
          const g = ctx.createLinearGradient(0, 0, 0, len);
          g.addColorStop(0, "rgba(255,255,255,0.95)"); g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.lineCap = "round";
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, len); ctx.stroke();
          ctx.restore();
          if (p.t > 1.4) { p.active = false; p.next = t + rand(5000, 25000); }
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  let lastT = performance.now();
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;


  // ----- Moteur « Material » façon Frosty (SoftSky) -------------------------
  // Dégradé ciel par condition + glow d'horizon, soleil/lune avec halo,
  // bandes de nuages douces dérivantes, étoiles, pluie inclinée par le vent,
  // neige dérivante, brouillard bas et éclairs — inspiré de
  // ui/theme/weatherView/sky/ (SkyStyle) et SoftSkyImplementors de Frosty.
  const SKY_PALETTES = {
    clearDay:      { top: "#2E7CD6", mid: "#7DB3E8", bot: "#FDE8C8", cloud: "#FFFFFF", shadow: "#DCE9F5", glow: "#FFD98A" },
    clearNight:    { top: "#0B1030", mid: "#1B2A5E", bot: "#3B4A8C", cloud: "#2A3A6E", shadow: "#141D3D", glow: "#E8EEF9" },
    partlyDay:     { top: "#3A8BD8", mid: "#8FC3EE", bot: "#FBEFD2", cloud: "#FFFFFF", shadow: "#D8E4F0", glow: "#FFE1A8" },
    partlyNight:   { top: "#101C48", mid: "#27356E", bot: "#4A5A94", cloud: "#35477E", shadow: "#1C2850", glow: "#DCE8FA" },
    cloudyDay:     { top: "#8FA3B8", mid: "#B8C4D0", bot: "#DDE3E8", cloud: "#FFFFFF", shadow: "#9AA8B5", glow: "#E8EEF2" },
    cloudyNight:   { top: "#252B3A", mid: "#3E4658", bot: "#59667A", cloud: "#4A5568", shadow: "#222838", glow: "#8A99B0" },
    rainDay:       { top: "#5E7FA6", mid: "#7E9DBD", bot: "#A9C2D8", cloud: "#7A90AC", shadow: "#4A607C", glow: "#C8DCEC" },
    rainNight:     { top: "#151E33", mid: "#263550", bot: "#41546E", cloud: "#33465F", shadow: "#182338", glow: "#7E9DBD" },
    thunderDay:    { top: "#4A4E7A", mid: "#6A6FA3", bot: "#9A8FB5", cloud: "#7E739E", shadow: "#453A63", glow: "#CFC4E8" },
    thunderNight:  { top: "#120F24", mid: "#2A2350", bot: "#4A3A75", cloud: "#3E3266", shadow: "#1E1840", glow: "#B79CFF" },
    snowDay:       { top: "#A8C4DC", mid: "#CFDCEA", bot: "#F2F6FA", cloud: "#FFFFFF", shadow: "#B9C9DA", glow: "#FFFFFF" },
    snowNight:     { top: "#24344C", mid: "#41587C", bot: "#7088AC", cloud: "#546B8C", shadow: "#2A3C58", glow: "#DCE9F8" },
    sleetDay:      { top: "#7E9DBD", mid: "#A9C2D8", bot: "#CFE0EA", cloud: "#E4EEF5", shadow: "#8AA4BC", glow: "#EAF3FA" },
    sleetNight:    { top: "#1E2C48", mid: "#33496C", bot: "#546E8F", cloud: "#42597C", shadow: "#22334E", glow: "#A9C6E4" },
    fogDay:        { top: "#B9C9D4", mid: "#D3DDE3", bot: "#EDEFF0", cloud: "#F2F4F5", shadow: "#C2CED4", glow: "#F5F7F7" },
    fogNight:      { top: "#232C3C", mid: "#3E4A5A", bot: "#596570", cloud: "#4A5869", shadow: "#2A3442", glow: "#8A99A8" },
    hazeDay:       { top: "#D9B98A", mid: "#EAD9B8", bot: "#F2E8D2", cloud: "#F7EED8", shadow: "#DCC498", glow: "#FFE9B8" },
    hazeNight:     { top: "#33291C", mid: "#5A4832", bot: "#8A7454", cloud: "#6E5A42", shadow: "#40321F", glow: "#D8B98A" },
    windDay:       { top: "#6FA8C9", mid: "#9CC4DC", bot: "#D8EBF2", cloud: "#FFFFFF", shadow: "#AECEDF", glow: "#EAF6FC" },
    windNight:     { top: "#1E3448", mid: "#2E4E6A", bot: "#4A708C", cloud: "#3C5E7A", shadow: "#223C52", glow: "#A9C6DC" },
    hailDay:       { top: "#7E9DBD", mid: "#A9C2D8", bot: "#D8E6EF", cloud: "#EAF2F8", shadow: "#8AA4BC", glow: "#F2F8FC" },
    hailNight:     { top: "#1A2438", mid: "#2A3A55", bot: "#41546E", cloud: "#33465F", shadow: "#182338", glow: "#8A9DBD" },
  };

  function skyPalette() {
    const base = kind === "thunderstorm" ? "thunder" : kind;
    const suffix = isDay ? "Day" : "Night";
    return SKY_PALETTES[base + suffix] || SKY_PALETTES.cloudyDay;
  }

  function hash01(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function hexA(hex, alpha) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${alpha})`;
  }

  function drawSoftSky(now, dt) {
    const pal = skyPalette();
    const t = now - startedAt;
    // Dégradé vertical 3 stops
    let g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.top);
    g.addColorStop(0.55, pal.mid);
    g.addColorStop(1, pal.bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Halo d'horizon
    const glowA = kind === "clear" ? 0.5 : kind === "partly" ? 0.32 : 0.14;
    let rg = ctx.createRadialGradient(W * 0.72, H * 0.86, 0, W * 0.72, H * 0.86, W * 0.62);
    rg.addColorStop(0, hexA(pal.glow, glowA));
    rg.addColorStop(1, hexA(pal.glow, 0));
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);

    // Étoiles la nuit dégagée
    if (!isDay && (kind === "clear" || kind === "partly")) {
      ctx.fillStyle = "#FFFFFF";
      for (let i = 0; i < 90; i++) {
        const sx = hash01(i * 1.7) * W;
        const sy = hash01(i * 2.3 + 40) * H * 0.62;
        const tw = 0.35 + 0.65 * Math.abs(Math.sin(now / 900 + i));
        ctx.globalAlpha = tw * (kind === "clear" ? 0.9 : 0.45);
        ctx.beginPath();
        ctx.arc(sx, sy, 0.8 + hash01(i * 3.1) * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Soleil (jour) ou lune (nuit), atténués par la couverture
    const lightA = kind === "clear" ? 1 : kind === "partly" ? 0.75 : kind === "cloudy" ? 0.18 : 0.05;
    if (lightA > 0.06) {
      const lx = W * 0.78, ly = H * 0.2, lr = Math.max(14, W * 0.028);
      const halo = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr * 3.4);
      halo.addColorStop(0, hexA(pal.glow, 0.55 * lightA));
      halo.addColorStop(1, hexA(pal.glow, 0));
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(lx, ly, lr * 3.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hexA(isDay ? "#FFD76A" : "#EDF2FA", lightA);
      ctx.beginPath(); ctx.arc(lx, ly, lr, 0, Math.PI * 2); ctx.fill();
      if (!isDay) {
        ctx.save();
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath(); ctx.arc(lx + lr * 0.45, ly - lr * 0.25, lr * 0.82, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Bandes de nuages douces dérivantes (ellipses en dégradé radial)
    const cloudCover = kind === "clear" ? 0.35 : kind === "partly" ? 0.65 : kind === "cloudy" ? 1 : kind === "fog" || kind === "haze" ? 0.7 : 0.9;
    const windBoost = kind === "wind" ? 2.2 : 1;
    for (let i = 0; i < 6; i++) {
      const bandY = H * (0.08 + i * 0.13) + hash01(i * 7.7) * 14;
      const rx = W * (0.24 + hash01(i * 3.3) * 0.22);
      const ry = H * (0.045 + hash01(i * 5.1) * 0.05);
      const speed = (6 + hash01(i * 9.4) * 10) * windBoost;
      const span = W + rx * 2;
      let x = -rx + ((hash01(i * 13.7) * span + t * speed / 1000) % span);
      const yOff = Math.sin(now / 2600 + i * 1.7) * 5;
      ctx.save();
      ctx.translate(x, bandY + yOff);
      ctx.scale(1, ry / Math.max(1, rx));
      const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      cg.addColorStop(0, hexA(pal.cloud, 0.5 * cloudCover));
      cg.addColorStop(0.65, hexA(pal.cloud, 0.22 * cloudCover));
      cg.addColorStop(1, hexA(pal.cloud, 0));
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(x + rx * 0.25, bandY + yOff + ry * 0.85);
      ctx.scale(1, (ry * 0.6) / Math.max(1, rx));
      const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      sg.addColorStop(0, hexA(pal.shadow, 0.30 * cloudCover));
      sg.addColorStop(1, hexA(pal.shadow, 0));
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Précipitations
    if (kind === "rain" || kind === "sleet" || kind === "hail" || kind === "thunderstorm") {
      const isSnowMix = kind === "sleet" || kind === "hail";
      const count = kind === "hail" ? 40 : 75;
      const slant = kind === "thunderstorm" ? 9 : 6;
      for (let i = 0; i < count; i++) {
        const fall = (420 + hash01(i * 3.9) * 380) * (kind === "hail" ? 1.5 : 1);
        let x = (hash01(i * 1.31) * (W + 80) + t * slant / 55) % (W + 80) - 40;
        let y = (hash01(i * 2.17) * H + t * fall / 1000) % (H + 30) - 15;
        if (isSnowMix && i % 3 === 0) {
          ctx.fillStyle = "rgba(255,255,255,0.9)";
          ctx.beginPath(); ctx.arc(x + Math.sin(now / 600 + i) * 6, y, 2, 0, Math.PI * 2); ctx.fill();
        } else if (kind === "hail") {
          ctx.fillStyle = "rgba(230,242,255,0.95)";
          ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.strokeStyle = "rgba(200,225,250,0.75)";
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - slant, y + 15); ctx.stroke();
        }
      }
    } else if (kind === "snow") {
      for (let i = 0; i < 55; i++) {
        const fall = 32 + hash01(i * 4.3) * 38;
        let x = (hash01(i * 1.9) * (W + 40) + Math.sin(now / 800 + i * 1.3) * 14) % (W + 40);
        if (x < 0) x += W + 40;
        let y = (hash01(i * 2.9) * H + t * fall / 1000) % (H + 20) - 10;
        ctx.fillStyle = `rgba(255,255,255,${0.55 + hash01(i * 5.7) * 0.4})`;
        ctx.beginPath(); ctx.arc(x - 20, y, 1 + hash01(i * 6.3) * 2.4, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Brouillard bas
    if (kind === "fog" || kind === "haze") {
      const fa = (kind === "fog" ? 0.5 : 0.32) + Math.sin(now / 2400) * 0.05;
      const fg = ctx.createLinearGradient(0, H * 0.45, 0, H);
      fg.addColorStop(0, hexA(pal.bot, 0));
      fg.addColorStop(1, hexA(pal.bot, fa));
      ctx.fillStyle = fg;
      ctx.fillRect(0, H * 0.45, W, H * 0.55);
    }

    // Éclair orageux (impulsion toutes les ~5 s)
    if (kind === "thunderstorm" || kind === "thunder") {
      const cyc = now % 5200;
      if (cyc < 240) {
        const a = (cyc < 100 ? cyc / 100 : 1 - (cyc - 100) / 140) * 0.32;
        ctx.fillStyle = `rgba(220,225,255,${a.toFixed(3)})`;
        ctx.fillRect(0, 0, W, H);
      }
    }
  }

  // --- Mode useweather : scène du bundle @useweather/core (js/useweather-core.js)
  const uwContainer = document.getElementById("useweatherBg");
  const UW_CONDITIONS = { clear: "clear", partly: "partly-cloudy", cloudy: "cloudy", fog: "fog", haze: "fog", rain: "rain", sleet: "sleet", thunderstorm: "thunderstorm", thunder: "thunderstorm", snow: "snow", wind: "wind", hail: "hail" };
  let uwScene = null, uwAppliedKey = "";
  // Bundle chargé paresseusement, uniquement si l'utilisateur choisit ce mode :
  // 24 Ko de JS qu'il est inutile de parser au démarrage pour les autres modes.
  let uwLoadPromise = null;
  function loadUwBundle() {
    if (window.UseWeatherCore && typeof window.UseWeatherCore.createWeatherScene === "function") return Promise.resolve(true);
    if (uwLoadPromise) return uwLoadPromise;
    uwLoadPromise = new Promise((resolve) => {
      const sc = document.createElement("script");
      sc.src = "js/useweather-core.js";
      sc.onload = () => resolve(true);
      sc.onerror = () => resolve(false);
      document.head.appendChild(sc);
    }).then((ok) => { if (!ok) uwLoadPromise = null; return ok; });
    return uwLoadPromise;
  }
  function syncUwScene() {
    if (!uwContainer || !canvas) return;
    const active = bgMode === "useweather";
    uwContainer.hidden = !active;
    canvas.style.display = active ? "none" : "";
    if (!active) {
      if (uwScene) { try { uwScene.pause(); } catch (e) {} }
      uwAppliedKey = "";
      document.body.classList.remove("uw-dark-sky");
      return;
    }
    const UW = window.UseWeatherCore;
    if (!UW || typeof UW.createWeatherScene !== "function") {
      loadUwBundle().then((ok) => { if (ok && bgMode === "useweather") syncUwScene(); });
      return;
    }
    // 30 fps + pixelRatio plafonné : certains navigateurs/GPU lents peinent
    // à 60 fps plein écran ; le contrôleur de qualité interne dégrade encore
    // la densité de particules si la machine ne suit pas.
    const opts = { condition: UW_CONDITIONS[kind] || "cloudy", timeOfDay: isDay ? "day" : "night", intensity: 0.75, maxFps: 30, maxPixelRatio: 1.5 };
    const key = JSON.stringify(opts) + "|" + (paused ? "p" : "r");
    if (uwScene && uwAppliedKey === key) return;
    try {
      const pal = UW.getSkyPalette ? UW.getSkyPalette(opts.condition, opts.timeOfDay) : null;
      if (pal && pal.top) {
        const n = parseInt(pal.top.slice(1), 16);
        const lum = (0.2126 * (n >> 16 & 255) + 0.7152 * (n >> 8 & 255) + 0.0722 * (n & 255)) / 255;
        document.body.classList.toggle("uw-dark-sky", lum < 0.5);
      }
    } catch (e) {}
    try {
      if (!uwScene) uwScene = UW.createWeatherScene(uwContainer, opts);
      else uwScene.update(opts);
      if (paused) uwScene.pause(); else uwScene.resume();
      uwAppliedKey = key;
    } catch (e) { uwScene = null; uwAppliedKey = ""; }
  }

  // --- Mode Atmoscene : scènes de l'API publique atmoscene (client vendorisé)
  const atmoContainer = document.getElementById("atmosceneBg");
  const ATMO_DAY = { clear: "clear-mild", partly: "partly-cloudy", cloudy: "overcast", fog: "fog", haze: "haze", rain: "rain", sleet: "drizzle", thunderstorm: "storm", thunder: "storm", snow: "moderate-snow", wind: "windy", hail: "heavy-rain" };
  const ATMO_NIGHT = { clear: "clear-night", partly: "partly-cloudy-night", cloudy: "overcast-night", fog: "fog-night", haze: "haze-night", rain: "rain-night", sleet: "drizzle-night", thunderstorm: "storm-night", thunder: "storm-night", snow: "moderate-snow-night", wind: "windy-night", hail: "heavy-rain-night" };
  let atmoClient = null, atmoAppliedKey = "", atmoMountSeq = 0;
  function atmoPhase() {
    const h = new Date().getHours();
    if (isDay) {
      if (h < 7) return "dawn";
      if (h < 11) return "morning";
      if (h < 15) return "noon";
      if (h < 18) return "afternoon";
      if (h < 20) return "sunset";
      return "dusk";
    }
    if (h >= 19 && h < 21) return "evening";
    if (h >= 21 && h < 23) return "moonrise";
    if (h < 2) return "midnight";
    if (h < 4) return "late-night";
    if (h < 5) return "moonset";
    return "pre-dawn-night";
  }
  function atmoMoonPhase() {
    const synodic = 29.53058867;
    let age = ((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % synodic;
    if (age < 0) age += synodic;
    const names = ["new", "waxing-crescent", "first-quarter", "waxing-gibbous", "full", "waning-gibbous", "last-quarter", "waning-crescent"];
    return names[Math.round((age / synodic) * 8) % 8];
  }
  async function syncAtmoScene() {
    if (!atmoContainer || !canvas) return;
    const active = bgMode === "atmoscene";
    atmoContainer.hidden = !active;
    canvas.style.display = active ? "none" : "";
    if (!active) { atmoAppliedKey = ""; return; }
    const weather = (isDay ? ATMO_DAY : ATMO_NIGHT)[kind] || (isDay ? "overcast" : "overcast-night");
    const phase = atmoPhase();
    const moonPhase = isDay ? null : atmoMoonPhase();
    const key = `${weather}|${phase}|${moonPhase}`;
    if (atmoAppliedKey === key) return;
    atmoAppliedKey = key;
    const seq = ++atmoMountSeq;
    try {
      if (!atmoClient) {
        const mod = await import("./atmoscene-client.mjs");
        atmoClient = new mod.AtmosceneClient({});
      }
      if (seq !== atmoMountSeq || bgMode !== "atmoscene") return;
      const scene = await atmoClient.resolve({ mode: isDay ? "day" : "night", phase, moonPhase, weather });
      if (seq !== atmoMountSeq || bgMode !== "atmoscene") return;
      await atmoClient.mount(atmoContainer, scene);
    } catch (e) {
      // API distante injoignable : repli sur le dégradé statique de notre canvas.
      if (seq === atmoMountSeq && bgMode === "atmoscene") {
        atmoContainer.hidden = true;
        canvas.style.display = "";
        try { drawBackground(); } catch (err) {}
      }
    }
  }

  function drawScene(now, dt) {
    if (bgMode === "atmoscene") { syncAtmoScene(); return; }
    if (bgMode === "useweather") { syncUwScene(); return; }
    if (bgMode === "material") { drawSoftSky(now, dt); return; }
    drawBackground();
    if (bgMode === "none") return;
    // Sur grand écran, seules les TAILLES des particules (refW/refDiag,
    // plafonnées à 640px) restent comparables au mobile : leurs positions
    // couvrent tout l'écran. Ne surtout pas appliquer de scale() global
    // autour du centre — il confinait l'animation au milieu sur desktop.
    if (kind === "clear") isDay ? drawSun(now - startedAt) : drawMeteors(dt, now);
    else if (["partly", "cloudy", "fog", "haze", "thunder"].includes(kind)) drawClouds(now - startedAt);
    else if (["rain", "sleet", "thunderstorm"].includes(kind)) drawRain(dt, now);
    else if (kind === "snow") drawSnow(dt, now);
    else if (kind === "wind") drawWind(dt);
    else if (kind === "hail") drawHail(dt);
  }

  // Throttling : les nuages bougent de <1px/image (comme l'original Android
  // en FRAME_RATE_LOW) ; pluie/neige/vent/sun restent fluides à 30 fps.
  let lastDrawT = 0, lastMiniT = 0, lastSceneT = performance.now();
  let paused = false;
  function sceneIntervalMs() {
    return ["partly", "cloudy", "fog", "haze", "thunder"].includes(kind) ? 50 : 33;
  }

  function frame(now) {
    if (paused) { raf = null; return; }
    if (now - lastDrawT >= sceneIntervalMs() || fadeFrom) {
      const dt = Math.min((now - lastSceneT) / 1000, 0.1);
      lastDrawT = now;
      lastSceneT = now;
      drawScene(now, dt);
      hasDrawn = true;
      if (fadeFrom) {
        const fp = (now - fadeStart) / FADE_MS;
        if (fp >= 1) {
          fadeFrom = null;
        } else {
          ctx.save();
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.globalAlpha = 1 - fp;
          ctx.drawImage(fadeFrom, 0, 0);
          ctx.restore();
          ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
        }
      }
    }
    if (now - lastMiniT >= 50) {
      const dtm = Math.min((now - lastMiniT) / 1000, 0.1) || 0.05;
      lastMiniT = now;
      drawMinis(now, dtm);
    }
    raf = requestAnimationFrame(frame);
  }

  function setCondition(newKind, day) {
    const nextKind = newKind || "cloudy";
    const nextIsDay = day !== false;
    if (hasDrawn && canvas.width > 0 && !reduced && (nextKind !== kind || nextIsDay !== isDay)) {
      try {
        const snap = document.createElement("canvas");
        snap.width = canvas.width;
        snap.height = canvas.height;
        snap.getContext("2d").drawImage(canvas, 0, 0);
        fadeFrom = snap;
        fadeStart = performance.now();
      } catch (e) {
        fadeFrom = null;
      }
    }
    kind = nextKind;
    isDay = nextIsDay;
    if (bgMode === "useweather") syncUwScene();
    if (bgMode === "atmoscene") syncAtmoScene();
    startedAt = performance.now();
    lastT = startedAt;
    document.body.classList.toggle("weather-dark-text", !isDay && kind !== "snow");
    document.body.dataset.weatherKind = kind;
    document.body.dataset.weatherDay = isDay ? "day" : "night";
    resize();
    if (reduced || bgMode === "none") {
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      drawScene(performance.now(), 0);
    } else if (raf === null) {
      raf = requestAnimationFrame(frame);
    }
  }

  window.addEventListener("resize", resize);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) setPaused(true);
    else setPaused(document.body.classList.contains("detail-open"));
  });
  resize();
  if (!reduced) raf = requestAnimationFrame(frame);
  else drawScene(performance.now(), 0);

  // ==========================================================================
  // Miniatures animées (cartes villes du tiroir) — même esprit implementors,
  // version légère sur petits canvas, pilotée par la même boucle RAF.
  // ==========================================================================
  const minis = new Map();

  function miniParticles(mkind, day, w, h) {
    const arr = [];
    const R = (a, b) => a + Math.random() * (b - a);
    if (mkind === "clear" && day) {
      arr.push({ sun: true });
    } else if (mkind === "clear" && !day) {
      for (let i = 0; i < 16; i++) arr.push({ star: true, x: R(0, w), y: R(0, h * 0.7), r: R(0.6, 1.6), dur: R(2000, 4500), phase: Math.random() });
    } else if (["partly", "cloudy", "fog", "haze", "thunder"].includes(mkind)) {
      const cols = { partly: day ? "#CBF5FF" : "#97A8CA", cloudy: day ? "#A0B3BF" : "#5F686C", fog: day ? "#93B9FF" : "#2A5476", haze: day ? "#FFDDA1" : "#4D3314", thunder: day ? "#AB90DB" : "#2C1C4D" };
      for (let i = 0; i < 4; i++) arr.push({ cloud: true, x: R(-10, w), y: R(6, h * 0.75), r: R(w * 0.22, w * 0.4), sr: R(1.1, 1.2), dur: R(7000, 10500), phase: Math.random(), color: cols[mkind] || "#FFFFFF", alpha: mkind === "partly" ? 0.35 : 0.3 });
      if (!day && mkind === "partly") for (let i = 0; i < 10; i++) arr.push({ star: true, x: R(0, w), y: R(0, h * 0.6), r: R(0.6, 1.4), dur: R(2500, 5000), phase: Math.random() });
    } else if (mkind === "rain" || mkind === "sleet" || mkind === "thunderstorm") {
      const n = mkind === "sleet" ? 12 : 20;
      for (let i = 0; i < n; i++) arr.push({ drop: true, x: R(0, w), y: R(-h, h), wdt: R(1, 2), hgt: R(7, 13), speed: R(120, 210), color: i % 3 ? "#80C5FF" : "#FFFFFF" });
      if (mkind === "thunderstorm") arr.push({ flashMini: true, next: performance.now() + R(2000, 6000), start: 0 });
    } else if (mkind === "snow") {
      for (let i = 0; i < 16; i++) arr.push({ flake: true, x: R(0, w), y: R(-h, h), r: R(1, 2.6), speed: R(14, 30), phase: R(0, 6.28) });
    } else if (mkind === "wind") {
      for (let i = 0; i < 18; i++) arr.push({ windLine: true, x: R(0, w), y: R(0, h), len: R(12, 34), speed: R(40, 90) });
    } else if (mkind === "hail") {
      for (let i = 0; i < 14; i++) arr.push({ hailP: true, x: R(0, w), y: R(-h, h), r: R(1.4, 3), speed: R(90, 150) });
    }
    return arr;
  }

  function drawMini(m, t, dt) {
    const cvs = m.canvas;
    const w = cvs.width, h = cvs.height;
    if (!w || !h) return;
    const g = cvs.getContext("2d");
    if (!g) return;
    const [c1, c2, c3] = bgColorsFor(m.kind, m.isDay);
    const grad = g.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, c1); grad.addColorStop(0.5, c2); grad.addColorStop(1, c3);
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    const el = t - m.startedAt;
    for (const p of m.parts) {
      if (p.sun) {
        g.save();
        g.translate(w, 0.5 * w);
        g.fillStyle = "#FFFFFF";
        [0.16, 0.08, 0.04].forEach((a, i) => {
          g.globalAlpha = a;
          const u = (0.5 * 0.47 * w) * [1, 1.7794, 3.0594][i];
          const ang = (90 / (3000 + 1000 * i)) * el;
          for (let k = 0; k < 4; k++) {
            g.save(); g.rotate((ang + k * 22.5) * Math.PI / 180);
            g.fillRect(-u, -u, u * 2, u * 2); g.restore();
          }
        });
        g.restore(); g.globalAlpha = 1;
      } else if (p.cloud) {
        const pr = ((el / p.dur + p.phase) % 1);
        const scale = pr < 0.5 ? 1 + (p.sr - 1) * pr * 2 : p.sr - (p.sr - 1) * (pr - 0.5) * 2;
        g.globalAlpha = p.alpha;
        g.fillStyle = p.color;
        g.beginPath(); g.arc(p.x + Math.sin(el * 0.00007) * 8, p.y, p.r * scale, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      } else if (p.star) {
        const pr = ((el / p.dur + p.phase) % 1);
        g.globalAlpha = pr < 0.5 ? pr * 2 : (1 - pr) * 2;
        g.fillStyle = "#FFFFFF";
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
        g.globalAlpha = 1;
      } else if (p.drop) {
        p.y += p.speed * dt; p.x -= p.speed * 0.14 * dt;
        if (p.y > h + p.hgt) { p.y = -p.hgt; p.x = Math.random() * w; }
        g.save(); g.translate(w / 2, h / 2); g.rotate(8 * Math.PI / 180); g.translate(-w / 2, -h / 2);
        g.globalAlpha = 0.85; g.fillStyle = p.color;
        g.beginPath();
        if (g.roundRect) g.roundRect(p.x, p.y, p.wdt, p.hgt, p.wdt / 2); else g.rect(p.x, p.y, p.wdt, p.hgt);
        g.fill(); g.restore(); g.globalAlpha = 1;
      } else if (p.flake) {
        p.y += p.speed * dt; p.x += Math.sin(el * 0.001 + p.phase) * 0.4;
        if (p.y > h + 4) { p.y = -4; p.x = Math.random() * w; }
        g.globalAlpha = 0.9; g.fillStyle = "#FFFFFF";
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      } else if (p.windLine) {
        p.x += p.speed * dt;
        if (p.x > w + p.len) { p.x = -p.len; p.y = Math.random() * h; }
        g.globalAlpha = 0.55; g.fillStyle = "#F0C894";
        g.fillRect(p.x, p.y, p.len, 1.6); g.globalAlpha = 1;
      } else if (p.hailP) {
        p.y += p.speed * dt;
        if (p.y > h + 6) { p.y = -6; p.x = Math.random() * w; }
        g.globalAlpha = 0.9; g.fillStyle = "#B9DEFF";
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      } else if (p.flashMini) {
        if (t > p.next) { p.start = t; p.next = t + 2000 + Math.random() * 5000; }
        const e2 = t - p.start;
        if (p.start && e2 < 300) {
          let a = 0;
          if (e2 < 75) a = e2 / 75; else if (e2 < 150) a = 1 - (e2 - 75) / 75;
          else if (e2 < 225) a = (e2 - 150) / 75; else a = 1 - (e2 - 225) / 75;
          g.fillStyle = "rgba(81,67,168," + (a * 0.66).toFixed(3) + ")";
          g.fillRect(0, 0, w, h);
        }
      }
    }
    if (m.temp != null) {
      g.save();
      const hero = document.querySelector(".hero");
      const heroFont = hero ? getComputedStyle(hero).fontFamily : getComputedStyle(document.body).fontFamily;
      const txt = Math.round(m.temp) + "°";
      g.font = "bold 16px " + heroFont;
      g.textBaseline = "middle";
      g.textAlign = "center";
      g.fillStyle = "transparent";
      g.strokeStyle = "rgba(255,255,255,0.9)";
      g.lineWidth = 1;
      g.shadowBlur = 2;
      g.shadowColor = "rgba(0,0,0,0.6)";
      g.strokeText(txt, w / 2, h / 2);
      g.restore();
    }
  }

  function registerMini(cvs, mkind, day, sizeW, sizeH, temp) {
    if (!cvs) return;
    const key = mkind + "|" + (day ? "day" : "night");
    const prev = minis.get(cvs);
    if (prev && prev.key === key) {
      if (temp != null) prev.temp = temp;
      return;
    }
    const W2 = sizeW || 152, H2 = sizeH || 112;
    cvs.width = W2; cvs.height = H2;
    minis.set(cvs, {
      canvas: cvs, kind: mkind, isDay: day !== false, key,
      parts: miniParticles(mkind, day !== false, W2, H2),
      startedAt: performance.now(),
      temp: temp != null ? temp : null,
    });
    if (!reduced && raf === null) { lastT = performance.now(); raf = requestAnimationFrame(frame); }
  }

  function drawMinis(t, dt) {
    // Pause quand le tiroir est fermé (mobile) : miniatures visibles seulement
    // tiroir ouvert ou permanent en grand écran.
    const drawer = document.getElementById("drawer");
    const visible = drawer && (drawer.classList.contains("open") || document.body.classList.contains("welcome-active") || window.matchMedia("(min-width: 1024px)").matches);
    if (!visible) return;
    minis.forEach((m) => {
      if (m.canvas.isConnected && m.canvas.clientWidth > 0) drawMini(m, t, dt);
    });
  }

  function setPaused(p) {
    paused = !!p;
    syncUwScene();
    syncAtmoScene();
    if (paused) {
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
    } else if (!reduced && raf === null) {
      lastT = performance.now();
      lastDrawT = 0;
      lastSceneT = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  // Boucle météo de la page de bienvenue (logo + Breether + recherche) :
  // change de condition toutes les 4 secondes, en boucle, jusqu'à la sélection.
  const WELCOME_SEQUENCE = ["clear", "partly", "cloudy", "rain", "thunderstorm", "sleet", "snow", "fog", "haze", "wind", "hail"];
  let welcomeTimer = null;
  let welcomeIdx = 0;
  function startWelcomeCycle() {
    if (reduced || welcomeTimer || bgMode === "none") return;
    const baseDay = (() => { const h = new Date().getHours(); return h >= 7 && h < 21; })();
    const tick = () => {
      if (document.hidden || paused) return;
      setCondition(WELCOME_SEQUENCE[welcomeIdx % WELCOME_SEQUENCE.length], baseDay);
      welcomeIdx += 1;
    };
    tick();
    welcomeTimer = setInterval(tick, 4000);
  }
  function stopWelcomeCycle() {
    if (welcomeTimer) { clearInterval(welcomeTimer); welcomeTimer = null; }
  }

  function setBgMode(m) {
    bgMode = m === "material" || m === "none" || m === "useweather" || m === "atmoscene" ? m : "breezy";
    if (bgMode === "atmoscene") {
      syncUwScene();
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      syncAtmoScene();
      if (document.body.classList.contains("welcome-active")) startWelcomeCycle();
      return;
    }
    if (bgMode === "useweather") {
      // La scène useweather a sa propre boucle : arrêter la nôtre.
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      syncAtmoScene();
      syncUwScene();
      if (document.body.classList.contains("welcome-active")) startWelcomeCycle();
      return;
    }
    syncUwScene();
    syncAtmoScene();
    if (bgMode === "none") {
      stopWelcomeCycle();
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      drawBackground();
      return;
    }
    resize();
    if (!reduced && raf === null) {
      lastT = performance.now();
      lastDrawT = 0;
      raf = requestAnimationFrame(frame);
    }
    if (document.body.classList.contains("welcome-active")) startWelcomeCycle();
  }

  const api = { setCondition, registerMini, setPaused, setBgMode, startWelcomeCycle, stopWelcomeCycle, getState: () => ({ kind, isDay, bgMode }) };
  // Exposition explicite : `const` seul ne crée pas window.BreetherWeatherView,
  // et app.js teste window.BreetherWeatherView avant d'appeler setCondition.
  window.BreetherWeatherView = api;
  return api;
})();
