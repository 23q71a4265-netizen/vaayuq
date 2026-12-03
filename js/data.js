// VaayuQ static data and content.
// Live numbers come from APIs in app.js; this file holds locations and reference content.

window.VQ = window.VQ || {};

VQ.cities = [
    { name: 'Visakhapatnam', lat: 17.6868, lng: 83.2185, in: true },
    { name: 'Delhi', lat: 28.7041, lng: 77.1025, in: true },
    { name: 'Mumbai', lat: 19.0760, lng: 72.8777, in: true },
    { name: 'Kolkata', lat: 22.5726, lng: 88.3639, in: true },
    { name: 'Chennai', lat: 13.0827, lng: 80.2707, in: true },
    { name: 'Bengaluru', lat: 12.9716, lng: 77.5946, in: true },
    { name: 'Hyderabad', lat: 17.3850, lng: 78.4867, in: true },
    { name: 'Ahmedabad', lat: 23.0225, lng: 72.5714, in: true },
    { name: 'Pune', lat: 18.5204, lng: 73.8567, in: true },
    { name: 'Jaipur', lat: 26.9124, lng: 75.7873, in: true },
    { name: 'Lucknow', lat: 26.8467, lng: 80.9462, in: true },
    { name: 'Kanpur', lat: 26.4499, lng: 80.3319, in: true },
    { name: 'Patna', lat: 25.5941, lng: 85.1376, in: true },
    { name: 'Chandigarh', lat: 30.7333, lng: 76.7794, in: true },
    { name: 'Bhubaneswar', lat: 20.2961, lng: 85.8245, in: true },
    { name: 'Guwahati', lat: 26.1445, lng: 91.7362, in: true },
    { name: 'Kochi', lat: 9.9312, lng: 76.2673, in: true },
    { name: 'Vijayawada', lat: 16.5062, lng: 80.6480, in: true },
    { name: 'Thiruvananthapuram', lat: 8.5241, lng: 76.9366, in: true },
    { name: 'Varanasi', lat: 25.3176, lng: 82.9739, in: true },
    { name: 'Sriharikota (ISRO SDSC)', lat: 13.7199, lng: 80.2304, in: true },
    { name: 'New York', lat: 40.7128, lng: -74.0060 },
    { name: 'London', lat: 51.5074, lng: -0.1278 },
    { name: 'Tokyo', lat: 35.6762, lng: 139.6503 },
    { name: 'Beijing', lat: 39.9042, lng: 116.4074 },
    { name: 'São Paulo', lat: -23.5505, lng: -46.6333 },
    { name: 'Cairo', lat: 30.0444, lng: 31.2357 },
    { name: 'Sydney', lat: -33.8688, lng: 151.2093 },
    { name: 'Los Angeles', lat: 34.0522, lng: -118.2437 },
    { name: 'Paris', lat: 48.8566, lng: 2.3522 },
    { name: 'Moscow', lat: 55.7558, lng: 37.6173 },
    { name: 'Bangkok', lat: 13.7563, lng: 100.5018 },
    { name: 'Lagos', lat: 6.5244, lng: 3.3792 },
    { name: 'Mexico City', lat: 19.4326, lng: -99.1332 },
    { name: 'Karachi', lat: 24.8607, lng: 67.0011 },
    { name: 'Jakarta', lat: -6.2088, lng: 106.8456 },
    { name: 'Dhaka', lat: 23.8103, lng: 90.4125 },
    { name: 'Singapore', lat: 1.3521, lng: 103.8198 }
];

// River points on the main channel of each river, picked from the GloFAS model grid
// (Open-Meteo Flood API) as the cell with the highest long-term mean discharge nearby.
VQ.rivers = [
    { name: 'Yamuna', place: 'near Delhi', lat: 28.47, lng: 77.36 },
    { name: 'Ganga', place: 'near Kanpur', lat: 26.38, lng: 80.45 },
    { name: 'Ganga', place: 'near Varanasi', lat: 25.40, lng: 83.07 },
    { name: 'Ganga', place: 'near Patna', lat: 25.57, lng: 85.30 },
    { name: 'Hooghly', place: 'near Kolkata', lat: 22.53, lng: 88.19 },
    { name: 'Gomti', place: 'near Lucknow', lat: 26.75, lng: 81.10 },
    { name: 'Brahmaputra', place: 'near Guwahati', lat: 26.19, lng: 91.59 },
    { name: 'Mahanadi', place: 'near Cuttack', lat: 20.47, lng: 86.03 },
    { name: 'Godavari', place: 'near Rajahmundry', lat: 16.84, lng: 81.77 },
    { name: 'Krishna', place: 'near Vijayawada', lat: 16.36, lng: 80.70 },
    { name: 'Narmada', place: 'near Bharuch', lat: 21.66, lng: 72.83 },
    { name: 'Sabarmati', place: 'near Ahmedabad', lat: 22.88, lng: 72.43 },
    { name: 'Cauvery', place: 'near Srirangapatna', lat: 12.27, lng: 76.84 }
];

