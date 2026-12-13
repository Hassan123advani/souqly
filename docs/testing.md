# Testing Souqly

| Layer | Tool | Command |
|---|---|---|
| `shared/` (money, constants, schemas) | vitest | `npm test -w shared` |
| `server/` (API, services, tenant isolation) | vitest + supertest + mongodb-memory-server | `npm test -w server` |
| Both | | `npm test` |
| Browser flows | Playwright | `npm run test:e2e` |
| Types | tsc | `npm run typecheck` |

## Server tests

- `src/test/globalSetup.ts` starts one in-memory MongoDB for the whole run; `src/test/setup.ts` gives every test file its own database, so files never see each other's data.
- Test files sit next to the code: `modules/<name>/<name>.test.ts`, `lib/<name>.test.ts`.
- Tenant isolation lives in `modules/**/tenant.test.ts`: Store A must never read or edit Store B data.
- `TtlCache` is off under `NODE_ENV=test`, so tests always read fresh data.
- Money is integer paisa in every assertion; use `formatMoney` only when testing display.
- `mongodb-memory-server` downloads a MongoDB binary the first time. Set `MONGOMS_DISABLE_POSTINSTALL=1` when you only install dependencies for pure unit tests (shared, `lib/` helpers).

## Pure unit tests without MongoDB

Helpers that do not touch the database (`lib/text`, `lib/phone`, `lib/oid`, `lib/cache`) can run with a throw-away vitest config that leaves out `globalSetup` and `setupFiles`:

```ts
// server/vitest.tmp.config.ts (do not commit)
import { defineConfig } from 'vitest/config';
export default defineConfig({ test: { environment: 'node', include: ['src/lib/text.test.ts'] } });
```

```bash
npx vitest run --config vitest.tmp.config.ts
```

## Before opening a pull request

```bash
npm run typecheck
npm test
```

See CONTRIBUTING.md for the branch and review workflow.
