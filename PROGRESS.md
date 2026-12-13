# Progress

_Last updated: 2026-12-13_

## How to run
```bash
npm install
npm run dev        # client http://localhost:5173 · API http://localhost:4000
```
Admin: souqly@gmail.com / souqly123 (from server/.env)

## Phases
| # | Phase | Status |
|---|---|---|
| 1 | Agents, architecture, design system, skeleton, dev fallbacks | done |
| 2 | Auth & accounts, buyer/seller switch, admin seed + password change | done |
| 3 | Catalog + uploads + seed data | done |
| 4 | Marketplace front (home, category, search, product, store) | done |
| 5 | Seller onboarding + Seller Center core | done |
| 6 | Cart, checkout, order split, orders, invoices | done |
| 7 | Tracking, notifications, Rider PWA, live map, OTP, returns | done |
| 8 | Reviews, Q&A, follow, wishlist, chat, wallet, coins, referrals | done |
| 9 | Super Admin panel | done |
| 10 | Seller growth: marketing, finance, analytics, POS, bulk upload | done |
| 11 | i18n + RTL, SEO, PWA, performance, accessibility | done |
| 12 | Security review, full tests, polish, docs, final report | done (open low-severity items listed below) |

## Done
- Agents created in `.claude/agents/` (architect, ui-designer, frontend-dev, backend-dev, qa-tester, security-reviewer, code-reviewer).
- Root workspace, `shared/` package (roles, permissions, order statuses, locale, money, slug, auth/account schemas, API types + tests).
- CLAUDE.md, DECISIONS.md, docs/api-auth.md, docs/api-catalog.md.
- Phase 1+2 SERVER done & committed (a210fa2): env, in-memory Mongo fallback + auto-seed, storage/email/notify/payment/jobs services, socket auth, full auth + account API, 36 tests green.
- Security review of Phase 1–2 done → findings in docs/reviews/security-phase-1-2.md (OPEN).

- Phase 1+2 CLIENT done & committed (3bfb903): Souq Dusk design system, logo/PWA icons, UI kit, layouts, auth + account pages, en/ur/ar.
- Phase 3 BACKEND done & committed (5325716): catalog, search, stores, seller products, seed (12 stores, 216 products, flash sale, campaigns). 88 tests green.
- docs/api-seller-orders.md written (Phase 5 + 6 contract).

- Phase 4 marketplace front done & committed (329d453): home, mega-menu, categories, category/search/product/store/stores/mall/campaign/brand pages, local cart.
- All Phase 1–2 security findings fixed & committed (676ff20). 115 tests green.

- Client security flows committed (86b855a). Phase 5+6 BACKEND committed (210c73b): onboarding, Seller Center core, inventory, staff/custom roles, cart, vouchers, pricing, checkout split, orders, PDFs, seed orders. 173 tests.
- i18n now supports feature locale files `client/src/i18n/locales/<area>/<lang>.json` (deep-merged).

- Phase 7+8 BACKEND committed (361cba7). Phase 5+6 FRONTEND committed (6e03507). 214 tests.

- Phase 7 FE (5bfc948), Phase 8 FE (f2ebb32), Phase 9 BE + follow-ups 1–20 (9e74db5) committed. 238 tests.

