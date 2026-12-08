/* ==========================================================================
   Breether — application météo complète (UI Breezy Weather / Material 3)
   Données réelles : Open-Meteo (API gratuite, sans clé)
   Vues : accueil + détail graphique 15 jours
   ========================================================================== */

const app = (() => {
  // --- Clés stockage -------------------------------------------------------
  const THEME_KEY = "breether-theme";
  const CITY_KEY = "breether-city";

  // --- Villes avec coordonnées --------------------------------------------
  const CITIES = [
    { key: "paris", name: "Paris", country: "France", lat: 48.8566, lon: 2.3522 },
    { key: "lyon", name: "Lyon", country: "France", lat: 45.7640, lon: 4.8357 },
    { key: "marseille", name: "Marseille", country: "France", lat: 43.2965, lon: 5.3698 },
    { key: "london", name: "Londres", country: "Royaume-Uni", lat: 51.5074, lon: -0.1278 },
    { key: "newyork", name: "New York", country: "États-Unis", lat: 40.7128, lon: -74.0060 },
    { key: "tokyo", name: "Tokyo", country: "Japon", lat: 35.6762, lon: 139.6503 },
  ];

  // --- Codes WMO -> icônes ------------------------------------------------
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

  // --- Mesures disponibles pour le graphique ------------------------------
  const MEASURES = [
    { key: "temperature", label: "Température", unit: "°C", color: "var(--chart-temp)" },
    { key: "wind", label: "Vent", unit: "km/h", color: "var(--chart-wind)" },
    { key: "cloud", label: "Couverture nuageuse", unit: "%", color: "var(--chart-cloud)" },
    { key: "precipitation", label: "Précipitation", unit: "mm", color: "var(--chart-precip)" },
    { key: "humidity", label: "Humidité", unit: "%", color: "var(--chart-humidity)" },
    { key: "pressure", label: "Pression", unit: "hPa", color: "var(--chart-pressure)" },
    { key: "sunshine", label: "Ensoleillement", unit: "h", color: "var(--chart-sunshine)" },
  ];

  // --- État ----------------------------------------------------------------
  let state = {
    cityKey: localStorage.getItem(CITY_KEY) || "paris",
    unitC: true,
    view: "home",          // "home" | "detail"
    measure: "temperature",
    data: null,            // { current, hourly: [...], daily: [...] }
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
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function cityByKey(key) {
    return CITIES.find((c) => c.key === key) || CITIES[0];
  }

  function fmtDay(d) {
    return d.toLocaleDateString("fr-FR", { weekday: "short" });
  }

  function fmtDateLong(d) {
    return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  }

  function fmtHour(d) {
    return d.getHours() % 12 || 12;
  }

  function isDayTime(hour) {
    return hour >= 7 && hour < 21;
  }

  // --- Récupération Open-Meteo --------------------------------------------
  async function fetchWeather(lat, lon) {
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}` +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature," +
      "weather_code,pressure_msl,wind_speed_10m,uv_index,visibility," +
      "precipitation,european_aqi,pm2_5" +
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

    // Prévisions horaires : prendre les 12 prochaines entrées depuis maintenant
    const hours = [];
    const nowMs = now.getTime();
    for (let i = 0; i < hourly.time.length && hours.length < 12; i++) {
      const t = new Date(hourly.time[i]).getTime();
      if (t < nowMs) continue;
      hours.push({
        time: fmtHour(new Date(hourly.time[i])) + "h",
        icon: codeToIcon(hourly.weather_code[i] ?? 3),
        temp: hourly.temperature_2m[i] != null ? Math.round(hourly.temperature_2m[i]) : "--",
      });
    }

    // Prévisions quotidiennes (16 jours)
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
      range: {
        day: days[0] ? days[0].hi : temp + 4,
        night: days[0] ? days[0].lo : temp - 4,
      },
      aqi: aqi ?? 0,
      sunrise: sunrise ? sunrise.slice(11, 16) : "--:--",
      sunset: sunset ? sunset.slice(11, 16) : "--:--",
      moon: moonLabel(now),
      wind: cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) + " km/h" : "--",
      humidity: cur.relative_humidity_2m != null ? cur.relative_humidity_2m + "%" : "--",
      pressure: cur.pressure_msl != null ? cur.pressure_msl + " hPa" : "--",
      uv: cur.uv_index != null ? Math.round(cur.uv_index) : "--",
      visibility: cur.visibility != null ? Math.round(cur.visibility / 1000) + " km" : "--",
      precip: cur.precipitation != null ? cur.precipitation + " mm" : "--",
      hours,
      days,
      hourly,   // série horaire brute pour le graphique
      dailyRaw: daily,
      updated: new Date(),
    };
  }

  function moonLabel(d) {
    const phases = ["Nouvelle lune", "Croissant", "Premier quartier", "Gibbeuse croissante",
      "Pleine lune", "Gibbeuse décroissante", "Dernier quartier", "Croissant"];
    return phases[Math.floor(((d.getDate() + d.getMonth()) % 8))] || "Lune";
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

  // --- Agrégation journalière pour le graphique ---------------------------
  // Retourne un tableau { day, iso, value } pour la mesure sélectionnée
  function dailyMeasureValues(data, measureKey) {
    const hourly = data.hourly ?? { time: [] };
    const days = data.days;
    const result = [];

    for (let i = 0; i < days.length; i++) {
      const iso = days[i].iso;
      const start = new Date(iso + "T00:00:00").getTime();
      const end = start + 24 * 60 * 60 * 1000;

      // valeurs horaires correspondant à ce jour
      const vals = [];
      for (let j = 0; j < hourly.time.length; j++) {
        const t = new Date(hourly.time[j]).getTime();
        if (t >= start && t < end) {
          let v = hourly[measureKey] ? hourly[measureKey][j] : undefined;
          if (v == null) continue;
          if (measureKey === "sunshine") v = v / 3600; // secondes -> heures
          vals.push(Number(v));
        }
      }

      let value;
      if (vals.length === 0) {
        value = 0;
      } else if (measureKey === "precipitation" || measureKey === "sunshine") {
        value = vals.reduce((a, b) => a + b, 0); // somme
      } else {
        value = vals.reduce((a, b) => a + b, 0) / vals.length; // moyenne
      }

      result.push({
        day: i === 0 ? "Aujourd'hui" : fmtDay(new Date(iso)),
        iso,
        value: isFinite(value) ? value : 0,
        hi: days[i].hi,
        lo: days[i].lo,
        icon: days[i].icon,
        condition: days[i].condition,
      });
    }
    return result;
  }

  // --- Rendu icône ---------------------------------------------------------
  function renderIcon(klass, size = 24) {
    return `<svg class="wicon ${klass}" width="${size}" height="${size}" viewBox="0 0 24 24"><use href="#ico-${klass}"></use></svg>`;
  }

  function heroGradient(icon, isDay) {
    return "";
  }

  // Génère les éléments animés de fond météo (SVG/CSS purs)
  function weatherElementsHTML(condition, isDay) {
    const rand = (min, max) => Math.floor(Math.random() * (max - min + 1) + min);
    const r = () => rand(0, 100);

    // Soleil
    if (condition === "clear" && isDay) {
      return `
        <div class="sun">
          <div class="sun-core"></div>
          <div class="sun-rays"></div>
        </div>`;
    }
    // Lune
    if (condition === "clear" && !isDay) {
      return `
        <div class="moon">
          <div class="moon-core"></div>
          <div class="moon-mask"></div>
        </div>`;
    }
    // Nuages (cloudy / partly)
    if (condition === "cloudy" || condition === "partly") {
      const extra = condition === "partly" && isDay
        ? `<div class="sun" style="top:6%;right:6%;width:70px;height:70px;"><div class="sun-core" style="box-shadow:0 0 20px rgba(255,152,0,0.35);"></div><div class="sun-rays" style="inset:-8px;"></div></div>`
        : condition === "partly" && !isDay
          ? `<div class="moon" style="top:6%;right:6%;width:60px;height:60px;"><div class="moon-core" style="box-shadow:0 0 20px rgba(240,196,25,0.3);"></div><div class="moon-mask"></div></div>`
          : "";
      return `
        <div class="clouds">
          ${extra}
          <div class="cloud cloud-1" style="top:${r()}%;left:${r(0,40)}%;"></div>
          <div class="cloud cloud-2" style="top:${r()}%;left:${r(10,60)}%;"></div>
          <div class="cloud cloud-3" style="top:${r()}%;right:${r(0,40)}%;"></div>
        </div>`;
    }
    // Pluie
    if (condition === "rain" || condition === "sleet") {
      let drops = "";
      for (let i = 0; i < 22; i++) {
        drops += `<div class="rain-drop" style="left:${r()}%;animation-duration:${rand(600,1400)}ms;animation-delay:${rand(0,1500)}ms;"></div>`;
      }
      return `<div class="rain">${drops}</div>`;
    }
    // Neige
    if (condition === "snow") {
      let flakes = "";
      for (let i = 0; i < 26; i++) {
        flakes += `<div class="snow-flake" style="left:${r()}%;width:${rand(3,7)}px;height:${rand(3,7)}px;animation-duration:${rand(700,1600)}ms;animation-delay:${rand(0,1500)}ms;opacity:${(rand(4,9))/10}"></div>`;
      }
      return `<div class="snow">${flakes}</div>`;
    }
    // Orage
    if (condition === "thunder") {
      return `
        <div class="clouds">
          <div class="cloud cloud-1" style="top:20%;left:5%;opacity:0.85;"></div>
          <div class="cloud cloud-2" style="top:30%;right:10%;opacity:0.85;"></div>
        </div>
        <div class="thunder">
          <div class="lightning"></div>
        </div>`;
    }
    // Brouillard
    if (condition === "fog") {
      return `<div class="fog"></div>`;
    }
    // Brume (haze) — léger brouillard teinté
    if (condition === "haze") {
      return `
        <div class="fog" style="background:linear-gradient(to bottom,rgba(255,221,161,0.5),transparent);"></div>
        <div class="clouds">
          <div class="cloud cloud-1" style="top:25%;left:10%;opacity:0.5;"></div>
          <div class="cloud cloud-3" style="top:10%;right:15%;opacity:0.45;"></div>
        </div>`;
    }
    // Vent
    if (condition === "wind") {
      let lines = "";
      for (let i = 0; i < 6; i++) {
        lines += `<div class="wind-line" style="top:${rand(10,90)}%;left:${rand(-40,100)}%;width:${rand(60,180)}px;animation-duration:${rand(1200,2200)}ms;animation-delay:${rand(0,1000)}ms;"></div>`;
      }
      return `<div class="wind-lines">${lines}</div>`;
    }
    // Grêle
    if (condition === "hail") {
      let drops = "";
      for (let i = 0; i < 18; i++) {
        drops += `<div class="hail-drop" style="left:${r()}%;width:${rand(3,5)}px;height:${rand(6,10)}px;animation-duration:${rand(500,1100)}ms;animation-delay:${rand(0,1500)}ms;"></div>`;
      }
      return `<div class="hail">${drops}</div>`;
    }
    return "";
  }

  // --- Rendu principal (home) ----------------------------------------------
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
        name: city.name, country: city.country, condition: "cloud", temp: "--",
        feelsLike: "--", range: { day: "--", night: "--" }, aqi: 0,
        sunrise: "--:--", sunset: "--:--", moon: "--", wind: "--", humidity: "--",
        pressure: "--", uv: "--", visibility: "--", precip: "--",
        hours: [], days: [], hourly: { time: [] }, dailyRaw: {}, updated: new Date(),
      };
    }
    state.data = data;
    state.loading = false;

    if (state.view === "home") {
      renderHome(data);
    } else {
      renderDetail(data);
    }
  }

  function renderHome(data) {
    const now = new Date();
    const isDay = isDayTime(now.getHours());

    // Fond dynamique (vrais dégradés Breezy Weather)
    const hero = $("#hero");
    const heroClass = (data.condition === "clear")
      ? "hero--clear-" + (isDay ? "day" : "night")
      : "hero--" + data.condition;
    hero.className = "hero " + heroClass;

    // Éléments animés de fond (soleil, nuage, pluie, neige, éclair, brouillard…)
    $("#weatherElements").innerHTML = weatherElementsHTML(data.condition, isDay);

    // Toolbar / hero
    $("#toolbarTitle").textContent = data.name;
    $("#heroCity").textContent = data.name + ", " + data.country;
    $("#heroCondition").textContent = cityConditionLabel(data.condition);
    $("#heroTemp").innerHTML =
      data.temp + '<span style="font-size:20px;font-weight:500;opacity:0.85">°C</span>';
    $("#heroFeels").textContent = "Ressenti " + data.feelsLike + "°";
    $("#heroRange").textContent = "Jour " + data.range.day + "° • Nuit " + data.range.night + "°";

    const ago = Math.max(1, Math.floor(Math.random() * 8) + 2);
    $("#heroRefreshText").textContent = "Mise à jour il y a " + ago + " min";

    // Icône météo dans le hero
    let heroIconEl = $("#heroIcon");
    if (!heroIconEl) {
      heroIconEl = document.createElement("div");
      heroIconEl.id = "heroIcon";
      heroIconEl.style.margin = "8px auto 0";
      $("#hero").insertBefore(heroIconEl, $("#heroCity"));
    }
    heroIconEl.innerHTML = renderIcon(data.condition, 80);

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

    // Quotidien (7 premiers jours affichés sur la home, clic ouvre le détail)
    const days = data.days.slice(0, 7);
    $("#dailyList").innerHTML = days
      .map(
        (d, i) =>
          `<div class="daily-item" role="button" tabindex="0" onclick="app.openDetail(${i})">
             <div class="day">${d.day}</div>
             <div class="date">${d.date}</div>
             ${renderIcon(d.icon, 32)}
             <div class="range">${d.hi}° / ${d.lo}°</div>
             <div class="condition">${d.condition}</div>
           </div>`
      )
      .join("");
    $("#dailySubtitle").textContent = days[0] ? days[0].date : "";
    $("#dailyChips").innerHTML =
      `<div class="chip active">Aujourd'hui</div>` +
      days.slice(1).map((d) => `<div class="chip">${d.day}</div>`).join("");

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

    // Alerte (Open-Meteo gratuit n'en fournit pas)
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

  // ========================================================================
  // VUE DÉTAIL — graphique 15 jours
  // ========================================================================
  async function openDetail(dayIndex) {
    state.selectedDayIndex = dayIndex;
    state.view = "detail";
    document.getElementById("view-home").classList.remove("active");
    document.getElementById("view-home").classList.add("hidden");
    document.getElementById("view-detail").classList.remove("hidden");
    document.getElementById("view-detail").classList.add("active");
    renderDetail(state.data);
  }

  function showHome() {
    state.view = "home";
    document.getElementById("view-detail").classList.remove("active");
    document.getElementById("view-detail").classList.add("hidden");
    document.getElementById("view-home").classList.remove("hidden");
    document.getElementById("view-home").classList.add("active");
    closeDrawer();
  }

  function setMeasure(key) {
    state.measure = key;
    renderDetail(state.data);
  }

  function renderDetail(data) {
    const city = cityByKey(state.cityKey);
    const now = new Date();

    // En-tête
    $("#detailCity").textContent = city.name + ", " + city.country;
    $("#detailDate").textContent = fmtDateLong(now);

    // Sélecteur de mesure
    const sel = $("#measureSelector");
    sel.innerHTML = MEASURES.map((m) => {
      const active = m.key === state.measure ? "active" : "";
      return `<div class="measure-chip ${active}" onclick="app.setMeasure('${m.key}')">${m.label}</div>`;
    }).join("");

    // Valeurs journalières pour la mesure sélectionnée
    const series = dailyMeasureValues(data, state.measure);
    const measureDef = MEASURES.find((m) => m.key === state.measure) || MEASURES[0];

    // Infos du jour sélectionné (surligné dans la liste)
    const selected = series[state.selectedDayIndex] || series[0];

    // Graphique SVG
    drawChart(series, measureDef, state.selectedDayIndex);

    // Liste quotidienne (16 jours)
    const list = $("#detailDailyList");
    list.innerHTML = series
      .map(
        (d, i) =>
          `<div class="detail-day-item ${i === state.selectedDayIndex ? "active" : ""}" onclick="app.selectDetailDay(${i})">
             <div class="day">${d.day}</div>
             ${renderIcon(d.icon, 28)}
             <div class="range">${d.hi}° / ${d.lo}°</div>
           </div>`
      )
      .join("");
  }

  function selectDetailDay(index) {
    state.selectedDayIndex = index;
    renderDetail(state.data);
  }

  // --- Dessin du graphique SVG --------------------------------------------
  function drawChart(series, measureDef, selectedIndex) {
    const svg = $("#detailChart");
    const viewBox = svg.getAttribute("viewBox").split(" ").map(Number);
    const width = viewBox[0];
    const height = viewBox[1];
    const margin = { top: 30, right: 40, bottom: 50, left: 50 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    // Filtrer les valeurs invalides
    const valid = series.filter((d) => isFinite(d.value));
    if (valid.length === 0) {
      // Aucun point à dessiner : message vide
      svg.innerHTML = "";
      return;
    }

    const values = valid.map((d) => d.value);
    const minV = Math.min(...values);
    const maxV = Math.max(...values);
    const pad = (maxV - minV) * 0.15 || maxV * 0.15 || 1;
    const yMin = Math.floor(minV - pad);
    const yMax = Math.ceil(maxV + pad);

    // Échelle
    const xScale = (i) => margin.left + (i / (series.length - 1)) * innerW;
    const yScale = (v) => height - margin.bottom - ((v - yMin) / (yMax - yMin)) * innerH;

    // Effacer le contenu
    svg.innerHTML = "";

    // Définitions (dégradé)
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    const grad = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
    grad.setAttribute("id", "chartGrad");
    grad.setAttribute("x1", "0");
    grad.setAttribute("y1", "0");
    grad.setAttribute("x2", "0");
    grad.setAttribute("y2", "1");
    const stop1 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
    stop1.setAttribute("offset", "0%");
    stop1.setAttribute("stop-color", measureDef.color);
    stop1.setAttribute("stop-opacity", "0.35");
    const stop2 = document.createElementNS("http://www.w3.org/2000/svg", "stop");
    stop2.setAttribute("offset", "100%");
    stop2.setAttribute("stop-color", measureDef.color);
    stop2.setAttribute("stop-opacity", "0.05");
    grad.appendChild(stop1);
    grad.appendChild(stop2);
    defs.appendChild(grad);
    svg.appendChild(defs);

    // Grille horizontale (5 lignes)
    const gridSteps = 5;
    for (let g = 0; g <= gridSteps; g++) {
      const gy = yScale(yMin + ((yMax - yMin) * g) / gridSteps);
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", margin.left);
      line.setAttribute("x2", width - margin.right);
      line.setAttribute("y1", gy);
      line.setAttribute("y2", gy);
      line.setAttribute("stroke", "var(--bw-outline)");
      line.setAttribute("stroke-width", "1");
      svg.appendChild(line);

      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", margin.left - 8);
      label.setAttribute("y", gy + 4);
      label.setAttribute("text-anchor", "end");
      label.setAttribute("font-size", "11");
      label.setAttribute("fill", "var(--bw-onSurfaceVariant)");
      label.textContent = Math.round(yMin + ((yMax - yMin) * g) / gridSteps);
      svg.appendChild(label);
    }

    // Axe X — étiquettes jours
    const labelStep = Math.max(1, Math.floor(series.length / 7));
    for (let i = 0; i < series.length; i += labelStep) {
      const x = xScale(i);
      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.setAttribute("x", x);
      label.setAttribute("y", height - margin.bottom + 18);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("font-size", "11");
      label.setAttribute("fill", "var(--bw-onSurfaceVariant)");
      label.textContent = series[i].day;
      svg.appendChild(label);
    }

    // Ligne de la courbe (uniquement points valides, mais espacés sur tous les jours)
    const pts = [];
    series.forEach((d, i) => {
      if (isFinite(d.value)) {
        pts.push(`${xScale(i)},${yScale(d.value)}`);
      }
    });
    const polyline = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    polyline.setAttribute("points", pts.join(" "));
    polyline.setAttribute("fill", "none");
    polyline.setAttribute("stroke", measureDef.color);
    polyline.setAttribute("stroke-width", "3");
    polyline.setAttribute("stroke-linejoin", "round");
    polyline.setAttribute("stroke-linecap", "round");
    svg.appendChild(polyline);

    // Zone remplie sous la courbe
    const areaPts = [];
    series.forEach((d, i) => {
      if (isFinite(d.value)) {
        areaPts.push(`${xScale(i)},${yScale(d.value)}`);
      }
    });
    areaPts.push(`${xScale(series.length - 1)},${height - margin.bottom}`);
    areaPts.push(`${xScale(0)},${height - margin.bottom}`);
    const area = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    area.setAttribute("points", areaPts.join(" "));
    area.setAttribute("fill", "url(#chartGrad)");
    svg.insertBefore(area, polyline);

    // Points avec le jour sélectionné mis en évidence
    series.forEach((d, i) => {
      if (!isFinite(d.value)) return;
      const cx = xScale(i);
      const cy = yScale(d.value);
      const isSel = i === selectedIndex;
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", cx);
      circle.setAttribute("cy", cy);
      circle.setAttribute("r", isSel ? 5 : 3);
      circle.setAttribute("fill", measureDef.color);
      circle.setAttribute("stroke", "var(--bw-surface)");
      circle.setAttribute("stroke-width", isSel ? 3 : 2);
      svg.appendChild(circle);
    });
  }

  // ========================================================================
  // Navigation tiroir / overlay
  // ========================================================================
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

  // ========================================================================
  // Actualisation
  // ========================================================================
  async function refresh() {
    const fab = $("#fab");
    fab.classList.add("refreshing");
    await render();
    renderDrawer();
    fab.classList.remove("refreshing");
  }

  // ========================================================================
  // Initialisation
  // ========================================================================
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

  return {
    init,
    toggleDrawer,
    closeDrawer,
    selectCity,
    refresh,
    toggleTheme,
    openDetail,
    showHome,
    setMeasure,
    selectDetailDay,
  };
})();

document.addEventListener("DOMContentLoaded", app.init);
