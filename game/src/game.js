// Coral Cay Grand Prix — race direction. Owns the state machine (title,
// countdown, racing, paused, finished), lap timing across the chequered
// line, positions, particles and the frame loop. Driving, rivals,
// drawing and sound live in their own modules.
import {
  SAMPLE_COUNT, TRACK_WIDTH, TOTAL_LAPS, GRID_SLOTS, nearestIndex, angleDelta, SAMPLES,
} from './track.js';
import { createCar, placeCar, stepCar, resolveContact, forwardSpeed, speedKmh, headingError } from './car.js';
import { aiControls } from './ai.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScene } from './render.js';
import { drawHud, formatTime, START_BUTTON, AGAIN_BUTTON, pointInRect } from './hud.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('race');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

const cars = [
  createCar({ name: 'Nia', number: 3, body: '#e63946', trim: '#ffffff', skill: 0.985, lineOffset: -13 }),
  createCar({ name: 'Bruno', number: 11, body: '#f4b41a', trim: '#22303a', skill: 0.965, lineOffset: 11 }),
  createCar({ name: 'You', number: 7, body: '#12b5a5', trim: '#ffd23f', isPlayer: true }),
  createCar({ name: 'Sable', number: 21, body: '#7b5ea7', trim: '#ffd6ff', skill: 0.945, lineOffset: -4 }),
];
const player = cars[2];

const race = {
  state: 'title',
  cars,
  player,
  time: 0,
  raceTime: 0,
  countdownLeft: 0,
  countdownValue: 3,
  lastBeep: 4,
  banner: null,
  skids: [],
  particles: [],
  mouse: input.mouse,
  muted: false,
  frozen: false,
};

function resetRace() {
  cars.forEach((car, i) => {
    const slot = GRID_SLOTS[i];
    placeCar(car, -slot.back, slot.lateral, 0);
    car.lap = 1;
    car.nextLineAt = 0;
    car.lapStart = 0;
    car.lastLap = null;
    car.bestLap = null;
    car.finished = false;
    car.finishTime = null;
    car.offTrack = false;
    car.wrongWay = false;
  });
  race.raceTime = 0;
  race.banner = null;
  race.skids = [];
  race.particles = [];
}

function showBanner(text, seconds = 2.6) {
  race.banner = { text, until: race.time + seconds };
}

function startCountdown() {
  resetRace();
  race.state = 'countdown';
  race.countdownLeft = 3.6;
  race.countdownValue = 3;
  race.lastBeep = 4;
}

function playerControls() {
  const keyboard = input.keyboardControls();
  if (keyboard) return keyboard;
  if (input.mouse.down) {
    // Mouse driving: steer toward the pointer, accelerate while held.
    const error = headingError(player, input.mouse.x, input.mouse.y);
    const distance = Math.hypot(input.mouse.x - player.x, input.mouse.y - player.y);
    return {
      throttle: distance > 46 ? 1 : 0,
      steer: Math.max(-1, Math.min(1, error * 2.4)),
      handbrake: false,
    };
  }
  return { throttle: 0, steer: 0, handbrake: false };
}

function updateProgress(car) {
  const found = nearestIndex(car.x, car.y, car.nearest);
  let delta = found.index - car.nearest;
  if (delta > SAMPLE_COUNT / 2) delta -= SAMPLE_COUNT;
  if (delta < -SAMPLE_COUNT / 2) delta += SAMPLE_COUNT;
  car.nearest = found.index;
  car.progress += delta;
  car.offTrack = found.distance > TRACK_WIDTH / 2 + 4;
  const trackHeading = SAMPLES[found.index].heading;
  car.wrongWay = Math.abs(angleDelta(trackHeading, car.angle)) > 2.25 &&
    Math.abs(forwardSpeed(car)) > 34;
}

function checkLineCrossing(car) {
  while (car.progress >= car.nextLineAt && !car.finished) {
    if (car.nextLineAt === 0) {
      car.lapStart = race.raceTime; // crossing the line starts lap one
    } else {
      const lapTime = race.raceTime - car.lapStart;
      car.lastLap = lapTime;
      const isBest = car.bestLap === null || lapTime < car.bestLap;
      if (isBest) car.bestLap = lapTime;
      car.lapStart = race.raceTime;
      if (car.isPlayer && car.nextLineAt < TOTAL_LAPS * SAMPLE_COUNT) {
        const nextLap = car.nextLineAt / SAMPLE_COUNT + 1;
        showBanner(nextLap === TOTAL_LAPS
          ? `FINAL LAP!  ${formatTime(lapTime)}`
          : `LAP ${nextLap}/${TOTAL_LAPS} — ${formatTime(lapTime)}${isBest ? '  BEST!' : ''}`);
        audio.lapChime(isBest);
      }
    }
    car.nextLineAt += SAMPLE_COUNT;
    car.lap = Math.min(TOTAL_LAPS, Math.floor(car.nextLineAt / SAMPLE_COUNT) + 1);
    if (car.nextLineAt > TOTAL_LAPS * SAMPLE_COUNT) {
      car.finished = true;
      car.finishTime = race.raceTime;
      car.lap = TOTAL_LAPS;
      if (car.isPlayer) {
        race.state = 'finished';
        audio.fanfare();
        burstConfetti(player.x, player.y - 30);
      } else {
        showBanner(`${car.name} finishes — keep going!`);
      }
    }
  }
}

