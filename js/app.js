/* ==========================================================================
   Breether — application météo complète (UI fidèle à Breezy Weather)
   Données réelles : Open-Meteo (API gratuite, sans clé)
   + fond dynamique météo (vrais dégradés du fork)
   ========================================================================== */

const app = (() => {
  // --- Internationalisation (FR/EN, défaut = langue du système) ----------
  const I18N = {
    fr: {
      brand_subtitle: "Un fork web de Breezy Weather", welcome_subtitle_prefix: "Un fork pour le web de", welcome_search_ph: "Chercher une ville",
      drawer_cities: "Villes", search_placeholder: "Rechercher une ville…",
      card_hourly: "Prévisions heure par heure", card_daily: "Prévisions quotidiennes", alert_title: "Alertes météo",
      tile_precip: "Précipitation", tile_humidity: "Humidité", tile_uv: "Indice UV", tile_wind: "Vent",
      tile_vis: "Visibilité", tile_aqi: "Qual. de l'air", tile_pollen: "Pollen", tile_pressure: "Pression",
      tile_sun: "Soleil", tile_moon: "Lune", tile_clock: "Heure locale", tile_webcam: "Webcam", webcam_unavailable: "Webcam indisponible", normale: "Normale", updated_min: "Mise à jour il y a {n} min", seg_cloud: "Couverture nuageuse", seg_sunshine: "Ensoleillement", bg_title: "Fond animé", bg_breezy: "Breezy (actuel)", bg_material: "Material (Frosty)", bg_none: "Aucun", bg_useweather: "Useweather", bg_atmoscene: "Atmoscene", units_title: "Unités", unit_temp: "Température", unit_wind: "Vent", unit_precip: "Précipitations", unit_pressure: "Pression", unit_hour: "Format de l'heure", locate_btn: "Ma position", locate_unavailable: "Position indisponible", locate_fallback: "Ma position", share_button: "Partager", share_card: "Carte météo du jour (image)", share_card_btn: "Partager", install_app: "Installer l'application", install_btn: "Installer", install_android: "Android", install_linux: "Linux", install_android_link: "Lien à définir", install_linux_name: "GNOMY Weather", install_linux_note: "Toujours en construction", install_github: "GitHub", arc_night: "Nuit", webcam_refresh: "Actualiser l'image", tiles_title: "Tuiles de l'accueil", tile_hide: "Masquer", tile_show: "Afficher", models_title: "Fourchette des modèles (ECMWF · GFS · ICON)", season_vs: "Saison : {d} vs normale 1991-2020",
      journee: "Journée", nuit: "Nuit", feels: "Ressenti", jour: "Jour",
      rafales: "Rafales :", quantite: "Quantité :", ecart: "Écart :",
      degree_day: "Degré-jour de chauffe", precip_prob_title: "Probabilité de précipitation",
      settings_title: "Paramètres", appearance: "Apparence", theme: "Thème", theme_light: "Clair",
      theme_dark: "Sombre", theme_system: "Système", language: "Langue", accent: "Couleur d'accentuation",
      github_label: "GitHub",
      menu_pin: "Épingler", menu_unpin: "Désépingler", menu_share: "Partager", menu_delete: "Supprimer", copied: "Copié ✓",
      cond_clear: "Ensoleillé", cond_partly: "Partiellement couvert", cond_cloudy: "Nuageux", cond_rain: "Pluie",
      cond_snow: "Neige", cond_thunder: "Orage", cond_fog: "Brouillard", cond_haze: "Brume", cond_wind: "Vent",
      day_yesterday: "Hier", day_today: "Auj.", day_tomorrow: "Dem.",
      real_temp_caption: "La température réelle.", feels_temp_caption: "La température ressentie.",
      unavailable_data: "Données indisponibles pour cette mesure.", loading_data: "Chargement des données horaires…",
      no_hourly: "Aucune donnée horaire pour ce jour.", total_today: "Total du jour",
      mt_temperature_2m: "Conditions", mt_wind_speed_10m: "Vent", mt___aqi: "Qualité de l'air", mt___pollen: "Pollen",
      mt_uv_index: "Indice UV", mt_precipitation: "Précipitation", mt_relative_humidity_2m: "Humidité",
      mt_pressure_msl: "Pression", mt_cloud_cover: "Couverture nuageuse", mt_visibility: "Visibilité",
      mt_sunshine_duration: "Soleil & lune",
      uv_faible: "Faible", uv_modere: "Modéré", uv_eleve: "Élevé", uv_tres_eleve: "Très élevé", uv_extreme: "Extrême",
      vis_bonne: "Bonne", vis_moderee: "Modérée", vis_faible: "Faible", vis_tres_faible: "Très faible",
      bf0: "Calme", bf1: "Très légère brise", bf2: "Légère brise", bf3: "Petite brise", bf4: "Jolie brise",
      bf5: "Bonne brise", bf6: "Vent frais", bf7: "Grand frais", bf8: "Coup de vent", bf9: "Fort coup de vent",
      bf10: "Tempête", bf11: "Violente tempête", bf12: "Ouragan",
    },
    en: {
      brand_subtitle: "A web fork of Breezy Weather", welcome_subtitle_prefix: "A web fork of", welcome_search_ph: "Search for a city",
      drawer_cities: "Cities", search_placeholder: "Search for a city…",
      card_hourly: "Hourly forecast", card_daily: "Daily forecast", alert_title: "Weather alerts",
      tile_precip: "Precipitation", tile_humidity: "Humidity", tile_uv: "UV index", tile_wind: "Wind",
      tile_vis: "Visibility", tile_aqi: "Air quality", tile_pollen: "Pollen", tile_pressure: "Pressure",
      tile_sun: "Sun", tile_moon: "Moon", tile_clock: "Local time", tile_webcam: "Webcam", webcam_unavailable: "Webcam unavailable", normale: "Normal", updated_min: "Updated {n} min ago", seg_cloud: "Cloud cover", seg_sunshine: "Sunshine", bg_title: "Animated background", bg_breezy: "Breezy (current)", bg_material: "Material (Frosty)", bg_none: "None", bg_useweather: "Useweather", bg_atmoscene: "Atmoscene", units_title: "Units", unit_temp: "Temperature", unit_wind: "Wind", unit_precip: "Precipitation", unit_pressure: "Pressure", unit_hour: "Time format", locate_btn: "My location", locate_unavailable: "Location unavailable", locate_fallback: "My location", share_button: "Share", share_card: "Today's weather card (image)", share_card_btn: "Share", install_app: "Install the app", install_btn: "Install", install_android: "Android", install_linux: "Linux", install_android_link: "Link to define", install_linux_name: "GNOMY Weather", install_linux_note: "Still under construction", install_github: "GitHub", arc_night: "Night", webcam_refresh: "Refresh image", tiles_title: "Home tiles", tile_hide: "Hide", tile_show: "Show", models_title: "Model spread (ECMWF · GFS · ICON)", season_vs: "Season: {d} vs 1991–2020 normal",
      journee: "Daytime", nuit: "Night", feels: "Feels like", jour: "Day",
      rafales: "Gusts:", quantite: "Amount:", ecart: "Difference:",
      degree_day: "Heating degree-day", precip_prob_title: "Precipitation probability",
      settings_title: "Settings", appearance: "Appearance", theme: "Theme", theme_light: "Light",
      theme_dark: "Dark", theme_system: "System", language: "Language", accent: "Accent color",
      github_label: "GitHub",
      menu_pin: "Pin", menu_unpin: "Unpin", menu_share: "Share", menu_delete: "Delete", copied: "Copied ✓",
      cond_clear: "Sunny", cond_partly: "Partly cloudy", cond_cloudy: "Cloudy", cond_rain: "Rain",
      cond_snow: "Snow", cond_thunder: "Thunderstorm", cond_fog: "Fog", cond_haze: "Haze", cond_wind: "Windy",
      day_yesterday: "Yesterday", day_today: "Today", day_tomorrow: "Tomorrow",
      real_temp_caption: "The actual temperature.", feels_temp_caption: "The feels-like temperature.",
      unavailable_data: "Data unavailable for this measure.", loading_data: "Loading hourly data…",
      no_hourly: "No hourly data for this day.", total_today: "Today's total",
      mt_temperature_2m: "Conditions", mt_wind_speed_10m: "Wind", mt___aqi: "Air quality", mt___pollen: "Pollen",
      mt_uv_index: "UV index", mt_precipitation: "Precipitation", mt_relative_humidity_2m: "Humidity",
      mt_pressure_msl: "Pressure", mt_cloud_cover: "Cloud cover", mt_visibility: "Visibility",
      mt_sunshine_duration: "Sun & moon",
      uv_faible: "Low", uv_modere: "Moderate", uv_eleve: "High", uv_tres_eleve: "Very high", uv_extreme: "Extreme",
      vis_bonne: "Good", vis_moderee: "Moderate", vis_faible: "Poor", vis_tres_faible: "Very poor",
      bf0: "Calm", bf1: "Light air", bf2: "Light breeze", bf3: "Gentle breeze", bf4: "Moderate breeze",
      bf5: "Fresh breeze", bf6: "Strong breeze", bf7: "Near gale", bf8: "Gale", bf9: "Strong gale",
      bf10: "Storm", bf11: "Violent storm", bf12: "Hurricane",
    },
    de: {
      brand_subtitle: "Ein Web-Fork von Breezy Weather", welcome_subtitle_prefix: "Ein Web-Fork von", welcome_search_ph: "Stadt suchen",
      drawer_cities: "Städte", search_placeholder: "Stadt suchen…",
      card_hourly: "Stündliche Vorhersage", card_daily: "Tägliche Vorhersage", alert_title: "Wetterwarnungen",
      tile_precip: "Niederschlag", tile_humidity: "Luftfeuchtigkeit", tile_uv: "UV-Index", tile_wind: "Wind",
      tile_vis: "Sichtbarkeit", tile_aqi: "Luftqualität", tile_pollen: "Pollen", tile_pressure: "Druck",
      tile_sun: "Sonne", tile_moon: "Mond", tile_clock: "Ortszeit", tile_webcam: "Webcam", webcam_unavailable: "Webcam nicht verfügbar",
      journee: "Tag", nuit: "Nacht", feels: "Gefühlt", jour: "Tag",
      rafales: "Böen:", quantite: "Menge:", ecart: "Abweichung:",
      degree_day: "Heizgradtage", precip_prob_title: "Niederschlagswahrscheinlichkeit",
      settings_title: "Einstellungen", appearance: "Erscheinungsbild", theme: "Design", theme_light: "Hell",
      theme_dark: "Dunkel", theme_system: "System", language: "Sprache", accent: "Akzentfarbe",
      github_label: "GitHub",
      menu_pin: "Anheften", menu_unpin: "Lösen", menu_share: "Teilen", menu_delete: "Löschen", copied: "Kopiert ✓",
      cond_clear: "Klar", cond_partly: "Teilweise bewölkt", cond_cloudy: "Bewölkt", cond_rain: "Regen",
      cond_snow: "Schnee", cond_thunder: "Gewitter", cond_fog: "Nebel", cond_haze: "Dunst", cond_wind: "Windig",
      day_yesterday: "Gestern", day_today: "Heute", day_tomorrow: "Morgen",
      real_temp_caption: "Die tatsächliche Temperatur.", feels_temp_caption: "Die gefühlte Temperatur.",
      unavailable_data: "Daten für diese Messgröße nicht verfügbar.", loading_data: "Stündliche Daten werden geladen…",
      no_hourly: "Keine Stundendaten für diesen Tag.", total_today: "Tagessumme",
      mt_temperature_2m: "Bedingungen", mt_wind_speed_10m: "Wind", mt___aqi: "Luftqualität", mt___pollen: "Pollen",
      mt_uv_index: "UV-Index", mt_precipitation: "Niederschlag", mt_relative_humidity_2m: "Luftfeuchtigkeit",
      mt_pressure_msl: "Druck", mt_cloud_cover: "Bewölkung", mt_visibility: "Sichtbarkeit",
      mt_sunshine_duration: "Sonne & Mond",
      uv_faible: "Niedrig", uv_modere: "Mäßig", uv_eleve: "Hoch", uv_tres_eleve: "Sehr hoch", uv_extreme: "Extrem",
      vis_bonne: "Gut", vis_moderee: "Mäßig", vis_faible: "Schlecht", vis_tres_faible: "Sehr schlecht",
      bf0: "Calme", bf1: "Leichter Zug", bf2: "Leichte Brise", bf3: "Schwache Brise", bf4: "Mäßige Brise",
      bf5: "Frische Brise", bf6: "Starker Wind", bf7: "Steifer Wind", bf8: "Sturm", bf9: "Schwerer Sturm",
      bf10: "Sturm", bf11: "Schwerer Sturm", bf12: "Hurrikan",
    },
    es: {
      brand_subtitle: "Un fork web de Breezy Weather", welcome_subtitle_prefix: "Un fork web de", welcome_search_ph: "Buscar una ciudad",
      drawer_cities: "Ciudades", search_placeholder: "Buscar una ciudad…",
      card_hourly: "Previsión por hora", card_daily: "Previsión diaria", alert_title: "Alertas meteorológicas",
      tile_precip: "Precipitación", tile_humidity: "Humedad", tile_uv: "Índice UV", tile_wind: "Viento",
      tile_vis: "Visibilidad", tile_aqi: "Calidad del aire", tile_pollen: "Polen", tile_pressure: "Presión",
      tile_sun: "Sol", tile_moon: "Luna", tile_clock: "Hora local", tile_webcam: "Webcam", webcam_unavailable: "Webcam no disponible",
      journee: "Día", nuit: "Noche", feels: "Sensación", jour: "Día",
      rafales: "Ráfagas:", quantite: "Cantidad:", ecart: "Desviación:",
      degree_day: "Días de calefacción", precip_prob_title: "Probabilidad de precipitación",
      settings_title: "Ajustes", appearance: "Apariencia", theme: "Tema", theme_light: "Claro",
      theme_dark: "Oscuro", theme_system: "Sistema", language: "Idioma", accent: "Color de acento",
      github_label: "GitHub",
      menu_pin: "Fijar", menu_unpin: "Desfijar", menu_share: "Compartir", menu_delete: "Eliminar", copied: "Copiado ✓",
      cond_clear: "Despejado", cond_partly: "Parcialmente nublado", cond_cloudy: "Nublado", cond_rain: "Lluvia",
      cond_snow: "Nieve", cond_thunder: "Tormenta", cond_fog: "Niebla", cond_haze: "Bruma", cond_wind: "Ventoso",
      day_yesterday: "Ayer", day_today: "Hoy", day_tomorrow: "Mañana",
      real_temp_caption: "La temperatura real.", feels_temp_caption: "La temperatura percibida.",
      unavailable_data: "Datos no disponibles para esta medida.", loading_data: "Cargando datos horarios…",
      no_hourly: "Sin datos horarios para este día.", total_today: "Total del día",
      mt_temperature_2m: "Condiciones", mt_wind_speed_10m: "Viento", mt___aqi: "Calidad del aire", mt___pollen: "Polen",
      mt_uv_index: "Índice UV", mt_precipitation: "Precipitación", mt_relative_humidity_2m: "Humedad",
      mt_pressure_msl: "Presión", mt_cloud_cover: "Nubosidad", mt_visibility: "Visibilidad",
      mt_sunshine_duration: "Sol y luna",
      uv_faible: "Bajo", uv_modere: "Moderado", uv_eleve: "Alto", uv_tres_eleve: "Muy alto", uv_extreme: "Extremo",
      vis_bonne: "Buena", vis_moderee: "Moderada", vis_faible: "Mala", vis_tres_faible: "Muy mala",
      bf0: "Calma", bf1: "Ventolina", bf2: "Brisa ligera", bf3: "Brisa suave", bf4: "Brisa moderada",
      bf5: "Brisa fresca", bf6: "Brisa fuerte", bf7: "Viento fuerte", bf8: "Temporal", bf9: "Temporal fuerte",
      bf10: "Tormenta", bf11: "Tormenta violenta", bf12: "Huracán",
    },
    it: {
      brand_subtitle: "Un fork web di Breezy Weather", welcome_subtitle_prefix: "Un fork web di", welcome_search_ph: "Cerca una città",
      drawer_cities: "Città", search_placeholder: "Cerca una città…",
      card_hourly: "Previsioni orarie", card_daily: "Previsioni giornaliere", alert_title: "Allerte meteo",
      tile_precip: "Precipitazioni", tile_humidity: "Umidità", tile_uv: "Indice UV", tile_wind: "Vento",
      tile_vis: "Visibilità", tile_aqi: "Qualità dell'aria", tile_pollen: "Polline", tile_pressure: "Pressione",
      tile_sun: "Sole", tile_moon: "Luna", tile_clock: "Ora locale", tile_webcam: "Webcam", webcam_unavailable: "Webcam non disponibile",
      journee: "Giorno", nuit: "Notte", feels: "Percepita", jour: "Giorno",
      rafales: "Raffiche:", quantite: "Quantità:", ecart: "Scarto:",
      degree_day: "Gradi giorno di riscaldamento", precip_prob_title: "Probabilità di precipitazione",
      settings_title: "Impostazioni", appearance: "Aspetto", theme: "Tema", theme_light: "Chiaro",
      theme_dark: "Scuro", theme_system: "Sistema", language: "Lingua", accent: "Colore di accento",
      github_label: "GitHub",
      menu_pin: "Fissa", menu_unpin: "Sblocca", menu_share: "Condividi", menu_delete: "Elimina", copied: "Copiato ✓",
      cond_clear: "Sereno", cond_partly: "Parzialmente nuvoloso", cond_cloudy: "Nuvoloso", cond_rain: "Pioggia",
      cond_snow: "Neve", cond_thunder: "Temporale", cond_fog: "Nebbia", cond_haze: "Foschia", cond_wind: "Ventoso",
      day_yesterday: "Ieri", day_today: "Oggi", day_tomorrow: "Domani",
      real_temp_caption: "La temperatura reale.", feels_temp_caption: "La temperatura percepita.",
      unavailable_data: "Dati non disponibili per questa misura.", loading_data: "Caricamento dei dati orari…",
      no_hourly: "Nessun dato orario per questo giorno.", total_today: "Totale giornaliero",
      mt_temperature_2m: "Condizioni", mt_wind_speed_10m: "Vento", mt___aqi: "Qualità dell'aria", mt___pollen: "Polline",
      mt_uv_index: "Indice UV", mt_precipitation: "Precipitazioni", mt_relative_humidity_2m: "Umidità",
      mt_pressure_msl: "Pressione", mt_cloud_cover: "Copertura nuvolosa", mt_visibility: "Visibilità",
      mt_sunshine_duration: "Sole e luna",
      uv_faible: "Basso", uv_modere: "Moderato", uv_eleve: "Alto", uv_tres_eleve: "Molto alto", uv_extreme: "Estremo",
      vis_bonne: "Buona", vis_moderee: "Moderata", vis_faible: "Scarsa", vis_tres_faible: "Molto scarsa",
      bf0: "Calma", bf1: "Brezza leggera", bf2: "Breze", bf3: "Breze leggere", bf4: "Breze moderate",
      bf5: "Breze fresche", bf6: "Vento forte", bf7: "Vento teso", bf8: "Tempesta", bf9: "Tempesta forte",
      bf10: "Tempesta", bf11: "Tempesta violenta", bf12: "Uragano",
    },
    pt: {
      brand_subtitle: "Um fork web do Breezy Weather", welcome_subtitle_prefix: "Um fork web do", welcome_search_ph: "Procurar uma cidade",
      drawer_cities: "Cidades", search_placeholder: "Procurar uma cidade…",
      card_hourly: "Previsão por hora", card_daily: "Previsão diária", alert_title: "Alertas meteorológicos",
      tile_precip: "Precipitação", tile_humidity: "Humidade", tile_uv: "Índice UV", tile_wind: "Vento",
      tile_vis: "Visibilidade", tile_aqi: "Qualidade do ar", tile_pollen: "Pólen", tile_pressure: "Pressão",
      tile_sun: "Sol", tile_moon: "Lua", tile_clock: "Hora local", tile_webcam: "Webcam", webcam_unavailable: "Webcam indisponível",
      journee: "Dia", nuit: "Noite", feels: "Sensação", jour: "Dia",
      rafales: "Rajadas:", quantite: "Quantidade:", ecart: "Desvio:",
      degree_day: "Graus-dia de aquecimento", precip_prob_title: "Probabilidade de precipitação",
      settings_title: "Definições", appearance: "Aparência", theme: "Tema", theme_light: "Claro",
      theme_dark: "Escuro", theme_system: "Sistema", language: "Idioma", accent: "Cor de destaque",
      github_label: "GitHub",
      menu_pin: "Fixar", menu_unpin: "Desafixar", menu_share: "Partilhar", menu_delete: "Eliminar", copied: "Copiado ✓",
      cond_clear: "Limpo", cond_partly: "Parcialmente nublado", cond_cloudy: "Nublado", cond_rain: "Chuva",
      cond_snow: "Neve", cond_thunder: "Tempestade", cond_fog: "Nevoeiro", cond_haze: "Nevoeiro leve", cond_wind: "Ventoso",
      day_yesterday: "Ontem", day_today: "Hoje", day_tomorrow: "Amanhã",
      real_temp_caption: "A temperatura real.", feels_temp_caption: "A temperatura sentida.",
      unavailable_data: "Dados indisponíveis para esta medida.", loading_data: "A carregar dados horários…",
      no_hourly: "Sem dados horários para este dia.", total_today: "Total do dia",
      mt_temperature_2m: "Condições", mt_wind_speed_10m: "Vento", mt___aqi: "Qualidade do ar", mt___pollen: "Pólen",
      mt_uv_index: "Índice UV", mt_precipitation: "Precipitação", mt_relative_humidity_2m: "Humidade",
      mt_pressure_msl: "Pressão", mt_cloud_cover: "Cobertura de nuvens", mt_visibility: "Visibilidade",
      mt_sunshine_duration: "Sol e lua",
      uv_faible: "Baixo", uv_modere: "Moderado", uv_eleve: "Elevado", uv_tres_eleve: "Muito elevado", uv_extreme: "Extremo",
      vis_bonne: "Boa", vis_moderee: "Moderada", vis_faible: "Fraca", vis_tres_faible: "Muito fraca",
      bf0: "Calmo", bf1: "Aragem", bf2: "Brisa leve", bf3: "Brisa fraca", bf4: "Brisa moderada",
      bf5: "Brisa fresca", bf6: "Brisa forte", bf7: "Vento forte", bf8: "Vendaval", bf9: "Vendaval forte",
      bf10: "Tempestade", bf11: "Tempestade violenta", bf12: "Furacão",
    },
  };

  let langMode = "system";
  let lang = "fr";
  function loc() {
    return { fr: "fr-FR", de: "de-DE", es: "es-ES", it: "it-IT", pt: "pt-PT" }[lang] || "en-US";
  }
  function t(key) { return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || I18N.fr[key] || key; }
  const LANGS = ["fr", "en", "de", "es", "it", "pt"];
  function resolveLang() {
    if (LANGS.includes(langMode)) return langMode;
    const l = String(navigator.language || "fr").toLowerCase().split("-")[0];
    return LANGS.includes(l) ? l : "en";
  }
  function applyI18n() {
    document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.getAttribute("data-i18n")); });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.getAttribute("data-i18n-ph")); });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.getAttribute("data-i18n-aria"))); });
    document.documentElement.lang = lang;
  }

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
    return t("cond_" + cond) !== "cond_" + cond ? t("cond_" + cond) : t("cond_cloudy");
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
    return d.toLocaleDateString(loc(), { weekday: "short" });
  }

  function fmtDateLong(d) {
    return d.toLocaleDateString(loc(), { weekday: "long", day: "numeric", month: "long" });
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
  let pinnedKey = null;
  try { pinnedKey = localStorage.getItem("breether-pinned") || null; } catch (e) {}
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

  const THEME_MODE_KEY = "breether-theme-mode";
  const LANG_KEY = "breether-lang";
  const ACCENT_KEY = "breether-accent";
  const UNITS_KEY = "breether-units";
  let units = { temp: "c", wind: "kmh", precip: "mm", pressure: "hpa", hour: "24" };
  function windUnitLabel() { return units.wind === "ms" ? "m/s" : units.wind === "mph" ? "mph" : "km/h"; }
  function precipUnitLabel() { return units.precip === "in" ? "in" : "mm"; }
  function tempUnitLabel() { return units.temp === "f" ? "°F" : "°C"; }
  function fmtPressure(hpa) {
    if (hpa == null || !isFinite(hpa)) return "--";
    return units.pressure === "inhg" ? (hpa * 0.02953).toFixed(2) + " inHg" : Math.round(hpa) + " hPa";
  }
  function fmtVisibility(m) {
    if (m == null || !isFinite(m)) return "--";
    if (units.wind === "mph") return (m / 1609.34).toFixed(1).replace(".", ",") + " mi";
    return Math.round(m / 1000) + " km";
  }
  function fmtHourLabel(h) {
    const hh = ((Math.round(h) % 24) + 24) % 24;
    if (units.hour === "12") {
      const h12 = ((hh + 11) % 12) + 1;
      return `${h12} ${hh < 12 ? "AM" : "PM"}`;
    }
    return String(hh).padStart(2, "0") + ":00";
  }
  function fmtTimeHM(hm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hm || ""));
    if (!m) return hm || "--:--";
    const h = Number(m[1]);
    if (units.hour === "12") {
      const h12 = ((h + 11) % 12) + 1;
      return `${h12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
    }
    return `${String(h).padStart(2, "0")}:${m[2]}`;
  }
  // Unités demandées à Open-Meteo (la pression n'y est pas convertible : voir fmtPressure)
  function unitsQueryParams() {
    let q = "";
    if (units.temp === "f") q += "&temperature_unit=fahrenheit";
    if (units.wind === "ms") q += "&wind_speed_unit=ms";
    else if (units.wind === "mph") q += "&wind_speed_unit=mph";
    if (units.precip === "in") q += "&precipitation_unit=inch";
    return q;
  }
  function saveUnits() { try { localStorage.setItem(UNITS_KEY, JSON.stringify(units)); } catch (e) {} }
  let deferredInstallPrompt = null;

  // --- Décoration de Noël : obligatoire du 14 au 28 décembre --------------
  function applyXmas() {
    const now = new Date();
    const inWindow = (now.getMonth() === 11 && now.getDate() >= 14) || (now.getMonth() === 0 && now.getDate() <= 28);
    document.body.classList.toggle("xmas", inWindow);
  }

  // --- Tuiles personnalisables : ordre + visibilité persistés -------------
  const TILE_DEFS = [
    { key: "precip", labelKey: "tile_precip", measure: "precipitation" },
    { key: "humidity", labelKey: "tile_humidity", measure: "relative_humidity_2m" },
    { key: "uv", labelKey: "tile_uv", measure: "uv_index" },
    { key: "wind", labelKey: "tile_wind", measure: "wind_speed_10m" },
    { key: "visibility", labelKey: "tile_vis", measure: "visibility" },
    { key: "aqi", labelKey: "tile_aqi", measure: "__aqi" },
    { key: "pollen", labelKey: "tile_pollen", measure: "__pollen" },
    { key: "pressure", labelKey: "tile_pressure", measure: "pressure_msl" },
    { key: "sun", labelKey: "tile_sun", measure: "sunshine_duration" },
    { key: "moon", labelKey: "tile_moon", measure: "sunshine_duration" },
    { key: "clock", labelKey: "tile_clock", measure: null },
    { key: "webcam", labelKey: "tile_webcam", measure: null },
  ];
  const TILE_KEYS = TILE_DEFS.map((d) => d.key);
  let tilesLayout = { order: TILE_KEYS.slice(), hidden: [] };
  function saveTilesLayout() { try { localStorage.setItem("breether-tiles", JSON.stringify(tilesLayout)); } catch (e) {} }
  function loadTilesLayout() {
    try {
      const raw = JSON.parse(localStorage.getItem("breether-tiles") || "null");
      if (raw && Array.isArray(raw.order)) {
        const clean = raw.order.filter((k) => TILE_KEYS.includes(k));
        TILE_KEYS.forEach((k) => { if (!clean.includes(k)) clean.push(k); });
        tilesLayout.order = clean;
      }
      if (raw && Array.isArray(raw.hidden)) tilesLayout.hidden = raw.hidden.filter((k) => TILE_KEYS.includes(k));
    } catch (e) {}
  }
  function applyTilesLayout() {
    const grid = $("#tilesGrid");
    if (!grid) return;
    const byKey = {};
    grid.querySelectorAll("[data-tile]").forEach((el) => { byKey[el.dataset.tile] = el; });
    tilesLayout.order.forEach((k) => { if (byKey[k]) grid.appendChild(byKey[k]); });
    grid.querySelectorAll("[data-tile]").forEach((el) => {
      el.classList.toggle("tile-hidden", tilesLayout.hidden.includes(el.dataset.tile));
    });
  }
  function renderTilesSettings() {
    const box = $("#tilesSettingsList");
    if (!box) return;
    box.innerHTML = tilesLayout.order.map((k, i) => {
      const def = TILE_DEFS.find((d) => d.key === k);
      const hidden = tilesLayout.hidden.includes(k);
      const grip = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="6" r="1.7"/><circle cx="15" cy="6" r="1.7"/><circle cx="9" cy="12" r="1.7"/><circle cx="15" cy="12" r="1.7"/><circle cx="9" cy="18" r="1.7"/><circle cx="15" cy="18" r="1.7"/></svg>`;
      const eyeOpen = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/></svg>`;
      const eyeClosed = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><line x1="4" y1="4" x2="20" y2="20" stroke-linecap="round"/></svg>`;
      return `<div class="tile-card${hidden ? " is-hidden" : ""}" data-tile-row="${k}">
        <div class="tile-card-head">
          <span class="tile-card-grip" data-tile-grip role="button" tabindex="0" aria-label="Déplacer">${grip}</span>
          <span class="tile-card-name">${t(def.labelKey)}</span>
          <button type="button" class="tile-mini-btn tile-eye-btn" data-tile-toggle aria-pressed="${hidden}" aria-label="${hidden ? t("tile_show") : t("tile_hide")}">${hidden ? eyeClosed : eyeOpen}</button>
        </div>
      </div>`;
    }).join("");
  }

  // --- Boussole de vent interactive ---------------------------------------
  const CARDINALS16 = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"];
  let windDirBase = null;
  let windRestoreTimer = null;
  function setWindArrow(deg) {
    const arrow = $("#windArrow");
    if (arrow) arrow.setAttribute("transform", `rotate(${deg} 50 50)`);
    const label = $("#windDirLabel");
    if (label) label.textContent = `${CARDINALS16[Math.round(deg / 22.5) % 16]} · ${Math.round(deg)}°`;
  }
  function setupWindCompass() {
    const comp = $("#windCompass");
    if (!comp) return;
    let scrubbing = false;
    const scrub = (e) => {
      const r = comp.getBoundingClientRect();
      if (!r.width) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
      scrubbing = true;
      if (windRestoreTimer) { clearTimeout(windRestoreTimer); windRestoreTimer = null; }
      setWindArrow(deg);
    };
    comp.addEventListener("pointerdown", (e) => { try { comp.setPointerCapture(e.pointerId); } catch (err) {} scrub(e); });
    comp.addEventListener("pointermove", (e) => { if (scrubbing) scrub(e); });
    const release = () => {
      if (!scrubbing) return;
      scrubbing = false;
      windRestoreTimer = setTimeout(() => { if (windDirBase != null) setWindArrow(windDirBase); }, 2500);
    };
    comp.addEventListener("pointerup", release);
    comp.addEventListener("pointercancel", release);
    // Le glisser sur la boussole ne doit pas ouvrir le détail de la mesure vent.
    comp.addEventListener("click", (e) => e.stopPropagation(), true);
  }

  // --- PM2,5 / PM10 (tuile qualité de l'air) --------------------------------
  const pmCache = {};
  async function loadPmValues(city) {
    if (!city) return;
    const key = `${Number(city.lat).toFixed(2)},${Number(city.lon).toFixed(2)}`;
    const hit = pmCache[key];
    const apply = (pm25, pm10) => {
      const el = $("#tilePmSub");
      if (el && isFinite(pm25) && isFinite(pm10)) {
        el.textContent = `PM2,5 ${Math.round(pm25)} · PM10 ${Math.round(pm10)} µg/m³`;
      }
    };
    if (hit && Date.now() - hit.at < 10 * 60 * 1000) { apply(hit.pm25, hit.pm10); return; }
    try {
      const resp = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${encodeURIComponent(city.lat)}&longitude=${encodeURIComponent(city.lon)}&current=pm2_5,pm10`);
      if (!resp.ok) return;
      const json = await resp.json();
      const pm25 = json.current?.pm2_5, pm10 = json.current?.pm10;
      pmCache[key] = { at: Date.now(), pm25, pm10 };
      const cur = cityByKey(state.cityKey);
      if (cur && cur.lat === city.lat && cur.lon === city.lon) apply(pm25, pm10);
    } catch (e) {}
  }
  let themeMode = "system";

  function applyThemeMode() {
    const dark = themeMode === "dark" || (themeMode === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
  }

  const ACCENTS = [
    { n: "Bleu", en: "Blue", v: "#205DAF" }, { n: "Turquoise", en: "Teal", v: "#00677E" },
    { n: "Vert", en: "Green", v: "#2E7D32" }, { n: "Orange", en: "Orange", v: "#E65100" },
    { n: "Violet", en: "Purple", v: "#6A1B9A" }, { n: "Rose", en: "Pink", v: "#AD1457" },
    { n: "Marron", en: "Brown", v: "#5D4037" }, { n: "Ardoise", en: "Slate", v: "#455A64" },
  ];

  function applyAccent(hex, save) {
    const root = document.documentElement.style;
    root.setProperty("--bw-primary", hex);
    const n = parseInt(hex.slice(1), 16);
    const lum = (0.299 * (n >> 16 & 255) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) / 255;
    root.setProperty("--bw-onPrimary", lum > 0.62 ? "#10202B" : "#FFFFFF");
    if (save) { try { localStorage.setItem(ACCENT_KEY, hex); } catch (e) {} }
  }

  function loadSettings() {
    try { themeMode = localStorage.getItem(THEME_MODE_KEY) || localStorage.getItem(THEME_KEY) || "system"; } catch (e) { themeMode = "system"; }
    if (themeMode !== "light" && themeMode !== "dark" && themeMode !== "system") themeMode = "system";
    try { langMode = localStorage.getItem(LANG_KEY) || "system"; } catch (e) { langMode = "system"; }
    if (langMode !== "system" && !LANGS.includes(langMode)) langMode = "system";
    lang = resolveLang();
    loadTilesLayout();
    applyXmas();
    try {
      const u = JSON.parse(localStorage.getItem(UNITS_KEY) || "null");
      if (u && typeof u === "object") {
        if (["c", "f"].includes(u.temp)) units.temp = u.temp;
        if (["kmh", "ms", "mph"].includes(u.wind)) units.wind = u.wind;
        if (["mm", "in"].includes(u.precip)) units.precip = u.precip;
        if (["hpa", "inhg"].includes(u.pressure)) units.pressure = u.pressure;
        if (["24", "12"].includes(u.hour)) units.hour = u.hour;
      }
    } catch (e) {}
    applyThemeMode();
    try {
      const acc = localStorage.getItem(ACCENT_KEY);
      if (acc) applyAccent(acc, false);
    } catch (e) {}
    try {
      const bgm = localStorage.getItem("breether-bg-mode") || "breezy";
      if (typeof BreetherWeatherView !== "undefined" && BreetherWeatherView.setBgMode) {
        BreetherWeatherView.setBgMode(bgm);
      }
      const bgSel = $("#bgSelect");
      if (bgSel) bgSel.value = bgm;
    } catch (e) {}
    try {
      window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (themeMode === "system") applyThemeMode(); });
    } catch (e) {}
  }

  function renderSettingsState() {
    document.querySelectorAll("#themeSeg button").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-theme-mode") === themeMode);
    });
    const langSel = $("#langSelect");
    if (langSel) langSel.value = langMode;
    document.querySelectorAll("[data-unit-group]").forEach((g) => {
      const key = g.dataset.unitGroup;
      g.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.unitValue === units[key]));
    });
    const cur = (document.documentElement.style.getPropertyValue("--bw-primary") || "#205DAF").trim();
    document.querySelectorAll(".accent-swatch").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-accent").toLowerCase() === cur.toLowerCase());
    });
    renderTilesSettings();
  }

  function setupSettings() {
    const sw = $("#accentSwatches");
    if (sw && !sw.children.length) {
      sw.innerHTML = ACCENTS.map((a) =>
        `<button type="button" class="accent-swatch" data-accent="${a.v}" style="background:${a.v}" aria-label="${a.n}" title="${a.n}"></button>`).join("");
    }
    $("#themeSeg")?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-theme-mode]");
      if (!b) return;
      themeMode = b.getAttribute("data-theme-mode");
      try { localStorage.setItem(THEME_MODE_KEY, themeMode); } catch (err) {}
      applyThemeMode();
      renderSettingsState();
    });
    $("#langSelect")?.addEventListener("change", (e) => {
      langMode = e.target.value;
      try { localStorage.setItem(LANG_KEY, langMode); } catch (err) {}
      lang = resolveLang();
      applyI18n();
      renderSettingsState();
      if (state.data) {
        renderHome(state.data);
        if (state.view === "detail") renderDetail();
      }
      renderDrawer();
    });
    $("#bgSelect")?.addEventListener("change", (e) => {
      const mode = e.target.value;
      try { localStorage.setItem("breether-bg-mode", mode); } catch (err) {}
      if (typeof BreetherWeatherView !== "undefined" && BreetherWeatherView.setBgMode) {
        BreetherWeatherView.setBgMode(mode);
      }
    });
    // Puces de fond animé
    $("#tilesSettingsList")?.addEventListener("click", (e) => {
      const pill = e.target.closest(".bg-pill");
      if (!pill) return;
      document.querySelectorAll(".bg-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      const mode = pill.dataset.bg;
      try { localStorage.setItem("breether-bg-mode", mode); } catch (err) {}
      if (typeof BreetherWeatherView !== "undefined" && BreetherWeatherView.setBgMode) {
        BreetherWeatherView.setBgMode(mode);
      }
    });
    // Unités (cartes segmentées) : les valeurs viennent de l'API (sauf
    // pression, convertie à l'affichage) — on recharge les données affichées.
    document.querySelector(".units-cards")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-unit-value]");
      if (!btn) return;
      const group = btn.closest("[data-unit-group]");
      const key = group?.dataset.unitGroup;
      if (!key || units[key] === btn.dataset.unitValue) return;
      units[key] = btn.dataset.unitValue;
      saveUnits();
      renderSettingsState();
      if (state.data) { state.data.hourlyFull = null; state.data.modelsDaily = null; detailFetchPromise = null; }
      updateClock();
      await render();
      renderDrawer();
      if (state.view === "detail" && state.data) {
        await ensureDetailData();
        renderDetail();
      }
    });
    $("#shareCardBtn")?.addEventListener("click", () => shareWeatherCard());
    // Tuiles personnalisables : visibilité par l'œil, ordre par la poignée.
    $("#tilesSettingsList")?.addEventListener("click", (e) => {
      const toggleBtn = e.target.closest("[data-tile-toggle]");
      if (!toggleBtn) return;
      const row = toggleBtn.closest("[data-tile-row]");
      if (!row) return;
      const key = row.dataset.tileRow;
      const h = tilesLayout.hidden.indexOf(key);
      if (h >= 0) tilesLayout.hidden.splice(h, 1); else tilesLayout.hidden.push(key);
      saveTilesLayout();
      applyTilesLayout();
      renderTilesSettings();
    });
    // Déplacement des cartes-tuiles par la poignée (souris + tactile),
    // et au clavier (↑/↓ quand la poignée a le focus).
    const tilesBox = $("#tilesSettingsList");
    if (tilesBox) {
      let dragState = null;
      const commitTileOrder = () => {
        tilesLayout.order = [...tilesBox.querySelectorAll("[data-tile-row]")].map((el) => el.dataset.tileRow);
        saveTilesLayout();
        applyTilesLayout();
        renderTilesSettings();
      };
      tilesBox.addEventListener("pointerdown", (e) => {
        const grip = e.target.closest("[data-tile-grip]");
        const card = grip ? grip.closest("[data-tile-row]") : null;
        if (!grip || !card) return;
        e.preventDefault();
        dragState = { card, startX: e.clientX, startY: e.clientY, moved: false };
        card.classList.add("dragging");
        try { grip.setPointerCapture(e.pointerId); } catch (err) {}
      });
      tilesBox.addEventListener("pointermove", (e) => {
        if (!dragState) return;
        dragState.moved = true;
        const dx = e.clientX - dragState.startX;
        const dy = e.clientY - dragState.startY;
        dragState.card.style.transform = `translate(${dx}px, ${dy}px)`;
        // La carte glissée suit le pointeur : chercher la première AUTRE carte
        // sous le pointeur dans la pile des éléments touchés.
        let target = null;
        for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
          const c = el && el.closest ? el.closest("[data-tile-row]") : null;
          if (c && c !== dragState.card) { target = c; break; }
        }
        if (!target || !tilesBox.contains(target)) return;
        const rect = target.getBoundingClientRect();
        const visualTop = dragState.card.getBoundingClientRect().top;
        if (e.clientY > rect.top + rect.height / 2) tilesBox.insertBefore(dragState.card, target.nextSibling);
        else tilesBox.insertBefore(dragState.card, target);
        const layoutTop = dragState.card.getBoundingClientRect().top - dy;
        const newDy = visualTop - layoutTop;
        dragState.card.style.transform = `translate(${dx}px, ${newDy}px)`;
        dragState.startY = e.clientY - newDy;
      });
      const endDrag = () => {
        if (!dragState) return;
        const wasMoved = dragState.moved;
        dragState.card.classList.remove("dragging");
        dragState.card.style.transform = "";
        dragState = null;
        if (wasMoved) commitTileOrder();
      };
      tilesBox.addEventListener("pointerup", endDrag);
      tilesBox.addEventListener("pointercancel", endDrag);
      tilesBox.addEventListener("keydown", (e) => {
        if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
        const grip = e.target.closest("[data-tile-grip]");
        const card = grip ? grip.closest("[data-tile-row]") : null;
        if (!card) return;
        e.preventDefault();
        const sib = e.key === "ArrowUp" ? card.previousElementSibling : card.nextElementSibling;
        if (!sib) return;
        if (e.key === "ArrowUp") tilesBox.insertBefore(card, sib);
        else tilesBox.insertBefore(card, sib.nextSibling);
        commitTileOrder();
        tilesBox.querySelector(`[data-tile-row="${card.dataset.tileRow}"] [data-tile-grip]`)?.focus();
      });
    }
    $("#installAppBtn")?.addEventListener("click", async () => {
      const menu = $("#installDropdownMenu");
      if (menu && !menu.hidden) {
        menu.hidden = true;
        return;
      }
      if (deferredInstallPrompt) {
        deferredInstallPrompt.prompt();
        const { outcome } = await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        const result = $("#installResult");
        if (result) {
          result.hidden = false;
          result.innerHTML = outcome === "accepted"
            ? `<div style="color:var(--bw-primary);font-weight:600;">${t("install_installed")}</div>`
            : `<div style="color:var(--bw-onSurfaceVariant);">Installation annulée</div>`;
        }
        const row = $("#installRow");
        if (row) row.hidden = true;
      } else {
        const menu = $("#installDropdownMenu");
        if (menu) menu.hidden = !menu.hidden;
        $("#installDropdownMenu")?.addEventListener("click", (e) => {
          const btn = e.target.closest("[data-install-target]");
          if (!btn) return;
          const target = btn.dataset.installTarget;
          const result = $("#installResult");
          const menu2 = $("#installDropdownMenu");
          if (menu2) menu2.hidden = true;
          if (result) {
            result.hidden = false;
            if (target === "android") {
              result.innerHTML = `<div style="color:var(--bw-onSurfaceVariant);font-size:13px;line-height:1.4;"><span style="font-weight:600;">${t("install_android_label")}</span><br>${t("install_android_link")}</div>`;
            } else if (target === "linux") {
              result.innerHTML = `
                <div style="display:flex;align-items:center;gap:10px;">
                  <div style="flex-shrink:0;">
                    <img src="https://github.com/mountain-cairn/gnomy-weather.png" width="28" height="28" alt="GNOMY Weather" style="border-radius:6px;" onerror="this.style.display='none';this.style.background='var(--bw-surfaceVariant)';this.style.width='28px';this.style.height='28px';this.style.display='flex';this.style.alignItems='center';this.style.justifyContent='center';this.style.fontSize='14px';this.style.color='var(--bw-onSurfaceVariant)';this.innerText='G'">
                  </div>
                  <div style="flex:1;">
                    <div style="font-weight:600;color:var(--bw-onSurface);">${t("install_linux_name")}</div>
                    <div style="font-size:12px;color:var(--bw-onSurfaceVariant);margin-top:2px;">${t("install_linux_note")}</div>
                  </div>
                </div>
                <a href="https://github.com/mountain-cairn/gnomy-weather" target="_blank" rel="noopener" style="color:var(--bw-primary);text-decoration:underline;font-size:13px;margin-top:8px;display:block;">${t("install_github")}</a>
              `;
            }
          }
        });
      }
    });
    sw?.addEventListener("click", (e) => {
      const b = e.target.closest("[data-accent]");
      if (!b) return;
      applyAccent(b.getAttribute("data-accent"), true);
      renderSettingsState();
    });
    $("#settingsBtn")?.addEventListener("click", () => {
      // Sous-tiroir par-dessus le principal (qui reste ouvert dessous,
      // y compris sur petit écran : le retour y ramène directement)
      renderSettingsState();
      $("#settingsDrawer")?.classList.add("open");
    });
    $("#settingsClose")?.addEventListener("click", () => {
      $("#settingsDrawer")?.classList.remove("open");
    });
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
    const arr = historyCities.slice();
    if (pinnedKey) {
      const i = arr.findIndex((c) => c.key === pinnedKey);
      if (i > 0) { const [p] = arr.splice(i, 1); arr.unshift(p); }
    }
    return arr;
  }

  function pinIconSvg() {
    return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3a1 1 0 0 1 1 1v5.2l2.3 2.3c.44.44.15 1.2-.5 1.2H15v8a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-8H5.2c-.65 0-.94-.76-.5-1.2L7 9.2V4a1 1 0 0 1 1-1h8z" fill="currentColor"/></svg>`;
  }

  function shareIconSvg() {
    return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" fill="currentColor"/></svg>`;
  }

  function trashIconSvg() {
    return `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" fill="currentColor"/></svg>`;
  }

  function dotsIconSvg() {
    return `<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="19" r="2" fill="currentColor"/></svg>`;
  }

  function closeAllCityMenus() {
    document.querySelectorAll(".city-menu").forEach((m) => { m.hidden = true; });
  }

  function toggleCityMenu(key) {
    const panel = document.querySelector(`[data-city-menu-panel="${key}"]`);
    if (!panel) return;
    const wasHidden = panel.hidden;
    closeAllCityMenus();
    panel.hidden = !wasHidden;
  }

  function setPinned(key) {
    pinnedKey = pinnedKey === key ? null : key;
    try {
      if (pinnedKey) localStorage.setItem("breether-pinned", pinnedKey);
      else localStorage.removeItem("breether-pinned");
    } catch (e) {}
    renderDrawer();
  }

  // Lien direct d'une ville : rouvrir cette URL sélectionne la ville
  // (voir le parsing ?city= dans init). Aussi utilisé pour synchroniser
  // l'URL courante, afin qu'un favori du navigateur (Ctrl+D / menu ⋮)
  // enregistre la ville affichée et pas seulement la page d'accueil.
  function cityShareUrl(c) {
    return `${location.origin}${location.pathname}?city=${c.lat},${c.lon}&name=${encodeURIComponent(c.name || "")}&country=${encodeURIComponent(c.country || "")}`;
  }

  function syncCityUrl(c) {
    try {
      if (c && isFinite(c.lat) && isFinite(c.lon)) {
        history.replaceState(null, "", cityShareUrl(c));
        document.title = c.name ? `${c.name} — Breether` : "Breether — A Breezy Weather fork for the web";
      } else {
        history.replaceState(null, "", location.pathname);
        document.title = "Breether — A Breezy Weather fork for the web";
      }
    } catch (e) {}
  }

  async function shareCity(key) {
    const c = cityByKey(key);
    if (!c) return;
    const url = cityShareUrl(c);
    const text = `${c.name}${c.country ? ", " + c.country : ""} — Breether`;
    try {
      if (navigator.share) { await navigator.share({ title: "Breether", text, url }); return; }
      throw new Error("no native share");
    } catch (e) {
      try {
        await navigator.clipboard.writeText(url);
        const btn = document.querySelector(`[data-city-action="share"][data-city-key="${key}"] span`);
        if (btn) { const prev = btn.textContent; btn.textContent = t("copied"); setTimeout(() => { btn.textContent = prev; }, 1600); }
      } catch (e2) {}
    }
  }

  async function deleteCity(key) {
    const wasCurrent = state.cityKey === key;
    historyCities = historyCities.filter((c) => c.key !== key);
    if (pinnedKey === key) {
      pinnedKey = null;
      try { localStorage.removeItem("breether-pinned"); } catch (e) {}
    }
    if (customCity && customCity.key === key) {
      customCity = null;
      try { localStorage.removeItem(CUSTOM_CITY_KEY); } catch (e) {}
    }
    saveHistory();
    closeAllCityMenus();
    if (wasCurrent) {
      if (historyCities.length) {
        state.cityKey = historyCities[0].key;
        try { localStorage.setItem(CITY_KEY, state.cityKey); } catch (e) {}
        await render();
      } else {
        state.cityKey = "";
        try { localStorage.removeItem(CITY_KEY); } catch (e) {}
        state.data = null;
        showWelcomeAgain();
      }
    }
    renderDrawer();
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
      "precipitation,european_aqi,dew_point_2m,wind_gusts_10m,wind_direction_10m" +
      "&hourly=temperature_2m,weather_code" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise," +
      "sunset,precipitation_sum,precipitation_probability_max,uv_index_max" +
      "&forecast_days=16" +
      "&timezone=auto" + unitsQueryParams();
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
        time: fmtHourLabel(new Date(hourly.time[i]).getHours()),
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
      sunrise: sunrise ? fmtTimeHM(sunrise.slice(11, 16)) : "--:--",
      sunset: sunset ? fmtTimeHM(sunset.slice(11, 16)) : "--:--",
      moon: "Lune",
      wind: cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) + " " + windUnitLabel() : "--",
      windDir: cur.wind_direction_10m != null ? Math.round(cur.wind_direction_10m) : null,
      windVal: cur.wind_speed_10m != null ? Math.round(cur.wind_speed_10m) : null,
      gusts: cur.wind_gusts_10m != null ? Math.round(cur.wind_gusts_10m) : null,
      dewPoint: cur.dew_point_2m != null ? Math.round(cur.dew_point_2m) : null,
      humidity: cur.relative_humidity_2m != null ? cur.relative_humidity_2m + "%" : "--",
      pressure: fmtPressure(cur.pressure_msl),
      uv: cur.uv_index != null ? Math.round(cur.uv_index) : "--",
      visibility: fmtVisibility(cur.visibility),
      precip: cur.precipitation != null ? cur.precipitation + " " + precipUnitLabel() : "--",
      hours,
      days,
      hourly: hourly,
      dailyRaw: daily,
      updated: new Date(),
    };
  }

  // Icones meteo Geometric - pathData originaux (VectorDrawable du fork)
  function iconKeyFor(cond, isDay) {
    if (cond === "clear") return isDay ? "clear" : "moon";
    if (cond === "partly") return isDay ? "partly" : "partly-night";
    return PNG_ICONS[cond] ? cond : "cloudy";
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
    const key = PNG_ICONS[klass] ? klass : "cloudy";
    return `<img class="wicon ${key} weather-png" src="assets/icons/${PNG_ICONS[key]}.png" width="${size}" height="${size}" alt="" loading="lazy">`;
  }

  async function render() {
    const city = cityByKey(state.cityKey);
    syncCityUrl(city);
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
    loadWebcamTile(city, false);
    loadPmValues(city);
    if (typeof BreetherRadar !== "undefined") BreetherRadar.setCity(cityByKey(state.cityKey));
    renderHome(data);
    loadSeasonNormal(city, data);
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
    const tempUnitEl = $("#heroTempUnit");
    if (tempUnitEl) tempUnitEl.textContent = tempUnitLabel();
    $("#heroCondition").textContent = cityConditionLabel(data.condition);
    $("#heroRange").textContent = isDay
      ? t("jour") + " : " + data.tempMax + "° • " + t("nuit") + " : " + data.tempMin + "°"
      : t("nuit") + " : " + data.tempMin + "° • " + t("jour") + " : " + data.tempMax + "°";
    const tzEl = $("#heroTimezone");
    if (tzEl) tzEl.textContent = gmtLabel(data.timezone);
    $("#heroFeels").textContent = t("feels") + " " + data.feelsLike + "°";

    const ago = Math.max(1, Math.floor(Math.random() * 8) + 2);
    $("#heroRefreshText").textContent = t("updated_min").replace("{n}", ago);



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
    setText("tilePrecipSub", data.days[0] && data.days[0].precip != null ? "Total du jour " + data.days[0].precip + " " + precipUnitLabel() : "—");

    // Humidité + point de rosée
    setText("tileHumidityVal", data.humidity);
    setText("tileDew", data.dewPoint != null ? data.dewPoint + "°" : "—°");

    // Indice UV : valeur, pastilles de niveau, libellé
    const uvNum = typeof data.uv === "number" ? data.uv : null;
    setText("tileUvVal", uvNum != null ? uvNum : "—");
    const uvLabel = uvNum == null ? "—" : uvNum <= 2 ? t("uv_faible") : uvNum <= 5 ? t("uv_modere") : uvNum <= 7 ? t("uv_eleve") : uvNum <= 10 ? t("uv_tres_eleve") : t("uv_extreme");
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
    windDirBase = data.windDir != null ? data.windDir : null;
    if (windDirBase != null) setWindArrow(windDirBase);
    setText("tileWindUnit", windUnitLabel());
    if (data.gusts != null) setText("tileGust", "Rafales : " + data.gusts + " " + windUnitLabel());

    // Visibilité
    const visNum = data.visibility && data.visibility !== "--" ? parseFloat(String(data.visibility)) : null;
    const visKm = visNum == null ? null : (units.wind === "mph" ? visNum * 1.60934 : visNum);
    setText("tileVisVal", data.visibility && data.visibility !== "--" ? String(data.visibility).replace(/\s*(km|mi)$/, "") : "—");
    setText("tileVisUnit", units.wind === "mph" ? "mi" : "km");
    setText("tileVisLevel", visKm == null ? "—" : visKm >= 10 ? t("vis_bonne") : visKm >= 4 ? t("vis_moderee") : visKm >= 1 ? t("uv_faible") : t("vis_tres_faible"));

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
    if (units.pressure === "inhg") {
      setText("tilePressureVal", hpa ? (hpa * 0.02953).toFixed(2).replace(".", ",") : "—");
      setText("tilePressureUnit", "inHg");
    } else {
      setText("tilePressureVal", hpa ? (hpa / 1013.25).toFixed(2).replace(".", ",") : "—");
      setText("tilePressureUnit", "atm");
    }
    setText("tilePressureSub", data.pressure);
    const pArc = document.getElementById("tilePressureArc");
    if (pArc && hpa) {
      const frac = Math.max(0, Math.min(1, (hpa - 980) / 70));
      pArc.setAttribute("stroke-dasharray", `${Math.round(CIRC * frac)} ${CIRC}`);
    }

    // Soleil : position sur l'arc selon l'heure LOCALE DE LA VILLE (pas l'appareil)
    setText("tileSunrise", data.sunrise);
    setText("tileSunset", data.sunset);
    const sr = parseHMToMin(data.sunrise), ss = parseHMToMin(data.sunset);
    const nowCityMin = cityMinutesNow(data.timezone);
    if (sr != null && ss != null && ss > sr) {
      const p = Math.max(0, Math.min(1, (nowCityMin - sr) / (ss - sr)));
      setArcDot(document.getElementById("sunDot"), p);
      const isNight = nowCityMin < sr || nowCityMin > ss;
      setText("sunArcInfo", isNight
        ? `${fmtMinutesHM(nowCityMin)} · ${t("arc_night")}`
        : `${fmtMinutesHM(nowCityMin)} · ≈${Math.round(sunElevationApprox(cityByKey(state.cityKey)?.lat, new Date(), p))}°`);
    }
    // Lune : vraie phase astronomique (âge depuis une nouvelle lune de référence)
    const moonInfo = moonPhaseInfo(new Date());
    setText("tileMoonText", moonInfo.name);
    setArcDot(document.getElementById("moonDot"), moonInfo.frac);
    setText("moonArcInfo", `${Math.round(moonInfo.illum * 100)} % · ${fmtFr1(moonInfo.age)} j`);
  }


  // ==========================================================================
  // Tendances intégrées (modèle Breezy réel) : colonnes défilantes avec la
  // courbe dessinée derrière, dans les zones horaires/quotidiennes.
  // ==========================================================================
  const TREND = {
    hourColW: 74, hourHeadH: 94, hourChartH: 230,
    dayColW: 84, dayHeadH: 112, dayChartH: 140, dayPrecipH: 28, dayNightH: 44,
  };

  function trendScale(values, chartH) {
    const nums = values.filter((v) => typeof v === "number");
    let vmin = Math.min(...nums), vmax = Math.max(...nums);
    const pad = Math.max(2.2, (vmax - vmin) * 0.25);
    vmin -= pad; vmax += pad;
    return (v) => chartH - 12 - ((v - vmin) / (vmax - vmin)) * (chartH - 34);
  }

  // Jour/nuit réels selon le lever/coucher du soleil du jour concerné
  // (à 19 h en décembre, il fait nuit — pas de seuil fixe 7 h/21 h).
  function sunTimesFor(dateIsoStr) {
    const d = (state.data?.days || []).find((x) => x.iso === dateIsoStr);
    if (!d) return null;
    const toMin = (s) => {
      const m = /(\d{1,2}):(\d{2})/.exec(s || "");
      return m ? (+m[1]) * 60 + (+m[2]) : null;
    };
    const sr = toMin(d.sunrise), ss = toMin(d.sunset);
    return sr != null && ss != null ? { sr, ss } : null;
  }

  function isDayAtIso(isoStr) {
    const s = String(isoStr || "");
    const mins = parseInt(s.slice(11, 13), 10) * 60 + (parseInt(s.slice(14, 16), 10) || 0);
    const st = sunTimesFor(s.slice(0, 10));
    if (st) return mins >= st.sr && mins < st.ss;
    const h = parseInt(s.slice(11, 13), 10);
    return Number.isFinite(h) ? h >= 7 && h < 21 : true;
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
    svg += `<text x="${innerW - 8}" y="${ny - 6}" text-anchor="end" font-size="12" style="fill:var(--bw-onSurfaceVariant)">${t("normale")}</text>`;
    if (hVals.length) {
      svg += `<text x="6" y="15" font-size="12" font-weight="700" style="fill:var(--bw-onSurfaceVariant)">${Math.max(...hVals)}°</text>`;
      svg += `<text x="6" y="${chartH - 6}" font-size="12" font-weight="700" style="fill:var(--bw-onSurfaceVariant)">${Math.min(...hVals)}°</text>`;
    }
    svg += `<polyline points="${pts}" fill="none" stroke="#54749C" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`;
    hours.forEach((h, i) => {
      const x = i * colW + colW / 2;
      svg += `<text x="${x}" y="${Math.min(Y(h.temp) + 20, chartH - 4)}" text-anchor="middle" font-size="14" font-weight="700" style="fill:var(--bw-onSurface)">${h.temp}°</text>`;
    });
    svg += `<g class="trend-guide" opacity="0" pointer-events="none"><line class="g-line" y1="0" y2="${chartH}" style="stroke:var(--bw-primary)" stroke-width="2" stroke-dasharray="5 4"/><circle class="g-dot" r="6" fill="#93A5BC" style="stroke:var(--bw-surface)" stroke-width="2"/></g>`;
    svg += `</svg>`;
    const cols = hours.map((h, i) => {
      const hh = parseInt(String(h.iso || "").slice(11, 13), 10);
      const isDayH = isDayAtIso(h.iso || "");
      return `<div class="trend-col hour-col ${i === 0 ? "current" : ""}" style="width:${colW}px" role="button" tabindex="0" onclick="app.openHour('${h.dateIso || ""}','${h.time}')">
        <div class="t-time">${h.time}</div>
        <div class="t-icon">${renderIcon(iconKeyFor(h.icon, isDayH), 42)}</div>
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
    svg += `<text x="${innerW - 8}" y="${Y(avgHi) - 6}" text-anchor="end" font-size="12" style="fill:var(--bw-onSurfaceVariant)">${t("normale")}</text>`;
    svg += `<text x="${innerW - 8}" y="${Y(avgLo) + 16}" text-anchor="end" font-size="12" style="fill:var(--bw-onSurfaceVariant)">${t("normale")}</text>`;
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
    svg += `<g class="trend-guide" opacity="0" pointer-events="none"><line class="g-line" y1="0" y2="${chartH}" style="stroke:var(--bw-primary)" stroke-width="2" stroke-dasharray="5 4"/><circle class="g-hi" r="6" fill="#93A5BC" style="stroke:var(--bw-surface)" stroke-width="2"/><circle class="g-lo" r="6" fill="#93A5BC" style="stroke:var(--bw-surface)" stroke-width="2"/></g>`;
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
  // ==========================================================================
  // Page détail : graphiques heure par heure d'un jour choisi
  // ==========================================================================
  const MEASURES = [
    { key: "temperature_2m", label: "Température", title: "Conditions", icon: "ico-menu-device_thermostat", unit: "°C", color: "#4FA8C9", fmt: (v) => Math.round(v) + "°" },
    { key: "wind_speed_10m", label: "Vent", title: "Vent", icon: "ico-menu-wind", unit: "km/h", color: "#3D7EC9", fmt: (v) => Math.round(v) + " " + windUnitLabel() },
    { key: "__aqi", label: "Qualité de l'air", title: "Qualité de l'air", icon: "ico-haze", unit: "", color: "#E8A317", fmt: (v) => String(v) },
    { key: "__pollen", label: "Pollen", title: "Pollen", icon: "ico-menu-allergy", unit: "", color: "#9AA0A6", fmt: (v) => String(v) },
    { key: "uv_index", label: "Indice UV", title: "Indice UV", icon: "ico-menu-uv", unit: "", color: "#E8A317", fmt: (v) => (Math.round(v * 10) / 10) + "" },
    { key: "precipitation", label: "Précipitation", title: "Précipitation", icon: "ico-menu-precipitation", unit: "mm", color: "#3D7EC9", fmt: (v) => (Math.round(v * 10) / 10) + " " + precipUnitLabel() },
    { key: "relative_humidity_2m", label: "Humidité", title: "Humidité", icon: "ico-menu-humidity_percentage", unit: "%", color: "#4CAF50", fmt: (v) => Math.round(v) + " %" },
    { key: "pressure_msl", label: "Pression", title: "Pression", icon: "ico-menu-gauge", unit: "hPa", color: "#7986CB", fmt: (v) => fmtPressure(v) },
    { key: "cloud_cover", label: "Couverture nuageuse", title: "Couverture nuageuse", icon: "ico-menu-cloud", unit: "%", color: "#7E94A8", fmt: (v) => Math.round(v) + " %" },
    { key: "visibility", label: "Visibilité", title: "Visibilité", icon: "ico-menu-eye", unit: "km", color: "#B5892E", fmt: (v) => units.wind === "mph" ? (Math.round(v / 160.934) / 10) + " mi" : (Math.round(v / 100) / 10) + " km" },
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
        label: fmtHourLabel(d.getHours()),
        hour24: d.getHours(),
        idx: i,
        icon: codeToIcon(h.weather_code?.[i] ?? 3),
        isDayHour: isDayAtIso(h.time[i]),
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
    if (!svgEl && state.chartSpan && state.chartSpan < 24 && points.length > 4) {
      const zStart = Math.max(0, Math.min(state.chartStart || 0, 24 - state.chartSpan));
      points = points.slice(zStart, zStart + state.chartSpan);
    }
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
      s += `<line x1="${m.left}" x2="${W - m.right}" y1="${y}" y2="${y}" stroke="rgba(16,0,0,0.08)"/><text x="${W - m.right + 8}" y="${y + 5}" text-anchor="start" font-size="14" style="fill:var(--bw-onSurfaceVariant)">${Math.round(v)}</text>`;
    }
    points.forEach((p, i) => {
      if (["06:00", "12:00", "18:00"].includes(p.label)) s += `<text x="${X(i)}" y="${H - m.bottom + 24}" text-anchor="middle" font-size="14" style="fill:var(--bw-onSurfaceVariant)">${p.label}</text>`;
    });
    const isTemp = measure.key === "temperature_2m";
    if (isTemp && state.data?.days?.length) {
      const dall = state.data.days;
      const avgHi = dall.reduce((a, d) => a + (typeof d.hi === "number" ? d.hi : 0), 0) / dall.length;
      const avgLo = dall.reduce((a, d) => a + (typeof d.lo === "number" ? d.lo : 0), 0) / dall.length;
      s += `<line x1="${m.left}" x2="${W - m.right}" y1="${Y(avgHi)}" y2="${Y(avgHi)}" stroke="rgba(160,170,190,0.5)" stroke-width="1" stroke-dasharray="5 4"/><text x="${m.left + 4}" y="${Y(avgHi) - 6}" font-size="13" style="fill:var(--bw-onSurfaceVariant)">${t("normale")}</text>`;
      s += `<line x1="${m.left}" x2="${W - m.right}" y1="${Y(avgLo)}" y2="${Y(avgLo)}" stroke="rgba(160,170,190,0.5)" stroke-width="1" stroke-dasharray="5 4"/><text x="${m.left + 4}" y="${Y(avgLo) + 18}" font-size="13" style="fill:var(--bw-onSurfaceVariant)">${t("normale")}</text>`;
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
      s += `<circle cx="${q.x}" cy="${q.y}" r="${isHl ? 6 : 3.5}" fill="${dotCol}" style="stroke:var(--bw-surface)" stroke-width="2"/>`;
      if (isHl) s += `<text x="${q.x}" y="${q.y - 12}" text-anchor="middle" font-size="14" font-weight="700" fill="${dotCol}">${measure.fmt(s2.v)}</text>`;
    });
    s += `<g id="detailGuide" opacity="0" pointer-events="none"><line id="detailGuideLine" y1="${m.top}" y2="${H - m.bottom}" style="stroke:var(--bw-primary)" stroke-width="2" stroke-dasharray="5 4"/><circle id="detailGuideDot" r="7" fill="${measure.color}" style="stroke:var(--bw-surface)" stroke-width="2.5"/></g>`;
    svg.innerHTML = s;
    if (!svgEl) {
      if (measure.key === "precipitation") {
        const qMax2 = Math.max(0, ...points.map((pp) => (typeof pp.precip === "number" ? pp.precip : 0)));
        $("#detailChartCaption").textContent = `Probabilité max ${Math.round(Math.max(...vals))} % • quantité max ${(Math.round(qMax2 * 10) / 10)} ${precipUnitLabel()}`;
      } else {
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        $("#detailChartCaption").textContent = `${measure.label} • min ${measure.fmt(Math.min(...vals))} • moy ${measure.fmt(avg)} • max ${measure.fmt(Math.max(...vals))}`;
      }
    }
  }

  function fmtFr1(v) {
    const s = (Math.round(v * 10) / 10).toFixed(1);
    return lang === "en" ? s : s.replace(".", ",").replace("-", "−");
  }

  function fmtEcart(v) {
    if (!isFinite(v)) return "Écart : —";
    const s = fmtFr1(v);
    return t("ecart") + " " + (v > 0.05 ? "+" + s : s) + "°";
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
    $("#detailMeasureTitle").textContent = t("mt_" + measure.key) !== "mt_" + measure.key ? t("mt_" + measure.key) : (measure.title || measure.label);

    // Sélecteur de jours en colonnes (Hier/Auj./Dem. puis jours de semaine)
    $("#detailDays").innerHTML = data.days.map((d, i) => {
      const dt = new Date(d.iso + "T00:00:00");
      const label = i === 0 ? t("day_today") : i === 1 ? t("day_tomorrow") : fmtDay(dt);
      const num = dt.getDate();
      const month = dt.toLocaleDateString(loc(), { month: "short" }).replace(/\.$/, "").replace(/\s/g, "");
      return `<button type="button" class="detail-day-col ${i === dayIdx ? "active" : ""}" onclick="app.setDetailDay(${i})"><span class="dd-label">${label}</span><span class="dd-num">${num}</span><span class="dd-month">${month}</span></button>`;
    }).join("");

    // Résumés Journée / Nuit : valeurs SPÉCIFIQUES à la mesure affichée
    // (l'officiel n'affiche des températures que sur l'écran Conditions —
    // Vent montre des km/h + rafales, UV un indice max, etc.)
    const isCond = measure.key === "temperature_2m";
    const nextDayPts = data.days[dayIdx + 1] ? hourlyForDay(data.days[dayIdx + 1].iso) : [];
    const inDay = (p) => { const h = p.hour24 != null ? p.hour24 : parseInt(p.label, 10); return h >= 6 && h < 18; };
    const dayPtsM = points.filter(inDay);
    const nightPtsM = points.filter((p) => !inDay(p)).concat(nextDayPts.filter((p) => (p.hour24 != null ? p.hour24 : parseInt(p.label, 10)) < 6));
    const valsOf = (arr, key) => arr.map((p) => measureValue(p, key)).filter(isFinite);
    const aggOf = (arr, key) => {
      const vs = valsOf(arr, key);
      if (!vs.length) return null;
      return (key === "wind_speed_10m" || key === "uv_index") ? Math.max(...vs) : vs.reduce((a, b) => a + b, 0) / vs.length;
    };
    const fmtVal = (key, v) => {
      if (v == null || !isFinite(v)) return "—";
      if (key === "wind_speed_10m") return fmtFr1(v) + " " + windUnitLabel();
      if (key === "uv_index") return fmtFr1(v);
      if (key === "precipitation") return Math.round(v) + " %";
      if (key === "sunshine_duration") return fmtFr1(v) + " h";
      if (key === "visibility") return units.wind === "mph" ? fmtFr1(v / 1609.34) + " mi" : fmtFr1(v / 1000) + " km";
      if (key === "pressure_msl") return fmtPressure(v);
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
        $("#sumDayEcart").textContent = gDay.length ? t("rafales") + " " + fmtFr1(Math.max(...gDay)) + " " + windUnitLabel() : "";
        $("#sumNightEcart").textContent = gNight.length ? t("rafales") + " " + fmtFr1(Math.max(...gNight)) + " " + windUnitLabel() : "";
      } else if (key === "precipitation") {
        const qDay = dayPtsM.reduce((a, p) => a + (typeof p.precip === "number" ? p.precip : 0), 0);
        const qNight = nightPtsM.reduce((a, p) => a + (typeof p.precip === "number" ? p.precip : 0), 0);
        $("#sumDayEcart").textContent = t("quantite") + " " + fmtFr1(qDay) + " " + precipUnitLabel();
        $("#sumNightEcart").textContent = t("quantite") + " " + fmtFr1(qNight) + " " + precipUnitLabel();
      } else if (key === "uv_index") {
        $("#sumDayEcart").textContent = dayV != null ? (dayV <= 2 ? t("uv_faible") : dayV <= 5 ? t("uv_modere") : dayV <= 7 ? t("uv_eleve") : dayV <= 10 ? t("uv_tres_eleve") : t("uv_extreme")) : "";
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
          return `<svg width="22" height="22" viewBox="0 0 24 24" style="transform:rotate(${rot}deg)" aria-hidden="true"><path d="M12 2 L20 20 L12 15.5 L4 20 Z" style="fill:var(--bw-onSurface)"/></svg>`;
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
      capEl.textContent = modeNow === "feels" ? t("feels_temp_caption") : t("real_temp_caption");
    }

    // Degré-jour de chauffe : base 18°C sur la moyenne du jour
    // Degré-jour (formule générique EU, doc DAY_DETAILS.md) :
    // moyenne (min+max)/2 ; <15 -> 18-moy (chauffe), >24 -> moy-21 (froid)
    const ddEl = $("#degreeDaysValue");
    if (ddEl) {
      // Degrés-jours définis en °C : reconvertir la moyenne si l'affichage est en °F
      const meanRaw = (typeof day.hi === "number" && typeof day.lo === "number") ? (day.hi + day.lo) / 2 : null;
      const meanC = meanRaw == null ? null : (units.temp === "f" ? (meanRaw - 32) * 5 / 9 : meanRaw);
      const ddC = meanC == null ? null : meanC < 15 ? 18 - meanC : meanC > 24 ? meanC - 21 : 0;
      const ddDisp = ddC == null ? null : (units.temp === "f" ? ddC * 1.8 : ddC);
      ddEl.textContent = ddDisp != null ? fmtFr1(ddDisp) + " " + tempUnitLabel() : "—";
    }

    // Fourchette des modèles (ECMWF / GFS / ICON) pour le jour affiché
    const mrVal = $("#modelRangeValue");
    const mrSub = $("#modelRangeSub");
    if (mrVal) {
      const md = state.data && state.data.modelsDaily;
      let vals = [];
      if (md && day && day.iso && Array.isArray(md.time)) {
        const idx = md.time.indexOf(day.iso);
        if (idx >= 0) {
          for (const [key, name] of [["ecmwf_ifs", "ECMWF"], ["gfs_seamless", "GFS"], ["icon_seamless", "ICON"]]) {
            const mx = md[`temperature_2m_max_${key}`]?.[idx];
            const mn = md[`temperature_2m_min_${key}`]?.[idx];
            if (isFinite(mx) && isFinite(mn)) vals.push({ name, mx, mn });
          }
        }
      }
      if (vals.length) {
        const maxHi = Math.max(...vals.map((v) => v.mx)), minHi = Math.min(...vals.map((v) => v.mx));
        const maxLo = Math.max(...vals.map((v) => v.mn)), minLo = Math.min(...vals.map((v) => v.mn));
        const hot = vals.find((v) => v.mx === maxHi), cold = vals.find((v) => v.mx === minHi);
        mrVal.textContent = `Max ${Math.round(minHi)}°–${Math.round(maxHi)}° · Min ${Math.round(minLo)}°–${Math.round(maxLo)}°`;
        if (mrSub) mrSub.textContent = `${hot.name} ${Math.round(maxHi)}° · ${cold.name} ${Math.round(minHi)}° (max)`;
      } else {
        mrVal.textContent = "—";
        if (mrSub) mrSub.textContent = "";
      }
    }

    // Probabilité de précipitation journée / nuit (max horaire)
    const dayProbs = points.filter((p) => { const h = p.hour24 != null ? p.hour24 : parseInt(p.label, 10); return h >= 6 && h < 19 && typeof p.prob === "number"; }).map((p) => p.prob);
    const nightProbs = points.filter((p) => { const h = p.hour24 != null ? p.hour24 : parseInt(p.label, 10); return (h < 6 || h >= 19) && typeof p.prob === "number"; }).map((p) => p.prob);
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
      return `<button type="button" class="measure-pill ${active}" style="animation-delay:${i * 35}ms" onclick="app.setMeasure('${mm.key}')">${measureIconSvg(mm.icon || "ico-thermo", 20)}<span>${t("mt_" + mm.key) !== "mt_" + mm.key ? t("mt_" + mm.key) : (mm.title || mm.label)}</span></button>`;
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
      + "&daily=temperature_2m_max&forecast_days=16&timezone=auto" + unitsQueryParams();
    const modelsUrl = "https://api.open-meteo.com/v1/forecast"
      + `?latitude=${encodeURIComponent(city.lat)}&longitude=${encodeURIComponent(city.lon)}`
      + "&daily=temperature_2m_max,temperature_2m_min&forecast_days=16&timezone=auto"
      + "&models=ecmwf_ifs,gfs_seamless,icon_seamless" + unitsQueryParams();
    const modelsFetch = fetch(modelsUrl)
      .then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((json) => { if (state.data && json && json.daily) state.data.modelsDaily = json.daily; });
    detailFetchPromise = Promise.all([
      fetch(url)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
        .then((json) => { if (state.data) state.data.hourlyFull = json.hourly; }),
      modelsFetch,
    ]).catch(() => { detailFetchPromise = null; });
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
    const m = /^(\d{1,2})(?::00|h)?\s*(AM|PM)?$/i.exec(hourLabel || "");
    if (m) { let hh = Number(m[1]); if (m[2]) { const pm = m[2].toUpperCase() === "PM"; if (pm && hh < 12) hh += 12; if (!pm && hh === 12) hh = 0; } hl = fmtHourLabel(hh); }
    openDetail(dayIndex, hl);
  }

  function openDetailMeasure(measureKey) {
    state.detailMeasure = measureKey;
    openDetail(0);
  }

  function setDetailDay(i) { state.detailDay = i; state.chartSpan = 24; state.chartStart = 0; renderDetail(); }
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

  // Comme le marker Vico officiel (ShowOnPress) : pas d'épinglage,
  // l'instantané ne s'affiche que pendant l'appui/glisser.
  function syncDetailInstant() {
    hideInstantInfo();
  }

  function setupDetailChartHover() {
    const svg = $("#detailChart");
    if (!svg) return;
    const W = 1000, H = 400, m = { top: 36, right: 58, bottom: 56, left: 14 };
    const iw = W - m.left - m.right;
    const move = (e) => {
      // Comportement Breezy (Vico ShowOnPress) : le marker ne répond qu'à
      // l'appui maintenu (souris boutonnée ou tactile), jamais au survol.
      if (e.type === "pointermove" && e.pointerType === "mouse" && e.buttons === 0) return;
      if (e.type === "pointerdown") {
        try { svg.setPointerCapture(e.pointerId); } catch (err) {}
      }
      const data = state.data;
      if (!data) return;
      const day = data.days[Math.min(state.detailDay || 0, data.days.length - 1)];
      if (!day) return;
      let points = hourlyForDay(day.iso);
      if (!points.length) return;
      // Même fenêtre zoomée que le dessin (sinon le guide est décalé après zoom)
      if (state.chartSpan && state.chartSpan < 24 && points.length > 4) {
        const zStart = Math.max(0, Math.min(state.chartStart || 0, 24 - state.chartSpan));
        points = points.slice(zStart, zStart + state.chartSpan);
      }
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
      // Mêmes bornes que drawHourlyChart (normales incluses + marges par type)
      if (measure.key === "temperature_2m") {
        if (state.detailMode === "feels") points.forEach((pp) => { if (typeof pp.temp === "number") { vmin = Math.min(vmin, pp.temp); vmax = Math.max(vmax, pp.temp); } });
        const dall = data.days || [];
        if (dall.length) {
          const avgHiB = dall.reduce((a, d) => a + (typeof d.hi === "number" ? d.hi : 0), 0) / dall.length;
          const avgLoB = dall.reduce((a, d) => a + (typeof d.lo === "number" ? d.lo : 0), 0) / dall.length;
          vmin = Math.min(vmin, avgLoB); vmax = Math.max(vmax, avgHiB);
        }
        const padB = Math.max((vmax - vmin) * 0.06, 0.4);
        vmin -= padB; vmax += padB;
      } else if (measure.key === "precipitation") {
        vmin = 0; vmax = Math.max(100, ...vals2) * 1.06;
      } else {
        const pad = Math.max((vmax - vmin) * 0.15, Math.abs(vmax) * 0.08, 0.5);
        vmin -= pad; vmax += pad;
      }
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
    const hideMarker = () => {
      const guide = document.getElementById("detailGuide");
      if (guide) guide.setAttribute("opacity", "0");
      syncDetailInstant();
    };
    svg.addEventListener("pointerup", hideMarker);
    svg.addEventListener("pointercancel", hideMarker);
    svg.addEventListener("pointerleave", (e) => { if (e.buttons === 0) hideMarker(); });
    // Zoom molette sur le graphique (équivalent du pinch Vico, bureau)
    svg.addEventListener("wheel", (e) => {
      e.preventDefault();
      const day = state.data?.days[Math.min(state.detailDay || 0, (state.data.days.length || 1) - 1)];
      if (!day) return;
      const rect = svg.getBoundingClientRect();
      const frac = rect.width ? (e.clientX - rect.left) / rect.width : 0.5;
      const span = state.chartSpan || 24;
      const start = state.chartStart || 0;
      const center = start + span * Math.max(0, Math.min(1, frac));
      const nextSpan = Math.max(4, Math.min(24, span * (e.deltaY < 0 ? 0.8 : 1.25)));
      state.chartSpan = Math.round(nextSpan);
      state.chartStart = Math.max(0, Math.min(24 - state.chartSpan, Math.round(center - state.chartSpan / 2)));
      renderDetail();
    }, { passive: false });
  }


  // Blobs lissés des tuiles UV/Visibilité : scallops doux façon Material
  // (courbe fermée de Catmull-Rom, bosses arrondies plutôt que dents).
  function buildBlobs() {
    document.querySelectorAll(".blob-poly").forEach((poly) => {
      const bumps = 12;
      const pts = [];
      for (let i = 0; i < bumps * 2; i++) {
        const a = (i / (bumps * 2)) * Math.PI * 2;
        const r = i % 2 ? 46.8 : 50;
        pts.push([50 + r * Math.cos(a), 50 + r * Math.sin(a)]);
      }
      let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
      for (let i = 0; i < pts.length; i++) {
        const p0 = pts[(i - 1 + pts.length) % pts.length];
        const p1 = pts[i];
        const p2 = pts[(i + 1) % pts.length];
        const p3 = pts[(i + 2) % pts.length];
        const c1x = p1[0] + (p2[0] - p0[0]) / 6, c1y = p1[1] + (p2[1] - p0[1]) / 6;
        const c2x = p2[0] - (p3[0] - p1[0]) / 6, c2y = p2[1] - (p3[1] - p1[1]) / 6;
        d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
      }
      d += "Z";
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      path.setAttribute("class", "blob-poly");
      poly.replaceWith(path);
    });
  }

  // Glisser-déplacer à la souris sur les tendances (desktop) :
  // pointerdown/move/up ajustent scrollLeft, un clic après glissade est annulé.
  function setupTrendDrag() {
    document.querySelectorAll(".trend-scroll").forEach((box) => {
      let down = false, startX = 0, startScroll = 0, moved = 0, captured = false;
      box.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        down = true; moved = 0; captured = false; startX = e.clientX; startScroll = box.scrollLeft;
        // Pas de capture immédiate : elle détournerait le clic de l'élément
        // visé (colonne heure/jour) vers la boîte, empêchant l'ouverture du
        // détail au clic simple sur desktop. Capture seulement si glissade.
      });
      box.addEventListener("pointermove", (e) => {
        if (!down) return;
        const dx = e.clientX - startX;
        moved = Math.max(moved, Math.abs(dx));
        if (moved > 6 && !captured) {
          captured = true;
          box.classList.add("dragging");
          try { box.setPointerCapture(e.pointerId); } catch (err) {}
        }
        box.scrollLeft = startScroll - dx;
      });
      const endDrag = () => {
        if (!down) return;
        down = false;
        box.classList.remove("dragging");
        if (moved > 6) box.dataset.draggedUntil = String(Date.now() + 80);
      };
      box.addEventListener("pointerup", endDrag);
      box.addEventListener("pointercancel", endDrag);
      box.addEventListener("click", (e) => {
        if (box.dataset.draggedUntil && Date.now() < Number(box.dataset.draggedUntil)) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
    });
  }

  // Swipe horizontal entre jours sur la page détail (équivalent HorizontalPager)
  function setupDetailSwipe() {
    const zone = $("#view-detail");
    if (!zone) return;
    let startX = null;
    zone.addEventListener("pointerdown", (e) => {
      if (e.target.closest("button") || e.target.closest("input") || e.target.closest("a")) return;
      if (e.target.closest("#detailChart")) return; // le glisser sur le graphique ne change pas de jour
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

  // --- Webcam plein écran (même esprit que le radar plein écran) ----------
  function openWebcamView() {
    if (!currentWebcam) return;
    const view = $("#view-webcam");
    if (!view) return;
    const titleEl = $("#webcamViewTitle");
    if (titleEl) titleEl.textContent = currentWebcam.title;
    const distEl = $("#webcamViewDist");
    if (distEl) distEl.textContent = formatDistanceKm(currentWebcam.distKm);
    const link = $("#webcamViewLink");
    if (link && currentWebcam.id != null) link.href = `https://webcams.windy.com/webcams/${currentWebcam.id}`;
    const img = $("#webcamBigImg");
    if (img) {
      img.alt = currentWebcam.title;
      img.src = currentWebcam.img + (currentWebcam.img.includes("?") ? "&" : "?") + "t=" + Date.now();
    }
    view.classList.remove("hidden");
    document.body.classList.add("webcam-open");
    if (window.BreetherWeatherView?.setPaused) BreetherWeatherView.setPaused(true);
    window.scrollTo(0, 0);
  }

  function closeWebcamView() {
    const view = $("#view-webcam");
    if (view) view.classList.add("hidden");
    document.body.classList.remove("webcam-open");
    if (window.BreetherWeatherView?.setPaused) {
      BreetherWeatherView.setPaused(document.body.classList.contains("detail-open"));
    }
  }

  async function refreshWebcamView() {
    const city = cityByKey(state.cityKey);
    if (city) await loadWebcamTile(city, true);
    if (currentWebcam) openWebcamView();
  }

  // --- « Est-ce normal pour la saison ? » (normales 1991-2020, archive) --
  const seasonCache = {};
  async function loadSeasonNormal(city, data) {
    const el = $("#heroSeason");
    if (!el || !city || !data || !Array.isArray(data.days) || !data.days.length) return;
    const week = data.days.slice(0, 7);
    if (week.some((d) => typeof d.hi !== "number" || typeof d.lo !== "number" || !d.iso)) return;
    const mmdds = week.map((d) => d.iso.slice(5));
    const cacheKey = `${Number(city.lat).toFixed(2)},${Number(city.lon).toFixed(2)}|${mmdds[0]}`;
    let normals = seasonCache[cacheKey];
    if (!normals) {
      try {
        const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${encodeURIComponent(city.lat)}&longitude=${encodeURIComponent(city.lon)}&start_date=1991-${mmdds[0]}&end_date=2020-${mmdds[mmdds.length - 1]}&daily=temperature_2m_max,temperature_2m_min&timezone=auto`;
        const resp = await fetch(url);
        if (!resp.ok) throw new Error("archive HTTP " + resp.status);
        const json = await resp.json();
        const daily = json.daily || {};
        const acc = {};
        (daily.time || []).forEach((iso, i) => {
          const mmdd = String(iso).slice(5);
          if (!mmdds.includes(mmdd)) return;
          const a = acc[mmdd] || (acc[mmdd] = { hi: [], lo: [] });
          if (isFinite(daily.temperature_2m_max?.[i])) a.hi.push(daily.temperature_2m_max[i]);
          if (isFinite(daily.temperature_2m_min?.[i])) a.lo.push(daily.temperature_2m_min[i]);
        });
        normals = {};
        for (const mmdd of mmdds) {
          const a = acc[mmdd];
          if (a && a.hi.length && a.lo.length) {
            normals[mmdd] = {
              hi: a.hi.reduce((x, y) => x + y, 0) / a.hi.length,
              lo: a.lo.reduce((x, y) => x + y, 0) / a.lo.length,
            };
          }
        }
        seasonCache[cacheKey] = normals;
      } catch (e) { return; }
    }
    const cur = cityByKey(state.cityKey);
    if (!cur || cur.lat !== city.lat || cur.lon !== city.lon) return;
    const toC = (v) => (units.temp === "f" ? (v - 32) * 5 / 9 : v);
    let sum = 0, n = 0;
    for (const d of week) {
      const nm = normals[d.iso.slice(5)];
      if (!nm) continue;
      sum += (toC(d.hi) - nm.hi) + (toC(d.lo) - nm.lo);
      n += 2;
    }
    if (!n) return;
    const deltaC = sum / n;
    const disp = units.temp === "f" ? deltaC * 1.8 : deltaC;
    const dTxt = Math.abs(disp) < 0.3 ? "≈ 0°" : (disp > 0 ? "+" : "") + fmtFr1(disp) + "°";
    el.textContent = t("season_vs").replace("{d}", dTxt);
    el.hidden = false;
  }

  // --- Arcs Soleil/Lune interactifs ---------------------------------------
  function parseHMToMin(s) {
    const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(s || "");
    if (!m) return null;
    let hh = +m[1];
    if (m[3]) { const pm = m[3].toUpperCase() === "PM"; if (pm && hh < 12) hh += 12; if (!pm && hh === 12) hh = 0; }
    return hh * 60 + (+m[2]);
  }
  function fmtMinutesHM(min) {
    const hh = Math.floor(min / 60) % 24;
    const mm = Math.floor(min % 60);
    return fmtTimeHM(`${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`);
  }
  function cityMinutesNow(tz) {
    try {
      const parts = new Intl.DateTimeFormat("en-GB", { timeZone: tz || undefined, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
      const get = (type) => Number(parts.find((p) => p.type === type)?.value);
      return (get("hour") % 24) * 60 + get("minute");
    } catch (e) {
      const n = new Date();
      return n.getHours() * 60 + n.getMinutes();
    }
  }
  function sunElevationApprox(lat, date, p) {
    const start = new Date(date.getFullYear(), 0, 0);
    const doy = Math.floor((date - start) / 86400000);
    const decl = -23.44 * Math.cos((2 * Math.PI * (doy + 10)) / 365);
    const maxEl = 90 - Math.abs((isFinite(lat) ? lat : 48) - decl);
    return Math.max(0, Math.sin(Math.PI * Math.max(0, Math.min(1, p))) * maxEl);
  }
  const MOON_NAMES_FR = ["Nouvelle lune", "Premier croissant", "Premier quartier", "Gibbeuse croissante", "Pleine lune", "Gibbeuse décroissante", "Dernier quartier", "Dernier croissant"];
  const MOON_NAMES_EN = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];
  function moonNameForFraction(frac) {
    const names = String(lang || "").startsWith("en") ? MOON_NAMES_EN : MOON_NAMES_FR;
    return names[Math.round(frac * 8) % 8];
  }
  function moonPhaseInfo(date) {
    const synodic = 29.53058867;
    const epoch = Date.UTC(2000, 0, 6, 18, 14);
    let age = ((date.getTime() - epoch) / 86400000) % synodic;
    if (age < 0) age += synodic;
    const frac = age / synodic;
    return { age, frac, illum: (1 - Math.cos(2 * Math.PI * frac)) / 2, name: moonNameForFraction(frac) };
  }
  let sunScrubbing = false, moonScrubbing = false;
  function setArcDot(dot, p) {
    if (!dot) return;
    const ang = Math.PI * (1 - Math.max(0, Math.min(1, p)));
    dot.setAttribute("cx", (50 + 44 * Math.cos(ang)).toFixed(1));
    dot.setAttribute("cy", (58 - 44 * Math.sin(ang)).toFixed(1));
  }
  function arcFractionFromEvent(svg, e) {
    const r = svg.getBoundingClientRect();
    if (!r.width) return null;
    const fracX = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
    const cx = 6 + 88 * fracX;
    const cosv = Math.max(-1, Math.min(1, (cx - 50) / 44));
    return 1 - Math.acos(cosv) / Math.PI;
  }
  function setupArcInteractions() {
    const sunSvg = $("#sunArcSvg");
    if (sunSvg) {
      const scrub = (e) => {
        const data = state.data;
        if (!data) return;
        const sr = parseHMToMin(data.sunrise), ss = parseHMToMin(data.sunset);
        if (sr == null || ss == null || ss <= sr) return;
        const p = arcFractionFromEvent(sunSvg, e);
        if (p == null) return;
        sunScrubbing = true;
        setArcDot($("#sunDot"), p);
        const el = $("#sunArcInfo");
        if (el) el.textContent = `${fmtMinutesHM(sr + p * (ss - sr))} · ≈${Math.round(sunElevationApprox(cityByKey(state.cityKey)?.lat, new Date(), p))}°`;
      };
      sunSvg.addEventListener("pointerdown", (e) => { try { sunSvg.setPointerCapture(e.pointerId); } catch (err) {} scrub(e); });
      sunSvg.addEventListener("pointermove", (e) => { if (sunScrubbing) scrub(e); });
      sunSvg.addEventListener("pointerup", () => { sunScrubbing = false; });
      sunSvg.addEventListener("pointercancel", () => { sunScrubbing = false; });
    }
    const moonSvg = $("#moonArcSvg");
    if (moonSvg) {
      const scrub = (e) => {
        const p = arcFractionFromEvent(moonSvg, e);
        if (p == null) return;
        moonScrubbing = true;
        setArcDot($("#moonDot"), p);
        const illum = (1 - Math.cos(2 * Math.PI * p)) / 2;
        const el = $("#moonArcInfo");
        if (el) el.textContent = `${moonNameForFraction(p)} · ${Math.round(illum * 100)} % · ${fmtFr1(p * 29.53058867)} j`;
      };
      moonSvg.addEventListener("pointerdown", (e) => { try { moonSvg.setPointerCapture(e.pointerId); } catch (err) {} scrub(e); });
      moonSvg.addEventListener("pointermove", (e) => { if (moonScrubbing) scrub(e); });
      moonSvg.addEventListener("pointerup", () => { moonScrubbing = false; });
      moonSvg.addEventListener("pointercancel", () => { moonScrubbing = false; });
    }
  }

  // Horloge locale de la ville affichée (tuile Clock, doc HOMEPAGE.md)
  let clockFmtCache = { key: "", fmt: null };
  function updateClock() {
    const el = $("#tileClock");
    if (!el) return;
    const tz = state.data?.timezone || undefined;
    try {
      // Formateur mis en cache (recréé seulement si fuseau/langue/cycle change) :
      // new Intl.DateTimeFormat chaque seconde coûte cher sur mobile.
      const cacheKey = `${tz || ""}|${loc()}|${units.hour}`;
      if (clockFmtCache.key !== cacheKey) {
        clockFmtCache = {
          key: cacheKey,
          fmt: new Intl.DateTimeFormat(loc(), { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: units.hour === "12" ? "h12" : "h23" }),
        };
      }
      el.textContent = clockFmtCache.fmt.format(new Date());
    } catch (e) {
      const d = new Date();
      el.textContent = [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
    }
    const sub = $("#tileClockSub");
    if (sub) sub.textContent = gmtLabel(tz) || (tz || "");
  }

  // --- Webcam la plus proche (Windy Webcams API v3) -----------------------
  // nearby=<lat>,<lon>,<rayon km>, résultats triés par distance croissante.
  // Les URLs d'images gratuites expirent après ~10 min : on recharge donc
  // l'API toutes les 10 minutes (et dès que la ville change).
  const WINDY_WEBCAMS_KEY = "IwKMGPOfD2jovoPZ80lQ8rYgddaWah6m";
  const WEBCAM_REFRESH_MS = 10 * 60 * 1000;
  let webcamLoadedFor = "", webcamLoadedAt = 0, webcamInflightKey = "";
  let currentWebcam = null;

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  function formatDistanceKm(km) {
    if (!isFinite(km)) return "—";
    if (km < 1) return `${Math.round(km * 1000)} m`;
    if (km < 10) return `${km.toFixed(1).replace(".", ",")} km`;
    return `${Math.round(km)} km`;
  }

  async function fetchNearestWebcam(city) {
    // Rayon max accepté par l'API : 250 km. Au-delà de 250 km sans webcam,
    // la tuile passe en « indisponible » plutôt que d'agrandir encore le rayon.
    for (const radiusKm of [25, 100, 250]) {
      const url = `https://api.windy.com/webcams/api/v3/webcams?nearby=${city.lat},${city.lon},${radiusKm}&limit=8&include=images,location`;
      const resp = await fetch(url, { headers: { "x-windy-api-key": WINDY_WEBCAMS_KEY } });
      if (!resp.ok) continue;
      const json = await resp.json();
      const webcams = Array.isArray(json.webcams) ? json.webcams : [];
      const usable = webcams.find((w) => {
        const img = w.images?.current?.preview || w.images?.daylight?.preview;
        const loc = w.location || {};
        return img && isFinite(loc.latitude) && isFinite(loc.longitude);
      });
      if (usable) {
        const loc = usable.location;
        return {
          id: usable.webcamId,
          title: usable.title || "Webcam",
          img: usable.images?.current?.preview || usable.images?.daylight?.preview,
          distKm: haversineKm(city.lat, city.lon, loc.latitude, loc.longitude),
        };
      }
    }
    return null;
  }

  function setWebcamTileError() {
    currentWebcam = null;
    const tile = $("#tileWebcam");
    if (tile) tile.classList.add("is-error");
    const img = $("#webcamImg");
    if (img) img.hidden = true;
    const titleEl = $("#webcamTitle");
    if (titleEl) titleEl.textContent = t("webcam_unavailable");
    const distEl = $("#webcamDist");
    if (distEl) distEl.textContent = "—";
    const link = $("#webcamLink");
    if (link) link.hidden = true;
  }

  async function loadWebcamTile(city, force) {
    if (!city || !isFinite(city.lat) || !isFinite(city.lon)) return;
    const key = `${city.lat},${city.lon}`;
    if (webcamInflightKey === key) return;
    const now = Date.now();
    if (!force && webcamLoadedFor === key && now - webcamLoadedAt < WEBCAM_REFRESH_MS) return;
    webcamInflightKey = key;
    try {
      const w = await fetchNearestWebcam(city);
      // La ville a pu changer pendant le chargement : ne pas écraser la tuile.
      const current = cityByKey(state.cityKey);
      if (!current || `${current.lat},${current.lon}` !== key) return;
      webcamLoadedFor = key;
      webcamLoadedAt = Date.now();
      if (!w) { setWebcamTileError(); return; }
      currentWebcam = w;
      const tile = $("#tileWebcam");
      if (tile) tile.classList.remove("is-error");
      const img = $("#webcamImg");
      if (img) {
        img.hidden = false;
        img.alt = w.title;
        // Param anti-cache : forcer un vrai rechargement toutes les 10 min.
        img.src = w.img + (w.img.includes("?") ? "&" : "?") + "t=" + Date.now();
      }
      const titleEl = $("#webcamTitle");
      if (titleEl) titleEl.textContent = w.title;
      const distEl = $("#webcamDist");
      if (distEl) distEl.textContent = formatDistanceKm(w.distKm);
      const link = $("#webcamLink");
      if (link && w.id != null) {
        link.href = `https://webcams.windy.com/webcams/${w.id}`;
        link.hidden = false;
      }
    } catch (e) {
      const current = cityByKey(state.cityKey);
      if (current && `${current.lat},${current.lon}` === key) {
        webcamLoadedFor = key;
        webcamLoadedAt = Date.now();
        setWebcamTileError();
      }
    } finally {
      if (webcamInflightKey === key) webcamInflightKey = "";
    }
  }

  // Barre d'outils : fond plein dès que la page défile (lisibilité sur les cartes)
  function setupToolbarScroll() {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        document.body.classList.toggle("scrolled", (window.scrollY || 0) > 24);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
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
    $("#settingsDrawer")?.classList.remove("open");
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
        + "&current=temperature_2m,weather_code,is_day&timezone=auto" + unitsQueryParams();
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
        BreetherWeatherView.registerMini(cvs, bgKind, mini.isDay, 76, 56, mini.temp);
      }
    }
  }

  function renderDrawer() {
    const list = $("#drawerList");
    list.innerHTML = allCities().map((c) => {
      const active = c.key === state.cityKey ? "active" : "";
      const isPinned = pinnedKey === c.key;
      return `<div class="drawer-item ${active}"><canvas class="city-mini" data-city-key="${c.key}" aria-hidden="true"></canvas><div class="texts" role="button" tabindex="0" onclick="app.selectCity('${c.key}')"><div class="name">${escapeHtml(cityLabel(c))}${isPinned ? `<span class="pin-badge">${pinIconSvg()}</span>` : ""}</div></div><button type="button" class="city-menu-btn" data-city-menu="${c.key}" aria-label="Options">${dotsIconSvg()}</button><div class="city-menu" data-city-menu-panel="${c.key}" hidden><button type="button" data-city-action="pin" data-city-key="${c.key}">${pinIconSvg()}<span>${isPinned ? t("menu_unpin") : t("menu_pin")}</span></button><button type="button" data-city-action="share" data-city-key="${c.key}">${shareIconSvg()}<span>${t("menu_share")}</span></button><button type="button" class="danger" data-city-action="delete" data-city-key="${c.key}">${trashIconSvg()}<span>${t("menu_delete")}</span></button></div></div>`;
    }).join("");
    // Paresseux : miniatures seulement tiroir ouvert ou grand écran.
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    if (wide || document.getElementById("drawer")?.classList.contains("open")) initMinis();
  }

  async function selectCity(key) {
    if (!cityByKey(key)) return;
    stopGeoWatch();
    state.cityKey = key;
    localStorage.setItem(CITY_KEY, key);
    closeDrawer();
    dismissWelcome();
    await render();
    renderDrawer();
  }

  // --- Recherche de villes (géocodage Open-Meteo) -------------------------
  // Miniatures animées des résultats de recherche (météo actuelle de chaque ville)
  async function initSearchMinis(box) {
    if (!box) return;
    const canvases = box.querySelectorAll(".search-mini");
    for (const cvs of canvases) {
      const lat = parseFloat(cvs.getAttribute("data-lat"));
      const lon = parseFloat(cvs.getAttribute("data-lon"));
      if (!isFinite(lat) || !isFinite(lon)) continue;
      const pseudo = { key: "s:" + lat + "," + lon, lat, lon };
      const mini = await fetchMini(pseudo);
      const bgKind = mini.condition === "thunder" ? "thunderstorm" : mini.condition;
      if (window.BreetherWeatherView && BreetherWeatherView.registerMini) {
        BreetherWeatherView.registerMini(cvs, bgKind, mini.isDay, 304, 128);
      }
      const cardBtn = cvs.closest(".search-result");
      if (cardBtn) cardBtn.classList.toggle("mini-night", !mini.isDay);
      const subEl = cvs.closest(".search-result")?.querySelector(".sub");
      if (subEl && mini.temp !== "--" && !subEl.textContent.includes("•")) {
        subEl.textContent = subEl.textContent + " • " + mini.temp + "°";
      }
    }
  }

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
        return `<button type="button" class="search-result" data-select-index="${i}"><canvas class="search-mini" data-lat="${r.lat}" data-lon="${r.lon}" aria-hidden="true"></canvas><span class="texts"><span class="name">${escapeHtml(r.name)}</span><span class="sub">${escapeHtml(sub)}</span></span></button>`;
      }).join("");
      initSearchMinis(box);
    } catch (err) {
      if (seq !== state.searchSeq) return;
      box.innerHTML = `<div class="search-empty">Recherche impossible (réseau ?)</div>`;
    }
  }

  async function selectCoordsCity(r, fromGeo) {
    if (!r || !isFinite(r.lat) || !isFinite(r.lon)) return;
    if (!fromGeo) stopGeoWatch();
    // D'abord sortir de la bienvenue : quoi qu'il arrive ensuite, l'écran
    // de sélection ne doit jamais rester en place.
    dismissWelcome();
    const entry = { key: "c" + Date.now(), name: r.name, country: r.country || "", lat: r.lat, lon: r.lon };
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

  async function selectSearchedCity(index) {
    const r = state.searchResults[index];
    if (r) await selectCoordsCity(r, false);
  }

  // --- Ma position : géolocalisation + suivi si l'utilisateur se déplace ---
  let geoWatchId = null;
  let geoLast = null;
  function stopGeoWatch() {
    if (geoWatchId != null && navigator.geolocation) {
      try { navigator.geolocation.clearWatch(geoWatchId); } catch (e) {}
    }
    geoWatchId = null;
    geoLast = null;
  }

  function flashLocateError() {
    document.querySelectorAll(".search-locate-btn").forEach((btn) => {
      btn.classList.add("is-error");
      setTimeout(() => btn.classList.remove("is-error"), 3000);
    });
  }

  // Barre de recherche : l'icône « Ma position » laisse place à la loupe
  // dès la saisie ; la loupe ferme le clavier sur mobile (blur de l'input).
  function setupSearchBars() {
    document.querySelectorAll(".search-wrap").forEach((wrap) => {
      const input = wrap.querySelector("input");
      const locateBtn = wrap.querySelector(".search-locate-btn");
      const submitBtn = wrap.querySelector(".search-submit-btn");
      if (!input || !locateBtn || !submitBtn) return;
      const sync = () => {
        const hasText = input.value.length > 0;
        locateBtn.hidden = hasText;
        submitBtn.hidden = !hasText;
      };
      input.addEventListener("input", sync);
      submitBtn.addEventListener("click", () => input.blur());
      sync();
    });
  }

  async function reverseGeocode(lat, lon) {
    try {
      const resp = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=fr`);
      if (!resp.ok) throw new Error("reverse geocode HTTP " + resp.status);
      const j = await resp.json();
      return {
        name: j.city || j.locality || j.principalSubdivision || t("locate_fallback"),
        country: j.countryName || "",
        lat, lon,
      };
    } catch (e) {
      return { name: t("locate_fallback"), country: "", lat, lon };
    }
  }

  async function applyGeoPosition(lat, lon) {
    geoLast = { lat, lon };
    const place = await reverseGeocode(lat, lon);
    await selectCoordsCity(place, true);
  }

  function startGeoWatch() {
    if (geoWatchId != null || !navigator.geolocation) return;
    geoWatchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        if (geoLast && haversineKm(geoLast.lat, geoLast.lon, lat, lon) > 2) applyGeoPosition(lat, lon);
      },
      () => { stopGeoWatch(); },
      { enableHighAccuracy: false, timeout: 20000, maximumAge: 30000 }
    );
  }

  function locateMe() {
    if (!navigator.geolocation) { flashLocateError(); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => { applyGeoPosition(pos.coords.latitude, pos.coords.longitude).then(startGeoWatch); },
      () => flashLocateError(),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  // --- Partage : bouton barre d'outils (lien de la ville) + carte image ---
  async function shareCurrent() {
    const btn = $("#shareBtn");
    if (state.cityKey) await shareCity(state.cityKey);
    if (btn) {
      btn.classList.add("copied");
      setTimeout(() => btn.classList.remove("copied"), 1600);
    }
  }

  async function shareWeatherCard() {
    const data = state.data;
    const city = cityByKey(state.cityKey);
    if (!city || !data) return;
    const W = 1200, H = 630;
    const cvs = document.createElement("canvas");
    cvs.width = W; cvs.height = H;
    const ctx = cvs.getContext("2d");
    const rootStyle = getComputedStyle(document.documentElement);
    const top = rootStyle.getPropertyValue("--sky-top").trim() || "#5E68BD";
    const mid = rootStyle.getPropertyValue("--sky-mid").trim() || "#8FA8D8";
    const bot = rootStyle.getPropertyValue("--sky-bot").trim() || "#DFE9F5";
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, top); grad.addColorStop(0.55, mid); grad.addColorStop(1, bot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.textAlign = "center";
    ctx.font = "600 54px system-ui, sans-serif";
    ctx.fillText(city.name, W / 2, 150);
    ctx.font = "400 34px system-ui, sans-serif";
    if (city.country) ctx.fillText(city.country, W / 2, 200);
    ctx.font = "800 240px system-ui, sans-serif";
    ctx.fillText(`${data.temp}°`, W / 2, 400);
    ctx.font = "400 44px system-ui, sans-serif";
    ctx.fillText(cityConditionLabel(data.condition), W / 2, 468);
    ctx.font = "400 34px system-ui, sans-serif";
    const hl = units.temp === "f" ? `${data.tempMax}°F / ${data.tempMin}°F` : `${data.tempMax}°C / ${data.tempMin}°C`;
    ctx.fillText(hl, W / 2, 522);
    ctx.font = "600 28px system-ui, sans-serif";
    ctx.fillText("Breether", W / 2, H - 42);
    const blob = await new Promise((res) => cvs.toBlob(res, "image/png"));
    if (!blob) return;
    const file = new File([blob], "breether-meteo.png", { type: "image/png" });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: "Breether" });
        return;
      }
      throw new Error("cannot share files");
    } catch (e) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "breether-meteo.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    }
  }

  // Sortie de la page de bienvenue : glissement (mobile) ou rétraction en
  // tiroir (grand écran, l'overlay se replie sur le tiroir permanent).
  // Retour à la bienvenue après suppression de la dernière ville : mêmes
  // positions que l'animation de sortie (dismissWelcome), jouée à l'envers —
  // glissée depuis le haut sur mobile, logo/recherche qui reviennent du
  // tiroir vers le centre sur grand écran.
  function showWelcomeAgain() {
    syncCityUrl(null); // plus de ville : l'URL redevient celle de l'accueil
    const w = $("#welcome");
    if (w) {
      w.classList.remove("hidden");
      w.style.display = "";
      w.style.pointerEvents = "";
    }
    document.body.classList.remove("welcome-leaving");
    document.body.classList.add("welcome-active", "welcome-entering");
    if (w) void w.offsetWidth; // forcer le layout pour que la transition parte des positions inversées
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.body.classList.remove("welcome-entering");
    }));
    if (window.BreetherWeatherView && BreetherWeatherView.startWelcomeCycle) {
      BreetherWeatherView.startWelcomeCycle();
    }
  }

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
      const actionBtn = e.target.closest("[data-city-action]");
      if (actionBtn) {
        const key = actionBtn.getAttribute("data-city-key");
        const action = actionBtn.getAttribute("data-city-action");
        if (action === "pin") setPinned(key);
        else if (action === "share") shareCity(key);
        else if (action === "delete") deleteCity(key);
        return;
      }
      const menuBtn = e.target.closest("[data-city-menu]");
      if (menuBtn) {
        e.stopPropagation();
        toggleCityMenu(menuBtn.getAttribute("data-city-menu"));
        return;
      }
      if (!e.target.closest(".city-menu")) closeAllCityMenus();
      const btn = e.target.closest("[data-select-index]");
      if (!btn) return;
      e.preventDefault();
      selectSearchedCity(Number(btn.getAttribute("data-select-index")));
    });
  }

  function init() {
    setupResultDelegation();
    loadSettings();
    applyI18n();
    try {
      const qs = new URLSearchParams(location.search);
      const cc = qs.get("city");
      if (cc) {
        const parts = cc.split(",").map(Number);
        if (parts.length === 2 && isFinite(parts[0]) && isFinite(parts[1])) {
          // Ville déjà en historique (favori rouvert) : réutiliser sa clé,
          // sinon cityByKey() échoue et on retombe sur l'écran de bienvenue.
          const existing = historyCities.find((c) => Math.abs(c.lat - parts[0]) < 0.0001 && Math.abs(c.lon - parts[1]) < 0.0001);
          if (existing) {
            state.cityKey = existing.key;
          } else {
            const entry = { key: "c" + Date.now(), name: qs.get("name") || "Ville", country: qs.get("country") || "", lat: parts[0], lon: parts[1] };
            customCity = entry;
            historyCities.unshift(entry);
            historyCities = historyCities.slice(0, 8);
            saveHistory();
            state.cityKey = entry.key;
          }
        }
      }
    } catch (e) {}
    setupSettings();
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
    setupToolbarScroll();
    setupTrendDrag();
    setupTrendHover();
    setupArcInteractions();
    setupSearchBars();
    setupWindCompass();
    setupDetailSwipe();

    // Toutes les tuiles sont tapables -> page détail de la mesure (doc Breezy).
    // Branchement par clé data-tile (et non par position) : l'ordre
    // personnalisé des tuiles ne peut pas les permuter.
    applyTilesLayout();
    document.querySelectorAll("#tilesGrid .tile[data-tile]").forEach((tile) => {
      const def = TILE_DEFS.find((d) => d.key === tile.dataset.tile);
      if (def && def.measure) tile.addEventListener("click", () => app.openDetailMeasure(def.measure));
    });
    updateClock();
    setInterval(updateClock, 1000);
    // Webcam : recharge forcée toutes les 10 minutes (URLs d'images temporaires)
    setInterval(() => { const c = cityByKey(state.cityKey); if (c) loadWebcamTile(c, true); }, WEBCAM_REFRESH_MS);
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeWebcamView(); });
    // Raccourci PWA « Ma position » (?locate=1) : lancer la géolocalisation.
    try { if (new URLSearchParams(location.search).get("locate") === "1") setTimeout(() => locateMe(), 400); } catch (e) {}
    // PWA : service worker (cache hors-ligne) + bouton d'installation.
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => { navigator.serviceWorker.register("sw.js").catch(() => {}); });
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      const row = $("#installRow");
      if (row) row.hidden = false;
    });
    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      const row = $("#installRow");
      if (row) row.hidden = true;
    });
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


    document.querySelectorAll("[role='button']").forEach((el) => {
      el.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); el.click(); }
      });
    });
  }

  return { init, toggleDrawer, closeDrawer, selectCity, selectSearchedCity, locateMe, shareCurrent, shareWeatherCard, openWebcamView, closeWebcamView, refreshWebcamView, refresh, toggleTheme, openDetail, openDetailMeasure, openHour, setDetailDay, setMeasure, setDataMode, toggleMeasureMenu, showHome, toggleCityMenu, setPinned, shareCity, deleteCity };
})();

// Exposition explicite pour les handlers inline (onclick="app.…") :
// certains navigateurs ne résolvent pas les const globaux depuis ces handlers.
window.app = app;

document.addEventListener("DOMContentLoaded", app.init);
