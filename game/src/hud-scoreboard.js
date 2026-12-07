// hud-scoreboard.js — the big scoreboard and clock, stamina and shot-power
// bars, goal banners, the menu and the full-time result panel.
import { VIEW, TEAMS, clockText } from "./match-state.js";

function panel(ctx, x, y, w, h, radius, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function text(ctx, value, x, y, font, colour, align) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = align || "center";
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

export function drawScoreboard(ctx, state) {
  const cx = VIEW.width / 2;
  panel(ctx, cx - 300, 8, 600, 66, 14, "rgba(4,18,30,0.92)");
  ctx.strokeStyle = "#ffe45e";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - 300, 8, 600, 66, 14);
  ctx.stroke();
  // Team chips in kit colours.
  panel(ctx, cx - 288, 18, 168, 46, 9, TEAMS[0].shirt);
  panel(ctx, cx + 120, 18, 168, 46, 9, TEAMS[1].shirt);
  text(ctx, "LAGOON", cx - 204, 42, "900 27px 'Trebuchet MS', sans-serif", "#ffffff");
  text(ctx, "EMBER", cx + 204, 42, "900 27px 'Trebuchet MS', sans-serif", "#ffffff");
  text(ctx, `${state.score[0]} - ${state.score[1]}`, cx, 34,
    "900 40px 'Trebuchet MS', sans-serif", "#ffffff");
  text(ctx, clockText(state), cx, 62,
    "900 21px 'Trebuchet MS', sans-serif", "#ffe45e");
}

export function drawStaminaAndPower(ctx, state) {
  const me = state.controlled;
  if (me && state.phase === "play") {
    panel(ctx, 28, 656, 252, 50, 10, "rgba(4,18,30,0.95)");
    text(ctx, `STAMINA  #${me.number}`, 42, 672,
      "900 15px 'Trebuchet MS', sans-serif", "#ffffff", "left");
    panel(ctx, 42, 684, 224, 12, 6, "rgba(255,255,255,0.22)");
    const colour = me.stamina > 0.35 ? "#39e07a" : "#ffb03a";
    panel(ctx, 42, 684, Math.max(10, 224 * me.stamina), 12, 6, colour);
  }
  if (state.charging) {
    const cx = VIEW.width / 2;
    panel(ctx, cx - 170, 604, 340, 44, 10, "rgba(4,18,30,0.9)");
    text(ctx, "SHOT POWER", cx, 618,
      "900 15px 'Trebuchet MS', sans-serif", "#ffffff");
    panel(ctx, cx - 150, 630, 300, 12, 6, "rgba(255,255,255,0.22)");
    panel(ctx, cx - 150, 630, Math.max(10, 300 * state.charge), 12, 6,
      state.charge > 0.8 ? "#ff5a3c" : "#ffe45e");
  }
  // Controls hint strip, always readable along the bottom.
  panel(ctx, 296, 666, 688, 42, 10, "rgba(4,18,30,0.95)");
  text(ctx, "WASD move · Click/J pass · L through · Hold K shoot · Shift sprint · E tackle",
    640, 688, "700 16px 'Trebuchet MS', sans-serif", "#eaf6ff");
}

export function drawBannerAndMessage(ctx, state) {
  if (state.banner && state.time < state.bannerUntil) {
    const cx = VIEW.width / 2;
    panel(ctx, cx - 340, 248, 680, 128, 18, "rgba(4,18,30,0.9)");
    ctx.strokeStyle = "#ffe45e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cx - 340, 248, 680, 128, 18);
    ctx.stroke();
    text(ctx, state.banner, cx, 300,
      "900 62px 'Trebuchet MS', sans-serif", "#ffe45e");
    if (state.bannerSub) {
      text(ctx, state.bannerSub, cx, 348,
        "800 24px 'Trebuchet MS', sans-serif", "#ffffff");
    }
  } else if (state.message && state.time < state.messageUntil) {
    panel(ctx, 400, 132, 480, 42, 10, "rgba(4,18,30,0.9)");
    text(ctx, state.message, 640, 154,
      "900 21px 'Trebuchet MS', sans-serif", "#ffffff");
  }
}

