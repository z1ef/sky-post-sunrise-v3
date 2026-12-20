// hud.js — instruments that look flown, readable at a glance.
// Big altitude / speed / heading readouts up top, an artificial
// horizon with throttle, fuel, hull and boost gauges on the left,
// the mission card on the right, the route strip along the bottom,
// plus the title, pause and debrief screens.

const W = 1280, H = 720;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(8,18,32,0.82)';
  ctx.strokeStyle = 'rgba(140,190,235,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill(); ctx.stroke();
}

function bar(ctx, x, y, w, frac, color, label, value) {
  ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe4f7'; ctx.fillText(label, x, y + 4);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x + 76, y - 7, w, 13, 6); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x + 76, y - 7, Math.max(4, w * Math.max(0, Math.min(1, frac))), 13, 6); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText(value, x + 82 + w, y + 4);
}

export function headingName(deg) {
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return names[Math.round(((deg % 360) / 45)) % 8];
}

export function drawHud(ctx, plane, sortie, world, target, time) {
  // Top centre: the three numbers every pilot scans.
  panel(ctx, W / 2 - 320, 12, 640, 86);
  const cells = [
    ['ALTITUDE', `${Math.round(plane.alt * 3.281)} ft`],
    ['SPEED', `${Math.round(plane.speedKt)} kt`],
    ['HEADING', `${String(Math.round(plane.heading)).padStart(3, '0')}° ${headingName(plane.heading)}`],
  ];
  cells.forEach((c, i) => {
    const cx = W / 2 - 320 + 106 + i * 214;
    ctx.textAlign = 'center';
    ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#9fc6ea';
    ctx.fillText(c[0], cx, 38);
    ctx.font = '800 40px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(c[1], cx, 82);
  });
  // Vertical speed ribbon under the altitude.
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = plane.vspeed >= 0 ? '#8df0a8' : '#ffb08a';
  ctx.fillText(`${plane.vspeed >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(plane.vspeed * 196.85))} fpm`, W / 2 - 214, 116);

  // Mission banner: where to go next, in words.
  if (target) {
    ctx.font = '800 26px system-ui, sans-serif';
    const text = target.text;
    const wdt = ctx.measureText(text).width + 44;
    panel(ctx, W / 2 - wdt / 2, 108, wdt, 46);
    ctx.fillStyle = '#ffd873'; ctx.textAlign = 'center';
    ctx.fillText(text, W / 2, 140);
    // Bearing arrow to the target.
    const rel = ((target.bearing - plane.heading + 540) % 360) - 180;
    ctx.save();
    ctx.translate(W / 2, 182); ctx.rotate(rel * Math.PI / 180);
    ctx.fillStyle = '#ffd873';
    ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(8, 8); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = '700 16px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(`${target.label} · ${Math.round(target.dist)} m`, W / 2, 212);
  }

  // Left: artificial horizon and the gauges.
  panel(ctx, 12, 12, 252, 296);
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd873';
  ctx.fillText(`${plane.frame.name} · INSTRUMENTS`, 24, 36);
  const hx = 138, hy = 112, hr = 52;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-plane.bank * 0.5);
  const pitchPx = plane.pitch * 26;
  ctx.fillStyle = '#4a90d9'; ctx.fillRect(-hr * 1.6, -hr * 1.6 + pitchPx, hr * 3.2, hr * 1.6);
  ctx.fillStyle = '#8a6b42'; ctx.fillRect(-hr * 1.6, pitchPx, hr * 3.2, hr * 1.6);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-hr * 1.6, pitchPx - 1.5, hr * 3.2, 3);
  ctx.restore();
  ctx.strokeStyle = '#cfe4f7'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd873'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hx - 26, hy); ctx.lineTo(hx - 8, hy); ctx.lineTo(hx, hy + 6); ctx.lineTo(hx + 8, hy); ctx.lineTo(hx + 26, hy);
  ctx.stroke();
  ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#9fc6ea';
  ctx.fillText('HORIZON', hx, hy + hr + 18);
  bar(ctx, 24, 196, 108, plane.throttle, '#7ee787', 'THROTTLE', `${Math.round(plane.throttle * 100)}%`);
  bar(ctx, 24, 220, 108, plane.fuel / 100, plane.fuel < 20 ? '#ff6b5e' : '#f2c14e', 'FUEL', `${Math.round(plane.fuel)}`);
  bar(ctx, 24, 244, 108, plane.hull / plane.frame.hull, plane.hull < 30 ? '#ff6b5e' : '#7cc7ff', 'HULL', `${Math.round(plane.hull)}`);
  bar(ctx, 24, 268, 108, plane.boost / 100, plane.heat > 75 ? '#ff6b5e' : '#c99df0', 'BOOST', `${Math.round(plane.boost)}`);

  // Right: mission card — goal, score, combo, the decision numbers.
  panel(ctx, W - 264, 12, 252, 252);
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd873';
  ctx.fillText(sortie.mission.name, W - 252, 36);
  ctx.font = '600 13px system-ui, sans-serif'; ctx.fillStyle = '#cfe4f7';
  wrapText(ctx, sortie.mission.goal, W - 252, 58, 228, 17);
  ctx.font = '800 34px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`${sortie.score}`, W - 252, 124);
  ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = '#9fc6ea';
  ctx.fillText('SCORE', W - 252, 144);
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillStyle = sortie.combo > 1 ? '#8df0a8' : '#cfe4f7';
  ctx.fillText(`COMBO ×${sortie.combo.toFixed(2).replace(/0$/, '')}`, W - 252, 170);
  ctx.font = '600 14px system-ui, sans-serif'; ctx.fillStyle = '#cfe4f7';
  ctx.fillText(`Rings ${sortie.ringsHit}/${world.rings.length}`, W - 252, 196);
  ctx.fillText(`Parcels ${sortie.dropsHit}/${world.drops.length} · ${plane.parcels} aboard`, W - 252, 216);
  ctx.fillText(`Mass ${410 + plane.parcels * 14} kg · drops = climb`, W - 252, 230);
  ctx.fillStyle = sortie.timeLeft < 30 ? '#ff8a7a' : '#ffd873';
  ctx.font = '800 17px system-ui, sans-serif';
  ctx.fillText(`⏱ ${Math.floor(sortie.timeLeft / 60)}:${String(Math.floor(sortie.timeLeft % 60)).padStart(2, '0')} to sunrise`, W - 252, 252);

  // Stall warning, impossible to miss.
  if (plane.stallWarn && !plane.landed) {
    ctx.font = '900 30px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = (time % 0.6) < 0.35 ? '#ff5040' : '#ffd0c8';
    ctx.fillText('⚠ STALL — NOSE DOWN, ADD POWER', W / 2, 250);
  }

  // Score popups from the last events.
  ctx.textAlign = 'center';
  sortie.events.forEach((e, i) => {
    ctx.globalAlpha = Math.max(0, 1 - e.t / 2.6);
    ctx.font = '800 24px system-ui, sans-serif'; ctx.fillStyle = '#8df0a8';
    ctx.fillText(`${e.label} +${e.gained}`, W / 2, 300 + i * 30 - e.t * 14);
  });
  ctx.globalAlpha = 1;

  // Bottom: route strip — where the coast has got to.
  panel(ctx, W / 2 - 330, H - 58, 660, 46);
  ctx.font = '700 12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#9fc6ea';
  ctx.fillText('DAWN COAST RUN', W / 2 - 314, H - 34);
  const progress = Math.max(0, Math.min(1, plane.z / world.runway.z));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(W / 2 - 180, H - 42, 480, 10, 5); ctx.fill();
  ctx.fillStyle = '#ffd873';
  ctx.beginPath(); ctx.roundRect(W / 2 - 180, H - 42, Math.max(6, 480 * progress), 10, 5); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(W / 2 - 180 + 480 * progress, H - 37, 6, 0, 7); ctx.fill();
  ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
  ctx.fillText('⌂ HOME STRIP', W / 2 + 314, H - 34);
  // Controls reminder, small but always there.
  ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(230,242,255,0.85)';
  ctx.fillText('W/S pitch · A/D bank · SHIFT throttle · SPACE drop · B boost · P pause', 14, H - 14);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line, x, yy);
}

