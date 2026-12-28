# Meltwater Curling Club

![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)
![rank](https://make.fun/badge/best-curling-game-20261228-2125/Efendiiii/meltwater-curling/rank.svg)
![reward](https://make.fun/badge/best-curling-game-20261228-2125/Efendiiii/meltwater-curling/reward.svg)

A complete curling match in the browser, built for the
[make.fun best curling game bounty](https://make.fun/bounty/best-curling-game-20261228-2125).

You skip the amber stones against the teal AI over four ends. The sheet is
seen from above: hack, hog line, house and button, stones from both teams,
sweepers and their brush trails, and the end, hammer and score always on
the club scoreboard.

## How to play

- **Mouse** aims; the dotted line is the stone's predicted curling path and
  the red cross is where it should come to rest.
- **Wheel or W/S** sets the weight — guard, draw, hit & stay, or takeout.
- **A/D** chooses out-turn or in-turn spin.
- **Click or Space** releases the stone from the hack.
- **Sweep** by wiggling the mouse or holding Shift: hard sweeping stretches
  the run and holds the line, exactly when a draw is dying short.

Stones slide, curl harder as they slow, collide, take each other out and
roll. The closest stone to the button scores one for every stone nearer
than the opponent's best; the team that did not score takes the hammer
(last stone) into the next end. A stone short of the hog line is removed.

## Run it

Static files, no build step, no network: open `game/index.html`, or serve
the folder with `node serve.ts` and visit http://localhost:8080.

Source layout: `game/src/config.js` (sheet and weights), `physics.js`
(friction, curl, sweeping, collisions), `ai.js` (the teal skip),
`render.js` (the rink from above), `audio.js` (synthesized rink sounds),
`main.js` (match flow and input).
