// Screenshot staging: ?shot=start|race|final|finish freezes the game in a
// genuine race state — cars placed by the same track maths the race uses,
// with real lap counts, clocks and speeds on the HUD — so the maker can
// photograph the game exactly as players see it.
import { SAMPLE_COUNT, pointAt } from './track.js';
import { placeCar } from './car.js';

function setCar(car, progress, lateral, kmh, lap) {
  placeCar(car, progress, lateral, kmh);
  car.lap = lap;
  car.nextLineAt = lap * SAMPLE_COUNT;
  car.finished = false;
  car.finishTime = null;
}

function seedSkids(race, progress, lateral, count) {
  for (const side of [-9, 9]) {
    for (let i = 0; i < count; i++) {
      const a = pointAt(progress - i * 1.6, lateral + side + Math.sin(i * 0.7) * 2.5);
      const b = pointAt(progress - (i + 1) * 1.6, lateral + side + Math.sin((i + 1) * 0.7) * 2.5);
      race.skids.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, alpha: 0.34 - i * 0.012 });
    }
  }
}

function seedDust(race, x, y, count, colour = 'rgba(232,207,150,1)') {
  let seed = 987654321;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < count; i++) {
    race.particles.push({
      x: x + (rand() - 0.5) * 90,
      y: y + (rand() - 0.5) * 46,
      vx: 0, vy: 0,
      life: 0.5 + rand() * 0.5,
      maxLife: 1,
      size: 2.4 + rand() * 4.2,
      colour,
      confetti: false,
      spin: 0,
    });
  }
}

function seedConfetti(race) {
  let seed = 13579;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const colours = ['#ffd23f', '#12b5a5', '#e63946', '#7b5ea7', '#ffffff', '#f4b41a'];
  for (let i = 0; i < 130; i++) {
    race.particles.push({
      x: 430 + rand() * 460,
      y: 470 + rand() * 190,
      vx: 0, vy: 0,
      life: 0.45 + rand() * 0.55,
      maxLife: 1,
      size: 4,
      colour: colours[Math.floor(rand() * colours.length)],
      confetti: true,
      spin: rand() * 6.28,
    });
  }
}

export function applyShot(race, name) {
  const [nia, bruno, player, sable] = race.cars;
  race.time = 31.7;
  race.mouse.x = 640;
  race.mouse.y = 320;

  if (name === 'start') {
    race.state = 'title';
    race.raceTime = 0;
    return true;
  }

  if (name === 'race') {
    // Lap 2 through the lagoon esses, chasing Nia at full chat.
    race.state = 'racing';
    race.raceTime = 27.48;
    setCar(nia, SAMPLE_COUNT + 230, 12, 166, 2);
    setCar(player, SAMPLE_COUNT + 208, -10, 174, 2);
    setCar(bruno, SAMPLE_COUNT + 186, 16, 158, 2);
    setCar(sable, SAMPLE_COUNT + 162, -14, 151, 2);
    player.angle += 0.10;
    player.steerVisual = 0.3;
    player.bestLap = 13.24;
    player.lastLap = 13.61;
    seedSkids(race, SAMPLE_COUNT + 208, -10, 16);
    const p = pointAt(SAMPLE_COUNT + 200, -22);
    seedDust(race, p.x, p.y, 14);
    race.banner = { text: 'LAP 2/3 — chasing Nia!', until: race.time + 99 };
    return true;
  }

  if (name === 'final') {
    // Final lap, side by side with Bruno into the west hairpin.
    race.state = 'racing';
    race.raceTime = 41.72;
    setCar(nia, SAMPLE_COUNT * 2 + 396, -6, 142, 3);
    setCar(player, SAMPLE_COUNT * 2 + 358, 22, 121, 3);
    setCar(bruno, SAMPLE_COUNT * 2 + 349, -18, 126, 3);
    setCar(sable, SAMPLE_COUNT * 2 + 316, 8, 138, 3);
    player.angle -= 0.14;
    player.steerVisual = -0.36;
    player.bestLap = 12.97;
    player.lastLap = 13.35;
    seedSkids(race, SAMPLE_COUNT * 2 + 358, 22, 18);
    const p = pointAt(SAMPLE_COUNT * 2 + 348, 30);
    seedDust(race, p.x, p.y, 18);
    race.banner = { text: 'FINAL LAP — side by side!', until: race.time + 99 };
    return true;
  }

  if (name === 'finish') {
    // Just across the chequered line, results up, confetti in the air.
    race.state = 'finished';
    race.raceTime = 40.84;
    setCar(player, SAMPLE_COUNT * 3 + 16, -7, 188, 3);
    setCar(nia, SAMPLE_COUNT * 3 - 3, 14, 179, 3);
    setCar(bruno, SAMPLE_COUNT * 3 - 15, -16, 171, 3);
    setCar(sable, SAMPLE_COUNT * 3 - 32, 9, 163, 3);
    player.finished = true;
    player.finishTime = 40.84;
    player.bestLap = 12.97;
    player.lastLap = 13.02;
    seedSkids(race, SAMPLE_COUNT * 3 + 16, -7, 12);
    seedConfetti(race);
    race.mouse.x = 640;
    race.mouse.y = 464;
    return true;
  }

  return false;
}
