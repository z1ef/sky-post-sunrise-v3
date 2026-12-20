// main.js — SKYPOST: SUNRISE RUN, the sortie loop.
// Title → flight → debrief. Each frame: read input, step the
// flight model, fly the parcels, judge rings and drops against the
// coast, then draw world, plane, particles and instruments.
// A ?shot=cover|rings|storm|landing query stages a frozen moment
// of real play so the screenshots are honest renders of this code.

import { buildWorld, groundHeight, WORLD_LEN } from './world.js';
import { AIRFRAMES, makePlane, stepPlane } from './aircraft.js';
import { MISSIONS, makeSortie, addScore, tickSortie, finishSortie } from './missions.js';
import { drawWorld, drawPlane, drawParcel, drawParticles } from './render.js';
import { drawHud, drawTitle, drawDebrief, drawPause } from './hud.js';
import { makeInput, consumePresses } from './input.js';
import { makeAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = makeInput(canvas);
const audio = makeAudio();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const shotSeed = Number(params.get('seed') || 7);

const sel = { row: 0, missionIdx: 0, frameIdx: 0, seed: shot ? shotSeed : 7, get mission() { return MISSIONS[this.missionIdx]; }, get frame() { return AIRFRAMES[this.frameIdx]; } };

let state = 'title'; // title | fly | pause | debrief
let world = buildWorld(sel.seed);
let plane = makePlane(sel.frame);
let sortie = makeSortie(sel.mission);
let parcels = [];
let particles = [];
let time = 0;
let lastTs = 0;
let thunderCd = 0;

function resetSortie() {
  world = buildWorld(sel.seed);
  plane = makePlane(sel.frame);
  sortie = makeSortie(sel.mission);
  parcels = []; particles = [];
}

function stormAt(x, z) {
  for (const s of world.storms) {
    const dx = x - s.x, dz = z - s.z;
    const d = Math.hypot(dx, dz);
    if (d < s.r) return s.strength * (1 - d / s.r);
  }
  return 0;
}

function currentTarget() {
  const runway = world.runway;
  const distRunway = runway.z + 300 - plane.z;
  const candidates = [];
  for (const r of world.rings) if (!r.hit && r.z > plane.z - 40) candidates.push({ kind: 'ring', z: r.z, x: r.x, label: 'Sky ring', text: 'Thread the sky ring ahead' });
  for (const d of world.drops) if (!d.done && d.z > plane.z - 40) candidates.push({ kind: 'drop', z: d.z, x: d.x, label: d.name, text: `${d.name} ahead — drop on the ring` });
  candidates.sort((a, b) => a.z - b.z);
  const mission = sortie.mission.id;
  let pick = null;
  if (mission === 'rings') pick = candidates.find(c => c.kind === 'ring') || candidates[0];
  else if (mission === 'post') pick = candidates.find(c => c.kind === 'drop') || candidates[0];
  else pick = candidates[0];
  if (!pick || distRunway < 2600) {
    return { label: 'Home strip', text: 'Home strip ahead — line up and land', dist: Math.max(0, distRunway), bearing: 352 };
  }
  const dist = Math.hypot(pick.z - plane.z, pick.x - plane.x);
  const bearing = (352 + Math.atan2(pick.x - plane.x, Math.max(1, pick.z - plane.z)) * 180 / Math.PI + 360) % 360;
  return { label: pick.label, text: pick.text, dist, bearing };
}

function burst(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    particles.push({ x, y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, r: 2 + Math.random() * 3, life: 1, color });
  }
}

function dropParcel() {
  if (plane.parcels <= 0 || plane.landed || plane.crashed) return;
  plane.parcels -= 1;
  parcels.push({ x: plane.x, z: plane.z + 6, alt: plane.alt - 2, vz: plane.speedKt * 0.514, vx: plane.bank * 18, valt: -1 });
  audio.drop();
}

function stepParcels(dt) {
  for (const p of parcels) {
    p.valt = Math.max(-9, p.valt - dt * 6); // chute settles to a gentle fall
    p.alt += p.valt * dt;
    p.z += p.vz * dt; p.vz *= (1 - dt * 0.25);
    p.x += p.vx * dt; p.vx *= (1 - dt * 0.4);
    if (p.alt <= groundHeight(world, p.z)) {
      p.alt = groundHeight(world, p.z);
      p.landed = true;
      audio.thud();
      for (const d of world.drops) {
        if (d.done) continue;
        const dist = Math.hypot(p.x - d.x, p.z - d.z);
        if (dist < 60) {
          d.done = true; sortie.dropsHit += 1;
          const pts = dist < 20 ? 500 : dist < 38 ? 350 : 200;
          addScore(sortie, pts, `Parcel home to ${d.name}`);
          burst(640, 420, '#8df0a8', 22);
        }
      }
    }
  }
  parcels = parcels.filter(p => !p.landed || p.z > plane.z - 300);
}

