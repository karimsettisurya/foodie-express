# FoodieExpress

A single-restaurant ordering application for customers and restaurant staff. Customers browse the menu, keep a cart across visits, order for delivery and track progress. Staff maintain the catalog, manage fulfillment and see sales in Indian rupees.

## Features

- Public dishes with name search, category and diet filters, price sorting, pagination and availability.
- Customer registration, login, logout and protected pages. The browser stores cart contents locally. The server owns the session identity and pricing.
- Cash on Delivery and simulated online payments. Checkout rechecks the selected dishes, collects an Indian address and phone number, and retains the cart on failure.
- Personal history, order timeline and cancellation while placed.
- Admin category and item CRUD, availability toggle, status filtering, valid next steps and a sales dashboard.

## Technology and architecture

React 18, Vite, React Router, Axios, context and hooks, Recharts, Node.js, Express 5, Mongoose, MongoDB, Zod, bcrypt, JWT, Helmet, CORS and express-rate-limit. Both packages use ESM, ESLint and Prettier. Jest, Supertest and mongodb-memory-server cover the API. Vitest, jsdom and React Testing Library cover the client.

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
  Controllers --> DB[Mongoose and MongoDB]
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
  placed --> preparing : admin
  preparing --> out_for_delivery : admin
  out_for_delivery --> delivered : admin
  placed --> cancelled : customer owner or admin
  delivered --> [*]
  cancelled --> [*]
~~~

Only the current owner or an admin can read an order. Each transition matches the stored status in the database update and appends an event. An invalid transition returns 422. Another customer's order returns 404.

Each request line contains only `menuItemId` and integer `quantity` (1–20). The API rejects duplicate dishes, empty orders, more than 100 distinct dishes, unknown fields and unavailable menu items. Each stored line includes its name and unit price snapshot. Menu prices and order totals are integer paise. Tax is 5% of the subtotal rounded once to the nearest paisa, half up. Delivery costs ₹40. Two ₹100 dishes cost ₹250 including ₹10 tax.

Dashboard counts include all orders. Sales include only delivered gross totals including tax and delivery. The chart uses delivery dates in Asia/Kolkata for today and six preceding calendar days with zero-filled gaps. Top five items rank by all-time delivered quantity and use their latest delivered name.

## Prerequisites and setup

Use Node.js 22.16 or compatible Node 22, npm and a running local MongoDB 7 or 8 instance. Use a dedicated development database. The steps below are instructions for a future environment where installing dependencies is permitted. No installation is needed for the offline checks.

From the project root in PowerShell, copy templates once. Keep existing local settings if already configured.

~~~powershell
if (!(Test-Path server/.env)) { Copy-Item server/.env.example server/.env }
if (!(Test-Path client/.env)) { Copy-Item client/.env.example client/.env }
~~~

| File | Setting | Local value or action |
|---|---|---|
| server/.env | PORT | 4000 |
| server/.env | MONGO_URI | mongodb://127.0.0.1:27017/foodie_express |
| server/.env | CLIENT_ORIGIN | http://localhost:5173 without trailing slash |
| server/.env | NODE_ENV | development |
| server/.env | JWT_SECRET | Set a private random value of at least 32 characters |
| server/.env | ADMIN_EMAIL | admin@example.test |
| server/.env | ADMIN_PASSWORD | Choose a private demo password, minimum 12 characters, maximum 72 UTF-8 bytes |
| client/.env | VITE_API_URL | http://localhost:4000/api |

Use localhost consistently for the browser and API. Only public settings belong in Vite variables. Keep secrets out of source control. Production cookies require HTTPS and the design assumes same-site hosting.

### Installation and demo data

When package installation is allowed, run from the root. These commands disable automatic MongoDB binary downloads. npm still needs the packages available.

~~~powershell
$env:MONGOMS_DISABLE_POSTINSTALL = 'true'
$env:MONGOMS_RUNTIME_DOWNLOAD = 'false'
npm --prefix server install
npm --prefix client install
npm --prefix server run seed
~~~

The seed creates three categories, twelve dishes and an admin. Sign in at /login with **admin@example.test** (or the configured email) and the password you set in ADMIN_PASSWORD. There is no bundled password. Rerunning preserves the existing admin password and existing dishes with matching category and name. The script refuses to promote a customer with the configured email. Register a separate customer at /register.

### Development

Open two PowerShell terminals at the root. Run the API in the first and Vite in the second.

~~~powershell
npm --prefix server run dev
~~~

~~~powershell
npm --prefix client run dev
~~~

Open http://localhost:5173 and check http://localhost:4000/api/categories for seeded categories. The API can also run with `npm --prefix server start`.

## Verification

### Offline checks

~~~powershell
node scripts/verify-offline.mjs
~~~

If Node is outside PATH on this machine, use the local executable.

~~~powershell
& 'C:\Users\G9\AppData\Local\Programs\nodejs\node.exe' scripts/verify-offline.mjs
~~~

This checks the file inventory, manifests, JavaScript syntax, relative import paths, service calculations, lifecycle rules, catalog write sequencing and cart logic. It does not parse JSX, start either application or contact a database.

### Full suite with dependencies

Use a locally available compatible mongod executable for the temporary test server. Set MONGOMS_SYSTEM_BINARY to its absolute path if it is outside PATH. The integration suite disables runtime binary downloads and creates its own temporary database.

