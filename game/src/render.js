// render.js — the chase view: a dawn coast in one-point perspective.
// Terrain segments project like a classic racer road, widened into a
// full landscape: sea west, a snaking river, patchwork fields, the
// coast road, villages, pine ridges, sky rings, storm towers and the
// home runway — with the mail plane large in frame, banking live.

import { SEG_LEN, SEG_COUNT } from './world.js';

const W = 1280, H = 720;
const CAM_DEPTH = 0.86;
const DRAW_SEGS = 90;
const GROUND_HALF = 1500; // metres of landscape each side of the road

function project(cam, x, y, z) {
  const dz = z - cam.z;
  const scale = CAM_DEPTH / Math.max(1, dz);
  return {
    x: W / 2 + scale * (x - cam.x) * (W / 2),
    y: H / 2 - scale * (y - cam.y) * (H / 2),
    w: scale * GROUND_HALF * (W / 2),
    scale,
  };
}

function quad(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

function drawSky(ctx, time, stormNear) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  if (stormNear > 0.4) { g.addColorStop(0, '#3d4a63'); g.addColorStop(0.7, '#7c7f8a'); g.addColorStop(1, '#b9a98e'); }
  else { g.addColorStop(0, '#4a90d9'); g.addColorStop(0.55, '#8fc3ec'); g.addColorStop(0.85, '#f6c98b'); g.addColorStop(1, '#ffd9a0'); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.62);
  // The rising sun, low over the ridge.
  const sunX = W * 0.72, sunY = H * 0.40;
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  sg.addColorStop(0, 'rgba(255,244,200,0.95)'); sg.addColorStop(0.25, 'rgba(255,214,140,0.55)'); sg.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sunX, sunY, 130, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(sunX, sunY, 26, 0, 7); ctx.fill();
  // Drifting dawn clouds, two parallax layers.
  ctx.fillStyle = stormNear > 0.4 ? 'rgba(60,66,82,0.85)' : 'rgba(255,250,240,0.9)';
  for (let i = 0; i < 9; i++) {
    const cx = ((i * 317 + time * (4 + i)) % (W + 260)) - 130;
    const cy = 36 + (i * 53) % 150;
    const cw = 90 + (i * 37) % 110;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, cw * 0.22, 0, 0, 7);
    ctx.ellipse(cx + cw * 0.4, cy + 6, cw * 0.6, cw * 0.16, 0, 0, 7);
    ctx.fill();
  }
  // Mountain ridges on the horizon.
  ctx.fillStyle = '#5d7fa6';
  ctx.beginPath(); ctx.moveTo(0, H * 0.52);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H * 0.52 - 26 - 34 * Math.abs(Math.sin(x * 0.011 + 2)));
  ctx.lineTo(W, H * 0.62); ctx.lineTo(0, H * 0.62); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6f97bd';
  ctx.beginPath(); ctx.moveTo(0, H * 0.56);
  for (let x = 0; x <= W; x += 64) ctx.lineTo(x, H * 0.56 - 14 - 20 * Math.abs(Math.sin(x * 0.017)));
  ctx.lineTo(W, H * 0.62); ctx.lineTo(0, H * 0.62); ctx.closePath(); ctx.fill();
}

function drawTree(ctx, x, y, s) {
  ctx.fillStyle = '#5a4632'; ctx.fillRect(x - s * 0.06, y - s * 0.3, s * 0.12, s * 0.3);
  ctx.fillStyle = '#2e6b34';
  ctx.beginPath();
  ctx.moveTo(x, y - s); ctx.lineTo(x - s * 0.34, y - s * 0.28); ctx.lineTo(x + s * 0.34, y - s * 0.28);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3c8543';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.82); ctx.lineTo(x - s * 0.24, y - s * 0.3); ctx.lineTo(x + s * 0.24, y - s * 0.3);
  ctx.closePath(); ctx.fill();
}

