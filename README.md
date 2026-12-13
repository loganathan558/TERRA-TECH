# TerraTech – Simple HTML, CSS, JS & Bootstrap 5 Frontend

A lightweight, zero-build frontend version of **TerraTech (SIH26019)** built with plain **HTML, CSS, JavaScript**, and **Bootstrap 5.3** for first-semester simplicity.

## Folder Structure
- `index.html` – App shell, login/register view, sidebar, header, and Bootstrap modal
- `css/style.css` – Minimal custom CSS (brand colors, sidebar layout, map heights, print styles)
- `js/data.js` – Demonstration parcel records, polygon math, validation, and CSV export helper
- `js/store.js` – `localStorage` state management (users, records, documents, notifications, theme)
- `js/map.js` – Pure front-end SVG map representation (Street/Satellite/Topo styles, pan/zoom, parcel polygons, local search)
- `js/pages.js` – All 10 page views (Dashboard, Land Explorer, Land Records, Verification, GIS Analytics, Documents, Reports, Notifications, Profile, Settings)
- `js/app.js` – Hash router, authentication handlers, sidebar/theme/modal controls

## How to Run
1. Open `index.html` directly in any browser (or serve with VS Code Live Server / `python -m http.server`).
2. Demo login: **demo@terratech.in** / **Demo@123** (or create a new account).

> **Note:** Uses CDN links for Bootstrap 5.3, Bootstrap Icons, and Chart.js. The map section is a 100% pure front-end SVG map representation (no external map tiles or Leaflet required). All data is demonstration-only in `localStorage`.
