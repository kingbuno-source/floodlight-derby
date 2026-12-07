// main.js — boot, the match loop, goal celebrations, full time, and the
// deterministic staging states used to take the entry's screenshots.
import {
  createMatchState, resetPositions, showBanner, TEAMS, CENTRE,
} from "./match-state.js";
import { stepBall, tryCollectBall } from "./ball-physics.js";
import { updateTeamAi } from "./team-ai.js";
import { attachInput, updateControlledPlayer } from "./input-controls.js";
import { createCrowdAudio } from "./crowd-audio.js";
import { drawStands, drawPitch } from "./render-pitch.js";
import {
  drawPlayersAndBall, spawnGoalConfetti, stepConfetti,
} from "./render-players.js";
import {
  drawScoreboard, drawStaminaAndPower, drawBannerAndMessage,
  drawMenu, drawFullTime, drawPaused,
} from "./hud-scoreboard.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const state = createMatchState();
const sounds = createCrowdAudio();
resetPositions(state, 0);

function startMatch() {
  state.score = [0, 0];
  state.elapsed = 0;
  state.stats = { shots: [0, 0], passes: [0, 0], possession: [0, 0] };
  state.confetti = [];
  state.banner = "";
  resetPositions(state, 0);
  state.phase = "play";
  state.crowdEnergy = 0.45;
  sounds.whistle(1);
  showBanner(state, "KICK OFF!", "Lagoon Rovers vs Ember Athletic", 1.6);
}

function onGoal(teamIndex) {
  state.score[teamIndex] += 1;
  state.phase = "goal";
  state.restartTimer = 3.2;
  state.kickoffTeam = 1 - teamIndex;
  state.crowdEnergy = 1;
  spawnGoalConfetti(state, teamIndex);
  for (const player of state.players) {
    if (player.team === teamIndex) player.celebrate = 3;
  }
  showBanner(state,
    teamIndex === 0 ? "GOAL! LAGOON!" : "GOAL — EMBER",
    `${TEAMS[0].name} ${state.score[0]} - ${state.score[1]} ${TEAMS[1].name}`,
    3);
  sounds.whistle(1);
  if (teamIndex === 0) sounds.crowdRoar(); else sounds.crowdGroan();
}

function endMatch() {
  state.phase = "fulltime";
  state.crowdEnergy = state.score[0] >= state.score[1] ? 1 : 0.4;
  if (state.score[0] > state.score[1]) spawnGoalConfetti(state, 0);
  sounds.whistle(3);
  sounds.crowdRoar();
}

function stepMatch(dt) {
  state.time += dt;
  state.crowdEnergy = Math.max(0.22, state.crowdEnergy - dt * 0.1);
  stepConfetti(state, dt);
  for (const player of state.players) {
    player.celebrate = Math.max(0, player.celebrate - dt);
    player.lunge = Math.max(0, (player.lunge || 0) - dt);
  }
  if (state.phase === "goal") {
    state.restartTimer -= dt;
    if (state.restartTimer <= 0) {
      resetPositions(state, state.kickoffTeam);
      state.phase = "play";
      sounds.whistle(1);
    }
    return;
  }
  if (state.phase !== "play") return;

  state.elapsed += dt;
  if (state.elapsed >= state.matchMinutes * 60) { endMatch(); return; }
  if (state.ball.owner) state.stats.possession[state.ball.owner.team] += dt;

  updateControlledPlayer(state, dt);
  updateTeamAi(state, dt, sounds);
  const events = stepBall(state, dt);
  tryCollectBall(state, (player) => {
    if (player.team === 0) state.controlled = player;
  });
  for (const event of events) {
    if (event === "post") sounds.postClang();
    if (event.startsWith("goal:")) onGoal(Number(event.slice(5)));
  }
}

function draw() {
  drawStands(ctx, state);
  drawPitch(ctx);
  drawPlayersAndBall(ctx, state);
  drawScoreboard(ctx, state);
  drawStaminaAndPower(ctx, state);
  if (state.phase === "menu") drawMenu(ctx, state);
  if (state.phase === "fulltime") drawFullTime(ctx, state);
  if (state.phase === "paused") drawPaused(ctx);
  drawBannerAndMessage(ctx, state);
}

let lastStamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  if (state.phase !== "paused" && !state.staged) stepMatch(dt);
  else if (state.staged) { state.time += dt; stepConfetti(state, dt); }
  draw();
  requestAnimationFrame(frame);
}

attachInput(state, canvas, {
  sounds,
  firstInput: () => sounds.firstInput(),
  startMatch,
  togglePause() {
    if (state.phase === "play") state.phase = "paused";
    else if (state.phase === "paused") state.phase = "play";
  },
  menuClick(x, y) {
    if (state.phase === "menu") {
      if (y > 292 && y < 346) {
        state.difficulty = Math.max(0, Math.min(2, Math.floor((x - 310) / 230)));
      } else if (y > 362 && y < 416) {
        state.matchMinutes = [2, 4, 6][Math.max(0, Math.min(2,
          Math.floor((x - 310) / 230)))];
      } else if (y > 442 && y < 510 && x > 450 && x < 830) {
        startMatch();
      }
    } else if (state.phase === "fulltime"
      && y > 446 && y < 510 && x > 450 && x < 830) {
      startMatch();
    }
  },
});