export function drawTitle(ctx, sel, time) {
  ctx.fillStyle = 'rgba(6,16,30,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 74px system-ui, sans-serif'; ctx.fillStyle = '#ffd873';
  ctx.fillText('SKYPOST', W / 2, 150);
  ctx.font = '800 30px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('S U N R I S E   R U N', W / 2, 196);
  ctx.font = '600 19px system-ui, sans-serif'; ctx.fillStyle = '#cfe4f7';
  ctx.fillText('Fly the dawn mail over the coast: thread the rings, drop the parcels, beat the sun home.', W / 2, 232);
  const rows = [
    ['MISSION', sel.mission.name],
    ['AIRFRAME', sel.frame.name],
    ['ROUTE SEED', `${sel.seed}`],
  ];
  rows.forEach((r, i) => {
    const y = 300 + i * 54;
    const active = sel.row === i;
    panel(ctx, W / 2 - 260, y - 34, 520, 46);
    ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = active ? '#ffd873' : '#9fc6ea';
    ctx.fillText(active ? '▶ ' + r[0] : '  ' + r[0], W / 2 - 240, y - 4);
    ctx.font = '800 22px system-ui, sans-serif'; ctx.fillStyle = '#ffffff'; ctx.textAlign = 'right';
    ctx.fillText(`‹ ${r[1]} ›`, W / 2 + 240, y - 4);
  });
  ctx.textAlign = 'center';
  ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#cfe4f7';
  ctx.fillText(sel.mission.goal, W / 2, 478);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('↑↓ choose · ←→ change · ENTER take off', W / 2, 520);
  ctx.fillStyle = '#9fc6ea';
  ctx.fillText('W/S pitch · A/D bank · SHIFT/CTRL throttle · SPACE drop parcel · B boost · hold mouse to steer', W / 2, 552);
  ctx.fillText('Every parcel dropped makes her climb: mass is handling. Watch fuel, hull and the sunrise clock.', W / 2, 580);
  if ((time % 1.4) < 1.0) {
    ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#8df0a8';
    ctx.fillText('PRESS ENTER TO FLY', W / 2, 632);
  }
}

