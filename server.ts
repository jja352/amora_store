import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI} from '@google/genai';
import {
  buildSharedSupportSystemInstruction,
  registerSupportRoutes,
} from './server-support.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 5 * 60 * 1000;
const MAX_CHAT_REQUESTS = 25;
const CHAT_WINDOW_MS = 5 * 60 * 1000;
const CHAT_TIMEOUT_MS = 30_000;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
});

interface AdminSession {
  email: string;
  createdAt: number;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const sessions = new Map<string, AdminSession>();
const loginAttempts = new Map<string, RateBucket>();
const chatBuckets = new Map<string, RateBucket>();

// Periodically evict expired sessions and rate-limit buckets to prevent memory growth.
const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [token, session] of sessions.entries()) {
    if (now - session.createdAt > SESSION_TTL_MS) {
      sessions.delete(token);
    }
  }
  for (const [ip, bucket] of loginAttempts.entries()) {
    if (now > bucket.resetAt) {
      loginAttempts.delete(ip);
    }
  }
  for (const [ip, bucket] of chatBuckets.entries()) {
    if (now > bucket.resetAt) {
      chatBuckets.delete(ip);
    }
  }
}, 10 * 60 * 1000);
cleanupTimer.unref?.();

// In-memory claimed admin password hash used only when ADMIN_PASSWORD env var is unset.
let claimedPasswordHash: string | null = null;
let claimedPasswordSalt: string | null = null;

function getConfiguredAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || 'javeriajabeen443@gmail.com').trim().toLowerCase();
}

function getConfiguredAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyClaimedPassword(password: string): boolean {
  if (!claimedPasswordHash || !claimedPasswordSalt) {
    return false;
  }
  const derived = crypto.scryptSync(password, claimedPasswordSalt, 64);
  const stored = Buffer.from(claimedPasswordHash, 'hex');
  if (derived.length !== stored.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, stored);
}

function isRateLimited(map: Map<string, RateBucket>, key: string, max: number): boolean {
  const now = Date.now();
  const bucket = map.get(key);
  if (!bucket || now > bucket.resetAt) {
    return false;
  }
  return bucket.count >= max;
}

function recordBucket(map: Map<string, RateBucket>, key: string, windowMs: number): void {
  const now = Date.now();
  const bucket = map.get(key);
  if (!bucket || now > bucket.resetAt) {
    map.set(key, {count: 1, resetAt: now + windowMs});
    return;
  }
  bucket.count += 1;
}

function extractBearerToken(authHeader: string | undefined): string | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getValidSession(token: string | null): AdminSession | null {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    sessions.delete(token);
    return null;
  }
  return session;
}

function createSession(email: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {email, createdAt: Date.now()});
  return token;
}

function buildChatPrompt(rawBody: Record<string, unknown>): {
  error?: string;
  prompt?: string;
  systemInstruction?: string;
} {
  const message = typeof rawBody?.message === 'string' ? rawBody.message.trim() : '';
  const history: unknown[] = Array.isArray(rawBody?.history) ? rawBody.history.slice(-6) : [];
  const catalogContext =
    typeof rawBody?.catalogContext === 'string' ? rawBody.catalogContext.slice(0, 3200) : '';

  if (!message) {
    return {error: 'Message cannot be empty.'};
  }
  if (message.length > 1000) {
    return {error: 'Message is too long. Please keep it under 1,000 characters.'};
  }

  const formattedHistory = history
    .filter(
      (entry: unknown): entry is {role: string; text: string} =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as {role?: unknown}).role === 'string' &&
        typeof (entry as {text?: unknown}).text === 'string',
    )
    .map(
      (entry: {role: string; text: string}) =>
        `${entry.role === 'user' ? 'Reader' : 'Worldleaf'}: ${entry.text.slice(0, 450)}`,
    )
    .join('\n');

  const systemInstruction = buildSharedSupportSystemInstruction(
    catalogContext ? `Current Catalog:\n${catalogContext}` : '',
  );

  const prompt = formattedHistory
    ? `Recent conversation:\n${formattedHistory}\n\nReader: ${message}`
    : message;

  return {prompt, systemInstruction};
}

