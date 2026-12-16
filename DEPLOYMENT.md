# Neche's Kitchen — Deployment Runbook

## Architecture

| Component | Technology | Hosting | Notes |
|---|---|---|---|
| Frontend | React + Vite (`frontend/`) | Vercel | Talks only to the API via `VITE_API_BASE_URL` |
| Backend API | Node.js + Express (`backend/`) | Render | All DB access + payment verification happens here |
| Database | PostgreSQL | Neon | One Neon database |
| Email service | Node.js + nodemailer (`email-service/`) | Fly.io | Called by the backend with a shared secret |
| WhatsApp/SMS/email | Bizklux | Bizklux | Backend client in `backend/src/services/bizkluxService.js` |
| Payments | Paystack (server-side) | Paystack | Init/verify/webhook in `backend/src/controllers/paymentsController.js` + `backend/src/services/paymentService.js` |

Rules enforced by this codebase: no MongoDB/Firebase; PostgreSQL only through
the backend; no database credentials or secret keys in frontend code; no
secrets committed to git (`.env*` ignored, only `*.example` templates tracked);
payment confirmation is always verified server-side (Paystack API + signed
webhook HMAC), never trusted from the browser redirect.

Frontend API base URL (build-time on Vercel):

```
VITE_API_BASE_URL=https://your-backend.onrender.com/api
```

(The older `VITE_API_URL` name is still accepted as a fallback.)

| | |
|---|---|
| Frontend (local) | http://localhost:5173 |
| API (local) | http://localhost:4001/api |
| Backend env | `backend/.env` (from `backend/.env.example`) |
| Frontend env | `frontend/.env` (from `frontend/.env.example`) |
| Database | Neon database (or compose `db`) |

## Option 1 — Docker Compose (fastest full stack)

```bash
docker compose up --build
# web: http://localhost:5173   API: http://localhost:4001/api/health
```

Then seed the database (staff accounts, outlets, menu):

```bash
docker compose exec api node sql/seeds/seed.js
```

Override secrets via environment: `JWT_SECRET`, `DB_PASSWORD`, etc. (see `docker-compose.yml`).

## Option 2 — Managed hosting (Vercel + Render + Neon)

1. **Database:** create one Neon project/database. Keep the connection string secret.
2. **API:** import the repo on Render using `render.yaml` (or create a Web Service manually with root directory `backend/`). Set `DATABASE_URL`, `FRONTEND_ORIGIN` (your Vercel URL), and let Render generate `JWT_SECRET`.
3. **Schema + seed:**
   ```bash
   cd backend
   npm install
   cp .env.example .env   # fill DATABASE_URL + JWT_SECRET
   npm run migrate
   npm run seed
   ```
   `migrate` applies `sql/migrations/` in order; `seed` applies `sql/schema.sql` (idempotent v2) and creates outlets, menu, settings and staff accounts.
4. **Frontend:** create a Vercel project from `frontend/` with env `VITE_API_BASE_URL=<your Render URL>/api`. Vite bakes env at build time, so rebuild after changing it. `frontend/vercel.json` handles SPA routing.
5. **Email service (Fly.io):** `cd email-service && fly deploy`, set secrets (`EMAIL_SERVICE_SECRET`, `SMTP_*`, `MAIL_FROM`) with `fly secrets set` — see `email-service/README.md`. Then set `EMAIL_SERVICE_URL=https://neches-kitchen-email.fly.dev` + the same `EMAIL_SERVICE_SECRET` on the Render API.
6. **Bizklux:** set `BIZKLUX_BASE_URL` + `BIZKLUX_API_KEY` (+ optional `BIZKLUX_SENDER`, `BIZKLUX_CUSTOMER_CHANNEL=whatsapp|sms`) on the Render API. Campaigns then deliver to customer contacts in the background; order updates text customers automatically. Confirm the send path (`BIZKLUX_SEND_PATH`, default `/messages/send`) against your Bizklux dashboard.
7. **Payments (Paystack):** set `PAYMENT_PROVIDER=paystack` + `PAYSTACK_SECRET_KEY` on the Render API, and register the webhook `https://<api>/api/payments/webhook/paystack` in the Paystack dashboard. Checkout then shows a "Pay now" button; confirmation comes from server-side verify + signed webhook only.

## Local development without Docker

