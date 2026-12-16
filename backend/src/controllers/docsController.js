import { openapiSpec } from '../docs/openapi.js';

// GET /api/docs.json — machine-readable OpenAPI spec.
// GET /api/docs — minimal self-contained browsable listing (no external CDN).
export function getOpenapiSpec(_req, res) {
  return res.json(openapiSpec);
}

export function getDocsPage(_req, res) {
  const rows = Object.entries(openapiSpec.paths)
    .flatMap(([path, ops]) => Object.entries(ops).map(([method, op]) => `
      <tr><td><code>${method.toUpperCase()}</code></td><td><code>${path}</code></td>
      <td>${op.summary || ''}</td><td>${op.security ? '🔒 JWT' : 'public'}</td></tr>`))
    .join('');
  return res.type('html').send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Neche's Kitchen API Docs</title>
<style>body{font-family:system-ui,sans-serif;margin:2rem;color:#1d1a16;background:#faf7f2}
table{border-collapse:collapse;width:100%;background:#fff}td,th{border:1px solid #e5ddd2;padding:.5rem .75rem;text-align:left}code{background:#f1e9dd;padding:.1rem .3rem;border-radius:4px}</style></head>
<body><h1>Neche's Kitchen API</h1>
<p>OpenAPI spec: <a href="/api/docs.json">/api/docs.json</a> · Authenticate staff routes with <code>Authorization: Bearer &lt;JWT&gt;</code> from <code>POST /auth/login</code>.</p>
<table><thead><tr><th>Method</th><th>Path</th><th>Description</th><th>Access</th></tr></thead><tbody>${rows}</tbody></table>
</body></html>`);
}
