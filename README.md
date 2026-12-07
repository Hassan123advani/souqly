# Souqly (سوقلي)

> **Every shop, one souq.** A multi-vendor marketplace for Pakistan and the region. Every user is a buyer by default and can switch to seller mode to run their own store.

Live: https://souqly-pi-ruby.vercel.app

## Features

- **Marketplace front**: home, mega-menu, categories, search with "did you mean", product, store and Mall pages, campaigns and flash sales, Quick view, mini-cart drawer, Ctrl+K command palette.
- **Accounts and auth**: email/phone OTP, Google login (optional), 2FA with recovery codes, session list, refresh-token rotation with reuse detection.
- **Seller Center**: onboarding wizard, products and variants, inventory, orders, staff and custom roles, vouchers, marketing, analytics, offline-capable POS, bulk CSV upload, store health card.
- **Checkout and orders**: one checkout splits into one order per store, COD (JazzCash/EasyPaisa/Stripe behind keys), returns and refunds, invoices and labels (PDF).
- **Delivery**: rider app (PWA), live tracking map, delivery OTP.
- **Social**: reviews, Q&A, follow, wishlist, buyer-seller chat, wallet, coins, referrals, gift cards.
- **Billing**: seller subscription plans, flat commission and monthly invoices.
- **Super Admin**: users, stores, moderation, support tickets, billing, feature flags, audit log.
- **AI**: automated store/product review and the Souqly Assistant (free smart engine, Gemini optional).
- **i18n and RTL**: English, Urdu, Arabic. Light/dark mode. PWA.

## Tech stack

| Area | Tools |
|---|---|
| Client | React 18, Vite, TypeScript, React Router 6, TanStack Query 5, Zustand, Tailwind CSS, Framer Motion, React Hook Form + Zod, i18next, Recharts, Leaflet |
| Server | Node 20+, Express 4, TypeScript (`tsx` / `tsup`), Mongoose 8, Zod, JWT cookies, Socket.io, pino, helmet |
| Shared | `@souqly/shared`: roles, permissions, statuses, money utils, Zod schemas |
| Tests | vitest + supertest + mongodb-memory-server, Playwright (e2e) |
| Hosting | Vercel (client + one serverless function), MongoDB Atlas, Cloudinary |

## Getting started

Requires Node 20+ and npm.

```bash
npm install
npm run dev      # client http://localhost:5173, API http://localhost:4000
```

No keys are needed in development: the server falls back to an in-memory MongoDB (auto-seeded), local disk uploads, console email/SMS, COD only and an in-process job scheduler. See the fallback table in `CLAUDE.md`.

Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env` to connect real services.

### Scripts (repo root)

| Script | What it does |
|---|---|
| `npm run dev` | Server and client together |
| `npm run seed` / `npm run seed:clear` | Fill / clear demo data |
| `npm run typecheck` | Typecheck shared, server and client |
| `npm test` | Unit and API tests (shared + server) |
| `npm run test:e2e` | Playwright tests |
| `npm run build` | Production build of server and client |
| `npm run build:vercel` | Vercel build (client + serverless bundle) |

### Environment variables

Main server variables (full list and validation in `server/src/config/env.ts`; templates in `server/.env.example`):

| Variable | Purpose |
|---|---|
| `MONGODB_URI` | MongoDB connection (required in production) |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATA_ENCRYPTION_KEY` | Secrets, 32+ chars each |
| `CLIENT_URL`, `SERVER_URL` | Public origins |
| `CLOUDINARY_*` | Image uploads |
| `SMTP_*`, `TWILIO_*` | Email and SMS/WhatsApp |
| `GOOGLE_CLIENT_ID/SECRET` | Google login |
| `JAZZCASH_*`, `EASYPAISA_*`, `STRIPE_*` | Online payments |
| `GEMINI_API_KEY`, `ANTHROPIC_API_KEY` | Optional AI features |
| `VAPID_*` | Web push |

Client: `VITE_API_URL` and Firebase/Maps keys (see `client/.env.example`). Never commit real values.

## Project structure

```
client/   React app (pages, components/ui, api hooks, i18n, stores)
server/   Express API (modules/<name>/{model,service,routes,test}, services, middleware, seed)
shared/   Shared TypeScript source: roles, permissions, schemas, money utils
e2e/      Playwright tests
api/      Vercel serverless entry
docs/     API contracts and deployment guide
```

## API

Base path `/api/v1`. Success: `{ data, meta? }`. Error: `{ error: { code, message, details? } }`. Lists use cursor pagination (`?cursor=&limit=`, `meta.nextCursor`). Discovery endpoint: `GET /api/v1/config/public`.

Contracts per area: [auth](docs/api-auth.md), [catalog](docs/api-catalog.md), [seller and orders](docs/api-seller-orders.md), [delivery](docs/api-delivery.md), [social](docs/api-social.md), [growth](docs/api-growth.md), [billing](docs/api-billing.md), [admin](docs/api-admin.md).

## Deployment

See [docs/deploy-vercel.md](docs/deploy-vercel.md). Pushes to `main` deploy to Vercel automatically.

## Team and contributions

Based on the git history of this repository:

- **Hassan Advani** ([@Hassan123advani](https://github.com/Hassan123advani)): project foundation and architecture, auth and security hardening, catalog, Seller Center, checkout/orders, delivery, billing, AI review and Souqly Assistant, demo data, code-review and security fixes.
- **Muhammad Umer** ([@muhammadumera104-boop](https://github.com/muhammadumera104-boop)): UX and performance pass, Help Center and command palette, visual design (category art, product imagery, Quick view, mini-cart drawer), header redesign, new logo and brand polish, undo-on-remove cart toast.

Work continues through issues in the **v1.0** milestone. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More docs

`CLAUDE.md` (project rules), `DECISIONS.md` (design decisions log), `PROGRESS.md` (status).