```bash
# Terminal 1 — API
cd backend && npm install
cp .env.example .env   # set DATABASE_URL (Neon or local Postgres)
npm run migrate
npm run seed
npm run dev            # :4001

# Terminal 2 — frontend
cd ../frontend && npm install
cp .env.example .env
npm run dev            # :5173
```

## Staff accounts (created by seed)

| Email | Role | Portal |
|---|---|---|
| superadmin@necheskitchen.local | super-admin | `/admin/super-admin` |
| boss@necheskitchen.local | boss | `/admin/boss` |
| chef@necheskitchen.local | chef | `/admin/chef` |
| dispatch@necheskitchen.local | dispatch | `/admin/dispatch` |

Passwords default to `SuperAdmin123!` / `Boss12345!` / `Chef12345!` / `Dispatch123!`
for local dev — override with `SEED_SUPERADMIN_PASSWORD`, `SEED_BOSS_PASSWORD`,
`SEED_CHEF_PASSWORD`, `SEED_DISPATCH_PASSWORD` before seeding production, and
rotate after first sign-in. Customers self-register at `/login`.

## Environment variables

Backend: `NODE_ENV`, `PORT`, `DATABASE_URL` (Neon), `FRONTEND_ORIGIN`
(comma-separated allowed), `JWT_SECRET` (falls back to `API_KEY`), plus optional
integrations: `EMAIL_SERVICE_URL`, `EMAIL_SERVICE_SECRET`, `BIZKLUX_BASE_URL`,
`BIZKLUX_API_KEY`, `BIZKLUX_SENDER`, `PAYMENT_PROVIDER`, `PAYSTACK_SECRET_KEY`.
Email service (Fly.io secrets): `EMAIL_SERVICE_SECRET`, `SMTP_HOST/PORT/SECURE/USER/PASS`, `MAIL_FROM`.

Frontend (build-time): `VITE_API_BASE_URL` = `<API base>/api`.

## Production checklist

- [ ] Strong unique `JWT_SECRET`; never commit `.env*` files.
- [ ] `FRONTEND_ORIGIN` restricted to the real frontend origin(s).
- [ ] Seed staff with overridden passwords; delete/disable unused accounts via Super Admin portal.
- [ ] Verify `GET /api/health` returns `database: connected` on the API.
- [ ] Place a test order end-to-end (customer checkout → chef Preparing → Ready → dispatch Out for delivery → Delivered) and track it with the tracking code.
- [ ] Configure Bizklux (`BIZKLUX_BASE_URL`, `BIZKLUX_API_KEY`) — campaigns queue in the DB and skip gracefully until set.
- [ ] Configure Paystack (`PAYMENT_PROVIDER=paystack`, `PAYSTACK_SECRET_KEY`, webhook URL) — until then checkout offers pay-at-outlet and payments record as unpaid; staff can still mark paid manually at POS.
- [ ] Deploy the email service to Fly.io and set `EMAIL_SERVICE_URL`/`EMAIL_SERVICE_SECRET` + SMTP secrets — order/welcome emails are best-effort and never block checkout.
- [ ] Back up the Neon database on a regular retention schedule.

## API summary

Auth: `POST /api/auth/login|register`, `GET /api/auth/me`, staff CRUD under `/api/auth/staff` (super-admin).
Public: `GET /api/menu`, `GET /api/outlets`, `POST /api/orders`, `GET /api/orders/track?code=|phone=`, `GET /api/settings`, `GET /api/content`, `POST /api/customers/feedback`.
Staff (JWT + role): orders list/status, menu write, outlets write, campaigns, notifications, `/api/customers`, `/api/customers/loyalty`, `/api/reports`, payments list/manual-verify, settings/content updates.
Payments: `GET /api/payments/config` (public), `POST /api/payments/initialize`, `GET /api/payments/verify/:reference`, `POST /api/payments/webhook/paystack` (HMAC-verified).
Uploads: `POST /api/uploads/menu-image` (staff multipart image upload, served from `/uploads/menu/`).
Docs: `GET /api/docs` (browsable) and `GET /api/docs.json` (OpenAPI).

Backend layout: `backend/src/{config,controllers,models,services,validators,utils,jobs,middleware,routes,docs}`, migrations in `backend/sql/migrations/` (`npm run migrate`), seed in `backend/sql/seeds/seed.js`, tests in `backend/tests/` (`npm test`).