function drawVillage(ctx, x, y, s, rngSeed) {
  const houses = 4 + (rngSeed % 3);
  for (let i = 0; i < houses; i++) {
    const hx = x + (i - houses / 2) * s * 0.55 + ((rngSeed * (i + 3)) % 7) * s * 0.03;
    const hw = s * 0.4, hh = s * (0.26 + ((rngSeed + i) % 3) * 0.05);
    ctx.fillStyle = ['#e8dcc4', '#d9c9a8', '#efe3cc'][i % 3];
    ctx.fillRect(hx - hw / 2, y - hh, hw, hh);
    ctx.fillStyle = '#a34a38';
    ctx.beginPath();
    ctx.moveTo(hx - hw * 0.62, y - hh); ctx.lineTo(hx, y - hh - s * 0.16); ctx.lineTo(hx + hw * 0.62, y - hh);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd873';
    ctx.fillRect(hx - hw * 0.22, y - hh * 0.62, hw * 0.16, hh * 0.3);
    ctx.fillRect(hx + hw * 0.08, y - hh * 0.62, hw * 0.16, hh * 0.3);
  }
  // Church spire, the landmark every pilot steers by.
  ctx.fillStyle = '#f2ead6'; ctx.fillRect(x + s * 0.9, y - s * 0.62, s * 0.22, s * 0.62);
  ctx.fillStyle = '#7a4a3a';
  ctx.beginPath(); ctx.moveTo(x + s * 0.84, y - s * 0.62); ctx.lineTo(x + s * 1.01, y - s * 0.95); ctx.lineTo(x + s * 1.18, y - s * 0.62); ctx.closePath(); ctx.fill();
}

function drawLighthouse(ctx, x, y, s) {
  ctx.fillStyle = '#f4f0e4'; ctx.fillRect(x - s * 0.12, y - s * 0.9, s * 0.24, s * 0.9);
  ctx.fillStyle = '#c23b2e';
  ctx.fillRect(x - s * 0.12, y - s * 0.68, s * 0.24, s * 0.14);
  ctx.fillRect(x - s * 0.12, y - s * 0.38, s * 0.24, s * 0.14);
  ctx.fillStyle = '#ffd873'; ctx.fillRect(x - s * 0.09, y - s * 1.02, s * 0.18, s * 0.12);
  ctx.fillStyle = '#333'; ctx.fillRect(x - s * 0.13, y - s * 1.1, s * 0.26, s * 0.08);
}