function judgeRings(prevZ) {
  for (const r of world.rings) {
    if (r.hit) continue;
    if (prevZ < r.z && plane.z >= r.z) {
      const dx = plane.x - r.x, dy = plane.alt - r.alt;
      const dist = Math.hypot(dx, dy);
      if (dist < r.r) {
        r.hit = true; sortie.ringsHit += 1;
        const pts = dist < r.r * 0.35 ? 500 : dist < r.r * 0.65 ? 350 : 200;
        addScore(sortie, pts, dist < r.r * 0.35 ? 'Bullseye ring' : 'Ring threaded');
        burst(640, 330, '#ffd873', 26);
        audio.ring();
      }
    }
  }
}

function stepFlight(dt) {
  const prevZ = plane.z;
  const inStorm = stormAt(plane.x, plane.z);
  const env = {
    time,
    inStorm,
    windLift: inStorm ? Math.sin(time * 5) * 1.6 * inStorm : 0,
    ground: groundHeight(world, plane.z),
    onRunway: plane.z >= world.runway.z - 60 && plane.z <= world.runway.z + world.runway.len,
    runwayX: world.runway.x,
  };
  stepPlane(plane, input, dt, env);
  tickSortie(sortie, dt);
  stepParcels(dt);
  judgeRings(prevZ);
  if (inStorm > 0.25) {
    thunderCd -= dt;
    if (thunderCd <= 0) { audio.thunder(); thunderCd = 4 + Math.random() * 5; }
  }
  if (plane.stallWarn && (time % 0.8) < dt) audio.stall();
  // Slipstream particles off the wingtips at speed.
  if (plane.speedKt > 70 && Math.random() < 0.5) {
    particles.push({ x: 640 - 180, y: 470, vx: -30, vy: 90, r: 2.4, life: 0.7, color: 'rgba(255,255,255,0.8)' });
    particles.push({ x: 640 + 180, y: 470, vx: 30, vy: 90, r: 2.4, life: 0.7, color: 'rgba(255,255,255,0.8)' });
  }
  if (inStorm > 0.15) {
    for (let i = 0; i < 3; i++) particles.push({ x: Math.random() * 1280, y: Math.random() * 300, vx: -60, vy: 420, r: 1.6, life: 0.5, color: 'rgba(190,210,240,0.9)' });
  }
  audio.update(plane, inStorm > 0.1);
  if (plane.landed || plane.crashed || plane.z > WORLD_LEN - 200) {
    finishSortie(sortie, plane, world);
    state = 'debrief';
    if (plane.landed) audio.fanfare();
  }
}

function stepParticles(dt) {
  for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 1.4; }
  particles = particles.filter(p => p.life > 0);
}

function render() {
  const inStorm = stormAt(plane.x, plane.z);
  const cam = drawWorld(ctx, world, plane, time, { stormNear: inStorm });
  for (const p of parcels) if (!p.landed) drawParcel(ctx, p, cam);
  const groundY = 690 - Math.min(160, plane.alt * 0.5);
  drawPlane(ctx, plane, time, groundY);
  drawParticles(ctx, particles);
  if (state === 'fly' || state === 'pause') drawHud(ctx, plane, sortie, world, currentTarget(), time);
  if (state === 'title') { drawHud(ctx, plane, sortie, world, currentTarget(), time); drawTitle(ctx, sel, time); }
  if (state === 'pause') drawPause(ctx);
  if (state === 'debrief') drawDebrief(ctx, sortie, plane);
}

