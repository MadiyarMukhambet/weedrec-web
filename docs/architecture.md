# Architecture

## 1. Overview

WeedRec Web is a single-page application built with **Angular 22** (standalone components, signals)
and **Angular Material**. It is the client of a weed-recognition computer vision model: it shows model
detections per field, lets an agronomist verify them, explains the recognised species and turns
detections into treatment plans. A **json-server** mock provides the REST API.

The code is split into three top-level areas with a strict dependency direction:

| Area         | May depend on                            |
| ------------ | ---------------------------------------- |
| `features/*` | `core`, `shared` (never another feature) |
| `core`       | `shared`                                 |
| `shared`     | nothing                                  |

- **core**: app-wide singletons used once by the whole app (auth, HTTP interceptors, notifications, layout).
- **shared**: reusable, stateless building blocks (models, UI presenters, domain utilities). Depends on nothing.
- **features**: independent business modules (auth, fields, weeds, dashboard). They may use `core` and
  `shared`, but **never import each other**.

## 2. Architecture diagram

```mermaid
flowchart TB
  subgraph F["features (lazy-loaded, independent)"]
    direction LR
    FA["auth<br/>Login · Profile · Users"]
    FF["fields<br/>pages · FieldsStore · FieldsApi"]
    FW["weeds<br/>pages · WeedsStore · WeedsApi"]
    FD["dashboard<br/>DashboardPage · DashboardStore · DashboardApi"]
  end

  subgraph C["core (root singletons)"]
    direction LR
    AUTH["AuthService<br/>+ auth / agronomist guards"]
    NOTIF["NotificationService"]
    SHELL["Shell<br/>toolbar · sidenav · bell"]
    HTTP["Interceptors<br/>auth → error"]
  end

  subgraph S["shared (stateless)"]
    direction LR
    MOD["models<br/>Field · Detection · Weed · TreatmentTask"]
    UI["ui<br/>BarChart · InfestationBadge · Spinner · ErrorMessage"]
    UT["utils<br/>AsyncState · infestation · recommendation · due dates"]
  end

  API[("json-server REST API<br/>(stands in for the model backend)")]

  FA --> AUTH
  FF -- "push() / send()" --> NOTIF
  FF --> AUTH
  FD --> AUTH
  FD --> NOTIF
  SHELL --> NOTIF
  SHELL --> AUTH
  F --> S
  C --> S
  F -- HTTP --> HTTP
  C -- HTTP --> HTTP
  HTTP --> API
```

### Layers inside a feature

Every feature is built from the same four layers (example: Fields):

```mermaid
flowchart LR
  PAGE["Container<br/>FieldDetailPage"] -- "input()" --> COMP["Presenters<br/>DetectionList · TreatmentSuggestions · TaskBoard"]
  COMP -- "output()" --> PAGE
  PAGE -- "calls methods,<br/>reads signals" --> STORE["Store<br/>FieldsStore"]
  STORE --> APIL["Data access<br/>FieldsApi"]
  APIL -- "HttpClient" --> REST[("REST API")]
```

| Layer                      | Example           | Responsibility                                                       | Knows about              |
| -------------------------- | ----------------- | -------------------------------------------------------------------- | ------------------------ |
| **Data access**            | `FieldsApi`       | HTTP calls only, returns `Observable`s                               | `HttpClient`, `API_URL`  |
| **State / business logic** | `FieldsStore`     | `AsyncState` signals, derived data, permission checks, notifications | API layer, core services |
| **Container (page)**       | `FieldDetailPage` | Reads store signals, passes data down, forwards events to the store  | Store, presenters        |
| **Presenter (component)**  | `TaskBoard`       | Renders `input()`s, emits `output()`s; no stores, no API, no roles   | Nothing but its inputs   |

## 3. Domain model

| Model           | Key fields                                                        | Meaning                                    |
| --------------- | ----------------------------------------------------------------- | ------------------------------------------ |
| `Field`         | `name`, `crop`, `areaHa`, `ownerId`                               | A field of a farm                          |
| `Detection`     | `fieldId`, `detectedAt`, `modelVersion`, `weeds[]`, `verified`    | One model result for an image of the field |
| `DetectedWeed`  | `weedId`, `confidence` (0..1), `density` (plants/m²)              | One recognised species on that image       |
| `Weed`          | `type`, `lifecycle`, `threshold`, `identification[]`, `control[]` | Reference data for a recognisable species  |
| `TreatmentTask` | `fieldId`, `title`, `status`, `priority`, `dueDate`, `createdBy`  | A planned weed-control action              |

Derived values (never stored, always computed): the **infestation level** of a field
(sum of densities of the latest scan: low < 10, medium 10–30, high ≥ 30 plants/m²),
**treatment suggestions** (species above their economic threshold, method chosen for the crop group)
and the **due status** of a task (overdue / today / upcoming).

## 4. Dependency injection levels

| Level     | Where it is declared                                 | Services                                                        | Lifetime                                                                        |
| --------- | ---------------------------------------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Root      | `@Injectable({ providedIn: 'root' })`                | `AuthService`, `NotificationService`, `ThemeService`, `API_URL` | Whole application, one instance                                                 |
| Route     | `providers` in `fields.routes.ts`, `weeds.routes.ts` | `FieldsApi` + `FieldsStore`, `WeedsApi` + `WeedsStore`          | While the user is inside `/fields` or `/weeds`; shared by list and detail pages |
| Component | `providers` in `DashboardPage`                       | `DashboardApi`, `DashboardStore`                                | New instance each time the page opens, so data is always fresh                  |