export function drawWorld(ctx, world, plane, time, fx) {
  const stormNear = fx.stormNear || 0;
  drawSky(ctx, time, stormNear);
  const cam = { x: plane.x * 0.6, y: plane.alt + 15, z: plane.z - 26 };
  const base = Math.max(0, Math.floor(plane.z / SEG_LEN));
  // Accumulate the road's lateral wander so curves bend the land.
  const centers = [];
  let cx = 0;
  for (let n = 0; n < DRAW_SEGS + 2; n++) {
    const idx = Math.min(SEG_COUNT - 1, base + n);
    const seg = world.segs[idx];
    centers.push(cx);
    cx += seg.curve * SEG_LEN * 0.35;
  }
  const proj = [];
  for (let n = 0; n < DRAW_SEGS + 1; n++) {
    const idx = Math.min(SEG_COUNT - 1, base + n);
    const seg = world.segs[idx];
    const z = (base + n) * SEG_LEN;
    proj.push({ p: project(cam, centers[n], seg.hill * 0.02, z), seg, z, cx: centers[n] });
  }
  // Far to near so nearer land paints over the horizon.
  for (let n = DRAW_SEGS - 1; n >= 0; n--) {
    const a = proj[n], b = proj[n + 1];
    if (a.p.y <= b.p.y) continue;
    const seg = a.seg;
    const band = (seg.i % 2 === 0) ? 1 : 0.94;
    // Full-width field band.
    quad(ctx, a.p.x - a.p.w, a.p.y, a.p.x + a.p.w, a.p.y, b.p.x + b.p.w, b.p.y, b.p.x - b.p.w, b.p.y,
      shade(seg.field, band));
    // Sea on the west (left) third, with a bright shoreline.
    const seaA = a.p.x - a.p.w * 0.42, seaB = b.p.x - b.p.w * 0.42;
    quad(ctx, a.p.x - a.p.w, a.p.y, seaA, a.p.y, seaB, b.p.y, b.p.x - b.p.w, b.p.y, seg.i % 2 ? '#3d7fb8' : '#4689c2');
    quad(ctx, seaA, a.p.y, seaA + a.p.w * 0.02, a.p.y, seaB + b.p.w * 0.02, b.p.y, seaB, b.p.y, '#e8d9a8');
    // The river, a blue ribbon snaking inland.
    const rA = a.p.x + (seg.riverX / GROUND_HALF) * a.p.w, rB = b.p.x + (b.seg.riverX / GROUND_HALF) * b.p.w;
    quad(ctx, rA - a.p.w * 0.03, a.p.y, rA + a.p.w * 0.03, a.p.y, rB + b.p.w * 0.03, b.p.y, rB - b.p.w * 0.03, b.p.y, '#5aa3d6');
    // The coast road the mail run follows.
    quad(ctx, a.p.x - a.p.w * 0.045, a.p.y, a.p.x + a.p.w * 0.045, a.p.y, b.p.x + b.p.w * 0.045, b.p.y, b.p.x - b.p.w * 0.045, b.p.y,
      seg.i % 2 ? '#8a7a5c' : '#7d6e52');
    // Sprites on this segment.
    if (a.p.scale > 0.0022) {
      const s = a.p.scale * 1500;
      if (seg.trees) for (let t = 0; t < seg.trees; t++) {
        const tx = a.p.x + ((t * 197 + seg.i * 31) % 100 - 50) / 100 * a.p.w * 0.8;
        drawTree(ctx, tx, a.p.y, Math.max(5, s * 0.5));
      }
      if (seg.village) drawVillage(ctx, a.p.x + a.p.w * 0.3, a.p.y, Math.max(8, s * 0.55), seg.i);
      if (seg.lighthouse) drawLighthouse(ctx, a.p.x - a.p.w * 0.38, a.p.y, Math.max(10, s * 0.8));
    }
  }
  drawRunway(ctx, world, cam, plane);
  drawDropRings(ctx, world, cam, time);
  drawRings(ctx, world, cam, time);
  drawStorms(ctx, world, cam, time);
  return cam;
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

function runwayPoint(world, cam, dz, dx) {
  const z = world.runway.z + dz;
  return project(cam, world.runway.x + dx, 0, z);
}

function drawRunway(ctx, world, cam, plane) {
  const r = world.runway;
  if (plane.z > r.z + r.len + 400 || plane.z < r.z - 5200) return;
  const steps = 26, half = 58;
  // Approach light barrettes marching in before the threshold.
  for (let k = 1; k <= 5; k++) {
    const p = runwayPoint(world, cam, -k * 90, 0);
    if (p.y < H * 0.4 || p.y > H + 100) continue;
    ctx.fillStyle = '#ffe9a8';
    const bw = Math.max(3, p.scale * 2600);
    ctx.fillRect(p.x - bw, p.y - 2, bw * 2, Math.max(2, p.scale * 500));
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1.5, p.scale * 320), 0, 7); ctx.fill();
  }
  for (let i = steps - 1; i >= 0; i--) {
    const d0 = (i / steps) * r.len, d1 = ((i + 1) / steps) * r.len;
    const aL = runwayPoint(world, cam, d0, -half), aR = runwayPoint(world, cam, d0, half);
    const bL = runwayPoint(world, cam, d1, -half), bR = runwayPoint(world, cam, d1, half);
    if (aL.y < H * 0.4 || aL.y > H + 200) continue;
    quad(ctx, aL.x, aL.y, aR.x, aR.y, bR.x, bR.y, bL.x, bL.y, i % 2 ? '#4b4f57' : '#43474f');
    // Centreline dashes.
    if (i % 2 === 0) {
      const c0 = runwayPoint(world, cam, d0, -2.2), c1 = runwayPoint(world, cam, d0, 2.2);
      const c2 = runwayPoint(world, cam, d1, 2.2), c3 = runwayPoint(world, cam, d1, -2.2);
      quad(ctx, c0.x, c0.y, c1.x, c1.y, c2.x, c2.y, c3.x, c3.y, '#f2f2ea');
    }
    // Edge lights.
    ctx.fillStyle = '#ffd873';
    ctx.beginPath(); ctx.arc(aL.x, aL.y, Math.max(1.5, aL.scale * 260), 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(aR.x, aR.y, Math.max(1.5, aR.scale * 260), 0, 7); ctx.fill();
  }
  // Threshold bars and the big runway numbers end.
  for (let k = 0; k < 6; k++) {
    const dx = -half + 8 + k * ((half * 2 - 16) / 5);
    const a = runwayPoint(world, cam, 4, dx - 2.6), b = runwayPoint(world, cam, 4, dx + 2.6);
    const c = runwayPoint(world, cam, 90, dx + 2.6), d = runwayPoint(world, cam, 90, dx - 2.6);
    quad(ctx, a.x, a.y, b.x, b.y, c.x, c.y, d.x, d.y, '#ffffff');
  }
  // PAPI glide lights beside the threshold: two white, two red = on glide.
  const papi = runwayPoint(world, cam, 60, -half - 14);
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = k < 2 ? '#ffffff' : '#ff4b3e';
    ctx.beginPath(); ctx.arc(papi.x + k * Math.max(4, papi.scale * 900), papi.y, Math.max(2, papi.scale * 300), 0, 7); ctx.fill();
  }
  // Windsleeve and the little terminal with lit windows.
  const term = runwayPoint(world, cam, 420, half + 90);
  const ts = Math.max(6, term.scale * 1400);
  ctx.fillStyle = '#e8dcc4'; ctx.fillRect(term.x - ts * 0.5, term.y - ts * 0.32, ts, ts * 0.32);
  ctx.fillStyle = '#a34a38';
  ctx.beginPath(); ctx.moveTo(term.x - ts * 0.58, term.y - ts * 0.32); ctx.lineTo(term.x, term.y - ts * 0.52); ctx.lineTo(term.x + ts * 0.58, term.y - ts * 0.32); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd873';
  for (let k = 0; k < 4; k++) ctx.fillRect(term.x - ts * 0.38 + k * ts * 0.22, term.y - ts * 0.24, ts * 0.11, ts * 0.14);
}

