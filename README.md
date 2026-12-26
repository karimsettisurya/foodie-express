# Foodie Express

[**Live demo**](https://foodie-express-nozc.onrender.com/) · [Public repository](https://github.com/karimsettisurya/foodie-express) · [Local setup](#local-setup) · [Code0 experience](#development-with-code0)

Foodie Express is a full-stack ordering app for a single restaurant. Customers compare portions, build a cart and track delivery. Staff handle orders. Administrators also manage dishes and review sales in Indian rupees.

**Release candidate** · [Plan and baseline](docs/PRODUCTION_PLAN.md) · [Deployment and recovery](docs/DEPLOYMENT.md). The live demo and screenshots below predate this branch. Use a disposable local database to evaluate the changes.

## Try the live application

The [storefront](https://foodie-express-nozc.onrender.com/) runs on Render with MongoDB Atlas. The free service can take about a minute to wake up. You can browse and use the cart without signing in.

1. Select **Hyderabad Dum Biryani** and go to the second page.
2. Add **Paneer Biryani** (₹199) and **Prawns Biryani** (₹283). Open **Cart**.
3. Check the total. The ₹482 subtotal plus ₹24.10 tax and ₹40 delivery comes to **₹546.10**. Change a quantity to see the calculation update.
4. For the complete order and admin workflow, use the [local setup](#local-setup) with a separate customer and admin account.

### Live screenshots

| Browse the catalog | Compare portions |
| --- | --- |
| [![Menu with category buttons, diet and price filters, and dish photos](docs/screenshots/menu.jpg)](docs/screenshots/menu.jpg) | [![Hyderabad Dum Biryani results with half and full vegetarian portions](docs/screenshots/biryani.jpg)](docs/screenshots/biryani.jpg) |

**Cart with tax and delivery** · [Open full size](docs/screenshots/cart.jpg)

![The cart shows paneer and prawns biryani, quantity controls and the total](docs/screenshots/cart.jpg)

These screenshots show the deployed catalog of 138 orderable options at capture time. The food images are AI-generated illustrations. The development seed creates a smaller sample catalog.

## Features

- Public dishes with name search, category and diet filters, price sorting, pagination and availability.
- Customer registration, login, logout and protected pages. The browser stores cart contents locally. The server owns the session identity and pricing.
- Cash on Delivery only. Checkout rechecks the selected dishes, collects an Indian address and phone number, and retains the cart on failure.
- Personal history, order timeline and cancellation while placed.
- Admin category and item CRUD, availability toggle, status filtering, valid next steps and a sales dashboard.

- Customers can save up to eight addresses, change passwords, request verification, reset access and rebuild a cart from an earlier order at current prices.
- Staff can search orders by ID, six-character suffix or ten-digit mobile number and update fulfilment. Staff have no catalog, analytics, settings or audit access.
- Admins can pause ordering, configure daily India-time hours (including overnight), restrict PINs, upload images and review write history. Equal opening and closing times mean all day. Empty PIN lists allow all valid PIN codes.
- Order views receive Server-Sent Events, with ten-second polling when disconnected. The menu and cart load first, with larger views such as charts loaded on demand.

## Technology and architecture

| Layer | Implementation |
| --- | --- |
| Browser | React 18, Vite, React Router, Axios, Context, Recharts |
| HTTP API | Node.js, Express 5, Zod, Helmet, CORS, MongoDB-backed counters |
| Identity | bcrypt password hashes and a JWT in an HTTP-only cookie |
| Storage | MongoDB and Mongoose for users, categories, menu items and orders |
| Tests and tooling | Jest, Supertest, mongodb-memory-server, Vitest, jsdom, React Testing Library, Playwright, ESLint and Prettier |

In development, Vite and Express run on separate ports. On Render, the [build script](server/scripts/build-client.mjs) compiles the client with `/api` as its API base. [Express](server/src/app.js) serves the compiled React app and API from the same origin. The [database connection](server/src/config/db.js) selects `foodie_express` on Atlas.

~~~mermaid
flowchart LR
  UI[React routes] --> Context[Auth and cart contexts]
  Context --> Storage[Local cart storage]
  UI --> HTTP[Axios with cookies]
  Context --> HTTP
  HTTP --> API[Express REST API]
  API --> Guards[Auth, roles and validation]
  Guards --> Controllers[Controllers]
  Controllers --> Rules[Pricing and transitions]
  Controllers --> DB[MongoDB replica set via Mongoose]
  DB --> Watch[Order change stream per worker]
  Watch -->|SSE refresh| UI
  Controllers --> Mail[Email adapter]
  Controllers --> StorageAPI[Object storage adapter]
  Controllers --> Errors[JSON error handler]
~~~

~~~text
foodie-express/
  server/
    src/
      app.js  server.js
      config/  models/  routes/  controllers/
      middleware/  services/  utils/  seed/
    tests/  package.json  .env.example
  client/
    src/
      App.jsx  main.jsx  styles.css
      api/  components/  context/  hooks/  routes/
      pages/  pages/admin/
    tests/  index.html  vite.config.js  package.json  .env.example
  scripts/verify-offline.mjs
  docs/CODE0_LOG.md
  docs/screenshots/
  .gitignore
  README.md
~~~

## Order lifecycle

~~~mermaid
stateDiagram-v2
  [*] --> placed
  placed --> preparing : staff or admin
  preparing --> out_for_delivery : staff or admin
  out_for_delivery --> delivered : staff or admin
  placed --> cancelled : customer owner, staff or admin
  delivered --> [*]
  cancelled --> [*]
~~~

Only the current owner, staff or an admin can read an order. Each transition matches the stored status in the database update and appends an event. An invalid transition returns 422. Another customer's order returns 404.

Each request line contains `menuItemId`, `expectedPricePaise` for comparison and integer `quantity` (1–20). The API rejects duplicate dishes, empty orders, more than 100 distinct dishes, unknown fields and unavailable menu items. Each stored line includes its name and unit price snapshot. Menu prices and order totals are integer paise. Tax is 5% of the subtotal rounded once to the nearest paisa, half up. Delivery costs ₹40. Two ₹100 dishes cost ₹250 including ₹10 tax.

Dashboard counts include all orders. Sales include only delivered gross totals including tax and delivery. The chart uses delivery dates in Asia/Kolkata for today and six preceding calendar days with zero-filled gaps. Top five items rank by all-time delivered quantity and use their latest delivered name.

## Development with Code0

I used the [Code0 VS Code extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) in five stages. I started by defining the data model and pricing rules, then used those rules to guide the API, interface and tests. The [original activity log](docs/CODE0_LOG.md) records the prompts and outputs from the initial implementation.

| Task | How I used Code0 | Where to review |
| --- | --- | --- |
| 1. Database design | Asked for four Mongoose models, environment validation and a repeatable sample menu seed. | [Models](server/src/models) · [Seed](server/src/seed/seed.js) |
| 2. Ordering API | Specified who can change an order, how the server calculates totals and which orders count toward revenue. Code0 drafted the routes, validation and aggregation logic. | [Routes](server/src/routes) · [Controllers](server/src/controllers) |
| 3. API regression tests | Asked for checks covering invalid order lines, role boundaries and dashboard calculations with a temporary database. | [Server tests](server/tests) |
| 4. Customer and staff screens | Used Code0 to connect the React cart, order tracking, menu editor and sales charts to the same API. | [React pages](client/src/pages) |
| 5. Client tests and review | Asked for cart and checkout tests and a review of concurrent catalog edits. The review led to serialized writes and recovery after failed updates. | [Client tests](client/tests) · [Write queue](server/src/utils/catalogWrite.js) |

One useful design decision was to keep prices under server control. A saved cart can outlive a menu edit. At checkout, the API reads the current prices and saves a snapshot on the order. This lets staff change tomorrow’s menu without rewriting yesterday’s receipts.

The Code0 log describes the initial offline work. OpenAI Codex assisted with subsequent Render and Atlas configuration, catalog updates, live screenshots and submission documentation. This production-readiness branch also used Codex for the implementation and local validation. The [verification steps](#verification) distinguish offline checks from database and browser tests.

## Local setup

Use Node.js 24, npm and MongoDB 7 or newer configured as a **replica set**. A single local member is enough. Transactions protect catalog writes, store policy, status changes and checkout. Order notifications use change streams. Do not connect development, CI or test processes to Atlas production.

### Run with Docker Compose

Copy `server/.env.example` to `server/.env` and set unique local `JWT_SECRET` and `ADMIN_PASSWORD` values. From the repository root run the following commands. Compose uses its own local MongoDB volume and publishes the app only on loopback.

~~~sh
docker compose --env-file server/.env up -d --build
docker compose --env-file server/.env exec app npm run migrate
docker compose --env-file server/.env exec app npm run seed
~~~

Open http://localhost:4000. Use `docker compose --env-file server/.env down` to stop the services without removing local data.

### Run from source

From a new clone, use PowerShell. If you already have local settings, keep them. Start a fresh local MongoDB instance in a dedicated data directory with `mongod --replSet rs0 --bind_ip 127.0.0.1 --dbpath <directory>`. Initialize that new replica once with `mongosh --eval "rs.initiate()"` and wait for the primary.

~~~powershell
# If starting from the supplied Git bundle, run these two commands first.
# Skip them when already at the repository root or using the extracted ZIP.
git clone --branch production-readiness ./Foodie-Express-production.bundle foodie-express
Set-Location foodie-express
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
$env:MONGOMS_DISABLE_POSTINSTALL = 'true'
npm --prefix server ci
npm --prefix client ci
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

Put the generated value in `server/.env` as `JWT_SECRET`. Set a separate local admin password before seeding. Keep both files out of Git.

~~~powershell
npm --prefix server run migrate
npm --prefix server run seed
npm --prefix server run dev
~~~

In a second terminal at the project root run `npm --prefix client run dev`. Open http://localhost:5173 and check http://localhost:4000/ready. The seed creates three categories, twelve dishes and an admin. Repeating it preserves the existing password. Register a separate customer to test ordering. To provision a verified employee account, an authorized operator can run `npm --prefix server run staff -- employee@example.test`. This revokes previous sessions and records the role change. Never grant a role solely on the basis of a supplied email.

### Environment reference

Only `VITE_API_URL` belongs in the client configuration. Other application settings are server-side. Omit optional provider variables entirely when unused.

| Variable | Purpose |
| --- | --- |
| NODE_ENV | development, test or production. Production requires HTTPS for session cookies. |
| PORT | API port, default 4000. Render supplies this value. |
| CLIENT_ORIGIN | Exact browser origin without a trailing slash, locally http://localhost:5173 |
| MONGO_URI | Local example `mongodb://127.0.0.1:27017/foodie_express?replicaSet=rs0` |
| JWT_SECRET | Private signing secret of at least 32 characters shared by server instances |
| ADMIN_EMAIL, ADMIN_PASSWORD | Local seed only. Password length 12 or more characters, at most 72 UTF-8 bytes. |
| VITE_API_URL | http://localhost:4000/api for development, /api when building the single-origin app |
| SERVE_CLIENT | true serves client/dist and listens on all interfaces. Defaults to false. |
| RENDER | Platform-provided flag enabling the client build, static hosting, one trusted proxy and database name foodie_express |
| MAIL_API_KEY, MAIL_FROM | Resend key and verified sender address |
| STORAGE_URL, STORAGE_KEY | Supabase project HTTPS origin and server-only JWT API key for the dishes bucket |
| ERROR_WEBHOOK | Optional HTTPS endpoint for sanitized error notifications |
| MONGOMS_SYSTEM_BINARY | Absolute path to the local mongod executable for tests |
| MONGOMS_DISABLE_POSTINSTALL, MONGOMS_RUNTIME_DOWNLOAD | Use true and false respectively to prevent automatic test database binary downloads |

The local email adapter keeps links in a private in-process test inbox. It does not deliver to a real mailbox. The local image adapter stores up to 50 images in memory. Production returns 503 for unconfigured provider operations. The real storage adapter converts JPEG, PNG or WebP uploads up to 4 MiB to WebP, strips metadata and caps width at 960 pixels. Configure both providers in staging before release.

## Verification

Run from the repository root after installing dependencies. Keep ports 4813 and 4814 free. Tests create temporary local replica sets. The standalone smoke check repeats migrations and seeding, then checks record counts.

~~~powershell
$env:MONGOMS_SYSTEM_BINARY = (Get-Command mongod -ErrorAction Stop).Source
$env:MONGOMS_RUNTIME_DOWNLOAD = 'false'
node scripts/verify-offline.mjs
npm --prefix server run lint
npm --prefix client run lint
npm --prefix server test
npm --prefix client test
npm --prefix server audit
npm --prefix client audit
Push-Location server
node scripts/smoke.mjs
Pop-Location
$env:VITE_API_URL = '/api'
npm --prefix client run build
node server/node_modules/@playwright/test/cli.js install chromium --only-shell
npm --prefix server run e2e
Remove-Item Env:VITE_API_URL
~~~

The Chromium tests use a mobile customer window and a separate admin browser context on a second Node process. They exercise registration, keyboard dismissal, totals, order creation and delivery through SSE and polling. [CI](.github/workflows/verify.yml) also builds a container. Run manual keyboard, screen reader, zoom, high contrast and small-device checks before making a WCAG conformance claim.

## API guide

All paths below use the `/api` prefix except `/health` and `/ready`. Send cookies and `X-Foodie-Request: 1` on writes. The API rejects cross-site writes and unexpected browser origins. The non-simple header requires a successful CORS preflight for cross-origin scripts. Sessions last two hours. Logout, password reset and password change invalidate all sessions for that account. Email verification is available to customers and required for staff provisioning.

| Routes | Access and use |
| --- | --- |
| POST /auth/register, /auth/login, /auth/logout | Register as customer, authenticate, end all sessions |
| GET /auth/me, GET or PUT /auth/profile | Signed-in identity, name and saved addresses |
| POST /auth/password, /auth/verification | Current and new password, or send verification link |
| POST /auth/forgot, /auth/reset, /auth/verify | Request recovery or consume a single-use token within 30 minutes |
| GET /categories, /menu, /menu/:id, /store | Public catalog and service policy. Menu filters include q, category, isVeg and sort. |
| POST /categories or /menu, PATCH or DELETE by ID | Admin catalog writes |
| POST /orders, GET /orders/mine | Customer checkout and history |
| GET /orders/:id, PATCH /orders/:id/cancel | Owner, staff or admin. Cancellation requires placed status. |
| GET /admin/orders, PATCH /admin/orders/:id/status | Staff or admin, with status and q filters on the list |
| GET /events | Authenticated invalidation stream. Details are reloaded under the current role. |
| GET /admin/dashboard, GET /admin/audit, PUT /admin/store, POST /admin/images | Admin analytics, history, policy and raw image uploads |
| GET /health, GET /ready | Process health and writable replica readiness |

Catalog, order and audit lists accept `page` and `limit` (default 12, maximum 50). Dashboard aggregates are bounded. The client collects all category pages for the category picker.

### Checkout contract

Generate a random UUID for each distinct checkout attempt. Retry an uncertain response with the same key and identical payload. The unique index is scoped to the customer. A key reused for different details returns 409. A changed price returns 409 and missing or unavailable dishes return 422. Refresh and ask for confirmation. Only the database supplies the actual unit prices. Replace the example identifiers and price with current local data.

~~~json
{
  "requestKey": "f96937e2-07c0-4f48-a4d5-8fd98c0d3bcb",
  "items": [{"menuItemId":"0123456789abcdef01234567","quantity":2,"expectedPricePaise":10000}],
  "deliveryAddress":{"line1":"11 Test Road","city":"Pune","state":"Maharashtra","postalCode":"411001"},
  "phone":"9876543210",
  "paymentMethod":"cod"
}
~~~

## Release considerations

The shared transaction fence favors consistency for one restaurant and can limit throughput. Benchmark peak loads and transaction retries before scaling. Login and write quotas use fixed windows and hashed IP keys. Verify forwarded addresses and tune limits for shared networks. Review infrastructure logs for query data before enabling order searches by phone. Email delivery is asynchronous without durable retries. Monitor stream failures, backup coverage, orphaned uploads and audit retention. See [deployment guidance](docs/DEPLOYMENT.md).
