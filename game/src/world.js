// world.js — the dawn coast the mail run flies over.
// A seeded strip of terrain segments: sea on the west, a river that
// snakes inland, patchwork fields, villages with lit windows, pine
// ridges, storm cells, target rings and the home runway at the end.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const SEG_LEN = 60;          // metres per terrain segment
export const SEG_COUNT = 420;       // a run of about 25 km
export const WORLD_LEN = SEG_LEN * SEG_COUNT;

const FIELD_COLORS = ['#7fae4e', '#93bd57', '#6f9e46', '#a8c46a', '#c9b96a', '#8fae54'];

export function buildWorld(seed) {
  const rng = makeRng(seed);
  const segs = [];
  let curve = 0, hill = 0, riverX = 260;
  for (let i = 0; i < SEG_COUNT; i++) {
    if (i % 18 === 0) curve = (rng() - 0.5) * 1.6;
    if (i % 24 === 0) hill = (rng() - 0.35) * 900;
    riverX += (rng() - 0.5) * 90;
    riverX = Math.max(120, Math.min(520, riverX));
    segs.push({
      i, curve, hill,
      field: FIELD_COLORS[Math.floor(rng() * FIELD_COLORS.length)],
      riverX,
      trees: rng() < 0.55 ? 1 + Math.floor(rng() * 3) : 0,
      village: rng() < 0.045,
      lighthouse: i === 96,
    });
  }
  // Target rings float above the coast road; each wants a clean pass.
  const rings = [];
  for (let k = 0; k < 14; k++) {
    rings.push({
      z: 1400 + k * 1500 + Math.floor(rng() * 500),
      x: (rng() - 0.5) * 420,
      alt: 90 + rng() * 160,
      r: 46,
      hit: false,
    });
  }
  // Storm cells: dark towers that shake and wound the airframe.
  const storms = [];
  for (let k = 0; k < 5; k++) {
    storms.push({
      z: 3200 + k * 4200 + Math.floor(rng() * 900),
      x: (rng() - 0.5) * 500,
      r: 260 + rng() * 140,
      strength: 0.6 + rng() * 0.4,
    });
  }
  const runway = { z: WORLD_LEN - 2400, len: 1800, x: 0, heading: 352 };
  const drops = []; // villages that want a mail parcel dropped on the ring
  for (let k = 0; k < 8; k++) {
    drops.push({
      z: 2200 + k * 2600 + Math.floor(rng() * 600),
      x: (rng() - 0.5) * 380,
      name: ['Cinder Cove', 'Harbor Light', 'Pinefall', 'Saltmarsh', 'Gullwing', 'Ember Bay', 'Tidepool', 'Lantern Quay'][k],
      done: false,
    });
  }
  return { segs, rings, storms, runway, drops, seed };
}

export function segAt(world, z) {
  const i = Math.max(0, Math.min(SEG_COUNT - 1, Math.floor(z / SEG_LEN)));
  return world.segs[i];
}

export function groundHeight(world, z) {
  const s = segAt(world, z);
  return s.hill * 0.02;
}
