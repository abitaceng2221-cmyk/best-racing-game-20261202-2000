// Rival drivers. Each one aims at a point on the centre line a little
// ahead of its nose, brakes for the bend it can see coming, and picks a
// slightly different line through every corner. A gentle rubber band
// keeps the field together for the whole race without ever teleporting.
import { pointAt, bendAhead, SAMPLE_COUNT } from './track.js';
import { forwardSpeed, headingError } from './car.js';

export function aiControls(car, race) {
  const speed = forwardSpeed(car);
  const lookahead = 12 + Math.abs(speed) * 0.085;

  // Personal racing line: a fixed offset plus a slow weave, nudged away
  // from any car sitting right in front so rivals overtake instead of
  // queueing politely behind each other.
  let lateral = car.lineOffset + Math.sin(car.progress * 0.021 + car.number * 1.7) * 9;
  let liftOff = 0;
  for (const other of race.cars) {
    if (other === car) continue;
    const gap = other.progress - car.progress;
    if (gap > 0 && gap < 9) {
      const side = Math.sign(other.x - car.x) || 1;
      lateral -= side * 16;
      if (gap < 4.5) liftOff = 0.55;
    }
  }
  lateral = Math.max(-30, Math.min(30, lateral));

  const target = pointAt(car.progress + lookahead, lateral);
  const error = headingError(car, target.x, target.y);
  const steer = Math.max(-1, Math.min(1, error * 2.6));

  // Corner speed from how much the road turns in the next stretch:
  // the harbour straight is flat out, the west hairpin is a crawl.
  const bend = bendAhead(car.progress + 6);
  let targetSpeed = 358 - 205 * Math.min(1, bend / 1.15);
  targetSpeed *= car.skill;

  // Rubber band: a rival far behind the player finds a little pace, a
  // rival far ahead eases off, so the last lap still has company.
  const gapToPlayer = (race.player.progress - car.progress) / SAMPLE_COUNT;
  targetSpeed *= Math.max(0.93, Math.min(1.06, 1 + gapToPlayer * 0.16));

  let throttle;
  if (speed < targetSpeed - 6) throttle = 1 - liftOff;
  else if (speed > targetSpeed + 14) throttle = -0.85;
  else throttle = 0.25;
  if (car.offTrack) throttle = Math.min(throttle, 0.7);

  return { throttle, steer, handbrake: false };
}
