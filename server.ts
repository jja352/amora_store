import 'dotenv/config';
import express from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {GoogleGenAI} from '@google/genai';
import {clerkClient, clerkMiddleware, getAuth} from '@clerk/express';
import {
  buildSharedSupportSystemInstruction,
  registerSupportRoutes,
  type VerifiedClerkCustomer,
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

function getConfiguredAdminEmail(): string {
  return (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
}

function getConfiguredAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD || '').trim();
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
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
        `${entry.role === 'user' ? 'Reader' : 'Amorahaven'}: ${entry.text.slice(0, 450)}`,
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

function isPrintableAscii(value: string): boolean {
  return /^[\x21-\x7E]+$/.test(value);
}

function isValidClerkPublishableKey(value: string): boolean {
  return isPrintableAscii(value) && /^pk_(test|live)_[A-Za-z0-9+/=_-]{10,}$/.test(value);
}

function isValidClerkSecretKey(value: string): boolean {
  return isPrintableAscii(value) && /^sk_(test|live)_[A-Za-z0-9_-]{10,}$/.test(value);
}

const clerkPublishableKey = (
  process.env.CLERK_PUBLISHABLE_KEY ||
  process.env.VITE_CLERK_PUBLISHABLE_KEY ||
  ''
).trim();
const clerkSecretKey = (process.env.CLERK_SECRET_KEY || '').trim();

let clerkConfigIssue: string | null = null;
let clerkConfigMessage: string | null = null;

if (!clerkPublishableKey) {
  clerkConfigIssue = 'missing_publishable_key';
  clerkConfigMessage =
    'VITE_CLERK_PUBLISHABLE_KEY and CLERK_PUBLISHABLE_KEY are missing. Copy your Publishable Key (pk_test_...) from Clerk Dashboard → API Keys.';
} else if (!isValidClerkPublishableKey(clerkPublishableKey)) {
  clerkConfigIssue = 'invalid_publishable_key';
  clerkConfigMessage =
    'CLERK_PUBLISHABLE_KEY appears invalid or masked. Paste the full plaintext key starting with pk_test_ (or pk_live_) from Clerk Dashboard → API Keys.';
} else if (!clerkSecretKey) {
  clerkConfigIssue = 'missing_secret_key';
  clerkConfigMessage =
    'CLERK_SECRET_KEY is missing. Copy your Secret Key (sk_test_...) from Clerk Dashboard → API Keys and paste it into Secrets.';
} else if (clerkSecretKey.includes('\u2022') || !isPrintableAscii(clerkSecretKey)) {
  clerkConfigIssue = 'masked_or_non_ascii_secret_key';
  clerkConfigMessage =
    'CLERK_SECRET_KEY contains masked bullet characters (•) or invalid non-ASCII characters. Open Clerk Dashboard → API Keys, click the Copy button next to Secret Key to copy the real sk_test_... value, replace CLERK_SECRET_KEY in Secrets, and click Apply.';
} else if (!isValidClerkSecretKey(clerkSecretKey)) {
  clerkConfigIssue = 'invalid_secret_key';
  clerkConfigMessage =
    'CLERK_SECRET_KEY must be the full plaintext key starting with sk_test_ (or sk_live_) from Clerk Dashboard → API Keys.';
}

const isClerkServerConfigured = clerkConfigIssue === null;

const clerkAuthorizedParties = (process.env.CLERK_AUTHORIZED_PARTIES || '')
  .split(',')
  .map((entry) => entry.trim())
  .filter(Boolean);

if (isClerkServerConfigured) {
  app.use(
    clerkMiddleware({
      publishableKey: clerkPublishableKey,
      secretKey: clerkSecretKey,
      ...(clerkAuthorizedParties.length > 0 ? {authorizedParties: clerkAuthorizedParties} : {}),
    }),
  );
} else if (clerkConfigIssue !== 'missing_publishable_key' && clerkConfigIssue !== 'missing_secret_key') {
  console.warn(`[Clerk] Middleware disabled to prevent handshake error (${clerkConfigIssue}).`);
}

// Exposes only the intentionally public Clerk publishable key and safe boolean/issue status (never CLERK_SECRET_KEY).
app.get('/api/auth/config', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({
    configured: isClerkServerConfigured,
    publishableKey: isClerkServerConfigured ? clerkPublishableKey : null,
    hasPublishableKey: Boolean(clerkPublishableKey),
    hasSecretKey: Boolean(clerkSecretKey),
    configIssue: clerkConfigIssue,
    message: clerkConfigMessage,
  });
});

function requireAdmin(req: express.Request, res: express.Response): AdminSession | null {
  const token = extractBearerToken(req.headers.authorization);
  const session = getValidSession(token);
  if (!session) {
    res.status(401).json({error: 'Administrator authentication required.'});
    return null;
  }
  return session;
}

async function requireClerkUser(
  req: express.Request,
  res: express.Response,
  opts: {requireVerifiedEmail?: boolean} = {},
): Promise<VerifiedClerkCustomer | null> {
  if (!isClerkServerConfigured) {
    res.status(503).json({
      error:
        clerkConfigMessage ||
        'Customer authentication is locked until Clerk keys are configured in Settings > Secrets.',
    });
    return null;
  }
  try {
    const auth = getAuth(req);
    if (!auth?.userId) {
      res.status(401).json({
        error: 'Please sign in or create an account before proceeding to checkout.',
      });
      return null;
    }
    const user = await clerkClient.users.getUser(auth.userId);
    const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
    const verifiedObj =
      primary && primary.verification?.status === 'verified'
        ? primary
        : user.emailAddresses.find((e) => e.verification?.status === 'verified') || primary;
    const email = verifiedObj?.emailAddress || '';
    const emailVerified = verifiedObj?.verification?.status === 'verified';
    if (opts.requireVerifiedEmail && (!email || !emailVerified)) {
      res.status(403).json({
        error: 'Please verify your email address in your account before submitting an order.',
        missingFields: ['Verified Email Address'],
      });
      return null;
    }
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
    return {
      userId: user.id,
      email,
      emailVerified,
      fullName,
    };
  } catch {
    res.status(401).json({error: 'Invalid or expired authentication session.'});
    return null;
  }
}

registerSupportRoutes(app, ai, requireAdmin, requireClerkUser);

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

// Admin status endpoint reports only whether server secrets are configured (never exposes email or allows setup).
app.get('/api/admin/status', (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const configured = Boolean(getConfiguredAdminEmail() && getConfiguredAdminPassword());
  res.json({configured});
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

  if (!configuredEmail || !configuredPassword) {
    res.status(503).json({
      error: 'Administrator access is locked until ADMIN_EMAIL and ADMIN_PASSWORD are configured in Settings > Secrets.',
    });
    return;
  }

  if (!email || !password) {
    res.status(400).json({error: 'Please enter both email and password.'});
    return;
  }

  const emailMatches = safeEqualStrings(email, configuredEmail);
  const passwordMatches = safeEqualStrings(password, configuredPassword);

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
    console.log(`Amorahaven server running on http://localhost:${PORT}`);
  });
}

export default app;

if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('Failed to start Amorahaven server:', err);
    process.exit(1);
  });
}
