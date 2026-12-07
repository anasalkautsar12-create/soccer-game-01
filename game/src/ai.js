// Senja Cup — the brains of the eleven players the human does not control:
// teammates hold a shape and support the ball, opponents press and shoot,
// and each goalkeeper guards his own line. All of it is steering, no cheating:
// the AI moves at the same speeds and obeys the same stamina as the player.
import { PITCH, AI, PLAYER } from './config.js';

export function formationSpot(player, ball, teamAttacksRight) {
  // A 5-a-side shape: goalkeeper, two defenders, two forwards. Everyone
  // drifts a little toward the ball so the team feels alive.
  const home = teamAttacksRight;
  const dir = home ? 1 : -1;
  const baseX = home ? PITCH.left + 90 : PITCH.right - 90;
  const spread = AI.supportSpread;
  const spots = [
    { x: baseX + dir * -40, y: PITCH.centerY },
    { x: baseX + dir * 210, y: PITCH.centerY - 150 },
    { x: baseX + dir * 210, y: PITCH.centerY + 150 },
    { x: baseX + dir * 430, y: PITCH.centerY - 90 },
    { x: baseX + dir * 430, y: PITCH.centerY + 90 },
  ];
  const spot = spots[player.slot] || spots[0];
  const pull = 0.18;
  return {
    x: spot.x + (ball.x - spot.x) * pull,
    y: spot.y + (ball.y - spot.y) * pull,
  };
}

export function steerToward(player, tx, ty, sprint, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 6) return { x: 0, y: 0 };
  return { x: dx / dist, y: dy / dist, sprint };
}

export function keeperTarget(keeper, ball, teamAttacksRight) {
  const lineX = teamAttacksRight ? PITCH.left + 26 : PITCH.right - 26;
  const ballDist = Math.hypot(ball.x - keeper.x, ball.y - keeper.y);
  if (ballDist < AI.keeperRushDistance && Math.abs(ball.y - PITCH.centerY) < 170) {
    return { x: ball.x, y: ball.y, rush: true };
  }
  const guardY = PITCH.centerY + (ball.y - PITCH.centerY) * 0.42;
  return {
    x: lineX,
    y: Math.max(PITCH.goalMouthTop + 20, Math.min(PITCH.goalMouthBottom - 20, guardY)),
    rush: false,
  };
}

export function aiMove(player, context, dt) {
  const { ball, opponents, ownGoalX, attackGoalX, teamAttacksRight, hasBall } = context;
  if (player.role === 'keeper') {
    const target = keeperTarget(player, ball, teamAttacksRight);
    return steerToward(player, target.x, target.y, target.rush, dt);
  }
  if (hasBall) {
    // With the ball: dribble at the goal, shoot when close enough.
    const dx = attackGoalX - player.x;
    const dy = PITCH.centerY - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < AI.shootDistance) {
      return { x: 0, y: 0, shoot: true, aimY: PITCH.centerY + (player.y > PITCH.centerY ? -70 : 70) };
    }
    return { x: dx / dist, y: dy / dist, sprint: dist > 120 };
  }
  // Without the ball: the closest outfield player presses it, the rest hold
  // the shape and stay goal-side of their mark.
  const nearest = context.presser === player;
  if (nearest) {
    return steerToward(player, ball.x, ball.y, true, dt);
  }
  const spot = formationSpot(player, ball, teamAttacksRight);
  return steerToward(player, spot.x, spot.y, false, dt);
}

export function nearestTo(players, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const p of players) {
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function pickPresser(outfield, ball) {
  return nearestTo(outfield, ball.x, ball.y);
}
