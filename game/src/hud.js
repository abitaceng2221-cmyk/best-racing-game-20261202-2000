// Heads-up display: lap counter, position, race clock and best lap on the
// left, live standings on the right, and a big speedometer with a digital
// km/h readout in the corner. Panels hug the edges so the road, the cars
// and the finish line stay visible in every screenshot.
import { TOTAL_LAPS, TRACK_LENGTH, SAMPLE_COUNT } from './track.js';
import { speedKmh } from './car.js';

export const START_BUTTON = { x: 535, y: 292, w: 210, h: 56 };
export const AGAIN_BUTTON = { x: 535, y: 438, w: 210, h: 52 };

export function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

export function formatTime(seconds) {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '--:--.--';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(2).padStart(5, '0')}`;
}

function panel(ctx, x, y, w, h, alpha = 0.82) {
  ctx.fillStyle = `rgba(10,32,44,${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, value, x, y, size, colour = '#ffffff', align = 'left', weight = 'bold') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function standingsOf(race) {
  return [...race.cars].sort((a, b) => {
    if (a.finished && b.finished) return a.finishTime - b.finishTime;
    if (a.finished) return -1;
    if (b.finished) return 1;
    return b.progress - a.progress;
  });
}

function drawRacePanel(ctx, race) {
  const player = race.player;
  const position = standingsOf(race).indexOf(player) + 1;
  panel(ctx, 14, 14, 232, 126);
  text(ctx, `LAP ${Math.min(player.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`, 30, 44, 34);
  text(ctx, `POS ${position}/${race.cars.length}`, 30, 82, 24, '#ffd23f');
  text(ctx, `TIME ${formatTime(race.raceTime)}`, 30, 110, 16.5, '#cfe8ef');
  text(ctx, `BEST ${formatTime(player.bestLap)}`, 140, 110, 16.5, '#9fe8c0');
  if (player.lap === TOTAL_LAPS && race.state === 'racing') {
    text(ctx, 'FINAL LAP', 178, 82, 14.5, '#ff8a7a', 'center');
  }
}

function drawStandings(ctx, race) {
  const order = standingsOf(race);
  const leader = order[0];
  panel(ctx, 1052, 14, 214, 132);
  text(ctx, 'STANDINGS', 1068, 34, 15, '#9fd8e8');
  order.forEach((car, i) => {
    const y = 60 + i * 22;
    if (car.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.20)';
      ctx.beginPath();
      ctx.roundRect(1060, y - 10, 198, 20, 6);
      ctx.fill();
    }
    text(ctx, `${i + 1}`, 1070, y, 16, '#ffffff');
    ctx.fillStyle = car.body;
    ctx.beginPath();
    ctx.roundRect(1086, y - 7, 20, 14, 4);
    ctx.fill();
    text(ctx, car.isPlayer ? 'YOU' : car.name, 1114, y, 16);
    let detail;
    if (car.finished) detail = formatTime(car.finishTime);
    else if (i === 0) detail = `LAP ${Math.min(car.lap, TOTAL_LAPS)}`;
    else {
      const gapSeconds = (leader.progress - car.progress) * TRACK_LENGTH / SAMPLE_COUNT / 290;
      detail = `+${gapSeconds.toFixed(1)}s`;
    }
    text(ctx, detail, 1252, y, 14.5, '#cfe8ef', 'right');
  });
}

