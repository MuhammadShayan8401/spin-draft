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
Plain HTML, CSS and JavaScript with no build step. `index.html` holds the screens and game logic; `ai.js` and `lab.js`
load after it and share its global scope. A single-device match runs entirely in the browser.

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

Game rules exist both in `lib/rooms.js` and in `public/index.html`. Change both, and add a test.

## Offline and caching
The page itself and the data JSON files are fetched from the network first, with the cache as a fallback.
Other files, including `ai.js`, `lab.js`, badges and flags, are served from the cache first.
**Bump `VERSION` in `public/sw.js` when you change one of those**, or installed copies keep the old file.
API requests are never cached.