// --- Screenshot staging: real game state, posed for the camera. ---
function place(team, slot, x, y, heading) {
  const player = state.players.find((p) => p.team === team && p.slot === slot);
  player.x = x;
  player.y = y;
  player.heading = heading || 0;
  player.vx = 60;
  player.vy = 0;
  return player;
}

function stageCommon(score, elapsedFraction) {
  state.phase = "play";
  state.score = score;
  state.matchMinutes = 4;
  state.elapsed = elapsedFraction * 4 * 60;
  state.crowdEnergy = 0.55;
  state.stats = {
    shots: [7, 5], passes: [38, 31], possession: [132, 108],
  };
}

function stageCover() {
  stageCommon([2, 1], 0.704); // clock reads about 63:24
  place(0, 0, 122, 380); place(0, 1, 300, 250); place(0, 2, 315, 505);
  place(0, 3, 520, 300); place(0, 4, 545, 470);
  const carrier = place(0, 5, 760, 345, -0.25);
  place(0, 6, 880, 520, -0.4);
  place(1, 0, 1158, 372); place(1, 1, 985, 245); place(1, 2, 975, 500);
  place(1, 3, 820, 430, 3.0); place(1, 4, 395, 195, 2.8);
  place(1, 5, 430, 380, 3.1); place(1, 6, 700, 585, 2.9);
  state.ball.owner = carrier;
  state.ball.x = 786; state.ball.y = 338;
  state.ball.trail = Array.from({ length: 12 }, (_, i) => ({
    x: 700 + i * 7.5, y: 362 - i * 2.2, z: 0,
  }));
  state.controlled = carrier;
  carrier.stamina = 0.72;
  state.mouse = { x: 1010, y: 300, down: false };
  state.message = "Shape the move — through-ball on!";
  state.messageUntil = state.time + 999;
}

function stageGoal() {
  stageCover();
  state.score = [3, 1];
  state.phase = "goal";
  state.crowdEnergy = 1;
  state.message = "";
  state.ball.owner = null;
  state.ball.x = 1216; state.ball.y = 384; state.ball.z = 26;
  state.ball.trail = Array.from({ length: 12 }, (_, i) => ({
    x: 1050 + i * 15, y: 410 - i * 2.4, z: i * 2.4,
  }));
  const keeper = state.players.find((p) => p.team === 1 && p.slot === 0);
  keeper.x = 1146; keeper.y = 430; keeper.dive = 1;
  for (const player of state.players) {
    if (player.team === 0 && player.slot > 2) player.celebrate = 3;
  }
  spawnGoalConfetti(state, 0);
  for (const piece of state.confetti) piece.y += 210;
  showBanner(state, "GOAL! LAGOON!", "LAGOON 3 - 1 EMBER", 999);
}

function stageAttack() {
  stageCommon([2, 1], 0.82);
  place(0, 0, 122, 380); place(0, 1, 360, 235); place(0, 2, 375, 520);
  place(0, 3, 610, 300); place(0, 4, 630, 475);
  const shooter = place(0, 5, 905, 415, -0.18);
  place(0, 6, 990, 545, -0.5);
  place(1, 0, 1140, 345); place(1, 1, 1015, 300, 3.0);
  place(1, 2, 1005, 480, 3.1); place(1, 3, 840, 250, 2.9);
  place(1, 4, 760, 540, 3.0); place(1, 5, 520, 385, 3.1);
  place(1, 6, 425, 200, 2.8);
  const keeper = state.players.find((p) => p.team === 1 && p.slot === 0);
  keeper.dive = -0.9;
  state.ball.owner = null;
  state.ball.x = 1018; state.ball.y = 392; state.ball.z = 42;
  state.ball.trail = Array.from({ length: 13 }, (_, i) => ({
    x: 925 + i * 7.8, y: 416 - i * 2.0, z: i * 3.5,
  }));
  state.controlled = shooter;
  shooter.stamina = 0.58;
  state.charging = true;
  state.charge = 0.82;
  state.mouse = { x: 1160, y: 372, down: false };
  state.message = "Shot rises toward the top corner!";
  state.messageUntil = state.time + 999;
}

function stageFullTime() {
  stageCover();
  state.score = [3, 1];
  state.elapsed = state.matchMinutes * 60;
  state.phase = "fulltime";
  state.message = "";
  state.ball.owner = null;
  state.ball.x = CENTRE.x; state.ball.y = CENTRE.y + 6;
  spawnGoalConfetti(state, 0);
  for (const piece of state.confetti) piece.y += 90;
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) {
  state.staged = shot;
  ({ cover: stageCover, goal: stageGoal, attack: stageAttack,
    fulltime: stageFullTime }[shot] || stageCover)();
}

window.floodlightGame = { state, startMatch, endMatch };
requestAnimationFrame(frame);
