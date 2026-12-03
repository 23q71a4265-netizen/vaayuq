# VaayuQ – Air & Water Quality Monitor

Map-first web app built for **Bharat Antariksh Hackathon 2025**.
It shows live air quality, 7-day trends, likely pollution causes, river levels and proven clean-up solutions, with a focus on Indian cities.

## Features

- **Live map:** 38 cities (21 Indian) colour-coded by AQI. Click anywhere for data at that exact point.
- **Search:** cities and rivers, with keyboard navigation.
- **Trends:** 24-hour line and 7-day bar charts for AQI or PM2.5, plus the cleanest and worst hour of the day.
- **Causes:** rule-based "likely drivers" from live data (smoke vs dust, NO₂, calm winds, humidity, crop-burning and inversion seasons, overnight build-up), plus common sources.
- **Water:** 13 river gauge points on major Indian rivers. Today's flow vs the 5-year seasonal normal, a 30-day + 7-day forecast chart, rainfall, water pollution types, causes and precautions.
- **Act, matched to each city:** every Indian city has a profile (coastal, port, heavy industry, coal, Indo-Gangetic Plain, winter inversion, household fuel, traffic, dust, river) and its official NCAP PM10 record (2017-18 vs 2023-24). The app ranks 13 sourced case studies by shared traits (e.g. Visakhapatnam → Kitakyushu, LA/Long Beach ports, Ulsan; Patna → Beijing, Delhi CNG, Kraków), picks an Indian peer with the same traits that improved under NCAP (e.g. Thoothukudi, Varanasi), and builds an action plan where each step names the city that proved it.
- **From space:** NOAA-20 VIIRS aerosol layer and a live AOD → PM2.5 regression.
- **Responsive:** floating side sheet on desktop, draggable bottom sheet on phones.

## Data sources

| Data | Source | Key needed |
|------|--------|-----------|
| Air quality + hourly history (CAMS model) | [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) | No |
| Weather, rainfall | [Open-Meteo Forecast API](https://open-meteo.com/en/docs) | No |
| River discharge (GloFAS model) | [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api) | No |
| Satellite AOD tiles | [NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) – `VIIRS_NOAA20_AOD_Deep_Blue_Land_Ocean` | No |
| Base map | OpenStreetMap via Leaflet | No |
| Charts | Chart.js 4 | – |

Case-study figures link to their official or research sources inside the app (`js/data.js`).

## Project structure

```
index.html      page shell
css/styles.css  design system and layout
js/data.js      cities, rivers, content, case studies
js/app.js       map, API calls, charts, views
```

## Run locally

No build step:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Notes and limits

- AQI shown is the **US EPA AQI**, not India's CPCB NAQI.
- City values come from the CAMS model, not ground stations.
- River flow is modelled discharge (GloFAS), not a gauge-station water level.
- "Likely drivers" are rule-based, not a formal source-apportionment study.
- The playbook and timing calendar are VaayuQ suggestions drawn from the case studies.
- The free Open-Meteo tier limits requests per minute; heavy simultaneous use may briefly show a "busy" message.

## Roadmap

- India NAQI calculation from CPCB breakpoints.
- CPCB ground-station data and ISRO MOSDAC INSAT-3DR AOD.
- ML model for PM2.5 trained on station data.
- Water quality (BOD, DO, coliform) from CPCB monitoring.
