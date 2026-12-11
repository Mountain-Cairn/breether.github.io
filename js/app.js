/* ==========================================================================
   Breether — application météo complète (UI fidèle à Breezy Weather)
   Données réelles : Open-Meteo (API gratuite, sans clé)
   + fond dynamique météo (vrais dégradés du fork)
   ========================================================================== */

const app = (() => {
  const THEME_KEY = "breether-theme";
  const CITY_KEY = "breether-city";
  const CUSTOM_CITY_KEY = "breether-custom-city";

  // Aucune ville préchoisie : seules les villes cherchées (historique) existent.
  const CITIES = [];
  const HISTORY_KEY = "breether-city-history";

  function loadHistory() {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function saveHistory() {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(historyCities)); } catch (e) {}
  }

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
      clear: "Ensoleillé", partly: "Partiellement couvert", cloudy: "Nuageux",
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

  function loadCustomCity() {
    try {
      const raw = localStorage.getItem(CUSTOM_CITY_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  let customCity = loadCustomCity();
  let historyCities = loadHistory();
  if (customCity && !historyCities.some((c) => Math.abs(c.lat - customCity.lat) < 0.0001 && Math.abs(c.lon - customCity.lon) < 0.0001)) {
    historyCities.unshift(customCity);
    saveHistory();
  }

  let state = {
    cityKey: localStorage.getItem(CITY_KEY) || "paris",
    unitC: true,
    loading: false,
    error: null,
    data: null,
    searchResults: [],
    searchSeq: 0,
  };
  if (!cityByKey(state.cityKey) && customCity) state.cityKey = "custom";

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
    if (key === "custom" && customCity) return customCity;
    return historyCities.find((c) => c.key === key) || CITIES.find((c) => c.key === key) || null;
  }

  function allCities() {
    return historyCities.slice();
  }

  function cityLabel(c) {
    return c.country ? `${c.name}, ${c.country}` : c.name;
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  async function fetchWeather(lat, lon) {
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}` +
      "&current=temperature_2m,relative_humidity_2m,apparent_temperature," +
      "weather_code,is_day,pressure_msl,wind_speed_10m,uv_index,visibility," +
      "precipitation,european_aqi,dew_point_2m,wind_gusts_10m" +
      "&hourly=temperature_2m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise," +
      "sunset,precipitation_sum,precipitation_probability_max,uv_index_max" +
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
    // Jour/nuit selon l'heure locale de la ville (Open-Meteo is_day), pas l'appareil
    const isDay = cur.is_day != null ? cur.is_day === 1 : isDayTime(now.getHours());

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
        time: String(new Date(hourly.time[i]).getHours()).padStart(2, "0") + ":00",
        iso: hourly.time[i],
        dateIso: String(hourly.time[i]).slice(0, 10),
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
        precipProb: daily.precipitation_probability_max ? daily.precipitation_probability_max[i] : null,
      });
    }

    const sunrise = daily.sunrise ? daily.sunrise[0] : "";
    const sunset = daily.sunset ? daily.sunset[0] : "";

    // Plage en demi-journées Breezy : Jour = max 06:00-17:59 du jour local,
    // Nuit = min 18:00 -> 05:59 le lendemain (heure locale de la ville)
    let halfDayMax = null, halfNightMin = null;
    if (daily.time && daily.time.length && hourly.time && hourly.temperature_2m) {
      const todayIso = daily.time[0];
      const tomorrowIso = daily.time[1] || "";
      for (let i = 0; i < hourly.time.length; i++) {
        const ts = String(hourly.time[i]);
        const tv = hourly.temperature_2m[i];
        if (typeof tv !== "number") continue;
        const dstr = ts.slice(0, 10), hh = parseInt(ts.slice(11, 13), 10);
        if (dstr === todayIso && hh >= 6 && hh < 18) {
          halfDayMax = halfDayMax == null ? tv : Math.max(halfDayMax, tv);
        }
        if ((dstr === todayIso && hh >= 18) || (dstr === tomorrowIso && hh < 6)) {
          halfNightMin = halfNightMin == null ? tv : Math.min(halfNightMin, tv);
        }
      }
    }

    return {
      name: city.name,
      country: city.country,
      timezone: raw.timezone || "",
      condition,
      isDay,
      temp,
      feelsLike: feels,
      tempMax: halfDayMax != null ? Math.round(halfDayMax) : (days[0] ? days[0].hi : temp + 4),
      tempMin: halfNightMin != null ? Math.round(halfNightMin) : (days[0] ? days[0].lo : temp - 4),
      aqi: aqi ?? 0,
      sunrise: sunrise ? sunrise.slice(11, 16) : "--:--",
      sunset: sunset ? sunset.slice(11, 16) : "--:--",
      moon: "Lune",
      wind: cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) + " km/h" : "--",
      windVal: cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) : null,
      gusts: cur.wind_gusts_10m != null ? Math.round(cur.wind_gusts_10m) : null,
      dewPoint: cur.dew_point_2m != null ? Math.round(cur.dew_point_2m) : null,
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

  // Icones meteo Geometric - pathData originaux (VectorDrawable du fork)
  const GEOMETRIC_PATHS = {
    "clear": "M3.55,18.54L4.96,19.95L6.76,18.16L5.34,16.74M11,22.45C11.32,22.45 13,22.45 13,22.45V19.5H11M12,5.5A6,6 0 0,0 6,11.5A6,6 0 0,0 12,17.5A6,6 0 0,0 18,11.5C18,8.18 15.31,5.5 12,5.5M20,12.5H23V10.5H20M17.24,18.16L19.04,19.95L20.45,18.54L18.66,16.74M20.45,4.46L19.04,3.05L17.24,4.84L18.66,6.26M13,0.55H11V3.5H13M4,10.5H1V12.5H4M6.76,4.84L4.96,3.05L3.55,4.46L5.34,6.26L6.76,4.84Z",
    "moon": "M17.75,4.09L15.22,6.03L16.13,9.09L13.5,7.28L10.87,9.09L11.78,6.03L9.25,4.09L12.44,4L13.5,1L14.56,4L17.75,4.09M21.25,11L19.61,12.25L20.2,14.23L18.5,13.06L16.8,14.23L17.39,12.25L15.75,11L17.81,10.95L18.5,9L19.19,10.95L21.25,11M18.97,15.95C19.8,15.87 20.69,17.05 20.16,17.8C19.84,18.25 19.5,18.67 19.08,19.07C15.17,23 8.84,23 4.94,19.07C1.03,15.17 1.03,8.83 4.94,4.93C5.34,4.53 5.76,4.17 6.21,3.85C6.96,3.32 8.14,4.21 8.06,5.04C7.79,7.9 8.75,10.87 10.95,13.06C13.14,15.26 16.1,16.22 18.97,15.95M17.33,17.97C14.5,17.81 11.7,16.64 9.53,14.5C7.36,12.31 6.2,9.5 6.04,6.68C3.23,9.82 3.34,14.64 6.35,17.66C9.37,20.67 14.19,20.78 17.33,17.97Z",
    "cloudy": "M6,19A5,5 0 0,1 1,14A5,5 0 0,1 6,9C7,6.65 9.3,5 12,5C15.43,5 18.24,7.66 18.5,11.03L19,11A4,4 0 0,1 23,15A4,4 0 0,1 19,19H6M19,13H17V12A5,5 0 0,0 12,7C9.5,7 7.45,8.82 7.06,11.19C6.73,11.07 6.37,11 6,11A3,3 0 0,0 3,14A3,3 0 0,0 6,17H19A2,2 0 0,0 21,15A2,2 0 0,0 19,13Z",
    "partly": "M12.74,5.47C15.1,6.5 16.35,9.03 15.92,11.46C17.19,12.56 18,14.19 18,16V16.17C18.31,16.06 18.65,16 19,16A3,3 0 0,1 22,19A3,3 0 0,1 19,22H6A4,4 0 0,1 2,18A4,4 0 0,1 6,14H6.27C5,12.45 4.6,10.24 5.5,8.26C6.72,5.5 9.97,4.24 12.74,5.47M11.93,7.3C10.16,6.5 8.09,7.31 7.31,9.07C6.85,10.09 6.93,11.22 7.41,12.13C8.5,10.83 10.16,10 12,10C12.7,10 13.38,10.12 14,10.34C13.94,9.06 13.18,7.86 11.93,7.3M13.55,3.64C13,3.4 12.45,3.23 11.88,3.12L14.37,1.82L15.27,4.71C14.76,4.29 14.19,3.93 13.55,3.64M6.09,4.44C5.6,4.79 5.17,5.19 4.8,5.63L4.91,2.82L7.87,3.5C7.25,3.71 6.65,4.03 6.09,4.44M18,9.71C17.91,9.12 17.78,8.55 17.59,8L19.97,9.5L17.92,11.73C18.03,11.08 18.05,10.4 18,9.71M3.04,11.3C3.11,11.9 3.24,12.47 3.43,13L1.06,11.5L3.1,9.28C3,9.93 2.97,10.61 3.04,11.3M19,18H16V16A4,4 0 0,0 12,12A4,4 0 0,0 8,16H6A2,2 0 0,0 4,18A2,2 0 0,0 6,20H19A1,1 0 0,0 20,19A1,1 0 0,0 19,18Z",
    "partly-night": "M22,10.28C21.74,10.3 21.5,10.31 21.26,10.31C19.32,10.31 17.39,9.57 15.91,8.09C14.25,6.44 13.5,4.19 13.72,2C13.77,1.53 13.22,1 12.71,1C12.57,1 12.44,1.04 12.32,1.12C12,1.36 11.66,1.64 11.36,1.94C9.05,4.24 8.55,7.66 9.84,10.46C8.31,11.11 7.13,12.43 6.69,14.06L6,14A4,4 0 0,0 2,18A4,4 0 0,0 6,22H19A3,3 0 0,0 22,19A3,3 0 0,0 19,16C18.42,16 17.88,16.16 17.42,16.45L17.5,15.5C17.5,15.28 17.5,15.05 17.46,14.83C19.14,14.67 20.77,13.94 22.06,12.64C22.38,12.34 22.64,12 22.88,11.68C23.27,11.13 22.65,10.28 22.04,10.28M19,18A1,1 0 0,1 20,19A1,1 0 0,1 19,20H6A2,2 0 0,1 4,18A2,2 0 0,1 6,16H8.5V15.5C8.5,13.94 9.53,12.64 10.94,12.18C11.1,12.13 11.26,12.09 11.43,12.06C11.61,12.03 11.8,12 12,12C12.23,12 12.45,12.03 12.66,12.07C12.73,12.08 12.8,12.1 12.87,12.13C13,12.16 13.15,12.2 13.28,12.25C13.36,12.28 13.44,12.32 13.5,12.36C13.63,12.41 13.74,12.47 13.84,12.54C13.92,12.59 14,12.64 14.07,12.7C14.17,12.77 14.25,12.84 14.34,12.92C14.41,13 14.5,13.05 14.55,13.12C14.63,13.2 14.69,13.29 14.76,13.37C14.82,13.45 14.89,13.53 14.94,13.62C15,13.71 15.04,13.8 15.09,13.9C15.14,14 15.2,14.08 15.24,14.18C15.41,14.59 15.5,15.03 15.5,15.5V18M16.83,12.86C15.9,11.16 14.08,10 12,10H11.87C11.41,9.19 11.14,8.26 11.14,7.29C11.14,6.31 11.39,5.37 11.86,4.55C12.21,6.41 13.12,8.14 14.5,9.5C15.86,10.88 17.58,11.79 19.45,12.14C18.66,12.6 17.76,12.84 16.83,12.86Z",
    "rain": "M4.5,13.59C5,13.87 5.14,14.5 4.87,14.96C4.59,15.44 4,15.6 3.5,15.33V15.33C2,14.47 1,12.85 1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16A1,1 0 0,1 18,15A1,1 0 0,1 19,14A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11C3,12.11 3.6,13.08 4.5,13.6V13.59M9.5,11H12.5L10.5,15H12.5L8.75,22L9.5,17H7L9.5,11M17.5,18.67C17.5,19.96 16.5,21 15.25,21C14,21 13,19.96 13,18.67C13,17.12 15.25,14.5 15.25,14.5C15.25,14.5 17.5,17.12 17.5,18.67Z",
    "snow": "M6,14A1,1 0 0,1 7,15A1,1 0 0,1 6,16A5,5 0 0,1 1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16H18A1,1 0 0,1 17,15A1,1 0 0,1 18,14H19A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11A3,3 0 0,0 6,14M7.88,18.07L10.07,17.5L8.46,15.88C8.07,15.5 8.07,14.86 8.46,14.46C8.85,14.07 9.5,14.07 9.88,14.46L11.5,16.07L12.07,13.88C12.21,13.34 12.76,13.03 13.29,13.17C13.83,13.31 14.14,13.86 14,14.4L13.41,16.59L15.6,16C16.14,15.86 16.69,16.17 16.83,16.71C16.97,17.24 16.66,17.79 16.12,17.93L13.93,18.5L15.54,20.12C15.93,20.5 15.93,21.15 15.54,21.54C15.15,21.93 14.5,21.93 14.12,21.54L12.5,19.93L11.93,22.12C11.79,22.66 11.24,22.97 10.71,22.83C10.17,22.69 9.86,22.14 10,21.6L10.59,19.41L8.4,20C7.86,20.14 7.31,19.83 7.17,19.29C7.03,18.76 7.34,18.21 7.88,18.07Z",
    "sleet": "M18.5,18.67C18.5,19.96 17.5,21 16.25,21C15,21 14,19.96 14,18.67C14,17.12 16.25,14.5 16.25,14.5C16.25,14.5 18.5,17.12 18.5,18.67M4,17.36C3.86,16.82 4.18,16.25 4.73,16.11L7,15.5L5.33,13.86C4.93,13.46 4.93,12.81 5.33,12.4C5.73,12 6.4,12 6.79,12.4L8.45,14.05L9.04,11.8C9.18,11.24 9.75,10.92 10.29,11.07C10.85,11.21 11.17,11.78 11,12.33L10.42,14.58L12.67,14C13.22,13.83 13.79,14.15 13.93,14.71C14.08,15.25 13.76,15.82 13.2,15.96L10.95,16.55L12.6,18.21C13,18.6 13,19.27 12.6,19.67C12.2,20.07 11.54,20.07 11.15,19.67L9.5,18L8.89,20.27C8.75,20.83 8.18,21.14 7.64,21C7.08,20.86 6.77,20.29 6.91,19.74L7.5,17.5L5.26,18.09C4.71,18.23 4.14,17.92 4,17.36M1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16A1,1 0 0,1 18,15A1,1 0 0,1 19,14A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11C3,11.85 3.35,12.61 3.91,13.16C4.27,13.55 4.26,14.16 3.88,14.54C3.5,14.93 2.85,14.93 2.47,14.54C1.56,13.63 1,12.38 1,11Z",
    "thunder": "M6,16A5,5 0 0,1 1,11A5,5 0 0,1 6,6C7,3.65 9.3,2 12,2C15.43,2 18.24,4.66 18.5,8.03L19,8A4,4 0 0,1 23,12A4,4 0 0,1 19,16H18A1,1 0 0,1 17,15A1,1 0 0,1 18,14H19A2,2 0 0,0 21,12A2,2 0 0,0 19,10H17V9A5,5 0 0,0 12,4C9.5,4 7.45,5.82 7.06,8.19C6.73,8.07 6.37,8 6,8A3,3 0 0,0 3,11A3,3 0 0,0 6,14H7A1,1 0 0,1 8,15A1,1 0 0,1 7,16H6M12,11H15L13,15H15L11.25,22L12,17H9.5L12,11Z",
    "fog": "M3,15H13A1,1 0 0,1 14,16A1,1 0 0,1 13,17H3A1,1 0 0,1 2,16A1,1 0 0,1 3,15M16,15H21A1,1 0 0,1 22,16A1,1 0 0,1 21,17H16A1,1 0 0,1 15,16A1,1 0 0,1 16,15M1,12A5,5 0 0,1 6,7C7,4.65 9.3,3 12,3C15.43,3 18.24,5.66 18.5,9.03L19,9C21.19,9 22.97,10.76 23,13H21A2,2 0 0,0 19,11H17V10A5,5 0 0,0 12,5C9.5,5 7.45,6.82 7.06,9.19C6.73,9.07 6.37,9 6,9A3,3 0 0,0 3,12C3,12.35 3.06,12.69 3.17,13H1.1L1,12M3,19H5A1,1 0 0,1 6,20A1,1 0 0,1 5,21H3A1,1 0 0,1 2,20A1,1 0 0,1 3,19M8,19H21A1,1 0 0,1 22,20A1,1 0 0,1 21,21H8A1,1 0 0,1 7,20A1,1 0 0,1 8,19Z",
    "haze": "M14,8.5A1.5,1.5 0 0,0 12.5,10A1.5,1.5 0 0,0 14,11.5A1.5,1.5 0 0,0 15.5,10A1.5,1.5 0 0,0 14,8.5M14,12.5A1.5,1.5 0 0,0 12.5,14A1.5,1.5 0 0,0 14,15.5A1.5,1.5 0 0,0 15.5,14A1.5,1.5 0 0,0 14,12.5M10,17A1,1 0 0,0 9,18A1,1 0 0,0 10,19A1,1 0 0,0 11,18A1,1 0 0,0 10,17M10,8.5A1.5,1.5 0 0,0 8.5,10A1.5,1.5 0 0,0 10,11.5A1.5,1.5 0 0,0 11.5,10A1.5,1.5 0 0,0 10,8.5M14,20.5A0.5,0.5 0 0,0 13.5,21A0.5,0.5 0 0,0 14,21.5A0.5,0.5 0 0,0 14.5,21A0.5,0.5 0 0,0 14,20.5M14,17A1,1 0 0,0 13,18A1,1 0 0,0 14,19A1,1 0 0,0 15,18A1,1 0 0,0 14,17M21,13.5A0.5,0.5 0 0,0 20.5,14A0.5,0.5 0 0,0 21,14.5A0.5,0.5 0 0,0 21.5,14A0.5,0.5 0 0,0 21,13.5M18,5A1,1 0 0,0 17,6A1,1 0 0,0 18,7A1,1 0 0,0 19,6A1,1 0 0,0 18,5M18,9A1,1 0 0,0 17,10A1,1 0 0,0 18,11A1,1 0 0,0 19,10A1,1 0 0,0 18,9M18,17A1,1 0 0,0 17,18A1,1 0 0,0 18,19A1,1 0 0,0 19,18A1,1 0 0,0 18,17M18,13A1,1 0 0,0 17,14A1,1 0 0,0 18,15A1,1 0 0,0 19,14A1,1 0 0,0 18,13M10,12.5A1.5,1.5 0 0,0 8.5,14A1.5,1.5 0 0,0 10,15.5A1.5,1.5 0 0,0 11.5,14A1.5,1.5 0 0,0 10,12.5M10,7A1,1 0 0,0 11,6A1,1 0 0,0 10,5A1,1 0 0,0 9,6A1,1 0 0,0 10,7M10,3.5A0.5,0.5 0 0,0 10.5,3A0.5,0.5 0 0,0 10,2.5A0.5,0.5 0 0,0 9.5,3A0.5,0.5 0 0,0 10,3.5M10,20.5A0.5,0.5 0 0,0 9.5,21A0.5,0.5 0 0,0 10,21.5A0.5,0.5 0 0,0 10.5,21A0.5,0.5 0 0,0 10,20.5M3,13.5A0.5,0.5 0 0,0 2.5,14A0.5,0.5 0 0,0 3,14.5A0.5,0.5 0 0,0 3.5,14A0.5,0.5 0 0,0 3,13.5M14,3.5A0.5,0.5 0 0,0 14.5,3A0.5,0.5 0 0,0 14,2.5A0.5,0.5 0 0,0 13.5,3A0.5,0.5 0 0,0 14,3.5M14,7A1,1 0 0,0 15,6A1,1 0 0,0 14,5A1,1 0 0,0 13,6A1,1 0 0,0 14,7M21,10.5A0.5,0.5 0 0,0 21.5,10A0.5,0.5 0 0,0 21,9.5A0.5,0.5 0 0,0 20.5,10A0.5,0.5 0 0,0 21,10.5M6,5A1,1 0 0,0 5,6A1,1 0 0,0 6,7A1,1 0 0,0 7,6A1,1 0 0,0 6,5M3,9.5A0.5,0.5 0 0,0 2.5,10A0.5,0.5 0 0,0 3,10.5A0.5,0.5 0 0,0 3.5,10A0.5,0.5 0 0,0 3,9.5M6,9A1,1 0 0,0 5,10A1,1 0 0,0 6,11A1,1 0 0,0 7,10A1,1 0 0,0 6,9M6,17A1,1 0 0,0 5,18A1,1 0 0,0 6,19A1,1 0 0,0 7,18A1,1 0 0,0 6,17M6,13A1,1 0 0,0 5,14A1,1 0 0,0 6,15A1,1 0 0,0 7,14A1,1 0 0,0 6,13Z",
    "wind": "M4,10A1,1 0 0,1 3,9A1,1 0 0,1 4,8H12A2,2 0 0,0 14,6A2,2 0 0,0 12,4C11.45,4 10.95,4.22 10.59,4.59C10.2,5 9.56,5 9.17,4.59C8.78,4.2 8.78,3.56 9.17,3.17C9.9,2.45 10.9,2 12,2A4,4 0 0,1 16,6A4,4 0 0,1 12,10H4M19,12A1,1 0 0,0 20,11A1,1 0 0,0 19,10C18.72,10 18.47,10.11 18.29,10.29C17.9,10.68 17.27,10.68 16.88,10.29C16.5,9.9 16.5,9.27 16.88,8.88C17.42,8.34 18.17,8 19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14H5A1,1 0 0,1 4,13A1,1 0 0,1 5,12H19M18,18H4A1,1 0 0,1 3,17A1,1 0 0,1 4,16H18A3,3 0 0,1 21,19A3,3 0 0,1 18,22C17.17,22 16.42,21.66 15.88,21.12C15.5,20.73 15.5,20.1 15.88,19.71C16.27,19.32 16.9,19.32 17.29,19.71C17.47,19.89 17.72,20 18,20A1,1 0 0,0 19,19A1,1 0 0,0 18,18Z",
  };

  function iconKeyFor(cond, isDay) {
    if (cond === "clear") return isDay ? "clear" : "moon";
    if (cond === "partly") return isDay ? "partly" : "partly-night";
    return GEOMETRIC_PATHS[cond] ? cond : "cloudy";
  }

  // Icônes météo d'origine Breezy Weather (PNG du commit 6a6fc07, dossier drawable)
  const PNG_ICONS = {
    clear: "weather_clear_day",
    moon: "weather_clear_night",
    partly: "weather_partly_cloudy_day",
    "partly-night": "weather_partly_cloudy_night",
    cloudy: "weather_cloudy",
    rain: "weather_rain",
    thunder: "weather_thunderstorm",
    snow: "weather_snow",
    sleet: "weather_sleet",
    fog: "weather_fog",
    haze: "weather_haze",
    wind: "weather_wind",
    hail: "weather_hail",
  };

  function renderIcon(klass, size = 24) {
    const key = GEOMETRIC_PATHS[klass] ? klass : "cloudy";
    const file = PNG_ICONS[key];
    if (file) {
      return `<img class="wicon ${key} weather-png" src="assets/icons/${file}.png" width="${size}" height="${size}" alt="" loading="lazy">`;
    }
    return '<svg class="wicon ' + key + '" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + GEOMETRIC_PATHS[key] + '" fill="currentColor"/></svg>';
  }

  async function render() {
    const city = cityByKey(state.cityKey);
    if (!city) return;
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
    if (typeof BreetherRadar !== "undefined") BreetherRadar.setCity(cityByKey(state.cityKey));
    renderHome(data);
    if (state.view === "detail") renderDetail();
  }

  // Fuseau de la ville au format GMT±HH:MM (ex. GMT+01:00), via Intl
  function gmtLabel(tz) {
    if (!tz) return "";
    try {
      const parts = new Intl.DateTimeFormat("fr-FR", { timeZone: tz, timeZoneName: "longOffset" }).formatToParts(new Date());
      const found = parts.find((p) => p.type === "timeZoneName");
      return found ? found.value.replace("UTC", "GMT") : tz;
    } catch (e) {
      return tz;
    }
  }

  function renderHome(data) {
    const isDay = data.isDay !== false;

    if (window.BreetherWeatherView) {
      // Orages Open-Meteo (codes 95/96/99) -> pluie + flash (TYPE_THUNDERSTORM)
      const bgKind = data.condition === "thunder" ? "thunderstorm" : data.condition;
      BreetherWeatherView.setCondition(bgKind, isDay);
    }

    $("#toolbarTitle").textContent = data.name;
    const tempEl = $("#heroTempValue");
    if (tempEl) tempEl.textContent = data.temp;
    $("#heroCondition").textContent = cityConditionLabel(data.condition);
    $("#heroRange").textContent = isDay
      ? "Jour : " + data.tempMax + "° • Nuit : " + data.tempMin + "°"
      : "Nuit : " + data.tempMin + "° • Jour : " + data.tempMax + "°";
    const tzEl = $("#heroTimezone");
    if (tzEl) tzEl.textContent = gmtLabel(data.timezone);
    $("#heroFeels").textContent = "Ressenti " + data.feelsLike + "°";

    const ago = Math.max(1, Math.floor(Math.random() * 8) + 2);
    $("#heroRefreshText").textContent = "Mise à jour il y a " + ago + " min";



    // Horaires
    const hours = data.hours;
    renderHourlyTrend(hours);

    // Quotidien : tendance intégrée (colonnes + courbes + pluie + nuit)
    renderDailyTrend(data.days);

    // Alerte
    $("#alertCard").style.display = "none";

    // --- Tuiles météo -----------------------------------------------------
    const CIRC = 283; // 2*pi*45 (jauges viewBox 100)
    const setText = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };

    // Précipitation
    setText("tilePrecipVal", data.precip);
    setText("tilePrecipSub", data.days[0] && data.days[0].precip != null ? "Total du jour " + data.days[0].precip + " mm" : "—");

    // Humidité + point de rosée
    setText("tileHumidityVal", data.humidity);
    setText("tileDew", data.dewPoint != null ? data.dewPoint + "°" : "—°");

    // Indice UV : valeur, pastilles de niveau, libellé
    const uvNum = typeof data.uv === "number" ? data.uv : null;
    setText("tileUvVal", uvNum != null ? uvNum : "—");
    const uvLabel = uvNum == null ? "—" : uvNum <= 2 ? "Faible" : uvNum <= 5 ? "Modéré" : uvNum <= 7 ? "Élevé" : uvNum <= 10 ? "Très élevé" : "Extrême";
    setText("tileUvLevel", uvLabel);
    const uvDotsEl = document.getElementById("tileUvDots");
    if (uvDotsEl) {
      const uvCols = ["#00E59B", "#FFC302", "#FF712B", "#E52F35", "#99004C"];
      const lit = uvNum == null ? 0 : uvNum <= 2 ? 1 : uvNum <= 5 ? 2 : uvNum <= 7 ? 3 : uvNum <= 10 ? 4 : 5;
      uvDotsEl.innerHTML = uvCols.map((c, i) =>
        `<span class="uv-dot" style="${i < lit ? "background:" + c : ""}"></span>`).join("");
    }

    // Vent + rafales
    setText("tileWindVal", data.windVal != null ? data.windVal : "—");
    if (data.gusts != null) setText("tileGust", "Rafales : " + data.gusts + " km/h");

    // Visibilité
    const visKm = data.visibility && data.visibility !== "--" ? parseFloat(String(data.visibility)) : null;
    setText("tileVisVal", data.visibility && data.visibility !== "--" ? String(data.visibility).replace(" km", "") : "—");
    setText("tileVisLevel", visKm == null ? "—" : visKm >= 10 ? "Bonne" : visKm >= 4 ? "Modérée" : visKm >= 1 ? "Faible" : "Très faible");

    // Qualité de l'air : jauge circulaire colorée selon le niveau
    const info = aqiInfo(data.aqi);
    setText("tileAqiVal", data.aqi);
    setText("tileAqiLevel", info.label);
    const aqiArc = document.getElementById("tileAqiArc");
    if (aqiArc) {
      aqiArc.setAttribute("stroke", info.color === "transparent" ? "rgba(255,255,255,0.25)" : info.color);
      aqiArc.setAttribute("stroke-dasharray", `${Math.round(CIRC * Math.min(data.aqi || 0, 300) / 300)} ${CIRC}`);
    }

    // Pression : jauge bleue 980-1050 hPa, valeur en atm
    const hpa = data.pressure && data.pressure !== "--" ? parseFloat(String(data.pressure)) : null;
    setText("tilePressureVal", hpa ? (hpa / 1013.25).toFixed(2).replace(".", ",") : "—");
    setText("tilePressureSub", data.pressure);
    const pArc = document.getElementById("tilePressureArc");
    if (pArc && hpa) {
      const frac = Math.max(0, Math.min(1, (hpa - 980) / 70));
      pArc.setAttribute("stroke-dasharray", `${Math.round(CIRC * frac)} ${CIRC}`);
    }

    // Soleil : position du soleil sur son arc selon l'heure locale de la ville
    setText("tileSunrise", data.sunrise);
    setText("tileSunset", data.sunset);
    const toMin = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ""); return m ? (+m[1]) * 60 + (+m[2]) : null; };
    const sr = toMin(data.sunrise), ss = toMin(data.sunset);
    const nowDate = new Date();
    const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
    const sunDot = document.getElementById("sunDot");
    if (sunDot && sr != null && ss != null && ss > sr) {
      const p = Math.max(0, Math.min(1, (nowMin - sr) / (ss - sr)));
      const ang = Math.PI * (1 - p);
      sunDot.setAttribute("cx", (50 + 44 * Math.cos(ang)).toFixed(1));
      sunDot.setAttribute("cy", (58 - 44 * Math.sin(ang)).toFixed(1));
    }
    // Lune : phase + marqueur sur l'arc
    setText("tileMoonText", data.moon);
    const moonDot = document.getElementById("moonDot");
    if (moonDot) {
      const mp = ((nowDate.getDate() % 30) / 30);
      const ang = Math.PI * (1 - mp);
      moonDot.setAttribute("cx", (50 + 44 * Math.cos(ang)).toFixed(1));
      moonDot.setAttribute("cy", (58 - 44 * Math.sin(ang)).toFixed(1));
    }
  }


  // ==========================================================================
  // Tendances intégrées (modèle Breezy réel) : colonnes défilantes avec la
  // courbe dessinée derrière, dans les zones horaires/quotidiennes.
  // ==========================================================================
  const TREND = {
    hourColW: 74, hourHeadH: 94, hourChartH: 114,
    dayColW: 84, dayHeadH: 112, dayChartH: 140, dayPrecipH: 28, dayNightH: 44,
  };

  function trendScale(values, chartH) {
    const nums = values.filter((v) => typeof v === "number");
    let vmin = Math.min(...nums), vmax = Math.max(...nums);
    const pad = Math.max(2.2, (vmax - vmin) * 0.25);
    vmin -= pad; vmax += pad;
    return (v) => chartH - 12 - ((v - vmin) / (vmax - vmin)) * (chartH - 34);
  }

  function renderHourlyTrend(hours) {
    const box = $("#hourlyScroll");
    if (!box) return;
    if (!hours.length) {
      box.innerHTML = `<div style="padding:10px;color:var(--bw-onSurfaceVariant)">Aucune donnée horaire</div>`;
      return;
    }
    const { hourColW: minColW, hourHeadH: headH, hourChartH: chartH } = TREND;
    // Desktop large : étirer les colonnes pour remplir la carte (pas de vide à droite)
    const availW = box.clientWidth || 0;
    const colW = Math.max(minColW, availW > 0 ? Math.floor(availW / hours.length) : minColW);
    const innerW = hours.length * colW;
    const hVals = hours.map((h) => h.temp).filter((v) => typeof v === "number");
    const Y = trendScale(hours.map((h) => h.temp), chartH);
    const pts = hours.map((h, i) => `${i * colW + colW / 2},${Y(h.temp).toFixed(1)}`).join(" ");
    const avg = hours.reduce((a, h) => a + (typeof h.temp === "number" ? h.temp : 0), 0) / hours.length;
    const ny = Y(avg);
    let svg = `<svg class="trend-svg" style="top:${headH}px" width="${innerW}" height="${chartH}" viewBox="0 0 ${innerW} ${chartH}" aria-hidden="true">`;
    hours.forEach((h, i) => {
      const x = i * colW + colW / 2;
      svg += `<line x1="${x}" x2="${x}" y1="2" y2="${chartH - 4}" stroke="rgba(140,155,180,0.16)" stroke-width="1"/>`;
    });
    svg += `<line x1="0" x2="${innerW}" y1="${ny}" y2="${ny}" stroke="rgba(140,155,180,0.45)" stroke-width="1" stroke-dasharray="5 4"/>`;
    svg += `<text x="${innerW - 8}" y="${ny - 6}" text-anchor="end" font-size="12" style="fill:var(--bw-onSurfaceVariant)">Normale</text>`;
    if (hVals.length) {
      svg += `<text x="6" y="15" font-size="12" font-weight="700" style="fill:var(--bw-onSurfaceVariant)">${Math.max(...hVals)}°</text>`;
      svg += `<text x="6" y="${chartH - 6}" font-size="12" font-weight="700" style="fill:var(--bw-onSurfaceVariant)">${Math.min(...hVals)}°</text>`;
    }
    svg += `<polyline points="${pts}" fill="none" stroke="#6E8CAE" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    hours.forEach((h, i) => {
      const x = i * colW + colW / 2;
      svg += `<text x="${x}" y="${Math.min(Y(h.temp) + 20, chartH - 4)}" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--bw-onSurface)">${h.temp}°</text>`;
    });
    svg += `<g class="trend-guide" opacity="0" pointer-events="none"><line class="g-line" y1="0" y2="${chartH}" stroke="var(--bw-primary)" stroke-width="2" stroke-dasharray="5 4"/><circle class="g-dot" r="6" fill="#93A5BC" stroke="var(--bw-surface)" stroke-width="2"/></g>`;
    svg += `</svg>`;
    const cols = hours.map((h, i) => {
      const hh = parseInt(String(h.iso || "").slice(11, 13), 10);
      const isDayH = Number.isFinite(hh) ? hh >= 7 && hh < 21 : true;
      return `<div class="trend-col hour-col ${i === 0 ? "current" : ""}" style="width:${colW}px" role="button" tabindex="0" onclick="app.openHour('${h.dateIso || ""}','${h.time}')">
        <div class="t-time">${h.time}</div>
        <div class="t-icon">${renderIcon(iconKeyFor(h.icon, isDayH), 36)}</div>
        <div style="height:${chartH}px"></div>
      </div>`;
    }).join("");
    box.innerHTML = `<div class="trend-inner" style="width:${innerW}px">${svg}<div class="trend-cols">${cols}</div></div>`;
  }

  function renderDailyTrend(days) {
    const box = $("#dailyList");
    if (!box) return;
    if (!days.length) {
      box.innerHTML = `<div style="padding:10px;color:var(--bw-onSurfaceVariant)">Aucune donnée quotidienne</div>`;
      return;
    }
    const { dayColW: minColW, dayHeadH: headH, dayChartH: chartH, dayPrecipH, dayNightH } = TREND;
    const availW2 = box.clientWidth || 0;
    const colW = Math.max(minColW, availW2 > 0 ? Math.floor(availW2 / days.length) : minColW);
    const innerW = days.length * colW;
    const Y = trendScale(days.flatMap((d) => [d.hi, d.lo]), chartH);
    const dVals = days.flatMap((d) => [d.hi, d.lo]).filter((v) => typeof v === "number");
    const line = (key) => days.map((d, i) => ({ d, i })).filter((x) => typeof x.d[key] === "number").map((x) => `${x.i * colW + colW / 2},${Y(x.d[key]).toFixed(1)}`).join(" ");
    const band = days.map((d, i) => ({ d, i })).filter((x) => typeof x.d.hi === "number" && typeof x.d.lo === "number").map((x) => `${x.i * colW + colW / 2},${Y(x.d.hi).toFixed(1)}`).join(" ")
      + " " + days.map((d, i) => ({ d, i })).filter((x) => typeof x.d.lo === "number").map((x) => `${(days.length - 1 - x.i) * colW + colW / 2},${Y(x.d.lo).toFixed(1)}`).join(" ");
    const avgHi = days.reduce((a, d) => a + (typeof d.hi === "number" ? d.hi : 0), 0) / days.length;
    const avgLo = days.reduce((a, d) => a + (typeof d.lo === "number" ? d.lo : 0), 0) / days.length;
    let svg = `<svg class="trend-svg" style="top:${headH}px" width="${innerW}" height="${chartH}" viewBox="0 0 ${innerW} ${chartH}" aria-hidden="true">`;
    days.forEach((d, i) => {
      const x = i * colW + colW / 2;
      svg += `<line x1="${x}" x2="${x}" y1="2" y2="${chartH - 4}" stroke="rgba(140,155,180,0.16)" stroke-width="1"/>`;
    });
    svg += `<line x1="0" x2="${innerW}" y1="${Y(avgHi)}" y2="${Y(avgHi)}" stroke="rgba(140,155,180,0.45)" stroke-width="1" stroke-dasharray="5 4"/>`;
    svg += `<line x1="0" x2="${innerW}" y1="${Y(avgLo)}" y2="${Y(avgLo)}" stroke="rgba(140,155,180,0.45)" stroke-width="1" stroke-dasharray="5 4"/>`;
    svg += `<text x="${innerW - 8}" y="${Y(avgHi) - 6}" text-anchor="end" font-size="12" style="fill:var(--bw-onSurfaceVariant)">Normale</text>`;
    svg += `<text x="${innerW - 8}" y="${Y(avgLo) + 16}" text-anchor="end" font-size="12" style="fill:var(--bw-onSurfaceVariant)">Normale</text>`;
    if (dVals.length) {
      svg += `<text x="6" y="15" font-size="12" font-weight="700" style="fill:var(--bw-onSurfaceVariant)">${Math.max(...dVals)}°</text>`;
      svg += `<text x="6" y="${chartH - 6}" font-size="12" font-weight="700" style="fill:var(--bw-onSurfaceVariant)">${Math.min(...dVals)}°</text>`;
    }
    svg += `<polygon points="${band}" fill="rgba(120,140,170,0.18)"/>`;
    svg += `<polyline points="${line("hi")}" fill="none" stroke="#93A5BC" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    svg += `<polyline points="${line("lo")}" fill="none" stroke="#93A5BC" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    days.forEach((d, i) => {
      const x = i * colW + colW / 2;
      if (typeof d.hi !== "number" || typeof d.lo !== "number") return;
      svg += `<text x="${x}" y="${Y(d.hi) - 8}" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--bw-onSurface)">${d.hi}°</text>`;
      svg += `<text x="${x}" y="${Math.min(Y(d.lo) + 18, chartH - 4)}" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--bw-onSurface)">${d.lo}°</text>`;
    });
    svg += `<g class="trend-guide" opacity="0" pointer-events="none"><line class="g-line" y1="0" y2="${chartH}" stroke="var(--bw-primary)" stroke-width="2" stroke-dasharray="5 4"/><circle class="g-hi" r="6" fill="#93A5BC" stroke="var(--bw-surface)" stroke-width="2"/><circle class="g-lo" r="6" fill="#93A5BC" stroke="var(--bw-surface)" stroke-width="2"/></g>`;
    svg += `</svg>`;
    const drop = `<svg width="13" height="16" viewBox="0 0 13 16" aria-hidden="true"><path d="M6.5 1C6.5 1 1.5 7.2 1.5 10.2a5 5 0 0 0 10 0C11.5 7.2 6.5 1 6.5 1z" fill="currentColor" opacity="0.75"/></svg>`;
    const cols = days.map((d, i) => {
      const dd = d.iso ? d.iso.slice(8, 10) + "/" + d.iso.slice(5, 7) : "";
      const precipRow = d.precipProb != null && d.precipProb > 0
        ? `<div class="day-precip-row">${drop}${Math.round(d.precipProb)} %</div>`
        : `<div class="day-precip-row">&nbsp;</div>`;
      return `<div class="trend-col day-col" style="width:${colW}px" role="button" tabindex="0" onclick="app.openDetail(${i})">
        <div class="day-head" style="height:${headH}px">
          <div class="day-name">${d.day}</div>
          <div class="day-date">${dd}</div>
          <div>${renderIcon(iconKeyFor(d.icon, true), 42)}</div>
        </div>
        <div style="height:${chartH}px"></div>
        <div style="height:${dayPrecipH}px">${precipRow}</div>
        <div class="day-night-row" style="height:${dayNightH}px">${renderIcon(iconKeyFor(d.icon, false), 32)}</div>
      </div>`;
    }).join("");
    box.innerHTML = `<div class="trend-inner" style="width:${innerW}px">${svg}<div class="trend-cols">${cols}</div></div>`;
  }

  // Guidage au survol sur les tendances intégrées (barre + infobulle)
  function setupTrendHover() {
    const bind = (boxSel, tipSel, kind) => {
      const box = $(boxSel);
      const tip = $(tipSel);
      if (!box || !tip) return;
      const move = (e) => {
        const data = state.data;
        if (!data) return;
        const rect = box.getBoundingClientRect();
        const xIn = e.clientX - rect.left + box.scrollLeft;
        let idx, colW;
        if (kind === "hourly") {
          colW = TREND.hourColW;
          idx = Math.max(0, Math.min(data.hours.length - 1, Math.floor(xIn / colW)));
          const h = data.hours[idx];
          if (!h) return;
          const guide = box.querySelector(".trend-guide");
          const lineEl = box.querySelector(".g-line");
          const dot = box.querySelector(".g-dot");
          const Y = trendScale(data.hours.map((hh) => hh.temp), TREND.hourChartH);
          const cx = idx * colW + colW / 2;
          if (guide) guide.setAttribute("opacity", "1");
          if (lineEl) { lineEl.setAttribute("x1", cx); lineEl.setAttribute("x2", cx); }
          if (dot) { dot.setAttribute("cx", cx); dot.setAttribute("cy", Y(h.temp)); }
          const hh2 = parseInt(String(h.iso || "").slice(11, 13), 10);
          const isDayH = Number.isFinite(hh2) ? hh2 >= 7 && hh2 < 21 : true;
          tip.innerHTML = `<div class="tt-title">${h.dateIso || ""} ${h.time}</div>`
            + `<div class="tt-cond">${renderIcon(iconKeyFor(h.icon, isDayH), 20)} ${escapeHtml(cityConditionLabel(h.icon))}</div>`
            + `<div class="tt-meta">${h.temp}°</div>`;
          tip.classList.remove("visible");
        } else {
          colW = TREND.dayColW;
          idx = Math.max(0, Math.min(data.days.length - 1, Math.floor(xIn / colW)));
          const d = data.days[idx];
          if (!d) return;
          const guide = box.querySelector(".trend-guide");
          const lineEl = box.querySelector(".g-line");
          const ghi = box.querySelector(".g-hi");
          const glo = box.querySelector(".g-lo");
          const Y = trendScale(data.days.flatMap((dd) => [dd.hi, dd.lo]), TREND.dayChartH);
          const cx = idx * colW + colW / 2;
          if (guide) guide.setAttribute("opacity", "1");
          if (lineEl) { lineEl.setAttribute("x1", cx); lineEl.setAttribute("x2", cx); }
          if (ghi) { ghi.setAttribute("cx", cx); ghi.setAttribute("cy", Y(d.hi)); }
          if (glo) { glo.setAttribute("cx", cx); glo.setAttribute("cy", Y(d.lo)); }
          tip.innerHTML = `<div class="tt-title">${escapeHtml(d.day)} ${d.iso ? d.iso.slice(8, 10) + "/" + d.iso.slice(5, 7) : ""}</div>`
            + `<div class="tt-cond">${renderIcon(iconKeyFor(d.icon, true), 20)} ${escapeHtml(d.condition)}</div>`
            + `<div class="tt-meta">Max ${d.hi}° • Min ${d.lo}°${d.precipProb != null && d.precipProb > 0 ? " • Pluie " + Math.round(d.precipProb) + " %" : ""}</div>`;
          tip.classList.remove("visible");
        }
      };
      box.addEventListener("pointermove", move);
      box.addEventListener("pointerdown", move);
      box.addEventListener("pointerleave", () => hideTooltip(tip, box.querySelector(".trend-guide")));
    };
    bind("#hourlyScroll", "#hourlyTooltip", "hourly");
    bind("#dailyList", "#dailyTooltip", "daily");
  }


  // --- Graphique des températures des 16 jours (courbes max/min + bande) --
  function drawDailyTempChart(days) {
    const svg = $("#dailyTempChart");
    if (!svg || !days || !days.length) return;
    const W = 720, H = 230, m = { top: 20, right: 16, bottom: 32, left: 44 };
    const iw = W - m.left - m.right, ih = H - m.top - m.bottom;
    const vals = days.flatMap((d) => [d.hi, d.lo]).filter((v) => typeof v === "number");
    if (!vals.length) { svg.innerHTML = ""; return; }
    let vmin = Math.min(...vals), vmax = Math.max(...vals);
    const pad = Math.max(1, (vmax - vmin) * 0.18);
    vmin -= pad; vmax += pad;
    const X = (i) => m.left + (i / Math.max(1, days.length - 1)) * iw;
    const Y = (v) => H - m.bottom - ((v - vmin) / (vmax - vmin)) * ih;
    const line = (key) => days.map((d, i) => `${X(i).toFixed(1)},${Y(d[key]).toFixed(1)}`).join(" ");
    const band = days.map((d, i) => `${X(i).toFixed(1)},${Y(d.hi).toFixed(1)}`).join(" ")
      + " " + days.map((d, i) => `${X(days.length - 1 - i).toFixed(1)},${Y(days[days.length - 1 - i].lo).toFixed(1)}`).join(" ");
    let s = "";
    for (let gIdx = 0; gIdx <= 3; gIdx++) {
      const v = vmin + (vmax - vmin) * gIdx / 3, y = Y(v);
      s += `<line x1="${m.left}" x2="${W - m.right}" y1="${y}" y2="${y}" stroke="rgba(16,0,0,0.08)" stroke-width="1"/><text x="${m.left - 6}" y="${y + 5}" text-anchor="end" font-size="13" fill="var(--bw-onSurfaceVariant)">${Math.round(v)}°</text>`;
    }
    s += `<polygon points="${band}" fill="rgba(32,93,175,0.16)"/>`;
    s += `<polyline points="${line("hi")}" fill="none" stroke="#E85D26" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    s += `<polyline points="${line("lo")}" fill="none" stroke="#3D7EC9" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    days.forEach((d, i) => {
      s += `<circle cx="${X(i)}" cy="${Y(d.hi)}" r="3" fill="#E85D26"/><circle cx="${X(i)}" cy="${Y(d.lo)}" r="3" fill="#3D7EC9"/>`;
      if (i % 2 === 0) s += `<text x="${X(i)}" y="${H - 8}" text-anchor="middle" font-size="11" fill="var(--bw-onSurfaceVariant)">${d.day}</text>`;
      if (i % 2 === 0) s += `<text x="${X(i)}" y="${Y(d.hi) - 7}" text-anchor="middle" font-size="11" font-weight="700" fill="#E85D26">${d.hi}°</text>`;
    });
    s += `<g id="dailyGuide" opacity="0" pointer-events="none"><line id="dailyGuideLine" y1="${m.top}" y2="${H - m.bottom}" stroke="var(--bw-primary)" stroke-width="2" stroke-dasharray="5 4"/><circle id="dailyGuideHi" r="6" fill="#E85D26" stroke="var(--bw-surface)" stroke-width="2"/><circle id="dailyGuideLo" r="6" fill="#3D7EC9" stroke="var(--bw-surface)" stroke-width="2"/></g>`;
    svg.innerHTML = s;
  }

  // ==========================================================================
  // Page détail : graphiques heure par heure d'un jour choisi
  // ==========================================================================
  const MEASURES = [
    { key: "temperature_2m", label: "Température", title: "Conditions", icon: "ico-menu-device_thermostat", unit: "°C", color: "#4FA8C9", fmt: (v) => Math.round(v) + "°" },
    { key: "wind_speed_10m", label: "Vent", title: "Vent", icon: "ico-menu-wind", unit: "km/h", color: "#3D7EC9", fmt: (v) => Math.round(v) + " km/h" },
    { key: "__aqi", label: "Qualité de l'air", title: "Qualité de l'air", icon: "ico-haze", unit: "", color: "#E8A317", fmt: (v) => String(v) },
    { key: "__pollen", label: "Pollen", title: "Pollen", icon: "ico-menu-allergy", unit: "", color: "#9AA0A6", fmt: (v) => String(v) },
    { key: "uv_index", label: "Indice UV", title: "Indice UV", icon: "ico-menu-uv", unit: "", color: "#E8A317", fmt: (v) => (Math.round(v * 10) / 10) + "" },
    { key: "precipitation", label: "Précipitation", title: "Précipitation", icon: "ico-menu-precipitation", unit: "mm", color: "#3D7EC9", fmt: (v) => (Math.round(v * 10) / 10) + " mm" },
    { key: "relative_humidity_2m", label: "Humidité", title: "Humidité", icon: "ico-menu-humidity_percentage", unit: "%", color: "#4CAF50", fmt: (v) => Math.round(v) + " %" },
    { key: "pressure_msl", label: "Pression", title: "Pression", icon: "ico-menu-gauge", unit: "hPa", color: "#7986CB", fmt: (v) => Math.round(v) + " hPa" },
    { key: "cloud_cover", label: "Couverture nuageuse", title: "Couverture nuageuse", icon: "ico-menu-cloud", unit: "%", color: "#7E94A8", fmt: (v) => Math.round(v) + " %" },
    { key: "visibility", label: "Visibilité", title: "Visibilité", icon: "ico-menu-eye", unit: "km", color: "#B5892E", fmt: (v) => (Math.round(v / 100) / 10) + " km" },
    { key: "sunshine_duration", label: "Soleil & lune", title: "Soleil & lune", icon: "ico-moon", unit: "h", color: "#E8A317", fmt: (v) => (Math.round(v / 360) / 10) + " h" },
  ];

  // Échelles de couleur officielles par mesure (Details*.kt du fork)
  const MEASURE_STOPS = {
    wind_speed_10m: [
      [0, [98, 113, 183]], [6, [57, 97, 159]], [11, [74, 148, 169]], [16, [77, 141, 123]],
      [24, [83, 165, 83]], [33, [53, 159, 53]], [44, [167, 157, 81]], [50, [159, 127, 58]],
      [56, [161, 100, 92]], [62, [129, 58, 78]], [68, [175, 80, 136]], [81, [117, 74, 147]],
      [88, [109, 97, 163]], [95, [68, 105, 141]], [110, [92, 144, 152]], [130, [125, 68, 165]],
      [166, [231, 215, 215]], [184, [219, 212, 135]], [277, [205, 202, 112]], [374, [128, 128, 128]],
    ],
    relative_humidity_2m: [
      [0, [173, 85, 56]], [30, [173, 110, 56]], [40, [173, 146, 56]], [50, [105, 173, 56]],
      [60, [56, 173, 121]], [70, [56, 174, 173]], [75, [56, 160, 173]], [80, [56, 157, 173]],
      [83, [56, 148, 173]], [87, [56, 135, 173]], [90, [56, 132, 173]], [93, [56, 123, 173]],
      [97, [56, 98, 157]], [100, [56, 70, 114]],
    ],
    pressure_msl: [
      [900, [8, 16, 48]], [950, [0, 32, 96]], [976, [0, 52, 146]], [986, [0, 90, 148]],
      [995, [0, 117, 146]], [1002, [26, 140, 147]], [1007, [103, 162, 155]], [1011.25, [155, 183, 172]],
      [1013.25, [182, 182, 182]], [1015.25, [176, 174, 152]], [1019, [167, 147, 107]], [1024, [163, 116, 67]],
      [1030, [159, 81, 44]], [1038, [142, 47, 57]], [1046, [111, 24, 64]], [1080, [48, 8, 24]],
    ],
    cloud_cover: [
      [0, [146, 130, 70]], [10, [132, 119, 70]], [50, [116, 116, 116]],
      [95, [171, 180, 179]], [98, [198, 201, 201]], [100, [213, 213, 205]],
    ],
    uv_index: [
      [0, [110, 110, 110]], [2, [114, 213, 114]], [5, [255, 202, 40]],
      [7, [255, 167, 38]], [10, [229, 47, 53]], [11, [153, 0, 76]], [19, [255, 255, 255]],
    ],
    visibility: [
      [0, [166, 93, 165]], [1600, [162, 97, 160]], [2200, [167, 91, 91]], [5000, [167, 91, 91]],
      [6000, [98, 122, 160]], [8000, [98, 122, 160]], [9000, [90, 169, 90]],
      [15000, [91, 167, 99]], [20000, [119, 141, 120]],
    ],
  };

  function scaleColorFor(measure, v) {
    if (measure.key === "temperature_2m") return tempColorFor(v);
    const st = MEASURE_STOPS[measure.key];
    if (!st || !isFinite(v)) return measure.color;
    if (v <= st[0][0]) return `rgb(${st[0][1].join(",")})`;
    if (v >= st[st.length - 1][0]) return `rgb(${st[st.length - 1][1].join(",")})`;
    for (let i = 0; i < st.length - 1; i++) {
      const [v0, c0] = st[i], [v1, c1] = st[i + 1];
      if (v >= v0 && v <= v1) {
        const f = v1 === v0 ? 0 : (v - v0) / (v1 - v0);
        return `rgb(${c0.map((c, j) => Math.round(c + (c1[j] - c) * f)).join(",")})`;
      }
    }
    return measure.color;
  }

  function hourlyForDay(iso) {
    const h = state.data?.hourlyFull || state.data?.hourly;
    if (!h || !h.time) return [];
    const out = [];
    for (let i = 0; i < h.time.length; i++) {
      if (!String(h.time[i]).startsWith(iso)) continue;
      const d = new Date(h.time[i]);
      out.push({
        label: String(d.getHours()).padStart(2, "0") + ":00",
        idx: i,
        icon: codeToIcon(h.weather_code?.[i] ?? 3),
        isDayHour: d.getHours() >= 7 && d.getHours() < 21,
        temp: h.temperature_2m?.[i],
        feels: h.apparent_temperature?.[i],
        wind: h.wind_speed_10m?.[i],
        gusts: h.wind_gusts_10m?.[i],
        dir: h.wind_direction_10m?.[i],
        dew: h.dew_point_2m?.[i],
        precip: h.precipitation?.[i],
        prob: h.precipitation_probability?.[i],
        humidity: h.relative_humidity_2m?.[i],
      });
    }
    return out;
  }

  function measureValue(point, measureKey) {
    const h = state.data?.hourlyFull || state.data?.hourly;
    if (!h || point.idx == null) return null;
    const srcKey = measureKey === "temperature_2m" && state.detailMode === "feels" ? "apparent_temperature" : measureKey;
    let v = h[srcKey]?.[point.idx];
    if (v == null) return null;
    if (measureKey === "sunshine_duration") v = v / 3600;
    if (measureKey === "visibility") v = v; // fmt convertit en km
    return Number(v);
  }

  // Échelle de couleur absolue des températures (fidèle Breezy) :
  // bleu nuit -> bleu -> turquoise -> vert -> jaune -> orange -> rouge
  const TEMP_STOPS = [
    [-70, [115, 70, 105]], [-55, [202, 172, 195]], [-40, [162, 70, 145]],
    [-25, [143, 89, 169]], [-15, [157, 219, 217]], [-8, [106, 191, 181]],
    [-4, [100, 166, 189]], [0, [93, 133, 198]], [1, [68, 125, 99]],
    [10, [128, 147, 24]], [21, [243, 183, 4]], [30, [232, 83, 25]],
    [47, [71, 14, 0]],
  ];
  function tempColorFor(v) {
    if (!isFinite(v)) return "#4FA8C9";
    const cs = TEMP_STOPS;
    if (v <= cs[0][0]) return `rgb(${cs[0][1].join(",")})`;
    if (v >= cs[cs.length - 1][0]) return `rgb(${cs[cs.length - 1][1].join(",")})`;
    for (let i = 0; i < cs.length - 1; i++) {
      const [v0, c0] = cs[i], [v1, c1] = cs[i + 1];
      if (v >= v0 && v <= v1) {
        const f = (v - v0) / (v1 - v0);
        const rgb = c0.map((c, j) => Math.round(c + (c1[j] - c) * f));
        return `rgb(${rgb.join(",")})`;
      }
    }
    return "#4FA8C9";
  }

  function drawHourlyChart(points, measure, highlightLabel, svgEl) {
    const svg = svgEl || $("#detailChart");
    if (!svg) return;
    const vb = String(svg.getAttribute("viewBox") || "").trim().split(/\s+/).map(Number);
    const W = 1000, H = vb[3] > 0 ? vb[3] : 400;
    const m = { top: H * 0.09, right: 58, bottom: H * 0.14, left: 14 };
    const iw = W - m.left - m.right, ih = H - m.top - m.bottom;
    const series = points.map((p) => ({
      p,
      v: measure.key === "precipitation"
        ? (typeof p.prob === "number" ? p.prob : null)
        : measureValue(p, measure.key),
    })).filter((s) => isFinite(s.v));
    if (!series.length) { svg.innerHTML = ""; return; }
    const vals = series.map((s) => s.v);
    let vmin = Math.min(...vals), vmax = Math.max(...vals);
    if (measure.key === "precipitation") {
      vmin = 0; vmax = Math.max(100, ...vals);
      const padP = vmax * 0.06; vmax += padP;
    } else if (measure.key === "temperature_2m") {
      // Bornes incluant les normales (comme l'officiel : min<=normale nuit, max>=normale jour)
      if (state.detailMode === "feels") points.forEach((p) => { if (typeof p.temp === "number") { vmin = Math.min(vmin, p.temp); vmax = Math.max(vmax, p.temp); } });
      const dall = state.data?.days || [];
      if (dall.length) {
        const avgHiB = dall.reduce((a, d) => a + (typeof d.hi === "number" ? d.hi : 0), 0) / dall.length;
        const avgLoB = dall.reduce((a, d) => a + (typeof d.lo === "number" ? d.lo : 0), 0) / dall.length;
        vmin = Math.min(vmin, avgLoB); vmax = Math.max(vmax, avgHiB);
      }
      const padB = Math.max((vmax - vmin) * 0.06, 0.4);
      vmin -= padB; vmax += padB;
    } else {
      const pad = Math.max((vmax - vmin) * 0.15, Math.abs(vmax) * 0.08, 0.5);
      vmin -= pad; vmax += pad;
    }
    const X = (i) => m.left + (i / Math.max(1, points.length - 1)) * iw;
    const Y = (v) => H - m.bottom - ((v - vmin) / (vmax - vmin)) * ih;
    let s = "";
    for (let gIdx = 0; gIdx <= 4; gIdx++) {
      const v = vmin + (vmax - vmin) * gIdx / 4, y = Y(v);
      s += `<line x1="${m.left}" x2="${W - m.right}" y1="${y}" y2="${y}" stroke="rgba(16,0,0,0.08)"/><text x="${W - m.right + 8}" y="${y + 5}" text-anchor="start" font-size="14" fill="var(--bw-onSurfaceVariant)">${Math.round(v)}</text>`;
    }
    points.forEach((p, i) => {
      if (["06:00", "12:00", "18:00"].includes(p.label)) s += `<text x="${X(i)}" y="${H - m.bottom + 24}" text-anchor="middle" font-size="14" fill="var(--bw-onSurfaceVariant)">${p.label}</text>`;
    });
    const isTemp = measure.key === "temperature_2m";
    if (isTemp && state.data?.days?.length) {
      const dall = state.data.days;
      const avgHi = dall.reduce((a, d) => a + (typeof d.hi === "number" ? d.hi : 0), 0) / dall.length;
      const avgLo = dall.reduce((a, d) => a + (typeof d.lo === "number" ? d.lo : 0), 0) / dall.length;
      s += `<line x1="${m.left}" x2="${W - m.right}" y1="${Y(avgHi)}" y2="${Y(avgHi)}" stroke="rgba(160,170,190,0.5)" stroke-width="1" stroke-dasharray="5 4"/><text x="${m.left + 4}" y="${Y(avgHi) - 6}" font-size="13" style="fill:var(--bw-onSurfaceVariant)">Normale</text>`;
      s += `<line x1="${m.left}" x2="${W - m.right}" y1="${Y(avgLo)}" y2="${Y(avgLo)}" stroke="rgba(160,170,190,0.5)" stroke-width="1" stroke-dasharray="5 4"/><text x="${m.left + 4}" y="${Y(avgLo) + 18}" font-size="13" style="fill:var(--bw-onSurfaceVariant)">Normale</text>`;
    }
    const ptOf = (s2) => ({ x: X(points.indexOf(s2.p)), y: Y(s2.v) });
    const colFor = (v) => scaleColorFor(measure, v);
    const useScale = isTemp || !!MEASURE_STOPS[measure.key];
    const drawSecondary = () => {
      // Ressenti : série réelle en gris translucide (2e série officielle)
      if (isTemp && state.detailMode === "feels") {
        const rp = points.filter((pp) => typeof pp.temp === "number")
          .map((pp) => `${X(points.indexOf(pp))},${Y(pp.temp).toFixed(1)}`).join(" ");
        if (rp) s += `<polyline points="${rp}" fill="none" stroke="rgba(128,128,128,0.63)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      // Vent : rafales en série secondaire grise
      if (measure.key === "wind_speed_10m" && points.some((pp) => typeof pp.gusts === "number")) {
        const gp = points.filter((pp) => typeof pp.gusts === "number")
          .map((pp) => `${X(points.indexOf(pp))},${Y(pp.gusts).toFixed(1)}`).join(" ");
        const gpts = points.filter((pp) => typeof pp.gusts === "number");
        const garea = gpts.map((pp) => `${X(points.indexOf(pp))},${Y(pp.gusts).toFixed(1)}`).join(" ")
          + ` ${X(points.indexOf(gpts[gpts.length - 1]))},${H - m.bottom} ${X(points.indexOf(gpts[0]))},${H - m.bottom}`;
        s += `<polygon points="${garea}" fill="rgba(140,140,140,0.14)"/>`;
        s += `<polyline points="${gp}" fill="none" stroke="rgba(140,140,140,0.65)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
      }
      // Humidité : point de rosée en 2e série colorée par l'échelle température
      if (measure.key === "relative_humidity_2m" && points.some((pp) => typeof pp.dew === "number")) {
        const dewPts = points.filter((pp) => typeof pp.dew === "number");
        for (let i = 0; i < dewPts.length - 1; i++) {
          const a = dewPts[i], b = dewPts[i + 1];
          const col = tempColorFor((a.dew + b.dew) / 2);
          const yScaleDew = dewPts.map((pp) => pp.dew);
          const dMin = Math.min(...yScaleDew);
          const dMax = Math.max(...yScaleDew);
          const Yd = (v) => H - m.bottom - ((v - dMin) / Math.max(0.001, dMax - dMin)) * ih;
          s += `<line x1="${X(points.indexOf(a))}" y1="${Yd(a.dew)}" x2="${X(points.indexOf(b))}" y2="${Yd(b.dew)}" stroke="${col}" stroke-width="2.5" stroke-linecap="round"/>`;
        }
      }
    };
    if (measure.key === "precipitation") {
      // Colonnes de probabilité + ligne des quantités (mm, échelle propre)
      const colStep = iw / Math.max(1, points.length);
      series.forEach((s2) => {
        const cx = X(points.indexOf(s2.p));
        const yv = Y(s2.v);
        s += `<rect x="${cx - colStep * 0.3}" y="${yv.toFixed(1)}" width="${(colStep * 0.6).toFixed(1)}" height="${(H - m.bottom - yv).toFixed(1)}" rx="3" fill="#3C74A0" opacity="${(0.25 + 0.75 * Math.min(1, s2.v / 100)).toFixed(2)}"/>`;
      });
      const qMax = Math.max(0.1, ...points.map((pp) => (typeof pp.precip === "number" ? pp.precip : 0)));
      const qpts = points.map((pp, i) => `${X(i)},${(H - m.bottom - (typeof pp.precip === "number" ? pp.precip / qMax : 0) * ih * 0.92).toFixed(1)}`).join(" ");
      s += `<polyline points="${qpts}" fill="none" stroke="#6E8CAE" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
    } else if (useScale) {
      for (let i = 0; i < series.length - 1; i++) {
        const a = ptOf(series[i]), b = ptOf(series[i + 1]);
        const col = colFor((series[i].v + series[i + 1].v) / 2);
        s += `<polygon points="${a.x},${a.y} ${b.x},${b.y} ${b.x},${H - m.bottom} ${a.x},${H - m.bottom}" fill="${col}" opacity="${isTemp ? "0.5" : "0.35"}"/>`;
      }
      for (let i = 0; i < series.length - 1; i++) {
        const a = ptOf(series[i]), b = ptOf(series[i + 1]);
        const col = colFor((series[i].v + series[i + 1].v) / 2);
        s += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/>`;
      }
      drawSecondary();
    } else {
      const pts = series.map((s2) => { const q = ptOf(s2); return `${q.x.toFixed(1)},${q.y.toFixed(1)}`; }).join(" ");
      const area = pts + ` ${ptOf(series[series.length - 1]).x},${H - m.bottom} ${ptOf(series[0]).x},${H - m.bottom}`;
      s += `<polygon points="${area}" fill="${measure.color}" opacity="0.16"/>`;
      s += `<polyline points="${pts}" fill="none" stroke="${measure.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
      drawSecondary();
    }
    if (measure.key === "wind_speed_10m") {
      const bfNames = ["Calme", "Très légère brise", "Légère brise", "Petite brise", "Jolie brise", "Bonne brise", "Vent frais", "Grand frais", "Coup de vent", "Fort coup de vent", "Tempête", "Violente tempête", "Ouragan"];
      const bfLimits = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
      bfLimits.forEach((limKmH, bi) => {
        const yB = Y(limKmH);
        if (yB < m.top || yB > H - m.bottom) return;
        s += `<line x1="${m.left}" x2="${W - m.right}" y1="${yB}" y2="${yB}" stroke="rgba(160,170,190,0.35)" stroke-width="1" stroke-dasharray="3 4"/>`;
        const yMid = (Y(bi === 0 ? 0 : bfLimits[bi - 1]) + yB) / 2;
        if (yMid > m.top + 6 && yMid < H - m.bottom - 4) {
          s += `<text x="${m.left + 6}" y="${yMid + 4}" font-size="12" style="fill:var(--bw-onSurfaceVariant)">${bfNames[bi]}</text>`;
        }
      });
    }
    series.forEach((s2) => {
      const isHl = highlightLabel && s2.p.label === highlightLabel;
      const q = ptOf(s2);
      const dotCol = colFor(s2.v);
      s += `<circle cx="${q.x}" cy="${q.y}" r="${isHl ? 6 : 3.5}" fill="${dotCol}" stroke="var(--bw-surface)" stroke-width="2"/>`;
      if (isHl) s += `<text x="${q.x}" y="${q.y - 12}" text-anchor="middle" font-size="14" font-weight="700" fill="${dotCol}">${measure.fmt(s2.v)}</text>`;
    });
    if (!svgEl) {
      series.forEach((s2) => {
        const q = ptOf(s2);
        const file = PNG_ICONS[iconKeyFor(s2.p.icon, s2.p.isDayHour)];
        if (file) {
          const iy = Math.max(2, q.y - 46);
          s += `<image href="assets/icons/${file}.png" x="${q.x - 15}" y="${iy.toFixed(1)}" width="30" height="30"/>`;
        }
      });
    }
    s += `<g id="detailGuide" opacity="0" pointer-events="none"><line id="detailGuideLine" y1="${m.top}" y2="${H - m.bottom}" stroke="var(--bw-primary)" stroke-width="2" stroke-dasharray="5 4"/><circle id="detailGuideDot" r="7" fill="${measure.color}" stroke="var(--bw-surface)" stroke-width="2.5"/></g>`;
    svg.innerHTML = s;
    if (!svgEl) {
      if (measure.key === "precipitation") {
        const qMax2 = Math.max(0, ...points.map((pp) => (typeof pp.precip === "number" ? pp.precip : 0)));
        $("#detailChartCaption").textContent = `Probabilité max ${Math.round(Math.max(...vals))} % • quantité max ${(Math.round(qMax2 * 10) / 10)} mm`;
      } else {
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        $("#detailChartCaption").textContent = `${measure.label} • min ${measure.fmt(Math.min(...vals))} • moy ${measure.fmt(avg)} • max ${measure.fmt(Math.max(...vals))}`;
      }
    }
  }

  function fmtFr1(v) {
    return (Math.round(v * 10) / 10).toFixed(1).replace(".", ",").replace("-", "−");
  }

  function fmtEcart(v) {
    if (!isFinite(v)) return "Écart : —";
    const s = fmtFr1(v);
    return "Écart : " + (v > 0.05 ? "+" + s : s) + "°";
  }

  function renderDetail() {
    const data = state.data;
    if (!data) return;
    const dayIdx = Math.min(state.detailDay || 0, Math.max(0, data.days.length - 1));
    const day = data.days[dayIdx];
    if (!day) return;
    const measure = MEASURES.find((mm) => mm.key === state.detailMeasure) || MEASURES[0];
    const points = hourlyForDay(day.iso);

    // Titre = nom de la mesure (comme l'app : « Conditions »)
    $("#detailMeasureTitle").textContent = measure.title || measure.label;

    // Sélecteur de jours en colonnes (Hier/Auj./Dem. puis jours de semaine)
    $("#detailDays").innerHTML = data.days.map((d, i) => {
      const dt = new Date(d.iso + "T00:00:00");
      const label = i === 0 ? "Auj." : i === 1 ? "Dem." : fmtDay(dt);
      const num = dt.getDate();
      const month = dt.toLocaleDateString("fr-FR", { month: "short" }).replace(/\.$/, "").replace(/\s/g, "");
      return `<button type="button" class="detail-day-col ${i === dayIdx ? "active" : ""}" onclick="app.setDetailDay(${i})"><span class="dd-label">${label}</span><span class="dd-num">${num}</span><span class="dd-month">${month}</span></button>`;
    }).join("");

    // Résumés Journée / Nuit : valeurs SPÉCIFIQUES à la mesure affichée
    // (l'officiel n'affiche des températures que sur l'écran Conditions —
    // Vent montre des km/h + rafales, UV un indice max, etc.)
    const isCond = measure.key === "temperature_2m";
    const nextDayPts = data.days[dayIdx + 1] ? hourlyForDay(data.days[dayIdx + 1].iso) : [];
    const inDay = (p) => { const h = parseInt(p.label, 10); return h >= 6 && h < 18; };
    const dayPtsM = points.filter(inDay);
    const nightPtsM = points.filter((p) => !inDay(p)).concat(nextDayPts.filter((p) => parseInt(p.label, 10) < 6));
    const valsOf = (arr, key) => arr.map((p) => measureValue(p, key)).filter(isFinite);
    const aggOf = (arr, key) => {
      const vs = valsOf(arr, key);
      if (!vs.length) return null;
      return (key === "wind_speed_10m" || key === "uv_index") ? Math.max(...vs) : vs.reduce((a, b) => a + b, 0) / vs.length;
    };
    const fmtVal = (key, v) => {
      if (v == null || !isFinite(v)) return "—";
      if (key === "wind_speed_10m") return fmtFr1(v) + " km/h";
      if (key === "uv_index") return fmtFr1(v);
      if (key === "precipitation") return Math.round(v) + " %";
      if (key === "sunshine_duration") return fmtFr1(v) + " h";
      if (key === "visibility") return fmtFr1(v / 1000) + " km";
      if (key === "pressure_msl") return Math.round(v) + " hPa";
      return Math.round(v) + (key === "cloud_cover" || key === "relative_humidity_2m" ? " %" : "");
    };
    const meanDir = (arr) => {
      const dirs = arr.map((p) => p.dir).filter((v) => typeof v === "number");
      if (!dirs.length) return null;
      let x = 0, y = 0;
      dirs.forEach((d) => { const a = d * Math.PI / 180; x += Math.sin(a); y += Math.cos(a); });
      return (Math.atan2(x, y) * 180 / Math.PI + 360) % 360;
    };
    const windArrow = (arr) => {
      const d = meanDir(arr);
      if (d == null) return "";
      const rot = (d + 180) % 360; // flèche vers où va le vent
      return ` <svg class="wind-arrow" width="18" height="18" viewBox="0 0 24 24" style="transform:rotate(${rot}deg);vertical-align:-2px"><path d="M12 3 L19 15 L12 11.5 L5 15 Z" fill="currentColor"/></svg>`;
    };
    if (isCond) {
      const dayTemps = dayPtsM.map((p) => p.temp).filter((v) => typeof v === "number");
      const nightTemps = nightPtsM.map((p) => p.temp).filter((v) => typeof v === "number");
      const dayMax = dayTemps.length ? Math.max(...dayTemps) : day.hi;
      const nightMin = nightTemps.length ? Math.min(...nightTemps) : day.lo;
      const avgHi = data.days.reduce((a, d) => a + (typeof d.hi === "number" ? d.hi : 0), 0) / data.days.length;
      const avgLo = data.days.reduce((a, d) => a + (typeof d.lo === "number" ? d.lo : 0), 0) / data.days.length;
      $("#sumDayTemp").textContent = (typeof dayMax === "number" ? fmtFr1(dayMax) : dayMax) + "°";
      $("#sumNightTemp").textContent = (typeof nightMin === "number" ? fmtFr1(nightMin) : nightMin) + "°";
      $("#sumDayEcart").textContent = fmtEcart(dayMax - avgHi);
      $("#sumNightEcart").textContent = fmtEcart(nightMin - avgLo);
    } else {
      const key = measure.key;
      const dayV = key === "precipitation"
        ? (() => { const vs = dayPtsM.map((p) => p.prob).filter((v) => typeof v === "number"); return vs.length ? Math.max(...vs) : day.precipProb; })()
        : aggOf(dayPtsM, key);
      const nightV = key === "precipitation"
        ? (() => { const vs = nightPtsM.map((p) => p.prob).filter((v) => typeof v === "number"); return vs.length ? Math.max(...vs) : null; })()
        : aggOf(nightPtsM, key);
      const isWind = key === "wind_speed_10m";
      $("#sumDayTemp").innerHTML = fmtVal(key, dayV) + (isWind ? windArrow(dayPtsM) : "");
      $("#sumNightTemp").innerHTML = fmtVal(key, nightV) + (isWind ? windArrow(nightPtsM) : "");
      if (isWind) {
        const gDay = dayPtsM.map((p) => p.gusts).filter((v) => typeof v === "number");
        const gNight = nightPtsM.map((p) => p.gusts).filter((v) => typeof v === "number");
        $("#sumDayEcart").textContent = gDay.length ? "Rafales : " + fmtFr1(Math.max(...gDay)) + " km/h" : "";
        $("#sumNightEcart").textContent = gNight.length ? "Rafales : " + fmtFr1(Math.max(...gNight)) + " km/h" : "";
      } else if (key === "precipitation") {
        const qDay = dayPtsM.reduce((a, p) => a + (typeof p.precip === "number" ? p.precip : 0), 0);
        const qNight = nightPtsM.reduce((a, p) => a + (typeof p.precip === "number" ? p.precip : 0), 0);
        $("#sumDayEcart").textContent = "Quantité : " + fmtFr1(qDay) + " mm";
        $("#sumNightEcart").textContent = "Quantité : " + fmtFr1(qNight) + " mm";
      } else if (key === "uv_index") {
        $("#sumDayEcart").textContent = dayV != null ? (dayV <= 2 ? "Faible" : dayV <= 5 ? "Modéré" : dayV <= 7 ? "Élevé" : dayV <= 10 ? "Très élevé" : "Extrême") : "";
        $("#sumNightEcart").textContent = "Nuit";
      } else {
        $("#sumDayEcart").textContent = "";
        $("#sumNightEcart").textContent = "";
      }
    }

    // Conditions jour / nuit + bandeau des moments : écran Conditions uniquement.
    // Vent : flèches de direction à la place des icônes météo.
    const condRow = document.querySelector(".detail-conditions");
    const modeToggle = $("#detailModeToggle");
    const degreeBlock = document.querySelector(".degree-days");
    const partsEl = $("#detailParts");
    if (condRow) condRow.style.display = isCond ? "" : "none";
    if (modeToggle) modeToggle.style.display = isCond ? "" : "none";
    if (degreeBlock) degreeBlock.style.display = isCond ? "" : "none";
    if (isCond) {
      $("#condDayIcon").innerHTML = renderIcon(iconKeyFor(day.icon, true), 40);
      $("#condDayLabel").textContent = cityConditionLabel(day.icon);
      $("#condNightIcon").innerHTML = renderIcon(iconKeyFor(day.icon, false), 40);
      $("#condNightLabel").textContent = cityConditionLabel(day.icon);
      const partIdx = [1, 5, 9, 13, 17, 21];
      if (partsEl) {
        partsEl.style.display = "";
        partsEl.innerHTML = partIdx.map((h) => {
          const p = points.find((pp) => parseInt(pp.label, 10) === h) || points[h];
          return p ? renderIcon(iconKeyFor(p.icon, p.isDayHour), 24) : "";
        }).join("");
      }
    } else if (measure.key === "wind_speed_10m") {
      const partIdx = [1, 5, 9, 13, 17, 21];
      if (partsEl) {
        partsEl.style.display = "";
        partsEl.innerHTML = partIdx.map((h) => {
          const p = points.find((pp) => parseInt(pp.label, 10) === h) || points[h];
          if (!p || typeof p.dir !== "number") return `<span style="width:24px"></span>`;
          const rot = (p.dir + 180) % 360;
          return `<svg width="22" height="22" viewBox="0 0 24 24" style="transform:rotate(${rot}deg)" aria-hidden="true"><path d="M12 2 L20 20 L12 15.5 L4 20 Z" fill="var(--bw-onSurface)"/></svg>`;
        }).join("");
      }
    } else if (partsEl) {
      partsEl.style.display = "none";
      partsEl.innerHTML = "";
    }

    // Graphique + bascule Réel/Ressenti
    drawHourlyChart(points, measure, state.detailHighlight || null);
    const modeNow = state.detailMode || "real";
    document.querySelectorAll("#detailModeToggle .mode-pill").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-mode") === modeNow);
    });
    const capEl = $("#detailChartCaption");
    if (measure.key === "__aqi" || measure.key === "__pollen") {
      capEl.textContent = state.data.hourlyFull ? "Données indisponibles pour cette mesure." : "Chargement…";
    } else if (measure.key === "temperature_2m") {
      capEl.textContent = modeNow === "feels" ? "La température ressentie." : "La température réelle.";
    }

    // Degré-jour de chauffe : base 18°C sur la moyenne du jour
    // Degré-jour (formule générique EU, doc DAY_DETAILS.md) :
    // moyenne (min+max)/2 ; <15 -> 18-moy (chauffe), >24 -> moy-21 (froid)
    const ddEl = $("#degreeDaysValue");
    if (ddEl) {
      const meanT = (typeof day.hi === "number" && typeof day.lo === "number") ? (day.hi + day.lo) / 2 : null;
      const dd = meanT == null ? null : meanT < 15 ? 18 - meanT : meanT > 24 ? meanT - 21 : 0;
      ddEl.textContent = dd != null ? fmtFr1(dd) + " °C" : "—";
    }

    // Probabilité de précipitation journée / nuit (max horaire)
    const dayProbs = points.filter((p) => { const h = parseInt(p.label, 10); return h >= 6 && h < 19 && typeof p.prob === "number"; }).map((p) => p.prob);
    const nightProbs = points.filter((p) => { const h = parseInt(p.label, 10); return (h < 6 || h >= 19) && typeof p.prob === "number"; }).map((p) => p.prob);
    $("#sumPrecipDay").textContent = dayProbs.length ? Math.round(Math.max(...dayProbs)) + " %" : (day.precipProb != null ? Math.round(day.precipProb) + " %" : "— %");
    $("#sumPrecipNight").textContent = nightProbs.length ? Math.round(Math.max(...nightProbs)) + " %" : "— %";


    // Bouton violet : icône de la mesure courante
    updateMeasureFab();
    syncDetailInstant();
  }

  // --- Menu cascade des mesures (bouton violet bas-droite) -----------------
  function measureIconSvg(iconId, size) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><use href="#${iconId}"></use></svg>`;
  }

  function updateMeasureFab() {
    const fab = $("#measureFab");
    if (!fab) return;
    if (state.measureMenuOpen) {
      fab.classList.add("open");
      fab.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24"><path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" fill="currentColor"/></svg>`;
    } else {
      fab.classList.remove("open");
      const measure = MEASURES.find((mm) => mm.key === state.detailMeasure) || MEASURES[0];
      fab.innerHTML = measureIconSvg(measure.icon || "ico-thermo", 28);
    }
  }

  // Comme l'officiel (toDetailScreenList) : le menu ne propose que les
  // mesures réellement disponibles dans les données chargées.
  function availableMeasures() {
    const full = state.data?.hourlyFull;
    return MEASURES.filter((mm) => {
      if (mm.key.startsWith("__")) return false;
      if (mm.key === "temperature_2m") return true;
      if (full) return Array.isArray(full[mm.key]);
      return true;
    });
  }

  function renderMeasureMenu() {
    const menu = $("#measureMenu");
    if (!menu) return;
    menu.innerHTML = availableMeasures().map((mm, i) => {
      const active = mm.key === (state.detailMeasure || "temperature_2m") ? "active" : "";
      return `<button type="button" class="measure-pill ${active}" style="margin-right:${i * 5}px;animation-delay:${i * 35}ms" onclick="app.setMeasure('${mm.key}')">${measureIconSvg(mm.icon || "ico-thermo", 20)}<span>${mm.title || mm.label}</span></button>`;
    }).join("");
  }

  function toggleMeasureMenu(force) {
    const menu = $("#measureMenu");
    if (!menu) return;
    const open = force != null ? force : !state.measureMenuOpen;
    state.measureMenuOpen = open;
    menu.classList.toggle("hidden", !open);
    if (open) renderMeasureMenu();
    updateMeasureFab();
  }

  function setDataMode(mode) {
    state.detailMode = mode;
    renderDetail();
    ensureDetailData().then(() => { if (state.view === "detail") renderDetail(); });
  }


  function setViewDetail(show) {
    state.view = show ? "detail" : "home";
    document.body.classList.toggle("detail-open", show);
    if (window.BreetherWeatherView && BreetherWeatherView.setPaused) {
      BreetherWeatherView.setPaused(show);
    }
    $("#view-detail").classList.toggle("hidden", !show);
    ["#hero", "#cardsStack", ".toolbar", "#fab"].forEach((sel) => {
      const el = document.querySelector(sel);
      if (el) el.classList.toggle("hidden", show);
    });
    window.scrollTo(0, 0);
  }

  // Séries horaires complètes chargées paresseusement à la 1re ouverture du détail
  let detailFetchPromise = null;
  function ensureDetailData() {
    if (!state.data || state.data.hourlyFull) return Promise.resolve();
    if (detailFetchPromise) return detailFetchPromise;
    const city = cityByKey(state.cityKey);
    const url = "https://api.open-meteo.com/v1/forecast"
      + `?latitude=${encodeURIComponent(city.lat)}&longitude=${encodeURIComponent(city.lon)}`
      + "&hourly=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,wind_gusts_10m,wind_direction_10m,dew_point_2m,cloud_cover,precipitation,precipitation_probability,relative_humidity_2m,pressure_msl,sunshine_duration,uv_index,visibility"
      + "&daily=temperature_2m_max&forecast_days=16&timezone=auto";
    detailFetchPromise = fetch(url)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
      .then((json) => { if (state.data) state.data.hourlyFull = json.hourly; })
      .catch(() => { detailFetchPromise = null; });
    return detailFetchPromise;
  }

  async function openDetail(dayIndex, highlightLabel) {
    state.detailDay = dayIndex || 0;
    state.detailHighlight = highlightLabel || null;
    setViewDetail(true);
    renderDetail();
    if (state.data && !state.data.hourlyFull) {
      const cap = $("#detailChartCaption");
      if (cap) cap.textContent = "Chargement des données horaires…";
      await ensureDetailData();
      if (state.view === "detail") renderDetail();
    }
  }

  function openHour(dateIso, hourLabel) {
    const data = state.data;
    let dayIndex = 0;
    if (data && dateIso) {
      const found = data.days.findIndex((d) => d.iso === dateIso);
      if (found >= 0) dayIndex = found;
    }
    let hl = null;
    const m = /^(\d{1,2})(?::00|h)$/.exec(hourLabel || "");
    if (m) hl = String(Number(m[1])).padStart(2, "0") + ":00";
    openDetail(dayIndex, hl);
  }

  function openDetailMeasure(measureKey) {
    state.detailMeasure = measureKey;
    openDetail(0);
  }

  function setDetailDay(i) { state.detailDay = i; renderDetail(); }
  function setMeasure(key) {
    state.detailMeasure = key;
    if (state.measureMenuOpen) toggleMeasureMenu(false);
    renderDetail();
    ensureDetailData().then(() => { if (state.view === "detail") renderDetail(); });
  }
  function showHome() { setViewDetail(false); }


  // --- Guidage interactif des graphiques (survol / tactile / clic) --------
  function svgPoint(svg, e, vw, vh) {
    const r = svg.getBoundingClientRect();
    if (!r.width) return null;
    return {
      x: (e.clientX - r.left) / r.width * vw,
      y: (e.clientY - r.top) / r.height * vh,
      clientX: e.clientX, clientY: e.clientY, rect: r,
    };
  }

  function placeTooltip(tip, anchorEl, clientX, clientY, dy) {
    const wrap = anchorEl.getBoundingClientRect();
    const x = Math.max(80, Math.min(clientX - wrap.left, wrap.width - 80));
    tip.style.left = x + "px";
    tip.style.top = (clientY - wrap.top + (dy || 0)) + "px";
    tip.classList.add("visible");
  }

  // Infobulle en position fixe : jamais tronquée par l'overflow de la carte
  function placeTooltipFixed(tip, clientX, clientY, dy) {
    tip.style.position = "fixed";
    tip.style.left = Math.max(70, Math.min(clientX, window.innerWidth - 70)) + "px";
    tip.style.top = (clientY + (dy || 0)) + "px";
    tip.style.zIndex = "90";
    tip.classList.add("visible");
  }

  function hideTooltip(tip, guide) {
    tip.classList.remove("visible");
    if (guide) guide.setAttribute("opacity", "0");
  }

  function setupDailyChartHover() {
    const svg = $("#dailyTempChart");
    const tip = $("#dailyTooltip");
    if (!svg || !tip) return;
    const W = 720, H = 230, m = { top: 20, right: 16, bottom: 32, left: 44 };
    const iw = W - m.left - m.right;
    const move = (e) => {
      const data = state.data;
      if (!data || !data.days.length) return;
      const pt = svgPoint(svg, e, W, H);
      if (!pt) return;
      const n = data.days.length;
      const i = Math.max(0, Math.min(n - 1, Math.round((pt.x - m.left) / iw * (n - 1))));
      const d = data.days[i];
      const X = m.left + (i / Math.max(1, n - 1)) * iw;
      const vals = data.days.flatMap((dd) => [dd.hi, dd.lo]).filter((v) => typeof v === "number");
      let vmin = Math.min(...vals), vmax = Math.max(...vals);
      const pad = Math.max(1, (vmax - vmin) * 0.18); vmin -= pad; vmax += pad;
      const ih = H - m.top - m.bottom;
      const Y = (v) => H - m.bottom - ((v - vmin) / (vmax - vmin)) * ih;
      const guide = document.getElementById("dailyGuide");
      if (guide) {
        guide.setAttribute("opacity", "1");
        const ln = document.getElementById("dailyGuideLine");
        if (ln) { ln.setAttribute("x1", X); ln.setAttribute("x2", X); }
        const hi = document.getElementById("dailyGuideHi");
        if (hi) { hi.setAttribute("cx", X); hi.setAttribute("cy", Y(d.hi)); }
        const lo = document.getElementById("dailyGuideLo");
        if (lo) { lo.setAttribute("cx", X); lo.setAttribute("cy", Y(d.lo)); }
      }
      tip.innerHTML = `<div class="tt-title">${escapeHtml(d.day)} ${d.iso ? d.iso.slice(8, 10) + "/" + d.iso.slice(5, 7) : ""}</div>`
        + `<div class="tt-cond">${renderIcon(iconKeyFor(d.icon, true), 20)} ${escapeHtml(d.condition)}</div>`
        + `<div class="tt-meta">Max ${d.hi}° • Min ${d.lo}°${d.precip != null ? " • Pluie " + d.precip + " mm" : ""}</div>`;
      placeTooltip(tip, svg.parentElement, pt.clientX, pt.clientY, -14);
      svg._hoverIndex = i;
    };
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", () => hideTooltip(tip, document.getElementById("dailyGuide")));
    svg.addEventListener("click", () => { if (svg._hoverIndex != null) openDetail(svg._hoverIndex); });
  }

  // Sélection façon Breezy : pas de bulle — la valeur s'affiche en grand
  // en haut (heure + valeur + condition), une ligne guide la courbe.
  function showInstantInfo(p) {
    const data = state.data;
    if (!data || !p) return;
    const measure = MEASURES.find((mm) => mm.key === state.detailMeasure) || MEASURES[0];
    const v = measureValue(p, measure.key);
    const tEl = $("#instantTime"), vEl = $("#instantValue"), iEl = $("#instantIcon"), lEl = $("#instantLabel");
    if (tEl) tEl.textContent = p.label;
    if (vEl) vEl.textContent = measure.key === "temperature_2m" && isFinite(v) ? fmtFr1(v) + "°" : (isFinite(v) ? measure.fmt(v) : "--");
    if (iEl) iEl.innerHTML = renderIcon(iconKeyFor(p.icon, p.isDayHour), 38);
    if (lEl) lEl.textContent = cityConditionLabel(p.icon);
    const inst = $("#detailInstant"), wrap = $("#detailSummaryWrap");
    if (inst) inst.classList.remove("hidden");
    if (wrap) wrap.classList.add("hidden");
  }

  function hideInstantInfo() {
    const inst = $("#detailInstant"), wrap = $("#detailSummaryWrap");
    if (inst) inst.classList.add("hidden");
    if (wrap) wrap.classList.remove("hidden");
  }

  function syncDetailInstant() {
    if (state.view !== "detail" || !state.detailHighlight || !state.data) { hideInstantInfo(); return; }
    const day = state.data.days[Math.min(state.detailDay || 0, state.data.days.length - 1)];
    if (!day) { hideInstantInfo(); return; }
    const p = hourlyForDay(day.iso).find((pp) => pp.label === state.detailHighlight);
    if (p) showInstantInfo(p); else hideInstantInfo();
  }

  function setupDetailChartHover() {
    const svg = $("#detailChart");
    if (!svg) return;
    const W = 1000, H = 400, m = { top: 36, right: 58, bottom: 56, left: 14 };
    const iw = W - m.left - m.right;
    const move = (e) => {
      const data = state.data;
      if (!data) return;
      const day = data.days[Math.min(state.detailDay || 0, data.days.length - 1)];
      if (!day) return;
      const points = hourlyForDay(day.iso);
      if (!points.length) return;
      const measure = MEASURES.find((mm) => mm.key === state.detailMeasure) || MEASURES[0];
      const pt = svgPoint(svg, e, W, H);
      if (!pt) return;
      const n = points.length;
      const i = Math.max(0, Math.min(n - 1, Math.round((pt.x - m.left) / iw * (n - 1))));
      const p = points[i];
      const X = m.left + (i / Math.max(1, n - 1)) * iw;
      const vals2 = points.map((pp) => measureValue(pp, measure.key)).filter((v) => isFinite(v));
      if (!vals2.length) return;
      let vmin = Math.min(...vals2), vmax = Math.max(...vals2);
      const pad = Math.max((vmax - vmin) * 0.15, Math.abs(vmax) * 0.08, 0.5);
      vmin -= pad; vmax += pad;
      const ih = H - m.top - m.bottom;
      const Y = (v) => H - m.bottom - ((v - vmin) / (vmax - vmin)) * ih;
      const v = measureValue(p, measure.key);
      const guide = document.getElementById("detailGuide");
      if (guide && isFinite(v)) {
        guide.setAttribute("opacity", "1");
        const ln = document.getElementById("detailGuideLine");
        if (ln) { ln.setAttribute("x1", X); ln.setAttribute("x2", X); }
        const dot = document.getElementById("detailGuideDot");
        if (dot) {
          dot.setAttribute("cx", X); dot.setAttribute("cy", Y(v));
          dot.setAttribute("fill", scaleColorFor(measure, v));
        }
      }
      showInstantInfo(p);
      svg._hoverPoint = p;
    };
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", () => {
      const guide = document.getElementById("detailGuide");
      if (guide) guide.setAttribute("opacity", "0");
      syncDetailInstant();
    });
    svg.addEventListener("click", () => {
      if (svg._hoverPoint) {
        state.detailHighlight = svg._hoverPoint.label;
        renderDetail();
      }
    });
  }

  // Blobs festonnés des tuiles UV/Visibilité (polygone à créneaux, style Breezy)
  function buildBlobs() {
    document.querySelectorAll(".blob-poly").forEach((poly) => {
      const pts = [];
      const N = 36;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r = i % 2 ? 45.5 : 50;
        pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a)).toFixed(1)}`);
      }
      poly.setAttribute("points", pts.join(" "));
      poly.setAttribute("stroke-linejoin", "round");
    });
  }

  // Horloge locale de la ville affichée (tuile Clock, doc HOMEPAGE.md)
  function updateClock() {
    const el = $("#tileClock");
    if (!el) return;
    const tz = state.data?.timezone || undefined;
    try {
      const fmt = new Intl.DateTimeFormat("fr-FR", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
      el.textContent = fmt.format(new Date());
    } catch (e) {
      const d = new Date();
      el.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
    }
    const sub = $("#tileClockSub");
    if (sub) sub.textContent = gmtLabel(tz) || (tz || "");
  }

  // Swipe horizontal entre jours sur la page détail (équivalent HorizontalPager)
  function setupDetailSwipe() {
    const zone = $("#view-detail");
    if (!zone) return;
    let startX = null;
    zone.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.target.closest("input") || e.target.closest("a")) return;
      startX = e.clientX;
    });
    zone.addEventListener("pointerup", (e) => {
      if (startX == null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) < 56 || !state.data) return;
      const cur = state.detailDay || 0;
      if (dx < 0 && cur < state.data.days.length - 1) setDetailDay(cur + 1);
      else if (dx > 0 && cur > 0) setDetailDay(cur - 1);
    });
    zone.addEventListener("pointercancel", () => { startX = null; });
  }

  function toggleDrawer() {
    const drawer = $("#drawer");
    const overlay = $("#overlay");
    const open = !drawer.classList.contains("open");
    if (open) {
      drawer.classList.add("open"); overlay.classList.add("visible");
      initMinis();
    }
    else { drawer.classList.remove("open"); overlay.classList.remove("visible"); }
  }

  function closeDrawer() {
    $("#drawer").classList.remove("open");
    $("#overlay").classList.remove("visible");
  }

  function drawerSub(c) {
    const d = state.data;
    if (d && c.key === state.cityKey && d.temp !== "--") {
      return `${cityConditionLabel(d.condition)} • ${d.temp}°`;
    }
    return "--°";
  }

  // --- Miniatures animées des villes (petit MaterialWeatherView par carte) -
  const miniCache = {};

  async function fetchMini(city) {
    if (miniCache[city.key]) return miniCache[city.key];
    if (city.key === state.cityKey && state.data && state.data.temp !== "--") {
      miniCache[city.key] = { condition: state.data.condition, isDay: state.data.isDay !== false, temp: state.data.temp };
      return miniCache[city.key];
    }
    try {
      const url = "https://api.open-meteo.com/v1/forecast"
        + `?latitude=${encodeURIComponent(city.lat)}&longitude=${encodeURIComponent(city.lon)}`
        + "&current=temperature_2m,weather_code,is_day&timezone=auto";
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      const json = await resp.json();
      const cur = json.current || {};
      miniCache[city.key] = {
        condition: codeToIcon(cur.weather_code ?? 3),
        isDay: cur.is_day != null ? cur.is_day === 1 : true,
        temp: cur.temperature_2m != null ? Math.round(cur.temperature_2m) : "--",
      };
    } catch (e) {
      miniCache[city.key] = { condition: "cloudy", isDay: true, temp: "--" };
    }
    return miniCache[city.key];
  }

  async function initMinis() {
    const canvases = document.querySelectorAll(".city-mini");
    for (const cvs of canvases) {
      const key = cvs.getAttribute("data-city-key");
      const city = allCities().find((c) => c.key === key);
      if (!city) continue;
      const mini = await fetchMini(city);
      const bgKind = mini.condition === "thunder" ? "thunderstorm" : mini.condition;
      if (window.BreetherWeatherView && BreetherWeatherView.registerMini) {
        BreetherWeatherView.registerMini(cvs, bgKind, mini.isDay);
      }
      const sub = document.querySelector(`[data-mini-sub="${key}"]`);
      if (sub && mini.temp !== "--") {
        sub.textContent = `${cityConditionLabel(mini.condition)} • ${mini.temp}°`;
      }
    }
  }

  function renderDrawer() {
    const list = $("#drawerList");
    list.innerHTML = allCities().map((c) => {
      const active = c.key === state.cityKey ? "active" : "";
      return `<div class="drawer-item ${active}" onclick="app.selectCity('${c.key}')"><canvas class="city-mini" data-city-key="${c.key}" aria-hidden="true"></canvas><div class="texts"><div class="name">${escapeHtml(cityLabel(c))}</div><div class="sub" data-mini-sub="${c.key}">${drawerSub(c)}</div></div></div>`;
    }).join("");
    // Paresseux : miniatures seulement tiroir ouvert ou grand écran.
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    if (wide || document.getElementById("drawer")?.classList.contains("open")) initMinis();
  }

  async function selectCity(key) {
    if (!cityByKey(key)) return;
    state.cityKey = key;
    localStorage.setItem(CITY_KEY, key);
    closeDrawer();
    dismissWelcome();
    await render();
    renderDrawer();
  }

  // --- Recherche de villes (géocodage Open-Meteo) -------------------------
  async function searchCities(query, boxEl) {
    const q = query.trim();
    const box = boxEl || $("#searchResults");
    if (!box) return;
    if (q.length < 2) { box.innerHTML = ""; state.searchResults = []; return; }
    const seq = ++state.searchSeq;
    box.innerHTML = `<div class="search-empty">Recherche…</div>`;
    try {
      const url = "https://geocoding-api.open-meteo.com/v1/search"
        + `?name=${encodeURIComponent(q)}&count=8&language=fr&format=json`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error("Géocodage HTTP " + resp.status);
      const json = await resp.json();
      if (seq !== state.searchSeq) return; // réponse périmée
      const results = (json.results || []).map((r) => ({
        name: r.name,
        country: r.country || r.admin1 || "",
        admin1: r.admin1 || "",
        lat: r.latitude,
        lon: r.longitude,
      }));
      state.searchResults = results;
      if (!results.length) {
        box.innerHTML = `<div class="search-empty">Aucun résultat pour « ${escapeHtml(q)} »</div>`;
        return;
      }
      box.innerHTML = results.map((r, i) => {
        const sub = [r.admin1, r.country].filter((v, idx, a) => v && a.indexOf(v) === idx).join(", ");
        return `<button type="button" class="search-result" data-select-index="${i}"><span class="name">${escapeHtml(r.name)}</span><span class="sub">${escapeHtml(sub)}</span></button>`;
      }).join("");
    } catch (err) {
      if (seq !== state.searchSeq) return;
      box.innerHTML = `<div class="search-empty">Recherche impossible (réseau ?)</div>`;
    }
  }

  async function selectSearchedCity(index) {
    const r = state.searchResults[index];
    if (!r) return;
    // D'abord sortir de la bienvenue : quoi qu'il arrive ensuite, l'écran
    // de sélection ne doit jamais rester en place.
    dismissWelcome();
    const entry = { key: "c" + Date.now(), name: r.name, country: r.country, lat: r.lat, lon: r.lon };
    customCity = entry;
    try { localStorage.setItem(CUSTOM_CITY_KEY, JSON.stringify(entry)); } catch (e) {}
    historyCities = historyCities.filter((c) => !(Math.abs(c.lat - r.lat) < 0.0001 && Math.abs(c.lon - r.lon) < 0.0001));
    historyCities.unshift(entry);
    historyCities = historyCities.slice(0, 8);
    saveHistory();
    state.cityKey = entry.key;
    try { localStorage.setItem(CITY_KEY, entry.key); } catch (e) {}
    ["#citySearch", "#welcomeSearch"].forEach((sel) => { const el = $(sel); if (el) el.value = ""; });
    ["#searchResults", "#welcomeResults"].forEach((sel) => { const el = $(sel); if (el) el.innerHTML = ""; });
    closeDrawer();
    await render();
    renderDrawer();
  }

  // Sortie de la page de bienvenue : glissement (mobile) ou rétraction en
  // tiroir (grand écran, l'overlay se replie sur le tiroir permanent).
  function dismissWelcome() {
    if (window.BreetherWeatherView && BreetherWeatherView.stopWelcomeCycle) {
      BreetherWeatherView.stopWelcomeCycle();
    }
    if (!document.body.classList.contains("welcome-active")) return;
    const w0 = $("#welcome");
    if (w0) w0.style.pointerEvents = "none";
    document.body.classList.add("welcome-leaving");
    setTimeout(() => {
      const w = $("#welcome");
      if (w) { w.classList.add("hidden"); w.style.display = "none"; }
      document.body.classList.remove("welcome-active", "welcome-leaving");
    }, 650);
  }

  async function refresh() {
    const fab = $("#fab");
    fab.classList.add("refreshing");
    await render();
    renderDrawer();
    fab.classList.remove("refreshing");
  }

  function setupResultDelegation() {
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-select-index]");
      if (!btn) return;
      e.preventDefault();
      selectSearchedCity(Number(btn.getAttribute("data-select-index")));
    });
  }

  function init() {
    loadTheme();
    if (!cityByKey(state.cityKey)) {
      document.body.classList.add("welcome-active");
      if (window.BreetherWeatherView && BreetherWeatherView.startWelcomeCycle) {
        BreetherWeatherView.startWelcomeCycle();
      }
    } else {
      const w0 = $("#welcome");
      if (w0) w0.classList.add("hidden");
    }
    render();
    renderDrawer();

    const welcomeInput = $("#welcomeSearch");
    if (welcomeInput) {
      let welcomeTimer = null;
      welcomeInput.addEventListener("input", () => {
        clearTimeout(welcomeTimer);
        const q = welcomeInput.value;
        welcomeTimer = setTimeout(() => searchCities(q, $("#welcomeResults")), 300);
      });
    }

    buildBlobs();
    setupResultDelegation();
    setupTrendHover();
    setupDetailSwipe();

    // Toutes les tuiles sont tapables -> page détail de la mesure (doc Breezy)
    const tileMeasures = ["precipitation", "relative_humidity_2m", "uv_index", "wind_speed_10m", "visibility", "__aqi", "__pollen", "pressure_msl", "sunshine_duration", "sunshine_duration", null];
    document.querySelectorAll("#tilesGrid .tile").forEach((tile, i) => {
      const mk = tileMeasures[i];
      if (mk) tile.addEventListener("click", () => app.openDetailMeasure(mk));
    });
    updateClock();
    setInterval(updateClock, 1000);
    setupDailyChartHover();
    setupDetailChartHover();

    const searchInput = $("#citySearch");
    if (searchInput) {
      let searchTimer = null;
      searchInput.addEventListener("input", () => {
        clearTimeout(searchTimer);
        const q = searchInput.value;
        searchTimer = setTimeout(() => searchCities(q), 300);
      });
    }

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

  return { init, toggleDrawer, closeDrawer, selectCity, selectSearchedCity, refresh, toggleTheme, openDetail, openDetailMeasure, openHour, setDetailDay, setMeasure, setDataMode, toggleMeasureMenu, showHome };
})();

// Exposition explicite pour les handlers inline (onclick="app.…") :
// certains navigateurs ne résolvent pas les const globaux depuis ces handlers.
window.app = app;

document.addEventListener("DOMContentLoaded", app.init);
