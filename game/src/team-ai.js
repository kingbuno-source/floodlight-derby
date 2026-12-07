// team-ai.js — teammates shape a move, opponents press and mark, and the
// keeper tracks the ball and dives at shots.
import { PITCH, GOAL, TEAMS, homeSpot } from "./match-state.js";
import { passToTeammate, shootAtGoal } from "./ball-physics.js";

const DIFFICULTY = [
  { pressSpeed: 168, carrierSpeed: 150, thinkEvery: 1.15, tackleRange: 30 },
  { pressSpeed: 198, carrierSpeed: 178, thinkEvery: 0.85, tackleRange: 34 },
  { pressSpeed: 228, carrierSpeed: 205, thinkEvery: 0.6, tackleRange: 38 },
];

export function movePlayerToward(player, tx, ty, speed, dt) {
  const dx = tx - player.x;
  const dy = ty - player.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 4) { player.vx *= 0.7; player.vy *= 0.7; return; }
  const step = Math.min(dist, speed * dt);
  player.vx = (dx / dist) * speed;
  player.vy = (dy / dist) * speed;
  player.x += (dx / dist) * step;
  player.y += (dy / dist) * step;
  player.heading = Math.atan2(dy, dx);
  player.face = dx >= 0 ? 1 : -1;
  player.runPhase += dt * (6 + speed * 0.045);
  player.x = Math.max(PITCH.left - 26, Math.min(PITCH.right + 26, player.x));
  player.y = Math.max(PITCH.top - 10, Math.min(PITCH.bottom + 10, player.y));
}

function shiftedHome(state, player) {
  const home = homeSpot(player.team, player.slot);
  const ballPull = (state.ball.x - (PITCH.left + PITCH.right) / 2) * 0.22;
  const dir = TEAMS[player.team].attackDir;
  const ownBall = state.ball.owner && state.ball.owner.team === player.team;
  return {
    x: home.x + ballPull + (ownBall ? dir * 46 : -dir * 18),
    y: home.y + (state.ball.y - home.y) * 0.14,
  };
}

function lagoonSupportRuns(state, dt) {
  for (const player of state.players) {
    if (player.team !== 0 || player === state.controlled) continue;
    if (player.role === "keeper") { keeperPosition(state, player, dt); continue; }
    const target = shiftedHome(state, player);
    // Forwards bend their run beyond the ball to offer the through-ball.
    if (player.role === "forward" && state.ball.owner?.team === 0) {
      target.x = Math.max(target.x, state.ball.x + 150);
      target.y += player.slot === 5 ? -36 : 36;
    }
    movePlayerToward(player, target.x, target.y, 176, dt);
  }
}

function emberShapeAndPress(state, dt) {
  const level = DIFFICULTY[state.difficulty];
  const carrier = state.ball.owner;
  const outfield = state.players.filter(
    (p) => p.team === 1 && p.role !== "keeper",
  );
  const byBall = [...outfield].sort(
    (a, b) => Math.hypot(a.x - state.ball.x, a.y - state.ball.y)
      - Math.hypot(b.x - state.ball.x, b.y - state.ball.y),
  );
  for (const player of state.players) {
    if (player.team !== 1) continue;
    if (player.role === "keeper") { keeperPosition(state, player, dt); continue; }
    if (player === carrier) continue; // handled by emberCarrierDecides
    const pressRank = byBall.indexOf(player);
    if (carrier && carrier.team === 0 && pressRank === 0) {
      // First man presses the ball, goal-side.
      movePlayerToward(player, carrier.x + 20, carrier.y, level.pressSpeed, dt);
      tryAiTackle(state, player, carrier);
    } else if (carrier && carrier.team === 0 && pressRank === 1) {
      // Second man screens the pass lane toward goal.
      movePlayerToward(player,
        (carrier.x + PITCH.right) / 2, (carrier.y + state.ball.y) / 2,
        level.pressSpeed * 0.9, dt);
    } else {
      const target = shiftedHome(state, player);
      movePlayerToward(player, target.x, target.y, 172, dt);
    }
  }
}