// WHO 2021 guideline values (µg/m³): 24-hour for PM, NO2; 8-hour for O3.
VQ.WHO = { pm25: 15, pm10: 45, no2: 25, o3: 100 };

VQ.aqiBands = [
    { max: 50, color: '#22c55e', label: 'Good' },
    { max: 100, color: '#eab308', label: 'Moderate' },
    { max: 150, color: '#f97316', label: 'Unhealthy for sensitive groups' },
    { max: 200, color: '#ef4444', label: 'Unhealthy' },
    { max: 300, color: '#a855f7', label: 'Very unhealthy' },
    { max: Infinity, color: '#7f1d1d', label: 'Hazardous' }
];

// Personal precautions by AQI band index (0 = Good ... 5 = Hazardous).
VQ.precautions = [
    ['Great day for outdoor exercise and opening windows.', 'Air out your home to flush indoor pollutants.'],
    ['Most people can be active outdoors.', 'People with asthma or heart conditions: keep medication handy.', 'Avoid busy roads for walks and runs.'],
    ['Children, older adults and people with asthma: shorten outdoor exertion.', 'Exercise indoors or early morning in parks, away from traffic.', 'Keep windows closed during evening rush hours.'],
    ['Everyone: limit long or heavy outdoor activity.', 'Wear a well-fitted N95/FFP2 mask outdoors; cloth masks do little for PM2.5.', 'Run an air purifier with a HEPA filter in bedrooms.', 'Avoid burning incense, wood or waste indoors.'],
    ['Avoid outdoor activity; move school sports indoors.', 'N95 mask essential outdoors.', 'Seal gaps in windows; use HEPA purifiers.', 'Watch for coughing, breathlessness or chest pain and seek care.'],
    ['Stay indoors with windows closed.', 'Use HEPA purification continuously.', 'Vulnerable people should follow medical advice and avoid any outdoor exposure.', 'Postpone travel where possible.']
];

VQ.airCauses = [
    { icon: '🚗', title: 'Vehicle exhaust', text: 'Diesel and old petrol vehicles emit NO₂ and fine particles at breathing height, worst near busy roads.' },
    { icon: '🏭', title: 'Industry & power plants', text: 'Coal-fired plants, brick kilns and factories release SO₂, NO₂ and PM2.5 that can travel hundreds of km.' },
    { icon: '🌾', title: 'Crop-residue burning', text: 'Stubble fires in Punjab and Haryana (Oct–Nov) send smoke across the Indo-Gangetic Plain.' },
    { icon: '🏗️', title: 'Construction & road dust', text: 'Uncovered sites, unpaved roads and debris raise PM10, especially in dry, windy months.' },
    { icon: '🔥', title: 'Waste & biomass burning', text: 'Open garbage fires and wood or dung cooking fuel add smoke and toxic gases locally.' },
    { icon: '🌫️', title: 'Weather traps it', text: 'Calm winds and winter temperature inversions act like a lid, holding pollution near the ground.' }
];

VQ.waterTypes = [
    { icon: '🚽', title: 'Sewage (organic)', text: 'Untreated domestic wastewater uses up dissolved oxygen (high BOD) and carries faecal bacteria.' },
    { icon: '🏭', title: 'Industrial effluent', text: 'Tanneries, textile dyeing, chemical and pharma units can discharge heavy metals and toxic chemicals.' },
    { icon: '🌱', title: 'Agricultural runoff', text: 'Excess fertiliser and pesticides wash into rivers, causing algal blooms and fish kills.' },
    { icon: '🧴', title: 'Plastics & solid waste', text: 'Dumped garbage and plastics clog drains and rivers and break down into microplastics.' },
    { icon: '⛰️', title: 'Groundwater contaminants', text: 'Natural arsenic and fluoride in some aquifers, and nitrate from farming, affect well water.' },
    { icon: '🌡️', title: 'Thermal pollution', text: 'Hot cooling water from power plants lowers oxygen levels and stresses aquatic life.' }
];

