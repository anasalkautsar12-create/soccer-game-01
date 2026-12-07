// Senja Cup — deterministic screenshot scenes.
// One job: pose the match for each ?shot= name so screenshots are repeatable.
// The scenes are built from the same world the game plays: nothing is faked,
// the camera just catches the match at a chosen moment.
import { PITCH } from './config.js';
import { resetPositions } from './world.js';

function setBall(world, x, y, vx, vy) {
  world.ball.owner = null;
  world.ball.x = x;
  world.ball.y = y;
  world.ball.vx = vx;
  world.ball.vy = vy;
  world.ball.z = 0;
  world.ball.vz = 0;
}

function place(world, team, role, x, y) {
  const p = world.players.find((q) => q.team === team && q.role === role && !q.placed);
  if (!p) return;
  p.placed = true;
  p.x = x;
  p.y = y;
  p.faceX = team === 'home' ? 1 : -1;
  p.faceY = 0;
}

export function applyShot(world, name, seed) {
  // Clear any placement flags from a previous scene.
  for (const p of world.players) p.placed = false;
  const cx = PITCH.width / 2;
  const cy = PITCH.height / 2;
  if (name === 'start') {
    resetPositions(world, 'home');
    world.phase = 'countdown';
    world.countdown = 3;
    world.clock = 120;
    world.score = { home: 0, away: 0 };
    // No banner here: the countdown overlay already says "Siap…".
    return;
  }
  if (name === 'play') {
    resetPositions(world, 'home');
    world.phase = 'play';
    world.clock = 72;
    world.score = { home: 1, away: 0 };
    world.crowd = 0.55;
    // A mid-attack: home forward dribbling at the box, defenders closing in.
    place(world, 'home', 'fw', cx + 150, cy - 30);
    place(world, 'home', 'mf', cx + 40, cy + 90);
    place(world, 'home', 'df', cx - 130, cy - 110);
    place(world, 'home', 'df', cx - 130, cy + 120);
    place(world, 'away', 'df', cx + 190, cy + 40);
    place(world, 'away', 'df', cx + 210, cy - 80);
    place(world, 'away', 'mf', cx + 60, cy - 60);
    place(world, 'away', 'fw', cx - 60, cy + 30);
    place(world, 'away', 'gk', PITCH.width - PITCH.margin - 30, cy + 20);
    place(world, 'home', 'gk', PITCH.margin + 30, cy);
    const fw = world.players.find((p) => p.team === 'home' && p.role === 'fw');
    world.ball.owner = fw;
    // In shot mode nothing ticks, so put the ball at the forward's feet.
    world.ball.x = fw.x + 19;
    world.ball.y = fw.y;
    world.controlledIndex = world.players.indexOf(fw);
    return;
  }
  if (name === 'goal') {
    resetPositions(world, 'home');
    world.phase = 'goal';
    world.phaseTime = 0.6;
    world.clock = 47;
    world.score = { home: 2, away: 1 };
    world.crowd = 1;
    world.banner = { text: 'GOOOL!', sub: 'Garuda Senja mencetak gol — 2 : 1', until: 99 };
    place(world, 'home', 'fw', PITCH.width - PITCH.margin - 190, cy - 40);
    place(world, 'home', 'mf', PITCH.width - PITCH.margin - 260, cy + 70);
    place(world, 'away', 'gk', PITCH.width - PITCH.margin - 26, cy + 50);
    place(world, 'away', 'df', PITCH.width - PITCH.margin - 120, cy - 90);
    setBall(world, PITCH.width - PITCH.margin - 40, cy + 10, 0, 0);
    for (let i = 0; i < 90; i += 1) {
      world.confetti.push({
        x: PITCH.width - PITCH.margin - 320 + world.random() * 300,
        y: cy - 180 + world.random() * 300,
        vx: 0,
        vy: 0,
        color: ['#ff7a1a', '#ffd23f', '#ffffff', '#37d67a'][i % 4],
        size: 4 + (i % 3),
        life: 99,
      });
    }
    return;
  }
  if (name === 'end') {
    resetPositions(world, 'home');
    world.phase = 'fulltime';
    world.clock = 0;
    world.score = { home: 3, away: 2 };
    world.crowd = 0.9;
    return;
  }
  return false;
}