## In progress — as of 2026-11-24
- Phase 10 BACKEND committed (5b3578d). Phase 10 FRONTEND done (uncommitted): marketing, analytics, offline POS, bulk CSV, health card, affiliate, admin nominations.
- Vercel deployment readiness done (uncommitted): vercel.json, api/index.mjs, server/src/vercel.ts, cron endpoint + sweep registry, realtime=false polling fallback on the client, docs/deploy-vercel.md.
- Cookie consent + Firebase Analytics (after consent) done (uncommitted).
- Keys connected locally: Cloudinary (server/.env), Firebase (client/.env), VAPID generated. MongoDB Atlas URI in server/.env.production.local (gitignored; local DNS can't resolve SRV, so MONGODB_URI_DIRECT is used for local seeding).
- RUNNING: owner's Seller Subscription + flat 15% commission + monthly invoice/billing system (backend first; contract docs/api-billing.md), replaces old plans (business→premium) and Seller Finance area.
- NEXT: billing frontend (seller billing/plans/finance pages, admin billing, wizard plan step; re-point growth 'not in your plan' card); backend follow-ups from Phase 10 FE: (1) /seller/health recommendations as i18n keys, (2) admin nominations list with product/store names, (3) sq_aff cookie (optional), (4) marketing lists should include product titles, (5) POS catalog updatedSince must report deleted ids; code + security review of Phase 10 + billing; commit; Phase 11; Phase 12; seed Atlas; push GitHub + Vercel deploy (owner asked explicitly on 2026-11-23).
- WAITING ON OWNER: gh auth login / empty repo, vercel login, strong production ADMIN_PASSWORD (12+), bank details for manual invoice payments.

- Automated store/product review by Claude (D-092) done, tests green, uncommitted: needs ANTHROPIC_API_KEY on Vercel + flag `aiAutoReview` on; code/security review pending.
- Seller subscriptions + flat 15% commission + monthly billing BACKEND done (uncommitted): contract docs/api-billing.md, decisions D-078..D-089, module server/src/modules/billing, Mongo replica set for transactions. Needs: billing FRONTEND (seller plan/billing pages, admin billing panel, wizard plan step), owner input on open questions (POS commission, admin goodwill refunds), Stripe keys for card invoice payments.

- Real products + photos in the demo seed (D-093, 2026-11-26): 194 real products (DummyJSON snapshot) with downloaded/re-hosted photos, new categories (Shoes/Bags/Eyewear, Motorbikes & Cars) and sub-categories, new store Raftar Motors, photo hero/campaign/store banners. Toys + books stores still use SVG art (no photo source yet).

- UX pass (D-097, 2026-12-01): Ctrl/⌘+K quick-jump palette (Seller Center + Admin), Help Center at /help powered by the assistant knowledge base (topics, search, Shopping/Selling), mobile assistant moved to a header ✨ icon, desktop button tucks away on scroll, "New" sidebar tags, seller dashboard mobile overflow + tour popover fixed, dark-mode/RTL checked by screenshots. New owner logo (D-096). Security review of the assistant done, all findings fixed (D-098).
- Assistant v2 (D-095, 2026-12-01): free smart engine (no AI key needed) + confirm-to-run actions (buyer cancel/reorder, seller confirm/pack all, admin approve store/product). 20 assistant tests.
- Souqly Assistant (D-094, 2026-12-01): Gemini chatbot for buyers/sellers/admins with live read-only tools, admin knowledge base + unanswered-questions queue at /admin/assistant, floating widget in all three layouts (en/ur/ar). GEMINI_API_KEY in server/.env and Vercel production. BLOCKER: the owner's AI Studio project has no billing, Gemini answers 403 "free tier not available" until billing is enabled. Next: confirmed write actions (v2); site-wide UX audit against the owner's two guides (website checklist artifact + Norman's 7 principles deck).

## Previous in-progress notes
- Backend: follow-ups (coins refund, unreadChats, select-store, COD race, google2fa next, product counts, bulk, riders list, all attributes, newOrderSound) + Phase 9 admin API (docs/api-admin.md).
- Frontend Phase 7 (notifications center, tracking map, returns, Rider PWA /rider) — owns pages/rider, components/{rider,notifications,tracking,returns}, locales/delivery.
- Frontend Phase 8 (reviews, Q&A, follow, wishlist, chat, wallet/coins/referrals) — owns components/{reviews,qa,chat,wallet,wishlist}, pages/{chat,wishlist,wallet}, locales/social.
- Client polish noted: seller dashboard chart spikes with sparse data → use bars; store "category_row" section renderer should honor config.categoryId.

## Older notes (superseded)
- Phase 5 FRONTEND (Seller Center, onboarding wizard) — owns pages/seller, components/seller, api/seller.ts, locales/seller.
- Phase 6 FRONTEND (cart, checkout, buyer orders) — owns pages/cart|checkout|orders, api/cart|orders, locales/shop.
- Phase 7 BACKEND (notifications, rider API, live location, returns) — contract in docs/api-delivery.md.
- Phase 8 BACKEND (reviews, Q&A, follow, wishlist, chat, wallet, coins, referrals, gift cards) — contract in docs/api-social.md.

## Next
All 12 phases are built and reviewed. What is left:
1. Open review items (low severity) are tracked under "STILL OPEN" and the later 2026-12-03 note above; billing L4 and L8 are left on purpose, and the referral reward is not reversed on refund (owner decision).
2. Enable billing on the owner's Google AI Studio project so the Souqly Assistant can use Gemini (until then it uses the built-in engine, D-095).
3. Replace the remaining SVG-art store banners (toys, books) with real photos.
4. Work goes through feature branches and pull requests into `main` (see CONTRIBUTING.md).

## Dev notes
- Port 5173 is used by an unrelated project on this machine (digital-khata) — never kill it; Vite picks another port.

## Follow-ups (API gaps found by Phase 6 frontend)
- Bulk select endpoint for one store's cart items; add `chat`/`returns` flags (or remove client flags once Phase 7/8 UI lands); move `trackingSteps`/`canCancel` + CheckoutPreview + address snapshot types into shared; order items should carry `slug`; cart store groups could carry themeColor.
- BUG: coins spent on an order are not refunded on cancel/return — fix (refund coins in cancel + refund paths, idempotent).
- Seller dashboard `unreadChats` still 0 — wire `chat.service.unreadCount()`. Coins discount not shown in order DTO/screens.
- Admin moderation API/UI for reviews, reports, fraud signals → Phase 9.
- Phase 6 cart/checkout UI not yet screenshot-verified (agent hit low memory) — do in QA pass.

## Known issues
- Google 2FA redirect (`/login?google2fa=`) does not carry the original `next` path (server google.ts) — fix in Phase 12.
- Seed banners have English text baked into images (untranslated in ur/ar) — replace with text-free art + CMS text (Phase 9/12).
- Security findings H1–H3, M1–M6, L1–L11 open (see docs/reviews/security-phase-1-2.md).

- Performance pass (2026-12-03, uncommitted→committed locally, NOT deployed): ur/ar dictionaries lazy-loaded (main JS 1015→591 kB, gzip 296→176), non-blocking Google Fonts, Cloudinary f_auto/q_auto/responsive srcset (lib/img.ts) on cards/hero/gallery/store banner, PWA precache cut 328→29 entries (route chunks cached on use), route-fallback fills viewport (home CLS 0.46→0.001), s-maxage+SWR on anonymous catalog endpoints, Vercel cache headers for /brand and icons. Lighthouse not installed (package download blocked); measured with browser Performance API. Awaiting owner OK to deploy.
- 3D category art (2026-12-03): inline-SVG 3D-style artwork for the 14 top-level categories (client/src/components/catalog/CategoryArt.tsx), used by CategoryTile on home/search; other icons unchanged. AI-generated images were not used (generator busy).
- Phase 1 visual (2026-12-03): product images contain on white + blur-in, Quick view modal (components/product/QuickView.tsx), rounded category tiles with per-category accent + 'All' tile, unique sub-category icons (SLUG_ICONS), hero bottom scrim. Next: Phase 2 missing items (mini-cart drawer etc.).
- Phase 2 (2026-12-03): MiniCart slide-over (header cart), desktop TopBar (free delivery / Help / Sell), home BrandStrip (featured brands). Everything else in the Daraz list already existed. Pushed to origin/main.
- 2026-12-03: live DB has umbrella categories fashion/electronics/home-and-kitchen with Tag icon; handled via CategoryArt ALIASES + SLUG_ICONS (no data changed). Cold-start of /api/v1/home on Vercel ~7s first hit, warm ~80ms (CDN HIT).

- 2026-12-03 Hissa 1 (local commits, NOT pushed/deployed — waiting for owner OK): verified H1/H2/M1-M4 of security-billing were already fixed; fixed CR-H1 (partial return refund), CR-H2 (voucher per-user race), CR-H3 (flash quantityLimit), CR-M1 (checkout crash recovery sweep `checkout.recover`), CR-M6 (rider OTP race), M5 (SPA security headers), M9 (Cloudinary account binding), L10 (CSV numbers) — each with a test (D-099). Hissa 2: Help Center glossary + multi-store shipment notice at checkout (en/ur/ar); most other Norman items already existed (ConfirmDialog, toasts, tooltips, status badges, tour). Hissa 3: Google 2FA `next` and sparse-sales bars were already done; unused ComingSoonPage removed.
- STILL OPEN (billing review): M3 (affiliate: verified hold exists), M6 (GA URL redaction), M7, M8, L1-L9; (code review) M3, M5, L1-L3, L5-L7 and dead-code list; Hissa 3: seed banners with baked-in English text, toys/books stores without photos.

- 2026-12-03 (later) all phases pass: billing M6 (GA URL redaction), M8 (overdue = Free gates), L5 (idempotency vs invoice), L7 (POS shift window); code review M3 (coin clawback), M5 (socket leaves store room), L2, L3, L7, dead-code (single oid/escapeHtml); Hissa 3: text-free hero/campaign art + ur/ar CMS copy (`overlay`, `i18n` on hero slides), designed illustration shelf for toys/books banners; Hissa 2: cart remove Undo toast, glossary, shipments notice. Full server suite: 51 files / 388 tests green. Left as-is: billing L4 (global manual-reference uniqueness is intentional fraud protection), L8 (monitoring only), CR-L1/L5 (low value), referral reward not reversed on refund (owner decision).
