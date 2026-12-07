// Senja Cup — every tunable number for the match, in one place.
// The pitch, the teams, the rules and the controls all live here so the
// other files can stay about logic, not magic numbers.
export const PITCH = {
  width: 960,
  height: 600,
  margin: 46, // grass border around the chalk lines
  goalWidth: 150,
  goalDepth: 26,
  centerRadius: 70,
  boxWidth: 130,
  boxHeight: 260,
};

export const MATCH_SECONDS = 120; // two minutes, then full-time
export const TEAM_SIZE = 5; // four outfield players plus a goalkeeper

export const TEAMS = {
  home: {
    id: 'home',
    name: 'Garuda Senja',
    short: 'GSJ',
    shirt: '#ff7a1a',
    shorts: '#1d3557',
    socks: '#ff7a1a',
    skin: ['#f2c89b', '#c98d5f', '#8d5524'],
    attackDir: 1, // attacks the goal on the right
  },
  away: {
    id: 'away',
    name: 'Elang Biru',
    short: 'ELB',
    shirt: '#0ea5b7',
    shorts: '#123043',
    socks: '#0ea5b7',
    skin: ['#f2c89b', '#c98d5f', '#8d5524'],
    attackDir: -1, // attacks the goal on the left
  },
};

// Formation spots, as fractions of the pitch, for the team attacking right.
// The away team's spots are mirrored by world.js.
export const FORMATION = [
  { x: 0.08, y: 0.5, role: 'gk' },
  { x: 0.3, y: 0.22, role: 'df' },
  { x: 0.3, y: 0.78, role: 'df' },
  { x: 0.48, y: 0.5, role: 'mf' },
  { x: 0.62, y: 0.5, role: 'fw' },
];

export const PLAYER = {
  radius: 13,
  walkSpeed: 165,
  sprintSpeed: 245,
  accel: 900,
  friction: 0.86,
  staminaMax: 100,
  sprintDrain: 34, // stamina lost per second while sprinting
  staminaRegen: 16, // stamina gained back per second while not sprinting
  tiredBelow: 25, // below this, sprint does nothing
  kickPower: 520,
  passSpeed: 430,
  shootSpeed: 760,
  shootChargeMax: 1.1, // seconds of holding to reach a full-power shot
};

export const BALL = {
  radius: 9,
  friction: 0.985, // per frame at 60fps, applied as a power of dt
  bounce: 0.62,
  maxSpeed: 980,
  liftScale: 0.35, // how high a hard shot rises (visual only)
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  pass: ['KeyX', 'KeyJ'],
  shoot: ['Space', 'KeyZ', 'KeyK'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  pause: ['KeyP', 'Escape'],
  restart: ['KeyR'],
  start: ['Enter', 'Space'],
  mute: ['KeyM'],
};

export const COLORS = {
  skyTop: '#2b1055',
  skyBottom: '#ff7e3d',
  standBack: '#241239',
  standFront: '#1a0b2e',
  grassA: '#3da33d',
  grassB: '#359235',
  chalk: 'rgba(255,255,255,0.92)',
  line: 'rgba(255,255,255,0.85)',
};