## 5. State management and async flow

Every store keeps its data in a private `signal<AsyncState<T>>` and exposes it read-only:

```ts
type AsyncState<T> =
  { status: 'loading' } | { status: 'success'; data: T } | { status: 'error'; error: string };
```

Templates use `@switch (state.status)` to show a spinner, an error with a **Retry** button, or the data.
State changes only through store methods, always immutably (new arrays and objects).
Everything that can be derived (infestation levels, suggestions, dashboard statistics) is a `computed()` signal,
so it can never get out of sync with the data. Write requests are counted in a `pending` signal
that drives a progress bar.

Loading a field list uses two dependent steps: fields first (filtered by owner for farmers), then their
detections and the weed catalogue in parallel (`switchMap` + `forkJoin`).

### Communication between independent components

When the agronomist accepts a recommendation, the farmer who owns the field is notified;
the Fields feature and the notification bell never import each other:

```mermaid
sequenceDiagram
  actor Agronomist
  participant Sug as TreatmentSuggestions (presenter)
  participant Page as FieldDetailPage (container)
  participant Store as FieldsStore
  participant Api as FieldsApi
  participant Notif as NotificationService (core)
  participant Bell as NotificationBell (in Shell)

  Agronomist->>Sug: clicks "Add to plan"
  Sug-->>Page: (plan) output event
  Page->>Store: planSuggestion(suggestion)
  Store->>Api: createTask(fieldId, task, createdBy)
  Api-->>Store: created task (HTTP 201)
  Store->>Store: tasks.set(success([...tasks, created]))
  Note over Store: suggestions() recomputes,<br/>the species is no longer suggested
  Store->>Notif: push("Treatment … planned")
  Notif-->>Bell: items / unreadCount signals change
  Store->>Notif: send(ownerId, "Agronomist … planned …")
  Note over Notif: stored for the farmer,<br/>shown under their bell after login
```

## 6. Project structure

```
src/app/
├── app.config.ts            # root providers: router, HttpClient + interceptors
├── app.routes.ts            # top-level routes, guards, lazy loading
├── core/
│   ├── api.config.ts        # API_URL injection token
│   ├── auth/                # AuthService, authGuard, agronomistGuard, guestGuard, authInterceptor
│   ├── http/                # errorInterceptor (global HTTP error handling)
│   ├── layout/              # Shell: toolbar, role-aware sidenav, router outlet
│   ├── notifications/       # NotificationService (addressed notifications) + NotificationBell
│   └── theme/               # ThemeService: light / dark colour scheme, saved per browser
├── shared/
│   ├── models/              # User, Field, Detection, Weed, TreatmentTask, AppNotification
│   ├── ui/                  # BarChart, InfestationBadge, Spinner, ErrorMessage (presenters)
│   └── utils/               # AsyncState, infestation level, treatment recommendation, due dates
└── features/
    ├── auth/                # LoginPage, ProfilePage, UsersPage (agronomist) + UsersApi
    ├── fields/
    │   ├── fields.routes.ts # feature routes + route-level providers
    │   ├── data/            # FieldsApi
    │   ├── state/           # FieldsStore
    │   ├── pages/           # FieldListPage, FieldDetailPage (containers)
    │   └── components/      # FieldCard, FieldForm, DetectionList, TreatmentSuggestions, TaskBoard, TaskForm
    ├── weeds/
    │   ├── weeds.routes.ts
    │   ├── data/            # WeedsApi
    │   ├── state/           # WeedsStore (search + type filter as signals)
    │   ├── pages/           # WeedGuidePage, WeedDetailPage
    │   └── components/      # WeedCard, WeedTags
    └── dashboard/
        ├── data/            # DashboardApi (fields → detections, weeds, tasks)
        ├── state/           # DashboardStore (computed statistics)
        ├── pages/           # DashboardPage (container, component-level providers)
        └── components/      # StatCard
```

Every feature follows the same `data / state / pages / components` layout, so adding a new feature
means creating one folder and one route entry, without touching existing features.
The Weed guide was added this way after the other features were finished.

## 7. Lazy loading

Each feature and the Shell are separate bundles, downloaded only when first needed.
`ng build` output shows them as individual lazy chunks (`shell`, `fields-routes`, `weeds-routes`,
`dashboard-page`, `login-page`, …).

## 8. Roles

Two roles: **agronomist** (decides) and **farmer** (executes). `AuthService.isAgronomist` is a computed signal
used on three levels:

- **Routing:** `agronomistGuard` protects `/users`; farmers are redirected to the dashboard.
- **UI:** the sidebar is a `computed()` list that hides agronomist-only items; the Verify and delete buttons
  and the "New field" button depend on the role.
- **Store:** `FieldsStore` checks the rules again (`canVerify`, `canDelete`, `canCreateFields`) and loads
  only the farmer's own fields, so the rules do not depend on hidden buttons.

## 9. Integration with the recognition model

The client depends only on the REST contract (`/fields`, `/detections`, `/weeds`, `/tasks`). The API address
comes from the `API_URL` injection token, so replacing json-server with the real inference backend
does not require changes in components or stores.
