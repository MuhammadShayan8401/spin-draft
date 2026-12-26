# Player data

| File in `public/` | Contents | Built from |
|---|---|---|
| `players.json` | Current squads by club and country | `scripts/data/players.csv` |
| `legends.json` | All-time players | `legends.csv` |
| `positions.json` | Main and second positions | `positions.csv` (hand-checked), squad pages, legends |
| `prices.json` | Budget values, 3 to 25 | `ratings.csv` and legends coverage |
| `traits.json` | Foot, birth year, active, clubs | `ratings.csv`, `traits.csv` (hand-checked) |

`scripts/build_game_data.py` writes all five and stops without writing if the squads look broken. Do not edit the JSON by hand.

`scripts/check_data.py` then blocks publishing on duplicate players, odd squad sizes, anyone in `scripts/data/retired.csv`, missing
values or more than 10% missing positions. It warns about veterans and smaller gaps. It only knows a player has retired if they are
listed in `retired.csv`, so add names there.

## Updating
The **Update player data** workflow runs on 10 February and 10 September, or manually from the Actions tab. It commits to the
repository, so pull before your next change. GitHub can disable schedules on inactive public repositories.

To run it locally, see [scripts/README.md](../scripts/README.md). `ratings.csv`, `positions.csv` and `traits.csv` are not refreshed
automatically; new signings get the minimum value until added.

## Known limits
Squads can include loan and academy players. Some positions, nationalities and traits are missing or wrong.
Legends include anyone the source links to a team. Values are game balance figures, not transfer prices.
