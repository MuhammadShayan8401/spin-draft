# Contributing

## Workflow
1. `git pull` (the data workflow also commits).
2. Create a branch: `feat/...`, `fix/...` or `docs/...`.
3. Make one focused change and add or update tests.
4. Run `npm test` and `npm run test:e2e`, then try the screen you changed on a phone-sized window.
5. Open a pull request describing what changed and how you checked it.

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.

## Rules of the codebase
- No runtime npm packages without a strong reason.
- Shared rules belong in `public/js/rules.js`. Turn and spin logic exists on both sides and changes together.
- Escape any user text before putting it in the page (`esc`).
- Bump `VERSION` in `public/sw.js` when replacing an image or changing the precache list.
- Never commit secrets or `.env` files.
- Record user-visible changes in `CHANGELOG.md`.

## Before a release
Run one full online match on two phones on the live site:

- [ ] Create a room, and join from the second phone
- [ ] Set budget, classic challenges and player pool "Both"; both lobbies show them
- [ ] Draft all 11 picks each; money and squads match on both screens
- [ ] Vote, open Match results, start a new game
- [ ] Lock one phone for 30 seconds, unlock it and continue

Then run one Vs computer match, and check install and offline start.
