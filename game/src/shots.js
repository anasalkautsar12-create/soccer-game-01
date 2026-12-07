// Senja Cup — the four moments the screenshots show. A ?shot= value in the
// page URL jumps the match straight into that moment, so a screenshot run
// is deterministic: ?shot=start, ?shot=play, ?shot=goal or ?shot=end.
import { PITCH } from './config.js';

export function applyShot(state, shot) {
  if (shot === 'start') {
    state.phase = 'title';
    state.clock = 120;
    state.score = { home: 0, away: 0 };
    return;
  }
  if (shot === 'play') {
    state.phase = 'play';
    state.clock = 72;
    state.score = { home: 1, away: 0 };
    state.ball.x = 880;
    state.ball.y = 330;
    state.ball.vx = 0;
    state.ball.vy = 0;
    const forward = state.players.find((p) => p.team === 'home' && p.slot === 4);
    if (forward) {
      forward.x = 850;
      forward.y = 330;
    }
    const chaser = state.players.find((p) => p.team === 'away' && p.slot === 3);
    if (chaser) {
      chaser.x = 940;
      chaser.y = 380;
    }
    return;
  }
  if (shot === 'goal') {
    state.phase = 'goal';
    state.clock = 64;
    state.score = { home: 2, away: 1 };
    state.lastScorer = 'home';
    state.celebrate = 2.2;
    state.ball.x = PITCH.right + 12;
    state.ball.y = PITCH.centerY;
    state.ball.vx = 0;
    state.ball.vy = 0;
    spawnConfetti(state, 90);
    return;
  }
  if (shot === 'end') {
    state.phase = 'fulltime';
    state.clock = 0;
    state.score = { home: 3, away: 2 };
    return;
  }
}

export function spawnConfetti(state, count) {
  const colors = ['#ffd166', '#ff7a1a', '#0fb5a8', '#ffffff', '#ff5340'];
  for (let i = 0; i < count; i++) {
    state.confetti.push({
      x: 340 + Math.random() * 600,
      y: 120 + Math.random() * 220,
      vx: (Math.random() - 0.5) * 60,
      vy: 40 + Math.random() * 90,
      color: colors[i % colors.length],
    });
  }
}

export function stepConfetti(state, dt) {
  for (const c of state.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 30 * dt;
  }
  state.confetti = state.confetti.filter((c) => c.y < 720);
}
