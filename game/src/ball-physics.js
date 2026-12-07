// ball-physics.js — a pass that travels, a shot that rises, posts that ring,
// goals, throw-ins, corners and goal kicks.
import { PITCH, GOAL, TEAMS, showMessage } from "./match-state.js";

export const POSTS = [
  { x: PITCH.left, y: GOAL.top },
  { x: PITCH.left, y: GOAL.bottom },
  { x: PITCH.right, y: GOAL.top },
  { x: PITCH.right, y: GOAL.bottom },
];

export function kickBall(state, from, targetX, targetY, speed, lift) {
  const ball = state.ball;
  const dx = targetX - ball.x;
  const dy = targetY - ball.y;
  const dist = Math.max(1, Math.hypot(dx, dy));
  ball.vx = (dx / dist) * speed;
  ball.vy = (dy / dist) * speed;
  ball.vz = lift || 0;
  ball.owner = null;
  ball.lastTouch = from.team;
  ball.spin += speed * 0.02;
  return dist;
}

export function passToTeammate(state, from, mate, through) {
  const lead = through ? 120 : 26;
  const tx = mate.x + TEAMS[mate.team].attackDir * lead + mate.vx * 0.35;
  const ty = mate.y + mate.vy * 0.35;
  const dist = Math.hypot(tx - state.ball.x, ty - state.ball.y);
  kickBall(state, from, tx, ty, Math.min(760, 300 + dist * 1.55), 0);
  state.stats.passes[from.team] += 1;
  state.ball.shotBy = -1;
}

export function shootAtGoal(state, from, aimY, power) {
  const goalX = TEAMS[from.team].attackDir > 0 ? PITCH.right + 18 : PITCH.left - 18;
  const speed = 620 + power * 620;
  kickBall(state, from, goalX, aimY, speed, 120 + power * 260);
  state.stats.shots[from.team] += 1;
  state.ball.shotBy = from.team;
}

function bounceOffPosts(state, events) {
  const ball = state.ball;
  for (const post of POSTS) {
    const dx = ball.x - post.x;
    const dy = ball.y - post.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 0 && dist < 15 && ball.z < 46) {
      const nx = dx / dist;
      const ny = dy / dist;
      const dot = ball.vx * nx + ball.vy * ny;
      if (dot < 0) {
        ball.vx = (ball.vx - 2 * dot * nx) * 0.72;
        ball.vy = (ball.vy - 2 * dot * ny) * 0.72;
        ball.x = post.x + nx * 16;
        ball.y = post.y + ny * 16;
        events.push("post");
        showMessage(state, "OFF THE POST!", 1.6);
      }
    }
  }
}

function awardRestart(state, kind, team, x, y) {
  const taker = state.players
    .filter((p) => p.team === team && p.role !== "keeper")
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
  taker.x = x;
  taker.y = y;
  state.ball.x = x + TEAMS[team].attackDir * 18;
  state.ball.y = y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.owner = taker;
  state.ball.lastTouch = team;
  state.ball.shotBy = -1;
  if (team === 0) state.controlled = taker;
  showMessage(state, kind, 2);
}

// Moves the loose ball; returns events: "goal:0" | "goal:1" | "post" | "out".
export function stepBall(state, dt) {
  const ball = state.ball;
  const events = [];
  if (ball.owner) {
    const owner = ball.owner;
    const dribble = 24;
    ball.x = owner.x + Math.cos(owner.heading || 0) * dribble;
    ball.y = owner.y + Math.sin(owner.heading || 0) * dribble + 8;
    ball.z = 0;
    ball.vx = owner.vx;
    ball.vy = owner.vy;
    pushTrail(state);
    return events;
  }

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz > 0) {
    ball.z += ball.vz * dt;
    ball.vz -= 900 * dt;
    if (ball.z <= 0) { ball.z = 0; ball.vz = Math.abs(ball.vz) > 90 ? -ball.vz * 0.42 : 0; }
  }
  const friction = ball.z > 2 ? 0.995 : Math.pow(0.32, dt);
  ball.vx *= friction;
  ball.vy *= friction;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.05;
  pushTrail(state);
  bounceOffPosts(state, events);

  const inMouth = ball.y > GOAL.top + 6 && ball.y < GOAL.bottom - 6 && ball.z < 52;
  if (ball.x > PITCH.right + 8 && inMouth) { events.push("goal:0"); return events; }
  if (ball.x < PITCH.left - 8 && inMouth) { events.push("goal:1"); return events; }

  if (ball.y < PITCH.top - 6 || ball.y > PITCH.bottom + 6) {
    const team = 1 - ball.lastTouch;
    const y = ball.y < PITCH.top ? PITCH.top + 14 : PITCH.bottom - 14;
    awardRestart(state, `Throw-in — ${TEAMS[team].name}`, team,
      Math.max(PITCH.left + 30, Math.min(PITCH.right - 30, ball.x)), y);
    events.push("out");
    return events;
  }
  if (ball.x < PITCH.left - 10 || ball.x > PITCH.right + 10) {
    const defendingLeft = ball.x < PITCH.left;
    const defendingTeam = defendingLeft ? 0 : 1;
    if (ball.lastTouch === defendingTeam) {
      const team = 1 - defendingTeam;
      const cx = defendingLeft ? PITCH.left + 26 : PITCH.right - 26;
      const cy = ball.y < (PITCH.top + PITCH.bottom) / 2 ? PITCH.top + 26 : PITCH.bottom - 26;
      awardRestart(state, `Corner — ${TEAMS[team].name}`, team, cx, cy);
    } else {
      const gx = defendingLeft ? PITCH.left + 70 : PITCH.right - 70;
      awardRestart(state, `Goal kick — ${TEAMS[defendingTeam].name}`,
        defendingTeam, gx, (PITCH.top + PITCH.bottom) / 2);
    }
    events.push("out");
  }
  return events;
}

function pushTrail(state) {
  const ball = state.ball;
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > 14) ball.trail.shift();
}

// A loose ball is collected by the first outfielder close enough to control it.
export function tryCollectBall(state, onCollect) {
  const ball = state.ball;
  if (ball.owner || ball.z > 34) return;
  const speed = Math.hypot(ball.vx, ball.vy);
  for (const player of state.players) {
    if (player.role === "keeper") continue;
    const dist = Math.hypot(player.x - ball.x, player.y - ball.y);
    const reach = speed > 520 ? 17 : 27;
    if (dist < reach) {
      if (speed > 700 && player.team !== ball.shotBy) {
        // Too hot to hold: it ricochets off the defender.
        ball.vx = -ball.vx * 0.34 + (Math.random() - 0.5) * 160;
        ball.vy = -ball.vy * 0.34 + (Math.random() - 0.5) * 220;
        ball.lastTouch = player.team;
        return;
      }
      ball.owner = player;
      ball.lastTouch = player.team;
      ball.shotBy = -1;
      player.heading = Math.atan2(
        player.team === 0 ? 0.001 : -0.001,
        TEAMS[player.team].attackDir,
      );
      onCollect(player);
      return;
    }
  }
}