function classifyGeminiError(err: unknown): {status: number; message: string} {
  const rawMsg = err instanceof Error ? err.message : 'Unexpected server error';
  if (/abort|timeout/i.test(rawMsg)) {
    return {status: 504, message: 'The concierge took too long to respond. Please try again.'};
  }
  if (/403|PERMISSION_DENIED|API_KEY_INVALID/i.test(rawMsg)) {
    return {status: 403, message: 'Please verify your GEMINI_API_KEY in Settings > Secrets.'};
  }
  if (/429|RESOURCE_EXHAUSTED/i.test(rawMsg)) {
    return {status: 429, message: 'The concierge is temporarily busy. Please try again in a moment.'};
  }
  return {status: 500, message: 'Unable to reach the literary concierge right now. Please try again.'};
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Lightweight security headers (compatible with AI Studio iframe embedding).
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'on');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Zero-dependency gzip compression for compressible text/JSON payloads (skips SSE).
app.use((req, res, next) => {
  const acceptEncoding = req.headers['accept-encoding'];
  const acceptsGzip = typeof acceptEncoding === 'string' && acceptEncoding.includes('gzip');
  if (!acceptsGzip || req.path.startsWith('/api/chat/stream')) {
    next();
    return;
  }

  const origSend = res.send.bind(res);
  res.send = ((body?: unknown) => {
    const contentType = String(res.getHeader('Content-Type') || '');
    const alreadyEncoded = Boolean(res.getHeader('Content-Encoding'));
    const compressible =
      !alreadyEncoded &&
      /(text\/|application\/(json|javascript|xml)|image\/svg\+xml)/i.test(contentType);

    if (compressible && (typeof body === 'string' || Buffer.isBuffer(body))) {
      const rawBuf = typeof body === 'string' ? Buffer.from(body) : body;
      if (rawBuf.length >= 1024) {
        const compressed = zlib.gzipSync(rawBuf, {level: 6});
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Length', String(compressed.length));
        return origSend(compressed);
      }
    }
    return origSend(body);
  }) as typeof res.send;
  next();
});

app.use(
  express.json({
    limit: '256kb',
    verify: (req, _res, buf) => {
      (req as express.Request & {rawBody?: Buffer}).rawBody = buf;
    },
  }),
);

function requireAdmin(req: express.Request, res: express.Response): AdminSession | null {
  const token = extractBearerToken(req.headers.authorization);
  const session = getValidSession(token);
  if (!session) {
    res.status(401).json({error: 'Administrator authentication required.'});
    return null;
  }
  return session;
}

registerSupportRoutes(app, ai, requireAdmin);

// Dynamic SEO files using APP_URL when present
app.get('/robots.txt', (_req, res) => {
  const baseUrl = (process.env.APP_URL || '').replace(/\/$/, '');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  const lines = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    baseUrl ? `Sitemap: ${baseUrl}/sitemap.xml` : '',
  ].filter(Boolean);
  res.send(lines.join('\n') + '\n');
});

