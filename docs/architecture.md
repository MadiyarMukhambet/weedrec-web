# Architecture

## 1. Overview

PM App is a single-page application built with **Angular 22** (standalone components, signals)
and **Angular Material**. A **json-server** mock provides the REST API.

The code is split into three top-level areas with a strict dependency direction:

| Area         | May depend on                            |
| ------------ | ---------------------------------------- |
| `features/*` | `core`, `shared` (never another feature) |
| `core`       | `shared`                                 |
| `shared`     | nothing                                  |

- **core**: app-wide singletons (auth, HTTP interceptors, notifications, layout). Loaded once.
- **shared**: reusable, stateless building blocks (models, UI presenters, utilities). Depends on nothing.
- **features**: independent business modules (auth, projects, dashboard). They may use `core` and `shared`,
  but **never import each other**.

## 2. Architecture diagram

```mermaid
flowchart TB
  subgraph F["features (lazy-loaded, independent)"]
    direction LR
    FA["auth<br/>Login · Profile · Users"]
    FP["projects<br/>pages · ProjectsStore · ProjectsApi"]
    FD["dashboard<br/>DashboardPage · DashboardStore · DashboardApi"]
  end

  subgraph C["core (root singletons)"]
    direction LR
    AUTH["AuthService<br/>+ auth / admin guards"]
    NOTIF["NotificationService"]
    SHELL["Shell<br/>toolbar · sidenav · bell"]
    HTTP["Interceptors<br/>auth → error"]
  end

  subgraph S["shared (stateless)"]
    direction LR
    MOD["models"]
    UI["ui<br/>BarChart · Spinner · ErrorMessage"]
    UT["utils<br/>AsyncState · due dates"]
  end

  API[("json-server REST API")]

  FA --> AUTH
  FP -- "push()" --> NOTIF
  FP --> AUTH
  SHELL --> NOTIF
  SHELL --> AUTH
  F --> S
  C --> S
  F -- HTTP --> HTTP
  C -- HTTP --> HTTP
  HTTP --> API
```

### Layers inside a feature

Every feature is built from the same four layers (example: Projects):

```mermaid
flowchart LR
  PAGE["Container<br/>ProjectDetailPage"] -- "input()" --> COMP["Presenters<br/>TaskBoard · TaskForm"]
  COMP -- "output()" --> PAGE
  PAGE -- "calls methods,<br/>reads signals" --> STORE["Store<br/>ProjectsStore"]
  STORE --> APIL["Data access<br/>ProjectsApi"]
  APIL -- "HttpClient" --> REST[("REST API")]
```

| Layer                      | Example             | Responsibility                                                      | Knows about              |
| -------------------------- | ------------------- | ------------------------------------------------------------------- | ------------------------ |
| **Data access**            | `ProjectsApi`       | HTTP calls only, returns `Observable`s                              | `HttpClient`, `API_URL`  |
| **State / business logic** | `ProjectsStore`     | Holds `AsyncState` signals, performs actions, sends notifications   | API layer, core services |
| **Container (page)**       | `ProjectDetailPage` | Reads store signals, passes data down, forwards events to the store | Store, presenters        |
| **Presenter (component)**  | `TaskBoard`         | Renders `input()`s, emits `output()`s; no stores or API services    | Nothing but its inputs   |

## 3. Dependency injection levels

| Level     | Where it is declared                  | Services                                        | Lifetime                                                              |
| --------- | ------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------- |
| Root      | `@Injectable({ providedIn: 'root' })` | `AuthService`, `NotificationService`, `API_URL` | Whole application, one instance                                       |
| Route     | `providers` in `projects.routes.ts`   | `ProjectsApi`, `ProjectsStore`                  | While the user is inside `/projects`; shared by list and detail pages |
| Component | `providers` in `DashboardPage`        | `DashboardApi`, `DashboardStore`                | New instance each time the page opens, so data is always fresh        |

## 4. State management and async flow

Every store keeps its data in a private `signal<AsyncState<T>>` and exposes it read-only:

```ts
type AsyncState<T> =
  { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; error: string };
```

Templates use `@switch (state.status)` to show a spinner, an error with a **Retry** button, or the data.
State changes only through store methods, and always immutably (new arrays and objects), which keeps updates predictable.

### Communication between independent components

Creating a task in the Projects feature updates the bell in the toolbar, but neither side imports the other:

```mermaid
sequenceDiagram
  actor User
  participant Form as TaskForm (presenter)
  participant Page as ProjectDetailPage (container)
  participant Store as ProjectsStore
  participant Api as ProjectsApi
  participant Notif as NotificationService (core)
  participant Bell as NotificationBell (in Shell)

  User->>Form: fills in title, clicks Add
  Form-->>Page: (create) output event
  Page->>Store: addTask(newTask)
  Store->>Api: createTask()
  Api-->>Store: created Task (HTTP 201)
  Store->>Store: tasks.set(success([...tasks, created]))
  Store->>Notif: push('Task "…" created')
  Notif->>Notif: items.update(...)
  Notif-->>Bell: unreadCount() signal changes
  Bell->>User: badge shows new count
```

## 5. Project structure

```
src/app/
├── app.config.ts            # root providers: router, HttpClient + interceptors
├── app.routes.ts            # top-level routes, guards, lazy loading
├── core/
│   ├── api.config.ts        # API_URL injection token
│   ├── auth/                # AuthService, authGuard, adminGuard, guestGuard, authInterceptor
│   ├── http/                # errorInterceptor (global HTTP error handling)
│   ├── layout/              # Shell: toolbar, sidenav, router outlet
│   └── notifications/       # NotificationService + NotificationBell
├── shared/
│   ├── models/              # User, Project, Task, AppNotification
│   ├── ui/                  # BarChart, Spinner, ErrorMessage (presenters)
│   └── utils/               # AsyncState<T>, due-date helpers (overdue / today / upcoming)
└── features/
    ├── auth/                # LoginPage, ProfilePage, UsersPage (admin) + UsersApi
    ├── projects/
    │   ├── projects.routes.ts   # feature routes + route-level providers
    │   ├── data/            # ProjectsApi
    │   ├── state/           # ProjectsStore
    │   ├── pages/           # ProjectListPage, ProjectDetailPage (containers)
    │   └── components/      # ProjectCard, ProjectForm, TaskBoard, TaskForm (presenters)
    └── dashboard/
        ├── data/            # DashboardApi (forkJoin of projects + tasks)
        ├── state/           # DashboardStore (computed statistics)
        ├── pages/           # DashboardPage (container, component-level providers)
        └── components/      # StatCard
```

Every feature follows the same `data / state / pages / components` layout, so adding a new feature
(for example, Settings) means creating one folder and one route entry, without touching existing features.

## 6. Lazy loading

Each feature and the Shell are separate bundles, downloaded only when first needed.
`ng build` output shows them as individual lazy chunks (`shell`, `projects-routes`, `dashboard-page`, `login-page`, …).

## 7. Roles

Two roles are supported: **admin** and **member**. `AuthService.isAdmin` is a computed signal used in three places:

- **Routing:** `adminGuard` protects `/users`; members are redirected to the dashboard.
- **UI:** the sidebar menu is a `computed()` list that hides admin-only items; the "New project" button is shown only to admins.
- **Store:** `ProjectsStore.addProject()` checks the role as well, so the rule does not depend only on hidden buttons.
