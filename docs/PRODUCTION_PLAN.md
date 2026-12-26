# Foodie Express production plan

Baseline fd8e5c6, branch production-readiness. All execution is local. No Atlas, Render deploy, production credentials or live traffic. Use disposable MongoDB 7.0.24, Node 24 and npm 11.

## Review before code changes

- Jest passed 11 tests, Vitest passed 3, client lint and offline checks passed. Vite built a 646 kB JS bundle with a size warning. Server ESLint failed on process and URL in build-client.mjs because Node globals only cover .js.
- No lockfiles. npm audit flagged five server and seven client packages including transitive dependencies. Capture reproducible locks and recheck after upgrades.
- README calls list sizes bounded but categories returns every row. Checkout claims a recheck but reads prices before POST, leaving a race. The README correctly acknowledges that a changed amount can be silently accepted. The seed uses category and name, but the DB has no compound uniqueness constraint for that pair. Do not run parallel seeds.
- The diagram omits production static hosting and shared state. Only local seed data is reproducible. Historical deployment screenshots and Code0 log describe earlier work. Offline verification checks ten TODO markers instead of evidence.
- Missing Origin is accepted. Logout only clears a cookie. Catalog queue and login counters live in one process. No retry key or staff role. Client eagerly loads admin charts and the cart dialog lacks focus containment.

## Gates and sequence

Run server and client tests, both linters, offline checks and Vite build at each boundary. Keep pricing and lifecycle tests, preserve historical receipts. Commit each concern on this branch. Record outstanding external checks in deployment notes.

1. Fix the baseline lint configuration. Restrict new purchases to COD and render older receipts read-only. Cover rejection and display.
2. Lock and audit packages. Require explicit write intent and trusted browser origin, revoke JWTs via account version and use shared expiring counters. Serialize checkout and catalog mutations on a MongoDB transaction fence with a replica set. Compare expected prices, replay identical requests and reject conflicts. Test concurrent writes, roles and stale carts.
3. Add expiring one-use tokens and provider adapters, account and address editing, reorder, staff fulfilment, store policy, audit and uploads. Deliver scoped change notifications over SSE backed by shared database state with fallback polling. Use local provider substitutes and test authorization boundaries.
4. Split routes, constrain image sizes, improve narrow layouts, keyboard navigation, status announcements and crash recovery. Exercise failure and focus behavior.
5. Add redacted request telemetry, monitoring hook, readiness and shutdown, bounded lists and repeatable index migration. Add isolated browser journeys, CI, local replica-set containers and deployment, restore and rollback instructions. Distinguish verified local results from external setup.
