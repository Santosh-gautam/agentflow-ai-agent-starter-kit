const MAX_TRACKED_KEYS = 10_000;

/**
 * Adds standard hardening HTTP response headers (helmet-equivalent, zero deps).
 */
export const securityHeaders = (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('X-XSS-Protection', '0');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  next();
};

/**
 * Creates a bounded in-memory sliding-window rate limiter.
 * Relies on Express `req.ip` (configured via `app.set('trust proxy', ...)`),
 * rather than blindly trusting spoofable `x-forwarded-for` headers.
 */
export const createRateLimiter = ({
  windowMs = 60_000,
  max = 30,
  message = 'Too many requests. Please wait a moment and try again.',
} = {}) => {
  const hits = new Map();

  const cleanup = () => {
    const cutoff = Date.now() - windowMs;
    for (const [key, timestamps] of hits) {
      const recent = timestamps.filter((t) => t > cutoff);
      if (recent.length === 0) {
        hits.delete(key);
      } else {
        hits.set(key, recent);
      }
    }
  };

  const timer = setInterval(cleanup, Math.max(windowMs, 30_000));
  if (typeof timer.unref === 'function') {
    timer.unref();
  }

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;

    if (!hits.has(key) && hits.size >= MAX_TRACKED_KEYS) {
      cleanup();
      if (hits.size >= MAX_TRACKED_KEYS) {
        const oldestKey = hits.keys().next().value;
        if (oldestKey !== undefined) hits.delete(oldestKey);
      }
    }

    const recent = (hits.get(key) || []).filter((t) => t > cutoff);
    const remaining = Math.max(0, max - recent.length);
    const resetSeconds = Math.ceil((recent.length > 0 ? recent[0] + windowMs - now : windowMs) / 1000);

    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(Math.max(0, remaining - 1)));
    res.setHeader('RateLimit-Reset', String(Math.max(1, resetSeconds)));

    if (recent.length >= max) {
      res.setHeader('Retry-After', String(Math.max(1, resetSeconds)));
      return res.status(429).json({ error: message });
    }

    recent.push(now);
    hits.set(key, recent);
    return next();
  };
};

/**
 * Validates allowed origins strictly (allows non-browser requests with no Origin header).
 */
export const createCorsOptions = (allowedOrigins) => {
  const allowedSet = new Set(allowedOrigins);
  return {
    origin(origin, callback) {
      if (!origin || allowedSet.has(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS policy.'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'x-gemini-api-key', 'x-provider-api-key'],
    maxAge: 600,
  };
};
