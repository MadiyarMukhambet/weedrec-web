# PM App

A modular project-management SPA built with **Angular 22**, **signals** and **Angular Material**.
It demonstrates a feature-based architecture with Core/Shared layers, hierarchical dependency injection,
the Container/Presenter pattern, and asynchronous state management against a REST API.

## Features

| Feature                    | What it does                                                                                                                                                                                   |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Authentication & users** | Login with validation, route guards, session kept across reloads, logout; profile page with editable name; roles: admins create projects and see the Users page (`adminGuard`), members do not |
| **Projects & tasks**       | Create projects; kanban board per project; create tasks with priority and optional due date; overdue tasks highlighted; move between statuses; delete                                          |
| **Dashboard**              | KPI tiles incl. overdue count, tasks-by-status and tasks-by-priority charts, nearest deadlines, recent activity, progress per project                                                          |
| **Notifications** (core)   | Toolbar bell with unread counter, fed by events from any feature                                                                                                                               |

## Tech stack

- Angular 22 (standalone components, signals, new control flow)
- Angular Material 22 (Material 3 theme)
- RxJS (HTTP, `forkJoin`)
- json-server (mock REST API)
- Vitest (unit tests)

## Getting started

**Requirements:** a current Node.js LTS release and npm.

```bash
git clone https://github.com/MadiyarMukhambet/angular-modular-pm-app.git
cd angular-modular-pm-app
npm install
```

Run the mock API and the app in **two terminals**:

```bash
npm run api     # REST API on http://localhost:3000
npm start       # app on http://localhost:4200
```

Demo accounts:

| Email           | Password | Role   |
| --------------- | -------- | ------ |
| admin@test.com  | admin    | admin  |
| member@test.com | member   | member |

### Scripts

| Command             | Description                                                                         |
| ------------------- | ----------------------------------------------------------------------------------- |
| `npm start`         | Start the dev server at http://localhost:4200                                       |
| `npm run api`       | Start json-server on port 3000 (creates `db.json` from `db.seed.json` on first run) |
| `npm run api:reset` | Reset the mock data to the seed and start the API                                   |
| `npm run build`     | Production build into `dist/`                                                       |
| `npm test`          | Run unit tests                                                                      |

## Architecture

```
src/app/
├── core/        # app-wide singletons: auth, interceptors, notifications, layout
├── shared/      # stateless building blocks: models, UI presenters, utilities
└── features/    # independent, lazy-loaded modules: auth, projects, dashboard
```

Inside each feature: `data/` (HTTP) → `state/` (store with signals) → `pages/` (containers) → `components/` (presenters).
Features never import each other; they communicate through core services.

See **[docs/architecture.md](docs/architecture.md)** for the architecture diagram, DI levels,
state management flow and the full project structure description.

## Mock data

`db.seed.json` holds the initial data and is committed. `db.json` is the working copy that json-server
writes to; it is git-ignored, so test data never ends up in commits.
