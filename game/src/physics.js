// Senja Cup — the moving parts: players run, the ball rolls, bounces and
// flies, and a goal is a goal only when the ball crosses the line inside
// the mouth. Everything here is pure numbers, no drawing and no input.
import { PITCH, BALL, PLAYER } from './config.js';

export function clampToPitch(entity, radius) {
  entity.x = Math.max(PITCH.left + radius, Math.min(PITCH.right - radius, entity.x));
  entity.y = Math.max(PITCH.top + radius, Math.min(PITCH.bottom - radius, entity.y));
}

export function movePlayer(player, dir, sprinting, dt) {
  const target = sprinting && player.stamina > 1 ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  const wantX = dir.x * target;
  const wantY = dir.y * target;
  player.vx += (wantX - player.vx) * Math.min(1, PLAYER.accel * dt / target);
  player.vy += (wantY - player.vy) * Math.min(1, PLAYER.accel * dt / target);
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > 4) player.facing = Math.atan2(player.vy, player.vx);
  if (sprinting && speed > 200) {
    player.stamina = Math.max(0, player.stamina - PLAYER.staminaDrain * dt);
  } else {
    player.stamina = Math.min(PLAYER.staminaMax, player.stamina + PLAYER.staminaRegen * dt);
  }
  clampToPitch(player, PLAYER.radius);
}

export function stepBall(ball, dt) {
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const decay = Math.exp(-BALL.friction * dt);
  ball.vx *= decay;
  ball.vy *= decay;
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > BALL.maxSpeed) {
    ball.vx = (ball.vx / speed) * BALL.maxSpeed;
    ball.vy = (ball.vy / speed) * BALL.maxSpeed;
  }
  if (ball.lift > 0) ball.lift = Math.max(0, ball.lift - dt * 1.4);
  // Top and bottom walls always bounce; the end walls bounce everywhere
  // except inside a goal mouth, where the ball flies into the net instead.
  if (ball.y < PITCH.top + BALL.radius) {
    ball.y = PITCH.top + BALL.radius;
    ball.vy = Math.abs(ball.vy);
  }
  if (ball.y > PITCH.bottom - BALL.radius) {
    ball.y = PITCH.bottom - BALL.radius;
    ball.vy = -Math.abs(ball.vy);
  }
  const inMouth = ball.y > PITCH.goalMouthTop && ball.y < PITCH.goalMouthBottom;
  if (ball.x < PITCH.left + BALL.radius && !inMouth) {
    ball.x = PITCH.left + BALL.radius;
    ball.vx = Math.abs(ball.vx);
  }
  if (ball.x > PITCH.right - BALL.radius && !inMouth) {
    ball.x = PITCH.right - BALL.radius;
    ball.vx = -Math.abs(ball.vx);
  }
  return speed;
}

// Returns 'home' or 'away' when the ball has crossed a goal line inside the
// mouth, otherwise null. The caller freezes play on a goal, so the same
// crossing can never be counted twice.
export function goalScored(ball) {
  const inMouth = ball.y > PITCH.goalMouthTop && ball.y < PITCH.goalMouthBottom;
  if (!inMouth) return null;
  if (ball.x < PITCH.left - PITCH.goalDepth) return 'away';
  if (ball.x > PITCH.right + PITCH.goalDepth) return 'home';
  return null;
}

export function ballControlledBy(ball, player) {
  const dx = ball.x - player.x;
  const dy = ball.y - player.y;
  return Math.hypot(dx, dy) < BALL.dribbleDistance + PLAYER.radius * 0.4;
}

export function kickBall(ball, fromX, fromY, angle, speed, lift) {
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
  ball.lift = lift;
  ball.x = fromX + Math.cos(angle) * (PLAYER.radius + BALL.radius + 2);
  ball.y = fromY + Math.sin(angle) * (PLAYER.radius + BALL.radius + 2);
}

export function separatePlayers(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const min = PLAYER.radius * 2 - 2;
  if (dist === 0 || dist >= min) return;
  const push = (min - dist) / 2;
  const nx = dx / dist;
  const ny = dy / dist;
  a.x -= nx * push;
  a.y -= ny * push;
  b.x += nx * push;
  b.y += ny * push;
  clampToPitch(a, PLAYER.radius);
  clampToPitch(b, PLAYER.radius);
}
