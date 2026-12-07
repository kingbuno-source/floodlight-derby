// render-pitch.js — evening floodlights, packed stands with banners, and a
// striped, fully marked pitch with two netted goals.
import { VIEW, PITCH, GOAL, CENTRE } from "./match-state.js";

const CROWD_COLOURS = ["#f4d35e", "#ee964b", "#faf0ca", "#0d3b66", "#f95738",
  "#7bd3c7", "#e8e8e8", "#c86b98", "#5aa469", "#f2f2f2"];

function seeded(i) {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function drawStands(ctx, state) {
  // Night sky and the far stand behind the top touchline.
  const sky = ctx.createLinearGradient(0, 0, 0, PITCH.top);
  sky.addColorStop(0, "#081426");
  sky.addColorStop(1, "#14304d");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawCrowdBand(ctx, state, 34, 84, 7);
  drawBanner(ctx, 56, 40, "LAGOON ROVERS", "#0fb5a8", "#04222b");
  drawBanner(ctx, 1024, 40, "EMBER ATHLETIC", "#ff5a3c", "#2b0d06");
  drawFloodlight(ctx, 92, 8);
  drawFloodlight(ctx, 1188, 8);
  // Near stand along the bottom edge.
  ctx.fillStyle = "#0d2138";
  ctx.fillRect(0, 664, VIEW.width, 56);
  drawCrowdBand(ctx, state, 668, 716, 4);
}

function drawCrowdBand(ctx, state, top, bottom, rows) {
  const jump = state.crowdEnergy * 5;
  for (let row = 0; row < rows; row++) {
    const y = top + (row / Math.max(1, rows - 1)) * (bottom - top);
    for (let i = 0; i < 118; i++) {
      const n = row * 131 + i * 7 + top;
      const x = 8 + i * 10.8 + seeded(n) * 5;
      const bounce = Math.abs(Math.sin(state.time * 5 + seeded(n + 1) * 6.28))
        * jump * seeded(n + 2);
      ctx.fillStyle = CROWD_COLOURS[Math.floor(seeded(n + 3) * CROWD_COLOURS.length)];
      ctx.beginPath();
      ctx.arc(x, y - bounce, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x - 3.2, y + 3 - bounce, 6.4, 6);
    }
  }
}

function drawBanner(ctx, x, y, text, bg, fg) {
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.roundRect(x, y, 200, 34, 6);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.font = "900 19px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x + 100, y + 18);
}

function drawFloodlight(ctx, x, y) {
  ctx.strokeStyle = "#9fb6c9";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y + 96);
  ctx.lineTo(x, y + 26);
  ctx.stroke();
  const glow = ctx.createRadialGradient(x, y + 18, 2, x, y + 18, 92);
  glow.addColorStop(0, "rgba(255,246,200,0.95)");
  glow.addColorStop(0.25, "rgba(255,240,180,0.35)");
  glow.addColorStop(1, "rgba(255,240,180,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - 92, y - 74, 184, 184);
  ctx.fillStyle = "#fff7d6";
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(x - 16 + c * 16, y + 10 + r * 15, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawPitch(ctx) {
  const w = PITCH.right - PITCH.left;
  const h = PITCH.bottom - PITCH.top;
  // Mowing stripes, lighter under the floodlights in the middle.
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 ? "#1d7a45" : "#239153";
    ctx.fillRect(PITCH.left - 34 + i * ((w + 68) / 12), PITCH.top - 16,
      (w + 68) / 12 + 1, h + 32);
  }
  const sheen = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 60,
    CENTRE.x, CENTRE.y, 720);
  sheen.addColorStop(0, "rgba(255,255,220,0.14)");
  sheen.addColorStop(1, "rgba(0,30,20,0.22)");
  ctx.fillStyle = sheen;
  ctx.fillRect(PITCH.left - 34, PITCH.top - 16, w + 68, h + 32);

  ctx.strokeStyle = "rgba(255,255,255,0.94)";
  ctx.lineWidth = 4;
  ctx.strokeRect(PITCH.left, PITCH.top, w, h);
  line(ctx, CENTRE.x, PITCH.top, CENTRE.x, PITCH.bottom);
  ctx.beginPath();
  ctx.arc(CENTRE.x, CENTRE.y, 78, 0, Math.PI * 2);
  ctx.stroke();
  spot(ctx, CENTRE.x, CENTRE.y);
  drawBox(ctx, PITCH.left, 1);
  drawBox(ctx, PITCH.right, -1);
  for (const [cx, cy, a0] of [
    [PITCH.left, PITCH.top, 0], [PITCH.right, PITCH.top, Math.PI / 2],
    [PITCH.right, PITCH.bottom, Math.PI], [PITCH.left, PITCH.bottom, -Math.PI / 2],
  ]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 18, a0, a0 + Math.PI / 2);
    ctx.stroke();
    // Corner flag.
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3;
    line(ctx, cx, cy, cx, cy - 26);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 26);
    ctx.lineTo(cx + (cx === PITCH.left ? 18 : -18), cy - 19);
    ctx.lineTo(cx, cy - 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.94)";
    ctx.lineWidth = 4;
  }
  drawGoal(ctx, PITCH.left, -1);
  drawGoal(ctx, PITCH.right, 1);
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function spot(ctx, x, y) {
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBox(ctx, goalLineX, dir) {
  const boxW = 150;
  const boxH = 300;
  const y = CENTRE.y - boxH / 2;
  ctx.strokeRect(dir > 0 ? goalLineX : goalLineX - boxW, y, boxW, boxH);
  const sixW = 58;
  const sixH = 170;
  ctx.strokeRect(dir > 0 ? goalLineX : goalLineX - sixW,
    CENTRE.y - sixH / 2, sixW, sixH);
  spot(ctx, goalLineX + dir * 104, CENTRE.y);
  ctx.beginPath();
  ctx.arc(goalLineX + dir * 104, CENTRE.y, 62,
    dir > 0 ? -0.95 : Math.PI - 0.95, dir > 0 ? 0.95 : Math.PI + 0.95);
  ctx.stroke();
}

function drawGoal(ctx, lineX, outward) {
  const backX = lineX + outward * GOAL.depth;
  // Net.
  ctx.fillStyle = "rgba(240,248,255,0.20)";
  ctx.fillRect(Math.min(lineX, backX), GOAL.top, GOAL.depth, GOAL.bottom - GOAL.top);
  ctx.strokeStyle = "rgba(255,255,255,0.4)";
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const x = lineX + outward * (GOAL.depth / 5) * i;
    line(ctx, x, GOAL.top, x, GOAL.bottom);
  }
  for (let i = 1; i < 7; i++) {
    const y = GOAL.top + ((GOAL.bottom - GOAL.top) / 7) * i;
    line(ctx, lineX, y, backX, y);
  }
  // Posts and bar, bright enough to read at thumbnail size.
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  line(ctx, lineX, GOAL.top, lineX, GOAL.bottom);
  line(ctx, lineX, GOAL.top, backX, GOAL.top + 8);
  line(ctx, lineX, GOAL.bottom, backX, GOAL.bottom - 8);
  ctx.fillStyle = "#ffffff";
  for (const y of [GOAL.top, GOAL.bottom]) {
    ctx.beginPath();
    ctx.arc(lineX, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineCap = "butt";
}