VQ.waterCauses = [
    'Sewage treatment capacity lags behind how much wastewater cities produce.',
    'Weak enforcement lets some industries bypass effluent treatment.',
    'Low river flow in the dry season leaves less water to dilute pollution.',
    'Encroached floodplains and lakes lose their natural filtering.',
    'Monsoon storms overflow drains and wash street waste into rivers.'
];

VQ.waterPrecautions = [
    'Boil, or use a certified RO/UV filter, for drinking water if supply quality is uncertain.',
    'Avoid bathing or swimming downstream of drains and city outfalls.',
    'Get well water tested for arsenic, fluoride and nitrate if you rely on groundwater.',
    'Do not dump oil, chemicals, medicines or plastics into drains.',
    'Report sewage overflows and illegal dumping to your municipal corporation.'
];

// Real-world turnarounds. Figures are from the linked official or research sources.
VQ.caseStudies = [
    {
        id: 'beijing', kind: 'air', place: 'Beijing, China', years: '2013 – 2024',
        stat: '89.5 → 30.5', unit: 'µg/m³ PM2.5, annual average (−66%)',
        what: [
            'Hard, published targets under the 2013 Clean Air Action Plan and the 2018 Blue Sky plan.',
            'Replaced coal heating with gas and electricity; closed or relocated coal plants and polluting factories.',
            'Stricter vehicle standards and scrapping of old, high-emission vehicles.',
            'Coordinated action with neighbouring Tianjin and Hebei, because smog crosses borders.'
        ],
        why: 'It went after the single biggest source (coal) first, set deadlines with accountability, and treated the region as one airshed.',
        caveat: 'Progress paused in 2023 when PM2.5 rose again, so gains need continued effort.',
        sources: [
            ['Beijing Govt, 2025', 'https://english.beijing.gov.cn/specials/livablegreenbeijing/livablegreennews/202503/t20250303_4023256.html'],
            ['Beijing Ecology Bureau', 'https://events.development.asia/system/files/materials/2023/11/202311-measures-and-achievements-air-pollution-control-beijing.pdf']
        ]
    },
    {
        id: 'london', kind: 'air', place: 'London, UK', years: '2019 – 2024',
        stat: '−46%', unit: 'roadside NO₂ in central London vs. no-ULEZ scenario',
        what: [
            'Ultra Low Emission Zone: a daily charge for older, polluting vehicles.',
            'Expanded in stages (central → inner → all of London) with advance notice.',
            'Scrappage grants and cleaner buses and taxis.'
        ],
        why: 'It targeted the main source of NO₂ (road traffic) and phased the rules in so people could adapt.',
        caveat: 'London still exceeds WHO guidelines; vehicle rules alone do not fix PM2.5.',
        sources: [
            ['Mayor of London', 'https://www.london.gov.uk/new-report-reveals-transformational-impact-expanded-ultra-low-emission-zone-so-far']
        ]
    },
    {
        id: 'delhi', kind: 'air', place: 'Delhi, India', years: '1998 – 2002',
        stat: 'Diesel → CNG', unit: 'all buses, taxis and autos converted',
        what: [
            'Supreme Court order (July 1998) moved buses, taxis and auto-rickshaws to CNG by 2001.',
            'CNG fuel stations built across the city; old diesel vehicles phased out.',
            'Cleaner fuel and vehicle emission norms introduced alongside.'
        ],
        why: 'A 15-year study found the CNG programme had the biggest impact on Delhi’s air of all measures from 1990 to 2005.',
        caveat: 'Gains were later eroded by rapid growth in vehicles, so one-off fixes need follow-up.',
        sources: [
            ['CSE / EPCA report', 'https://cdn.cseindia.org/epca/EPCA-Reports1999-1917/Report-no.34.pdf'],
            ['ThePrint', 'https://theprint.in/judiciary/a-40-year-legal-battle-for-clean-air/2796459']
        ]
    },
    {
        id: 'mexico', kind: 'air', place: 'Mexico City, Mexico', years: '1990 – 2020s',
        stat: '−60%', unit: 'particulate pollution since 1990',
        what: [
            'Catalytic converters and unleaded petrol made mandatory.',
            'Vehicle emissions testing; industry switched from oil and coal to natural gas.',
            'Most polluting factories closed or moved out; Metrobus rapid transit added.'
        ],
        why: 'A long-running, multi-phase programme (ProAire) that kept being updated using monitoring data.',
        caveat: 'Its driving-ban days (Hoy No Circula) showed little measurable benefit, so pick measures backed by evidence.',
        sources: [
            ['AQLI, Univ. of Chicago', 'https://aqli.epic.uchicago.edu/policy-impacts/mexico-city-proaire-1990'],
            ['Scientific Reports', 'https://www.nature.com/articles/srep41652']
        ]
    },
    {
        id: 'singapore', kind: 'water', place: 'Singapore River', years: '1977 – 1987',
        stat: '10 years', unit: 'from open sewer to clean river',
        what: [
            'Prime Minister set a clear 10-year deadline in 1977.',
            'Built sewers across the catchment and moved polluting trades and farms away from the banks.',
            'Street hawkers resettled into new hawker centres with proper drainage and waste disposal.'
        ],
        why: 'One deadline, one lead ministry, and fixing pollution at the source rather than cleaning up after it.',
        caveat: 'Waiting cost more: delays made the clean-up far pricier than early estimates.',
        sources: [
            ['Singapore NLB Infopedia', 'https://eresources.nlb.gov.sg/infopedia/articles/SIP_2019-05-21_104327.html'],
            ['NEA milestones', 'https://www.nea.gov.sg/corporate-functions/who-we-are/key-milestones']
        ]
    },
    {
        id: 'rhine', kind: 'water', place: 'River Rhine, Europe', years: '1987 – 2000s',
        stat: '−70 to −100%', unit: 'hazardous point discharges since 1987',
        what: [
            'After the 1986 Sandoz chemical fire poisoned the river, Rhine countries launched the Rhine Action Programme (1987).',
            'Treatment plants for industry and towns; accident-prevention rules for chemical sites.',
            'A shared, measurable goal: bring salmon back to the Rhine.'
        ],
        why: 'A crisis created public pressure, and countries along the river acted together with clear targets.',
        caveat: 'Some pollutants, like nitrates and micropollutants, still need work.',
        sources: [
            ['German Environment Ministry', 'https://bmuv.de/en/pressrelease/father-rhine-shows-signs-of-improvement'],
            ['German Environment Agency', 'https://www.umweltbundesamt.de/en/press/pressinformation/sandoz-chemical-spill-30-years-onward-salmon-have']
        ]
    }
];

