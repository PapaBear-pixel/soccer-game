# Lagos Street Strikers

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/PapaBear-pixel/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/PapaBear-pixel/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Build a complete, original soccer game that plays offline in a desktop browser from its own files; an AI judge compares the games two at a time, places go by win rate, and the 50 best share $100; the board's top 10 games are playable on makefun.gg.

**Lagos Street Strikers** is a five-a-side street football game played under the Lagos lights. You are the Lagos Street Strikers (green and gold) against the Eko Island Rovers (red). A full 90-minute match is compressed into two real minutes: build a move with passing, press to win the ball back, and shoot before the final whistle.

## Run it

```sh
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080 in a desktop browser.

## How to play

- **WASD / arrow keys** — move the controlled player (gold ring)
- **Shift** — sprint (drains stamina; tired legs run and shoot slower)
- **Space or mouse click** — pass toward your aim
- **J** — shoot (aim with the mouse; shots rise off the boot)
- **R** — play again after full time

The crowd reacts to every goal, the ball carries a shadow that shrinks as a shot rises, and the scoreboard, clock and match stats are always on screen.

## Structure

- `game/src/config.js` — pitch, teams, tuning
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesised whistles, kicks and crowd (WebAudio, no files)
- `game/src/physics.js` — ball movement, bounces and goals
- `game/src/players.js` — the two 5-a-side teams
- `game/src/ai.js` — pressing, marking, passing and shooting brains
- `game/src/crowd.js` — the stands and their goal celebrations
- `game/src/match.js` — phases, clock, possession, tackles and stamina
- `game/src/render.js` — pitch, kits, ball, scoreboard and banners
- `game/src/main.js` — boot and game loop

---

<sub>Entered on [make.fun](https://make.fun/?ref=coral-puffin-24-8814&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
