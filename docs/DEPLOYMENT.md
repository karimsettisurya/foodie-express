# Deploying Foodie Express

These are operator instructions. Test a candidate against a dedicated **staging** database with synthetic records before scheduling any production changes. Never point tests, local development or the sample seed at a production cluster.

## 1. Prepare the release

- Save the current application revision, environment configuration in a secret manager, index inventory, and rollback owner. Confirm backup coverage before any migration. Record the target recovery point and time with the restaurant.
- Run the checks in [README](../README.md#verification). The two-process tests use a local replica set. A successful run says nothing about provider credentials, proxy behavior, network policy or production capacity.
- Use a MongoDB replica set with transactions and collection change streams. Standalone MongoDB is unsupported. On Atlas use a separate project or cluster per environment. Render selects the database named `foodie_express` even if another name appears in the URI. Never share a cluster between a Render preview and production with this configuration.
- Create a dedicated user scoped to the application database with read/write, change-stream and required index privileges. Restrict Atlas network access to the service outbound ranges or a private route. Use TLS and an encoded connection URI. Test connectivity from staging without printing credentials.

## 2. Render service

Create a staging Node service from the reviewed commit with root directory `server`, Node 24, build command `npm ci --omit=dev`, start command `npm start`, health check `/ready`. Keep the full repository available to the build. The Render postinstall script runs the locked Vite build in the sibling client directory. Disable automatic production rollout until sign-off. Alternatively build the root Dockerfile with the repository root as context.

Set `NODE_ENV=production`, `CLIENT_ORIGIN` to the exact HTTPS storefront origin without a trailing slash, a random private `JWT_SECRET` of at least 32 characters shared by replicas and `MONGO_URI` using Render secrets. Render sets `PORT` and `RENDER`. Never include credentials in Vite variables. Do not keep seed passwords on the service. For a new environment use a reviewed private provisioning process for admin creation. Do not seed a live restaurant.

- Email uses a Resend key and a verified sender. Configure `MAIL_API_KEY` and `MAIL_FROM`. Test delivery, expiry and reuse in staging. Links expire after 30 minutes. Delivery currently has no durable retry queue.
- Create a public-read Supabase Storage bucket named `dishes`, with writes restricted to the server. Configure `STORAGE_URL` as the HTTPS project origin and `STORAGE_KEY` as the server-side JWT API key. Verify the bucket accepts WebP and the public URL works. Review key scope, quotas and orphan cleanup. Only publish menu images.
- Set `ERROR_WEBHOOK` to an optional protected HTTPS endpoint accepting JSON event and request ID. Redact request paths with identifiers, query strings, IP addresses, cookies and bodies in infrastructure logs as well as application logs. Never send credentials in test traffic.
- Use one trusted proxy hop when running on Render. Validate the forwarded client address in staging before relying on throttling. Keep SSE response buffering off, allow long requests and check reconnects across instances. Each worker watches orders, sends only invalidations, renews connections every two minutes and emits 15-second heartbeats. If a stream fails, polling continues. Restart a worker with a failed watcher.

## 3. Migration and rollout

1. Check for duplicate index keys and incompatible indexes. Review index build impact on a restored copy. The API also initializes Mongoose indexes at startup.
2. Pause new orders and drain existing writes before switching versions. The earlier client and server do not share the new checkout contract. Avoid mixing old and new writers. Run `npm run migrate` from `server` once using the target environment in a controlled release job. It creates missing indexes and initializes absent session versions. It does not replace orders or drop indexes. Repeat to confirm zero user updates.
3. Deploy server and client together. Expect existing users to sign back in. Verify `/health` returns 200 and `/ready` recognizes a writable replica-set primary. Allow at least 30 seconds for shutdown. SIGTERM and SIGINT drain requests, close streams and disconnect MongoDB, with a 25-second deadline.
4. In staging check unavailable items, simultaneous retries, staff restrictions, policy, object retrieval, recovery mail and receipt totals. Confirm a browser on one worker sees an order handled by another. Test with SSE disabled. Review 403, 409, 422, 429 and 5xx rates, transaction conflicts, lag, memory and stream counts. Reopen ordering only after acceptance checks.

## Backup and restore

Use Atlas-managed snapshots and point-in-time recovery where supported by the selected tier. Set retention and alerting, restrict restore privileges, and record snapshot IDs and UTC timestamps. Back up the image bucket separately with versioning or an encrypted copy. Keep a mapping from release to database and object backup. Never commit exports.

Practice restoring to a separate restricted replica set. Disable outbound mail and webhooks, isolate storage, rotate the restored signing secret and invalidate pending reset and verification links. Check collection counts, indexes, sampled order history and item snapshots, delivered totals and image references against the backup record. Measure elapsed recovery time. Production cutover requires reconciliation of orders placed after the recovery point.

## Rollback

Pause traffic and collect sanitized request IDs. Prefer restoring the last tested **compatible** release and matching environment without undoing additive indexes. An earlier pre-hardening revision does not understand staff permissions, shared counters or the new pricing checks. Keep it offline until those gaps are addressed. Rotate the JWT secret if reverting authentication behavior. For data corruption, preserve the affected database, restore to a separate cluster, reconcile newer orders and switch the URI only after review. Verify readiness, authentication, order status and totals before restoring traffic. Record the cause and recovery timeline.
