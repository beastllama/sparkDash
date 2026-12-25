/**
 * Security response headers for the dashboard HTTP server.
 * CSP is tuned for the SPA: same-origin assets/API, WebSocket telemetry,
 * canvas/blob share cards, data: favicons/notification icons, and React
 * inline style attributes used for dynamic metric widths/colors.
 */

/** @type {Readonly<Record<string, string>>} */
export const SECURITY_HEADERS = Object.freeze({
  "Content-Security-Policy": [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    // Metric bars, charts and DnD use React style= attributes.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // Same-origin REST + WS/WSS (ws/wss schemes are not covered by 'self' alone).
    "connect-src 'self' ws: wss:",
    "worker-src 'self'",
    "manifest-src 'self'",
  ].join("; "),
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
});

/** Express middleware that applies {@link SECURITY_HEADERS} on every response. */
export function securityHeadersMiddleware(_req, res, next) {
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    res.setHeader(name, value);
  }
  next();
}
