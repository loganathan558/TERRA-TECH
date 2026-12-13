// All 10 page renderers using Bootstrap 5.3, Chart.js, and Leaflet
const Pages = (() => {
  const { classes, statuses, colors, statusBg, polygonCoords, exportCSV } = TerraData;

  const demoBadge = '<span class="badge bg-gold-soft text-warning-emphasis text-uppercase">Demonstration data</span>';
  const badgeHtml = s => `<span class="badge rounded-pill ${statusBg[s] || 'text-bg-secondary'}">${Store.esc(s)}</span>`;

  function makeChart(canvasId, config) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;
    const chart = new Chart(ctx, config);
    App.registerCleanup(() => chart.destroy());
    return chart;
  }

  function groupBy(rows, key, valFn = () => 1) {
    const out = {};
    rows.forEach(r => {
      out[r[key]] = (out[r[key]] || 0) + valFn(r);
    });
    return out;
  }

  // ==================== 1. DASHBOARD ====================
  function dashboard(el) {
    const { user, records } = Store.state;
    const countStatus = s => records.filter(r => r.status === s).length;
    const areaByDist = groupBy(records, 'district', r => r.area);
    const activities = records
      .flatMap(r => r.history.map(h => ({ ...h, id: r.id })))
      .sort((a, b) => b.t.localeCompare(a.t))
      .slice(0, 6);

    const kpiCard = (icon, bgClass, label, value, targetHash) => `
      <div class="col-sm-6 col-xl-3">
        <button class="card border-0 shadow-sm w-100 text-start p-3 h-100 d-flex flex-row align-items-center gap-3" onclick="App.navigate('${targetHash}')">
          <span class="rounded-3 p-3 ${bgClass}"><i class="bi ${icon} fs-5"></i></span>
          <span>
            <div class="fs-4 fw-bold">${value}</div>
            <div class="small text-body-secondary">${label}</div>
          </span>
        </button>
      </div>`;

    el.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h3 class="fw-bold mb-0">Welcome back, ${Store.esc(user.name)} 👋</h3>
          <p class="small text-body-secondary mb-0">Land governance overview</p>
        </div>
        ${demoBadge}
      </div>

      <div class="row g-3 mb-4">
        ${kpiCard('bi-layers', 'bg-success-subtle text-success', 'Mapped land parcels', records.length, '#explorer')}
        ${kpiCard('bi-house', 'bg-primary-subtle text-primary', 'Registered properties', records.length, '#records')}
        ${kpiCard('bi-clock', 'bg-warning-subtle text-warning-emphasis', 'Pending verification', countStatus('Pending'), '#verification')}
        ${kpiCard('bi-check-circle', 'bg-success-subtle text-success', 'Approved land records', countStatus('Verified'), '#records?status=Verified')}
      </div>

      <div class="d-flex flex-wrap gap-2 mb-4">
        <button class="btn btn-success btn-sm" onclick="App.navigate('#records?add=1')"><i class="bi bi-plus-lg me-1"></i>Add record</button>
        <button class="btn btn-outline-secondary btn-sm" onclick="App.navigate('#explorer')"><i class="bi bi-map me-1"></i>Open map</button>
        <button class="btn btn-outline-secondary btn-sm" onclick="App.navigate('#verification')"><i class="bi bi-shield-check me-1"></i>Review pending</button>
      </div>

      <div class="row g-3 mb-4">
        <div class="col-lg-4">
          <div class="card border-0 shadow-sm p-3 h-100">
            <h6 class="fw-semibold mb-3">Verification status</h6>
            <canvas id="dashStatusChart"></canvas>
          </div>
        </div>
        <div class="col-lg-8">
          <div class="card border-0 shadow-sm p-3 h-100">
            <h6 class="fw-semibold mb-3">Area (acres) by district</h6>
            <canvas id="dashDistrictChart"></canvas>
          </div>
        </div>
      </div>

      <div class="row g-3">
        <div class="col-lg-6">
          <div class="card border-0 shadow-sm p-3 h-100">
            <h6 class="fw-semibold mb-2">Geographic overview</h6>
            <div id="dashMiniMap" class="map-overview"></div>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="card border-0 shadow-sm p-3 h-100">
            <h6 class="fw-semibold mb-2">Recent activities</h6>
            <ul class="list-group list-group-flush">
              ${activities.map(a => `
                <li class="list-group-item px-0 bg-transparent">
                  <div class="small"><strong>${Store.esc(a.id)}</strong> · ${Store.esc(a.msg)}</div>
                  <div class="text-body-secondary" style="font-size: 0.75rem;">${Store.esc(a.t)}</div>
                </li>`).join('')}
            </ul>
          </div>
        </div>
      </div>`;

    const stKeys = Object.keys(colors);
    makeChart('dashStatusChart', {
      type: 'doughnut',
      data: {
        labels: stKeys,
        datasets: [{ data: stKeys.map(countStatus), backgroundColor: Object.values(colors) }]
      },
      options: {
        onClick: (_, items) => items[0] && App.navigate('#records?status=' + stKeys[items[0].index])
      }
    });

    const dKeys = Object.keys(areaByDist);
    makeChart('dashDistrictChart', {
      type: 'bar',
      data: {
        labels: dKeys,
        datasets: [{ label: 'Acres', data: dKeys.map(k => +areaByDist[k].toFixed(1)), backgroundColor: '#10b981' }]
      },
      options: {
        onClick: (_, items) => items[0] && App.navigate('#records?q=' + encodeURIComponent(dKeys[items[0].index]))
      }
    });

    PureMap.create(document.getElementById('dashMiniMap'), {
      records,
      mode: 'mini',
      onSelectMini: id => App.navigate('#explorer?id=' + id)
    });
  }

  // ==================== 2. LAND EXPLORER ====================
  function explorer(el, params) {
    const { records } = Store.state;
    const focusId = params.get('id');

    el.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
        <h3 class="fw-bold mb-0">Land Explorer</h3>
        ${demoBadge}
      </div>
      <p class="small text-body-secondary mb-2">Pure front-end district-level map of Tamil Nadu (30 districts, rivers, highways, hill ranges, and demo land parcels).</p>
      <div id="explorerMap"></div>`;

    PureMap.create(document.getElementById('explorerMap'), {
      records,
      mode: 'full',
      focusId
    });
  }

  // ==================== 3. LAND RECORDS ====================
  function records(el, params) {
    let q = params.get('q') || '';
    let statusFilter = params.get('status') || '';
    let classFilter = '';
    let sort = { key: 'id', dir: 1 };

    const openRecordForm = rec => {
      const r = rec || {
        survey: '', district: '', village: '', owner: '',
        area: '', cls: 'Residential', status: 'Pending',
        date: new Date().toISOString().slice(0, 10), lat: '', lng: ''
      };
      const field = (id, label, val, type = 'text') => `
        <div class="col-sm-6">
          <label class="form-label small text-body-secondary">${label}</label>
          <input id="rec_${id}" type="${type}" class="form-control form-control-sm" value="${Store.esc(val)}" />
          <div id="err_${id}" class="text-danger" style="font-size: 0.75rem;"></div>
        </div>`;

      App.showModal(r.id ? 'Edit ' + r.id : 'Add sample record', `
        <form id="recordForm" class="row g-2" novalidate>
          ${field('survey', 'Survey number', r.survey)}
          ${field('district', 'District', r.district)}
          ${field('village', 'Village', r.village)}
          ${field('owner', 'Owner (sample)', r.owner)}
          ${field('area', 'Area (acres)', r.area, 'number')}
          ${field('date', 'Registration date', r.date, 'date')}
          ${field('lat', 'Latitude (e.g. 11.02)', r.lat)}
          ${field('lng', 'Longitude (e.g. 77.00)', r.lng)}
          <div class="col-sm-6">
            <label class="form-label small text-body-secondary">Classification</label>
            <select id="rec_cls" class="form-select form-select-sm">
              ${classes.map(c => `<option ${r.cls === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </div>
          <div class="col-sm-6">
            <label class="form-label small text-body-secondary">Status</label>
            <select id="rec_status" class="form-select form-select-sm">
              ${statuses.map(s => `<option ${r.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div class="col-12 mt-3">
            <button type="submit" class="btn btn-success w-100">Save</button>
          </div>
        </form>`);

      document.getElementById('recordForm').addEventListener('submit', e => {
        e.preventDefault();
        const getVal = k => document.getElementById('rec_' + k).value.trim();
        const data = {
          id: r.id,
          survey: getVal('survey'),
          district: getVal('district'),
          village: getVal('village'),
          owner: getVal('owner'),
          area: getVal('area'),
          date: getVal('date'),
          lat: getVal('lat'),
          lng: getVal('lng'),
          cls: getVal('cls'),
          status: getVal('status')
        };

        const errs = {};
        ['survey', 'district', 'village', 'owner'].forEach(k => { if (!data[k]) errs[k] = 'Required'; });
        if (!(+data.area > 0)) errs.area = 'Enter area > 0';
        if (data.lat === '' || isNaN(+data.lat) || Math.abs(+data.lat) > 90) errs.lat = 'Valid latitude';
        if (data.lng === '' || isNaN(+data.lng) || Math.abs(+data.lng) > 180) errs.lng = 'Valid longitude';

        ['survey', 'district', 'village', 'owner', 'area', 'lat', 'lng'].forEach(k => {
          document.getElementById('err_' + k).textContent = errs[k] || '';
        });
        if (Object.keys(errs).length) return;

        Store.saveRecord({ ...data, area: +data.area, lat: +data.lat, lng: +data.lng });
        App.hideModal();
        App.updateHeaderUI();
        renderTable();
      });
    };

    const renderTable = () => {
      const rows = Store.state.records
        .filter(r =>
          (!q || Object.values(r).join(' ').toLowerCase().includes(q.toLowerCase())) &&
          (!statusFilter || r.status === statusFilter) &&
          (!classFilter || r.cls === classFilter)
        )
        .sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : -1) * sort.dir);

      const cols = [
        ['id', 'ID'], ['survey', 'Survey No.'], ['district', 'District'], ['village', 'Village'],
        ['owner', 'Owner (sample)'], ['area', 'Acres'], ['cls', 'Class'], ['status', 'Status'], ['date', 'Registered']
      ];

      document.getElementById('recordsTableHead').innerHTML = `
        <tr>
          ${cols.map(([k, l]) => `<th role="button" class="text-nowrap" data-sort="${k}">${l} <i class="bi bi-arrow-down-up small text-body-secondary"></i></th>`).join('')}
          <th>Actions</th>
        </tr>`;

      document.getElementById('recordsTableBody').innerHTML = rows.map(r => `
        <tr>
          <td class="fw-semibold">${Store.esc(r.id)}</td>
          <td>${Store.esc(r.survey)}</td>
          <td>${Store.esc(r.district)}</td>
          <td>${Store.esc(r.village)}</td>
          <td>${Store.esc(r.owner)}</td>
          <td>${r.area}</td>
          <td>${Store.esc(r.cls)}</td>
          <td>${badgeHtml(r.status)}</td>
          <td>${Store.esc(r.date)}</td>
          <td class="text-nowrap">
            <button class="btn btn-sm btn-outline-secondary me-1" data-action="view" data-id="${r.id}" title="View"><i class="bi bi-eye"></i></button>
            <button class="btn btn-sm btn-outline-secondary me-1" data-action="map" data-id="${r.id}" title="Map"><i class="bi bi-map"></i></button>
            <button class="btn btn-sm btn-outline-secondary me-1" data-action="edit" data-id="${r.id}" title="Edit"><i class="bi bi-pencil"></i></button>
            <button class="btn btn-sm btn-outline-danger" data-action="del" data-id="${r.id}" title="Delete"><i class="bi bi-trash"></i></button>
          </td>
        </tr>`).join('');

      document.getElementById('recordsEmpty').classList.toggle('d-none', rows.length > 0);
    };

    el.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div class="d-flex align-items-center gap-2">
          <h3 class="fw-bold mb-0">Land Records</h3>
          ${demoBadge}
        </div>
        <button id="addRecordBtn" class="btn btn-success btn-sm"><i class="bi bi-plus-lg me-1"></i>Add record</button>
      </div>

      <div class="row g-2 mb-3">
        <div class="col-md-4"><input id="recSearch" type="search" class="form-control form-control-sm" placeholder="Search…" value="${Store.esc(q)}" /></div>
        <div class="col-6 col-md-3">
          <select id="recStatusFilter" class="form-select form-select-sm">
            <option value="">All statuses</option>
            ${statuses.map(s => `<option ${statusFilter === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="col-6 col-md-3">
          <select id="recClassFilter" class="form-select form-select-sm">
            <option value="">All classifications</option>
            ${classes.map(c => `<option>${c}</option>`).join('')}
          </select>
        </div>
        <div class="col-md-2"><button id="recClearBtn" class="btn btn-outline-secondary btn-sm w-100">Clear</button></div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead id="recordsTableHead" class="table-light"></thead>
            <tbody id="recordsTableBody"></tbody>
          </table>
        </div>
        <p id="recordsEmpty" class="text-center text-body-secondary py-4 mb-0 d-none">No records match.</p>
      </div>`;

    document.getElementById('addRecordBtn').addEventListener('click', () => openRecordForm(null));
    document.getElementById('recSearch').addEventListener('input', e => { q = e.target.value; renderTable(); });
    document.getElementById('recStatusFilter').addEventListener('change', e => { statusFilter = e.target.value; renderTable(); });
    document.getElementById('recClassFilter').addEventListener('change', e => { classFilter = e.target.value; renderTable(); });
    document.getElementById('recClearBtn').addEventListener('click', () => {
      q = ''; statusFilter = ''; classFilter = '';
      document.getElementById('recSearch').value = '';
      document.getElementById('recStatusFilter').value = '';
      document.getElementById('recClassFilter').value = '';
      renderTable();
    });

    document.getElementById('recordsTableHead').addEventListener('click', e => {
      const th = e.target.closest('[data-sort]');
      if (!th) return;
      const key = th.dataset.sort;
      sort = { key, dir: sort.key === key ? -sort.dir : 1 };
      renderTable();
    });

    document.getElementById('recordsTableBody').addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const rec = Store.state.records.find(r => r.id === btn.dataset.id);
      if (!rec) return;

      const action = btn.dataset.action;
      if (action === 'map') App.navigate('#explorer?id=' + rec.id);
      else if (action === 'edit') openRecordForm(rec);
      else if (action === 'view') {
        const fields = ['survey', 'district', 'village', 'owner', 'area', 'cls', 'status', 'date', 'lat', 'lng'];
        App.showModal('Record ' + rec.id, `
          <div class="row g-2 small mb-3">
            ${fields.map(k => `
              <div class="col-6">
                <div class="text-body-secondary text-uppercase" style="font-size: 0.7rem;">${k}</div>
                <div class="fw-medium">${Store.esc(rec[k])}</div>
              </div>`).join('')}
          </div>
          <h6 class="fw-semibold">History</h6>
          ${rec.history.map(h => `<div class="small text-body-secondary">${Store.esc(h.t)} – ${Store.esc(h.msg)}</div>`).join('')}
        `);
      } else if (action === 'del') {
        App.showModal('Delete record?', `
          <p class="small">Permanently delete <strong>${Store.esc(rec.id)}</strong> (${Store.esc(rec.village)})? This cannot be undone.</p>
          <div class="d-flex gap-2">
            <button id="confirmDelBtn" class="btn btn-danger btn-sm">Delete</button>
            <button class="btn btn-outline-secondary btn-sm" data-bs-dismiss="modal">Cancel</button>
          </div>`);
        document.getElementById('confirmDelBtn').addEventListener('click', () => {
          Store.deleteRecord(rec.id);
          App.hideModal();
          App.updateHeaderUI();
          renderTable();
        });
      }
    });

    renderTable();
    if (params.get('add')) openRecordForm(null);
  }

  // ==================== 4. LAND VERIFICATION ====================
  function verification(el) {
    let activeTab = 'Pending';
    let selectedId = null;

    const renderView = () => {
      const { records: recs, docs } = Store.state;
      const list = recs.filter(r => r.status === activeTab);
      const cur = recs.find(r => r.id === selectedId);

      el.innerHTML = `
        <h3 class="fw-bold mb-3">Land Verification</h3>
        <div class="alert alert-warning py-2 small">
          SIMULATED workflow for demonstration – status changes here are not actual government verification.
        </div>

        <div class="d-flex flex-wrap gap-2 mb-3">
          ${statuses.map(s => `
            <button class="btn btn-sm ${activeTab === s ? 'btn-success' : 'btn-outline-secondary'}" data-tab="${s}">
              ${s} (${recs.filter(r => r.status === s).length})
            </button>`).join('')}
        </div>

        <div class="row g-3">
          <div class="col-lg-6">
            <div class="card border-0 shadow-sm overflow-hidden">
              <div class="list-group list-group-flush">
                ${list.map(r => `
                  <button class="list-group-item list-group-item-action ${selectedId === r.id ? 'active' : ''}" data-sel="${r.id}">
                    <div class="fw-semibold">${Store.esc(r.id)} · ${Store.esc(r.village)}, ${Store.esc(r.district)}</div>
                    <div class="small opacity-75">Survey ${Store.esc(r.survey)} · ${r.area} acres</div>
                  </button>`).join('')}
                ${!list.length ? '<div class="p-4 text-center text-body-secondary">Nothing here.</div>' : ''}
              </div>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="card border-0 shadow-sm p-3">
              ${cur ? `
                <div class="d-flex justify-content-between align-items-center mb-1">
                  <h5 class="fw-semibold mb-0">${Store.esc(cur.id)}</h5>
                  ${badgeHtml(cur.status)}
                </div>
                <p class="small mb-2">${Store.esc(cur.owner)} · ${Store.esc(cur.cls)} · ${cur.area} acres</p>
                <p class="small text-body-secondary">
                  ${docs.length} document(s) in Document Management
                  (<a href="#documents" class="text-success">upload / view</a>)
                </p>
                <textarea id="verRemark" class="form-control form-control-sm mb-2" rows="2" placeholder="Remarks (optional)"></textarea>
                <div class="d-flex flex-wrap gap-2 mb-3">
                  ${statuses.filter(s => s !== cur.status).map(s => {
                    const cls = s === 'Rejected' ? 'btn-danger' : s === 'Pending' ? 'btn-warning' : 'btn-success';
                    return `<button class="btn btn-sm ${cls}" data-mark="${s}">Mark ${s}</button>`;
                  }).join('')}
                </div>
                <h6 class="fw-semibold small">Verification history</h6>
                <ul class="list-group list-group-flush">
                  ${cur.history.map(h => `<li class="list-group-item px-0 py-1 small bg-transparent">${Store.esc(h.t)} – ${Store.esc(h.msg)}</li>`).join('')}
                </ul>`
                : '<p class="text-center text-body-secondary py-5 mb-0">Select a request to view details.</p>'}
            </div>
          </div>
        </div>`;

      el.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => {
        activeTab = b.dataset.tab;
        selectedId = null;
        renderView();
      }));
      el.querySelectorAll('[data-sel]').forEach(b => b.addEventListener('click', () => {
        selectedId = b.dataset.sel;
        renderView();
      }));
      el.querySelectorAll('[data-mark]').forEach(b => b.addEventListener('click', () => {
        const rem = document.getElementById('verRemark').value.trim();
        Store.setStatus(cur.id, b.dataset.mark, rem);
        selectedId = null;
        App.updateHeaderUI();
        renderView();
      }));
    };

    renderView();
  }

  // ==================== 5. GIS ANALYTICS ====================
  function analytics(el) {
    const all = Store.state.records;
    const dists = [...new Set(all.map(r => r.district))];
    const pal = ['#0b3d2e', '#10b981', '#c9a227', '#0f1b33', '#94a3b8', '#6ee7b7'];
    let distFilter = '';
    let fromDate = '';
    let charts = [];

    const renderAnalytics = () => {
      charts.forEach(c => c.destroy());
      charts = [];

      const rs = all.filter(r => (!distFilter || r.district === distFilter) && (!fromDate || r.date >= fromDate));
      document.getElementById('anaCount').textContent = `${rs.length} records`;

      const totalArea = rs.reduce((s, r) => s + r.area, 0);
      const avgArea = totalArea / (rs.length || 1);
      const maxArea = Math.max(0, ...rs.map(r => r.area));
      const distCount = new Set(rs.map(r => r.district)).size;

      document.getElementById('anaStats').innerHTML = `
        <p class="small mb-1">Total area: <strong>${totalArea.toFixed(1)} acres</strong></p>
        <p class="small mb-1">Average parcel: <strong>${avgArea.toFixed(2)} acres</strong></p>
        <p class="small mb-1">Largest: <strong>${maxArea} acres</strong></p>
        <p class="small mb-0">Districts covered: <strong>${distCount}</strong></p>`;

      const gDist = groupBy(rs, 'district');
      const gCls = groupBy(rs, 'cls');
      const gSt = groupBy(rs, 'status');
      const gArea = groupBy(rs, 'district', r => r.area);

      charts.push(
        new Chart(document.getElementById('anaDistBar'), {
          type: 'bar',
          data: { labels: Object.keys(gDist), datasets: [{ label: 'Count', data: Object.values(gDist), backgroundColor: pal }] }
        }),
        new Chart(document.getElementById('anaClsDoughnut'), {
          type: 'doughnut',
          data: { labels: Object.keys(gCls), datasets: [{ data: Object.values(gCls), backgroundColor: pal }] }
        }),
        new Chart(document.getElementById('anaStatusPie'), {
          type: 'pie',
          data: {
            labels: Object.keys(gSt),
            datasets: [{ data: Object.values(gSt), backgroundColor: Object.keys(gSt).map(s => colors[s]) }]
          }
        }),
        new Chart(document.getElementById('anaAreaBar'), {
          type: 'bar',
          data: {
            labels: Object.keys(gArea),
            datasets: [{ label: 'Acres', data: Object.values(gArea).map(v => +v.toFixed(1)), backgroundColor: '#10b981' }]
          }
        })
      );
    };

    el.innerHTML = `
      <h3 class="fw-bold mb-3">GIS Analytics</h3>
      <div class="d-flex flex-wrap align-items-center gap-2 mb-4">
        <select id="anaDist" class="form-select form-select-sm" style="width: 190px;">
          <option value="">All districts</option>
          ${dists.map(d => `<option>${Store.esc(d)}</option>`).join('')}
        </select>
        <input id="anaFrom" type="date" class="form-control form-control-sm" style="width: 170px;" title="Registered on/after" />
        <span id="anaCount" class="small text-body-secondary"></span>
      </div>

      <div class="row g-3">
        <div class="col-md-6 col-xl-4"><div class="card border-0 shadow-sm p-3 h-100"><h6 class="fw-semibold mb-2">Parcels by district</h6><canvas id="anaDistBar"></canvas></div></div>
        <div class="col-md-6 col-xl-4"><div class="card border-0 shadow-sm p-3 h-100"><h6 class="fw-semibold mb-2">Land classification</h6><canvas id="anaClsDoughnut"></canvas></div></div>
        <div class="col-md-6 col-xl-4"><div class="card border-0 shadow-sm p-3 h-100"><h6 class="fw-semibold mb-2">Verified vs pending vs rejected</h6><canvas id="anaStatusPie"></canvas></div></div>
        <div class="col-md-8"><div class="card border-0 shadow-sm p-3 h-100"><h6 class="fw-semibold mb-2">Area (acres) by district</h6><canvas id="anaAreaBar"></canvas></div></div>
        <div class="col-md-4"><div class="card border-0 shadow-sm p-3 h-100"><h6 class="fw-semibold mb-2">Geographic statistics</h6><div id="anaStats"></div></div></div>
      </div>`;

    document.getElementById('anaDist').addEventListener('change', e => { distFilter = e.target.value; renderAnalytics(); });
    document.getElementById('anaFrom').addEventListener('change', e => { fromDate = e.target.value; renderAnalytics(); });
    App.registerCleanup(() => charts.forEach(c => c.destroy()));
    renderAnalytics();
  }

  // ==================== 6. DOCUMENT MANAGEMENT ====================
  function documents(el) {
    const canPreview = d => d.type.startsWith('image/') || d.type === 'application/pdf' || d.type.startsWith('text/');

    const renderList = () => {
      const list = Store.state.docs;
      document.getElementById('docList').innerHTML = list.length
        ? list.map(d => `
          <div class="list-group-item d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <div class="fw-semibold small">${Store.esc(d.name)}</div>
              <div class="text-body-secondary" style="font-size: 0.75rem;">${Store.esc(d.type)} · ${(d.size / 1024).toFixed(1)} KB · ${Store.esc(d.date)}</div>
            </div>
            <div class="d-flex gap-1">
              ${canPreview(d) ? `<button class="btn btn-sm btn-outline-secondary" data-pv="${d.id}"><i class="bi bi-eye me-1"></i>Preview</button>` : ''}
              <a class="btn btn-sm btn-outline-secondary" href="${d.data}" download="${Store.esc(d.name)}"><i class="bi bi-download me-1"></i>Download</a>
              <button class="btn btn-sm btn-outline-danger" data-del="${d.id}"><i class="bi bi-trash"></i></button>
            </div>
          </div>`).join('')
        : '<div class="p-4 text-center text-body-secondary">No documents uploaded yet.</div>';
    };

    el.innerHTML = `
      <h3 class="fw-bold mb-1">Document Management</h3>
      <p class="small text-body-secondary mb-3">Files are kept only in this browser (localStorage). Nothing is sent to any server.</p>
      <input id="docInput" type="file" multiple hidden />
      <button id="docUploadBtn" class="btn btn-success btn-sm mb-3"><i class="bi bi-upload me-1"></i>Upload documents</button>
      <div id="docErr" class="text-danger small mb-2"></div>
      <div class="card border-0 shadow-sm overflow-hidden">
        <div id="docList" class="list-group list-group-flush"></div>
      </div>`;

    document.getElementById('docUploadBtn').addEventListener('click', () => document.getElementById('docInput').click());
    document.getElementById('docInput').addEventListener('change', e => {
      const errEl = document.getElementById('docErr');
      errEl.textContent = '';
      [...e.target.files].forEach(file => {
        if (file.size > 1.5 * 1024 * 1024) {
          errEl.textContent = `${file.name} exceeds 1.5 MB demo limit (stored in browser localStorage).`;
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          const next = [{
            id: Date.now() + Math.random(),
            name: file.name,
            type: file.type || 'unknown',
            size: file.size,
            date: new Date().toISOString().slice(0, 10),
            data: reader.result
          }, ...Store.state.docs];
          Store.setDocs(next);
          Store.addNote('Document uploaded: ' + file.name);
          App.updateHeaderUI();
          renderList();
        };
        reader.readAsDataURL(file);
      });
      e.target.value = '';
    });

    document.getElementById('docList').addEventListener('click', e => {
      const pvBtn = e.target.closest('[data-pv]');
      if (pvBtn) {
        const doc = Store.state.docs.find(x => String(x.id) === pvBtn.dataset.pv);
        if (!doc) return;
        const body = doc.type.startsWith('image/')
          ? `<img src="${doc.data}" class="img-fluid rounded" alt="${Store.esc(doc.name)}" />`
          : `<iframe src="${doc.data}" class="w-100 border-0" style="height: 400px;"></iframe>`;
        App.showModal(doc.name, body);
      }
      const delBtn = e.target.closest('[data-del]');
      if (delBtn) {
        const doc = Store.state.docs.find(x => String(x.id) === delBtn.dataset.del);
        if (doc && confirm('Delete ' + doc.name + '?')) {
          Store.setDocs(Store.state.docs.filter(x => x.id !== doc.id));
          renderList();
        }
      }
    });

    renderList();
  }

  // ==================== 7. REPORTS ====================
  function reports(el) {
    const recs = Store.state.records;
    const summary = {};
    recs.forEach(r => {
      const s = summary[r.district] || (summary[r.district] = { n: 0, a: 0, v: 0, p: 0, j: 0 });
      s.n++;
      s.a += r.area;
      s[{ Verified: 'v', Pending: 'p', Rejected: 'j' }[r.status]]++;
    });

    el.innerHTML = `
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div class="d-flex align-items-center gap-2">
          <h3 class="fw-bold mb-0">Reports</h3>
          ${demoBadge}
        </div>
        <div class="d-flex gap-2 no-print">
          <button id="csvExportBtn" class="btn btn-success btn-sm"><i class="bi bi-download me-1"></i>Export CSV</button>
          <button id="printReportBtn" class="btn btn-outline-secondary btn-sm"><i class="bi bi-printer me-1"></i>Print</button>
        </div>
      </div>

      <div class="card border-0 shadow-sm">
        <div class="table-responsive">
          <table class="table table-hover align-middle mb-0 small">
            <thead class="table-light">
              <tr><th>District</th><th>Parcels</th><th>Total acres</th><th>Verified</th><th>Pending</th><th>Rejected</th></tr>
            </thead>
            <tbody>
              ${Object.entries(summary).map(([k, v]) => `
                <tr>
                  <td class="fw-semibold">${Store.esc(k)}</td>
                  <td>${v.n}</td>
                  <td>${v.a.toFixed(1)}</td>
                  <td>${v.v}</td>
                  <td>${v.p}</td>
                  <td>${v.j}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;

    document.getElementById('csvExportBtn').addEventListener('click', () => exportCSV(recs));
    document.getElementById('printReportBtn').addEventListener('click', () => window.print());
  }

  // ==================== 8. NOTIFICATIONS ====================
  function notifications(el) {
    const renderNotes = () => {
      const notes = Store.state.notes;
      el.innerHTML = `
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
          <h3 class="fw-bold mb-0">Notifications</h3>
          <div class="d-flex gap-2">
            <button id="markAllReadBtn" class="btn btn-outline-secondary btn-sm">Mark all read</button>
            <button id="clearNotesBtn" class="btn btn-outline-secondary btn-sm">Clear</button>
          </div>
        </div>
        <div class="card border-0 shadow-sm overflow-hidden">
          <div class="list-group list-group-flush">
            ${notes.length ? notes.map(n => `
              <button class="list-group-item list-group-item-action ${!n.read ? 'list-group-item-success fw-medium' : ''}" data-nid="${n.id}">
                <div class="small">${Store.esc(n.msg)}</div>
                <div class="text-body-secondary" style="font-size: 0.75rem;">${new Date(n.t).toLocaleString()}</div>
              </button>`).join('')
              : '<div class="p-4 text-center text-body-secondary">You\'re all caught up.</div>'}
          </div>
        </div>`;

      document.getElementById('markAllReadBtn').addEventListener('click', () => {
        Store.setNotes(Store.state.notes.map(n => ({ ...n, read: true })));
        App.updateHeaderUI();
        renderNotes();
      });
      document.getElementById('clearNotesBtn').addEventListener('click', () => {
        Store.setNotes([]);
        App.updateHeaderUI();
        renderNotes();
      });
      el.querySelectorAll('[data-nid]').forEach(btn => btn.addEventListener('click', () => {
        Store.setNotes(Store.state.notes.map(n => (String(n.id) === btn.dataset.nid ? { ...n, read: true } : n)));
        App.updateHeaderUI();
        renderNotes();
      }));
    };

    renderNotes();
  }

  // ==================== 9. USER PROFILE ====================
  function profile(el) {
    const u = Store.state.user;
    el.innerHTML = `
      <div style="max-width: 520px;">
        <h3 class="fw-bold mb-3">User Profile</h3>
        <form id="profileForm" class="card border-0 shadow-sm p-4">
          <div class="mb-3">
            <label class="form-label small text-body-secondary">Email (account ID)</label>
            <input class="form-control form-control-sm" value="${Store.esc(u.email)}" disabled />
          </div>
          <div class="mb-3">
            <label class="form-label small text-body-secondary">Role</label>
            <input class="form-control form-control-sm" value="${Store.esc(u.role)}" disabled />
          </div>
          <div class="mb-3">
            <label class="form-label small text-body-secondary">Full name</label>
            <input id="profName" class="form-control form-control-sm" value="${Store.esc(u.name)}" />
          </div>
          <div class="mb-3">
            <label class="form-label small text-body-secondary">Phone</label>
            <input id="profPhone" class="form-control form-control-sm" value="${Store.esc(u.phone || '')}" />
          </div>
          <div class="mb-3">
            <label class="form-label small text-body-secondary">Department</label>
            <input id="profDept" class="form-control form-control-sm" value="${Store.esc(u.dept || '')}" />
          </div>
          <div id="profMsg" class="small mb-2"></div>
          <div class="d-flex gap-2">
            <button type="submit" class="btn btn-success btn-sm">Save</button>
            <button id="profLogoutBtn" type="button" class="btn btn-outline-secondary btn-sm">Logout</button>
          </div>
        </form>
      </div>`;

    document.getElementById('profileForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('profName').value.trim();
      const phone = document.getElementById('profPhone').value.trim();
      const dept = document.getElementById('profDept').value.trim();
      const msg = document.getElementById('profMsg');

      if (!name) { msg.className = 'small mb-2 text-danger'; msg.textContent = 'Name required'; return; }
      if (phone && !/^[0-9+\-\s]{7,15}$/.test(phone)) { msg.className = 'small mb-2 text-danger'; msg.textContent = 'Invalid phone'; return; }

      Store.updateUser({ name, phone, dept });
      App.updateHeaderUI();
      msg.className = 'small mb-2 text-success';
      msg.textContent = 'Profile saved.';
      setTimeout(() => (msg.textContent = ''), 2000);
    });

    document.getElementById('profLogoutBtn').addEventListener('click', () => {
      Store.logout();
      App.navigate('#login');
    });
  }

  // ==================== 10. SETTINGS ====================
  function settings(el) {
    const renderSettings = () => {
      const { user, theme } = Store.state;
      const prefs = user.prefs || {};
      const prefRow = (k, label) => `
        <div class="form-check form-switch d-flex justify-content-between ps-0 py-1">
          <label class="form-check-label small" for="pref_${k}">${label}</label>
          <input class="form-check-input ms-0" type="checkbox" id="pref_${k}" data-pref="${k}" ${prefs[k] ? 'checked' : ''} />
        </div>`;

      el.innerHTML = `
        <div style="max-width: 520px;">
          <h3 class="fw-bold mb-3">Settings</h3>

          <div class="card border-0 shadow-sm p-4 mb-3">
            <h6 class="fw-semibold mb-2">Theme</h6>
            <div class="d-flex gap-2">
              <button class="btn btn-sm ${theme === 'light' ? 'btn-success' : 'btn-outline-secondary'}" data-theme="light">Light</button>
              <button class="btn btn-sm ${theme === 'dark' ? 'btn-success' : 'btn-outline-secondary'}" data-theme="dark">Dark</button>
            </div>
          </div>

          <div class="card border-0 shadow-sm p-4 mb-3">
            <h6 class="fw-semibold mb-2">Notifications</h6>
            ${prefRow('email', 'Email alerts (simulated)')}
            ${prefRow('verify', 'Verification updates')}
            ${prefRow('system', 'System announcements')}
          </div>

          <form id="pwdForm" class="card border-0 shadow-sm p-4">
            <h6 class="fw-semibold mb-3">Change password (demo)</h6>
            <div class="mb-2">
              <label class="form-label small text-body-secondary">Current password</label>
              <input id="pwdCur" type="password" class="form-control form-control-sm" />
            </div>
            <div class="mb-2">
              <label class="form-label small text-body-secondary">New password</label>
              <input id="pwdNew" type="password" class="form-control form-control-sm" />
            </div>
            <div class="mb-3">
              <label class="form-label small text-body-secondary">Confirm new password</label>
              <input id="pwdConf" type="password" class="form-control form-control-sm" />
            </div>
            <div id="pwdMsg" class="small mb-2"></div>
            <button type="submit" class="btn btn-success btn-sm align-self-start">Update password</button>
          </form>
        </div>`;

      el.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => {
        Store.setTheme(b.dataset.theme);
        App.updateHeaderUI();
        renderSettings();
      }));

      el.querySelectorAll('[data-pref]').forEach(chk => chk.addEventListener('change', e => {
        Store.updateUser({ prefs: { ...(Store.state.user.prefs || {}), [chk.dataset.pref]: e.target.checked } });
      }));

      document.getElementById('pwdForm').addEventListener('submit', e => {
        e.preventDefault();
        const cur = document.getElementById('pwdCur').value;
        const n = document.getElementById('pwdNew').value;
        const c = document.getElementById('pwdConf').value;
        const msg = document.getElementById('pwdMsg');

        if (cur !== Store.state.user.password) {
          msg.className = 'small mb-2 text-danger'; msg.textContent = 'Current password is incorrect.'; return;
        }
        if (n.length < 8) {
          msg.className = 'small mb-2 text-danger'; msg.textContent = 'New password must be at least 8 characters.'; return;
        }
        if (n !== c) {
          msg.className = 'small mb-2 text-danger'; msg.textContent = 'Passwords do not match.'; return;
        }
        Store.updateUser({ password: n });
        e.target.reset();
        msg.className = 'small mb-2 text-success';
        msg.textContent = 'Password changed (demo – stored locally).';
      });
    };

    renderSettings();
  }

  return {
    dashboard, explorer, records, verification, analytics,
    documents, reports, notifications, profile, settings
  };
})();
