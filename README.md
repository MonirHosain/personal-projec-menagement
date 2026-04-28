# Personal Life & Business Management System (Electron)

A complete offline-first Windows desktop application to manage:
- Farming business (Cattle + Fish)
- Construction projects
- Shop inventory and sales
- Personal and business finance across projects

## Tech Stack
- Electron.js
- Node.js
- SQLite (`better-sqlite3`)
- Chart.js

## Features
- Multi-project management (Farm, Construction, Shop, Custom)
- Income/Expense tracking with automatic profit/loss dashboard
- Dedicated modules: Cattle, Fish, Construction, Shop
- 3-panel desktop layout with navigation/content/insights
- Search and filtering over projects + transactions
- Dark mode
- Notes on projects
- JSON backup export/import
- Local folder-style data structure initialized under app storage:
  - `data/projects`
  - `data/finance`
  - `data/farm`
  - `data/construction`
  - `data/shop`

## Run
```bash
npm install
npm start
```

## App Structure
```
src/
  main.js
  preload.js
  services/
    db.js
    store.js
  renderer/
    index.html
    styles.css
    renderer.js
data/
  projects/
  finance/
  farm/
  construction/
  shop/
```

## Notes
- Fully offline (no cloud dependencies).
- Designed for real, day-to-day operational entries.
- Data persists in SQLite inside Electron `userData` path.
