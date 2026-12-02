// Drawing the island and the race. Everything is canvas shapes: sea,
// sand, grass, the lagoon inside the loop, kerbed asphalt, a chequered
// finish line under a start gantry, grandstand, lighthouse, palms and
// four little grand prix cars told apart by colour and silhouette.
import { SAMPLES, TRACK_WIDTH, pointAt, distanceToTrack, GRID_SLOTS } from './track.js';

const W = 1280;
const H = 720;

// Deterministic scenery: the same island on every load and screenshot.
function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const ISLAND = [
  [96, 128], [300, 62], [620, 50], [948, 62], [1166, 132], [1208, 378],
  [1136, 638], [822, 686], [424, 690], [134, 648], [64, 402],
];

function blobPath(ctx, points, scale = 1) {
  const cx = 640;
  const cy = 368;
  const pts = points.map(([x, y]) => [cx + (x - cx) * scale, cy + (y - cy) * scale]);
  ctx.beginPath();
  const n = pts.length;
  let mx = (pts[0][0] + pts[n - 1][0]) / 2;
  let my = (pts[0][1] + pts[n - 1][1]) / 2;
  ctx.moveTo(mx, my);
  for (let i = 0; i < n; i++) {
    const [x, y] = pts[i];
    const [nx, ny] = pts[(i + 1) % n];
    ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2);
  }
  ctx.closePath();
}

function inLagoon(x, y) {
  const dx = (x - 632) / 292;
  const dy = (y - 366) / 152;
  return dx * dx + dy * dy < 1;
}

const TREES = (() => {
  const rand = seededRandom(20261203);
  const trees = [];
  let guard = 0;
  while (trees.length < 64 && guard++ < 3000) {
    const x = 70 + rand() * 1140;
    const y = 66 + rand() * 590;
    if (distanceToTrack(x, y) < 76) continue;
    if (inLagoon(x, y)) continue;
    if (y > 642 && x > 440 && x < 830) continue; // grandstand lawn
    if (Math.hypot(x - 1175, y - 238) < 58) continue; // lighthouse rocks
    trees.push({ x, y, size: 0.75 + rand() * 0.65, palm: rand() < 0.55, lean: rand() * 6.28 });
  }
  return trees;
})();

const CROWD = (() => {
  const rand = seededRandom(777);
  const colours = ['#f4d35e', '#ee964b', '#faf0ca', '#f95738', '#7bd3ea', '#ffffff'];
  const dots = [];
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 52; i++) {
      dots.push({
        x: 486 + i * 5.9 + rand() * 2.4,
        y: 676 + row * 7.4 + rand() * 2,
        c: colours[Math.floor(rand() * colours.length)],
      });
    }
  }
  return dots;
})();

const WAVES = (() => {
  const rand = seededRandom(4242);
  const waves = [];
  for (let i = 0; i < 46; i++) {
    waves.push({ x: rand() * W, y: rand() * H, r: 12 + rand() * 30, a: rand() * 6.28 });
  }
  return waves;
})();

function centreLinePath(ctx) {
  ctx.beginPath();
  ctx.moveTo(SAMPLES[0].x, SAMPLES[0].y);
  for (let i = 1; i < SAMPLES.length; i++) ctx.lineTo(SAMPLES[i].x, SAMPLES[i].y);
  ctx.closePath();
}

function offsetPath(ctx, lateral) {
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES.length; i += 2) {
    const p = pointAt(i % SAMPLES.length, lateral);
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
}