export function drawDebrief(ctx, sortie, plane) {
  ctx.fillStyle = 'rgba(6,16,30,0.66)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 320, 130, 640, 440);
  ctx.textAlign = 'center';
  ctx.font = '900 44px system-ui, sans-serif';
  ctx.fillStyle = plane.crashed ? '#ff8a7a' : '#8df0a8';
  ctx.fillText(plane.crashed ? 'DOWN ON THE COAST' : 'SORTIE COMPLETE', W / 2, 200);
  ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = '#cfe4f7';
  wrapTextCenter(ctx, sortie.verdict, W / 2, 240, 560, 24);
  ctx.font = '900 64px system-ui, sans-serif'; ctx.fillStyle = '#ffd873';
  ctx.fillText(`${sortie.score}`, W / 2, 350);
  ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#9fc6ea';
  ctx.fillText('FINAL SCORE', W / 2, 378);
  ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  (sortie.bonusLines || []).forEach((l, i) => ctx.fillText(l, W / 2, 420 + i * 26));
  ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#8df0a8';
  ctx.fillText('ENTER — fly again · ESC — title', W / 2, 540);
}

function wrapTextCenter(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line, cx, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line, cx, yy);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6,16,30,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '900 52px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', W / 2, 330);
  ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#cfe4f7';
  ctx.fillText('P — resume · M — mute · ESC — title', W / 2, 376);
}
