// VaayuQ app: map, live data, trends, causes, water and solutions.
(() => {
    'use strict';

    // ======================= Config =======================
    const AQ_API = 'https://air-quality-api.open-meteo.com/v1/air-quality';
    const WX_API = 'https://api.open-meteo.com/v1/forecast';
    const FLOOD_API = 'https://flood-api.open-meteo.com/v1/flood';
    const AQ_VARS = 'us_aqi,pm2_5,pm10,nitrogen_dioxide,ozone,aerosol_optical_depth,dust';
    const WX_VARS = 'temperature_2m,relative_humidity_2m,wind_speed_10m';
    const REFRESH_MS = 30 * 60 * 1000;
    const INDIA_VIEW = { center: [22.5, 80], zoom: 5 };

    const { cities, rivers, WHO, aqiBands } = VQ;

    // ======================= State =======================
    const state = {
        cityData: [],
        aodModel: null,
        view: { type: 'home' },     // home | topic | place | river
        tab: 'overview',
        trendRange: '24h',
        trendMetric: 'aqi',
        rankOrder: 'worst',
        caseFilter: 'all',
        trendCache: new Map(),
        riverCache: new Map(),
        charts: []
    };

    // ======================= Helpers =======================
    const $ = id => document.getElementById(id);
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (v, d = 0) => (v == null || Number.isNaN(v) || !Number.isFinite(Number(v))) ? '–' : Number(v).toFixed(d);
    const bandIndex = aqi => aqi == null ? -1 : aqiBands.findIndex(b => aqi <= b.max);
    const band = aqi => aqi == null ? { color: '#94a3b8', label: 'No data' } : aqiBands[bandIndex(aqi)];
    const textColor = c => c === '#eab308' ? '#a16207' : c;
    const tint = (hex, a) => {
        const n = parseInt(hex.slice(1), 16);
        return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
    };
    const kmBetween = (a, b) => {
        const R = 6371, toR = x => x * Math.PI / 180;
        const dLat = toR(b.lat - a.lat), dLng = toR(b.lng - a.lng);
        const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
        return 2 * R * Math.asin(Math.sqrt(h));
    };
    const ICONS = {
        back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
        chev: '<svg class="chev" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>'
    };

    async function fetchJSON(url) {
        const res = await fetch(url);
        if (res.status === 429) throw new Error('The data service is busy. Please try again in a minute.');
        if (!res.ok) throw new Error('Data request failed (HTTP ' + res.status + ').');
        return res.json();
    }

    function setStatus(text, kind = 'ok') {
        $('status-text').textContent = text;
        $('status').className = 'status' + (kind === 'ok' ? '' : ' ' + kind);
    }

    // ======================= Map =======================
    const map = L.map('map', { zoomControl: false, worldCopyJump: true }).setView(INDIA_VIEW.center, INDIA_VIEW.zoom);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors', maxZoom: 18
    }).addTo(map);

    const satDate = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
    const aodLayer = L.tileLayer(
        'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_AOD_Deep_Blue_Land_Ocean/default/' +
        satDate + '/GoogleMapsCompatible_Level6/{z}/{y}/{x}.png',
        { attribution: 'AOD: NASA GIBS / NOAA-20 VIIRS', maxNativeZoom: 6, maxZoom: 18, opacity: 0.65 });
    $('aod-date').textContent = satDate;

    const airLayer = L.layerGroup().addTo(map);
    const riverLayer = L.layerGroup();
    let clickPin = null;

    function renderAirMarkers() {
        airLayer.clearLayers();
        state.cityData.forEach(c => {
            const b = band(c.aqi);
            const m = L.circleMarker([c.lat, c.lng], {
                radius: 10, fillColor: b.color, color: '#fff', weight: 2, opacity: 1, fillOpacity: 0.9,
                bubblingMouseEvents: false
            });
            m.bindTooltip(`<b>${esc(c.name)}</b><br>AQI ${fmt(c.aqi)} · ${b.label}`, { className: 'vq-tip', direction: 'top', offset: [0, -8] });
            m.on('click', () => openPlace(c));
            airLayer.addLayer(m);
        });
    }

    function renderRiverMarkers() {
        riverLayer.clearLayers();
        rivers.forEach(r => {
            const icon = L.divIcon({ className: '', html: '<div class="river-pin"><span>💧</span></div>', iconSize: [26, 26], iconAnchor: [13, 26] });
            const m = L.marker([r.lat, r.lng], { icon, bubblingMouseEvents: false, title: r.name + ' ' + r.place });
            m.bindTooltip(`<b>${esc(r.name)}</b> ${esc(r.place)}`, { className: 'vq-tip', direction: 'top', offset: [0, -24] });
            m.on('click', () => openRiver(r));
            riverLayer.addLayer(m);
        });
    }
    renderRiverMarkers();

    function setPin(lat, lng) {
        if (clickPin) map.removeLayer(clickPin);
        clickPin = L.marker([lat, lng], {
            interactive: false,
            icon: L.divIcon({ className: '', html: '<div class="click-pin"></div>', iconSize: [16, 16], iconAnchor: [8, 8] })
        }).addTo(map);
    }
    function clearPin() { if (clickPin) { map.removeLayer(clickPin); clickPin = null; } }

    // ======================= Data =======================
    async function fetchCurrent(points) {
        const lat = points.map(p => p.lat.toFixed(4)).join(',');
        const lng = points.map(p => p.lng.toFixed(4)).join(',');
        const q = `latitude=${lat}&longitude=${lng}`;
        const [aq, wx] = await Promise.all([
            fetchJSON(`${AQ_API}?${q}&current=${AQ_VARS}`),
            fetchJSON(`${WX_API}?${q}&current=${WX_VARS}`)
        ]);
        const A = Array.isArray(aq) ? aq : [aq], W = Array.isArray(wx) ? wx : [wx];
        return points.map((p, i) => {
            const a = (A[i] && A[i].current) || {}, w = (W[i] && W[i].current) || {};
            return {
                ...p, time: a.time,
                aqi: a.us_aqi, pm25: a.pm2_5, pm10: a.pm10, no2: a.nitrogen_dioxide, o3: a.ozone,
                aod: a.aerosol_optical_depth, dust: a.dust,
                temp: w.temperature_2m, humidity: w.relative_humidity_2m, wind: w.wind_speed_10m
            };
        });
    }

    function fitAodModel(rows) {
        const pts = rows.filter(r => r.aod != null && r.pm25 != null);
        const n = pts.length;
        if (n < 5) return null;
        const mx = pts.reduce((s, r) => s + r.aod, 0) / n, my = pts.reduce((s, r) => s + r.pm25, 0) / n;
        let sxy = 0, sxx = 0, syy = 0;
        pts.forEach(r => { sxy += (r.aod - mx) * (r.pm25 - my); sxx += (r.aod - mx) ** 2; syy += (r.pm25 - my) ** 2; });
        if (!sxx || !syy) return null;
        const a = sxy / sxx;
        return { a, b: my - a * mx, r2: sxy * sxy / (sxx * syy), n };
    }

    // Hourly AQI & PM2.5 for the past 7 days, cut at the current local hour.
    async function getTrend(p) {
        const key = p.lat.toFixed(3) + ',' + p.lng.toFixed(3);
        if (state.trendCache.has(key)) return state.trendCache.get(key);
        const d = await fetchJSON(`${AQ_API}?latitude=${p.lat}&longitude=${p.lng}&hourly=us_aqi,pm2_5&past_days=7&forecast_days=1&timezone=auto`);
        const nowLocal = new Date(Date.now() + d.utc_offset_seconds * 1000).toISOString().slice(0, 13);
        const rows = d.hourly.time.map((t, i) => ({ t, aqi: d.hourly.us_aqi[i], pm25: d.hourly.pm2_5[i] }))
            .filter(r => r.t.slice(0, 13) <= nowLocal && r.aqi != null);
        if (!rows.length) throw new Error('No trend data for this location.');
        state.trendCache.set(key, rows);
        return rows;
    }

    // Daily river discharge for ~5 years + 7-day forecast; compares today with the seasonal normal.
    async function getRiver(r) {
        const key = r.lat + ',' + r.lng;
        if (state.riverCache.has(key)) return state.riverCache.get(key);
        const today = new Date();
        const start = new Date(today); start.setFullYear(start.getFullYear() - 5);
        const end = new Date(today.getTime() + 7 * 864e5);
        const iso = x => x.toISOString().slice(0, 10);
        const d = await fetchJSON(`${FLOOD_API}?latitude=${r.lat}&longitude=${r.lng}&daily=river_discharge&start_date=${iso(start)}&end_date=${iso(end)}`);
        const t = d.daily.time, q = d.daily.river_discharge;
        const todayIso = iso(today);
        let ti = t.indexOf(todayIso);
        if (ti < 0) ti = Math.max(0, t.findIndex(x => x > todayIso) - 1);

        // Seasonal normal: median flow within ±15 days of today's date in earlier years.
        const doy = x => { const dt = new Date(x + 'T00:00:00Z'); return Math.floor((dt - Date.UTC(dt.getUTCFullYear(), 0, 0)) / 864e5); };
        const todayDoy = doy(todayIso);
        const thisYear = todayIso.slice(0, 4);
        const same = [];
        t.forEach((x, i) => {
            if (x.slice(0, 4) === thisYear || q[i] == null) return;
            const diff = Math.abs(doy(x) - todayDoy);
            if (Math.min(diff, 365 - diff) <= 15) same.push(q[i]);
        });
        same.sort((a, b) => a - b);
        const normal = same.length ? same[Math.floor(same.length / 2)] : null;
        const now = q[ti];
        const ratio = normal ? now / normal : null;
        const from = Math.max(0, ti - 30);
        const series = t.slice(from).map((x, i) => ({ t: x, q: q[from + i], forecast: x > todayIso }));
        const out = { now, normal, ratio, series, river: r };
        state.riverCache.set(key, out);
        return out;
    }

    async function getRain(p) {
        const d = await fetchJSON(`${WX_API}?latitude=${p.lat}&longitude=${p.lng}&daily=precipitation_sum&past_days=7&forecast_days=1&timezone=auto`);
        return d.daily.precipitation_sum.slice(0, 7).reduce((s, v) => s + (v || 0), 0);
    }

    function riverStatus(ratio) {
        if (ratio == null) return { label: 'Unknown', color: '#64748b', text: 'Not enough history to compare.' };
        if (ratio < 0.5) return { label: 'Low flow', color: '#d97706', text: 'Less water to dilute sewage and effluent, so pollution concentrates.' };
        if (ratio <= 1.5) return { label: 'Normal', color: '#16a34a', text: 'Flow is close to usual for this time of year.' };
        if (ratio <= 3) return { label: 'High flow', color: '#0891b2', text: 'Above-normal flow. Runoff can wash street waste and farm chemicals in.' };
        return { label: 'Very high', color: '#dc2626', text: 'Far above normal. Watch for flood alerts from local authorities.' };
    }

    function nearestRiver(p) {
        return rivers.map(r => ({ r, km: kmBetween(p, r) })).sort((a, b) => a.km - b.km)[0];
    }

    // ======================= Likely drivers (rule-based) =======================
    function likelyDrivers(c, trend) {
        const out = [];
        const month = new Date().getMonth(); // 0 = Jan
        const inNorthIndia = c.lat > 23.5 && c.lng > 68 && c.lng < 89;
        const ratio = c.pm25 != null && c.pm10 ? c.pm25 / c.pm10 : null;

        if (ratio != null && ratio >= 0.6 && c.pm25 > 25)
            out.push(['hi', 'Combustion smoke', `PM2.5 makes up ${Math.round(Math.min(ratio, 1) * 100)}% of PM10. Fine smoke like this usually comes from vehicles, biomass or waste burning, and industry.`]);
        if (ratio != null && ratio < 0.45 && c.pm10 > 50)
            out.push(['md', 'Coarse dust', `Most particles are coarse (PM10 ${fmt(c.pm10)} µg/m³). Likely road and construction dust or windblown soil.`]);
        if (c.dust > 30)
            out.push(['hi', 'Mineral dust', `Desert or soil dust at ${fmt(c.dust)} µg/m³ is adding to particle levels.`]);
        if (c.no2 > WHO.no2 * 1.6)
            out.push(['hi', 'Traffic & fuel burning', `NO₂ is ${fmt(c.no2 / WHO.no2, 1)}× the WHO guideline. NO₂ comes mainly from vehicle exhaust and power plants.`]);
        else if (c.no2 > WHO.no2)
            out.push(['md', 'Traffic emissions', `NO₂ is above the WHO guideline (${fmt(c.no2, 1)} µg/m³), a sign of road traffic.`]);
        if (c.wind != null && c.wind < 8)
            out.push(['md', 'Calm air', `Wind is only ${fmt(c.wind)} km/h, so pollution is not being blown away.`]);
        if (c.humidity > 75 && c.pm25 > 35)
            out.push(['md', 'Humid haze', `Humidity of ${fmt(c.humidity)}% helps fine particles swell into thick haze.`]);
        if (inNorthIndia && (month === 9 || month === 10))
            out.push(['hi', 'Crop-burning season', 'October–November is peak stubble burning in Punjab and Haryana. Smoke drifts across the Indo-Gangetic Plain.']);
        if (c.lat > 20 && [10, 11, 0, 1].includes(month))
            out.push(['md', 'Winter inversion', 'Cold winter nights trap a layer of polluted air close to the ground.']);
        if (trend && trend.length > 48) {
            const byHour = Array.from({ length: 24 }, () => []);
            trend.forEach(r => byHour[+r.t.slice(11, 13)].push(r.aqi));
            const avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0;
            const night = avg([...byHour.slice(0, 7), ...byHour.slice(21)].flat());
            const noon = avg(byHour.slice(12, 17).flat());
            if (noon && night > noon * 1.25)
                out.push(['md', 'Builds up overnight', `Over the past week, AQI averaged ${fmt(night)} at night vs ${fmt(noon)} in the afternoon. Night-time inversions trap pollution near the ground.`]);
        }
        if (!out.length) out.push(['lo', 'No strong local driver', 'Current readings do not point to a dominant local source. Air is mixing well.']);
        return out;
    }

    // ======================= Charts =======================
    function destroyCharts() { state.charts.forEach(c => c.destroy()); state.charts = []; }

    function drawTrendChart(canvas, rows) {
        const metric = state.trendMetric;
        const label = metric === 'aqi' ? 'US AQI' : 'PM2.5 µg/m³';
        let labels, values, type;
        if (state.trendRange === '24h') {
            const last = rows.slice(-24);
            labels = last.map(r => r.t.slice(11, 16));
            values = last.map(r => metric === 'aqi' ? r.aqi : r.pm25);
            type = 'line';
        } else {
            const days = new Map();
            rows.forEach(r => {
                const k = r.t.slice(0, 10);
                if (!days.has(k)) days.set(k, []);
                days.get(k).push(metric === 'aqi' ? r.aqi : r.pm25);
            });
            const keys = [...days.keys()].slice(-7);
            labels = keys.map(k => new Date(k + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' }));
            values = keys.map(k => { const a = days.get(k).filter(v => v != null); return a.length ? a.reduce((s, v) => s + v, 0) / a.length : null; });
            type = 'bar';
        }
        const colors = values.map(v => metric === 'aqi' ? band(v).color : (v <= WHO.pm25 ? '#22c55e' : v <= 35 ? '#eab308' : v <= 55 ? '#f97316' : '#ef4444'));
        const ctx = canvas.getContext('2d');
        const grad = ctx.createLinearGradient(0, 0, 0, 210);
        grad.addColorStop(0, 'rgba(37,99,235,0.22)');
        grad.addColorStop(1, 'rgba(37,99,235,0)');
        const chart = new Chart(ctx, {
            type,
            data: {
                labels,
                datasets: [{
                    label, data: values,
                    borderColor: type === 'line' ? '#2563eb' : colors,
                    backgroundColor: type === 'line' ? grad : colors.map(c => tint(c, 0.85)),
                    pointBackgroundColor: colors, pointBorderColor: '#fff', pointRadius: 3, pointHoverRadius: 5,
                    borderWidth: 2, tension: 0.35, fill: type === 'line', borderRadius: 6, maxBarThickness: 34
                }]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: { callbacks: { label: c => `${label}: ${fmt(c.parsed.y, metric === 'aqi' ? 0 : 1)}` } }
                },
                scales: {
                    x: { grid: { display: false }, ticks: { maxTicksLimit: 8, color: '#64748b', font: { size: 11 } } },
                    y: { beginAtZero: type === 'bar', grace: '10%', grid: { color: '#eef2f7' }, ticks: { color: '#64748b', font: { size: 11 } } }
                }
            }
        });
        state.charts.push(chart);
        return values;
    }

    function drawRiverChart(canvas, data) {
        const labels = data.series.map(s => new Date(s.t + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }));
        const past = data.series.map(s => s.forecast ? null : s.q);
        const fut = data.series.map((s, i) => (s.forecast || (data.series[i + 1] && data.series[i + 1].forecast)) ? s.q : null);
        const chart = new Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels,
                datasets: [
                    { label: 'Flow (model)', data: past, borderColor: '#0891b2', backgroundColor: 'rgba(8,145,178,0.12)', fill: true, tension: 0.3, pointRadius: 0, borderWidth: 2 },
                    { label: 'Forecast', data: fut, borderColor: '#0891b2', borderDash: [5, 4], pointRadius: 0, borderWidth: 2, tension: 0.3 },
                    { label: 'Seasonal normal', data: data.series.map(() => data.normal), borderColor: '#94a3b8', borderDash: [2, 3], pointRadius: 0, borderWidth: 1.5 }
                ]
            },
            options: {
                responsive: true, maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { position: 'bottom', labels: { boxWidth: 10, boxHeight: 2, font: { size: 11 }, color: '#475569' } },
                    tooltip: { filter: i => i.parsed.y != null, callbacks: { label: c => `${c.dataset.label}: ${fmt(c.parsed.y)} m³/s` } }
                },
                scales: {
                    x: { grid: { display: false }, ticks: { maxTicksLimit: 6, color: '#64748b', font: { size: 11 } } },
                    y: { beginAtZero: true, grid: { color: '#eef2f7' }, ticks: { color: '#64748b', font: { size: 11 } } }
                }
            }
        });
        state.charts.push(chart);
    }

    // ======================= Sheet rendering =======================
    const content = () => $('sheet-content');
    function scrollTop() { $('sheet-scroll').scrollTop = 0; }

    function header({ title, sub, pill, back = true, tabs }) {
        return `
        <div class="sh-head">
            <div class="sh-top">
                ${back ? `<button class="icon-btn back-btn" type="button" data-act="home" aria-label="Back to overview">${ICONS.back}</button>` : ''}
                <div class="grow">
                    <h2>${title}</h2>
                    ${sub ? `<div class="sh-sub">${sub}</div>` : ''}
                </div>
                ${pill || ''}
            </div>
            ${tabs ? `<div class="tabs" role="tablist">${tabs.map(([id, lbl]) =>
                `<button class="tab ${state.tab === id ? 'active' : ''}" type="button" role="tab" aria-selected="${state.tab === id}" data-tab="${id}">${lbl}</button>`).join('')}</div>` : ''}
        </div>`;
    }

    function wire() {
        const root = content();
        root.querySelectorAll('[data-act="home"]').forEach(b => b.onclick = goHome);
        root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { state.tab = b.dataset.tab; render(); scrollTop(); });
        root.querySelectorAll('[data-topic]').forEach(b => b.onclick = () => openTopic(b.dataset.topic));
        root.querySelectorAll('[data-city]').forEach(b => b.onclick = () => {
            const c = state.cityData.find(x => x.name === b.dataset.city);
            if (c) openPlace(c, true);
        });
        root.querySelectorAll('[data-rank]').forEach(b => b.onclick = () => { state.rankOrder = b.dataset.rank; render(); });
        root.querySelectorAll('[data-range]').forEach(b => b.onclick = () => { state.trendRange = b.dataset.range; render(); });
        root.querySelectorAll('[data-metric]').forEach(b => b.onclick = () => { state.trendMetric = b.dataset.metric; render(); });
        root.querySelectorAll('[data-case]').forEach(b => b.onclick = () => { state.caseFilter = b.dataset.case; render(); });
        root.querySelectorAll('[data-river]').forEach(b => b.onclick = () => openRiver(rivers[+b.dataset.river]));
        root.querySelectorAll('[data-aod]').forEach(b => b.onclick = () => {
            if (!map.hasLayer(aodLayer)) $('chip-aod').click();
            map.flyTo(INDIA_VIEW.center, INDIA_VIEW.zoom);
        });
        requestAnimationFrame(() => requestAnimationFrame(() => {
            root.querySelectorAll('[data-w]').forEach(el => el.style.width = el.dataset.w + '%');
            root.querySelectorAll('circle[data-off]').forEach(el => el.style.strokeDashoffset = el.dataset.off);
        }));
    }

    function render() {
        destroyCharts();
        const v = state.view;
        if (v.type === 'home') renderHome();
        else if (v.type === 'topic') renderTopic(v.topic);
        else if (v.type === 'place') renderPlace(v.item);
        else if (v.type === 'river') renderRiver(v.item);
        wire();
    }

    // ---------- Home ----------
    function renderHome() {
        const india = state.cityData.filter(c => c.in && c.aqi != null);
        if (!india.length) {
            content().innerHTML = header({ title: 'India air today', sub: 'Loading live data…', back: false }) +
                `<div class="sh-body"><div class="skel" style="height:72px;margin-bottom:16px"></div><div class="skel" style="height:220px;margin-bottom:16px"></div><div class="skel" style="height:120px"></div></div>`;
            return;
        }
        const avg = Math.round(india.reduce((s, c) => s + c.aqi, 0) / india.length);
        const sorted = india.slice().sort((a, b) => state.rankOrder === 'worst' ? b.aqi - a.aqi : a.aqi - b.aqi);
        const worst = india.reduce((a, b) => b.aqi > a.aqi ? b : a);
        const best = india.reduce((a, b) => b.aqi < a.aqi ? b : a);
        const unhealthy = india.filter(c => c.aqi > 100).length;
        const max = Math.max(200, ...india.map(c => c.aqi));
        const kpi = (l, v, s, col) => `<div class="kpi"><div class="l">${l}</div><div class="v" style="color:${textColor(col)}">${v}</div><div class="s">${s}</div></div>`;

        content().innerHTML = header({
            title: 'India air today',
            sub: `${india.length} Indian cities · live, updated hourly`,
            back: false
        }) + `
        <div class="sh-body fade">
            <div class="section">
                <div class="kpis">
                    ${kpi('Average AQI', avg, band(avg).label, band(avg).color)}
                    ${kpi('Worst', worst.aqi, esc(worst.name), band(worst.aqi).color)}
                    ${kpi('Cleanest', best.aqi, esc(best.name), band(best.aqi).color)}
                </div>
                <p class="note" style="margin-top:8px">${unhealthy} of ${india.length} cities are above AQI 100 right now.</p>
            </div>

            <div class="section">
                <div class="section-h">City ranking
                    <div class="seg"><button type="button" data-rank="worst" class="${state.rankOrder === 'worst' ? 'on' : ''}">Most polluted</button><button type="button" data-rank="best" class="${state.rankOrder === 'best' ? 'on' : ''}">Cleanest</button></div>
                </div>
                ${sorted.slice(0, 8).map((c, i) => {
                    const b = band(c.aqi);
                    return `<button class="rank" type="button" data-city="${esc(c.name)}">
                        <span class="pos">${i + 1}</span>
                        <span><div class="nm">${esc(c.name)}</div><div class="track"><i style="width:${c.aqi / max * 100}%;background:${b.color}"></i></div></span>
                        <span class="badge" style="background:${tint(b.color, 0.15)};color:${textColor(b.color)}">${c.aqi}</span>
                    </button>`;
                }).join('')}
            </div>

            <div class="section">
                <div class="section-h">Explore</div>
                <div class="explore">
                    <button type="button" data-topic="causes"><span class="e-ic">🏭</span><b>Why is air dirty?</b>Sources and weather</button>
                    <button type="button" data-topic="water"><span class="e-ic">💧</span><b>Water pollution</b>Types, causes, rivers</button>
                    <button type="button" data-topic="solutions"><span class="e-ic">✅</span><b>What worked</b>Beijing, London, Delhi…</button>
                    <button type="button" data-aod="1"><span class="e-ic">🛰️</span><b>Satellite view</b>Aerosols from space</button>
                </div>
            </div>
            <p class="note">Tip: click anywhere on the map for live data at that exact spot.</p>
        </div>`;
    }

    // ---------- Shared content blocks ----------
    function causesHTML() {
        return VQ.airCauses.map(c => `<div class="cause"><div class="ic">${c.icon}</div><div><h4>${c.title}</h4><p>${c.text}</p></div></div>`).join('');
    }
    function waterTypesHTML() {
        return `<div class="mini-grid">${VQ.waterTypes.map(w => `<div class="mini"><div class="ic">${w.icon}</div><h5>${w.title}</h5><p>${w.text}</p></div>`).join('')}</div>`;
    }
    function caseHTML(cs, open = false, shared) {
        return `<details class="case" ${open ? 'open' : ''}>
            <summary>
                <div><div class="tag ${cs.kind}">${cs.kind === 'air' ? 'Air' : 'Water'} · ${cs.years}</div><h4>${cs.place}</h4>
                ${shared && shared.length ? `<div class="fit">Same as here: ${shared.map(t => (VQ.traitLabels[t] || t).replace(/^\S+\s/, '')).join(' · ')}</div>` : ''}</div>
                <div class="result"><b>${cs.stat}</b><span>${cs.unit}</span></div>
                ${ICONS.chev}
            </summary>
            <div class="body">
                <h5>What they did</h5>
                <ul class="bullets">${cs.what.map(w => `<li>${w}</li>`).join('')}</ul>
                <h5>Why it worked</h5>
                <p>${cs.why}</p>
                <div class="caveat">⚠️ ${cs.caveat}</div>
                <div class="src">Sources:${cs.sources.map(([t, u]) => `<a href="${u}" target="_blank" rel="noopener">${t} ↗</a>`).join('')}</div>
            </div>
        </details>`;
    }
    function solutionsHTML(kind) {
        const list = VQ.caseStudies.filter(c => kind === 'all' || c.kind === kind);
        const m = new Date().getMonth();
        const nowIdx = [8, 9].includes(m) ? 0 : [10, 11, 0].includes(m) ? 1 : [2, 3, 4, 5].includes(m) ? 2 : 3;
        return `
        <div class="section">
            <div class="section-h">Real cities that turned it around</div>
            <div class="filter seg">
                ${[['all', 'All'], ['air', 'Air'], ['water', 'Water']].map(([k, l]) => `<button type="button" data-case="${k}" class="${state.caseFilter === k ? 'on' : ''}">${l}</button>`).join('')}
            </div>
            ${list.map((c, i) => caseHTML(c, i === 0)).join('')}
        </div>
        <div class="section">
            <div class="section-h">Playbook for an Indian city <small>VaayuQ suggestion</small></div>
            <div class="timeline">${VQ.playbook.map(p => `<div class="tl"><div class="ph">${p.phase}</div><h4>${p.title}</h4><p>${p.text}</p></div>`).join('')}</div>
        </div>
        <div class="section">
            <div class="section-h">Timing matters <small>North India calendar</small></div>
            ${VQ.seasonal.map((s, i) => `<div class="season ${i === nowIdx ? 'now' : ''}"><b>${s.months}</b><span>${s.text}</span></div>`).join('')}
        </div>`;
    }

    // ---------- Topic pages ----------
    function renderTopic(topic) {
        const pages = {
            causes: ['Why is the air polluted?', 'Main sources and the weather that traps them',
                `<div class="section">${causesHTML()}</div>
                 <div class="section"><div class="section-h">How to read the data</div>
                 <ul class="bullets"><li><b>PM2.5 vs PM10:</b> if most particles are fine (PM2.5), smoke and combustion dominate. If they are coarse, dust dominates.</li>
                 <li><b>NO₂:</b> mainly from traffic and power plants.</li>
                 <li><b>Night peaks:</b> pollution that builds overnight points to a temperature inversion.</li></ul>
                 <p class="note" style="margin-top:8px">Open any city and check its <b>Causes</b> tab for live, location-specific drivers.</p></div>`],
            water: ['Water pollution', 'Types, causes, and live river flow',
                `<div class="section"><div class="section-h">Types of water pollution</div>${waterTypesHTML()}</div>
                 <div class="section"><div class="section-h">Why India’s rivers get polluted</div><ul class="bullets">${VQ.waterCauses.map(x => `<li>${x}</li>`).join('')}</ul></div>
                 <div class="section"><div class="section-h">Rivers on the map <small>tap to open</small></div>
                 ${rivers.map((r, i) => `<button class="rank" type="button" data-river="${i}" style="grid-template-columns:22px 1fr"><span>💧</span><span><div class="nm">${r.name}</div><div class="note">${r.place}</div></span></button>`).join('')}</div>
                 <div class="section"><div class="section-h">Stay safe</div><ul class="checklist water">${VQ.waterPrecautions.map(x => `<li>${x}</li>`).join('')}</ul></div>`],
            solutions: ['What actually worked', 'Proven clean-ups, and how to time them', solutionsHTML(state.caseFilter)]
        };
        const [title, sub, body] = pages[topic];
        content().innerHTML = header({ title, sub }) + `<div class="sh-body fade">${body}</div>`;
    }

    // ---------- Place (city or dropped pin) ----------
    function renderPlace(c) {
        const b = band(c.aqi);
        const updated = c.time ? new Date(c.time + 'Z').toLocaleString('en-IN', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' }) : '';
        content().innerHTML = header({
            title: esc(c.name),
            sub: `${c.lat.toFixed(2)}°, ${c.lng.toFixed(2)}°${updated ? ' · ' + updated : ''}`,
            pill: `<span class="pill" style="background:${tint(b.color, 0.15)};color:${textColor(b.color)}">${b.label}</span>`,
            tabs: [['overview', 'Overview'], ['trends', 'Trends'], ['causes', 'Causes'], ['water', 'Water'], ['act', 'Act']]
        }) + `<div class="sh-body fade" id="tab-body"></div>`;

        const body = $('tab-body');
        if (state.tab === 'overview') body.innerHTML = overviewHTML(c);
        else if (state.tab === 'trends') loadTrends(c, body);
        else if (state.tab === 'causes') loadCauses(c, body);
        else if (state.tab === 'water') loadWater(c, body);
        else if (state.tab === 'act') body.innerHTML = actHTML(c);
    }

    function overviewHTML(c) {
        const b = band(c.aqi), bi = bandIndex(c.aqi);
        const C = 2 * Math.PI * 38, pct = c.aqi == null ? 0 : Math.min(c.aqi, 300) / 300;
        const est = state.aodModel && c.aod != null ? Math.max(0, state.aodModel.a * c.aod + state.aodModel.b) : null;
        const poll = (n, v, g) => {
            const r = v == null ? 0 : v / g;
            const col = r <= 1 ? '#22c55e' : r <= 2 ? '#eab308' : r <= 3 ? '#f97316' : '#ef4444';
            return `<div class="poll"><span class="n">${n}</span><span class="bar"><i style="background:${col}" data-w="${Math.min(r / 4, 1) * 100}"></i><em title="WHO guideline"></em></span><span class="val"><b>${fmt(v, 1)}</b> µg/m³ · ${fmt(r, 1)}×</span></div>`;
        };
        return `
        <div class="aqi-hero" style="--hero-bg:${tint(b.color, 0.1)}">
            <div class="aqi-ring">
                <svg viewBox="0 0 88 88"><circle cx="44" cy="44" r="38" fill="none" stroke="${tint(b.color, 0.18)}" stroke-width="8"/>
                <circle class="prog" cx="44" cy="44" r="38" fill="none" stroke="${b.color}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - pct)}"/></svg>
                <div class="num"><b style="color:${textColor(b.color)}">${fmt(c.aqi)}</b><span>US AQI</span></div>
            </div>
            <div><h3>${b.label}</h3><p>${bi >= 0 ? VQ.precautions[bi][0] : 'No data for this location right now.'}</p></div>
        </div>

        <div class="section">
            <div class="section-h">Pollutants <small>│ = WHO guideline</small></div>
            ${poll('PM2.5', c.pm25, WHO.pm25)}${poll('PM10', c.pm10, WHO.pm10)}${poll('NO₂', c.no2, WHO.no2)}${poll('O₃', c.o3, WHO.o3)}
        </div>

        <div class="section">
            <div class="section-h">Weather</div>
            <div class="stats">
                <div class="stat"><div class="l">Temperature</div><div class="v">${fmt(c.temp, 1)}<small> °C</small></div></div>
                <div class="stat"><div class="l">Humidity</div><div class="v">${fmt(c.humidity)}<small> %</small></div></div>
                <div class="stat"><div class="l">Wind</div><div class="v">${fmt(c.wind)}<small> km/h</small></div></div>
            </div>
        </div>

        <div class="section">
            <div class="section-h">🛰️ From space <small>AOD → PM2.5</small></div>
            <div class="stats" style="grid-template-columns:1fr 1fr">
                <div class="stat"><div class="l">Aerosol optical depth</div><div class="v">${fmt(c.aod, 2)}</div></div>
                <div class="stat"><div class="l">PM2.5 estimated from AOD</div><div class="v">${fmt(est, 0)}<small> µg/m³</small></div></div>
            </div>
            <p class="note" style="margin-top:8px">${state.aodModel ? `Live regression across ${state.aodModel.n} cities (R² ${fmt(state.aodModel.r2, 2)}). A prototype of estimating ground pollution from satellite data.` : ''}</p>
        </div>
        <p class="note">Air quality: CAMS model via Open-Meteo. AQI uses the US EPA scale, not India’s CPCB scale.</p>`;
    }

    async function loadTrends(c, body) {
        body.innerHTML = `<div class="skel" style="height:34px;margin-bottom:12px"></div><div class="skel" style="height:210px"></div>`;
        try {
            const rows = await getTrend(c);
            if (!isCurrent(c, 'trends')) return;
            body.innerHTML = `
            <div class="section">
                <div class="section-h">
                    <div class="seg"><button type="button" data-range="24h" class="${state.trendRange === '24h' ? 'on' : ''}">24 hours</button><button type="button" data-range="7d" class="${state.trendRange === '7d' ? 'on' : ''}">7 days</button></div>
                    <div class="seg"><button type="button" data-metric="aqi" class="${state.trendMetric === 'aqi' ? 'on' : ''}">AQI</button><button type="button" data-metric="pm25" class="${state.trendMetric === 'pm25' ? 'on' : ''}">PM2.5</button></div>
                </div>
                <div class="chart-box"><canvas id="trend-canvas" aria-label="Air quality trend chart"></canvas></div>
            </div>
            <div class="section" id="trend-stats"></div>
            <div class="section" id="trend-insight"></div>`;
            const vals = drawTrendChart($('trend-canvas'), rows).filter(v => v != null);
            const isAqi = state.trendMetric === 'aqi';
            const avg = vals.reduce((s, v) => s + v, 0) / vals.length;
            const unit = isAqi ? '' : '<small> µg/m³</small>';
            $('trend-stats').innerHTML = `<div class="stats">
                <div class="stat"><div class="l">${state.trendRange === '24h' ? '24-h average' : '7-day average'}</div><div class="v">${fmt(avg, isAqi ? 0 : 1)}${unit}</div></div>
                <div class="stat"><div class="l">Peak</div><div class="v">${fmt(Math.max(...vals), isAqi ? 0 : 1)}${unit}</div></div>
                <div class="stat"><div class="l">Lowest</div><div class="v">${fmt(Math.min(...vals), isAqi ? 0 : 1)}${unit}</div></div>
            </div>`;

            // Best and worst hour of day over the past week.
            const byHour = Array.from({ length: 24 }, () => []);
            rows.forEach(r => byHour[+r.t.slice(11, 13)].push(r.aqi));
            const valid = byHour.map((a, h) => [a.length ? a.reduce((s, v) => s + v, 0) / a.length : null, h]).filter(x => x[0] != null);
            const worstH = valid.reduce((a, b) => b[0] > a[0] ? b : a), bestH = valid.reduce((a, b) => b[0] < a[0] ? b : a);
            const hh = h => new Date(2000, 0, 1, h).toLocaleTimeString('en-IN', { hour: 'numeric' });
            const mean = a => a.reduce((s, r) => s + r.aqi, 0) / a.length;
            const first = rows.slice(0, 24), last = rows.slice(-24);
            const delta = (mean(last) - mean(first)) / mean(first) * 100;
            $('trend-insight').innerHTML = `
                <div class="section-h">What the week shows</div>
                <ul class="checklist">
                    ${(worstH[0] - bestH[0]) / bestH[0] < 0.1
                        ? `<li><span>Air quality stays fairly even through the day (AQI ${fmt(bestH[0])}–${fmt(worstH[0])} on average), so timing outdoor plans matters less here.</span></li>`
                        : `<li><span>Cleanest time to go out: around <b>${hh(bestH[1])}</b> (average AQI ${fmt(bestH[0])}).</span></li>
                    <li><span>Worst time: around <b>${hh(worstH[1])}</b> (average AQI ${fmt(worstH[0])}).</span></li>`}
                    <li><span>The last 24 hours are <b>${fmt(Math.abs(delta))}% ${delta >= 0 ? 'worse' : 'better'}</b> than a week ago.</span></li>
                </ul>
                <p class="note">Hourly CAMS model values for this location, local time.</p>`;
            wire();
        } catch (e) {
            body.innerHTML = `<div class="err">⚠️ ${esc(e.message)}</div>`;
        }
    }

    async function loadCauses(c, body) {
        body.innerHTML = `<div class="skel" style="height:60px;margin-bottom:8px"></div><div class="skel" style="height:60px;margin-bottom:8px"></div><div class="skel" style="height:200px"></div>`;
        let trend = null;
        try { trend = await getTrend(c); } catch (e) { /* drivers still work without trend */ }
        if (!isCurrent(c, 'causes')) return;
        const drivers = likelyDrivers(c, trend);
        body.innerHTML = `
        <div class="section">
            <div class="section-h">Likely drivers right now <small>from live data</small></div>
            ${drivers.map(([lvl, t, d]) => `<div class="driver ${lvl}"><b>${t}</b>${d}</div>`).join('')}
            <p class="note">A rule-based reading of the live numbers, not a formal source study.</p>
        </div>
        <div class="section">
            <div class="section-h">Common causes of air pollution</div>
            ${causesHTML()}
        </div>`;
        wire();
    }

    async function loadWater(c, body) {
        const near = nearestRiver(c);
        body.innerHTML = `<div class="skel" style="height:140px;margin-bottom:12px"></div><div class="skel" style="height:170px"></div>`;
        try {
            const [rv, rain] = await Promise.all([getRiver(near.r), getRain(c).catch(() => null)]);
            if (!isCurrent(c, 'water')) return;
            body.innerHTML = riverBlock(rv, `Nearest monitored river · ${fmt(near.km)} km away`) + `
            <div class="section">
                <div class="stats" style="grid-template-columns:1fr 1fr">
                    <div class="stat"><div class="l">Rain here, last 7 days</div><div class="v">${fmt(rain, 1)}<small> mm</small></div></div>
                    <div class="stat"><div class="l">River dilution</div><div class="v">${rv.ratio == null ? '–' : rv.ratio < 0.5 ? 'Weak' : rv.ratio <= 1.5 ? 'Normal' : 'Strong'}</div></div>
                </div>
            </div>
            <div class="section"><div class="section-h">Types of water pollution</div>${waterTypesHTML()}</div>
            <div class="section"><div class="section-h">Underlying causes</div><ul class="bullets">${VQ.waterCauses.map(x => `<li>${x}</li>`).join('')}</ul></div>
            <div class="section"><div class="section-h">Precautions</div><ul class="checklist water">${VQ.waterPrecautions.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
            drawRiverChart($('river-canvas'), rv);
            wire();
        } catch (e) {
            body.innerHTML = `<div class="err">⚠️ ${esc(e.message)}</div>`;
        }
    }

    function riverBlock(rv, sub) {
        const st = riverStatus(rv.ratio);
        const fill = rv.ratio == null ? 0 : Math.min(rv.ratio / 2, 1) * 100;
        return `
        <div class="water-hero">
            <div class="top">
                <div><h3>💧 ${esc(rv.river.name)} ${esc(rv.river.place)}</h3><div class="sub">${sub}</div></div>
                <span class="pill" style="background:#fff;color:${st.color}">${st.label}</span>
            </div>
            <div class="big">${fmt(rv.now)} <small>m³/s today</small></div>
            <div class="level-bar"><i data-w="${fill}" style="width:0"></i><em title="Seasonal normal"></em></div>
            <div class="level-legend"><span>Dry</span><span>Normal (${fmt(rv.normal)} m³/s)</span><span>2× normal</span></div>
            <p class="sub" style="margin-top:8px">${rv.ratio != null ? `${fmt(rv.ratio * 100)}% of the usual flow for this time of year. ` : ''}${st.text}</p>
        </div>
        <div class="section">
            <div class="section-h">River flow <small>30 days + 7-day forecast</small></div>
            <div class="chart-box sm"><canvas id="river-canvas" aria-label="River discharge chart"></canvas></div>
            <p class="note" style="margin-top:6px">Discharge from the GloFAS hydrological model (Copernicus) via Open-Meteo. Normal = 5-year median for this date.</p>
        </div>`;
    }

    // ---------- City matching ----------
    // Known profile for listed Indian cities; otherwise traits are estimated from live data.
    function cityProfile(c) {
        const known = VQ.cityProfiles[c.name];
        if (known) return { ...known, estimated: false };
        const traits = [];
        if (c.no2 > WHO.no2 * 1.6) traits.push('traffic');
        if (c.pm25 != null && c.pm10 && c.pm25 / c.pm10 < 0.45 && c.pm10 > 50) traits.push('dust');
        if (c.lat > 20 && [10, 11, 0, 1].includes(new Date().getMonth()) && c.pm25 > 35) traits.push('inversion');
        if (c.dust > 30) traits.push('dust');
        return { traits: [...new Set(traits)], about: 'No local profile yet, so these traits are estimated from live readings.', ncap: null, estimated: true };
    }

    function liveBoost(c) {
        const b = {};
        if (c.no2 > WHO.no2 * 1.6) b.traffic = 1;
        if (c.dust > 30 || (c.pm25 / c.pm10 < 0.45 && c.pm10 > 50)) b.dust = 1;
        return b;
    }

    function matchCases(c, profile) {
        const boost = liveBoost(c);
        return VQ.caseStudies
            .filter(cs => cs.place.split(',')[0] !== c.name)
            .map(cs => {
                const shared = cs.traits.filter(t => profile.traits.includes(t));
                const score = shared.length + shared.reduce((s, t) => s + (boost[t] || 0), 0) * 0.5;
                return { cs, shared, score };
            })
            .filter(m => m.shared.length)
            .sort((a, b) => b.score - a.score || b.shared.length - a.shared.length);
    }

    function indianPeer(c, profile) {
        const pool = [
            ...Object.entries(VQ.cityProfiles).map(([name, p]) => ({ name, ...p })),
            ...VQ.indianPeers
        ].filter(p => p.name !== c.name && p.ncap && p.ncap[1] < p.ncap[0]);
        const scored = pool.map(p => ({ p, shared: p.traits.filter(t => profile.traits.includes(t)), gain: (p.ncap[0] - p.ncap[1]) / p.ncap[0] }))
            .filter(x => x.shared.length >= Math.min(2, profile.traits.length) && x.gain >= 0.25)
            .sort((a, b) => b.shared.length - a.shared.length || b.gain - a.gain);
        return scored[0] || null;
    }

    const chips = traits => traits.map(t => `<span class="tchip">${VQ.traitLabels[t] || t}</span>`).join('');

    function ncapRow(name, ncap) {
        const [a, b] = ncap;
        const pct = Math.round((b - a) / a * 100);
        const better = pct < 0;
        const max = Math.max(a, b);
        return `
        <div class="ncap">
            <div class="ncap-row"><span>2017-18</span><span class="ncap-bar"><i style="width:${a / max * 100}%"></i></span><b>${a}</b></div>
            <div class="ncap-row"><span>2023-24</span><span class="ncap-bar"><i class="${better ? 'good' : 'bad'}" style="width:${b / max * 100}%"></i></span><b>${b}</b></div>
            <div class="ncap-verdict ${better ? 'good' : 'bad'}">${better ? `▼ ${Math.abs(pct)}% cleaner` : pct === 0 ? 'No change' : `▲ ${pct}% worse`} <span>annual PM10, µg/m³ · national limit 60</span></div>
        </div>`;
    }

    function actHTML(c) {
        const bi = Math.max(0, bandIndex(c.aqi));
        const prof = cityProfile(c);
        const matches = matchCases(c, prof);
        const airM = matches.filter(m => m.cs.kind === 'air').slice(0, 3);
        const waterM = matches.filter(m => m.cs.kind === 'water').slice(0, 2);
        const peer = indianPeer(c, prof);
        const byId = id => VQ.caseStudies.find(x => x.id === id);
        const actions = [];
        prof.traits.forEach(t => (VQ.traitActions[t] || []).forEach(a => { if (!actions.some(x => x.text === a.text)) actions.push(a); }));
        const showCalendar = prof.traits.includes('igp') || (prof.traits.includes('inversion') && c.lat > 23.5);
        const m = new Date().getMonth();
        const nowIdx = [8, 9].includes(m) ? 0 : [10, 11, 0].includes(m) ? 1 : [2, 3, 4, 5].includes(m) ? 2 : 3;
        const nm = esc(c.name);

        return `
        <div class="section">
            <div class="section-h">Precautions for today <small>AQI ${fmt(c.aqi)}</small></div>
            <ul class="checklist">${VQ.precautions[bi].map(p => `<li>${p}</li>`).join('')}</ul>
        </div>

        <div class="section">
            <div class="section-h">${nm}’s situation ${prof.estimated ? '<small>estimated</small>' : ''}</div>
            <div class="profile-card">
                <p>${prof.about}</p>
                <div class="tchips">${prof.traits.length ? chips(prof.traits) : '<span class="note">No strong traits detected.</span>'}</div>
                ${prof.ncap ? `<div class="ncap-h">Official track record under India’s National Clean Air Programme</div>${ncapRow(c.name, prof.ncap)}
                    <div class="src-line">Source: <a href="${VQ.NCAP_SOURCE[1]}" target="_blank" rel="noopener">${VQ.NCAP_SOURCE[0]} ↗</a></div>` : ''}
            </div>
        </div>

        ${airM.length ? `<div class="section">
            <div class="section-h">Cities like ${nm} that fixed their air <small>best match first</small></div>
            ${airM.map((x, i) => caseHTML(x.cs, i === 0, x.shared)).join('')}
        </div>` : ''}

        ${waterM.length ? `<div class="section">
            <div class="section-h">Similar places that cleaned their water</div>
            ${waterM.map(x => caseHTML(x.cs, false, x.shared)).join('')}
        </div>` : ''}

        ${peer ? `<div class="section">
            <div class="section-h">Indian city with the same problems that improved</div>
            <div class="profile-card">
                <div class="peer-top"><b>${esc(peer.p.name)}</b><span class="tchips">${chips(peer.shared)}</span></div>
                <p>${peer.p.about}</p>
                ${ncapRow(peer.p.name, peer.p.ncap)}
                ${peer.p.caveat ? `<div class="case"><div class="caveat" style="margin:10px 0 0">⚠️ ${peer.p.caveat[0]} <a href="${peer.p.caveat[1]}" target="_blank" rel="noopener">ThePrint ↗</a></div></div>` : ''}
                <div class="src-line">Same national programme and funding as ${nm}. Source: <a href="${VQ.NCAP_SOURCE[1]}" target="_blank" rel="noopener">${VQ.NCAP_SOURCE[0]} ↗</a></div>
            </div>
        </div>` : ''}

        ${actions.length ? `<div class="section">
            <div class="section-h">Action plan for ${nm} <small>VaayuQ suggestion</small></div>
            <ol class="actions">${actions.slice(0, 6).map(a => {
                const p = a.proof && byId(a.proof);
                return `<li><span>${a.text}</span>${p ? `<em>Proven in ${p.place.split(',')[0]}</em>` : ''}</li>`;
            }).join('')}</ol>
        </div>` : ''}

        ${showCalendar ? `<div class="section">
            <div class="section-h">When to act <small>North India calendar</small></div>
            ${VQ.seasonal.map((s, i) => `<div class="season ${i === nowIdx ? 'now' : ''}"><b>${s.months}</b><span>${s.text}</span></div>`).join('')}
        </div>` : ''}

        <button class="link-btn" type="button" data-topic="solutions">See all ${VQ.caseStudies.length} case studies →</button>`;
    }

    // ---------- River view ----------
    async function renderRiver(r) {
        content().innerHTML = header({ title: esc(r.name), sub: `River gauge ${esc(r.place)}` }) +
            `<div class="sh-body fade" id="tab-body"><div class="skel" style="height:140px;margin-bottom:12px"></div><div class="skel" style="height:170px"></div></div>`;
        try {
            const rv = await getRiver(r);
            if (state.view.type !== 'river' || state.view.item !== r) return;
            $('tab-body').innerHTML = riverBlock(rv, 'Live model reading') + `
                <div class="section"><div class="section-h">Types of water pollution</div>${waterTypesHTML()}</div>
                <div class="section"><div class="section-h">Underlying causes</div><ul class="bullets">${VQ.waterCauses.map(x => `<li>${x}</li>`).join('')}</ul></div>
                <div class="section"><div class="section-h">Precautions</div><ul class="checklist water">${VQ.waterPrecautions.map(x => `<li>${x}</li>`).join('')}</ul></div>
                <div class="section"><div class="section-h">Rivers that were cleaned up</div>${VQ.caseStudies.filter(x => x.kind === 'water').map(x => caseHTML(x)).join('')}</div>`;
            drawRiverChart($('river-canvas'), rv);
            wire();
        } catch (e) {
            $('tab-body').innerHTML = `<div class="err">⚠️ ${esc(e.message)}</div>`;
        }
    }

    function isCurrent(c, tab) {
        return state.view.type === 'place' && state.view.item === c && state.tab === tab;
    }

    // ======================= Navigation =======================
    function expandSheetOnMobile() {
        if (window.innerWidth <= 760) $('sheet').classList.remove('collapsed');
    }
    function goHome() {
        state.view = { type: 'home' };
        clearPin();
        render(); scrollTop();
    }
    function openTopic(topic) {
        state.view = { type: 'topic', topic };
        render(); scrollTop(); expandSheetOnMobile();
    }
    function openPlace(c, fly) {
        state.view = { type: 'place', item: c };
        state.tab = 'overview';
        if (!c.custom) clearPin();
        if (fly) map.flyTo([c.lat, c.lng], Math.max(map.getZoom(), 8), { duration: 1 });
        render(); scrollTop(); expandSheetOnMobile();
    }
    function openRiver(r) {
        state.view = { type: 'river', item: r };
        clearPin();
        if (!map.hasLayer(riverLayer)) $('chip-water').click();
        map.flyTo([r.lat, r.lng], Math.max(map.getZoom(), 7), { duration: 1 });
        render(); scrollTop(); expandSheetOnMobile();
    }

    map.on('click', async e => {
        const lat = e.latlng.lat, lng = e.latlng.wrap().lng;
        setPin(lat, e.latlng.lng);
        const temp = { name: 'Dropped pin', lat, lng, custom: true };
        state.view = { type: 'place', item: temp };
        state.tab = 'overview';
        destroyCharts();
        content().innerHTML = header({ title: 'Dropped pin', sub: `${lat.toFixed(2)}°, ${lng.toFixed(2)}° · loading…` }) +
            `<div class="sh-body"><div class="skel" style="height:120px;margin-bottom:14px"></div><div class="skel" style="height:160px"></div></div>`;
        wire(); expandSheetOnMobile();
        try {
            const [p] = await fetchCurrent([temp]);
            if (state.view.item !== temp) return;
            state.view.item = p;
            render();
        } catch (err) {
            if (state.view.item !== temp) return;
            content().innerHTML = header({ title: 'Dropped pin', sub: `${lat.toFixed(2)}°, ${lng.toFixed(2)}°` }) + `<div class="sh-body"><div class="err">⚠️ ${esc(err.message)}</div></div>`;
            wire();
        }
    });

    // ======================= Search =======================
    let active = -1;
    function searchItems(q) {
        const rank = name => { const n = name.toLowerCase(); return n.startsWith(q) ? 0 : n.split(/[\s(]+/).some(w => w.startsWith(q)) ? 1 : 2; };
        const cityHits = (state.cityData.length ? state.cityData : cities).filter(c => c.name.toLowerCase().includes(q))
            .sort((a, b) => rank(a.name) - rank(b.name))
            .map(c => ({ type: 'city', c, label: c.name, sub: c.aqi != null ? `AQI ${c.aqi} · ${band(c.aqi).label}` : (c.in ? 'India' : 'World') }));
        const riverHits = rivers.map((r, i) => ({ r, i })).filter(({ r }) => (r.name + ' ' + r.place).toLowerCase().includes(q))
            .map(({ r, i }) => ({ type: 'river', i, label: `${r.name} river`, sub: r.place }));
        return [...cityHits, ...riverHits].slice(0, 8);
    }
    function renderSuggest() {
        const q = $('search').value.trim().toLowerCase();
        const box = $('suggest');
        if (!q) { box.classList.remove('open'); return; }
        const items = searchItems(q);
        active = items.length ? 0 : -1;
        box.innerHTML = items.length ? items.map((it, i) => `
            <button type="button" role="option" class="${i === 0 ? 'active' : ''}" data-i="${i}">
                <span class="s-ic">${it.type === 'river' ? '💧' : '📍'}</span>
                <span class="s-name">${esc(it.label)}<span class="s-sub">${esc(it.sub)}</span></span>
            </button>`).join('') : `<button type="button" disabled><span class="s-name">No match. Click the map for any location.</span></button>`;
        box.classList.add('open');
        box.querySelectorAll('[data-i]').forEach(b => b.onmousedown = ev => { ev.preventDefault(); choose(items[+b.dataset.i]); });
        box._items = items;
    }
    function choose(it) {
        $('search').value = '';
        $('suggest').classList.remove('open');
        $('search').blur();
        if (it.type === 'city') {
            const live = state.cityData.find(c => c.name === it.c.name);
            if (live) openPlace(live, true);
        } else openRiver(rivers[it.i]);
    }
    $('search').addEventListener('input', renderSuggest);
    $('search').addEventListener('blur', () => setTimeout(() => $('suggest').classList.remove('open'), 150));
    $('search').addEventListener('keydown', e => {
        const items = $('suggest')._items || [];
        const btns = [...$('suggest').querySelectorAll('[data-i]')];
        if (!btns.length) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            active = (active + (e.key === 'ArrowDown' ? 1 : -1) + btns.length) % btns.length;
            btns.forEach((b, i) => b.classList.toggle('active', i === active));
        } else if (e.key === 'Enter') { e.preventDefault(); choose(items[Math.max(active, 0)]); }
        else if (e.key === 'Escape') $('suggest').classList.remove('open');
    });

    // ======================= Chips & sheet =======================
    function toggle(id, layer, extra) {
        $(id).onclick = () => {
            const on = !map.hasLayer(layer);
            on ? layer.addTo(map) : map.removeLayer(layer);
            $(id).classList.toggle('on', on);
            $(id).setAttribute('aria-pressed', on);
            if (extra) extra(on);
        };
    }
    toggle('chip-air', airLayer);
    toggle('chip-water', riverLayer);
    toggle('chip-aod', aodLayer, on => $('aod-legend').classList.toggle('show', on));
    $('chip-india').onclick = () => map.flyTo(INDIA_VIEW.center, INDIA_VIEW.zoom, { duration: 1 });
    $('chip-world').onclick = () => map.flyTo([20, 20], 2, { duration: 1 });

    $('sheet-handle').onclick = () => {
        const s = $('sheet');
        if (s.classList.contains('collapsed')) s.classList.remove('collapsed');
        else if (s.classList.contains('expanded')) { s.classList.remove('expanded'); s.classList.add('collapsed'); }
        else s.classList.add('expanded');
    };

    // ======================= Load =======================
    async function loadAll() {
        setStatus('Updating…', 'loading');
        $('refresh').classList.add('spin');
        try {
            state.cityData = await fetchCurrent(cities);
            state.aodModel = fitAodModel(state.cityData);
            state.trendCache.clear();
            renderAirMarkers();
            if (state.view.type === 'place' && !state.view.item.custom) {
                const fresh = state.cityData.find(c => c.name === state.view.item.name);
                if (fresh) state.view.item = fresh;
            }
            render();
            setStatus(`Live · ${new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}`);
        } catch (e) {
            console.error(e);
            setStatus('Offline', 'error');
            if (state.view.type === 'home') {
                content().innerHTML = header({ title: 'India air today', back: false }) + `<div class="sh-body"><div class="err">⚠️ ${esc(e.message)} Use the refresh button to try again.</div></div>`;
            }
        } finally {
            $('refresh').classList.remove('spin');
        }
    }
    $('refresh').onclick = loadAll;

    render();
    loadAll();
    setInterval(loadAll, REFRESH_MS);
})();
