// Senja Cup — everything the eye sees, drawn on one canvas.
// One job: turn the world state into a picture. No game logic lives here.
import { BALL, COLORS, PITCH, PLAYER, TEAMS } from './config.js';
import { clockText, resultText } from './world.js';

const VIEW_W = 1280;
const VIEW_H = 720;
const SCALE_X = VIEW_W / PITCH.width;
const SCALE_Y = VIEW_H / PITCH.height;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// The crowd dots never move seats: compute their colours once, then only
// their bounce changes with the excitement level.
let crowdDots = null;
function getCrowdDots() {
  if (crowdDots) return crowdDots;
  crowdDots = [];
  for (const band of [0, 1]) {
    const y0 = band === 0 ? 8 : VIEW_H - 52;
    const y1 = band === 0 ? 52 : VIEW_H - 8;
    for (let x = 6; x < VIEW_W; x += 13) {
      for (let y = y0 + 8; y < y1 - 4; y += 12) {
        const seed = x * 7 + y * 13;
        crowdDots.push({
          x: x + ((seed % 5) - 2),
          y,
          seed,
          color: `hsl(${(seed * 37) % 360} 70% ${58 + (seed % 3) * 8}%)`,
        });
      }
    }
  }
  return crowdDots;
}

let skyGradient = null;

function drawCrowd(ctx, world, time) {
  const excitement = world.crowd;
  // Two stands: a back row of tiny fans above and below the pitch.
  for (const band of [
    { y0: 8, y1: 52 },
    { y0: VIEW_H - 52, y1: VIEW_H - 8 },
  ]) {
    const grad = ctx.createLinearGradient(0, band.y0, 0, band.y1);
    grad.addColorStop(0, COLORS.standBack);
    grad.addColorStop(1, COLORS.standFront);
    ctx.fillStyle = grad;
    ctx.fillRect(0, band.y0, VIEW_W, band.y1 - band.y0);
  }
  for (const dot of getCrowdDots()) {
    const bounce = Math.sin(time * (6 + excitement * 8) + dot.seed) * excitement * 5;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y + bounce, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Floodlight glow in the sunset sky corners.
  for (const x of [70, VIEW_W - 70]) {
    const glow = ctx.createRadialGradient(x, 26, 4, x, 26, 90);
    glow.addColorStop(0, 'rgba(255,244,200,0.9)');
    glow.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 90, 0, 180, 110);
  }
}

