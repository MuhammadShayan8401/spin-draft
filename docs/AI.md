# Computer opponent

Code: `public/ai.js`. The computer first keeps players who meet a built-in challenge, then looks for a main position, then a second
position, then re-spins or takes the closest role. It cannot check challenges written by players.

| Level | Behaviour |
|---|---|
| Easy | Random pick from the ten most valuable |
| Medium | Most valuable |
| Hard | Plans budget by position, weighs blocking opponents, prefers club links, re-spins weak teams |
| Expert | Hard, plus Monte Carlo search (below) |
| Star Chaser | Spends freely on big names |
| Bargain Hunter | Protects its money |
| Blocker | Favours players opponents need |
| Learner | Ranks players with weights learned from your picks |

## Expert
Shortlisted candidates are tried by finishing the draft with random spins and a simple noisy greedy policy for every seat.
All candidates face the same random futures, and the number of runs rises to 50, 150 and 400 as the field is halved.
Re-spins are also judged by simulation. The simulation ignores challenges and later re-spins.

## Learner
A softmax (conditional logit) model over five features: value, main position, second position, rarity and blocking.
It starts from hand-set weights, has no pretrained data, and updates after each pick made by a person on that device.
The AI Lab reports how often its top choice matched the pick, measured before learning from it.

## Measured results
Computer against computer, 4-3-3, no challenges, wins to losses (draws).

| Matchup | Setting | Result |
|---|---|---|
| Expert vs Hard | no budget, current squads, 240 matches | 166-74 (0) |
| Expert vs Hard | budget 100, mixed pool, 150 matches | 97-48 (5), measured before a later candidate de-duplication |
| Hard vs Medium | no budget, current squads, 150 matches | 78-71 (1), measured before the Expert upgrade |
| Hard vs Medium | budget 100, mixed pool, 150 matches | 138-11 (1), measured before the Expert upgrade |

These depend on the game's own rating and on spin luck. They say nothing about real football strength.
