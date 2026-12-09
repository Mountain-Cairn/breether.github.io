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
    window.BreetherWeatherView = { setCondition() {}, getState: () => ({ kind: "cloudy", isDay: true }) };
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
  let kind = "cloudy", isDay = true;
  let parts = [], startedAt = performance.now(), raf = null, flash = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    diag = Math.hypot(W, H);
    canvas.width = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
  }

  function bgColors() {
    const n = !isDay;
    switch (kind) {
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

  // ---- Fabriques de particules (constantes Android) ----
  function buildClouds(type) {
    const w = W;
    const day = isDay;
    let specs;
    if (type === "fog" || type === "haze") {
      const c = type === "fog" ? (day ? "#93B9FF" : "#2A5476") : (day ? "#FFDDA1" : "#4D3314");
      const R = (x, y, r, sr, mf, dur) => ({ x: w * x, y: w * y, r: w * r, sr, mf, dur, color: c, alpha: 0.3 });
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
      const R = (x, y, r, sr, mf, a, dur) => ({ x: w * x, y: w * y, r: w * r, sr, mf, dur, color: c, alpha: a });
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
      const R = (x, y, r, sr, mf, a, dur) => ({ x: w * x, y: w * y, r: w * r, sr, mf, dur, color: c, alpha: a });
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
      const maxW = (type === "sleet" ? 0.006 : 0.003) * diag;
      const minW = (type === "sleet" ? 0.004 : 0.002) * diag;
      const wdt = rand(minW, maxW);
      return {
        x: rand(0, diag), y: rand(-diag, H),
        w: wdt, h: rand(wdt * 6, wdt * 10),
        speed: diag / (1000 * rand(1.75, 2.75)) * vel * 1000,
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
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c1); g.addColorStop(0.5, c2); g.addColorStop(1, c3);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawSun(t) {
    // SunImplementor : 3 couches de carrés tournants (vitesses 90/(3000+1000i) °/ms)
    const cx = W, cy = 0.5 * W;
    const alphas = [0.16, 0.08, 0.04];
    const units = [0.5 * 0.47 * W, 1.7794 * 0.5 * 0.47 * W, 3.0594 * 0.5 * 0.47 * W];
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
      p.y += diag * 0.028 * p.speed * dt + Math.sin(t * 0.001 + p.phase) * 0.4;
      p.x += Math.sin(t * 0.0008 + p.phase) * 0.6;
      if (p.y > H + 6) { p.y = -6; p.x = rand(0, W); }
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, (1.1 + p.scale * 2.4) * (diag / 900 + 0.4), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawWind(dt) {
    ctx.save();
    ctx.translate(W / 2, H / 2); ctx.rotate(-16 * Math.PI / 180); ctx.translate(-W / 2, -H / 2);
    for (const p of parts) {
      p.x += diag * 0.22 * p.speed * dt;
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
      p.y += diag * 0.35 * p.speed * dt;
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
          const len = diag * 0.16, vx = Math.sin(Math.PI / 3) * 0, vy = diag * 0.32 * dt;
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

  function drawScene(now, dt) {
    drawBackground();
    if (kind === "clear") isDay ? drawSun(now - startedAt) : drawMeteors(dt, now);
    else if (["partly", "cloudy", "fog", "haze", "thunder"].includes(kind)) drawClouds(now - startedAt);
    else if (["rain", "sleet", "thunderstorm"].includes(kind)) drawRain(dt, now);
    else if (kind === "snow") drawSnow(dt, now);
    else if (kind === "wind") drawWind(dt);
    else if (kind === "hail") drawHail(dt);
  }

  function frame(now) {
    const dt = Math.min((now - lastT) / 1000, 0.05);
    lastT = now;
    drawScene(now, dt);
    raf = requestAnimationFrame(frame);
  }

  function setCondition(newKind, day) {
    kind = newKind || "cloudy";
    isDay = day !== false;
    startedAt = performance.now();
    lastT = startedAt;
    document.body.classList.toggle("weather-dark-text", !isDay && kind !== "snow");
    document.body.dataset.weatherKind = kind;
    document.body.dataset.weatherDay = isDay ? "day" : "night";
    resize();
    if (reduced) {
      if (raf !== null) { cancelAnimationFrame(raf); raf = null; }
      drawScene(performance.now(), 0);
    } else if (raf === null) {
      raf = requestAnimationFrame(frame);
    }
  }

  window.addEventListener("resize", resize);
  resize();
  if (!reduced) raf = requestAnimationFrame(frame);
  else drawScene(performance.now(), 0);

  const api = { setCondition, getState: () => ({ kind, isDay }) };
  // Exposition explicite : `const` seul ne crée pas window.BreetherWeatherView,
  // et app.js teste window.BreetherWeatherView avant d'appeler setCondition.
  window.BreetherWeatherView = api;
  return api;
})();
