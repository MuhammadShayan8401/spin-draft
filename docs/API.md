# HTTP API

JSON in and out. Errors are `{"error": "..."}` with a 4xx or 5xx status. Request bodies over 20 kB are rejected.

Rate limits return `429`: per address, 5 sign-ups and 20 new rooms an hour, 60 joins per 10 minutes and 30 logins per 10 minutes;
8 login attempts per username and address per 10 minutes (cleared by a correct password).

## Rooms
Room secrets: send `token` in the POST body; polls send the `X-Room-Token` header.

| Method and path | Body | Notes |
|---|---|---|
| `POST /api/rooms` | `name` | Returns `room`, `token`, `state` |
| `POST /api/rooms/{id}/join` | `name`, `token?` | Join or rejoin |
| `GET /api/rooms/{id}?since=` | | Full state, or `{unchanged: true}` |
| `POST /api/rooms/{id}/settings` | `token`, `name?`, `formation?`, `options?` | `options`: host only, in the lobby |
| `POST /api/rooms/{id}/{action}` | `token` | `start`, `rematch`, `spin`, `reroll`, `skip`, `leave`, `endvote` |
| `POST /api/rooms/{id}/pick` | `token`, `slot`, `name` | |
| `POST /api/rooms/{id}/rename` | `token`, `slot`, `name` | Not used by the current page |
| `POST /api/rooms/{id}/vote` | `token`, `seat` | |
| `POST /api/rooms/{id}/kick` | `token`, `seat` | |

`options`: `src`, `posOn`, `snake`, `toss`, `noRepeat`, `respins` (0 to 5), `rrAny`, `wheel` (`{name, clubs, nations}` or null),
`challenges` (2 to 12 strings, or empty), `squadOnly`, `era` (`current`, `legends`, `both`), `budget` (0, 80, 100, 140).

## Accounts
The session token goes in `Authorization: Bearer <token>`.

| Method and path | Body |
|---|---|
| `POST /api/account/register`, `/login` | `username`, `password` |
| `POST /api/account/logout` | |
| `GET /api/account/me` | |
| `POST /api/account/friend-request`, `friend-accept`, `friend-decline`, `friend-remove` | `username` |
| `POST /api/account/invite-send` | `username`, `room`, `roomToken` |
| `POST /api/account/invite-dismiss` | `id` |