export function drawMenu(ctx, state) {
  const cx = VIEW.width / 2;
  panel(ctx, cx - 410, 150, 820, 420, 22, "rgba(4,18,30,0.93)");
  ctx.strokeStyle = "#ffe45e";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - 410, 150, 820, 420, 22);
  ctx.stroke();
  text(ctx, "FLOODLIGHT DERBY", cx, 212,
    "900 58px 'Trebuchet MS', sans-serif", "#ffe45e");
  text(ctx, "Lagoon Rovers  vs  Ember Athletic — seven a side, one derby night",
    cx, 258, "800 22px 'Trebuchet MS', sans-serif", "#ffffff");
  const levels = ["1  GENTLE", "2  DERBY", "3  FIERCE"];
  levels.forEach((label, i) => {
    const x = cx - 330 + i * 230;
    panel(ctx, x, 292, 200, 54, 12,
      state.difficulty === i ? "#0fb5a8" : "rgba(255,255,255,0.14)");
    text(ctx, label, x + 100, 320,
      "900 23px 'Trebuchet MS', sans-serif", "#ffffff");
  });
  const lengths = [[2, "4  2 MIN"], [4, "5  4 MIN"], [6, "6  6 MIN"]];
  lengths.forEach(([minutes, label], i) => {
    const x = cx - 330 + i * 230;
    panel(ctx, x, 362, 200, 54, 12,
      state.matchMinutes === minutes ? "#ff5a3c" : "rgba(255,255,255,0.14)");
    text(ctx, label, x + 100, 390,
      "900 23px 'Trebuchet MS', sans-serif", "#ffffff");
  });
  panel(ctx, cx - 190, 442, 380, 68, 14, "#ffe45e");
  text(ctx, "KICK OFF  (Enter)", cx, 477,
    "900 31px 'Trebuchet MS', sans-serif", "#17202a");
  text(ctx, "Pass, press and shoot your way through the derby. Stamina is precious.",
    cx, 542, "700 18px 'Trebuchet MS', sans-serif", "#cfe8dc");
}

export function drawFullTime(ctx, state) {
  const cx = VIEW.width / 2;
  const [a, b] = state.score;
  const verdict = a > b ? "LAGOON WIN THE DERBY!"
    : b > a ? "EMBER TAKE THE DERBY" : "HONOURS EVEN";
  panel(ctx, cx - 380, 168, 760, 384, 22, "rgba(4,18,30,0.94)");
  ctx.strokeStyle = "#ffe45e";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(cx - 380, 168, 760, 384, 22);
  ctx.stroke();
  text(ctx, "FULL TIME", cx, 222,
    "900 34px 'Trebuchet MS', sans-serif", "#ffe45e");
  text(ctx, `LAGOON  ${a} - ${b}  EMBER`, cx, 288,
    "900 54px 'Trebuchet MS', sans-serif", "#ffffff");
  text(ctx, verdict, cx, 342,
    "900 30px 'Trebuchet MS', sans-serif", a >= b ? "#39e07a" : "#ff8a70");
  const possTotal = Math.max(1, state.stats.possession[0] + state.stats.possession[1]);
  const poss = Math.round((state.stats.possession[0] / possTotal) * 100);
  text(ctx, `Shots  ${state.stats.shots[0]} - ${state.stats.shots[1]}      `
    + `Passes  ${state.stats.passes[0]} - ${state.stats.passes[1]}      `
    + `Possession  ${poss}% - ${100 - poss}%`,
    cx, 402, "800 23px 'Trebuchet MS', sans-serif", "#eaf6ff");
  panel(ctx, cx - 190, 446, 380, 64, 14, "#ffe45e");
  text(ctx, "REMATCH  (R)", cx, 479,
    "900 29px 'Trebuchet MS', sans-serif", "#17202a");
}

export function drawPaused(ctx) {
  panel(ctx, 440, 300, 400, 110, 16, "rgba(4,18,30,0.92)");
  text(ctx, "PAUSED", 640, 340,
    "900 42px 'Trebuchet MS', sans-serif", "#ffe45e");
  text(ctx, "Press P to play on", 640, 382,
    "800 20px 'Trebuchet MS', sans-serif", "#ffffff");
}
