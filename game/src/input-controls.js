// input-controls.js — keyboard + mouse: move, pass to feet, through-ball,
// charged shot, sprint on a stamina bar, switch player, press and tackle.
import { PITCH, GOAL, nearestLagoon, showMessage } from "./match-state.js";
import { passToTeammate, shootAtGoal } from "./ball-physics.js";
import { movePlayerToward } from "./team-ai.js";

export function attachInput(state, canvas, hooks) {
  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      event.preventDefault();
    }
    if (!event.repeat) handleKeyPress(state, key, hooks);
    state.keys.add(key);
    hooks.firstInput();
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.toLowerCase();
    state.keys.delete(key);
    if ((key === "k" || key === " ") && state.charging) {
      releaseShot(state, hooks);
    }
  });
  canvas.addEventListener("mousemove", (event) => {
    const rect = canvas.getBoundingClientRect();
    state.mouse.x = ((event.clientX - rect.left) / rect.width) * 1280;
    state.mouse.y = ((event.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener("mousedown", (event) => {
    hooks.firstInput();
    state.mouse.down = true;
    if (state.phase === "menu" || state.phase === "fulltime") {
      hooks.menuClick(state.mouse.x, state.mouse.y);
      return;
    }
    if (state.phase === "play") mousePass(state, hooks);
  });
  window.addEventListener("mouseup", () => { state.mouse.down = false; });
}

function handleKeyPress(state, key, hooks) {
  if (state.phase === "menu") {
    if (key === "1") state.difficulty = 0;
    if (key === "2") state.difficulty = 1;
    if (key === "3") state.difficulty = 2;
    if (key === "4") state.matchMinutes = 2;
    if (key === "5") state.matchMinutes = 4;
    if (key === "6") state.matchMinutes = 6;
    if (key === "enter" || key === " ") hooks.startMatch();
    return;
  }
  if (state.phase === "fulltime") {
    if (key === "r" || key === "enter") hooks.startMatch();
    return;
  }
  if (key === "p") { hooks.togglePause(); return; }
  if (key === "r") { hooks.startMatch(); return; }
  if (state.phase !== "play") return;
  if (key === "j") passInFacingDirection(state, hooks, false);
  if (key === "l") passInFacingDirection(state, hooks, true);
  if (key === "q") switchControlledPlayer(state);
  if (key === "e") pressAndTackle(state, hooks);
  if (key === "k" || key === " ") {
    if (state.ball.owner && state.ball.owner.team === 0) {
      state.charging = true;
      state.charge = 0.15;
    }
  }
}

export function switchControlledPlayer(state) {
  const options = state.players
    .filter((p) => p.team === 0 && p.role !== "keeper")
    .sort((a, b) => Math.hypot(a.x - state.ball.x, a.y - state.ball.y)
      - Math.hypot(b.x - state.ball.x, b.y - state.ball.y));
  const current = options.indexOf(state.controlled);
  state.controlled = options[(current + 1) % Math.min(3, options.length)];
}

function pressAndTackle(state, hooks) {
  const me = state.controlled;
  const carrier = state.ball.owner;
  if (!me || me.tackleCooldown > 0) return;
  me.tackleCooldown = 0.9;
  me.lunge = 0.22;
  if (carrier && carrier.team === 1) {
    const dist = Math.hypot(me.x - carrier.x, me.y - carrier.y);
    if (dist < 52) {
      state.ball.owner = me;
      state.ball.lastTouch = 0;
      showMessage(state, "Won it back!", 1.4);
      hooks.sounds.kick(0.35);
    } else {
      showMessage(state, "Pressing…", 0.9);
    }
  }
}

function bestMateToward(state, angle) {
  const carrier = state.ball.owner;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.team !== 0 || mate === carrier || mate.role === "keeper") continue;
    const mateAngle = Math.atan2(mate.y - carrier.y, mate.x - carrier.x);
    let diff = Math.abs(mateAngle - angle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    const dist = Math.hypot(mate.x - carrier.x, mate.y - carrier.y);
    const score = -diff * 320 - dist * 0.25 + (mate.x - carrier.x) * 0.2;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function passInFacingDirection(state, hooks, through) {
  const carrier = state.ball.owner;
  if (!carrier || carrier.team !== 0) return;
  const aim = Math.atan2(state.mouse.y - carrier.y, state.mouse.x - carrier.x);
  const mate = bestMateToward(state, aim);
  if (!mate) return;
  passToTeammate(state, carrier, mate, through);
  showMessage(state, through ? "Through-ball!" : "Pass to feet", 1.1);
  hooks.sounds.kick(0.45);
}

function mousePass(state, hooks) {
  passInFacingDirection(state, hooks, state.keys.has("shift"));
}

function releaseShot(state, hooks) {
  state.charging = false;
  const carrier = state.ball.owner;
  if (!carrier || carrier.team !== 0 || state.phase !== "play") return;
  const goalY = (GOAL.top + GOAL.bottom) / 2;
  const aimY = Math.max(GOAL.top + 8, Math.min(GOAL.bottom - 8,
    goalY + (state.mouse.y - goalY) * 0.55));
  shootAtGoal(state, carrier, aimY, state.charge);
  showMessage(state, state.charge > 0.75 ? "Rocket of a shot!" : "Shot away!", 1.3);
  hooks.sounds.kick(0.95);
  state.charge = 0;
}

// The controlled Lagoon player: WASD/arrows, Shift sprint drains stamina.
export function updateControlledPlayer(state, dt) {
  if (state.phase !== "play") return;
  if (state.ball.owner && state.ball.owner.team === 0) {
    state.controlled = state.ball.owner;
  } else if (!state.controlled || state.controlled.role === "keeper") {
    state.controlled = nearestLagoon(state);
  }
  const me = state.controlled;
  if (!me) return;
  let dx = 0;
  let dy = 0;
  if (state.keys.has("a") || state.keys.has("arrowleft")) dx -= 1;
  if (state.keys.has("d") || state.keys.has("arrowright")) dx += 1;
  if (state.keys.has("w") || state.keys.has("arrowup")) dy -= 1;
  if (state.keys.has("s") || state.keys.has("arrowdown")) dy += 1;

  const wantSprint = state.keys.has("shift") && me.stamina > 0.04;
  const sprinting = wantSprint && (dx || dy);
  if (sprinting) me.stamina = Math.max(0, me.stamina - dt * 0.34);
  else me.stamina = Math.min(1, me.stamina + dt * 0.16);

  if (state.charging) {
    state.charge = Math.min(1, state.charge + dt * 1.15);
  }
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    const withBall = state.ball.owner === me;
    const base = withBall ? 196 : 218;
    const speed = base * (sprinting ? 1.42 : 1) * (0.72 + me.stamina * 0.28);
    movePlayerToward(me,
      me.x + (dx / length) * 120,
      me.y + (dy / length) * 120,
      speed, dt);
  } else {
    me.vx *= 0.75;
    me.vy *= 0.75;
  }
  me.x = Math.max(PITCH.left - 18, Math.min(PITCH.right + 18, me.x));
  me.y = Math.max(PITCH.top - 6, Math.min(PITCH.bottom + 6, me.y));
}