function spawnParticle(x, y, vx, vy, life, size, colour, confetti = false) {
  if (race.particles.length > 420) return;
  race.particles.push({
    x, y, vx, vy, life, maxLife: life, size, colour, confetti,
    spin: Math.random() * 6.28,
  });
}

function burstConfetti(x, y) {
  const colours = ['#ffd23f', '#12b5a5', '#e63946', '#7b5ea7', '#ffffff'];
  for (let i = 0; i < 110; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 40 + Math.random() * 190;
    spawnParticle(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed - 70,
      1.1 + Math.random(), 4, colours[i % colours.length], true);
  }
}

function emitCarEffects(car, dt) {
  const speed = Math.abs(forwardSpeed(car));
  if (car.skid > 52 && speed > 60) {
    const backX = car.x - Math.cos(car.angle) * 15;
    const backY = car.y - Math.sin(car.angle) * 15;
    const px = -Math.sin(car.angle) * 9;
    const py = Math.cos(car.angle) * 9;
    for (const side of [-1, 1]) {
      race.skids.push({
        x1: backX + px * side, y1: backY + py * side,
        x2: backX + px * side - car.vx * dt, y2: backY + py * side - car.vy * dt,
        alpha: 0.36,
      });
    }
    if (race.skids.length > 1100) race.skids.splice(0, race.skids.length - 1100);
  }
  if (car.offTrack && speed > 46 && Math.random() < 0.75) {
    spawnParticle(
      car.x - Math.cos(car.angle) * 18 + (Math.random() - 0.5) * 14,
      car.y - Math.sin(car.angle) * 18 + (Math.random() - 0.5) * 14,
      -car.vx * 0.18, -car.vy * 0.18 - 12,
      0.55 + Math.random() * 0.4, 5 + Math.random() * 6, '#e8cf96',
    );
  }
}

function updateParticles(dt) {
  for (const particle of race.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += (particle.confetti ? 150 : -16) * dt;
    particle.vx *= 1 - dt * 0.7;
    particle.spin += dt * 7;
  }
  race.particles = race.particles.filter((p) => p.life > 0);
}

function updateCountdown(dt) {
  race.countdownLeft -= dt;
  const value = race.countdownLeft > 0.6
    ? Math.ceil(race.countdownLeft - 0.6)
    : 'GO!';
  race.countdownValue = value;
  const beepKey = value === 'GO!' ? 0 : value;
  if (beepKey !== race.lastBeep) {
    race.lastBeep = beepKey;
    audio.countdownBeep(value === 'GO!');
  }
  if (race.countdownLeft <= 0) {
    race.state = 'racing';
    showBanner('GO! GO! GO!', 1.4);
  }
}

function updateRacing(dt) {
  race.raceTime += dt;
  for (const car of cars) {
    const controls = car.isPlayer ? playerControls() : aiControls(car, race);
    stepCar(car, controls, dt);
    updateProgress(car);
    checkLineCrossing(car);
    emitCarEffects(car, dt);
  }
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const touched = resolveContact(cars[i], cars[j]);
      if (touched && (cars[i].isPlayer || cars[j].isPlayer)) audio.thud();
    }
  }
}

function updateFinished(dt) {
  // Rivals keep rolling past the line while the results are up.
  for (const car of cars) {
    if (!car.isPlayer) {
      stepCar(car, aiControls(car, race), dt);
      updateProgress(car);
      checkLineCrossing(car);
    } else {
      stepCar(car, { throttle: 0, steer: 0, handbrake: false }, dt);
      updateProgress(car);
    }
  }
}

input.on('Enter', () => {
  audio.ensure();
  if (race.state === 'title' || race.state === 'finished') startCountdown();
});
input.on('KeyR', () => {
  audio.ensure();
  if (race.state !== 'countdown') startCountdown();
});
input.on('KeyP', togglePause);
input.on('Escape', togglePause);
input.on('KeyM', () => {
  race.muted = audio.toggleMute();
});
input.on('pointerdown', (x, y) => {
  audio.ensure();
  if (race.state === 'title' && pointInRect(x, y, START_BUTTON)) {
    audio.click();
    startCountdown();
  } else if (race.state === 'finished' && pointInRect(x, y, AGAIN_BUTTON)) {
    audio.click();
    startCountdown();
  }
});

function togglePause() {
  if (race.state === 'racing') race.state = 'paused';
  else if (race.state === 'paused') race.state = 'racing';
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

resetRace();
const shotName = new URLSearchParams(window.location.search).get('shot');
if (shotName && applyShot(race, shotName)) race.frozen = true;

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!race.frozen) {
    race.time += dt;
    if (race.state === 'countdown') updateCountdown(dt);
    else if (race.state === 'racing') updateRacing(dt);
    else if (race.state === 'finished') updateFinished(dt);
    if (race.state !== 'paused') updateParticles(dt);
    audio.engine(speedKmh(player), race.state === 'racing' || race.state === 'countdown');
    audio.skid(race.state === 'racing' ? player.skid : 0);
  }
  drawScene(ctx, race);
  drawHud(ctx, race);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