function drawRings(ctx, world, cam, time) {
  const sorted = [...world.rings].sort((a, b) => b.z - a.z);
  for (const ring of sorted) {
    const dz = ring.z - cam.z;
    if (dz < 30 || dz > 4200) continue;
    const p = project(cam, ring.x, ring.alt, ring.z);
    const rPx = ring.r * p.scale * (W / 2);
    if (rPx < 3) continue;
    const pulse = 1 + Math.sin(time * 3 + ring.z) * 0.05;
    ctx.strokeStyle = ring.hit ? 'rgba(120,255,170,0.55)' : 'rgba(255,176,32,0.95)';
    ctx.lineWidth = Math.max(2, rPx * 0.14);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rPx * pulse, rPx * 0.92 * pulse, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = ring.hit ? 'rgba(120,255,170,0.3)' : 'rgba(255,220,120,0.5)';
    ctx.lineWidth = Math.max(1, rPx * 0.05);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rPx * 0.72, rPx * 0.66, 0, 0, 7); ctx.stroke();
    // Light posts so the ring reads as built, not drawn.
    ctx.fillStyle = '#fff2c0';
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + time * 0.6;
      ctx.beginPath(); ctx.arc(p.x + Math.cos(a) * rPx * pulse, p.y + Math.sin(a) * rPx * 0.92 * pulse, Math.max(1.2, rPx * 0.05), 0, 7); ctx.fill();
    }
  }
}

