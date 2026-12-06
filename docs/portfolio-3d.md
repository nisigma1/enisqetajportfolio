# One repository, two portfolio experiences

Both experiences use `nisigma1/enisqetajportfolio` on GitHub and deploy to `enisqetaj.com` on a push to `main`. The legacy ORIGIN workspace is a reference, not a deployment source.

| Work | Canonical source | Public URL |
| --- | --- | --- |
| Classic portfolio and entry chooser | `app/`, `components/`, `styles/` | `/` and `/?view=portfolio` |
| Playable ORIGIN district | `game3d/` | `/explore-3d/` |

Use separate Git worktrees based on the latest `origin/main` when both chats work concurrently. Commit only files for the assigned experience and never force-push over the other chat's work.

The production build compiles ORIGIN from its pinned dependencies and copies it into the same Cloudflare Pages output as the classic site. Do not commit compiled game files or private review archives. The starting game source is ORIGIN V41 (`f8b0a00`); the public title and in-game labels use Enis Qetaj. Internal asset IDs and old district deep links are preserved.

Run `npm ci` and `npm test` from the portfolio root. For an integrated preview after building, run `node scripts/audit-server.mjs` and open the homepage and `/explore-3d/`. Push tested changes to the same GitHub repo and verify the deployed page.
