import { config } from '../config/index.js';

// Request logging: one line per request with method, path, status, duration.
// JSON in production (log aggregators), compact text in development.
export function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - start) / 1e6;
    const line = {
      time: new Date().toISOString(),
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      durationMs: Math.round(ms * 10) / 10,
      userRole: req.user?.role || null,
    };
    if (config.isProduction) console.log(JSON.stringify(line));
    else console.log(`${line.method} ${line.path} ${line.status} ${line.durationMs}ms`);
  });
  return next();
}