// --- Screenshot staging: honest frozen moments of real play. ---
function stageShot(name) {
  resetSortie();
  state = 'fly';
  if (name === 'cover') {
    // On final approach: runway and a sky ring both ahead, coast below.
    sel.missionIdx = 1; sortie = makeSortie(sel.mission);
    plane.z = world.runway.z - 390; plane.x = -24; plane.alt = 36;
    plane.speedKt = 84; plane.throttle = 0.46; plane.heading = 350; plane.bank = 0.08;
    plane.parcels = 3; plane.fuel = 64; plane.hull = 88;
    sortie.score = 1450; sortie.ringsHit = 6; sortie.dropsHit = 5; sortie.combo = 1.75;
    sortie.elapsed = 150;
    const ring = world.rings.find(r => r.z > plane.z) || world.rings[0];
    ring.z = plane.z + 560; ring.x = 86; ring.alt = 96;
    time = 41.3;
  } else if (name === 'rings') {
    sel.missionIdx = 0; sortie = makeSortie(sel.mission);
    // Pick the ring with the clearest sky around it.
    let ring = world.rings[3], bestClear = -1;
    for (const r of world.rings) {
      const clear = Math.min(...world.storms.map(s => Math.abs(s.z - r.z)));
      if (clear > bestClear) { bestClear = clear; ring = r; }
    }
    plane.z = ring.z - 520; plane.x = ring.x - 60; plane.alt = ring.alt + 8;
    plane.speedKt = 104; plane.throttle = 0.72; plane.heading = 358; plane.bank = -0.38; plane.pitch = 0.2;
    plane.parcels = 6; plane.fuel = 78;
    sortie.score = 2100; sortie.ringsHit = 3; sortie.combo = 2.25; sortie.elapsed = 96;
    sortie.events.push({ label: 'Bullseye ring', gained: 1125, t: 0.7 });
    world.rings[2].hit = true;
    time = 18.6;
  } else if (name === 'storm') {
    sel.missionIdx = 2; sortie = makeSortie(sel.mission);
    const s = world.storms[1];
    plane.z = s.z - 980; plane.x = s.x + 60; plane.alt = 150;
    for (const r of world.rings) if (Math.abs(r.z - plane.z) < 700) r.hit = true;
    plane.speedKt = 86; plane.throttle = 0.8; plane.heading = 344; plane.bank = 0.3;
    plane.parcels = 5; plane.fuel = 52; plane.hull = 61;
    sortie.score = 980; sortie.ringsHit = 2; sortie.dropsHit = 2; sortie.elapsed = 170;
    time = 63.9;
  } else if (name === 'landing') {
    sel.missionIdx = 3; sortie = makeSortie(sel.mission);
    plane.z = world.runway.z + 620; plane.x = 6; plane.alt = 14;
    plane.speedKt = 66; plane.throttle = 0.3; plane.heading = 352; plane.pitch = 0.12; plane.vspeed = -1.4;
    plane.parcels = 0; plane.fuel = 38; plane.hull = 92;
    sortie.score = 2650; sortie.ringsHit = 9; sortie.dropsHit = 8; sortie.combo = 1.5; sortie.elapsed = 178;
    time = 77.2;
  }
  // Warm the particle field so the frame feels alive.
  for (let i = 0; i < 14; i++) particles.push({ x: 300 + Math.random() * 680, y: 380 + Math.random() * 200, vx: 0, vy: 60, r: 2, life: 0.8, color: 'rgba(255,255,255,0.75)' });
}

const titleKeys = {};
window.addEventListener('keydown', (e) => { titleKeys[e.code] = true; });
window.addEventListener('keyup', (e) => { titleKeys[e.code] = false; });
let titleCd = 0;

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  const presses = consumePresses(input);
  if (presses.mute) audio.toggleMute();

  if (shot) { render(); return; } // staged stills: real code, frozen moment

  if (state === 'title') {
    time += dt;
    plane.z += 22 * dt; // gentle attract flight behind the title
    if (plane.z > 6000) plane.z = 0;
    plane.alt = 150 + Math.sin(time * 0.4) * 18;
    plane.bank = Math.sin(time * 0.3) * 0.2;
    titleCd -= dt;
    if (titleCd <= 0) {
      if (titleKeys.ArrowUp) { sel.row = (sel.row + 2) % 3; titleCd = 0.18; }
      if (titleKeys.ArrowDown) { sel.row = (sel.row + 1) % 3; titleCd = 0.18; }
      if (titleKeys.ArrowLeft || titleKeys.ArrowRight) {
        const dir = titleKeys.ArrowRight ? 1 : -1;
        if (sel.row === 0) sel.missionIdx = (sel.missionIdx + dir + MISSIONS.length) % MISSIONS.length;
        if (sel.row === 1) sel.frameIdx = (sel.frameIdx + dir + AIRFRAMES.length) % AIRFRAMES.length;
        if (sel.row === 2) sel.seed = Math.max(1, sel.seed + dir);
        resetSortie(); titleCd = 0.18;
      }
      if (titleKeys.Enter) { audio.start(); resetSortie(); state = 'fly'; titleCd = 0.3; }
    }
  } else if (state === 'fly') {
    time += dt;
    if (presses.pause) state = 'pause';
    if (presses.drop) dropParcel();
    if (titleKeys.Escape) state = 'title';
    stepFlight(dt);
    stepParticles(dt);
  } else if (state === 'pause') {
    if (presses.pause) state = 'fly';
    if (titleKeys.Escape) state = 'title';
  } else if (state === 'debrief') {
    if (titleKeys.Enter) { resetSortie(); state = 'fly'; }
    if (titleKeys.Escape) { resetSortie(); state = 'title'; }
  }
  render();
}

if (shot) stageShot(shot);
requestAnimationFrame(frame);
