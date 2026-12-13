// DEMONSTRATION DATA ONLY – not official land records. Coordinates are approximate real places.
const TerraData = (() => {
  const mk = (i, survey, district, village, owner, area, cls, status, date, lat, lng) => ({
    id: 'LR-' + (1000 + i),
    survey,
    district,
    village,
    owner,
    area,
    cls,
    status,
    date,
    lat,
    lng,
    history: [{ t: date, msg: 'Sample record created (demo)' }]
  });

  const seedRecords = [
    mk(1, 'SF-114/2A', 'Coimbatore', 'Peelamedu', 'Sample Owner A', 2.4, 'Residential', 'Verified', '2024-02-11', 11.0242, 77.0034),
    mk(2, 'SF-87/1', 'Coimbatore', 'Ganapathy', 'Sample Owner B', 5.1, 'Commercial', 'Pending', '2024-06-03', 11.0450, 76.9900),
    mk(3, 'SF-203/4', 'Madurai', 'Thiruparankundram', 'Sample Owner C', 8.6, 'Agricultural', 'Verified', '2023-11-21', 9.8780, 78.0700),
    mk(4, 'SF-12/9', 'Chennai', 'Guindy', 'Sample Owner D', 1.2, 'Industrial', 'Pending', '2024-08-15', 13.0067, 80.2206),
    mk(5, 'SF-55/3', 'Salem', 'Yercaud Foothills', 'Sample Owner E', 12.3, 'Forest', 'Rejected', '2024-01-09', 11.7800, 78.2100),
    mk(6, 'SF-301/7', 'Tiruchirappalli', 'Srirangam', 'Sample Owner F', 3.7, 'Agricultural', 'Verified', '2023-09-30', 10.8630, 78.6900),
    mk(7, 'SF-66/2', 'Erode', 'Perundurai', 'Sample Owner G', 6.8, 'Industrial', 'Pending', '2024-09-02', 11.2750, 77.5800),
    mk(8, 'SF-140/5', 'Thanjavur', 'Thirukattupalli', 'Sample Owner H', 9.9, 'Agricultural', 'Verified', '2024-03-18', 10.8000, 79.1400),
    mk(9, 'SF-9/1', 'Coimbatore', 'Saravanampatti', 'Sample Owner I', 1.8, 'Residential', 'Verified', '2024-07-07', 11.0780, 76.9980)
  ];

  const classes = ['Residential', 'Commercial', 'Agricultural', 'Industrial', 'Forest'];
  const statuses = ['Verified', 'Pending', 'Rejected'];
  const colors = { Verified: '#10b981', Pending: '#f59e0b', Rejected: '#ef4444' };
  const statusBg = { Verified: 'text-bg-success', Pending: 'text-bg-warning', Rejected: 'text-bg-danger' };

  const defaultUser = {
    name: 'Demo Officer',
    email: 'demo@terratech.in',
    password: 'Demo@123',
    role: 'Land Officer',
    phone: '',
    dept: 'Revenue Department',
    prefs: { email: true, verify: true, system: false }
  };

  // Compute approximate square polygon around parcel center from area (acres)
  function polygonCoords(r) {
    const d = Math.sqrt(r.area * 4047) / 2 / 111000;
    return [
      [r.lat - d, r.lng - d],
      [r.lat - d, r.lng + d],
      [r.lat + d, r.lng + d],
      [r.lat + d, r.lng - d],
      [r.lat - d, r.lng - d]
    ];
  }

  function validEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function exportCSV(rows) {
    const keys = ['id', 'survey', 'district', 'village', 'owner', 'area', 'cls', 'status', 'date'];
    const lines = [
      keys.join(','),
      ...rows.map(r => keys.map(k => JSON.stringify(r[k] ?? '')).join(','))
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'terratech-report.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  return { seedRecords, classes, statuses, colors, statusBg, defaultUser, polygonCoords, validEmail, exportCSV };
})();
