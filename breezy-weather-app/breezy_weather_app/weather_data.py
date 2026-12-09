"""Récupération des données météo via Open-Meteo (API gratuite, sans clé)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional

import requests


@dataclass
class City:
    key: str
    name: str
    country: str
    lat: float
    lon: float


CITIES = [
    City("paris", "Paris", "France", 48.8566, 2.3522),
    City("lyon", "Lyon", "France", 45.7640, 4.8357),
    City("marseille", "Marseille", "France", 43.2965, 5.3698),
    City("london", "Londres", "Royaume-Uni", 51.5074, -0.1278),
    City("newyork", "New York", "États-Unis", 40.7128, -74.0060),
    City("tokyo", "Tokyo", "Japon", 35.6762, 139.6503),
]


def city_by_key(key: str) -> City:
    for c in CITIES:
        if c.key == key:
            return c
    return CITIES[0]


# Codes WMO Open-Meteo -> icône météo (noms utilisés par l'UI)
WEATHER_CODE_MAP = {
    0: "clear",
    1: "partly", 2: "partly", 3: "cloudy",
    45: "fog", 48: "fog",
    51: "rain", 53: "rain", 55: "rain", 56: "rain", 57: "rain",
    61: "rain", 63: "rain", 65: "rain", 66: "rain", 67: "rain",
    71: "snow", 73: "snow", 75: "snow", 77: "snow", 85: "snow", 86: "snow",
    80: "rain", 81: "rain", 82: "rain",
    95: "thunder", 96: "thunder", 99: "thunder",
}


def code_to_icon(code: Optional[int]) -> str:
    return WEATHER_CODE_MAP.get(code or 3, "cloudy")


def condition_label(icon: str) -> str:
    labels = {
        "clear": "Ensoleillé",
        "partly": "Partiellement nuageux",
        "cloudy": "Nuageux",
        "rain": "Pluie",
        "snow": "Neige",
        "thunder": "Orage",
        "fog": "Brouillard",
        "haze": "Brume",
        "wind": "Vent",
    }
    return labels.get(icon, "Nuageux")


@dataclass
class WeatherData:
    name: str
    country: str
    condition: str
    temp: float
    feels_like: float
    temp_max: float
    temp_min: float
    aqi: int
    sunrise: str
    sunset: str
    wind: str
    humidity: str
    pressure: str
    uv: str
    visibility: str
    precip: str
    updated: str


def fetch_weather(city: City) -> WeatherData:
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={city.lat}&longitude={city.lon}"
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,"
        "weather_code,pressure_msl,wind_speed_10m,uv_index,visibility,"
        "precipitation,european_aqi"
        "&hourly=temperature_2m,weather_code"
        "&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset"
        "&timezone=auto"
    )
    resp = requests.get(url, timeout=15)
    resp.raise_for_status()
    data = resp.json()

    cur = data.get("current", {})
    daily = data.get("daily", {})

    condition = code_to_icon(cur.get("weather_code"))
    temp = round(cur.get("temperature_2m", 0))
    feels = round(cur.get("apparent_temperature", 0))
    tmax = round(daily.get("temperature_2m_max", [temp + 4])[0])
    tmin = round(daily.get("temperature_2m_min", [temp - 4])[0])
    aqi = cur.get("european_aqi", 0) or 0

    sunrise = daily.get("sunrise", [""])[0]
    sunset = daily.get("sunset", [""])[0]

    return WeatherData(
        name=city.name,
        country=city.country,
        condition=condition,
        temp=temp,
        feels_like=feels,
        temp_max=tmax,
        temp_min=tmin,
        aqi=aqi,
        sunrise=sunrise[11:16] if sunrise else "--:--",
        sunset=sunset[11:16] if sunset else "--:--",
        wind=f"{round(cur.get('wind_speed_10m', 0))} km/h",
        humidity=f"{cur.get('relative_humidity_2m', 0)}%",
        pressure=f"{round(cur.get('pressure_msl', 1013))} hPa",
        uv=str(round(cur.get("uv_index", 0))),
        visibility=f"{round(cur.get('visibility', 10000) / 1000)} km",
        precip=f"{cur.get('precipitation', 0)} mm",
        updated="just now",
    )
