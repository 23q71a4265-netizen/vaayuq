# VaayuQ – AirVision Monitor

Web-based air quality monitor built for **Bharat Antariksh Hackathon 2025**.
It shows live air quality, weather and satellite aerosol data on an interactive map, with a focus on Indian cities.

## Features

- **Mission-control UI:** dark space theme, animated AQI gauge, live KPI cards, city search, India/World rankings, mobile-friendly layout.
- **Live data** for 38 cities (20 Indian, 18 global), refreshed every 30 minutes.
- **Click anywhere** on the map to fetch real conditions for that exact point.
- **Pollutants:** US AQI, PM2.5, PM10, NO₂, O₃, dust, aerosol optical depth (AOD).
- **Weather:** temperature, humidity, wind speed.
- **Satellite AOD layer:** daily NOAA-20 VIIRS Deep Blue aerosol optical depth from NASA GIBS.
- **AOD → PM2.5 estimate:** a linear regression fitted live across all cities, showing how satellite-style AOD can estimate ground-level PM2.5.

## Data sources

| Data | Source | Key needed |
|------|--------|-----------|
| Air quality (CAMS model) | [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) | No |
| Weather | [Open-Meteo Forecast API](https://open-meteo.com/en/docs) | No |
| Satellite AOD tiles | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) – `VIIRS_NOAA20_AOD_Deep_Blue_Land_Ocean` | No |
| Base map | OpenStreetMap via Leaflet | No |

## Run locally

No build step. Open `index.html` in a browser, or serve it:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Notes and limits

- AQI shown is the **US EPA AQI**, not India's CPCB NAQI.
- City values come from the CAMS forecast model, not ground stations.
- The AOD → PM2.5 model is a prototype. Real training should use CPCB ground-station PM2.5 paired with satellite AOD (e.g. INSAT-3D/3DR via MOSDAC, or MODIS/VIIRS).

## Roadmap

- 24-hour and 7-day trend charts per city.
- India NAQI calculation.
- ISRO MOSDAC INSAT-3DR AOD integration.
- ML model trained on CPCB station data.
- Split CSS/JS into separate files; deploy on GitHub Pages.
