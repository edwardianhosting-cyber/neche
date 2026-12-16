# Neche's Kitchen — Frontend

One Vite + React app containing both experiences:

- Customer website: `/` (menu, cart, checkout, locations, order tracking)
- Customer account: `/login`
- Staff sign-in: `/admin/login`
- Staff portal directory: `/admin`
- Role workspaces (left-sidebar dark kitchen theme): `/admin/super-admin`, `/admin/boss`, `/admin/chef`, `/admin/dispatch`

## Run locally

```bash
npm install
cp .env.example .env   # Leave VITE_API_BASE_URL empty for automatic LAN detection
npm run dev            # :5173 → API on port 4001
npm run build          # production build to dist/
npm run typecheck
```

See [`../DEPLOYMENT.md`](../DEPLOYMENT.md) for Docker/Vercel/Render deployment.

## Backend integration status

The frontend is wired to the Express/Postgres backend (`VITE_API_BASE_URL`, see `src/lib/api.ts`). It never accesses the database or secret keys directly.

- Customer menu, outlets and site content load from the API (with built-in demo data as offline fallback).
- Checkout creates a real order (`POST /api/orders`) and shows its tracking code; tracking lookup uses `GET /api/orders/track`.
- Cart and checkout details persist in `localStorage`.
- Staff sign-in (`/admin/login`) issues a JWT; portal access is role-guarded both in the UI and on the API. Each portal keeps its own **left-side** navigation (see `src/admin/roles/*/App.tsx`).
- Admin orders, POS order creation, kitchen menu control, delivery/dispatch status changes, outlets, customers, loyalty, feedback, campaigns, reports, settings and the Content Studio all call the backend, falling back to on-device demo state only when the API is unreachable.
- Customers can register at `/login` and earn loyalty points automatically from orders.

Pending external configuration before live trading: Bizklux WhatsApp/SMS/email
delivery (campaigns queue in the backend), and an online payment gateway
(orders currently record payment as unpaid / pay-at-outlet until configured).