function drawPitch(ctx) {
  const m = PITCH.margin;
  const x0 = m * SCALE_X;
  const y0 = m * SCALE_Y;
  const w = (PITCH.width - m * 2) * SCALE_X;
  const h = (PITCH.height - m * 2) * SCALE_Y;
  // Mowing stripes.
  const stripes = 10;
  for (let i = 0; i < stripes; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
    ctx.fillRect(x0 + (w / stripes) * i, y0, w / stripes + 1, h);
  }
  ctx.strokeStyle = COLORS.chalk;
  ctx.lineWidth = 3;
  ctx.strokeRect(x0, y0, w, h);
  // Halfway line and centre circle + spot.
  ctx.beginPath();
  ctx.moveTo(x0 + w / 2, y0);
  ctx.lineTo(x0 + w / 2, y0 + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x0 + w / 2, y0 + h / 2, PITCH.centerRadius * SCALE_X, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.chalk;
  ctx.beginPath();
  ctx.arc(x0 + w / 2, y0 + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes and six-yard boxes, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x0 : x0 + w - PITCH.boxWidth * SCALE_X;
    const by = y0 + (h - PITCH.boxHeight * SCALE_Y) / 2;
    ctx.strokeRect(bx, by, PITCH.boxWidth * SCALE_X, PITCH.boxHeight * SCALE_Y);
    const sx = side === 0 ? x0 : x0 + w - 52 * SCALE_X;
    const sy = y0 + (h - 150 * SCALE_Y) / 2;
    ctx.strokeRect(sx, sy, 52 * SCALE_X, 150 * SCALE_Y);
    const px = side === 0 ? x0 + 84 * SCALE_X : x0 + w - 84 * SCALE_X;
    ctx.beginPath();
    ctx.arc(px, y0 + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Goals: white posts and a net.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x0 - PITCH.goalDepth * SCALE_X : x0 + w;
    const gy = y0 + (h - PITCH.goalWidth * SCALE_Y) / 2;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, gy, PITCH.goalDepth * SCALE_X, PITCH.goalWidth * SCALE_Y);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, gy, PITCH.goalDepth * SCALE_X, PITCH.goalWidth * SCALE_Y);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(gx + (PITCH.goalDepth * SCALE_X * i) / 4, gy);
      ctx.lineTo(gx + (PITCH.goalDepth * SCALE_X * i) / 4, gy + PITCH.goalWidth * SCALE_Y);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, world, player, time, isControlled) {
  const x = player.x * SCALE_X;
  const y = player.y * SCALE_Y;
  const r = PLAYER.radius * SCALE_X;
  const team = TEAMS[player.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(x + 3, y + r * 0.75, r * 0.95, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring + name tag.
  if (isControlled) {
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x, y, r + 6 + Math.sin(time * 5) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('KAMU', x, y - r - 14);
  }
  // Body: shirt circle, head, facing tick.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.skin;
  ctx.beginPath();
  ctx.arc(x + player.faceX * 3, y - r * 0.45, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${Math.round(r)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.number), x, y + r * 0.28);
  ctx.textBaseline = 'alphabetic';
  // Sprint puff.
  if (player.sprinting) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(x - player.faceX * r, y - player.faceY * r, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  const x = b.x * SCALE_X;
  const y = b.y * SCALE_Y;
  const lift = b.z * BALL.liftScale * SCALE_Y;
  const r = BALL.radius * SCALE_X;
  // Shadow stays on the grass; the ball rises above it.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + r * 0.7, r * 0.9, r * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  // Motion trail.
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 260) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - (b.vx / speed) * 26, y - lift - (b.vy / speed) * 26);
    ctx.lineTo(x, y - lift);
    ctx.stroke();
  }
  // The ball: white with black patches, readable at speed.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y - lift, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - lift - r * 0.2, r * 0.28, 0, Math.PI * 2);
  ctx.arc(x + r * 0.35, y - lift + r * 0.3, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function drawScoreboard(ctx, world) {
  const w = 560;
  const h = 56;
  const x = (VIEW_W - w) / 2;
  const y = 64;
  ctx.fillStyle = 'rgba(10,10,30,0.82)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('GARUDA SENJA', x + 128, y + h / 2);
  ctx.fillText('ELANG BIRU', x + w - 128, y + h / 2);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 32px system-ui, sans-serif';
  ctx.fillText(`${world.score.home}  :  ${world.score.away}`, x + w / 2, y + h / 2 + 1);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(clockText(world), x + w / 2, y + h + 20);
  ctx.textBaseline = 'alphabetic';
  // Stamina bar under the controlled player tag.
  const me = world.players[world.controlledIndex];
  if (me && world.phase === 'play') {
    const bw = 180;
    const bx = (VIEW_W - bw) / 2;
    const by = y + h + 34;
    ctx.fillStyle = 'rgba(10,10,30,0.7)';
    roundRect(ctx, bx - 8, by - 4, bw + 16, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#2b2b4a';
    roundRect(ctx, bx, by, bw, 12, 6);
    ctx.fill();
    ctx.fillStyle = me.stamina > PLAYER.tiredBelow ? '#37d67a' : '#ff5d5d';
    if (me.stamina > 0) {
      roundRect(ctx, bx, by, (bw * me.stamina) / PLAYER.staminaMax, 12, 6);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('STAMINA — SHIFT untuk sprint', bx + bw / 2, by + 28);
  }
}

function drawBanner(ctx, world) {
  if (!world.banner) return;
  const cx = VIEW_W / 2;
  const cy = VIEW_H / 2 - 40;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.03);
  ctx.fillStyle = 'rgba(10,10,30,0.85)';
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  roundRect(ctx, -260, -58, 520, 116, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 56px system-ui, sans-serif';
  ctx.fillText(world.banner.text, 0, 6);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(world.banner.sub, 0, 40);
  ctx.restore();
}

function drawCharge(ctx, world) {
  if (!world.charging) return;
  const me = world.players[world.controlledIndex];
  const x = me.x * SCALE_X;
  const y = me.y * SCALE_Y - 42;
  ctx.fillStyle = 'rgba(10,10,30,0.8)';
  roundRect(ctx, x - 45, y, 90, 12, 6);
  ctx.fill();
  ctx.fillStyle = world.charge > 0.66 ? '#ff5d5d' : '#ffd23f';
  roundRect(ctx, x - 45, y, 90 * world.charge, 12, 6);
  ctx.fill();
}

function drawTitle(ctx, world, time) {
  ctx.fillStyle = 'rgba(16,8,40,0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.fillText('SENJA CUP', VIEW_W / 2, 240);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText('Garuda Senja  vs  Elang Biru', VIEW_W / 2, 292);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('Sepak bola 5 lawan 5 di bawah lampu stadion senja.', VIEW_W / 2, 340);
  ctx.fillText('Gerak: WASD / panah   •   Umpan: X   •   Tembak: tahan SPASI, lepas untuk menendang', VIEW_W / 2, 372);
  ctx.fillText('Sprint: SHIFT (pakai stamina)   •   Jeda: P   •   Ulang: R   •   Suara: M', VIEW_W / 2, 400);
  const pulse = 0.65 + Math.sin(time * 4) * 0.35;
  ctx.fillStyle = `rgba(255,210,63,${pulse})`;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Tekan ENTER untuk kick-off', VIEW_W / 2, 470);
}

function drawCountdown(ctx, world) {
  const n = Math.max(1, Math.ceil(world.countdown));
  ctx.fillStyle = 'rgba(16,8,40,0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 120px system-ui, sans-serif';
  ctx.fillText(String(n), VIEW_W / 2, VIEW_H / 2 + 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Siap…', VIEW_W / 2, VIEW_H / 2 + 100);
}

function drawFullTime(ctx, world) {
  ctx.fillStyle = 'rgba(16,8,40,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('FULL-TIME', VIEW_W / 2, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px system-ui, sans-serif';
  ctx.fillText(`${world.score.home}  :  ${world.score.away}`, VIEW_W / 2, 320);
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(resultText(world), VIEW_W / 2, 372);
  ctx.font = '20px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9c9';
  ctx.fillText('Tekan R untuk main lagi, atau ENTER untuk kick-off ulang.', VIEW_W / 2, 430);
}

export function drawWorld(ctx, world, time) {
  if (!skyGradient) {
    skyGradient = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    skyGradient.addColorStop(0, COLORS.skyTop);
    skyGradient.addColorStop(0.55, '#b13a6b');
    skyGradient.addColorStop(1, COLORS.skyBottom);
  }
  ctx.fillStyle = skyGradient;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // A low sun over the stands.
  const sun = ctx.createRadialGradient(VIEW_W / 2, 60, 6, VIEW_W / 2, 60, 130);
  sun.addColorStop(0, 'rgba(255,236,180,0.95)');
  sun.addColorStop(0.4, 'rgba(255,170,90,0.55)');
  sun.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(VIEW_W / 2 - 140, 0, 280, 190);
  drawCrowd(ctx, world, time);
  drawPitch(ctx);
  // Players, sorted so lower ones draw on top.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    drawPlayer(ctx, world, p, time, world.players[world.controlledIndex] === p && world.phase === 'play');
  }
  drawBall(ctx, world);
  // Confetti.
  for (const c of world.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x * SCALE_X - c.size / 2, c.y * SCALE_Y - c.size / 2, c.size, c.size * 0.7);
  }
  drawScoreboard(ctx, world);
  drawCharge(ctx, world);
  drawBanner(ctx, world);
  if (world.phase === 'title') drawTitle(ctx, world, time);
  else if (world.phase === 'countdown') drawCountdown(ctx, world);
  else if (world.phase === 'fulltime') drawFullTime(ctx, world);
  else if (world.phase === 'paused') {
    ctx.fillStyle = 'rgba(16,8,40,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('JEDA — tekan P untuk lanjut', VIEW_W / 2, VIEW_H / 2);
  }
}
