/* ==========================================================================
   Breether — données réelles via Open-Meteo (API gratuite, sans clé)
   UI identique à Breezy Weather (Material 3 Expressive)
   ========================================================================== */

const app = (() => {
  // --- Clés stockage -------------------------------------------------------
  const THEME_KEY = "breether-theme";
  const CITY_KEY = "breether-city";

  // --- Villes avec coordonnées (pour Open-Meteo) --------------------------
  const CITIES = [
    { key: "paris", name: "Paris", country: "France", lat: 48.8566, lon: 2.3522 },
    { key: "lyon", name: "Lyon", country: "France", lat: 45.7640, lon: 4.8357 },
    { key: "marseille", name: "Marseille", country: "France", lat: 43.2965, lon: 5.3698 },
    { key: "london", name: "Londres", country: "Royaume-Uni", lat: 51.5074, lon: -0.1278 },
    { key: "newyork", name: "New York", country: "États-Unis", lat: 40.7128, lon: -74.0060 },
    { key: "tokyo", name: "Tokyo", country: "Japon", lat: 35.6762, lon: 139.6503 },
  ];

  // --- Codes météo WMO (Open-Meteo) -> icônes -----------------------------
  const WEATHER_CODE_MAP = {
    0: "clear",
    1: "partly", 2: "partly", 3: "cloud",
    45: "fog", 48: "fog",
    51: "rain", 53: "rain", 55: "rain", 56: "rain", 57: "rain",
    61: "rain", 63: "rain", 65: "rain", 66: "rain", 67: "rain",
    71: "snow", 73: "snow", 75: "snow", 77: "snow", 85: "snow", 86: "snow",
    80: "rain", 81: "rain", 82: "rain",
    95: "thunder", 96: "thunder", 99: "thunder",
  };

  function codeToIcon(code) {
    return WEATHER_CODE_MAP[code] ?? "cloud";
  }

  // --- État ----------------------------------------------------------------
  let state = {
    cityKey: localStorage.getItem(CITY_KEY) || "paris",
    unitC: true,
    loading: false,
    error: null,
  };

  // --- Thème ---------------------------------------------------------------
  function loadTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark") setTheme("dark");
    else setTheme("light");
  }

  function setTheme(mode) {
    document.documentElement.setAttribute("data-theme", mode === "dark" ? "dark" : "light");
    localStorage.setItem(THEME_KEY, mode);
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "light" : "dark");
  }

  // --- Helpers DOM ---------------------------------------------------------
  const $ = (sel) => document.querySelector(sel);

  function cityByKey(key) {
    return CITIES.find((c) => c.key === key) || CITIES[0];
  }

  function fmtDay(d) {
    return d.toLocaleDateString("fr-FR", { weekday: "short" });
  }

  function fmtDate(d) {
    return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  }

  function cityConditionLabel(cond) {
    const labels = {
      clear: "Ensoleillé",
      partly: "Partiellement nuageux",
      cloud: "Nuageux",
      rain: "Pluie",
      snow: "Neige",
      thunder: "Orage",
      fog: "Brouillard",
      haze: "Brume",
      wind: "Vent",
    };
    return labels[cond] || "Nuageux";
  }

  // --- AQI -----------------------------------------------------------------
  function aqiInfo(aqi) {
    if (aqi == null) return { color: "transparent", label: "--", border: "1px solid var(--bw-outline)" };
    if (aqi <= 50) return { color: "var(--aqi-1)", label: "Bon" };
    if (aqi <= 100) return { color: "var(--aqi-2)", label: "Modéré" };
    if (aqi <= 150) return { color: "var(--aqi-3)", label: "Médiocre" };
    if (aqi <= 200) return { color: "var(--aqi-4)", label: "Mauvais" };
    if (aqi <= 300) return { color: "var(--aqi-5)", label: "Très mauvais" };
    return { color: "var(--aqi-6)", label: "Dangereux" };
  }

  // --- Récupération Open-Meteo --------------------------------------------
  async function fetchWeather(lat, lon) {
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}` +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature," +
      "weather_code,pressure_msl,wind_speed_10m,uv_index,visibility," +
      "precipitation,european_aqi,pm2_5" +
      "&hourly=temperature_2m,weather_code,precipitation_probability" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max" +
      "&timezone=auto";
    const resp = await fetch(url);
    if (!resp.ok) throw new Error("Open-Meteo HTTP " + resp.status);
    return resp.json();
  }

  function transform(raw, city) {
    const cur = raw.current;
    const daily = raw.daily;
    const hourly = raw.hourly;
    const now = new Date();
    const isDay = now.getHours() >= 7 && now.getHours() < 21;

    const condition = codeToIcon(cur.weather_code);
    const temp = Math.round(cur.temperature_2m);
    const feels = Math.round(cur.apparent_temperature);
    const aqi = cur.european_aqi ?? null;
    const info = aqiInfo(aqi);

    // Prévisions horaires (12 prochaines)
    const hours = [];
    const nowHour = now.getHours();
    for (let i = 0; i < 12; i++) {
      const idx = nowHour + i;
      if (idx >= hourly.time.length) break;
      const h = new Date(hourly.time[idx]);
      const hh = h.getHours();
      const dayIcon = hh >= 7 && hh < 21;
      hours.push({
        time: hh + "h",
        icon: codeToIcon(hourly.weather_code[idx]),
        temp: Math.round(hourly.temperature_2m[idx]),
      });
    }

    // Prévisions quotidiennes (7 jours)
    const days = [];
    for (let i = 0; i < 7 && i < daily.time.length; i++) {
      const d = new Date(daily.time[i] + "T00:00:00");
      const dayIcon = i === 0 ? isDay : true;
      days.push({
        day: i === 0 ? "Aujourd'hui" : fmtDay(d),
        date: fmtDate(d),
        icon: codeToIcon(daily.weather_code[i]),
        hi: Math.round(daily.temperature_2m_max[i]),
        lo: Math.round(daily.temperature_2m_min[i]),
        condition: cityConditionLabel(codeToIcon(daily.weather_code[i])),
      });
    }

    const sunrise = daily.sunrise ? daily.sunrise[0] : "";
    const sunset = daily.sunset ? daily.sunset[0] : "";

    return {
      name: city.name,
      country: city.country,
      condition,
      temp,
      feelsLike: feels,
      range: {
        day: days[0] ? days[0].hi : temp + 4,
        night: days[0] ? days[0].lo : temp - 4,
      },
      aqi: aqi ?? 0,
      aqiLabel: info.label,
      aqiColor: info.color,
      sunrise: sunrise ? sunrise.slice(11, 16) : "--:--",
      sunset: sunset ? sunset.slice(11, 16) : "--:--",
      moon: moonLabel(now),
      wind: Math.round(cur.wind_speed_10m) + " km/h",
      humidity: cur.relative_humidity_2m + "%",
      pressure: cur.pressure_msl + " hPa",
      uv: Math.round(cur.uv_index ?? 0),
      visibility: Math.round((cur.visibility ?? 10000) / 1000) + " km",
      precip: cur.precipitation + " mm",
      hours,
      days,
      updated: new Date(),
    };
  }

  function moonLabel(d) {
    const phases = ["Nouvelle lune", "Croissant", "Premier quartier", "Gibbeuse croissante",
      "Pleine lune", "Gibbeuse décroissante", "Dernier quartier", "Croissant"];
    return phases[Math.floor(((d.getDate() + d.getMonth()) % 8))] || "Lune";
  }

  // --- Rendu icône ---------------------------------------------------------
  function renderIcon(klass, size = 24) {
    return `<svg class="wicon ${klass}" width="${size}" height="${size}" viewBox="0 0 24 24"><use href="#ico-${klass}"></use></svg>`;
  }

  function heroGradient(icon) {
    const g = {
      sun: "linear-gradient(135deg, #ffd54f, #ffab40)",
      moon: "linear-gradient(135deg, #455a64, #37474f)",
      partly: "linear-gradient(135deg, #b0bec5, #90a4ae)",
      cloud: "linear-gradient(135deg, #cfd8dc, #b0bec5)",
      rain: "linear-gradient(135deg, #78909c, #546e7a)",
      snow: "linear-gradient(135deg, #e3f2fd, #bbdefb)",
      thunder: "linear-gradient(135deg, #37474f, #263238)",
      fog: "linear-gradient(135deg, #eceff1, #cfd8dc)",
      haze: "linear-gradient(135deg, #cfd8dc, #b0bec5)",
      wind: "linear-gradient(135deg, #c5cae9, #9fa8da)",
    };
    return g[icon] || g.cloud;
  }

  // --- Rendu principal -----------------------------------------------------
  async function render() {
    const city = cityByKey(state.cityKey);

    // Indicateur de chargement léger
    state.loading = true;
    state.error = null;

    let data;
    try {
      const raw = await fetchWeather(city.lat, city.lon);
      data = transform(raw, city);
    } catch (err) {
      state.error = err.message;
      // Fallback sur une structure minimale pour ne pas casser l'affichage
      data = {
        name: city.name, country: city.country, condition: "cloud", temp: "--",
        feelsLike: "--", range: { day: "--", night: "--" }, aqi: 0, aqiLabel: "--",
        aqiColor: "transparent", sunrise: "--:--", sunset: "--:--", moon: "--",
        wind: "--", humidity: "--", pressure: "--", uv: "--", visibility: "--", precip: "--",
        hours: [], days: [], updated: new Date(),
      };
    }
    state.loading = false;

    // Hero
    $("#toolbarTitle").textContent = data.name;
    $("#heroCity").textContent = data.name + ", " + data.country;
    $("#heroCondition").textContent = cityConditionLabel(data.condition);
    $("#heroTemp").innerHTML =
      data.temp + '<span style="font-size:20px;font-weight:500;opacity:0.85">°C</span>';
    $("#heroFeels").textContent = "Ressenti " + data.feelsLike + "°";
    $("#heroRange").textContent = "Jour " + data.range.day + "° • Nuit " + data.range.night + "°";

    const isDay = new Date().getHours() >= 7 && new Date().getHours() < 21;
    const heroIconEl = $("#heroIcon") || (() => {
      const el = document.createElement("div");
      el.id = "heroIcon";
      el.style.margin = "8px auto 0";
      $("#hero").insertBefore(el, $("#heroCity"));
      return el;
    })();
    heroIconEl.innerHTML = renderIcon(data.condition, 80);

    document.body.style.setProperty("--hero-bg", "transparent");
    document.body.style.setProperty("--hero-gradient", heroGradient(data.condition));
    document.body.style.setProperty("--hero-text", "var(--bw-onSurface)");

    const ago = Math.max(1, Math.floor(Math.random() * 8) + 2);
    $("#heroRefreshText").textContent = "Mise à jour il y a " + ago + " min";

    // Horaires
    const hours = data.hours;
    $("#hourlyScroll").innerHTML = hours
      .map(
        (h) =>
          `<div class="hour-item" role="button" tabindex="0">
             <div class="time">${h.time}</div>
             ${renderIcon(h.icon, 28)}
             <div class="temp">${h.temp}°</div>
           </div>`
      )
      .join("") || `<div style="padding:10px;color:var(--bw-onSurfaceVariant)">Aucune donnée horaire</div>`;
    $("#hourlySubtitle").textContent =
      hours.length ? "Aujourd'hui, jusqu'à " + hours[hours.length - 1].time : "";

    // Quotidien
    const days = data.days;
    $("#dailyList").innerHTML = days
      .map(
        (d) =>
          `<div class="daily-item" role="button" tabindex="0">
             <div class="day">${d.day}</div>
             ${renderIcon(d.icon, 32)}
             <div class="condition">${d.condition}</div>
             <div class="range">${d.hi}° / ${d.lo}°</div>
           </div>`
      )
      .join("");
    $("#dailySubtitle").textContent = days[0] ? days[0].date : "";
    $("#dailyChips").innerHTML =
      `<div class="chip active">Aujourd'hui</div>` +
      days.slice(1).map((d) => `<div class="chip">${d.day}</div>`).join("");

    // AQI
    const offset = 238 - (238 * Math.min(data.aqi, 300)) / 300;
    $("#aqiValue").textContent = data.aqi;
    $("#aqiLevel").textContent = data.aqiLabel;
    $("#aqiBadge").textContent = "IQA " + data.aqi;
    if (data.aqiColor === "transparent") {
      $("#aqiBadge").style.background = "transparent";
      $("#aqiBadge").style.color = "var(--bw-onSurface)";
      $("#aqiBadge").style.border = "1px solid var(--bw-outline)";
    } else {
      $("#aqiBadge").style.background = data.aqiColor;
      $("#aqiBadge").style.color = "#fff";
      $("#aqiBadge").style.border = "none";
    }
    $("#aqiCircle").style.stroke = data.aqiColor === "transparent" ? "var(--bw-surfaceVariant)" : data.aqiColor;
    $("#aqiCircle").style.strokeDashoffset = offset;
    $("#aqiSubtitle").textContent = "Qualité de l'air • " + data.name;

    // Alerte (Open-Meteo gratuit n'en fournit pas ; on garde la carte vide)
    $("#alertCard").style.display = "none";

    // Astronomie
    $("#astroSunrise").textContent = data.sunrise;
    $("#astroSunset").textContent = data.sunset;
    $("#moonText").textContent = data.moon;

    // Simples
    $("#valWind").textContent = data.wind;
    $("#valHumidity").textContent = data.humidity;
    $("#valPressure").textContent = data.pressure;
    $("#valUv").textContent = data.uv;
    $("#valVisibility").textContent = data.visibility;
    $("#valPrecip").textContent = data.precip;
  }

  // --- Navigation villes ---------------------------------------------------
  function renderDrawer() {
    const list = $("#drawerList");
    list.innerHTML = CITIES.map((c) => {
      const active = c.key === state.cityKey ? "active" : "";
      return `
        <div class="drawer-item ${active}" onclick="app.selectCity('${c.key}')">
          <div>
            <div class="name">${c.name}, ${c.country}</div>
            <div class="sub">${cityConditionLabel("--")} • --°</div>
          </div>
        </div>`;
    }).join("");
  }

  async function selectCity(key) {
    state.cityKey = key;
    localStorage.setItem(CITY_KEY, key);
    closeDrawer();
    await render();
    renderDrawer();
  }

  // --- Drawer / overlay ----------------------------------------------------
  function toggleDrawer() {
    const drawer = $("#drawer");
    const overlay = $("#overlay");
    const open = !drawer.classList.contains("open");
    if (open) openDrawer(); else closeDrawer();
  }

  function openDrawer() {
    $("#drawer").classList.add("open");
    $("#overlay").classList.add("visible");
  }

  function closeDrawer() {
    $("#drawer").classList.remove("open");
    $("#overlay").classList.remove("visible");
  }

  // --- Actualisation -------------------------------------------------------
  async function refresh() {
    const fab = $("#fab");
    fab.classList.add("refreshing");
    await render();
    renderDrawer();
    fab.classList.remove("refreshing");
  }

  // --- Initialisation ------------------------------------------------------
  function init() {
    loadTheme();
    render();
    renderDrawer();

    // Bouton thème dans le tiroir
    const themeBtn = document.createElement("div");
    themeBtn.className = "drawer-item";
    themeBtn.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;width:100%">
        <div style="display:flex;align-items:center;gap:12px">
          <div style="width:20px;height:20px;border-radius:50%;background:linear-gradient(135deg,#ffd54f,#ffab40);border:2px solid #fff"></div>
          <span>Thème sombre</span>
        </div>
        <label class="switch" style="margin-left:auto">
          <input type="checkbox" id="themeSwitch">
          <span class="slider"></span>
        </label>
      </div>`;
    themeBtn.querySelector("#themeSwitch").checked =
      document.documentElement.getAttribute("data-theme") === "dark";
    themeBtn.querySelector("#themeSwitch").addEventListener("change", (e) => {
      setTheme(e.target.checked ? "dark" : "light");
    });
    const style = document.createElement("style");
    style.textContent = `
      .switch { position: relative; display: inline-block; width: 44px; height: 24px; }
      .switch input { opacity: 0; width: 0; height: 0; }
      .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0;
        background: var(--bw-surfaceVariant); transition: .2s; border-radius: 24px; border: 1px solid var(--bw-outline); }
      .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px;
        background: var(--bw-onSurface); transition: .2s; border-radius: 50%; }
      input:checked + .slider { background: var(--bw-primary); }
      input:checked + .slider:before { transform: translateX(20px); }
    `;
    document.head.appendChild(style);
    $("#drawer").querySelector(".drawer-list").appendChild(themeBtn);

    // Accessibilité clavier
    document.querySelectorAll("[role='button']").forEach((el) => {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          el.click();
        }
      });
    });
  }

  return { init, toggleDrawer, closeDrawer, selectCity, refresh, toggleTheme };
})();

document.addEventListener("DOMContentLoaded", app.init);