app.get('/sitemap.xml', (req, res) => {
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const proto = req.get('x-forwarded-proto') || req.protocol || 'https';
  const baseUrl = (process.env.APP_URL || `${proto}://${host}`).replace(/\/$/, '');
  const lastmod = new Date().toISOString().split('T')[0];

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`);
});

// Admin status endpoint so UI knows whether first-run setup or standard login is active.
app.get('/api/admin/status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const envConfigured = getConfiguredAdminPassword().length > 0;
  res.json({
    envConfigured,
    claimed: Boolean(claimedPasswordHash),
    adminEmail: getConfiguredAdminEmail(),
  });
});

// One-time setup fallback when ADMIN_PASSWORD env var is not yet configured.
app.post('/api/admin/setup', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (getConfiguredAdminPassword().length > 0) {
    res.status(409).json({
      error: 'Administrator password is already configured via server environment settings.',
    });
    return;
  }
  if (claimedPasswordHash) {
    res.status(409).json({
      error: 'Administrator password has already been claimed. Please sign in.',
    });
    return;
  }

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!safeEqualStrings(email, getConfiguredAdminEmail())) {
    res.status(403).json({error: 'Email does not match the configured administrator account.'});
    return;
  }
  if (password.length < 6) {
    res.status(400).json({error: 'Choose a password of at least 6 characters.'});
    return;
  }

  const salt = crypto.randomBytes(16).toString('hex');
  claimedPasswordSalt = salt;
  claimedPasswordHash = hashPassword(password, salt);

  const token = createSession(email);
  res.status(201).json({token, email});
});

app.post('/api/admin/login', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const ip = req.ip || 'unknown';
  if (isRateLimited(loginAttempts, ip, MAX_LOGIN_ATTEMPTS)) {
    res.status(429).json({error: 'Too many sign-in attempts. Please wait a few minutes and try again.'});
    return;
  }

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const configuredEmail = getConfiguredAdminEmail();
  const configuredPassword = getConfiguredAdminPassword();

  if (!email || !password) {
    res.status(400).json({error: 'Please enter both email and password.'});
    return;
  }

  if (!configuredPassword && !claimedPasswordHash) {
    res.status(409).json({
      error: 'No administrator password is set yet. Complete the first-run setup first.',
      needsSetup: true,
    });
    return;
  }

  const emailMatches = safeEqualStrings(email, configuredEmail);
  const passwordMatches = configuredPassword
    ? safeEqualStrings(password, configuredPassword)
    : verifyClaimedPassword(password);

  if (!emailMatches || !passwordMatches) {
    recordBucket(loginAttempts, ip, LOGIN_WINDOW_MS);
    res.status(401).json({error: 'Invalid administrator email or password.'});
    return;
  }

  loginAttempts.delete(ip);
  const token = createSession(configuredEmail);
  res.json({token, email: configuredEmail});
});

app.get('/api/admin/session', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const token = extractBearerToken(req.headers.authorization);
  const session = getValidSession(token);
  if (!session) {
    res.status(401).json({authenticated: false});
    return;
  }
  res.json({authenticated: true, email: session.email});
});

app.post('/api/admin/logout', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const token = extractBearerToken(req.headers.authorization);
  if (token) {
    sessions.delete(token);
  }
  res.json({ok: true});
});

// Streaming Literary Concierge chatbot endpoint (SSE) for ultra-low time-to-first-token.
app.post('/api/chat/stream', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (isRateLimited(chatBuckets, ip, MAX_CHAT_REQUESTS)) {
    res.status(429).json({error: 'You have sent several requests quickly. Please pause a moment and try again.'});
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'The literary concierge is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
    });
    return;
  }

  const {error, prompt, systemInstruction} = buildChatPrompt(req.body ?? {});
  if (error || !prompt || !systemInstruction) {
    res.status(400).json({error: error || 'Invalid message.'});
    return;
  }

  recordBucket(chatBuckets, ip, CHAT_WINDOW_MS);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  let clientClosed = false;
  req.on('close', () => {
    clientClosed = true;
  });

  const timeoutHandle = setTimeout(() => {
    if (!clientClosed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify({error: 'The concierge timed out. Please try again.'})}\n\n`);
      res.end();
    }
  }, CHAT_TIMEOUT_MS);

  try {
    const stream = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: {thinking_level: 'minimal'},
      stream: true,
      store: false,
    });

    for await (const event of stream) {
      if (clientClosed || res.writableEnded) break;
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        res.write(`data: ${JSON.stringify({delta: event.delta.text})}\n\n`);
      }
    }

    if (!clientClosed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify({done: true})}\n\n`);
      res.end();
    }
  } catch (err: unknown) {
    if (!clientClosed && !res.writableEnded) {
      const classified = classifyGeminiError(err);
      res.write(`data: ${JSON.stringify({error: classified.message})}\n\n`);
      res.end();
    }
  } finally {
    clearTimeout(timeoutHandle);
  }
});

// Non-streaming fallback endpoint kept for compatibility.
app.post('/api/chat', async (req, res) => {
  const ip = req.ip || 'unknown';
  if (isRateLimited(chatBuckets, ip, MAX_CHAT_REQUESTS)) {
    res.status(429).json({error: 'You have sent several requests quickly. Please pause a moment and try again.'});
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'The literary concierge is unavailable because GEMINI_API_KEY is not configured in Settings > Secrets.',
    });
    return;
  }

  const {error, prompt, systemInstruction} = buildChatPrompt(req.body ?? {});
  if (error || !prompt || !systemInstruction) {
    res.status(400).json({error: error || 'Invalid message.'});
    return;
  }

  recordBucket(chatBuckets, ip, CHAT_WINDOW_MS);

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      generation_config: {thinking_level: 'minimal'},
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      res.status(502).json({error: 'Received an empty response from the literary concierge. Please try again.'});
      return;
    }

    res.json({reply});
  } catch (err: unknown) {
    const classified = classifyGeminiError(err);
    res.status(classified.status).json({error: classified.message});
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        etag: true,
        setHeaders: (res, filePath) => {
          if (filePath.includes(`${path.sep}assets${path.sep}`) && !filePath.includes('src/assets')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else if (/\.(webp|avif|jpe?g|png|svg|woff2?|mp4|webm)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=2592000');
          } else if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Worldleaf server running on http://localhost:${PORT}`);
  });
}

export default app;

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start Worldleaf server:', err);
    process.exit(1);
  });
}
