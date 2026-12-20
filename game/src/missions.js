// missions.js — what a sortie asks of the pilot, and what it pays.
// Four mission kinds over the same dawn coast; combos reward clean
// flying, fuel and an intact hull turn the last miles into decisions.

export const MISSIONS = [
  { id: 'rings', name: 'RING RUN', goal: 'Thread every sky ring, then land at home', par: 240 },
  { id: 'post', name: 'PARCEL POST', goal: 'Drop a parcel on each village ring', par: 300 },
  { id: 'storm', name: 'STORM LINE', goal: 'Cross the storm line and bring her home', par: 280 },
  { id: 'dawn', name: 'DAWN DASH', goal: 'Beat the sunrise clock to the runway', par: 200 },
];

export function makeSortie(mission) {
  return {
    mission, score: 0, combo: 1, comboTimer: 0,
    ringsHit: 0, dropsHit: 0, timeLeft: mission.par, elapsed: 0,
    events: [], finished: false, verdict: '',
  };
}

export function addScore(sortie, points, label) {
  const gained = Math.round(points * sortie.combo);
  sortie.score += gained;
  sortie.combo = Math.min(4, sortie.combo + 0.25);
  sortie.comboTimer = 6;
  sortie.events.push({ label, gained, t: 0 });
  return gained;
}

export function tickSortie(sortie, dt) {
  sortie.elapsed += dt;
  sortie.timeLeft = Math.max(0, sortie.mission.par - sortie.elapsed);
  if (sortie.comboTimer > 0) { sortie.comboTimer -= dt; if (sortie.comboTimer <= 0) sortie.combo = 1; }
  for (const e of sortie.events) e.t += dt;
  sortie.events = sortie.events.filter(e => e.t < 2.6);
}

export function finishSortie(sortie, plane, world) {
  sortie.finished = true;
  let bonus = 0;
  const lines = [];
  if (plane.landed) { bonus += 400; lines.push('Home strip landing +400'); }
  bonus += Math.round(plane.fuel * 3); lines.push(`Fuel to spare +${Math.round(plane.fuel * 3)}`);
  bonus += Math.round(plane.hull * 4); lines.push(`Hull intact +${Math.round(plane.hull * 4)}`);
  if (sortie.mission.id === 'rings') lines.push(`Rings ${sortie.ringsHit}/${world.rings.length}`);
  if (sortie.mission.id === 'post') lines.push(`Parcels delivered ${sortie.dropsHit}/${world.drops.length}`);
  if (sortie.mission.id === 'dawn' && plane.landed) { bonus += Math.round(sortie.timeLeft * 5); lines.push(`Beat the sun +${Math.round(sortie.timeLeft * 5)}`); }
  sortie.score += bonus;
  sortie.verdict = plane.crashed ? 'The Skylark came down hard. The coast keeps the mail safe for the next dawn.'
    : plane.landed ? 'Wheels down on the home strip as the sun clears the ridge. Every letter home.'
    : 'The sortie ends over the coast.';
  sortie.bonusLines = lines;
  return sortie;
}