// VaayuQ's suggested playbook for an Indian city, drawn from the case studies above.
VQ.playbook = [
    { phase: 'Year 0–1', title: 'Measure & publish', text: 'Dense low-cost sensors plus satellite AOD; publish live data. Beijing’s turnaround began once the public could see the numbers.' },
    { phase: 'Year 1–2', title: 'Quick wins', text: 'Dust control at construction sites, ban on open waste burning, mechanised road sweeping, strict PUC checks.' },
    { phase: 'Year 2–5', title: 'Fix the biggest source', text: 'Clean cooking and heating fuel, CNG/electric buses and autos, low-emission zones, industry fuel switch. Like Delhi’s CNG and London’s ULEZ.' },
    { phase: 'Year 5–10', title: 'Think regionally', text: 'Air and rivers cross borders. Coordinate across states, as Beijing–Tianjin–Hebei and the Rhine countries did.' }
];

// Seasonal timing for North India: when each action matters most.
VQ.seasonal = [
    { months: 'Sep – Oct', text: 'Supply happy seeders and bio-decomposers before harvest to stop stubble burning.' },
    { months: 'Oct – Jan', text: 'Winter inversion season: trigger emergency curbs early (construction, diesel gensets, trucks).' },
    { months: 'Mar – Jun', text: 'Dry, windy months: focus on dust from roads, construction and open land.' },
    { months: 'Jun – Sep', text: 'Monsoon: air is cleaner, but sewage overflows peak. Prioritise drains and river outfalls.' }
];
