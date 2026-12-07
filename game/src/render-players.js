// render-players.js — readable kits with numbers, a ball that reads at
// speed (trail, shadow, rising shot), the aim reticle and goal confetti.
import { TEAMS } from "./match-state.js";

export function drawPlayersAndBall(ctx, state) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const player of sorted) {
    if (player === state.controlled && state.phase === "play") {
      drawControlRing(ctx, player, state.time);
    }
    drawPlayer(ctx, player, state);
  }
  drawBall(ctx, state);
  drawAimReticle(ctx, state);
  drawConfetti(ctx, state);
}

function drawControlRing(ctx, player, time) {
  const pulse = 3 + Math.sin(time * 6) * 2;
  ctx.strokeStyle = "#ffe45e";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(player.x, player.y + 24, 24 + pulse, 10 + pulse * 0.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ffe45e";
  ctx.beginPath();
  ctx.moveTo(player.x - 8, player.y - 52);
  ctx.lineTo(player.x + 8, player.y - 52);
  ctx.lineTo(player.x, player.y - 40);
  ctx.fill();
}

function drawPlayer(ctx, player, state) {
  const team = TEAMS[player.team];
  const speed = Math.hypot(player.vx, player.vy);
  const bob = speed > 12 ? Math.abs(Math.sin(player.runPhase)) * 3 : 0;
  const jump = player.celebrate > 0
    ? Math.abs(Math.sin(state.time * 7 + player.slot)) * 16 : 0;
  const diveLean = (player.dive || 0) * 0.85;
  const x = player.x;
  const y = player.y - bob - jump;

  // Shadow stays on the grass while the body rises.
  ctx.fillStyle = "rgba(0,0,0,0.32)";
  ctx.beginPath();
  ctx.ellipse(x, player.y + 25, 19, 6.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(diveLean);
  const stride = speed > 12 ? Math.sin(player.runPhase) * 11 : 4;
  // Legs and boots.
  ctx.strokeStyle = team.socks;
  ctx.lineWidth = 7;
  ctx.lineCap = "round";
  leg(ctx, -5, 10, -5 - stride * 0.6, 24);
  leg(ctx, 5, 10, 5 + stride * 0.6, 24);
  ctx.strokeStyle = "#15151c";
  leg(ctx, -5 - stride * 0.6, 24, -3 - stride * 0.6, 27);
  leg(ctx, 5 + stride * 0.6, 24, 7 + stride * 0.6, 27);
  // Shorts.
  ctx.fillStyle = team.shorts;
  ctx.beginPath();
  ctx.roundRect(-12, 2, 24, 13, 4);
  ctx.fill();
  // Shirt with a bold trim stripe, readable at thumbnail size.
  const shirt = player.role === "keeper"
    ? (player.team === 0 ? "#ffd166" : "#8e6cc8") : team.shirt;
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.roundRect(-14, -22, 28, 27, 8);
  ctx.fill();
  ctx.fillStyle = team.trim;
  ctx.fillRect(-14, -8, 28, 6);
  // Arms swing against the stride; keepers spread theirs wide.
  ctx.strokeStyle = shirt;
  ctx.lineWidth = 7;
  if (player.role === "keeper") {
    leg(ctx, -13, -16, -27, -4 + (player.dive || 0) * 10);
    leg(ctx, 13, -16, 27, -4 - (player.dive || 0) * 10);
  } else {
    leg(ctx, -13, -16, -18, -2 + stride * 0.5);
    leg(ctx, 13, -16, 18, -2 - stride * 0.5);
  }
  // Head and hair.
  ctx.fillStyle = team.skin[player.slot];
  ctx.beginPath();
  ctx.arc(0, -31, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = player.slot % 3 === 0 ? "#101014" : "#3a2a1c";
  ctx.beginPath();
  ctx.arc(0, -34.5, 9.5, Math.PI, Math.PI * 2);
  ctx.fill();
  // Shirt number.
  ctx.fillStyle = player.team === 0 ? "#ffffff" : "#ffffff";
  ctx.font = "900 13px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(player.number), 0, -15);
  ctx.restore();
  ctx.lineCap = "butt";
}

function leg(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawBall(ctx, state) {
  const ball = state.ball;
  // Motion trail so the ball reads at speed.
  ball.trail.forEach((point, i) => {
    const alpha = (i / ball.trail.length) * 0.34;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(point.x, point.y - point.z * 0.55, 4 + i * 0.45, 0, Math.PI * 2);
    ctx.fill();
  });
  // Ground shadow shrinks as a shot rises.
  const lift = Math.min(1, ball.z / 90);
  ctx.fillStyle = `rgba(0,0,0,${(0.36 - lift * 0.18).toFixed(3)})`;
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 9, 13 - lift * 4, 4.5 - lift, 0, 0, Math.PI * 2);
  ctx.fill();
  const drawY = ball.y - ball.z * 0.55;
  const radius = 11 + lift * 5;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(ball.x, drawY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#17202a";
  ctx.lineWidth = 2;
  ctx.stroke();
  // Pentagons that spin with travel.
  ctx.fillStyle = "#17202a";
  for (let i = 0; i < 5; i++) {
    const angle = ball.spin + (i / 5) * Math.PI * 2;
    const px = ball.x + Math.cos(angle) * radius * 0.58;
    const py = drawY + Math.sin(angle) * radius * 0.58;
    ctx.beginPath();
    ctx.arc(px, py, radius * 0.24, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(ball.x, drawY, radius * 0.3, 0, Math.PI * 2);
  ctx.fill();
}

function drawAimReticle(ctx, state) {
  if (state.phase !== "play") return;
  const carrier = state.ball.owner;
  if (!carrier || carrier.team !== 0) return;
  const { x, y } = state.mouse;
  ctx.strokeStyle = "rgba(255,228,94,0.9)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([6, 7]);
  ctx.beginPath();
  ctx.moveTo(state.ball.x, state.ball.y);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.arc(x, y, 11, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 16, y); ctx.lineTo(x - 5, y);
  ctx.moveTo(x + 5, y); ctx.lineTo(x + 16, y);
  ctx.moveTo(x, y - 16); ctx.lineTo(x, y - 5);
  ctx.moveTo(x, y + 5); ctx.lineTo(x, y + 16);
  ctx.stroke();
}

export function spawnGoalConfetti(state, teamIndex) {
  const colours = teamIndex === 0
    ? ["#0fb5a8", "#ffffff", "#ffe45e", "#7bd3c7"]
    : ["#ff5a3c", "#ffd166", "#ffffff", "#1b1b22"];
  for (let i = 0; i < 150; i++) {
    state.confetti.push({
      x: 180 + Math.random() * 920,
      y: 90 + Math.random() * 120,
      vx: (Math.random() - 0.5) * 130,
      vy: 60 + Math.random() * 170,
      size: 5 + Math.random() * 7,
      angle: Math.random() * Math.PI,
      colour: colours[i % colours.length],
      life: 2.6 + Math.random(),
    });
  }
}

export function stepConfetti(state, dt) {
  for (const piece of state.confetti) {
    piece.x += piece.vx * dt;
    piece.y += piece.vy * dt;
    piece.vy += 130 * dt;
    piece.angle += dt * 6;
    piece.life -= dt;
  }
  state.confetti = state.confetti.filter((piece) => piece.life > 0);
}

function drawConfetti(ctx, state) {
  for (const piece of state.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.angle);
    ctx.fillStyle = piece.colour;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
}
