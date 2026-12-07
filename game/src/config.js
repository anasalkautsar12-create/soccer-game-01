// Senja Cup — every tunable number for the match lives here, in one place.
// Nothing in this file touches the DOM or the canvas; it only describes the game.
export const PITCH = {
  width: 1280,
  height: 720,
  left: 74,
  right: 1206,
  top: 96,
  bottom: 644,
  goalMouthTop: 272,
  goalMouthBottom: 448,
  goalDepth: 30,
  centerX: 640,
  centerY: 370,
};

export const MATCH_SECONDS = 120;

export const TEAMS = {
  home: {
    key: 'home',
    name: 'Garuda Senja',
    short: 'SEN',
    shirt: '#ff7a1a',
    shirtDark: '#c85a00',
    trim: '#fff3e0',
    attacksRight: true,
  },
  away: {
    key: 'away',
    name: 'Elang Biru',
    short: 'ELA',
    shirt: '#0fb5a8',
    shirtDark: '#087a70',
    trim: '#e0fffa',
    attacksRight: false,
  },
};

export const PLAYER = {
  radius: 14,
  walkSpeed: 255,
  sprintSpeed: 355,
  staminaMax: 100,
  staminaDrain: 34,
  staminaRegen: 20,
  accel: 2400,
  drag: 6.5,
};

export const BALL = {
  radius: 9,
  friction: 1.55,
  maxSpeed: 980,
  dribbleDistance: 26,
  passSpeed: 540,
  shotBase: 400,
  shotExtra: 560,
  chargeSeconds: 0.9,
};

export const AI = {
  pressRadius: 300,
  shootDistance: 270,
  keeperRushDistance: 190,
  stealCooldown: 0.9,
  supportSpread: 150,
};

export const SHOT_PRESETS = ['start', 'play', 'goal', 'end'];
