# Contributing

## Workflow
1. `git pull` (the data workflow also commits).
2. Create a branch: `feat/...`, `fix/...` or `docs/...`.
3. Make one focused change and add or update tests.
4. Run `npm test`, then try the screen you changed on a phone-sized window.
5. Open a pull request describing what changed and how you checked it.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.

## Rules of the codebase
- No runtime npm packages without a strong reason.
- Rules shared by server and page (`lib/rooms.js`, `public/index.html`) change together.
- Escape any user text before putting it in the page (`esc`).
- Bump `VERSION` in `public/sw.js` when changing cache-first files.
- Never commit secrets or `.env` files.
- Record user-visible changes in `CHANGELOG.md`.

## Before a release
Run one full online match on two devices, one Vs computer match, and check install and offline start.
