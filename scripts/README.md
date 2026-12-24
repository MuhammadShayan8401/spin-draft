# Updating player data

Run from the project folder after each transfer window (early February and early September).

    pip install -r scripts/requirements.txt
    python scripts/fetch_squads.py          # current squads (slow: it pauses between requests)
    python scripts/build_game_data.py       # writes the game's files
    npm test

Then commit and push.

Optional:

- `python scripts/fetch_legends.py` refreshes the all-time lists (rarely needed).
- `python scripts/fetch_transfers.py summer 2027` saves that window's moves to a CSV for reference. The game does not read it.

Sources: Wikipedia and Wikidata. The first `players.csv` also used nationalities from an EA FC 26 player list.
