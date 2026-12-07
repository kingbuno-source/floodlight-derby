// match-state.js — pitch geometry, formations, score, clock and match phases.
// Floodlight Derby: Lagoon Rovers (teal, attack right) vs Ember Athletic
// (coral, attack left), seven a side under evening floodlights.

export const VIEW = { width: 1280, height: 720 };
export const PITCH = { left: 86, right: 1194, top: 118, bottom: 642 };
export const GOAL = { top: 322, bottom: 438, depth: 34 };
export const CENTRE = {
  x: (PITCH.left + PITCH.right) / 2,
  y: (PITCH.top + PITCH.bottom) / 2,
};

export const TEAMS = [
  {
    id: "lagoon",
    name: "LAGOON",
    fullName: "Lagoon Rovers",
    shirt: "#0fb5a8",
    trim: "#f4fffb",
    shorts: "#073b4c",
    socks: "#0fb5a8",
    skin: ["#8d5524", "#c68642", "#e0ac69", "#f1c27d", "#6b4423", "#a9744f", "#ffdbac"],
    attackDir: 1,
  },
  {
    id: "ember",
    name: "EMBER",
    fullName: "Ember Athletic",
    shirt: "#ff5a3c",
    trim: "#1b1b22",
    shorts: "#1b1b22",
    socks: "#ffd166",
    skin: ["#f1c27d", "#8d5524", "#ffdbac", "#c68642", "#e0ac69", "#6b4423", "#a9744f"],
    attackDir: -1,
  },
];

// Home spots as fractions of the pitch, from each team's own goal outward.
const FORMATION = [
  { role: "keeper", fx: 0.035, fy: 0.5, number: 1 },
  { role: "defender", fx: 0.2, fy: 0.28, number: 4 },
  { role: "defender", fx: 0.2, fy: 0.72, number: 5 },
  { role: "midfielder", fx: 0.42, fy: 0.34, number: 8 },
  { role: "midfielder", fx: 0.42, fy: 0.66, number: 10 },
  { role: "forward", fx: 0.66, fy: 0.3, number: 9 },
  { role: "forward", fx: 0.66, fy: 0.7, number: 11 },
];

export function homeSpot(teamIndex, slot) {
  const spot = FORMATION[slot];
  const dir = TEAMS[teamIndex].attackDir;
  const ownGoalX = dir > 0 ? PITCH.left : PITCH.right;
  return {
    x: ownGoalX + dir * spot.fx * (PITCH.right - PITCH.left),
    y: PITCH.top + spot.fy * (PITCH.bottom - PITCH.top),
  };
}

export function makePlayer(teamIndex, slot) {
  const home = homeSpot(teamIndex, slot);
  return {
    team: teamIndex,
    slot,
    role: FORMATION[slot].role,
    number: FORMATION[slot].number,
    x: home.x,
    y: home.y,
    vx: 0,
    vy: 0,
    face: TEAMS[teamIndex].attackDir,
    heading: TEAMS[teamIndex].attackDir > 0 ? 0 : Math.PI,
    lunge: 0,
    runPhase: slot * 1.7 + teamIndex * 0.9,
    stamina: 1,
    tackleCooldown: 0,
    dive: 0,
    celebrate: 0,
  };
}

export function createMatchState() {
  return {
    phase: "menu", // menu | play | goal | restart | fulltime | paused
    phaseBeforePause: "play",
    difficulty: 1, // 0 gentle, 1 derby, 2 fierce
    matchMinutes: 4,
    elapsed: 0,
    score: [0, 0],
    players: [0, 1].flatMap((team) =>
      FORMATION.map((_, slot) => makePlayer(team, slot)),
    ),
    ball: {
      x: CENTRE.x, y: CENTRE.y, vx: 0, vy: 0,
      z: 0, vz: 0, owner: null, lastTouch: 0,
      trail: [], spin: 0, shotBy: -1,
    },
    controlled: null,
    mouse: { x: 980, y: 380, down: false },
    keys: new Set(),
    banner: "",
    bannerSub: "",
    bannerUntil: 0,
    message: "",
    messageUntil: 0,
    restartTimer: 0,
    kickoffTeam: 0,
    aiThink: 0,
    charge: 0,
    charging: false,
    stats: { shots: [0, 0], passes: [0, 0], possession: [0, 0] },
    confetti: [],
    crowdEnergy: 0.25,
    time: 0,
    staged: null,
  };
}

export function resetPositions(state, kickoffTeam) {
  for (const player of state.players) {
    const home = homeSpot(player.team, player.slot);
    player.x = home.x;
    player.y = home.y;
    player.vx = 0;
    player.vy = 0;
    player.dive = 0;
    player.celebrate = 0;
  }
  const taker = state.players.find(
    (p) => p.team === kickoffTeam && p.slot === 4,
  );
  taker.x = CENTRE.x - TEAMS[kickoffTeam].attackDir * 26;
  taker.y = CENTRE.y;
  state.ball.x = CENTRE.x;
  state.ball.y = CENTRE.y;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.ball.z = 0;
  state.ball.vz = 0;
  state.ball.owner = taker;
  state.ball.lastTouch = kickoffTeam;
  state.ball.trail = [];
  state.ball.shotBy = -1;
  state.controlled = kickoffTeam === 0 ? taker : nearestLagoon(state);
}

export function nearestLagoon(state) {
  let best = null;
  let bestDist = Infinity;
  for (const player of state.players) {
    if (player.team !== 0 || player.role === "keeper") continue;
    const d = Math.hypot(player.x - state.ball.x, player.y - state.ball.y);
    if (d < bestDist) { bestDist = d; best = player; }
  }
  return best;
}

// The on-screen clock runs a full ninety minutes over the chosen length.
export function clockText(state) {
  const fraction = Math.min(1, state.elapsed / (state.matchMinutes * 60));
  const totalSeconds = Math.floor(fraction * 90 * 60);
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const ss = String(totalSeconds % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function showBanner(state, text, sub, seconds) {
  state.banner = text;
  state.bannerSub = sub || "";
  state.bannerUntil = state.time + seconds;
}

export function showMessage(state, text, seconds) {
  state.message = text;
  state.messageUntil = state.time + (seconds || 2.2);
}