function drawSeaAndIsland(ctx, time) {
  const sea = ctx.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#0e6e8c');
  sea.addColorStop(0.55, '#0a5a78');
  sea.addColorStop(1, '#07455f');
  ctx.fillStyle = sea;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = 'rgba(190,235,245,0.20)';
  ctx.lineWidth = 2.4;
  for (const wave of WAVES) {
    const drift = Math.sin(time * 0.5 + wave.a) * 4;
    ctx.beginPath();
    ctx.arc(wave.x + drift, wave.y, wave.r, wave.a, wave.a + 1.15);
    ctx.stroke();
  }

  // Sand rim, then grass, with a soft shadow where island meets sea.
  blobPath(ctx, ISLAND, 1.015);
  ctx.fillStyle = 'rgba(4,40,54,0.35)';
  ctx.fill();
  blobPath(ctx, ISLAND, 1);
  ctx.fillStyle = '#ecd29a';
  ctx.fill();
  blobPath(ctx, ISLAND, 0.955);
  const grass = ctx.createRadialGradient(640, 350, 120, 640, 370, 720);
  grass.addColorStop(0, '#69b455');
  grass.addColorStop(1, '#3f8f43');
  ctx.fillStyle = grass;
  ctx.fill();

  // The lagoon inside the loop, with its own tiny palm islet.
  ctx.save();
  ctx.translate(632, 366);
  ctx.rotate(-0.06);
  ctx.beginPath();
  ctx.ellipse(0, 0, 292, 152, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#e8cf96';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, 0, 276, 138, 0, 0, Math.PI * 2);
  const lagoon = ctx.createRadialGradient(-60, -40, 40, 0, 0, 300);
  lagoon.addColorStop(0, '#3ec6c6');
  lagoon.addColorStop(1, '#12809e');
  ctx.fillStyle = lagoon;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.ellipse(-150 + i * 74, -58 + (i % 3) * 52, 30, 9, 0.2, 0.3, 2.4);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(96, 34, 52, 26, 0.15, 0, Math.PI * 2);
  ctx.fillStyle = '#ecd29a';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(96, 32, 40, 19, 0.15, 0, Math.PI * 2);
  ctx.fillStyle = '#5cab4e';
  ctx.fill();
  ctx.restore();
  drawPalm(ctx, 724, 392, 1.05, 0.7);
  drawPalm(ctx, 756, 408, 0.8, 2.4);
}

function drawTrack(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  centreLinePath(ctx);
  ctx.strokeStyle = 'rgba(90,70,35,0.35)';
  ctx.lineWidth = TRACK_WIDTH + 30;
  ctx.stroke();

  // Red and white kerbs: a white band with a dashed red band over it.
  centreLinePath(ctx);
  ctx.strokeStyle = '#f5f2ea';
  ctx.lineWidth = TRACK_WIDTH + 18;
  ctx.stroke();
  centreLinePath(ctx);
  ctx.strokeStyle = '#d63a2f';
  ctx.lineWidth = TRACK_WIDTH + 18;
  ctx.setLineDash([30, 30]);
  ctx.lineDashOffset = 15;
  ctx.stroke();
  ctx.setLineDash([]);

  centreLinePath(ctx);
  ctx.strokeStyle = '#3b4048';
  ctx.lineWidth = TRACK_WIDTH;
  ctx.stroke();
  centreLinePath(ctx);
  ctx.strokeStyle = '#454c56';
  ctx.lineWidth = TRACK_WIDTH - 22;
  ctx.stroke();

  // Painted edge lines and a faint dashed centre line.
  for (const side of [-1, 1]) {
    offsetPath(ctx, side * (TRACK_WIDTH / 2 - 5));
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  centreLinePath(ctx);
  ctx.strokeStyle = 'rgba(255,255,255,0.30)';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 24]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Direction chevrons so the way round is never in doubt.
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  for (const at of [64, 150, 238, 330, 408]) {
    const p = pointAt(at, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.heading);
    ctx.beginPath();
    ctx.moveTo(16, 0);
    ctx.lineTo(-8, -15);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-8, 15);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawFinishLine(ctx);
  drawGridSlots(ctx);
}

function drawFinishLine(ctx) {
  const p = pointAt(0, 0);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.heading);
  const cols = 8;
  const rows = 3;
  const cellW = TRACK_WIDTH / cols;
  const cellH = 9;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#15181d' : '#ffffff';
      ctx.fillRect(-cellH * rows / 2 + r * cellH, -TRACK_WIDTH / 2 + c * cellW, cellH, cellW);
    }
  }
  ctx.restore();
}

function drawGridSlots(ctx) {
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  for (const slot of GRID_SLOTS) {
    const p = pointAt(-slot.back, slot.lateral);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.heading);
    ctx.strokeRect(-26, -16, 52, 32);
    ctx.restore();
  }
}

