# Spin Draft XI

A football drafting game. Spin a club or country, take turns picking a player from it, and build the best starting eleven.
Play on one device, against the computer, or online with friends. It installs as an app and the single-device game works offline.

## Features

- **Modes:** Classic, Budget (every player has a value), Challenge (a spun rule for each pick) and Vs computer.
- **Player pools:** current squads, all-time legends or both, for 14 clubs and 12 countries.
- **Computer opponent:** eight levels, including a Monte Carlo look-ahead and a learner that adapts to your picks. See [docs/AI.md](docs/AI.md).
- **AI Lab:** shows why the computer chose a player, how well the learner predicts you, and level-against-level results.
- **Online rooms:** 2 to 6 players, server-side spins, voting, scoreboard, accounts, friends and invites.
- **Match results:** both XIs, positions, ratings and rematch. Unfinished single-device matches are saved.

## Quick start

Requires Node 20 or newer. The game has no runtime packages; the browser tests use Playwright.

```bash
npm ci
npm run dev        # game and API at http://localhost:3000
npm test           # unit tests
npx playwright install chromium
npm run test:e2e   # browser tests
```

The local server keeps rooms and accounts in memory. To publish, follow [DEPLOY.md](DEPLOY.md).

## Project layout

| Path | Contents |
|---|---|
| `public/` | The game: page, `css/`, feature scripts in `js/`, computer opponent (`ai.js`), AI Lab (`lab.js`), service worker, data |
| `api/` | Vercel serverless functions |
| `lib/` | Room rules, accounts, routes and storage |
| `scripts/` | Player data pipeline (Python) |
| `tests/` | Unit tests, and browser tests in `tests/e2e/` |
| `.github/workflows/` | CI and the scheduled player data update |

## Documentation

- [How to play](docs/GAMEPLAY.md)
- [Architecture](docs/ARCHITECTURE.md)
- [HTTP API](docs/API.md)
- [Computer opponent](docs/AI.md)
- [Player data](docs/DATA.md)
- [Deployment](DEPLOY.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)
- [Changelog](CHANGELOG.md)
- [Credits and notices](NOTICE.md)
