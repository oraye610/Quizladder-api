Core Loop
Roll → Move → Check Tile → Resolve Event if landed on Event Box → Check Snake/Ladder → Check Finish → Next Active Turn
5. Mechanics and Controls

Authenticated host creates a GameSession and selects a question set.

Server generates a unique 6-digit join code; players join with nickname only.

2–4 players; each receives an available RED, BLUE, GREEN or YELLOW avatar automatically.

Shared 100-tile board; six-sided die; 10-second roll timeout skips the turn.

Bounce-back applies when movement passes Tile 100.

Fixed Event Boxes are TileType.EVENT and trigger only when dice movement lands directly on them.

Event outcome is 50% Question / 50% Punishment.

Question Event: four choices; 15 seconds; correct +2, wrong -2, no answer -3; minimum Tile 1.

Punishment Event: roller selects another player and deduction 1–6; target minimum Tile 1.

Snake/Ladder is checked after event resolution.

Correct answers are checked server-side and never sent to the player.

Online synchronization keeps the shared game state consistent.
6. Win or Lose Rules

One continuous game; no rounds and no Best-of-3 reset.

A player reaching exactly Tile 100 finishes and takes no further turns.

Remaining players continue on the same board until all players finish.

Finish order becomes the leaderboard ranking.

Game ends only when all players have reached Tile 100.

Passing 100 uses bounce-back; e.g. 98 + 5 = 103 → 97.