function tryAiTackle(state, tackler, carrier) {
  const level = DIFFICULTY[state.difficulty];
  if (tackler.tackleCooldown > 0) return;
  const dist = Math.hypot(tackler.x - carrier.x, tackler.y - carrier.y);
  if (dist < level.tackleRange) {
    tackler.tackleCooldown = 1.6;
    if (Math.random() < 0.42 + state.difficulty * 0.1) {
      state.ball.owner = tackler;
      state.ball.lastTouch = 1;
      state.aiThink = 0.45;
    }
  }
}

// Ember's carrier dribbles, looks for a pass, and shoots when the angle opens.
export function emberCarrierDecides(state, dt, sounds) {
  const carrier = state.ball.owner;
  if (!carrier || carrier.team !== 1) return;
  const level = DIFFICULTY[state.difficulty];
  const goalX = PITCH.left;
  const goalY = (GOAL.top + GOAL.bottom) / 2;
  const distGoal = Math.hypot(carrier.x - goalX, carrier.y - goalY);
  const weave = Math.sin(state.time * 2.1 + carrier.slot) * 90;
  movePlayerToward(carrier, goalX + 60, goalY + weave * 0.4,
    level.carrierSpeed, dt);

  state.aiThink -= dt;
  if (state.aiThink > 0) return;
  state.aiThink = level.thinkEvery;
  const mates = state.players.filter(
    (p) => p.team === 1 && p !== carrier && p.role !== "keeper",
  );
  const openMate = mates
    .filter((m) => m.x < carrier.x - 40)
    .sort((a, b) => a.x - b.x)[0];
  if (distGoal < 330 && Math.abs(carrier.y - goalY) < 190) {
    const aimY = goalY + (Math.random() < 0.5 ? -38 : 38)
      + (Math.random() - 0.5) * 30;
    shootAtGoal(state, carrier, aimY, 0.55 + Math.random() * 0.35);
    sounds.kick(0.9);
  } else if (openMate && Math.random() < 0.62) {
    passToTeammate(state, carrier, openMate, Math.random() < 0.3);
    sounds.kick(0.45);
  }
}

export function keeperPosition(state, keeper, dt) {
  const dir = TEAMS[keeper.team].attackDir;
  const lineX = dir > 0 ? PITCH.left + 34 : PITCH.right - 34;
  const ball = state.ball;
  const coming = !ball.owner
    && Math.sign(ball.vx) === -dir
    && Math.abs(ball.vx) > 380
    && Math.abs(ball.x - lineX) < 330;
  if (coming) {
    // Predict where the shot crosses the line, then dive at it.
    const t = Math.abs((lineX - ball.x) / ball.vx);
    const crossY = ball.y + ball.vy * t;
    keeper.dive = Math.max(-1, Math.min(1, (crossY - keeper.y) / 60));
    movePlayerToward(keeper, lineX, crossY, 430, dt);
    if (Math.hypot(keeper.x - ball.x, keeper.y - ball.y) < 34 && ball.z < 58) {
      ball.vx = dir * (260 + Math.random() * 160);
      ball.vy = (Math.random() - 0.5) * 420;
      ball.vz = 130;
      ball.lastTouch = keeper.team;
      ball.shotBy = -1;
      state.crowdEnergy = Math.min(1, state.crowdEnergy + 0.35);
    }
    return;
  }
  keeper.dive *= Math.pow(0.02, dt);
  const trackY = Math.max(GOAL.top + 18, Math.min(GOAL.bottom - 18,
    (GOAL.top + GOAL.bottom) / 2 + (ball.y - (GOAL.top + GOAL.bottom) / 2) * 0.42));
  const stepOut = Math.abs(ball.x - lineX) < 260 ? dir * 26 : 0;
  movePlayerToward(keeper, lineX + stepOut, trackY, 190, dt);
}

export function updateTeamAi(state, dt, sounds) {
  for (const player of state.players) {
    player.tackleCooldown = Math.max(0, player.tackleCooldown - dt);
    player.stamina = Math.min(1, player.stamina + dt * 0.05);
  }
  lagoonSupportRuns(state, dt);
  emberShapeAndPress(state, dt);
  emberCarrierDecides(state, dt, sounds);
}
