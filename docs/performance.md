# Performance: profiling and optimization

Assignment 2 (Advanced Frontend, LO3). The **Detection log** page (`/log`) shows one row per species on
every scan, **5,010 rows** from the generated demo data (`npm run seed`). It was first built with typical
performance problems, measured, and then optimized one technique at a time, with a measurement after
each step.

| Version   | Git tag                                                                             | What it is                              |
| --------- | ----------------------------------------------------------------------------------- | --------------------------------------- |
| Initial   | [`v2-baseline`](https://github.com/MadiyarMukhambet/weedrec-web/tree/v2-baseline)   | the slow version, all problems in place |
| Optimized | [`v2-optimized`](https://github.com/MadiyarMukhambet/weedrec-web/tree/v2-optimized) | all five optimizations applied          |

Every optimization is a separate commit between the two tags (`git log v2-baseline..v2-optimized`).

## 1. Initial problems (baseline)

| Problem                                                                                 | Where                           |
| --------------------------------------------------------------------------------------- | ------------------------------- |
| Filtering, sorting and summaries computed by template methods on every change detection | `DetectionLogPage`              |
| Lookups by `Array.find` inside loops while building rows and per-field summaries        | `log-rows.ts`, stores           |
| The table filtered and re-rendered on every keystroke in the search box                 | `LogFilters`, store             |
| `ChangeDetectionStrategy.Eager`: all 5,010 rows checked on every hover                  | `DetectionLogPage`, `LogRow`    |
| All 5,010 rows rendered at once (~96,000 DOM nodes)                                     | page template                   |
| Every route imported statically: the whole app in the initial bundle                    | `app.routes.ts`, feature routes |

## 2. Method

- Production build served locally: `npm run serve:prod` (http://localhost:4300). Chromium, signed in as
  the agronomist, **CPU 4× slowdown** for every measurement (also applied to Lighthouse), laptop on AC
  power.
- Each scenario was run **3 times; the table shows the median**.
- Angular DevTools does not work with production builds, so S4 was recorded on the dev server
  (`npm start`, :4200).

| Scenario  | Tool                             | Action                                                  |
| --------- | -------------------------------- | ------------------------------------------------------- |
| S1 Load   | Lighthouse (navigation, desktop) | cold load of `/log`                                     |
| S2 Search | Performance panel                | type `wild` in the search box                           |
| S3 Sort   | Performance panel                | click the _Density_ column header                       |
| S4 Hover  | Angular DevTools Profiler        | move the pointer over ~20 rows                          |
| S5 Memory | Performance monitor              | DOM nodes and JS heap after load and garbage collection |
| S6 Scroll | Performance panel                | fast scroll through the table                           |
| Bundle    | `ng build --stats-json`          | initial and lazy chunk sizes                            |

**INP** is the longest interaction (input delay + processing + presentation) from the trace's
`EventTiming` events. A **dropped frame** is a frame the browser did not manage to produce in time
while scrolling.

## 3. Results

Columns after the baseline show the version after each step; each step was measured only in the
scenarios it can affect, and the optimized version in all of them.

| Metric                                 | Baseline | +computed | +debounce | +OnPush | +virtual scroll | Optimized | Δ baseline → optimized |
| -------------------------------------- | -------- | --------- | --------- | ------- | --------------- | --------- | ---------------------- |
| S1 Lighthouse Performance score        | 66       |           |           |         |                 | **100**   | +51.5%                 |
| S1 Total Blocking Time, ms             | 1968     |           |           |         |                 | **75**    | −96.2%                 |
| S1 Speed Index, s                      | 2.02     |           |           |         |                 | **0.64**  | −68.3%                 |
| S1 FCP / LCP, s                        | 0.27     |           |           |         |                 | 0.27      | 0%                     |
| S1 DOM elements                        | 50,332   |           |           |         |                 | **563**   | −98.9%                 |
| S2 Search INP, ms                      | 986      | 864       | 386       |         | 22              | **23**    | −97.6%                 |
| S2 Longest task, ms                    | 630      | 708       | 300       |         | 124             | **128**   | −79.7%                 |
| S3 Sort INP, ms                        | 2571     | 2571      |           |         | 54              | **67**    | −97.4%                 |
| S4 Components checked per hover cycle  | 10,054   |           |           | 28      |                 | **30**    | −99.7%                 |
| S4 `LogRow` checked per hover cycle    | 5010     |           |           | 2       |                 | **2**     | −99.96%                |
| S4 Change detection cycle (median), ms | 28.6     |           |           | 16.3    |                 | **1.8**   | −93.7%                 |
| S5 DOM nodes                           | 96,170   |           |           |         | 1605            | **1608**  | −98.3%                 |
| S5 JS heap, MB                         | 29.6     |           |           |         | 9.7             | **9.2**   | −68.9%                 |
| S6 Scroll: dropped frames, %           | 38.1     |           |           |         | 10.5            | **5.6**   | −85.3%                 |
| Bundle initial, kB (raw)               | 1090     |           |           |         |                 | **354.9** | −67.4%                 |
| Bundle initial, kB (transfer, gzip)    | 222.0    |           |           |         |                 | **95.4**  | −57.0%                 |
| Lazy chunks                            | 1        |           |           |         |                 | **35**    |                        |

### Screenshots

| Before                                                                     | After                                                                        |
| -------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| ![Lighthouse baseline](performance/screenshots/baseline-S1-lighthouse.png) | ![Lighthouse optimized](performance/screenshots/optimized-S1-lighthouse.png) |
| ![Profiler baseline](performance/screenshots/baseline-S4-profiler.png)     | ![Profiler optimized](performance/screenshots/optimized-S4-profiler.png)     |
| ![Memory baseline](performance/screenshots/baseline-S5-memory.png)         | ![Memory optimized](performance/screenshots/optimized-S5-memory.png)         |

- [S2 search trace, baseline](performance/screenshots/baseline-S2-search.png): every keystroke is a
  long task (INP 1,033 ms in this run), most of it rendering.
- [S4 profiler after OnPush](performance/screenshots/onpush-S4-profiler.png): one `LogRow` checked
  per cycle instead of all of them.

## 4. Techniques and their effect

| Step | Technique                                                                                            | Main effect                                   |
| ---- | ---------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| 1    | **Computed signals** in the store instead of template methods; `Map` lookups instead of `Array.find` | S2 INP −12%; S3 unchanged                     |
| 2    | **Debounced search** (`debounced()`, 250 ms): the box shows each keystroke, the table filters once   | S2 INP 864 → 386 ms                           |
| 3    | **OnPush** change detection for the page and its components                                          | components per hover cycle 10,054 → 28        |
| 4    | **Virtual scroll** (CDK, fixed 48 px rows): only rows near the viewport exist in the DOM             | INP S2 386 → 22 ms, S3 2571 → 54 ms; DOM −98% |
| 5    | **Lazy routes** (`loadComponent` / `loadChildren`) and **`@defer`** for the Top species chart        | initial bundle −67% (raw), 35 lazy chunks     |

**Greatest impact: virtual scroll.** The profile showed that the cost was not in JavaScript but in the
browser's style and layout work for ~50,000 elements: sorting 5,010 rows in JS takes a few
milliseconds, while recalculating styles and layout for them took ~1.3 s at 4× slowdown. That is why
computed signals alone changed S3 by 0%: they removed repeated JS work that was cheap compared to
rendering. Reducing the DOM to ~30 rows removed the real bottleneck in search, sort, memory and
scrolling at once.

**OnPush** cut the number of checked components by 99.7%, but the hover cycle became only 43% faster
until virtual scroll: the page template still evaluated a binding for each of the 5,010 rows in the
`@for` loop. The two techniques work together.

**Load metrics (S1)** were measured only for the baseline and the final version, so the gain
(Lighthouse 66 → 100, TBT 1,968 → 75 ms) belongs to virtual scroll and lazy loading together; how
it splits between them was not measured. Most of it is likely virtual scroll: Lighthouse counted
563 DOM elements instead of 50,332. Lazy loading is shown directly only by the bundle rows.

The per-step columns show each technique's effect in the order it was applied. In another order the
shares would differ: computed signals added after virtual scroll, for example, would save a larger
part of a much smaller total.

## 5. Trade-offs

- **Virtual scroll** requires every row to have the same fixed height (`ROW_HEIGHT`). Rows not in the
  DOM cannot be found with the browser's Ctrl+F. Screen readers only see the rendered rows, so the table
  declares its full size with `aria-rowcount` and each row its position with `aria-rowindex`. While
  scrolling, more work moves into JavaScript (scripting 111 → ~730 ms in S6) because the CDK swaps rows;
  in exchange the browser drops far fewer frames. The CDK scrolling module adds ~3.4 kB to the bundle.
- **Debounce** delays the table by 250 ms after the user stops typing. `debounced()` is marked
  experimental in Angular 22.
- **OnPush** only updates a view when its inputs or the signals it reads change; state must be
  immutable or signal-based, otherwise the UI does not refresh.
- **Lazy routes** add a small network request the first time each page is opened; `@defer` shows a
  placeholder of fixed height until the chart is loaded, to avoid a layout shift. `@defer` was not used
  for the dashboard charts: they are visible immediately, so deferring them would only add a flicker.
- **Measurement limits:** one machine, Chromium only, local server; scenarios S4 and S6 were done by
  hand, so the table compares metrics that do not depend on the speed of the hand (components and
  time per cycle, the share of dropped frames) rather than totals.

## 6. How to reproduce

```bash
git switch --detach v2-baseline     # or v2-optimized
npm ci
npm run api:reset                   # terminal 1: mock API with the 5,010-row dataset
npm run serve:prod                  # terminal 2: production build on http://localhost:4300
```

Sign in as `agronomist@weedrec.kz` / `agronomist` and open **Detection log**. Then follow the scenarios
in section 2 with CPU 4× slowdown set in the DevTools Performance panel.
