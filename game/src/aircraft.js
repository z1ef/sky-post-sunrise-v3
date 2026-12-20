// aircraft.js — the flight model for the dawn mail plane "Skylark".
// Throttle, pitch and bank feed speed, climb and turn; every parcel
// aboard is mass, so the plane you fly changes as the mail goes out.

export const AIRFRAMES = [
  { id: 'skylark', name: 'SKYLARK', topKt: 128, climb: 7.2, turn: 62, stallKt: 42, hull: 100 },
  { id: 'heron', name: 'HERON', topKt: 112, climb: 9.0, turn: 48, stallKt: 36, hull: 120 },
  { id: 'kestrel', name: 'KESTREL', topKt: 148, climb: 6.0, turn: 84, stallKt: 50, hull: 85 },
];

export function makePlane(frame) {
  return {
    frame,
    x: 0, z: 0, alt: 120,           // metres across / along / above ground
    speedKt: 78, vspeed: 0,         // knots, metres per second climb
    heading: 352, bank: 0, pitch: 0,
    throttle: 0.62, fuel: 100, hull: frame.hull,
    parcels: 8, boost: 100, heat: 0,
    landed: false, crashed: false, stallWarn: false,
  };
}

export function massKg(plane) {
  return 410 + plane.parcels * 14;
}

export function stepPlane(plane, input, dt, env) {
  const f = plane.frame;
  const massFactor = 410 / massKg(plane); // lighter climbs and turns keener
  if (input.throttleUp) plane.throttle = Math.min(1, plane.throttle + dt * 0.55);
  if (input.throttleDown) plane.throttle = Math.max(0, plane.throttle - dt * 0.55);
  const boosting = input.boost && plane.boost > 1 && plane.heat < 100;
  if (boosting) { plane.boost = Math.max(0, plane.boost - dt * 16); plane.heat = Math.min(100, plane.heat + dt * 22); }
  else { plane.boost = Math.min(100, plane.boost + dt * 4); plane.heat = Math.max(0, plane.heat - dt * 9); }

  const targetSpeed = f.topKt * plane.throttle * (boosting ? 1.22 : 1);
  plane.speedKt += (targetSpeed - plane.speedKt) * Math.min(1, dt * 0.7);
  plane.speedKt -= plane.pitch * dt * 9; // climbing bleeds speed

  const pitchTarget = (input.pitchUp ? 1 : 0) - (input.pitchDown ? 1 : 0) + (input.mousePitch || 0);
  const bankTarget = ((input.bankRight ? 1 : 0) - (input.bankLeft ? 1 : 0) + (input.mouseBank || 0)) * 0.9;
  plane.pitch += (pitchTarget - plane.pitch) * Math.min(1, dt * 3.2);
  plane.bank += (bankTarget - plane.bank) * Math.min(1, dt * 3.6);

  const speedMs = plane.speedKt * 0.514;
  plane.stallWarn = plane.speedKt < f.stallKt + 8;
  const lift = plane.speedKt < f.stallKt ? 0.35 : 1;
  plane.vspeed = plane.pitch * f.climb * massFactor * lift + (plane.speedKt < f.stallKt ? -4.5 : 0);
  plane.vspeed += (env.windLift || 0);

  plane.heading = (plane.heading + plane.bank * f.turn * massFactor * dt * (speedMs / 40) + 360) % 360;
  const turnDrift = Math.sin((plane.heading - 352) * Math.PI / 180) * speedMs;
  plane.x += (plane.bank * speedMs * 0.62 + turnDrift * 0.25) * dt;
  plane.x = Math.max(-640, Math.min(640, plane.x));
  plane.z += speedMs * dt;
  plane.alt += plane.vspeed * dt;

  plane.fuel = Math.max(0, plane.fuel - dt * (0.35 + plane.throttle * 0.85 + (boosting ? 1.4 : 0)));
  if (plane.fuel <= 0) plane.throttle = 0;

  // Storm cells shake the frame and chew the hull.
  if (env.inStorm) {
    plane.hull -= dt * 3.2 * env.inStorm;
    plane.bank += Math.sin(env.time * 31) * dt * 0.9 * env.inStorm;
    plane.alt += Math.sin(env.time * 23) * dt * 6 * env.inStorm;
  }
  plane.hull = Math.max(0, plane.hull);

  // Ground contact: gentle on the strip is a landing, else a crash.
  const agl = plane.alt - (env.ground || 0);
  if (agl <= 0) {
    plane.alt = env.ground || 0;
    const onRunway = env.onRunway && Math.abs(plane.x - env.runwayX) < 55;
    const gentle = plane.vspeed > -3.2 && plane.speedKt < 92;
    if (onRunway && gentle) plane.landed = true;
    else if (onRunway) plane.crashed = true;
    else if (plane.speedKt < 55 && plane.vspeed > -2.4) plane.landed = true; // forced landing, rough but alive
    else plane.crashed = true;
  }
  if (plane.hull <= 0) plane.crashed = true;
  return plane;
}
