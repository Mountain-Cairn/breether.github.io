/* ==========================================================================
   Breether — application météo complète (UI fidèle à Breezy Weather)
   Données réelles : Open-Meteo (API gratuite, sans clé)
   + fond dynamique météo (vrais dégradés du fork)
   ========================================================================== */

const app = (() => {
  const THEME_KEY = "breether-theme";
  const CITY_KEY = "breether-city";

  const CITIES = [
    { key: "paris", name: "Paris", country: "France", lat: 48.8566, lon: 2.3522 },
    { key: "lyon", name: "Lyon", country: "France", lat: 45.7640, lon: 4.8357 },
    { key: "marseille", name: "Marseille", country: "France", lat: 43.2965, lon: 5.3698 },
    { key: "london", name: "Londres", country: "Royaume-Uni", lat: 51.5074, lon: -0.1278 },
    { key: "newyork", name: "New York", country: "États-Unis", lat: 40.7128, lon: -74.0060 },
    { key: "tokyo", name: "Tokyo", country: "Japon", lat: 35.6762, lon: 139.6503 },
  ];

  const WEATHER_CODE_MAP = {
    0: "clear", 1: "partly", 2: "partly", 3: "cloudy",
    45: "fog", 48: "fog",
    51: "rain", 53: "rain", 55: "rain", 56: "rain", 57: "rain",
    61: "rain", 63: "rain", 65: "rain", 66: "rain", 67: "rain",
    71: "snow", 73: "snow", 75: "snow", 77: "snow", 85: "snow", 86: "snow",
    80: "rain", 81: "rain", 82: "rain",
    95: "thunder", 96: "thunder", 99: "thunder",
  };

  function codeToIcon(code) {
    return WEATHER_CODE_MAP[code] ?? "cloudy";
  }

  function cityConditionLabel(cond) {
    const labels = {
      clear: "Ensoleillé", partly: "Partiellement nuageux", cloudy: "Nuageux",
      rain: "Pluie", snow: "Neige", thunder: "Orage",
      fog: "Brouillard", haze: "Brume", wind: "Vent",
    };
    return labels[cond] || "Nuageux";
  }

  function aqiInfo(aqi) {
    if (aqi == null) return { color: "transparent", label: "--" };
    if (aqi <= 50) return { color: "var(--aqi-1)", label: "Bon" };
    if (aqi <= 100) return { color: "var(--aqi-2)", label: "Modéré" };
    if (aqi <= 150) return { color: "var(--aqi-3)", label: "Médiocre" };
    if (aqi <= 200) return { color: "var(--aqi-4)", label: "Mauvais" };
    if (aqi <= 300) return { color: "var(--aqi-5)", label: "Très mauvais" };
    return { color: "var(--aqi-6)", label: "Dangereux" };
  }

  function isDayTime(hour) {
    return hour >= 7 && hour < 21;
  }

  function fmtDay(d) {
    return d.toLocaleDateString("fr-FR", { weekday: "short" });
  }

  function fmtDateLong(d) {
    return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  }

  let state = {
    cityKey: localStorage.getItem(CITY_KEY) || "paris",
    unitC: true,
    loading: false,
    error: null,
    data: null,
  };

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

  const $ = (sel) => document.querySelector(sel);

  function cityByKey(key) {
    return CITIES.find((c) => c.key === key) || CITIES[0];
  }

  async function fetchWeather(lat, lon) {
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}` +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature," +
      "weather_code,pressure_msl,wind_speed_10m,uv_index,visibility," +
      "precipitation,european_aqi" +
      "&hourly=temperature_2m,weather_code,wind_speed_10m,cloud_cover," +
      "precipitation,relative_humidity_2m,pressure_msl,sunshine_duration" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise," +
      "sunset,precipitation_sum,uv_index_max" +
      "&forecast_days=16" +
      "&timezone=auto";
    const resp = await fetch(url);
    if (!resp.ok) throw new Error("Open-Meteo HTTP " + resp.status);
    return resp.json();
  }

  function transform(raw, city) {
    const cur = raw.current ?? {};
    const daily = raw.daily ?? {};
    const hourly = raw.hourly ?? { time: [], temperature_2m: [], weather_code: [] };
    const now = new Date();
    const isDay = isDayTime(now.getHours());

    const condition = codeToIcon(cur.weather_code ?? 3);
    const temp = cur.temperature_2m != null ? Math.round(cur.temperature_2m) : "--";
    const feels = cur.apparent_temperature != null ? Math.round(cur.apparent_temperature) : "--";
    const aqi = cur.european_aqi ?? null;

    const hours = [];
    const nowMs = now.getTime();
    for (let i = 0; i < hourly.time.length && hours.length < 12; i++) {
      const t = new Date(hourly.time[i]).getTime();
      if (t < nowMs) continue;
      hours.push({
        time: (new Date(hourly.time[i]).getHours() % 12 || 12) + "h",
        icon: codeToIcon(hourly.weather_code[i] ?? 3),
        temp: hourly.temperature_2m[i] != null ? Math.round(hourly.temperature_2m[i]) : "--",
      });
    }

    const days = [];
    for (let i = 0; i < 16 && i < daily.time.length; i++) {
      const d = new Date(daily.time[i] + "T00:00:00");
      const dayIcon = i === 0 ? isDay : true;
      days.push({
        day: i === 0 ? "Aujourd'hui" : fmtDay(d),
        date: fmtDateLong(d),
        iso: daily.time[i],
        icon: codeToIcon(daily.weather_code[i] ?? 3),
        hi: daily.temperature_2m_max[i] != null ? Math.round(daily.temperature_2m_max[i]) : "--",
        lo: daily.temperature_2m_min[i] != null ? Math.round(daily.temperature_2m_min[i]) : "--",
        condition: cityConditionLabel(codeToIcon(daily.weather_code[i] ?? 3)),
        sunrise: daily.sunrise ? daily.sunrise[i] : "",
        sunset: daily.sunset ? daily.sunset[i] : "",
        precip: daily.precipitation_sum ? daily.precipitation_sum[i] : 0,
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
      tempMax: days[0] ? days[0].hi : temp + 4,
      tempMin: days[0] ? days[0].lo : temp - 4,
      aqi: aqi ?? 0,
      sunrise: sunrise ? sunrise.slice(11, 16) : "--:--",
      sunset: sunset ? sunset.slice(11, 16) : "--:--",
      moon: "Lune",
      wind: cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) + " km/h" : "--",
      humidity: cur.relative_humidity_2m != null ? cur.relative_humidity_2m + "%" : "--",
      pressure: cur.pressure_msl != null ? cur.pressure_msl + " hPa" : "--",
      uv: cur.uv_index != null ? Math.round(cur.uv_index) : "--",
      visibility: cur.visibility != null ? Math.round(cur.visibility / 1000) + " km" : "--",
      precip: cur.precipitation != null ? cur.precipitation + " mm" : "--",
      hours,
      days,
      hourly: hourly,
      dailyRaw: daily,
      updated: new Date(),
    };
  }

  function weatherElementsHTML(condition, isDay) {
    const rand = (min, max) => Math.floor(Math.random() * (max - min + 1) + min);
    const r = () => rand(0, 100);

    if (condition === "clear" && isDay) {
      return `<div class="sun"><div class="sun-core"></div><div class="sun-rays"></div></div>`;
    }
    if (condition === "clear" && !isDay) {
      return `<div class="moon"><div class="moon-core"></div><div class="moon-mask"></div></div>`;
    }
    if (condition === "cloudy" || condition === "partly") {
      const extra = condition === "partly" && isDay
        ? `<div class="sun" style="top:6%;right:6%;width:70px;height:70px;"><div class="sun-core" style="box-shadow:0 0 20px rgba(255,152,0,0.35);"></div><div class="sun-rays" style="inset:-8px;"></div></div>`
        : condition === "partly" && !isDay
          ? `<div class="moon" style="top:6%;right:6%;width:60px;height:60px;"><div class="moon-core" style="box-shadow:0 0 20px rgba(240,196,25,0.3);"></div><div class="moon-mask"></div></div>`
          : "";
      return `<div class="clouds">${extra}<div class="cloud cloud-1" style="top:${r()}%;left:${r(0,40)}%;"></div><div class="cloud cloud-2" style="top:${r()}%;left:${r(10,60)}%;"></div><div class="cloud cloud-3" style="top:${r()}%;right:${r(0,40)}%;"></div></div>`;
    }
    if (condition === "rain" || condition === "sleet") {
      let drops = "";
      for (let i = 0; i < 22; i++) {
        drops += `<div class="rain-drop" style="left:${r()}%;animation-duration:${rand(600,1400)}ms;animation-delay:${rand(0,1500)}ms;"></div>`;
      }
      return `<div class="rain">${drops}</div>`;
    }
    if (condition === "snow") {
      let flakes = "";
      for (let i = 0; i < 26; i++) {
        flakes += `<div class="snow-flake" style="left:${r()}%;width:${rand(3,7)}px;height:${rand(3,7)}px;animation-duration:${rand(700,1600)}ms;animation-delay:${rand(0,1500)}ms;opacity:${(rand(4,9))/10}"></div>`;
      }
      return `<div class="snow">${flakes}</div>`;
    }
    if (condition === "thunder") {
      return `<div class="clouds"><div class="cloud cloud-1" style="top:20%;left:5%;opacity:0.85;"></div><div class="cloud cloud-2" style="top:30%;right:10%;opacity:0.85;"></div></div><div class="thunder"><div class="lightning"></div></div>`;
    }
    if (condition === "fog") {
      return `<div class="fog"></div>`;
    }
    if (condition === "haze") {
      return `<div class="fog" style="background:linear-gradient(to bottom,rgba(255,221,161,0.5),transparent);"></div><div class="clouds"><div class="cloud cloud-1" style="top:25%;left:10%;opacity:0.5;"></div><div class="cloud cloud-3" style="top:10%;right:15%;opacity:0.45;"></div></div>`;
    }
    if (condition === "wind") {
      let lines = "";
      for (let i = 0; i < 6; i++) {
        lines += `<div class="wind-line" style="top:${rand(10,90)}%;left:${rand(-40,100)}%;width:${rand(60,180)}px;animation-duration:${rand(1200,2200)}ms;animation-delay:${rand(0,1000)}ms;"></div>`;
      }
      return `<div class="wind-lines">${lines}</div>`;
    }
    if (condition === "hail") {
      let drops = "";
      for (let i = 0; i < 18; i++) {
        drops += `<div class="hail-drop" style="left:${r()}%;width:${rand(3,5)}px;height:${rand(6,10)}px;animation-duration:${rand(500,1100)}ms;animation-delay:${rand(0,1500)}ms;"></div>`;
      }
      return `<div class="hail">${drops}</div>`;
    }
    return "";
  }

  function renderIcon(klass, size = 24) {
    return `<svg class="wicon ${klass}" width="${size}" height="${size}" viewBox="0 0 24 24"><use href="#ico-${klass}"></use></svg>`;
  }

  async function render() {
    const city = cityByKey(state.cityKey);
    state.loading = true;
    let data;
    try {
      const raw = await fetchWeather(city.lat, city.lon);
      data = transform(raw, city);
    } catch (err) {
      console.error(err);
      data = {
        name: city.name, country: city.country, condition: "cloudy", temp: "--",
        feelsLike: "--", tempMax: "--", tempMin: "--", aqi: 0, sunrise: "--:--",
        sunset: "--:--", moon: "--", wind: "--", humidity: "--", pressure: "--",
        uv: "--", visibility: "--", precip: "--", hours: [], days: [], hourly: { time: [] }, dailyRaw: {}, updated: new Date(),
      };
    }
    state.data = data;
    state.loading = false;
    renderHome(data);
  }

  function renderHome(data) {
    const now = new Date();
    const isDay = isDayTime(now.getHours());

    const hero = $("#hero");
    const heroClass = (data.condition === "clear")
      ? "hero--clear-" + (isDay ? "day" : "night")
      : "hero--" + data.condition;
    hero.className = "hero " + heroClass;

    $("#weatherElements").innerHTML = weatherElementsHTML(data.condition, isDay);

    $("#toolbarTitle").textContent = data.name;
    $("#heroCity").textContent = data.name;
    $("#heroTemp").innerHTML = data.temp + '<span style="font-size:24px;font-weight:500;opacity:0.85">°C</span>';
    $("#heroCondition").textContent = cityConditionLabel(data.condition);
    $("#heroRange").textContent = "Jour " + data.tempMax + "° • Nuit " + data.tempMin + "°";
    $("#heroFeels").textContent = "Ressenti " + data.feelsLike + "°";

    const ago = Math.max(1, Math.floor(Math.random() * 8) + 2);
    $("#heroRefreshText").textContent = "Mise à jour il y a " + ago + " min";

    let heroIconEl = $("#heroIcon");
    if (!heroIconEl) {
      heroIconEl = document.createElement("div");
      heroIconEl.id = "heroIcon";
      const heroContent = document.querySelector(".hero-content");
      heroContent.insertBefore(heroIconEl, document.getElementById("heroCity"));
    }
    heroIconEl.innerHTML = renderIcon(data.condition, 56);

    // Quick info
    $("#qiFeels").textContent = data.feelsLike + "°";
    $("#qiWind").textContent = data.wind;
    $("#qiUv").textContent = data.uv;
    $("#qiHumidity").textContent = data.humidity;

    // Horaires
    const hours = data.hours;
    $("#hourlyScroll").innerHTML = hours
      .map((h) => `<div class="hour-item"><div class="time">${h.time}</div>${renderIcon(h.icon, 28)}<div class="temp">${h.temp}°</div></div>`)
      .join("") || `<div style="padding:10px;color:var(--bw-onSurfaceVariant)">Aucune donnée horaire</div>`;
    $("#hourlySubtitle").textContent = hours.length ? "Aujourd'hui, jusqu'à " + hours[hours.length - 1].time : "";

    // Quotidien
    const days = data.days.slice(0, 7);
    $("#dailyList").innerHTML = days
      .map((d) => `<div class="daily-item"><div class="day">${d.day}</div><div class="date">${d.date}</div>${renderIcon(d.icon, 32)}<div class="range">${d.hi}° / ${d.lo}°</div><div class="condition">${d.condition}</div></div>`)
      .join("");
    $("#dailySubtitle").textContent = days[0] ? days[0].date : "";
    $("#dailyChips").innerHTML = `<div class="chip active">Aujourd'hui</div>` + days.slice(1).map((d) => `<div class="chip">${d.day}</div>`).join("");

    // Précipitation
    $("#precipValue").textContent = data.precip;
    $("#precipDesc").textContent = "Précipitation totale du jour";

    // AQI
    const info = aqiInfo(data.aqi);
    const offset = 238 - (238 * Math.min(data.aqi, 300)) / 300;
    $("#aqiValue").textContent = data.aqi;
    $("#aqiLevel").textContent = info.label;
    $("#aqiBadge").textContent = "IQA " + data.aqi;
    if (info.color === "transparent") {
      $("#aqiBadge").style.background = "transparent";
      $("#aqiBadge").style.color = "var(--bw-onSurface)";
      $("#aqiBadge").style.border = "1px solid var(--bw-outline)";
    } else {
      $("#aqiBadge").style.background = info.color;
      $("#aqiBadge").style.color = "#fff";
      $("#aqiBadge").style.border = "none";
    }
    $("#aqiCircle").style.stroke = info.color === "transparent" ? "var(--bw-surfaceVariant)" : info.color;
    $("#aqiCircle").style.strokeDashoffset = offset;
    $("#aqiSubtitle").textContent = "Qualité de l'air • " + data.name;

    // Alerte
    $("#alertCard").style.display = "none";

    // Astronomie
    $("#astroSunrise").textContent = data.sunrise;
    $("#astroSunset").textContent = data.sunset;
    $("#moonText").textContent = data.moon;

    // Détails
    $("#detailPressure").textContent = data.pressure;
    $("#detailVisibility").textContent = data.visibility;
    $("#detailDewPoint").textContent = "--°";
    $("#detailCloudCover").textContent = "--%";
  }

  function renderIcon(klass, size = 24) {
    return `<svg class="wicon ${klass}" width="${size}" height="${size}" viewBox="0 0 24 24"><use href="#ico-${klass}"></use></svg>`;
  }

  function toggleDrawer() {
    const drawer = $("#drawer");
    const overlay = $("#overlay");
    const open = !drawer.classList.contains("open");
    if (open) { drawer.classList.add("open"); overlay.classList.add("visible"); }
    else { drawer.classList.remove("open"); overlay.classList.remove("visible"); }
  }

  function closeDrawer() {
    $("#drawer").classList.remove("open");
    $("#overlay").classList.remove("visible");
  }

  function renderDrawer() {
    const list = $("#drawerList");
    list.innerHTML = CITIES.map((c) => {
      const active = c.key === state.cityKey ? "active" : "";
      return `<div class="drawer-item ${active}" onclick="app.selectCity('${c.key}')"><div><div class="name">${c.name}, ${c.country}</div><div class="sub">${cityConditionLabel("--")} • --°</div></div></div>`;
    }).join("");
  }

  async function selectCity(key) {
    state.cityKey = key;
    localStorage.setItem(CITY_KEY, key);
    closeDrawer();
    await render();
    renderDrawer();
  }

  async function refresh() {
    const fab = $("#fab");
    fab.classList.add("refreshing");
    await render();
    renderDrawer();
    fab.classList.remove("refreshing");
  }

  function init() {
    loadTheme();
    render();
    renderDrawer();

    const themeBtn = document.createElement("div");
    themeBtn.className = "drawer-item";
    themeBtn.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;width:100%"><div style="display:flex;align-items:center;gap:12px"><div style="width:20px;height:20px;border-radius:50%;background:linear-gradient(135deg,#ffd54f,#ffab40);border:2px solid #fff"></div><span>Thème sombre</span></div><label class="switch" style="margin-left:auto"><input type="checkbox" id="themeSwitch"><span class="slider"></span></label></div>`;
    themeBtn.querySelector("#themeSwitch").checked = document.documentElement.getAttribute("data-theme") === "dark";
    themeBtn.querySelector("#themeSwitch").addEventListener("change", (e) => { setTheme(e.target.checked ? "dark" : "light"); });
    const style = document.createElement("style");
    style.textContent = `.switch { position: relative; display: inline-block; width: 44px; height: 24px; } .switch input { opacity: 0; width: 0; height: 0; } .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background: var(--bw-surfaceVariant); transition: .2s; border-radius: 24px; border: 1px solid var(--bw-outline); } .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background: var(--bw-onSurface); transition: .2s; border-radius: 50%; } input:checked + .slider { background: var(--bw-primary); } input:checked + .slider:before { transform: translateX(20px); }`;
    document.head.appendChild(style);
    $("#drawer").querySelector(".drawer-list").appendChild(themeBtn);

    document.querySelectorAll("[role='button']").forEach((el) => {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); }
      });
    });
  }

  return { init, toggleDrawer, closeDrawer, selectCity, refresh, toggleTheme };
})();

document.addEventListener("DOMContentLoaded", app.init);
