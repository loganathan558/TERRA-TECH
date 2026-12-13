// Pure front-end interactive SVG Map Representation with district-level boundaries & details
const PureMap = (() => {
  const { colors, statusBg } = TerraData;
  let mapCounter = 0;

  // Geographic projection bounds covering Tamil Nadu & surrounding region
  const BOUNDS = { minLng: 76.0, maxLng: 80.8, minLat: 8.0, maxLat: 13.6, w: 800, h: 600, padX: 110, padY: 40 };

  function project(lat, lng) {
    const plotW = BOUNDS.w - BOUNDS.padX * 2;
    const plotH = BOUNDS.h - BOUNDS.padY * 2;
    const x = BOUNDS.padX + ((lng - BOUNDS.minLng) / (BOUNDS.maxLng - BOUNDS.minLng)) * plotW;
    const y = BOUNDS.padY + ((BOUNDS.maxLat - lat) / (BOUNDS.maxLat - BOUNDS.minLat)) * plotH;
    return [x, y];
  }

  // Approximate Tamil Nadu state boundary coordinates (lat, lng)
  const TN_OUTLINE = [
    [13.48, 80.30], [13.01, 80.28], [12.50, 80.16], [11.93, 79.83], [11.30, 79.80],
    [10.76, 79.85], [10.28, 79.88], [10.12, 79.22], [9.60, 78.95], [9.28, 79.31],
    [9.12, 78.90], [8.76, 78.15], [8.35, 77.95], [8.08, 77.54], [8.35, 77.15],
    [8.95, 77.22], [9.55, 77.38], [10.15, 77.18], [10.65, 76.92], [11.00, 76.72],
    [11.45, 76.38], [11.75, 76.62], [11.98, 77.15], [12.18, 77.65], [12.74, 77.82],
    [12.70, 78.42], [13.02, 78.90], [13.20, 79.45], [13.48, 80.30]
  ];

  // District-level geographic dataset (name, lat, lng, headquarters, zone, taluks, note)
  const DISTRICTS = [
    { name: 'Chennai', lat: 13.08, lng: 80.27, hq: 'Chennai', zone: 'North', taluks: 16, note: 'State capital & coastal urban belt' },
    { name: 'Tiruvallur', lat: 13.15, lng: 79.90, hq: 'Tiruvallur', zone: 'North', taluks: 9, note: 'Northern industrial & lake basin' },
    { name: 'Kancheepuram', lat: 12.83, lng: 79.70, hq: 'Kancheepuram', zone: 'North', taluks: 5, note: 'Palar river plains & heritage corridor' },
    { name: 'Chengalpattu', lat: 12.68, lng: 80.02, hq: 'Chengalpattu', zone: 'North', taluks: 8, note: 'East Coast & IT highway corridor' },
    { name: 'Vellore', lat: 12.92, lng: 79.13, hq: 'Vellore', zone: 'North', taluks: 6, note: 'Palar valley & NH48 corridor' },
    { name: 'Tiruvannamalai', lat: 12.23, lng: 79.07, hq: 'Tiruvannamalai', zone: 'North', taluks: 12, note: 'Jawadhu foothills & agrarian plains' },
    { name: 'Villupuram', lat: 11.94, lng: 79.49, hq: 'Villupuram', zone: 'North', taluks: 9, note: 'Thenpennai basin & NH38 junction' },
    { name: 'Cuddalore', lat: 11.75, lng: 79.75, hq: 'Cuddalore', zone: 'Central', taluks: 10, note: 'Coastal delta & Neyveli lignite belt' },
    { name: 'Krishnagiri', lat: 12.52, lng: 78.21, hq: 'Krishnagiri', zone: 'West', taluks: 8, note: 'Hosur plateau & horticultural hub' },
    { name: 'Dharmapuri', lat: 12.13, lng: 78.16, hq: 'Dharmapuri', zone: 'West', taluks: 7, note: 'Hogenakkal Cauvery entry basin' },
    { name: 'Salem', lat: 11.66, lng: 78.15, hq: 'Salem', zone: 'West', taluks: 14, note: 'Shevaroy (Yercaud) hills & steel belt' },
    { name: 'Erode', lat: 11.34, lng: 77.72, hq: 'Erode', zone: 'West', taluks: 10, note: 'Bhavani-Cauvery confluence & textile hub' },
    { name: 'Nilgiris', lat: 11.41, lng: 76.69, hq: 'Udhagamandalam', zone: 'West', taluks: 6, note: 'Western Ghats biosphere & tea estates' },
    { name: 'Coimbatore', lat: 11.02, lng: 76.96, hq: 'Coimbatore', zone: 'West', taluks: 11, note: 'Noyyal basin & western industrial hub' },
    { name: 'Tiruppur', lat: 11.11, lng: 77.34, hq: 'Tiruppur', zone: 'West', taluks: 9, note: 'Apparel cluster & Amaravathi corridor' },
    { name: 'Namakkal', lat: 11.22, lng: 78.17, hq: 'Namakkal', zone: 'West', taluks: 8, note: 'Kolli hills & central logistics hub' },
    { name: 'Karur', lat: 10.96, lng: 78.08, hq: 'Karur', zone: 'Central', taluks: 7, note: 'Amaravathi river plains & NH44' },
    { name: 'Tiruchirappalli', lat: 10.81, lng: 78.69, hq: 'Tiruchirappalli', zone: 'Central', taluks: 11, note: 'Cauvery-Kollidam island & central hub' },
    { name: 'Thanjavur', lat: 10.78, lng: 79.14, hq: 'Thanjavur', zone: 'Delta', taluks: 9, note: 'Cauvery delta rice bowl' },
    { name: 'Nagapattinam', lat: 10.77, lng: 79.84, hq: 'Nagapattinam', zone: 'Delta', taluks: 4, note: 'Coastal delta & Point Calimere' },
    { name: 'Pudukkottai', lat: 10.38, lng: 78.82, hq: 'Pudukkottai', zone: 'Central', taluks: 12, note: 'Vellar basin & dryland tanks' },
    { name: 'Dindigul', lat: 10.36, lng: 77.98, hq: 'Dindigul', zone: 'South', taluks: 10, note: 'Palani & Kodaikanal hill ranges' },
    { name: 'Madurai', lat: 9.92, lng: 78.12, hq: 'Madurai', zone: 'South', taluks: 11, note: 'Vaigai river basin & southern hub' },
    { name: 'Theni', lat: 10.01, lng: 77.48, hq: 'Theni', zone: 'South', taluks: 5, note: 'Cardamom hills & Cumbum valley' },
    { name: 'Sivaganga', lat: 9.85, lng: 78.48, hq: 'Sivaganga', zone: 'South', taluks: 9, note: 'Chettinad & Vaigai-Gundar basin' },
    { name: 'Ramanathapuram', lat: 9.37, lng: 78.83, hq: 'Ramanathapuram', zone: 'South', taluks: 9, note: 'Palk Bay coast & Rameswaram peninsula' },
    { name: 'Virudhunagar', lat: 9.58, lng: 77.96, hq: 'Virudhunagar', zone: 'South', taluks: 10, note: 'Vaippar basin & agro-industrial belt' },
    { name: 'Thoothukudi', lat: 8.80, lng: 78.13, hq: 'Thoothukudi', zone: 'South', taluks: 10, note: 'Tamiraparani delta & port coast' },
    { name: 'Tirunelveli', lat: 8.71, lng: 77.75, hq: 'Tirunelveli', zone: 'South', taluks: 8, note: 'Tamiraparani plains & Agasthyamalai' },
    { name: 'Kanyakumari', lat: 8.18, lng: 77.43, hq: 'Nagercoil', zone: 'South', taluks: 6, note: 'Southernmost cape & rubber/hill tract' }
  ];

  const ZONE_FILLS = {
    North: 'zone-north',
    West: 'zone-west',
    Central: 'zone-central',
    Delta: 'zone-delta',
    South: 'zone-south'
  };

  // Major rivers
  const RIVERS = [
    { name: 'Cauvery', pts: [[12.15, 77.75], [11.78, 77.82], [11.34, 77.73], [10.95, 78.10], [10.86, 78.69], [10.82, 79.14], [11.08, 79.85]] },
    { name: 'Palar', pts: [[12.82, 78.55], [12.92, 79.13], [12.83, 79.70], [12.48, 80.15]] },
    { name: 'Vaigai', pts: [[9.75, 77.35], [10.01, 77.52], [9.92, 78.12], [9.65, 78.55], [9.37, 78.92]] },
    { name: 'Tamiraparani', pts: [[8.70, 77.35], [8.71, 77.75], [8.64, 78.12]] }
  ];

  // Major highway corridors with labels
  const HIGHWAYS = [
    { code: 'NH48', labelAt: [12.85, 78.70], pts: [[13.08, 80.27], [12.92, 79.13], [12.52, 78.21]] },
    { code: 'NH44', labelAt: [10.42, 78.05], pts: [[12.52, 78.21], [12.13, 78.16], [11.66, 78.15], [11.22, 78.17], [10.96, 78.08], [10.36, 77.98], [9.92, 78.12], [9.58, 77.96], [8.71, 77.75], [8.18, 77.43]] },
    { code: 'NH544', labelAt: [11.20, 77.48], pts: [[11.66, 78.15], [11.34, 77.72], [11.11, 77.34], [11.02, 76.96]] },
    { code: 'NH38', labelAt: [11.55, 79.10], pts: [[13.08, 80.27], [11.94, 79.49], [10.81, 78.69], [9.92, 78.12], [8.80, 78.13]] },
    { code: 'ECR', labelAt: [11.40, 79.78], pts: [[13.08, 80.27], [12.68, 80.02], [11.75, 79.75], [10.77, 79.84], [9.37, 78.83]] }
  ];

  // Hill ranges for topographic context
  const HILLS = [
    { name: 'Nilgiris', lat: 11.41, lng: 76.62, rx: 28, ry: 20 },
    { name: 'Shevaroy Hills', lat: 11.78, lng: 78.22, rx: 22, ry: 15 },
    { name: 'Palani Hills', lat: 10.25, lng: 77.52, rx: 26, ry: 16 },
    { name: 'Agasthyamalai', lat: 8.62, lng: 77.35, rx: 20, ry: 24 }
  ];

  const toPoints = pts => pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const toLatLngPath = coords => coords.map(([la, ln], i) => `${i ? 'L' : 'M'}${project(la, ln).map(n => n.toFixed(1)).join(' ')}`).join(' ');

  // Clip polygon `poly` against half-plane `dot(P - mid, dir) <= 0` (Sutherland-Hodgman)
  function clipHalfPlane(poly, mid, dir) {
    if (!poly.length) return [];
    const inside = p => (p[0] - mid[0]) * dir[0] + (p[1] - mid[1]) * dir[1] <= 0;
    const intersect = (a, b) => {
      const da = (a[0] - mid[0]) * dir[0] + (a[1] - mid[1]) * dir[1];
      const db = (b[0] - mid[0]) * dir[0] + (b[1] - mid[1]) * dir[1];
      const t = da / (da - db);
      return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    };
    const out = [];
    for (let i = 0; i < poly.length; i++) {
      const cur = poly[i];
      const prev = poly[(i + poly.length - 1) % poly.length];
      const curIn = inside(cur);
      const prevIn = inside(prev);
      if (curIn) {
        if (!prevIn) out.push(intersect(prev, cur));
        out.push(cur);
      } else if (prevIn) {
        out.push(intersect(prev, cur));
      }
    }
    return out;
  }

  // Generate seamless Voronoi cells for all Tamil Nadu districts
  function buildDistrictCells() {
    const projected = DISTRICTS.map(d => ({ ...d, pt: project(d.lat, d.lng) }));
    const bbox = [[-50, -50], [BOUNDS.w + 50, -50], [BOUNDS.w + 50, BOUNDS.h + 50], [-50, BOUNDS.h + 50]];
    return projected.map((d, idx) => {
      let cell = bbox;
      for (let j = 0; j < projected.length; j++) {
        if (idx === j) continue;
        const other = projected[j];
        const mid = [(d.pt[0] + other.pt[0]) / 2, (d.pt[1] + other.pt[1]) / 2];
        const dir = [other.pt[0] - d.pt[0], other.pt[1] - d.pt[1]];
        cell = clipHalfPlane(cell, mid, dir);
      }
      return { ...d, cell };
    });
  }

  const DISTRICT_CELLS = buildDistrictCells();

  function create(container, { records, mode = 'full', focusId = null, onSelectMini = null }) {
    const clipId = 'tnStateClip_' + (++mapCounter);
    let scale = 1;
    let tx = 0;
    let ty = 0;
    let activeLayer = 'street';
    let selectedParcelId = focusId;
    let selectedDistrict = null;
    let showDistricts = true;
    let showInfra = true;
    let dragging = false;
    let dragStart = { x: 0, y: 0 };

    const isMini = mode === 'mini';

    // Grid lines (1-degree graticule)
    let gridSvg = '';
    for (let lat = 8; lat <= 13; lat++) {
      const [, y] = project(lat, BOUNDS.minLng);
      gridSvg += `<line x1="0" y1="${y.toFixed(1)}" x2="${BOUNDS.w}" y2="${y.toFixed(1)}" class="map-grid-line" />`;
      if (!isMini) gridSvg += `<text x="10" y="${(y - 4).toFixed(1)}" class="map-grid-label">${lat}°N</text>`;
    }
    for (let lng = 76; lng <= 80; lng++) {
      const [x] = project(BOUNDS.maxLat, lng);
      gridSvg += `<line x1="${x.toFixed(1)}" y1="0" x2="${x.toFixed(1)}" y2="${BOUNDS.h}" class="map-grid-line" />`;
      if (!isMini) gridSvg += `<text x="${(x + 4).toFixed(1)}" y="16" class="map-grid-label">${lng}°E</text>`;
    }

    const tnProjectedPts = TN_OUTLINE.map(([la, ln]) => project(la, ln));

    // District Voronoi cells clipped to Tamil Nadu state outline
    const districtsSvg = DISTRICT_CELLS.map(d => {
      const parcelCount = records.filter(r => r.district.toLowerCase() === d.name.toLowerCase()).length;
      return `
        <polygon points="${toPoints(d.cell)}"
          class="map-district-poly ${ZONE_FILLS[d.zone] || ''} ${parcelCount > 0 ? 'has-parcels' : ''}"
          data-dist="${Store.esc(d.name)}" />`;
    }).join('');

    const districtLabelsSvg = !isMini ? DISTRICT_CELLS.map(d => `
      <g class="map-district-hq" data-dist="${Store.esc(d.name)}">
        <circle cx="${d.pt[0].toFixed(1)}" cy="${d.pt[1].toFixed(1)}" r="2.2" class="map-hq-dot" />
        <text x="${d.pt[0].toFixed(1)}" y="${(d.pt[1] - 5).toFixed(1)}" text-anchor="middle" class="map-district-label">${Store.esc(d.name)}</text>
      </g>`).join('') : '';

    // Hill contours
    const hillsSvg = HILLS.map(h => {
      const [hx, hy] = project(h.lat, h.lng);
      return `
        <g class="map-topo-contours">
          <ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="${h.rx}" ry="${h.ry}" />
          <ellipse cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" rx="${(h.rx * 0.58).toFixed(1)}" ry="${(h.ry * 0.58).toFixed(1)}" />
          ${!isMini ? `<text x="${hx.toFixed(1)}" y="${(hy + h.ry + 9).toFixed(1)}" text-anchor="middle" class="map-hill-label">${h.name}</text>` : ''}
        </g>`;
    }).join('');

    // Rivers & Highways
    const riversSvg = RIVERS.map(rv => {
      const midPt = rv.pts[Math.floor(rv.pts.length / 2)];
      const [lx, ly] = project(midPt[0], midPt[1]);
      return `
        <path d="${toLatLngPath(rv.pts)}" class="map-river-path" />
        ${!isMini ? `<text x="${lx.toFixed(1)}" y="${(ly - 4).toFixed(1)}" class="map-river-label">${rv.name} R.</text>` : ''}`;
    }).join('');

    const highwaysSvg = HIGHWAYS.map(hw => {
      const [lx, ly] = project(hw.labelAt[0], hw.labelAt[1]);
      return `
        <path d="${toLatLngPath(hw.pts)}" class="map-road-path" />
        ${!isMini ? `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" class="map-road-label">${hw.code}</text>` : ''}`;
    }).join('');

    // Parcel polygons & markers
    const parcelsSvg = records.map(r => {
      const [cx, cy] = project(r.lat, r.lng);
      const half = Math.max(7, Math.min(18, Math.sqrt(r.area) * 4.5));
      const color = colors[r.status] || '#10b981';
      const isFocused = r.id === selectedParcelId;
      return `
        <g class="map-parcel ${isFocused ? 'focused' : ''}" data-rid="${Store.esc(r.id)}">
          ${!isMini ? `<rect x="${(cx - half).toFixed(1)}" y="${(cy - half).toFixed(1)}" width="${(half * 2).toFixed(1)}" height="${(half * 2).toFixed(1)}" rx="2"
            fill="${color}" fill-opacity="0.45" stroke="${color}" stroke-width="${isFocused ? 3 : 1.8}" vector-effect="non-scaling-stroke" />` : ''}
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isMini ? 6 : 4.5}" fill="${color}" stroke="#ffffff" stroke-width="1.6" vector-effect="non-scaling-stroke" />
        </g>`;
    }).join('');

    container.innerHTML = `
      <div class="pure-map layer-${activeLayer} ${isMini ? 'pure-map-mini' : 'pure-map-full'} border shadow-sm position-relative overflow-hidden">
        <svg class="pure-map-svg w-100 h-100" viewBox="0 0 ${BOUNDS.w} ${BOUNDS.h}" preserveAspectRatio="xMidYMid meet">
          <defs>
            <clipPath id="${clipId}">
              <polygon points="${toPoints(tnProjectedPts)}" />
            </clipPath>
          </defs>
          <g id="pmViewport">
            <rect x="-400" y="-400" width="1600" height="1400" class="map-sea-bg" />
            ${gridSvg}
            <polygon points="${toPoints(tnProjectedPts)}" class="map-land-poly" />
            <g class="map-districts-layer" clip-path="url(#${clipId})">${districtsSvg}</g>
            <polygon points="${toPoints(tnProjectedPts)}" class="map-state-border" />
            <g class="map-infra-layer">
              ${hillsSvg}
              ${riversSvg}
              ${highwaysSvg}
            </g>
            <g class="map-district-labels-layer">${districtLabelsSvg}</g>
            <text x="645" y="340" class="map-sea-label">BAY OF BENGAL</text>
            ${parcelsSvg}
          </g>
        </svg>

        ${!isMini ? `
          <!-- Search Bar (searches districts AND parcels) -->
          <form id="pmSearchForm" class="position-absolute top-0 start-0 m-3 d-flex gap-1" style="z-index: 10; max-width: 300px; width: 60%;">
            <input id="pmSearchInput" type="search" class="form-control form-control-sm shadow-sm" placeholder="Search district, parcel, survey…" />
            <button class="btn btn-success btn-sm shadow-sm" type="submit" aria-label="Search"><i class="bi bi-search"></i></button>
          </form>

          <!-- Layer & Detail Controls -->
          <div class="position-absolute top-0 end-0 m-3 d-flex flex-wrap gap-1 justify-content-end" style="z-index: 10;">
            <div class="btn-group btn-group-sm shadow-sm" role="group" aria-label="Detail toggles">
              <button type="button" id="pmToggleDist" class="btn btn-light active" title="Toggle district boundaries">Districts</button>
              <button type="button" id="pmToggleInfra" class="btn btn-light active" title="Toggle rivers, roads & hills">Infra</button>
            </div>
            <div class="btn-group btn-group-sm shadow-sm" role="group" aria-label="Map layers">
              <button type="button" class="btn btn-light active" data-layer="street">Street</button>
              <button type="button" class="btn btn-light" data-layer="satellite">Satellite</button>
              <button type="button" class="btn btn-light" data-layer="topo">Topo</button>
            </div>
          </div>

          <!-- Zoom / Reset / Fullscreen Controls -->
          <div class="position-absolute start-0 ms-3 d-flex flex-column gap-1" style="top: 60px; z-index: 10;">
            <button id="pmZoomIn" class="btn btn-light btn-sm border shadow-sm" title="Zoom in"><i class="bi bi-plus-lg"></i></button>
            <button id="pmZoomOut" class="btn btn-light btn-sm border shadow-sm" title="Zoom out"><i class="bi bi-dash-lg"></i></button>
            <button id="pmReset" class="btn btn-light btn-sm border shadow-sm" title="Reset view"><i class="bi bi-arrow-counterclockwise"></i></button>
            <button id="pmFull" class="btn btn-light btn-sm border shadow-sm" title="Full screen"><i class="bi bi-arrows-fullscreen"></i></button>
          </div>

          <!-- Compass, Scale & Live Hover Readout -->
          <div class="position-absolute bottom-0 end-0 m-3 text-end no-select" style="z-index: 10;">
            <div class="badge bg-body text-body border shadow-sm mb-1 d-block">
              <i class="bi bi-compass me-1 text-success"></i>N · <span id="pmZoomLabel">100%</span>
            </div>
            <div id="pmCoordsLabel" class="badge bg-body text-body-secondary border shadow-sm d-block" style="font-size: 11px;">30 Districts · Tamil Nadu</div>
          </div>

          <!-- Legend -->
          <div class="card position-absolute bottom-0 start-0 m-3 p-2 shadow-sm small" style="z-index: 10;">
            ${Object.entries(colors).map(([k, c]) => `
              <div class="d-flex align-items-center gap-2">
                <span class="rounded-1 d-inline-block" style="width: 12px; height: 12px; background: ${c};"></span>
                <span>${k}</span>
              </div>`).join('')}
            <div class="d-flex align-items-center gap-2 mt-1 border-top pt-1">
              <span class="d-inline-block border-bottom border-primary border-2" style="width: 12px;"></span>
              <span style="font-size: 11px;">Rivers</span>
            </div>
            <div class="d-flex align-items-center gap-2">
              <span class="d-inline-block border-bottom border-warning border-2" style="width: 12px; border-style: dashed !important;"></span>
              <span style="font-size: 11px;">Highways</span>
            </div>
            <div class="text-body-secondary mt-1" style="font-size: 10px;">Click any district or parcel</div>
          </div>

          <!-- Info Popup Card (for Parcel OR District) -->
          <div id="pmPopup" class="card position-absolute top-0 end-0 m-3 mt-5 shadow border-0 d-none" style="width: 275px; z-index: 15;">
            <div class="card-body p-3 small">
              <div class="d-flex justify-content-between align-items-start mb-1">
                <strong id="pmPopTitle"></strong>
                <button id="pmPopClose" type="button" class="btn-close btn-close-sm" aria-label="Close"></button>
              </div>
              <div id="pmPopBody"></div>
            </div>
          </div>

          <!-- Search Feedback -->
          <div id="pmMsg" class="alert alert-warning py-1 px-3 small position-absolute bottom-0 start-50 translate-middle-x mb-3 d-none" style="z-index: 15;"></div>
        ` : `
          <div id="pmMiniTip" class="badge bg-dark text-white position-absolute bottom-0 start-0 m-2 d-none" style="z-index: 10;"></div>
        `}
      </div>`;

    const mapRoot = container.querySelector('.pure-map');
    const svg = container.querySelector('.pure-map-svg');
    const viewport = container.querySelector('#pmViewport');

    const applyTransform = () => {
      viewport.setAttribute('transform', `translate(${tx.toFixed(1)}, ${ty.toFixed(1)}) scale(${scale.toFixed(2)})`);
      const zoomLbl = container.querySelector('#pmZoomLabel');
      if (zoomLbl) zoomLbl.textContent = Math.round(scale * 100) + '%';
    };

    const showParcelPopup = rec => {
      const pop = container.querySelector('#pmPopup');
      if (!pop) return;
      container.querySelector('#pmPopTitle').innerHTML = `${Store.esc(rec.id)} <span class="badge rounded-pill ${statusBg[rec.status]} ms-1">${Store.esc(rec.status)}</span>`;
      container.querySelector('#pmPopBody').innerHTML = `
        <div class="text-body-secondary mb-1">Survey: <strong>${Store.esc(rec.survey)}</strong></div>
        <div>${Store.esc(rec.village)}, <strong>${Store.esc(rec.district)}</strong> District</div>
        <div class="mb-2">${Store.esc(rec.cls)} · ${rec.area} acres</div>
        <div class="text-body-secondary mb-2" style="font-size: 11px;">Lat ${rec.lat.toFixed(4)}, Lng ${rec.lng.toFixed(4)}</div>
        <a href="#records?q=${encodeURIComponent(rec.id)}" class="btn btn-outline-success btn-sm w-100">Open in Records</a>`;
      pop.classList.remove('d-none');
    };

    const showDistrictPopup = dist => {
      const pop = container.querySelector('#pmPopup');
      if (!pop) return;
      const dRecs = records.filter(r => r.district.toLowerCase() === dist.name.toLowerCase());
      const totalAcres = dRecs.reduce((s, r) => s + r.area, 0);
      const countSt = s => dRecs.filter(r => r.status === s).length;

      container.querySelector('#pmPopTitle').innerHTML = `${Store.esc(dist.name)} District <span class="badge text-bg-secondary ms-1">${Store.esc(dist.zone)}</span>`;
      container.querySelector('#pmPopBody').innerHTML = `
        <div class="text-body-secondary mb-1">${Store.esc(dist.note)}</div>
        <div class="mb-2">HQ: <strong>${Store.esc(dist.hq)}</strong> · Taluks: <strong>${dist.taluks}</strong></div>
        <div class="border-top pt-2 mb-2">
          <div>Demo parcels: <strong>${dRecs.length}</strong> (${totalAcres.toFixed(1)} acres)</div>
          ${dRecs.length ? `
            <div class="d-flex gap-1 mt-1">
              <span class="badge text-bg-success">${countSt('Verified')} Verified</span>
              <span class="badge text-bg-warning">${countSt('Pending')} Pending</span>
              <span class="badge text-bg-danger">${countSt('Rejected')} Rejected</span>
            </div>` : '<div class="text-body-secondary" style="font-size: 11px;">No demo parcels registered in this district yet.</div>'}
        </div>
        ${dRecs.length ? `<a href="#records?q=${encodeURIComponent(dist.name)}" class="btn btn-outline-success btn-sm w-100">View District Records</a>` : ''}`;
      pop.classList.remove('d-none');
    };

    const highlightSelection = () => {
      container.querySelectorAll('.map-parcel').forEach(g => {
        g.classList.toggle('focused', g.dataset.rid === selectedParcelId);
      });
      container.querySelectorAll('.map-district-poly').forEach(p => {
        p.classList.toggle('active-dist', p.dataset.dist === selectedDistrict);
      });
    };

    const focusPoint = (pt, zoomLevel = 2.4) => {
      scale = zoomLevel;
      tx = BOUNDS.w / 2 - pt[0] * scale;
      ty = BOUNDS.h / 2 - pt[1] * scale;
      applyTransform();
    };

    const focusRecord = (rec, zoomLevel = 2.4) => {
      if (!rec) return;
      selectedParcelId = rec.id;
      selectedDistrict = rec.district;
      focusPoint(project(rec.lat, rec.lng), zoomLevel);
      highlightSelection();
      if (!isMini) showParcelPopup(rec);
    };

    const focusDistrict = (dist, zoomLevel = 2.1) => {
      if (!dist) return;
      selectedDistrict = dist.name;
      selectedParcelId = null;
      focusPoint(dist.pt, zoomLevel);
      highlightSelection();
      if (!isMini) showDistrictPopup(dist);
    };

    // Parcel click & hover handlers
    container.querySelectorAll('.map-parcel').forEach(g => {
      const rec = records.find(r => r.id === g.dataset.rid);
      if (!rec) return;
      g.addEventListener('click', e => {
        e.stopPropagation();
        if (isMini && onSelectMini) onSelectMini(rec.id);
        else focusRecord(rec, Math.max(scale, 2.3));
      });
      if (isMini) {
        const tip = container.querySelector('#pmMiniTip');
        g.addEventListener('mouseenter', () => {
          tip.textContent = `${rec.village}, ${rec.district} (${rec.id}) · ${rec.status}`;
          tip.classList.remove('d-none');
        });
        g.addEventListener('mouseleave', () => tip.classList.add('d-none'));
      }
    });

    // District polygon click & hover handlers
    container.querySelectorAll('[data-dist]').forEach(el => {
      const dist = DISTRICT_CELLS.find(d => d.name === el.dataset.dist);
      if (!dist) return;
      if (isMini) {
        const tip = container.querySelector('#pmMiniTip');
        el.addEventListener('mouseenter', () => {
          tip.textContent = `${dist.name} District (${dist.zone} Zone)`;
          tip.classList.remove('d-none');
        });
        el.addEventListener('mouseleave', () => tip.classList.add('d-none'));
      } else {
        el.addEventListener('click', e => {
          e.stopPropagation();
          focusDistrict(dist, Math.max(scale, 1.9));
        });
      }
    });

    if (!isMini) {
      const zoomBy = factor => {
        const nextScale = Math.max(0.8, Math.min(5, scale * factor));
        const ratio = nextScale / scale;
        tx = BOUNDS.w / 2 - (BOUNDS.w / 2 - tx) * ratio;
        ty = BOUNDS.h / 2 - (BOUNDS.h / 2 - ty) * ratio;
        scale = nextScale;
        applyTransform();
      };

      container.querySelector('#pmZoomIn').addEventListener('click', () => zoomBy(1.3));
      container.querySelector('#pmZoomOut').addEventListener('click', () => zoomBy(1 / 1.3));
      container.querySelector('#pmReset').addEventListener('click', () => {
        scale = 1; tx = 0; ty = 0;
        selectedDistrict = null; selectedParcelId = null;
        highlightSelection();
        applyTransform();
        container.querySelector('#pmPopup').classList.add('d-none');
      });
      container.querySelector('#pmFull').addEventListener('click', () => {
        document.fullscreenElement ? document.exitFullscreen() : mapRoot.requestFullscreen();
      });
      container.querySelector('#pmPopClose').addEventListener('click', () => {
        container.querySelector('#pmPopup').classList.add('d-none');
      });

      // Detail toggles (Districts & Infrastructure)
      container.querySelector('#pmToggleDist').addEventListener('click', e => {
        showDistricts = !showDistricts;
        e.currentTarget.classList.toggle('active', showDistricts);
        mapRoot.classList.toggle('hide-districts', !showDistricts);
      });
      container.querySelector('#pmToggleInfra').addEventListener('click', e => {
        showInfra = !showInfra;
        e.currentTarget.classList.toggle('active', showInfra);
        mapRoot.classList.toggle('hide-infra', !showInfra);
      });

      // Layer switching
      container.querySelectorAll('[data-layer]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeLayer = btn.dataset.layer;
          mapRoot.classList.remove('layer-street', 'layer-satellite', 'layer-topo');
          mapRoot.classList.add('layer-' + activeLayer);
          container.querySelectorAll('[data-layer]').forEach(b => b.classList.toggle('active', b === btn));
        });
      });

      // Drag to pan
      svg.addEventListener('mousedown', e => {
        dragging = true;
        dragStart = { x: e.clientX, y: e.clientY };
        mapRoot.classList.add('grabbing');
      });
      const onMove = e => {
        if (!dragging) return;
        const rect = svg.getBoundingClientRect();
        tx += ((e.clientX - dragStart.x) / rect.width) * BOUNDS.w;
        ty += ((e.clientY - dragStart.y) / rect.height) * BOUNDS.h;
        dragStart = { x: e.clientX, y: e.clientY };
        applyTransform();
      };
      const onUp = () => {
        dragging = false;
        mapRoot.classList.remove('grabbing');
      };
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      App.registerCleanup(() => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      });

      svg.addEventListener('wheel', e => {
        e.preventDefault();
        zoomBy(e.deltaY < 0 ? 1.15 : 1 / 1.15);
      }, { passive: false });

      // Live cursor coordinate + district readout
      svg.addEventListener('mousemove', e => {
        const rect = svg.getBoundingClientRect();
        const svgX = ((e.clientX - rect.left) / rect.width) * BOUNDS.w;
        const svgY = ((e.clientY - rect.top) / rect.height) * BOUNDS.h;
        const worldX = (svgX - tx) / scale;
        const worldY = (svgY - ty) / scale;
        const lng = BOUNDS.minLng + ((worldX - BOUNDS.padX) / (BOUNDS.w - BOUNDS.padX * 2)) * (BOUNDS.maxLng - BOUNDS.minLng);
        const lat = BOUNDS.maxLat - ((worldY - BOUNDS.padY) / (BOUNDS.h - BOUNDS.padY * 2)) * (BOUNDS.maxLat - BOUNDS.minLat);
        const distName = e.target?.dataset?.dist;
        const lbl = container.querySelector('#pmCoordsLabel');
        if (lbl) lbl.textContent = `${distName ? distName + ' · ' : ''}${lat.toFixed(2)}°N, ${lng.toFixed(2)}°E`;
      });

      // Local search: checks parcels first, then districts
      container.querySelector('#pmSearchForm').addEventListener('submit', e => {
        e.preventDefault();
        const q = container.querySelector('#pmSearchInput').value.trim().toLowerCase();
        const msgBox = container.querySelector('#pmMsg');
        if (!q) return;

        const parcelMatch = records.find(r =>
          [r.id, r.survey, r.village, r.owner, r.cls].some(v => v.toLowerCase().includes(q))
        );
        if (parcelMatch) {
          msgBox.classList.add('d-none');
          focusRecord(parcelMatch, 2.6);
          return;
        }

        const distMatch = DISTRICT_CELLS.find(d =>
          d.name.toLowerCase().includes(q) || d.hq.toLowerCase().includes(q) || d.zone.toLowerCase().includes(q)
        );
        if (distMatch) {
          msgBox.classList.add('d-none');
          focusDistrict(distMatch, 2.2);
          return;
        }

        const fallbackParcel = records.find(r => r.district.toLowerCase().includes(q));
        if (fallbackParcel) {
          msgBox.classList.add('d-none');
          focusRecord(fallbackParcel, 2.6);
        } else {
          msgBox.textContent = `No district or parcel matching "${q}".`;
          msgBox.classList.remove('d-none');
        }
      });

      if (focusId) {
        const target = records.find(r => r.id === focusId);
        if (target) focusRecord(target, 2.5);
      }
    }
  }

  return { create };
})();
