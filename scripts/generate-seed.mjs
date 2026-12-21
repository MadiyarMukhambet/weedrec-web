// Generates demo data for the performance assignment: 46 extra fields with ~1000 model scans
// (~5000 detection rows: one row = one species on one scan).
// Deterministic (seeded PRNG) and idempotent: generated records (ids "g…"/"gd…") are removed
// and recreated on every run; hand-written records are left untouched.
// Usage: npm run seed
import { readFileSync, writeFileSync } from 'node:fs';

const SEED_FILE = new URL('../db.seed.json', import.meta.url);
const FIELD_COUNT = 46;
const MIN_ROWS = 2000;
const CROPS = ['wheat', 'barley', 'sunflower', 'rapeseed', 'corn', 'flax'];
const OWNERS = ['u2', 'u3'];
const MODELS = ['yolov8-weed-1.2', 'yolov8-weed-1.3'];
const SEASON_START = Date.UTC(2026, 4, 1); // 2026-05-01
const SEASON_END = Date.UTC(2026, 8, 30); // 2026-09-30

/** mulberry32: small seeded PRNG, so every run produces the same file. */
function prng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = prng(2026);
const between = (min, max) => min + random() * (max - min);
const int = (min, max) => Math.floor(between(min, max + 1));
const pick = (list) => list[int(0, list.length - 1)];
const round = (n, digits) => Math.round(n * 10 ** digits) / 10 ** digits;

/** Picks `count` different items. */
function sample(list, count) {
  const pool = [...list];
  const result = [];
  while (result.length < count) result.push(pool.splice(int(0, pool.length - 1), 1)[0]);
  return result;
}

const db = JSON.parse(readFileSync(SEED_FILE, 'utf8'));
const isGenerated = (id) => /^gd?\d+$/.test(id);
db.fields = db.fields.filter((f) => !isGenerated(f.id));
db.detections = db.detections.filter((d) => !isGenerated(d.id));

const weedIds = db.weeds.map((w) => w.id);
let detectionNo = 0;

for (let i = 1; i <= FIELD_COUNT; i++) {
  const field = {
    id: `g${i}`,
    name: `Plot G-${String(i).padStart(2, '0')}`,
    crop: pick(CROPS),
    areaHa: int(20, 400),
    ownerId: OWNERS[i % OWNERS.length],
  };
  db.fields.push(field);

  const scans = int(20, 24);
  const times = Array.from({ length: scans }, () => between(SEASON_START, SEASON_END)).sort();
  for (const time of times) {
    detectionNo++;
    db.detections.push({
      id: `gd${detectionNo}`,
      fieldId: field.id,
      detectedAt: new Date(Math.round(time / 60000) * 60000).toISOString().replace('.000', ''),
      modelVersion: pick(MODELS),
      weeds: sample(weedIds, int(3, 7)).map((weedId) => ({
        weedId,
        confidence: round(between(0.55, 0.99), 2),
        // squared random value: most densities are small, a few are high
        density: Math.max(0.5, round(0.5 + random() ** 2 * 39.5, 1)),
      })),
      verified: random() < 0.7,
    });
  }
}

writeFileSync(SEED_FILE, JSON.stringify(db, null, 2) + '\n');

const rows = db.detections.reduce((sum, d) => sum + d.weeds.length, 0);
console.log(`fields: ${db.fields.length}, detections: ${db.detections.length}, rows: ${rows}`);
if (rows < MIN_ROWS) {
  console.error(`Expected at least ${MIN_ROWS} rows`);
  process.exit(1);
}
