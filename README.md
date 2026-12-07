# Floodlight Derby

![make.fun competition](https://make.fun/badge/best-soccer-game-20261207-1600.svg)
![rank](https://make.fun/badge/best-soccer-game-20261207-1600/kingbuno-source/floodlight-derby/rank.svg)
![reward](https://make.fun/badge/best-soccer-game-20261207-1600/kingbuno-source/floodlight-derby/reward.svg)

A complete, original soccer game for the
[make.fun best soccer game bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

One derby night under the floodlights: Lagoon Rovers (teal) against Ember
Athletic (coral), seven a side on a fully marked pitch with two netted
goals, a packed crowd, banners and a big scoreboard with a running clock.
Shape a move with passes to feet and through-balls, press and tackle to win
it back, sprint on a stamina bar, and hold your shot to send it rising
toward the top corner while the keeper dives. Goals bring confetti and a
crowd roar; the match ends at full time with shots, passes and possession.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network, no build step, no assets: every player, the
pitch and the crowd are drawn in canvas code, and the whistle, kicks and
crowd are WebAudio.

- WASD / arrows move the ringed player; the mouse aims.
- Click or J passes to feet; L plays a through-ball into space.
- Hold K or Space to charge a shot, release to strike.
- Shift sprints and drains stamina; E presses and tackles; Q switches.
- P pauses, R restarts. Menu: 1-3 difficulty, 4-6 match length, Enter.

## Layout

- `game/` — the playable game: `index.html`, `style.css`, and `src/`
  modules with one job each (match state, ball physics, team AI with
  pressing and keeper dives, input controls, pitch and player rendering,
  crowd audio, scoreboard HUD, main loop).
- `screenshots/` — four real renders of the game in a browser.
- `main.ts` — the Node 22 hand-in program; copies `game/` and
  `screenshots/` to the output and writes `dossier.json`.
- `vendor/makefun-game.ts` — the kit library, unchanged.

Built for make.fun: https://make.fun/?ref=tj9qhgkg