~~~powershell
$env:MONGOMS_RUNTIME_DOWNLOAD = 'false'
$env:MONGOMS_SYSTEM_BINARY = (Get-Command mongod -ErrorAction Stop).Source
npm --prefix server test
npm --prefix client test
npm --prefix server run lint
npm --prefix client run lint
npm --prefix client run build
~~~

Optional formatting rewrites source files. Use `npm --prefix server run format` and `npm --prefix client run format` when desired.

### Manual checklist

1. Seed twice and check category and dish counts. Register a customer, sign out and sign in again.
2. Search for paneer, filter by category and diet, change price order, then add two items and reload. Verify the cart survives.
3. Try an invalid PIN and phone. Check that neither submits. Place a valid order and compare its total to the example formula.
4. Open another customer session and try the first order URL. Expect 404. Cancel a placed order and verify its terminal timeline.
5. Sign in as admin in a separate browser profile. Edit a dish price and confirm the previous receipt stays unchanged. Toggle availability and verify checkout rejects a stale cart.
6. Advance a second order through preparation and delivery. Refresh the customer detail screen after each step. Verify cancellation disappears after preparation and only delivered revenue increases.

## API reference

Prefix every path with `/api`. Successful responses contain `{success,message,data}` and optionally `pagination` with page, limit, total and pages. Errors contain `{success:false,message,errors?}`. Validation errors use 400, unauthenticated requests 401, forbidden roles 403, missing records 404, conflicts 409, invalid business operations 422, throttling 429 and unexpected errors 500. Lists default to page 1 and limit 12 with a maximum of 100. Mongoose resource identifiers use `_id`. The public user profile uses `id` and excludes password hashes.

| Method | Path | Role | Request | Response data |
|---|---|---|---|---|
| POST | /auth/register | Public | name, email, password | 201 public user, set JWT cookie |
| POST | /auth/login | Public | email, password | 200 public user, set JWT cookie |
| GET | /auth/me | Either signed-in role | - | 200 public user |
| POST | /auth/logout | Public | - | 200 null, clear cookie |
| GET | /categories | Public | - | 200 Category[] |
| POST | /categories | Admin | name, description? | 201 Category |
| PATCH | /categories/:id | Admin | changed category fields | 200 Category |
| DELETE | /categories/:id | Admin | - | 200 null |
| GET | /menu | Public | category?, q?, isVeg?, sort? (price_asc or price_desc), page?, limit? | 200 MenuItem[] with availability and pagination |
| GET | /menu/:id | Public | - | 200 MenuItem |
| POST | /menu | Admin | category, name, pricePaise, isVeg, description?, imageUrl?, available? | 201 MenuItem |
| PATCH | /menu/:id | Admin | changed fields including available | 200 MenuItem |
| DELETE | /menu/:id | Admin | - | 200 null |
| POST | /orders | Customer | items[{menuItemId,quantity}], deliveryAddress, phone, paymentMethod | 201 Order |
| GET | /orders/mine | Customer | page?, limit? | 200 Order[] with pagination |
| GET | /orders/:id | Owner or admin | - | 200 Order with history |
| PATCH | /orders/:id/cancel | Owner or admin | - | 200 Order |
| GET | /admin/orders | Admin | status?, page?, limit? | 200 Order[] with pagination |
| PATCH | /admin/orders/:id/status | Admin | status | 200 Order |
| GET | /admin/dashboard | Admin | - | 200 totalOrders, revenuePaise, ordersByStatus, topItems, revenueByDay |

Use a session cookie from registration or login. For cross-origin browser requests send credentials. The checkout request below uses a placeholder menu ID. Substitute an actual menu item ID.

~~~json
{
  "items": [{"menuItemId":"0123456789abcdef01234567","quantity":2}],
  "deliveryAddress":{"line1":"11 Main Road","city":"Pune","state":"Maharashtra","postalCode":"411001"},
  "phone":"9876543210",
  "paymentMethod":"cod"
}
~~~

Payment accepts `cod` or `mock_online`. An optional second address line uses `line2`. An admin update body such as `{"status":"preparing"}` advances a placed order.

## Screenshot placeholders

| Screen | Planned capture |
|---|---|
| Menu and filters | docs/screenshots/menu.png |
| Cart and checkout | docs/screenshots/checkout.png |
| Customer timeline | docs/screenshots/order.png |
| Admin menu and orders | docs/screenshots/management.png |
| Sales dashboard | docs/screenshots/dashboard.png |

## Known Limitations

- Mock online payments, manual refresh, no delivery integration and no image uploads. Images use optional HTTPS URLs.
- One restaurant, INR, India-specific phone and PIN validation and a flat delivery charge.
- Catalog write serialization and auth throttling are process-local. Multiple API instances require shared coordination. Run the seed separately from active catalog edits.
- Cart data belongs to the browser. Logout clears the session cookie. JWTs expire after two hours and have no server-side revocation list.
- Menu changes between the preflight and final order request can change the amount. The API always uses its current prices.
- No package lockfiles or screenshots were generated offline. Confirm dependency compatibility, build, browser behavior and database integrations before release.

## AI Development Experience – Code0

Code0 assisted with the design, schema and API implementation, component development, tests and review. The offline checks isolate pricing, lifecycle and cart behavior from dependencies. The activity log in [docs/CODE0_LOG.md](docs/CODE0_LOG.md) keeps the assessment author's observations and independent verification separate from generated work.
