// Senja Cup — the match itself: players, ball, physics, AI, goals, clock.
// One job: everything about how the game plays. Rendering lives in render.js.
import { BALL, FORMATION, MATCH_SECONDS, PITCH, PLAYER, TEAMS, TEAM_SIZE } from './config.js';
import { makeRandom, range } from './random.js';

const NAMES = {
  home: ['Bima', 'Raka', 'Damar', 'Laras', 'Sinta'],
  away: ['Kiko', 'Milo', 'Tara', 'Nico', 'Pip'],
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function formationSpot(team, index, pitch) {
  const spot = FORMATION[index];
  const x = team.attackDir === 1 ? spot.x : 1 - spot.x;
  return {
    x: pitch.margin + x * (pitch.width - pitch.margin * 2),
    y: pitch.margin + spot.y * (pitch.height - pitch.margin * 2),
  };
}

function makePlayer(team, index, random) {
  const spot = formationSpot(team, index, PITCH);
  return {
    team: team.id,
    role: FORMATION[index].role,
    number: index + 1,
    name: NAMES[team.id][index],
    skin: team.skin[index % team.skin.length],
    homeX: spot.x,
    homeY: spot.y,
    x: spot.x,
    y: spot.y,
    vx: 0,
    vy: 0,
    faceX: team.attackDir,
    faceY: 0,
    stamina: PLAYER.staminaMax,
    sprinting: false,
    tackleCooldown: 0,
    kickCooldown: 0,
  };
}

export function createWorld(seed = 1) {
  const random = makeRandom(seed);
  const world = {
    phase: 'title', // title | countdown | play | goal | fulltime
    phaseTime: 0,
    countdown: 3,
    clock: MATCH_SECONDS,
    score: { home: 0, away: 0 },
    players: [],
    ball: { x: 0, y: 0, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: 'home' },
    controlledIndex: 4, // the home forward starts on the ball
    charge: 0,
    charging: false,
    crowd: 0.25,
    confetti: [],
    banner: null, // { text, sub, until }
    events: [],
    scorer: null,
    random,
  };
  resetPositions(world, 'home');
  return world;
}

export function resetPositions(world, kickoffTeam) {
  world.players = [];
  for (const team of [TEAMS.home, TEAMS.away]) {
    for (let i = 0; i < TEAM_SIZE; i += 1) {
      world.players.push(makePlayer(team, i, world.random));
    }
  }
  const cx = PITCH.width / 2;
  const cy = PITCH.height / 2;
  world.ball = { x: cx, y: cy, vx: 0, vy: 0, z: 0, vz: 0, owner: null, lastTouch: kickoffTeam };
  // The kickoff team's forward starts on the ball.
  // The kickoff team's forward starts on the ball, with a short shield so
  // the nearest opponent cannot steal it before the whistle settles.
  const taker = world.players.find((p) => p.team === kickoffTeam && p.role === 'fw');
  if (taker) {
    taker.x = cx - TEAMS[kickoffTeam].attackDir * 14;
    taker.y = cy;
    taker.kickCooldown = 1.5;
    world.ball.owner = taker;
    if (kickoffTeam === 'home') world.controlledIndex = world.players.indexOf(taker);
  }
  world.charge = 0;
  world.charging = false;
}

export function controlledPlayer(world) {
  return world.players[world.controlledIndex];
}

function nearestTeammate(world, player, dirX, dirY) {
  let best = null;
  let bestScore = -Infinity;
  for (const mate of world.players) {
    if (mate.team !== player.team || mate === player || mate.role === 'gk') continue;
    const dx = mate.x - player.x;
    const dy = mate.y - player.y;
    const d = Math.hypot(dx, dy) || 1;
    const align = (dx * dirX + dy * dirY) / d; // 1 = straight ahead
    const score = align * 2 - d / 400;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

function passBall(world, player, target) {
  const lead = 26;
  const tx = target.x + target.vx * 0.25 + (target.x - player.x) * 0.05;
  const ty = target.y + target.vy * 0.25 + (target.y - player.y) * 0.05;
  const dx = tx - world.ball.x;
  const dy = ty - world.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  world.ball.owner = null;
  world.ball.vx = (dx / d) * PLAYER.passSpeed;
  world.ball.vy = (dy / d) * PLAYER.passSpeed;
  world.ball.lastTouch = player.team;
  player.kickCooldown = 0.25;
  world.events.push({ type: 'pass', power: 0.4 });
  // The receiver becomes the controlled player when the pass arrives.
  world.pendingReceiver = target;
}

function shootBall(world, player, targetX, targetY, power) {
  const dx = targetX - world.ball.x;
  const dy = targetY - world.ball.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = PLAYER.shootSpeed * (0.55 + 0.45 * power);
  world.ball.owner = null;
  world.ball.vx = (dx / d) * speed;
  world.ball.vy = (dy / d) * speed;
  world.ball.vz = 260 * power; // the shot rises
  world.ball.lastTouch = player.team;
  player.kickCooldown = 0.35;
  player.stamina = Math.max(0, player.stamina - 12 * power);
  world.events.push({ type: 'shoot', power });
}

function stealCheck(world, defender, owner) {
  if (defender.tackleCooldown > 0 || owner.kickCooldown > 0) return;
  if (dist(defender, owner) < PLAYER.radius + 10) {
    // A pressing defender knocks the ball loose; the crowd loves it.
    defender.tackleCooldown = 0.9;
    const angle = world.random() * Math.PI * 2;
    world.ball.owner = null;
    world.ball.vx = Math.cos(angle) * 190;
    world.ball.vy = Math.sin(angle) * 190;
    world.ball.lastTouch = defender.team;
    world.events.push({ type: 'tackle' });
  }
}

function goalFor(world, teamId) {
  if (world.phase !== 'play') return; // a goal counts once, while playing
  world.score[teamId] += 1;
  world.scorer = teamId;
  world.phase = 'goal';
  world.phaseTime = 0;
  // The ball stays in the net, dead, until the next kick-off.
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.owner = null;
  const goalTop = PITCH.margin + (PITCH.height - PITCH.margin * 2 - PITCH.goalWidth) / 2;
  world.ball.x = teamId === 'home'
    ? PITCH.width - PITCH.margin - 8
    : PITCH.margin + 8;
  world.ball.y = goalTop + PITCH.goalWidth / 2;
  world.crowd = 1;
  world.banner = {
    text: 'GOOOL!',
    sub: `${TEAMS[teamId].name} mencetak gol — ${world.score.home} : ${world.score.away}`,
    until: 2.4,
  };
  const colors = teamId === 'home' ? ['#ff7a1a', '#ffd23f', '#ffffff'] : ['#0ea5b7', '#7ef0ff', '#ffffff'];
  for (let i = 0; i < 130; i += 1) {
    world.confetti.push({
      x: world.ball.x,
      y: world.ball.y - 40,
      vx: range(world.random, -260, 260),
      vy: range(world.random, -420, -60),
      color: colors[i % colors.length],
      size: range(world.random, 3, 7),
      life: range(world.random, 1.2, 2.2),
    });
  }
  world.events.push({ type: 'goal', team: teamId });
}

function checkGoal(world) {
  const b = world.ball;
  const top = PITCH.margin + (PITCH.height - PITCH.margin * 2 - PITCH.goalWidth) / 2;
  const bottom = top + PITCH.goalWidth;
  const leftLine = PITCH.margin;
  const rightLine = PITCH.width - PITCH.margin;
  if (b.x < leftLine - 4 && b.y > top && b.y < bottom) goalFor(world, 'away');
  else if (b.x > rightLine + 4 && b.y > top && b.y < bottom) goalFor(world, 'home');
}

function moveBall(world, dt) {
  const b = world.ball;
  if (b.owner) {
    // Dribble: the ball rides just ahead of its owner.
    const owner = b.owner;
    const ox = owner.faceX || 1;
    const oy = owner.faceY || 0;
    b.x = owner.x + ox * (PLAYER.radius + 6);
    b.y = owner.y + oy * (PLAYER.radius + 6);
    b.vx = 0;
    b.vy = 0;
    b.z = 0;
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const drag = Math.pow(BALL.friction, dt * 60);
  b.vx *= drag;
  b.vy *= drag;
  if (Math.hypot(b.vx, b.vy) < 12) {
    b.vx = 0;
    b.vy = 0;
  }
  // Lift: rises, then falls back to the grass.
  if (b.z > 0 || b.vz !== 0) {
    b.z += b.vz * dt;
    b.vz -= 900 * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = 0;
      world.events.push({ type: 'bounce' });
    }
  }
  const top = PITCH.margin;
  const bottom = PITCH.height - PITCH.margin;
  const left = PITCH.margin;
  const right = PITCH.width - PITCH.margin;
  const goalTop = top + (PITCH.height - PITCH.margin * 2 - PITCH.goalWidth) / 2;
  const goalBottom = goalTop + PITCH.goalWidth;
  const inMouth = b.y > goalTop && b.y < goalBottom;
  if (b.y < top + BALL.radius) { b.y = top + BALL.radius; b.vy = Math.abs(b.vy) * BALL.bounce; }
  if (b.y > bottom - BALL.radius) { b.y = bottom - BALL.radius; b.vy = -Math.abs(b.vy) * BALL.bounce; }
  if (!inMouth) {
    if (b.x < left + BALL.radius) { b.x = left + BALL.radius; b.vx = Math.abs(b.vx) * BALL.bounce; }
    if (b.x > right - BALL.radius) { b.x = right - BALL.radius; b.vx = -Math.abs(b.vx) * BALL.bounce; }
  }
  checkGoal(world);
}

function movePlayer(world, player, dt, tx, ty, sprint) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const d = Math.hypot(dx, dy);
  const wantSprint = sprint && player.stamina > PLAYER.tiredBelow;
  const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  player.sprinting = wantSprint && d > 6;
  if (player.sprinting) player.stamina = Math.max(0, player.stamina - PLAYER.sprintDrain * dt);
  else player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * dt);
  if (d > 4) {
    const step = Math.min(d, speed * dt);
    player.vx = (dx / d) * step / dt;
    player.vy = (dy / d) * step / dt;
    player.x += (dx / d) * step;
    player.y += (dy / d) * step;
    player.faceX = dx / d;
    player.faceY = dy / d;
  } else {
    player.vx = 0;
    player.vy = 0;
  }
  player.x = clamp(player.x, PITCH.margin + PLAYER.radius, PITCH.width - PITCH.margin - PLAYER.radius);
  player.y = clamp(player.y, PITCH.margin + PLAYER.radius, PITCH.height - PITCH.margin - PLAYER.radius);
  player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
  player.kickCooldown = Math.max(0, player.kickCooldown - dt);
}

function aiMove(world, player, dt) {
  const b = world.ball;
  const team = TEAMS[player.team];
  const goalX = team.attackDir === 1 ? PITCH.width - PITCH.margin : PITCH.margin;
  const ownGoalX = team.attackDir === 1 ? PITCH.margin : PITCH.width - PITCH.margin;
  const ballLoose = !b.owner;
  const myBall = b.owner && b.owner.team === player.team;
  const theirBall = b.owner && b.owner.team !== player.team;

  if (player.role === 'gk') {
    // Stay on the line, track the ball, rush out when it comes close.
    const guardX = ownGoalX + team.attackDir * 26;
    let tx = guardX;
    let ty = clamp(b.y, PITCH.margin + 60, PITCH.height - PITCH.margin - 60);
    if (ballLoose && Math.abs(b.x - ownGoalX) < 190) {
      tx = b.x;
      ty = b.y;
    }
    movePlayer(world, player, dt, tx, ty, false);
    return;
  }

  if (ballLoose) {
    // Nearest outfield player chases; the rest hold a shifted shape.
    const chasers = world.players
      .filter((p) => p.team === player.team && p.role !== 'gk')
      .sort((a, c) => dist(a, b) - dist(c, b));
    if (chasers[0] === player) {
      movePlayer(world, player, dt, b.x, b.y, true);
    } else {
      const shift = (b.x - PITCH.width / 2) * 0.22;
      movePlayer(world, player, dt, player.homeX + shift, player.homeY + (b.y - PITCH.height / 2) * 0.18, false);
    }
    return;
  }

  if (myBall) {
    if (b.owner === player) {
      // Dribble upfield, veering away from the nearest opponent.
      const foe = world.players
        .filter((p) => p.team !== player.team)
        .sort((a, c) => dist(a, player) - dist(c, player))[0];
      let ty = player.y;
      if (foe && dist(foe, player) < 90) ty += foe.y > player.y ? -70 : 70;
      movePlayer(world, player, dt, player.x + team.attackDir * 120, clamp(ty, 90, PITCH.height - 90), false);
      // AI shoots when close, passes when pressed.
      const goalDist = Math.abs(goalX - player.x);
      if (goalDist < 260 && player.kickCooldown <= 0) {
        shootBall(world, player, goalX, PITCH.height / 2 + (world.random() - 0.5) * 90, 0.8);
      } else if (foe && dist(foe, player) < 55 && player.kickCooldown <= 0) {
        const mate = nearestTeammate(world, player, team.attackDir, 0);
        if (mate) passBall(world, player, mate);
      }
    } else {
      // Support: push up, offer a lane.
      movePlayer(world, player, dt, player.homeX + team.attackDir * 90, player.homeY + (b.y - player.y) * 0.2, false);
    }
    return;
  }

  if (theirBall) {
    // Press: nearest two close down, the rest drop into shape.
    const pressers = world.players
      .filter((p) => p.team === player.team && p.role !== 'gk')
      .sort((a, c) => dist(a, b.owner) - dist(c, b.owner));
    if (pressers[0] === player || pressers[1] === player) {
      movePlayer(world, player, dt, b.owner.x, b.owner.y, true);
      stealCheck(world, player, b.owner);
    } else {
      const shift = (b.x - PITCH.width / 2) * 0.22;
      movePlayer(world, player, dt, player.homeX + shift - team.attackDir * 40, player.homeY, false);
    }
  }
}

function claimBall(world) {
  const b = world.ball;
  if (b.owner || Math.hypot(b.vx, b.vy) > 320) return;
  // A player standing on a slow loose ball takes it.
  let best = null;
  let bestD = 30;
  for (const p of world.players) {
    const d = dist(p, b);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best) {
    b.owner = best;
    b.lastTouch = best.team;
    best.kickCooldown = Math.max(best.kickCooldown, 0.8); // brief shield after winning it
    if (best.team === 'home') world.controlledIndex = world.players.indexOf(best);
    if (world.pendingReceiver === best) world.pendingReceiver = null;
  }
}

export function updateWorld(world, input, dt) {
  world.phaseTime += dt;
  world.crowd = Math.max(0.25, world.crowd - dt * 0.12);
  if (world.banner) {
    world.banner.until -= dt;
    if (world.banner.until <= 0) world.banner = null;
  }
  for (const c of world.confetti) {
    c.vy += 500 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.life -= dt;
  }
  world.confetti = world.confetti.filter((c) => c.life > 0 && c.y < PITCH.height + 40);

  if (world.phase === 'countdown') {
    world.countdown -= dt;
    if (world.countdown <= 0) {
      world.phase = 'play';
      world.phaseTime = 0;
      world.events.push({ type: 'whistle', times: 1 });
    }
    return;
  }

  if (world.phase === 'goal') {
    // The ball is dead in the net; only the celebration runs.
    if (world.phaseTime > 2.4) {
      resetPositions(world, world.scorer === 'home' ? 'away' : 'home');
      world.phase = 'countdown';
      world.countdown = 1.2;
      world.phaseTime = 0;
    }
    return;
  }

  if (world.phase !== 'play') return;

  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    world.phase = 'fulltime';
    world.phaseTime = 0;
    world.events.push({ type: 'whistle', times: 3 });
    return;
  }

  const me = controlledPlayer(world);
  // Movement from keys.
  let mx = 0;
  let my = 0;
  if (input.isHeld('up')) my -= 1;
  if (input.isHeld('down')) my += 1;
  if (input.isHeld('left')) mx -= 1;
  if (input.isHeld('right')) mx += 1;
  const moving = mx !== 0 || my !== 0;
  if (moving) {
    const len = Math.hypot(mx, my);
    movePlayer(world, me, dt, me.x + (mx / len) * 60, me.y + (my / len) * 60, input.isHeld('sprint'));
  } else {
    movePlayer(world, me, dt, me.x, me.y, false);
  }

  // Pass: X fires to the best teammate in the direction faced / pressed.
  if (input.wasPressed('pass') && world.ball.owner === me) {
    let dirX = me.faceX;
    let dirY = me.faceY;
    if (moving) {
      dirX = mx / Math.hypot(mx, my);
      dirY = my / Math.hypot(mx, my);
    }
    const mate = nearestTeammate(world, me, dirX, dirY);
    if (mate) passBall(world, me, mate);
  }

  // Shoot: hold Space to charge, release to shoot toward the goal (or mouse).
  if (world.ball.owner === me) {
    if (input.isHeld('shoot')) {
      world.charging = true;
      world.charge = Math.min(1, world.charge + dt / PLAYER.shootChargeMax);
    } else if (world.charging) {
      const goalX = PITCH.width - PITCH.margin;
      const goalY = PITCH.height / 2;
      let tx = goalX;
      let ty = goalY + (world.random() - 0.5) * 80;
      if (input.mouse.down || input.mouse.clicked) {
        tx = input.mouse.x;
        ty = input.mouse.y;
      }
      shootBall(world, me, tx, ty, world.charge);
      world.charging = false;
      world.charge = 0;
    }
  } else {
    world.charging = false;
    world.charge = 0;
  }
  // Mouse click without the ball: shoot toward the click if we win it next.
  if (input.mouse.clicked && world.ball.owner === me) {
    shootBall(world, me, input.mouse.x, input.mouse.y, 0.7);
  }

  // Everyone else plays their AI; the controlled player was already moved.
  for (const p of world.players) {
    if (p === me) continue;
    aiMove(world, p, dt);
  }

  // Defenders press the ball carrier.
  if (world.ball.owner) {
    for (const p of world.players) {
      if (p.team !== world.ball.owner.team && p.role !== 'gk') stealCheck(world, p, world.ball.owner);
    }
  }

  moveBall(world, dt);
  claimBall(world);

  // The pass receiver takes control when the ball reaches them.
  if (world.pendingReceiver && world.ball.owner === world.pendingReceiver) {
    world.controlledIndex = world.players.indexOf(world.pendingReceiver);
    world.pendingReceiver = null;
  }
  // If the controlled player lost the ball, control the nearest home player.
  if (!world.ball.owner || world.ball.owner.team !== 'home') {
    if (me !== controlledPlayer(world)) {
      // keep current control; only switch on a loose ball near a teammate
    }
  }
  if (!world.ball.owner) {
    const near = world.players
      .filter((p) => p.team === 'home' && p.role !== 'gk')
      .sort((a, c) => dist(a, world.ball) - dist(c, world.ball))[0];
    if (near && dist(near, world.ball) < 130) world.controlledIndex = world.players.indexOf(near);
  }
}

export function startMatch(world) {
  world.score = { home: 0, away: 0 };
  world.clock = MATCH_SECONDS;
  world.crowd = 0.4;
  world.confetti = [];
  world.banner = null;
  resetPositions(world, 'home');
  world.phase = 'countdown';
  world.countdown = 3;
  world.phaseTime = 0;
  world.events.push({ type: 'whistle', times: 1 });
}

export function clockText(world) {
  const total = Math.max(0, Math.ceil(world.clock));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function resultText(world) {
  if (world.score.home > world.score.away) return 'GARUDA SENJA MENANG!';
  if (world.score.home < world.score.away) return 'ELANG BIRU MENANG';
  return 'IMBANG — SAMA KUAT!';
}