function drawSpeedometer(ctx, race) {
  const kmh = Math.round(speedKmh(race.player));
  panel(ctx, 1110, 550, 156, 156);
  const cx = 1188;
  const cy = 622;
  const radius = 52;
  const startAngle = Math.PI * 0.78;
  const sweep = Math.PI * 1.44;
  // Dial arc, ticks and needle up to 210 km/h.
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, startAngle + sweep);
  ctx.stroke();
  const fraction = Math.min(1, kmh / 210);
  ctx.strokeStyle = kmh > 170 ? '#ff6b57' : '#ffd23f';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, startAngle, startAngle + sweep * fraction);
  ctx.stroke();
  ctx.fillStyle = '#cfe8ef';
  ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const mark of [0, 70, 140, 210]) {
    const a = startAngle + sweep * (mark / 210);
    ctx.fillText(String(mark), cx + Math.cos(a) * 36, cy + Math.sin(a) * 36);
  }
  const needle = startAngle + sweep * fraction;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * 42, cy + Math.sin(needle) * 42);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${kmh}`, cx, cy + 30, 30);
  text(ctx, 'km/h', cx, cy + 52, 14, '#9fd8e8');
  text(ctx, 'SPEED', cx, 566, 12, '#9fd8e8', 'center');
}

function drawControlsHint(ctx, race) {
  panel(ctx, 14, 652, 318, 54, 0.72);
  text(ctx, 'WASD / arrows drive · SPACE drift', 28, 670, 14.5, '#e8f4f8');
  text(ctx, `Hold mouse to steer · P pause · R restart · M ${race.muted ? 'unmute' : 'mute'}`, 28, 692, 14.5, '#b9d6de');
}

function drawButton(ctx, rect, label, hover) {
  ctx.fillStyle = hover ? '#ffb703' : '#ffd23f';
  ctx.beginPath();
  ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#8a5a00';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  text(ctx, label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, 23, '#17323e', 'center');
}

function drawTitle(ctx, race) {
  panel(ctx, 330, 12, 620, 74, 0.88);
  text(ctx, 'CORAL CAY GRAND PRIX', 640, 40, 36, '#ffffff', 'center');
  text(ctx, '3 laps · 4 cars · one little island circuit', 640, 68, 16.5, '#9fd8e8', 'center');

  panel(ctx, 438, 356, 404, 104, 0.86);
  text(ctx, 'Beat Nia, Bruno and Sable around the lagoon.', 640, 380, 17, '#ffffff', 'center');
  text(ctx, 'Brake early for the west hairpin — sand is slow,', 640, 405, 15.5, '#cfe8ef', 'center');
  text(ctx, 'kerbs are kind, and the finish line decides it all.', 640, 427, 15.5, '#cfe8ef', 'center');
  drawButton(ctx, START_BUTTON, 'START RACE', pointInRect(race.mouse.x, race.mouse.y, START_BUTTON));
  text(ctx, 'or press ENTER', 640, 274, 14.5, '#ffffff', 'center');
}

function drawCountdown(ctx, race) {
  const value = race.countdownValue;
  ctx.fillStyle = 'rgba(10,32,44,0.78)';
  ctx.beginPath();
  ctx.arc(640, 338, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = value === 'GO!' ? '#5ee08a' : '#ffd23f';
  ctx.lineWidth = 6;
  ctx.stroke();
  text(ctx, String(value), 640, 342, value === 'GO!' ? 54 : 76,
    value === 'GO!' ? '#5ee08a' : '#ffffff', 'center');
  text(ctx, 'Get ready…', 640, 438, 19, '#ffffff', 'center');
}

function drawBanner(ctx, race) {
  if (!race.banner || race.time > race.banner.until) return;
  const label = race.banner.text;
  ctx.font = 'bold 25px "Trebuchet MS", Verdana, sans-serif';
  const w = ctx.measureText(label).width + 52;
  panel(ctx, 640 - w / 2, 104, w, 46, 0.88);
  text(ctx, label, 640, 128, 25, '#ffd23f', 'center');
}

function drawResults(ctx, race) {
  const order = standingsOf(race);
  const playerPosition = order.indexOf(race.player) + 1;
  panel(ctx, 430, 196, 420, 320, 0.92);
  const headline = playerPosition === 1 ? 'YOU WIN THE GRAND PRIX!'
    : playerPosition === 2 ? 'SECOND PLACE — SO CLOSE!'
      : playerPosition === 3 ? 'THIRD PLACE ON THE PODIUM'
        : 'FOURTH — THE ISLAND WINS THIS TIME';
  text(ctx, headline, 640, 232, 24, '#ffd23f', 'center');
  text(ctx, `Your best lap: ${formatTime(race.player.bestLap)}`, 640, 262, 16.5, '#cfe8ef', 'center');
  order.forEach((car, i) => {
    const y = 298 + i * 32;
    if (car.isPlayer) {
      ctx.fillStyle = 'rgba(255,210,63,0.20)';
      ctx.beginPath();
      ctx.roundRect(456, y - 14, 368, 28, 8);
      ctx.fill();
    }
    text(ctx, `${i + 1}.`, 478, y, 20);
    ctx.fillStyle = car.body;
    ctx.beginPath();
    ctx.roundRect(512, y - 9, 26, 18, 5);
    ctx.fill();
    text(ctx, car.isPlayer ? 'YOU' : car.name, 552, y, 20);
    const detail = car.finished ? formatTime(car.finishTime)
      : `LAP ${Math.min(car.lap, TOTAL_LAPS)}/${TOTAL_LAPS}`;
    text(ctx, detail, 806, y, 18, '#cfe8ef', 'right');
  });
  drawButton(ctx, AGAIN_BUTTON, 'RACE AGAIN', pointInRect(race.mouse.x, race.mouse.y, AGAIN_BUTTON));
}

export function drawHud(ctx, race) {
  drawRacePanel(ctx, race);
  drawStandings(ctx, race);
  drawSpeedometer(ctx, race);
  drawControlsHint(ctx, race);
  if (race.state === 'title') drawTitle(ctx, race);
  if (race.state === 'countdown') drawCountdown(ctx, race);
  if (race.state === 'finished') drawResults(ctx, race);
  if (race.state === 'paused') {
    panel(ctx, 490, 286, 300, 120, 0.92);
    text(ctx, 'PAUSED', 640, 326, 36, '#ffffff', 'center');
    text(ctx, 'Press P to keep racing', 640, 366, 17, '#cfe8ef', 'center');
  }
  if (race.player.wrongWay && race.state === 'racing') {
    panel(ctx, 520, 104, 240, 48, 0.92);
    text(ctx, 'WRONG WAY!', 640, 129, 27, '#ff8a7a', 'center');
  } else {
    drawBanner(ctx, race);
  }
}
