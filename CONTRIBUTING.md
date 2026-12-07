# Contributing to Souqly

Thanks for helping build Souqly. Read `CLAUDE.md` (project rules), `PROGRESS.md` and `DECISIONS.md` first.

## Workflow

1. Pick an issue (milestone **v1.0**) and comment that you are taking it.
2. Branch from the latest `main`:
   - `feature/<name>` new functionality
   - `fix/<name>` bug fixes
   - `chore/<name>` tooling, config, dependencies
   - `docs/<name>` documentation only
3. Make small, logical commits using [Conventional Commits](https://www.conventionalcommits.org/):
   `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`, `style:`, `perf:`.
4. Before pushing, run locally:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```
5. Push and open a pull request using the template. Link the issue with `Closes #<number>`.
6. The other maintainer reviews. At least **1 approval** and a **green CI** are required to merge.
7. Never push directly to `main`, never force-push, never rewrite pushed history.

## Code rules (short version)

- Validate every request body/query/param with Zod (`validate({ body, query, params })`).
- Seller routes filter by `req.store._id`; never read `storeId` from the request.
- Money is integer minor units; shared logic lives in `@souqly/shared`, not duplicated.
- Every UI string goes through `t('namespace.key')` with keys in `en.json`, `ur.json` and `ar.json`.
- Use logical Tailwind utilities (`ms-`, `pe-`, `start-`) so RTL works.
- Every data view needs loading, empty and error states.
- Add or update tests with the code (vitest on server/shared, Playwright in `e2e/`).

## Secrets

Never commit `.env`, `*.local` files, API keys or tokens. Use the `.env.example` files as the template.
If you find a committed secret, tell the maintainers privately so it can be rotated.
