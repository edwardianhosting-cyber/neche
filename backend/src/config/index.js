// Central environment configuration. All values come from env vars
// (loaded from .env files by the npm scripts / hosting platform).
// Secrets must only ever be set server-side — never commit real values.
const list = (v, fallback) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : fallback);

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 4001),
  databaseUrl: process.env.DATABASE_URL || '',
  frontendUrl: process.env.FRONTEND_URL || '',
  frontendOrigins: list(process.env.FRONTEND_ORIGIN, []),
  jwtSecret: process.env.JWT_SECRET || process.env.API_KEY || 'dev-only-change-me',
  emailService: {
    url: (process.env.EMAIL_SERVICE_URL || '').replace(/\/$/, ''),
    secret: process.env.EMAIL_SERVICE_SECRET || '',
  },
  bizklux: {
    baseUrl: (process.env.BIZKLUX_BASE_URL || '').replace(/\/$/, ''),
    apiKey: process.env.BIZKLUX_API_KEY || '',
    sender: process.env.BIZKLUX_SENDER || '',
    sendPath: process.env.BIZKLUX_SEND_PATH || '/messages/send',
    customerChannel: process.env.BIZKLUX_CUSTOMER_CHANNEL || 'sms',
  },
  payments: {
    provider: (process.env.PAYMENT_PROVIDER || '').toLowerCase(),
    paystackSecretKey: process.env.PAYSTACK_SECRET_KEY || '',
  },
  campaignWorkerEnabled: process.env.CAMPAIGN_WORKER_ENABLED === 'true',
};

export const bizkluxEnabled = () => Boolean(config.bizklux.baseUrl && config.bizklux.apiKey);
export const emailEnabled = () => Boolean(config.emailService.url && config.emailService.secret);
export const paystackEnabled = () => config.payments.provider === 'paystack' && Boolean(config.payments.paystackSecretKey);
// Local testing only: PAYMENT_PROVIDER=test simulates the hosted payment
// page (redirect back with a TEST- reference that verifies as paid).
// Never set this on a public deployment.
export const testPaymentsEnabled = () => config.payments.provider === 'test';
