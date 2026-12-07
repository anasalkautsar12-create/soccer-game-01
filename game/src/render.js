// Senja Cup — everything the eye sees, drawn on one canvas: the striped
// pitch, both goals, the two kits, the ball and its shadow, the scoreboard,
// the clock, and the goal celebration. No images are loaded anywhere.
import { PITCH, TEAMS } from './config.js';

function drawPitch(ctx, time) {
  ctx.fillStyle = '#1d7a34';
  ctx.fillRect(0, 0, 1280, 720);
  // Mowing stripes across the whole pitch.
  for (let i = 0; i < 8; i++) {
    if (i % 2 === 0) continue;
    ctx.fillStyle = '#227f3a';
    ctx.fillRect(PITCH.left + (i * (PITCH.right - PITCH.left)) / 8, PITCH.top, (PITCH.right - PITCH.left) / 8, PITCH.bottom - PITCH.top);
  }
  // Stands: a ring of tiny supporters who bounce when their team scores.
  for (let x = 30; x < 1250; x += 14) {
    for (const y of [26, 694]) {
      const bounce = Math.sin(time * 6 + x * 0.7) * 2;
      ctx.fillStyle = (x / 14) % 3 === 0 ? '#ff7a1a' : (x / 14) % 3 === 1 ? '#0fb5a8' : '#ffd166';
      ctx.fillRect(x, y + bounce, 7, 7);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.left, PITCH.top, PITCH.right - PITCH.left, PITCH.bottom - PITCH.top);
  ctx.beginPath();
  ctx.moveTo(PITCH.centerX, PITCH.top);
  ctx.lineTo(PITCH.centerX, PITCH.bottom);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 92, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(PITCH.centerX, PITCH.centerY, 5, 0, Math.PI * 2);
  ctx.fill();
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.left : PITCH.right - 170;
    ctx.strokeRect(x0, PITCH.centerY - 130, 170, 260);
    const gx = side === 0 ? PITCH.left - 52 : PITCH.right + 22;
    ctx.strokeRect(gx, PITCH.centerY - 76, 52, 152);
  }
  // Goals: white posts and a net drawn as a hatch.
  for (const side of [0, 1]) {
    const gx = side === 0 ? PITCH.left - PITCH.goalDepth : PITCH.right;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, PITCH.goalMouthTop, PITCH.goalDepth, PITCH.goalMouthBottom - PITCH.goalMouthTop);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(gx, PITCH.goalMouthTop);
    ctx.lineTo(gx, PITCH.goalMouthBottom);
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    for (let y = PITCH.goalMouthTop + 12; y < PITCH.goalMouthBottom; y += 12) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx + PITCH.goalDepth, y);
      ctx.stroke();
    }
  }
}

function drawPlayer(ctx, player, team, controlled, time) {
  const bob = Math.hypot(player.vx, player.vy) > 40 ? Math.sin(time * 14 + player.slot) * 2 : 0;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 14, 12, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(player.x, player.y + bob * 0.3, 14, 0, Math.PI * 2);
  ctx.fillStyle = team.shirt;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = team.shirtDark;
  ctx.stroke();
  // Direction tick, so a sprinting player reads at a glance.
  ctx.beginPath();
  ctx.moveTo(player.x, player.y + bob * 0.3);
  ctx.lineTo(player.x + Math.cos(player.facing) * 18, player.y + bob * 0.3 + Math.sin(player.facing) * 18);
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(player.slot + 1), player.x, player.y + bob * 0.3 + 0.5);
  if (controlled) {
    ctx.beginPath();
    ctx.arc(player.x, player.y + bob * 0.3, 20, 0, Math.PI * 2);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y - 26);
    ctx.lineTo(player.x - 6, player.y - 36);
    ctx.lineTo(player.x + 6, player.y - 36);
    ctx.closePath();
    ctx.fill();
    // Stamina bar under the controlled player.
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(player.x - 20, player.y + 24, 40, 6);
    ctx.fillStyle = player.stamina > 30 ? '#7CFC00' : '#ff5340';
    ctx.fillRect(player.x - 19, player.y + 25, 38 * (player.stamina / 100), 4);
  }
}

function drawBall(ctx, ball) {
  const shadowLift = ball.lift * 26;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 10, 9 - shadowLift * 0.12, 4, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - shadowLift, 9, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#222';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(ball.x - 2, ball.y - shadowLift - 2, 3, 0, Math.PI * 2);
  ctx.fillStyle = '#222';
  ctx.fill();
}

function drawScoreboard(ctx, state) {
  ctx.fillStyle = 'rgba(8,20,12,0.82)';
  const w = 420;
  const h = 68;
  ctx.fillRect(640 - w / 2, 8, w, h);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 2;
  ctx.strokeRect(640 - w / 2, 8, w, h);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('SEN', 640 - 150, 32);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${state.score.home} - ${state.score.away}`, 640, 32);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.fillText('ELA', 640 + 150, 32);
  const total = Math.max(0, Math.ceil(state.clock));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(`${mm}:${ss}`, 640, 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = '15px sans-serif';
  ctx.fillText('SENJA CUP', 640, 88);
}

function drawBanner(ctx, title, subtitle, color) {
  ctx.fillStyle = 'rgba(8,20,12,0.78)';
  ctx.fillRect(340, 250, 600, 150);
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.strokeRect(340, 250, 600, 150);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(title, 640, 310);
  ctx.fillStyle = '#ffffff';
  ctx.font = '22px sans-serif';
  ctx.fillText(subtitle, 640, 360);
}

export function render(ctx, state, time) {
  drawPitch(ctx, state.celebrate > 0 ? time : 0);
  for (const p of state.players) {
    drawPlayer(ctx, p, TEAMS[p.team], state.controlled === p, time);
  }
  drawBall(ctx, state.ball);
  drawScoreboard(ctx, state);
  // Shot power bar while the player charges a shot.
  if (state.charge > 0.02) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(540, 660, 200, 16);
    ctx.fillStyle = state.charge > 0.66 ? '#ff5340' : '#ffd166';
    ctx.fillRect(542, 662, 196 * state.charge, 12);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('TEMBAKAN', 640, 654);
  }
  // Confetti while a goal is celebrated.
  for (const c of state.confetti) {
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x, c.y, 7, 5);
  }
  if (state.phase === 'title') {
    drawBanner(ctx, 'SENJA CUP', 'Garuda Senja vs Elang Biru — tekan ENTER atau klik untuk mulai', '#ffd166');
    ctx.fillStyle = '#ffffff';
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('WASD / panah bergerak  •  X oper  •  tahan Spasi tembak  •  Shift sprint  •  P jeda  •  R ulang  •  M bisu', 640, 440);
  } else if (state.phase === 'countdown') {
    drawBanner(ctx, String(Math.ceil(state.countdown)), 'Siap...', '#ffffff');
  } else if (state.phase === 'goal') {
    drawBanner(ctx, 'GOOOL!', `${state.lastScorer === 'home' ? 'Garuda Senja' : 'Elang Biru'} mencetak gol!`, '#ffd166');
  } else if (state.phase === 'fulltime') {
    const winner = state.score.home > state.score.away ? 'Garuda Senja menang!' : state.score.away > state.score.home ? 'Elang Biru menang!' : 'Seri!';
    drawBanner(ctx, 'FULL TIME', `${state.score.home} - ${state.score.away}  •  ${winner}  Tekan R untuk main lagi`, '#ffd166');
  } else if (state.phase === 'paused') {
    drawBanner(ctx, 'JEDA', 'Tekan P untuk lanjut', '#ffffff');
  }
}
