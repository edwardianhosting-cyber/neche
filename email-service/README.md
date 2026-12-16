# Neche's Kitchen — Email Service (Fly.io)

Small Node.js/Express service that sends transactional email over SMTP using
nodemailer. It exists so email can be deployed and scaled independently of the
main API. **Only the backend calls it** — customers and the frontend never do.

```
Customer checkout / staff events
        │
        ▼
Main API (Render) ──POST /send (Bearer EMAIL_SERVICE_SECRET)──▶ Email service (Fly.io) ──SMTP──▶ Inbox
```

## API

- `GET /health` → `{ ok, service, smtp, port }`
- `POST /send` (auth: `Authorization: Bearer <EMAIL_SERVICE_SECRET>`)
  - Body: `{ to, template, subject?, data?, text?, html? }`
  - Templates: `order-confirmation`, `order-status-update`, `welcome`, `staff-invite`, or pass `text`/`html` directly.
  - Responses: `401` bad secret, `400` invalid recipient/template, `503` SMTP not configured, `502` provider error.

## Deploy to Fly.io

```bash
cd email-service
npm install
fly launch --no-deploy        # first time only (uses existing fly.toml)
fly secrets set EMAIL_SERVICE_SECRET=<same-secret-as-backend>
fly secrets set SMTP_HOST=... SMTP_PORT=587 SMTP_USER=... SMTP_PASS=...
fly secrets set MAIL_FROM="Neche's Kitchen <no-reply@yourdomain>"
fly deploy
fly status                    # GET /health should show smtp: true
```

Then on the main backend (Render env, per project):

```
EMAIL_SERVICE_URL=https://neches-kitchen-email.fly.dev
EMAIL_SERVICE_SECRET=<same-secret>
```

## Local development

```bash
cp .env.example .env          # fill SMTP_* + EMAIL_SERVICE_SECRET
npm install
npm run dev                   # http://localhost:8080
curl http://localhost:8080/health
```

Without `SMTP_HOST`, `/health` reports `smtp: false` and `/send` returns 503 —
the main API treats email as best-effort and order flow is unaffected.
