// Senja Cup — the match itself: title, countdown, play, goal, full time.
// One loop, one state object, every frame the same four steps: read input,
// move the players, move the ball, draw everything.
import { PITCH, MATCH_SECONDS, BALL, PLAYER, AI } from './config.js';
import { makeRandom } from './random.js';
import { makeAudio } from './audio.js';
import { makeInput } from './input.js';
import { movePlayer, stepBall, goalScored, ballControlledBy, kickBall, separatePlayers, clampToPitch } from './physics.js';
import { aiMove, pickPresser, nearestTo } from './ai.js';
import { render } from './render.js';
import { applyShot, spawnConfetti, stepConfetti } from './shots.js';

const params = new URLSearchParams(window.location.search);
const rng = makeRandom(Number(params.get('seed') || 1));
const audio = makeAudio();
const input = makeInput();

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function makePlayer(team, slot, role, x, y) {
  return {
    team,
    slot,
    role,
    x,
    y,
    vx: 0,
    vy: 0,
    facing: team === 'home' ? 0 : Math.PI,
    stamina: PLAYER.staminaMax,
    stealAt: 0,
  };
}

function kickoffPositions() {
  const players = [];
  const spots = [
    [PITCH.left + 40, PITCH.centerY],
    [PITCH.left + 300, PITCH.centerY - 160],
    [PITCH.left + 300, PITCH.centerY + 160],
    [PITCH.left + 520, PITCH.centerY - 90],
    [PITCH.left + 520, PITCH.centerY + 90],
  ];
  for (let i = 0; i < 5; i++) {
    players.push(makePlayer('home', i, i === 0 ? 'keeper' : 'outfield', spots[i][0], spots[i][1]));
    players.push(makePlayer('away', i, i === 0 ? 'keeper' : 'outfield', PITCH.right - (spots[i][0] - PITCH.left), spots[i][1]));
  }
  return players;
}

const state = {
  phase: 'title',
  paused: false,
  clock: MATCH_SECONDS,
  score: { home: 0, away: 0 },
  players: kickoffPositions(),
  ball: { x: PITCH.centerX, y: PITCH.centerY, vx: 0, vy: 0, lift: 0 },
  controlled: null,
  charge: 0,
  countdown: 3,
  celebrate: 0,
  lastScorer: 'home',
  confetti: [],
  time: 0,
};

function resetKickoff(scoringTeam) {
  state.players = kickoffPositions();
  state.ball = { x: PITCH.centerX, y: PITCH.centerY, vx: 0, vy: 0, lift: 0 };
  state.charge = 0;
  state.celebrate = 0;
  state.confetti = [];
  // The team that conceded kicks off: their forward starts on the ball.
  const kicker = state.players.find((p) => p.team === scoringTeam && p.slot === 4);
  if (kicker) {
    kicker.x = PITCH.centerX - 30;
    kicker.y = PITCH.centerY;
  }
  state.phase = 'countdown';
  state.countdown = 3;
}

function homeHasBall() {
  const carrier = state.players.find((p) => ballControlledBy(state.ball, p));
  return carrier ? carrier.team === 'home' : null;
}

function pickControlled() {
  const homeOutfield = state.players.filter((p) => p.team === 'home' && p.role === 'outfield');
  const holder = homeOutfield.find((p) => ballControlledBy(state.ball, p));
  if (holder) return holder;
  return nearestTo(homeOutfield, state.ball.x, state.ball.y);
}

