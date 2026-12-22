# WeedRec Web

A decision-support web client for a **computer vision model that recognises weeds in crop fields**.
It turns model detections into field infestation levels, species information and threshold-based
treatment plans, with separate roles for the **agronomist** who decides and the **farmer** who executes.

Built with **Angular 22**, **signals** and **Angular Material** as a modular, feature-based SPA:
Core/Shared layers, hierarchical dependency injection, the Container/Presenter pattern and
asynchronous state management against a REST API.

> **Note.** The recognition model itself is the research part of the author's dissertation and is
> developed separately. In this project the API is mocked with json-server: detections are demo data
> that follow the model's output contract (species, confidence and density per image).

## Features

| Feature                  | What it does                                                                                                                                                                                                                                                    |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Auth & users**         | Login with validation, route guards, session kept across reloads; profile page; two roles; the Users page is available to agronomists only (`agronomistGuard`)                                                                                                  |
| **Fields**               | Field list with the infestation level from the latest scan; scan history (species, model confidence, density); agronomist verification; treatment recommendations; treatment kanban with due dates and overdue highlighting                                     |
| **Weed guide**           | Catalogue of the 12 species the model recognises: identification features, economic threshold, control methods; search by name or by visible feature, type filter                                                                                               |
| **Dashboard**            | KPIs (fields, scans to verify, average density, high-infestation fields, overdue treatments), infestation by field, most widespread species, treatment deadlines, recent activity                                                                               |
| **Detection log**        | Every species the model found on every scan in one table (~5,000 rows): search, field/species/threshold/verification filters, sorting, summary, hovered-row details, top species chart. The page used for the performance work, see [Performance](#performance) |
| **Notifications** (core) | Personal notifications: the farmer is told when the agronomist plans a treatment, the agronomist is told when it is completed                                                                                                                                   |

### Roles

|                                 | Agronomist              | Farmer                               |
| ------------------------------- | ----------------------- | ------------------------------------ |
| Fields                          | all fields of all farms | own fields only                      |
| Register a field                | —                       | ✓                                    |
| Verify model detections         | ✓                       | —                                    |
| Plan treatments / move on board | ✓                       | ✓                                    |
| Delete a treatment              | any                     | only own (agronomist's tasks locked) |
| Users page                      | ✓                       | —                                    |

### Treatment recommendations

For the latest scan of a field, every species whose density is at or above its **economic threshold**
(plants/m²) gets a suggestion. The control method is chosen for the **crop group**: for example, a grass
herbicide is never suggested for wheat. Priority depends on how many times the threshold is exceeded.
The rules live in a pure function (`shared/utils/recommendation.ts`). Recommendations are reference
information, not agronomic advice.

## Tech stack

- Angular 22 (standalone components, signals, new control flow)
- Angular Material 22 (Material 3 theme)
- RxJS (HTTP, `forkJoin`, `switchMap`)
- json-server (mock REST API)
- Vitest (unit tests)

## Getting started

**Requirements:** a current Node.js LTS release and npm.

```bash
git clone https://github.com/MadiyarMukhambet/weedrec-web.git
cd weedrec-web
npm install
```

Run the mock API and the app in **two terminals**:

```bash
npm run api     # REST API on http://localhost:3000
npm start       # app on http://localhost:4200
```

Demo accounts:

| Email                 | Password   | Role       | Farm                    |
| --------------------- | ---------- | ---------- | ----------------------- |
| agronomist@weedrec.kz | agronomist | agronomist | regional advisory       |
| farmer@weedrec.kz     | farmer     | farmer     | Bekov Agro (Akmola)     |
| dana@weedrec.kz       | farmer     | farmer     | Omarova Farm (Kostanay) |

### Scripts

| Command              | Description                                                                         |
| -------------------- | ----------------------------------------------------------------------------------- |
| `npm start`          | Start the dev server at http://localhost:4200                                       |
| `npm run api`        | Start json-server on port 3000 (creates `db.json` from `db.seed.json` on first run) |
| `npm run api:reset`  | Reset the mock data to the seed and start the API                                   |
| `npm run seed`       | Regenerate the large demo dataset in `db.seed.json` (deterministic)                 |
| `npm run build`      | Production build into `dist/`                                                       |
| `npm run serve:prod` | Production build served on http://localhost:4300 (for performance measurements)     |
| `npm test`           | Run unit tests                                                                      |

## Architecture

```
src/app/
├── core/        # app-wide singletons: auth, interceptors, notifications, layout
├── shared/      # stateless building blocks: models, UI presenters, domain utilities
└── features/    # independent, lazy-loaded modules: auth, fields, weeds, dashboard, detection-log
```

Inside each feature: `data/` (HTTP) → `state/` (store with signals) → `pages/` (containers) → `components/` (presenters).
Features never import each other; they communicate through core services.

See **[docs/architecture.md](docs/architecture.md)** for the architecture diagrams, DI levels,
state management flow and the full project structure description.

## Performance

The **Detection log** was profiled and optimized for Assignment 2: computed signals, debounced search,
OnPush change detection, CDK virtual scroll, lazy routes and `@defer`. Measured at CPU 4× slowdown,
median of 3 runs:

| Metric                    | Before (`v2-baseline`) | After (`v2-optimized`) |
| ------------------------- | ---------------------- | ---------------------- |
| Lighthouse Performance    | 66                     | 100                    |
| Search, INP               | 986 ms                 | 23 ms                  |
| Sort, INP                 | 2,571 ms               | 67 ms                  |
| DOM nodes                 | 96,170                 | 1,608                  |
| Initial bundle (transfer) | 222 kB                 | 95 kB                  |

Both versions are tagged: [`v2-baseline`](https://github.com/MadiyarMukhambet/weedrec-web/tree/v2-baseline)
and [`v2-optimized`](https://github.com/MadiyarMukhambet/weedrec-web/tree/v2-optimized); each
optimization is its own commit between them. Method, full results, screenshots and trade-offs:
**[docs/performance.md](docs/performance.md)**. To measure yourself, run `npm run api:reset` and
`npm run serve:prod`.

## Mock data

`db.seed.json` holds the demo data for the 2026 season and is committed: 3 users, 12 weed species,
4 hand-written fields with 10 scans and 9 treatments, plus 46 generated fields with ~1000 scans
(~5000 detection rows) for the performance assignment. The generated part comes from
`scripts/generate-seed.mjs` (`npm run seed`); it uses a fixed random seed, so the file is reproducible.
`db.json` is the working copy that json-server writes to; it is git-ignored, so test data never
ends up in commits.
