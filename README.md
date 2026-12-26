# Foodie Express

[**Live demo**](https://foodie-express-nozc.onrender.com/) · [Public repository](https://github.com/karimsettisurya/foodie-express) · [Local setup](#local-setup) · [Code0 experience](#development-with-code0)

Foodie Express is a full-stack ordering app for a single restaurant. Customers compare portions, build a cart and track delivery. Restaurant staff manage dishes, move orders through the kitchen and review sales in Indian rupees.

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

## Technology and architecture

| Layer | Implementation |
| --- | --- |
| Browser | React 18, Vite, React Router, Axios, Context, Recharts |
| HTTP API | Node.js, Express 5, Zod, Helmet, CORS, express-rate-limit |
| Identity | bcrypt password hashes and a JWT in an HTTP-only cookie |
| Storage | MongoDB and Mongoose for users, categories, menu items and orders |
| Tests and tooling | Jest, Supertest, mongodb-memory-server, Vitest, jsdom, React Testing Library, ESLint and Prettier |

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

The Code0 log describes the initial offline work. OpenAI Codex assisted with subsequent Render and Atlas configuration, catalog updates, live screenshots and submission documentation. The [verification steps](#verification) distinguish offline checks from database and browser tests.

## Local setup

Install Git, Node.js 22.16 or a compatible Node 22 release, npm and MongoDB 7 or 8. Start MongoDB locally or use a separate development database on Atlas. The commands below use PowerShell.

### 1. Clone and install

~~~powershell
git clone https://github.com/karimsettisurya/foodie-express.git
Set-Location foodie-express
$env:MONGOMS_DISABLE_POSTINSTALL = 'true'
npm --prefix server install
npm --prefix client install
~~~

### 2. Configure the environment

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

Generate a random signing secret locally with the command below. Paste its output into `JWT_SECRET` in `server/.env`. Set `ADMIN_PASSWORD` separately before seeding. Leave `RENDER` unset locally.

~~~powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
~~~

### 3. Seed the development database

~~~powershell
npm --prefix server run seed
~~~

The seed creates three categories, twelve dishes and an admin. Sign in at /login with **admin@example.test** (or the configured email) and the password you set in ADMIN_PASSWORD. There is no bundled password. Rerunning preserves the existing admin password and existing dishes with matching category and name. The script refuses to promote a customer with the configured email. Register a separate customer at /register.

### 4. Run the application

Open two PowerShell terminals at the root. Run the API in the first and Vite in the second.

~~~powershell
npm --prefix server run dev
~~~

~~~powershell
npm --prefix client run dev
~~~

Open http://localhost:5173 and check http://localhost:4000/api/categories for seeded categories. The API can also run with `npm --prefix server start`.

Use [customer registration](http://localhost:5173/register) in one browser profile. In another, [sign in](http://localhost:5173/login) with your local seed credentials and open the [admin dashboard](http://localhost:5173/admin).

## Verification

### Offline checks

~~~powershell
node scripts/verify-offline.mjs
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

Prefix every path with `/api`. Successful responses contain `{success,message,data}` and optionally `pagination` with page, limit, total and pages. Errors contain `{success:false,message,errors?}`. Validation errors use 400, unauthenticated requests 401, forbidden roles 403, missing records 404, conflicts 409, invalid business operations 422, throttling 429 and unexpected errors 500. Lists default to page 1 and limit 12 with a maximum of 50. Mongoose resource identifiers use `_id`. The public user profile uses `id` and excludes password hashes.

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

Payment accepts only `cod`. An optional second address line uses `line2`. An admin update body such as `{"status":"preparing"}` advances a placed order.

## Known Limitations

- Manual refresh, no delivery integration and no image uploads. Images use optional HTTPS URLs.
- One restaurant, INR, India-specific phone and PIN validation and a flat delivery charge.
- Catalog write serialization and auth throttling are process-local. Multiple API instances require shared coordination. Run the seed separately from active catalog edits.
- Cart data belongs to the browser. Logout clears the session cookie. JWTs expire after two hours and have no server-side revocation list.
- Menu changes between the preflight and final order request can change the amount. The API always uses its current prices.

## Optional providers

Set `MAIL_API_KEY` and `MAIL_FROM` for Resend. Set `STORAGE_URL` to your Supabase project HTTPS origin and `STORAGE_KEY` to the server-side API key for the public dishes bucket. Omit these settings locally for memory-only delivery and image storage. Keep keys on the server.