function drawPalm(ctx, x, y, size, lean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = 'rgba(30,70,30,0.25)';
  ctx.beginPath();
  ctx.ellipse(5, 6, 17, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6238';
  ctx.lineWidth = 4.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 4);
  ctx.quadraticCurveTo(Math.cos(lean) * 5, -6, Math.cos(lean) * 9, -13);
  ctx.stroke();
  const topX = Math.cos(lean) * 9;
  const topY = -13;
  ctx.strokeStyle = '#2e8b3f';
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + lean;
    ctx.beginPath();
    ctx.moveTo(topX, topY);
    ctx.quadraticCurveTo(
      topX + Math.cos(a) * 13, topY + Math.sin(a) * 9 - 5,
      topX + Math.cos(a) * 21, topY + Math.sin(a) * 15 + 3,
    );
    ctx.stroke();
  }
  ctx.fillStyle = '#6d4c26';
  ctx.beginPath();
  ctx.arc(topX - 3, topY + 2, 3, 0, Math.PI * 2);
  ctx.arc(topX + 3, topY + 3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRoundTree(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.fillStyle = 'rgba(30,70,30,0.25)';
  ctx.beginPath();
  ctx.ellipse(5, 7, 17, 7, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a552e';
  ctx.fillRect(-2.4, -2, 4.8, 10);
  for (const [dx, dy, r, colour] of [
    [-9, -8, 12, '#2f7d38'], [9, -9, 13, '#379244'],
    [0, -17, 14, '#43a34e'], [-3, -6, 11, '#4cae57'],
  ]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(dx, dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGrandstand(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(30,50,40,0.30)';
  ctx.fillRect(474, 660, 330, 50);
  ctx.fillStyle = '#274b5c';
  ctx.fillRect(470, 656, 330, 50);
  ctx.fillStyle = '#35657c';
  ctx.fillRect(470, 656, 330, 12);
  for (const dot of CROWD) {
    ctx.fillStyle = dot.c;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('C O R A L   C A Y   G R A N D S T A N D', 635, 666);
  ctx.restore();
}

function drawLighthouse(ctx, time) {
  const x = 1175;
  const y = 238;
  ctx.save();
  // Rotating beam over the sea.
  const beam = time * 0.55;
  const grad = ctx.createRadialGradient(x, y - 52, 4, x, y - 52, 150);
  grad.addColorStop(0, 'rgba(255,244,170,0.40)');
  grad.addColorStop(1, 'rgba(255,244,170,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y - 52);
  ctx.arc(x, y - 52, 150, beam - 0.16, beam + 0.16);
  ctx.closePath();
  ctx.fill();
  // Rocks and striped tower.
  ctx.fillStyle = '#6e7a80';
  for (const [dx, dy, r] of [[-22, 12, 17], [4, 16, 20], [26, 10, 14]]) {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f4f1e8' : '#d63a2f';
    const topW = 11 + i * 2.2;
    const botW = 13.2 + i * 2.2;
    const topY = y - 44 + i * 14;
    ctx.beginPath();
    ctx.moveTo(x - topW, topY);
    ctx.lineTo(x + topW, topY);
    ctx.lineTo(x + botW, topY + 14);
    ctx.lineTo(x - botW, topY + 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#22303a';
  ctx.fillRect(x - 9, y - 58, 18, 14);
  ctx.fillStyle = '#ffe98a';
  ctx.fillRect(x - 5, y - 55, 10, 8);
  ctx.fillStyle = '#22303a';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 58);
  ctx.lineTo(x, y - 70);
  ctx.lineTo(x + 12, y - 58);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBoats(ctx, time) {
  const bob = Math.sin(time * 1.3) * 2.4;
  ctx.save();
  ctx.translate(74, 66 + bob);
  ctx.rotate(0.5);
  ctx.fillStyle = '#8a4b2a';
  ctx.beginPath();
  ctx.moveTo(-24, 0);
  ctx.lineTo(26, 0);
  ctx.lineTo(16, 11);
  ctx.lineTo(-15, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(0, -34);
  ctx.lineTo(19, -2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f4d35e';
  ctx.beginPath();
  ctx.moveTo(-2, -2);
  ctx.lineTo(-2, -27);
  ctx.lineTo(-15, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(1222, 640 - bob);
  ctx.rotate(-0.7);
  ctx.fillStyle = '#b23a48';
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(20, 0);
  ctx.lineTo(12, 9);
  ctx.lineTo(-11, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(0, -25);
  ctx.lineTo(14, -2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  for (const [x, y] of [[40, 330], [1246, 300], [640, 24], [300, 700]]) {
    ctx.fillStyle = '#d63a2f';
    ctx.beginPath();
    ctx.arc(x, y + Math.sin(time * 1.6 + x) * 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 6, y - 2 + Math.sin(time * 1.6 + x) * 2, 12, 4);
  }
}

function drawTyreStacks(ctx) {
  // Stacks guarding the outside of the fast corners.
  for (const [at, lateral] of [[96, -71], [150, -71], [196, 71], [286, -71], [352, 71], [414, -71]]) {
    const p = pointAt(at, lateral);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#22262c' : '#e8e4da';
      ctx.beginPath();
      ctx.arc(p.x + (i - 1) * 13, p.y + (i % 2) * 6, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#565e68';
      ctx.beginPath();
      ctx.arc(p.x + (i - 1) * 13, p.y + (i % 2) * 6, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawCar(ctx, car, time) {
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  // Shadow.
  ctx.fillStyle = 'rgba(10,25,20,0.35)';
  ctx.beginPath();
  ctx.ellipse(3, 6, 25, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wheels; the fronts visibly turn with the steering.
  ctx.fillStyle = '#14171c';
  for (const [wx, wy, front] of [[14, -12.5, 1], [14, 12.5, 1], [-15, -12.5, 0], [-15, 12.5, 0]]) {
    ctx.save();
    ctx.translate(wx, wy);
    if (front) ctx.rotate(car.steerVisual);
    ctx.beginPath();
    ctx.roundRect(-6.5, -3.6, 13, 7.2, 3);
    ctx.fill();
    ctx.fillStyle = '#9aa4ae';
    ctx.beginPath();
    ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#14171c';
    ctx.restore();
  }

  // Body: tapered nose, wide rear haunches, shape varies by car number.
  const wingSpan = 17 + (car.number % 3) * 2.5;
  ctx.fillStyle = car.trim;
  ctx.beginPath();
  ctx.roundRect(-25, -wingSpan, 7, wingSpan * 2, 2.5); // rear wing
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(19, -15, 6, 30, 2.5); // front wing
  ctx.fill();

  ctx.fillStyle = car.body;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.quadraticCurveTo(23, -7, 13, -9.5);
  ctx.lineTo(-4, -11.5);
  ctx.quadraticCurveTo(-19, -12.5, -21, -7);
  ctx.lineTo(-21, 7);
  ctx.quadraticCurveTo(-19, 12.5, -4, 11.5);
  ctx.lineTo(13, 9.5);
  ctx.quadraticCurveTo(23, 7, 24, 0);
  ctx.closePath();
  ctx.fill();
  if (car.isPlayer) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }

  // Centre stripe, cockpit, helmet and number roundel.
  ctx.fillStyle = car.trim;
  ctx.fillRect(-20, -2.6, 42, 5.2);
  ctx.fillStyle = '#1d2733';
  ctx.beginPath();
  ctx.ellipse(-3, 0, 9.5, 6.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c14e';
  ctx.beginPath();
  ctx.arc(-4.5, 0, 4.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(11.5, 0, 5.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d2733';
  ctx.font = 'bold 9px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(car.number), 11.5, 0.5);

  // Headlights.
  ctx.fillStyle = '#fff3b0';
  ctx.beginPath();
  ctx.arc(21.5, -6, 2, 0, Math.PI * 2);
  ctx.arc(21.5, 6, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Name label above every car; a bouncing marker singles out the player.
  ctx.save();
  ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
  const label = car.isPlayer ? 'YOU' : car.name.toUpperCase();
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = car.isPlayer ? 'rgba(6,90,110,0.88)' : 'rgba(18,28,36,0.72)';
  ctx.beginPath();
  ctx.roundRect(car.x - w / 2, car.y - 40, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, car.x, car.y - 31.5);
  if (car.isPlayer) {
    const bounce = Math.sin(time * 5) * 2.5;
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(car.x, car.y - 22 + bounce);
    ctx.lineTo(car.x - 6, car.y - 31 + bounce);
    ctx.lineTo(car.x + 6, car.y - 31 + bounce);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawGantry(ctx) {
  // Just past the line, so the chequered strip itself stays visible.
  const p = pointAt(6, 0);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.heading);
  ctx.fillStyle = '#22303a';
  ctx.fillRect(-4, -TRACK_WIDTH / 2 - 17, 8, 12);
  ctx.fillRect(-4, TRACK_WIDTH / 2 + 5, 8, 12);
  ctx.fillStyle = '#0b6e7e';
  ctx.beginPath();
  ctx.roundRect(-13, -TRACK_WIDTH / 2 - 8, 26, TRACK_WIDTH + 16, 5);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.save();
  ctx.rotate(Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CORAL CAY GP', 0, 1);
  ctx.restore();
  ctx.restore();
}

export function drawScene(ctx, race) {
  drawSeaAndIsland(ctx, race.time);
  drawTrack(ctx);

  // Skid marks laid down by drifting cars.
  ctx.lineCap = 'round';
  for (const mark of race.skids) {
    ctx.strokeStyle = `rgba(18,20,24,${mark.alpha})`;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(mark.x1, mark.y1);
    ctx.lineTo(mark.x2, mark.y2);
    ctx.stroke();
  }

  drawTyreStacks(ctx);
  for (const tree of TREES) {
    if (tree.palm) drawPalm(ctx, tree.x, tree.y, tree.size, tree.lean);
    else drawRoundTree(ctx, tree.x, tree.y, tree.size);
  }
  drawGrandstand(ctx);
  drawLighthouse(ctx, race.time);
  drawBoats(ctx, race.time);

  // Dust, spray and confetti particles.
  for (const particle of race.particles) {
    const fade = Math.max(0, particle.life / particle.maxLife);
    ctx.globalAlpha = fade * 0.85;
    ctx.fillStyle = particle.colour;
    if (particle.confetti) {
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.spin);
      ctx.fillRect(-3.4, -1.8, 6.8, 3.6);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(particle.x, particle.y, particle.size * (1.6 - fade * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  const sorted = [...race.cars].sort((a, b) => a.y - b.y);
  for (const car of sorted) drawCar(ctx, car, race.time);
  drawGantry(ctx);
}