function drawDropRings(ctx, world, cam, time) {
  for (const d of world.drops) {
    const dz = d.z - cam.z;
    if (dz < 40 || dz > 3600) continue;
    const p = project(cam, d.x, 0, d.z);
    const rPx = 60 * p.scale * (W / 2);
    if (rPx < 3) continue;
    ctx.strokeStyle = d.done ? 'rgba(120,255,170,0.6)' : 'rgba(255,255,255,0.9)';
    ctx.lineWidth = Math.max(1.5, rPx * 0.08);
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rPx, rPx * 0.3, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = d.done ? 'rgba(120,255,170,0.35)' : 'rgba(255,176,32,0.75)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rPx * 0.55, rPx * 0.17, 0, 0, 7); ctx.stroke();
    if (rPx > 16) {
      ctx.font = `700 ${Math.min(22, rPx * 0.4)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,20,35,0.75)';
      const label = d.name;
      const wdt = ctx.measureText(label).width + 14;
      ctx.fillRect(p.x - wdt / 2, p.y - rPx * 0.3 - 26, wdt, 22);
      ctx.fillStyle = '#ffe9a8'; ctx.fillText(label, p.x, p.y - rPx * 0.3 - 10);
    }
  }
}

function drawStorms(ctx, world, cam, time) {
  for (const s of world.storms) {
    const dz = s.z - cam.z;
    if (dz < 60 || dz > 5200) continue;
    const p = project(cam, s.x, 210, s.z);
    const wdt = Math.min(520, s.r * p.scale * (W / 2));
    if (wdt < 8) continue;
    // A tower of stacked puffs, lit rim on top, dark belly below.
    const puffs = [[0, -0.30, 0.52], [-0.34, -0.16, 0.42], [0.36, -0.18, 0.46], [-0.55, 0.02, 0.36], [0.56, 0.0, 0.38], [0, 0.02, 0.62]];
    ctx.fillStyle = 'rgba(96,104,128,0.95)';
    for (const [ox, oy, ow] of puffs) { ctx.beginPath(); ctx.ellipse(p.x + ox * wdt, p.y + oy * wdt, ow * wdt, ow * wdt * 0.42, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(52,58,76,0.95)';
    for (const [ox, oy, ow] of puffs) { ctx.beginPath(); ctx.ellipse(p.x + ox * wdt, p.y + (oy + 0.07) * wdt, ow * wdt * 0.92, ow * wdt * 0.38, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = 'rgba(34,38,52,0.95)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y + wdt * 0.2, wdt * 0.78, wdt * 0.17, 0, 0, 7); ctx.fill();
    // Rain shaft under the cell.
    ctx.strokeStyle = 'rgba(180,200,230,0.4)';
    ctx.lineWidth = Math.max(1, wdt * 0.012);
    ctx.beginPath();
    for (let k = 0; k < 14; k++) {
      const rx = p.x - wdt * 0.7 + (k / 13) * wdt * 1.4 + Math.sin(time * 9 + k) * 3;
      ctx.moveTo(rx, p.y + wdt * 0.2); ctx.lineTo(rx - wdt * 0.06, p.y + wdt * 0.75);
    }
    ctx.stroke();
    if (Math.sin(time * 1.7 + s.z) > 0.93) { // lightning flicker
      ctx.strokeStyle = 'rgba(255,250,200,0.9)'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(p.x + wdt * 0.1, p.y + wdt * 0.2);
      ctx.lineTo(p.x - wdt * 0.05, p.y + wdt * 0.45);
      ctx.lineTo(p.x + wdt * 0.08, p.y + wdt * 0.5);
      ctx.lineTo(p.x - wdt * 0.02, p.y + wdt * 0.78);
      ctx.stroke();
    }
  }
}

// The mail plane, seen from behind and above: cream fuselage, teal
// wings with orange tips, a glass canopy, mail sacks in the open
// bay, a blurred prop disc and a soft shadow on the ground below.
export function drawPlane(ctx, plane, time, groundY) {
  const cx = W / 2 + plane.bank * 26;
  const cy = H * 0.66 - plane.pitch * 22 + Math.sin(time * 7) * 2;
  // Ground shadow: shrinks and fades with altitude.
  const shScale = Math.max(0.25, 1 - plane.alt / 420);
  ctx.fillStyle = `rgba(20,40,20,${0.32 * shScale})`;
  ctx.beginPath();
  ctx.ellipse(W / 2 + plane.bank * 60, groundY, 120 * shScale, 20 * shScale, 0, 0, 7);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.bank * 0.5);
  const S = 1.55;
  ctx.scale(S, S);
  // Wings, swept, with orange tips and aileron lines.
  ctx.fillStyle = '#1f7a8c';
  ctx.beginPath();
  ctx.moveTo(-118, 6); ctx.lineTo(-30, -8); ctx.lineTo(30, -8); ctx.lineTo(118, 6);
  ctx.lineTo(112, 20); ctx.lineTo(28, 12); ctx.lineTo(-28, 12); ctx.lineTo(-112, 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f08c2e';
  ctx.fillRect(-118, 4, 16, 14); ctx.fillRect(102, 4, 16, 14);
  ctx.strokeStyle = 'rgba(10,40,50,0.35)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-96, 2); ctx.lineTo(-94, 16); ctx.moveTo(96, 2); ctx.lineTo(94, 16); ctx.stroke();
  // Navigation lights: red left, green right, strobing.
  const strobe = (time % 1.2) < 0.12 ? 1 : 0.45;
  ctx.fillStyle = `rgba(255,60,50,${strobe})`; ctx.beginPath(); ctx.arc(-116, 10, 4, 0, 7); ctx.fill();
  ctx.fillStyle = `rgba(60,255,140,${strobe})`; ctx.beginPath(); ctx.arc(116, 10, 4, 0, 7); ctx.fill();
  // Fuselage.
  ctx.fillStyle = '#ecdcbc';
  ctx.beginPath();
  ctx.moveTo(0, -54);
  ctx.bezierCurveTo(13, -46, 15, -18, 13, 8);
  ctx.bezierCurveTo(12, 30, 7, 44, 0, 48);
  ctx.bezierCurveTo(-7, 44, -12, 30, -13, 8);
  ctx.bezierCurveTo(-15, -18, -13, -46, 0, -54);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1f7a8c'; ctx.fillRect(-13, -6, 26, 5); // cheatline
  // Canopy glass with a dawn glint.
  ctx.fillStyle = '#274b63';
  ctx.beginPath(); ctx.ellipse(0, -26, 8.5, 15, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,230,255,0.85)';
  ctx.beginPath(); ctx.ellipse(-2.5, -31, 3, 6, -0.4, 0, 7); ctx.fill();
  // Open mail bay with sacks still aboard.
  ctx.fillStyle = '#8a6b42'; ctx.fillRect(-9, 6, 18, 20);
  ctx.fillStyle = '#d9b878';
  const sacks = Math.min(4, plane.parcels);
  for (let i = 0; i < sacks; i++) {
    ctx.beginPath(); ctx.ellipse(-4.5 + (i % 2) * 9, 11 + Math.floor(i / 2) * 9, 4.2, 3.6, 0, 0, 7); ctx.fill();
  }
  // Tailplane and fin with the post horn mark.
  ctx.fillStyle = '#1f7a8c';
  ctx.beginPath();
  ctx.moveTo(-34, 40); ctx.lineTo(-6, 34); ctx.lineTo(6, 34); ctx.lineTo(34, 40);
  ctx.lineTo(30, 48); ctx.lineTo(-30, 48); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f08c2e';
  ctx.beginPath(); ctx.moveTo(-3, 46); ctx.lineTo(0, 26); ctx.lineTo(3, 46); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff7e0'; ctx.font = '700 7px system-ui'; ctx.textAlign = 'center';
  ctx.fillText('✉', 0, 43);
  // Prop disc at the nose, blurred by speed.
  ctx.save();
  ctx.translate(0, -56);
  ctx.fillStyle = 'rgba(30,30,34,0.28)';
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 7, 0, 0, 7); ctx.fill();
  ctx.rotate(time * 40);
  ctx.fillStyle = 'rgba(40,40,46,0.55)';
  ctx.fillRect(-28, -1.6, 56, 3.2);
  ctx.restore();
  ctx.fillStyle = '#3a3a40'; ctx.beginPath(); ctx.arc(0, -56, 3.4, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawParcel(ctx, parcel, cam) {
  const p = project(cam, parcel.x, parcel.alt, parcel.z);
  const s = Math.max(2, p.scale * 900);
  ctx.fillStyle = '#d9b878';
  ctx.fillRect(p.x - s * 0.3, p.y - s * 0.24, s * 0.6, s * 0.48);
  ctx.fillStyle = '#f4e8c8';
  ctx.beginPath();
  ctx.moveTo(p.x - s * 0.55, p.y - s * 0.5);
  ctx.quadraticCurveTo(p.x, p.y - s * 0.95, p.x + s * 0.55, p.y - s * 0.5);
  ctx.quadraticCurveTo(p.x, p.y - s * 0.62, p.x - s * 0.55, p.y - s * 0.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,40,0.7)'; ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(p.x - s * 0.5, p.y - s * 0.52); ctx.lineTo(p.x - s * 0.2, p.y - s * 0.24);
  ctx.moveTo(p.x + s * 0.5, p.y - s * 0.52); ctx.lineTo(p.x + s * 0.2, p.y - s * 0.24);
  ctx.stroke();
}

export function drawParticles(ctx, particles) {
  for (const pt of particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.max(0, pt.life);
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
