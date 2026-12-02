// Car physics: a light arcade model with real momentum. Velocity is kept
// as a vector and split into forward and sideways parts every step; grip
// bleeds the sideways part away, so braking late into the hairpin or
// yanking the handbrake produces a readable drift instead of a rail ride.
import { pointAt, angleDelta } from './track.js';

export const KMH_PER_PX = 0.55; // top speed ~355 px/s reads as ~195 km/h

export function createCar({ name, number, body, trim, isPlayer = false, skill = 1, lineOffset = 0 }) {
  return {
    name,
    number,
    body,
    trim,
    isPlayer,
    skill,
    lineOffset,
    x: 0,
    y: 0,
    angle: 0,
    vx: 0,
    vy: 0,
    steerVisual: 0,
    progress: 0,        // unwrapped centre-line samples travelled
    nearest: 0,         // last nearest sample index (search hint)
    offTrack: false,
    skid: 0,            // sideways speed, for marks, dust and sound
    lap: 1,
    lapStart: 0,
    lastLap: null,
    bestLap: null,
    finished: false,
    finishTime: null,
    wrongWay: false,
  };
}

// Park a car on the centre line at a given progress, facing along the
// track, optionally already rolling at a speed in km/h.
export function placeCar(car, progress, lateral = 0, speedKmh = 0) {
  const p = pointAt(progress, lateral);
  car.x = p.x;
  car.y = p.y;
  car.angle = p.heading;
  const v = speedKmh / KMH_PER_PX;
  car.vx = p.tx * v;
  car.vy = p.ty * v;
  car.progress = progress;
  car.nearest = Math.round(progress);
  car.steerVisual = 0;
  car.skid = 0;
}

export function forwardSpeed(car) {
  return car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
}

export function speedKmh(car) {
  return Math.abs(forwardSpeed(car)) * KMH_PER_PX;
}

// controls: { throttle: -1..1, steer: -1..1, handbrake: bool }
export function stepCar(car, controls, dt) {
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  let fwd = car.vx * fx + car.vy * fy;
  let side = -car.vx * fy + car.vy * fx;

  const surfaceDrag = car.offTrack ? 1.55 : 0.16;
  const grip = controls.handbrake ? 2.1 : car.offTrack ? 4.6 : 8.5;

  // Engine, brake and reverse share one pedal axis.
  if (controls.throttle > 0) {
    const headroom = Math.max(0, 1 - fwd / 372);
    fwd += 292 * controls.throttle * headroom * dt;
  } else if (controls.throttle < 0) {
    if (fwd > 12) {
      fwd += 355 * controls.throttle * dt; // braking
    } else {
      fwd = Math.max(-86, fwd + 150 * controls.throttle * dt); // reverse
    }
  }
  if (controls.handbrake) fwd -= fwd * 0.55 * dt;

  // Drag and rolling resistance; sand and grass bite much harder, which is
  // what makes cutting the hairpin a losing idea.
  fwd -= fwd * surfaceDrag * dt;
  fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 7 * dt);
  if (car.offTrack && fwd > 148) fwd = Math.max(148, fwd - 260 * dt);

  // Steering authority grows with speed, then softens at the top end so
  // the harbour straight stays calm and the esses stay busy.
  const speedFactor = Math.min(1, Math.abs(fwd) / 95) *
    (1 - 0.34 * Math.min(1, Math.abs(fwd) / 360));
  const yaw = controls.steer * 2.62 * speedFactor * Math.sign(fwd || 1);
  car.angle += yaw * dt;
  car.steerVisual += (controls.steer * 0.42 - car.steerVisual) * Math.min(1, dt * 12);

  // Grip: sideways velocity decays; what survives is the drift.
  side *= Math.exp(-grip * dt);
  car.skid = Math.abs(side);

  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  car.vx = nfx * fwd - nfy * side;
  car.vy = nfy * fwd + nfx * side;
  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Keep every car on the island canvas.
  car.x = Math.max(24, Math.min(1256, car.x));
  car.y = Math.max(24, Math.min(696, car.y));
}

// Gentle car-to-car contact: overlapping cars push apart and trade a
// little speed, enough to make a side-by-side run through the esses
// feel physical without spinning anyone into the lagoon.
export function resolveContact(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = 30;
  if (dist === 0 || dist >= minDist) return false;
  const push = (minDist - dist) / 2;
  const ux = dx / dist;
  const uy = dy / dist;
  a.x -= ux * push;
  a.y -= uy * push;
  b.x += ux * push;
  b.y += uy * push;
  const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
  if (rel < 0) {
    const impulse = -rel * 0.42;
    a.vx -= ux * impulse;
    a.vy -= uy * impulse;
    b.vx += ux * impulse;
    b.vy += uy * impulse;
  }
  return true;
}

export function headingError(car, targetX, targetY) {
  return angleDelta(car.angle, Math.atan2(targetY - car.y, targetX - car.x));
}