function bestPassTarget(from) {
  const mates = state.players.filter((p) => p.team === 'home' && p !== from && p.role === 'outfield');
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const forward = m.x - from.x;
    const open = Math.min(...state.players.filter((p) => p.team === 'away').map((o) => Math.hypot(o.x - m.x, o.y - m.y)));
    const score = forward * 0.8 + open;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

function shootBall(player, power) {
  const goalX = PITCH.right;
  const aimY = player.y > PITCH.centerY ? PITCH.goalMouthTop + 26 : PITCH.goalMouthBottom - 26;
  const angle = Math.atan2(aimY - player.y, goalX - player.x);
  const speed = BALL.shotBase + BALL.shotExtra * power;
  kickBall(state.ball, player.x, player.y, angle, speed, power * 0.85);
  audio.kick(power);
}

function update(dt) {
  state.time += dt;
  if (state.phase === 'title') {
    if (input.wasPressed('Enter') || input.clicked()) {
      audio.unlock();
      audio.click();
      state.phase = 'countdown';
      state.countdown = 3;
    }
    return;
  }
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    if (state.countdown <= 0) {
      state.phase = 'play';
      audio.whistle(false);
    }
    return;
  }
  if (state.phase === 'goal') {
    state.celebrate -= dt;
    stepConfetti(state, dt);
    if (state.celebrate <= 0) resetKickoff(state.lastScorer === 'home' ? 'away' : 'home');
    return;
  }
  if (state.phase === 'fulltime') {
    if (input.wasPressed('KeyR')) startMatch();
    return;
  }
  if (state.phase !== 'play') return;

  if (input.wasPressed('KeyP')) {
    state.phase = 'paused';
    return;
  }
  if (input.wasPressed('KeyM')) {
    audio.toggleMute();
  }
  if (input.wasPressed('KeyR')) {
    startMatch();
    return;
  }

  state.clock -= dt;
  if (state.clock <= 0) {
    state.clock = 0;
    state.phase = 'fulltime';
    audio.whistle(true);
    return;
  }

  // Who has the ball decides who the human controls.
  state.controlled = pickControlled();
  const carrier = state.players.find((p) => ballControlledBy(state.ball, p));
  const holderTeam = carrier ? carrier.team : null;

  // Human player.
  const human = state.controlled;
  if (human) {
    const dir = input.moveVector();
    movePlayer(human, dir, input.sprinting(), dt);
    if (carrier === human) {
      // Dribble: the ball rides at the player's feet.
      state.ball.x = human.x + Math.cos(human.facing) * 20;
      state.ball.y = human.y + Math.sin(human.facing) * 20;
      state.ball.vx = human.vx;
      state.ball.vy = human.vy;
      if (input.chargingShot()) {
        state.charge = Math.min(1, state.charge + dt / BALL.chargeSeconds);
      } else if (state.charge > 0.05) {
        shootBall(human, state.charge);
        state.charge = 0;
      }
      if (input.wasPressed('KeyX')) {
        const target = bestPassTarget(human);
        if (target) {
          const angle = Math.atan2(target.y - human.y, target.x - human.x);
          kickBall(state.ball, human.x, human.y, angle, BALL.passSpeed, 0);
          audio.pass();
        }
      }
    } else if (input.wasPressed('KeyX')) {
      // Off the ball, X switches control to the closest teammate by hand.
      state.controlled = pickControlled();
    }
  }

  // AI players.
  const awayOutfield = state.players.filter((p) => p.team === 'away' && p.role === 'outfield');
  const homeOutfield = state.players.filter((p) => p.team === 'home' && p.role === 'outfield');
  const awayPresser = pickPresser(awayOutfield, state.ball);
  const homePresser = pickPresser(homeOutfield, state.ball);
  for (const p of state.players) {
    if (p === human) continue;
    const isAway = p.team === 'away';
    const teamHasBall = holderTeam === p.team;
    const context = {
      ball: state.ball,
      opponents: isAway ? homeOutfield : awayOutfield,
      ownGoalX: isAway ? PITCH.right : PITCH.left,
      attackGoalX: isAway ? PITCH.left : PITCH.right,
      teamAttacksRight: !isAway,
      hasBall: carrier === p,
      presser: isAway ? awayPresser : homePresser,
    };
    const move = aiMove(p, context, dt);
    if (move.shoot) {
      const angle = Math.atan2(move.aimY - p.y, context.attackGoalX - p.x);
      kickBall(state.ball, p.x, p.y, angle, BALL.shotBase + 260, 0.4);
      audio.kick(0.5);
      continue;
    }
    movePlayer(p, { x: move.x, y: move.y }, !!move.sprint, dt);
    // A defender who reaches the ball carrier pokes it loose.
    if (carrier && carrier.team !== p.team && state.time > p.stealAt) {
      const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
      if (d < 22) {
        const angle = rng.next() * Math.PI * 2;
        kickBall(state.ball, p.x, p.y, angle, 300, 0);
        p.stealAt = state.time + AI.stealCooldown;
        audio.kick(0.2);
      }
    }
  }

  // Keep bodies apart.
  const all = state.players;
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) separatePlayers(all[i], all[j]);
  }

  // Loose ball: if nobody holds it, it rolls free.
  const stillHeld = state.players.find((p) => ballControlledBy(state.ball, p));
  if (!stillHeld) stepBall(state.ball, dt);

  const scorer = goalScored(state.ball);
  if (scorer) {
    state.score[scorer] += 1;
    state.lastScorer = scorer;
    state.phase = 'goal';
    state.celebrate = 2.6;
    state.charge = 0;
    spawnConfetti(state, 90);
    audio.cheer();
    audio.whistle(false);
  }
}

function startMatch() {
  state.score = { home: 0, away: 0 };
  state.clock = MATCH_SECONDS;
  state.players = kickoffPositions();
  state.ball = { x: PITCH.centerX, y: PITCH.centerY, vx: 0, vy: 0, lift: 0 };
  state.charge = 0;
  state.celebrate = 0;
  state.confetti = [];
  state.phase = 'countdown';
  state.countdown = 3;
  audio.whistle(false);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.phase === 'paused') {
    if (input.wasPressed('KeyP') || input.clicked()) state.phase = 'play';
    render(ctx, state, state.time);
    input.endFrame();
    requestAnimationFrame(frame);
    return;
  }
  update(dt);
  render(ctx, state, state.time);
  input.endFrame();
  requestAnimationFrame(frame);
}

// A screenshot preset jumps straight into its moment; a plain visit opens
// the title screen.
const shot = params.get('shot');
if (shot) {
  applyShot(state, shot);
  state.time = 0;
}
requestAnimationFrame(frame);
