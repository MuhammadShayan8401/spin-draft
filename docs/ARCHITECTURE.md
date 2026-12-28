# Architecture

```mermaid
flowchart LR
  B[Browser: public/] -->|/api| F[Vercel functions: api/]
  F --> L[lib/: rooms, accounts]
  L --> R[(Upstash Redis)]
  G[GitHub Actions] -->|scripts/| D[public/*.json]
  B --> D
```

## Client
Plain HTML, CSS and JavaScript with no build step. `index.html` holds the markup and `css/style.css` the styles. Scripts share one
global scope and **load order matters** (see the end of `index.html`):

| Script | Feature |
|---|---|
| `js/rules.js` | Rules shared with the server |
| `js/core.js`, `game.js` | Setup basics and the turn loop |
| `js/shuffle.js`, `challenges.js`, `toss.js` | Spin animations |
| `js/presets.js`, `modes.js`, `players.js` | Wheel presets, modes and budget, pick lists |
| `js/match.js`, `computer.js` | Results, navigation, computer turns |
| `js/online.js`, `account.js`, `app.js` | Rooms, accounts, home screen and install |
| `js/flow.js` | Computer seat, phone back button |
| `js/info.js` | Menu, About, Terms, Privacy, first-load placeholder |
| `js/sound.js` | Synthesised music and effects |
| `ai.js`, `lab.js` | Computer opponent and AI Lab |

 A single-device match runs entirely in the browser.

## Server
`api/` files are thin wrappers around `lib/http.js`, which calls the route functions in `lib/api.js`. Tests call the same functions.
The server decides spins, turn order and pick validity in online rooms. Challenges are spun by the server but not enforced.
Each change to a room is made under a lock. Clients poll about once a second.

## Storage
| Where | Key | Contents |
|---|---|---|
| Redis | `room:{code}` | Room state; expires when idle (lobby 30 min, playing 3 h, done 1 h) |
| Redis | `user:{name}` | Password hash and salt, friends, requests, invites |
| Redis | `sess:{sha256(token)}` | Session, 30 days |
| Browser | `localStorage` | Saved match, presets, custom challenges, names, tokens, learner weights |

`public/js/rules.js` is the one source for team lists, formations, budget values and arithmetic, and the squad list rule.
Turn order, spinning and re-spins are still implemented twice (`lib/rooms.js` and `public/js/`). Change both, and add a test.

## Rate limits
Counters in Redis (`kv:rl:*`), set in `lib/limit.js`, keyed by the address Vercel reports.

## Offline and caching
The page, scripts, styles and data JSON files are fetched from the network first, with the cache as a fallback.
Images, including badges, flags and icons, are served from the cache first.
**Bump `VERSION` in `public/sw.js` when you change one of those**, or installed copies keep the old file.
API requests are never cached.
