import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const LOCAL_DATA_DIR = path.resolve(__dirname, 'data');
const TMP_DATA_DIR = path.join(os.tmpdir(), 'heliox-fitness-data');

function resolveWritableDataDir(): string {
  try {
    if (!fs.existsSync(LOCAL_DATA_DIR)) {
      fs.mkdirSync(LOCAL_DATA_DIR, { recursive: true });
    }
    fs.accessSync(LOCAL_DATA_DIR, fs.constants.W_OK);
    return LOCAL_DATA_DIR;
  } catch {
    try {
      if (!fs.existsSync(TMP_DATA_DIR)) {
        fs.mkdirSync(TMP_DATA_DIR, { recursive: true });
      }
      return TMP_DATA_DIR;
    } catch {
      return TMP_DATA_DIR;
    }
  }
}

const DATA_DIR = resolveWritableDataDir();
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const CONTENT_FILE = path.join(DATA_DIR, 'content.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');
const memoryFileCache = new Map<string, unknown>();

const ALLOWED_PLACE_IDS = new Set([
  'ChIJbzYf-KJ3dDkRWzr-7HBldTc', // Kamla Nagar
  'ChIJCYyhpfN3dDkRUQmtP-GunRc', // Khandari
]);

const DEFAULT_CONTENT = {
  activeOfferBannerPlaceholder:
    '6-Year Anniversary Offer: Annual + 2 Months Free · Half-Yearly + 1 Month Free · 1 Month Free PT + Diet Plan',
  kamlaSundayHoursPlaceholder: 'Sunday: Closed',
  khandariSundayHoursPlaceholder: 'Sunday: Closed',
  monthlyStarterPricePlaceholder: '₹ [PLACEHOLDER: Monthly Fee]',
  yearlyStarterPricePlaceholder: '₹ [PLACEHOLDER: Annual Fee]',
  monthlyProPricePlaceholder: '₹ [PLACEHOLDER: Monthly + Classes Fee]',
  yearlyProPricePlaceholder: '₹ [PLACEHOLDER: Annual + Classes Fee]',
  transformationsEnabled: false,
};

const SIGNING_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface LeadRecord {
  id: string;
  name: string;
  mobile: string;
  branch: 'kamla-nagar' | 'khandari';
  goal: string;
  timeSlot: string;
  status: 'New' | 'Contacted' | 'Trial Booked' | 'Joined';
  createdAt: string;
}

interface AdminCredential {
  salt: string;
  hash: string;
  claimedAt: string;
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readJsonFile<T>(filePath: string, fallback: T): T {
  if (memoryFileCache.has(filePath)) {
    return memoryFileCache.get(filePath) as T;
  }
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as T;
    memoryFileCache.set(filePath, parsed);
    return parsed;
  } catch {
    return fallback;
  }
}

function writeJsonFile(filePath: string, data: unknown) {
  memoryFileCache.set(filePath, data);
  try {
    ensureDataDir();
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // Keep in-memory fallback when filesystem is read-only
  }
}

function signToken(payload: { role: string; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SIGNING_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SIGNING_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  if (!match || !verifyToken(match[1])) {
    res.status(401).json({ error: 'Unauthorized. Please sign in as admin.' });
    return;
  }
  next();
}

// Simple in-memory rate limiters
const leadRateWindow = new Map<string, number[]>();
const mobileCooldown = new Map<string, number>();
const reviewsCache = new Map<string, { expiresAt: number; payload: unknown }>();

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '100kb' }));
  app.use((err: Error, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'heliox-fitness-gym' });
  });

  // SEO Sitemap & Robots
  app.get('/sitemap.xml', (req, res) => {
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/+$/, '')
        : `${req.protocol}://${req.get('host')}`;
    const urls = ['/', '/kamla-nagar', '/khandari'];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) => `  <url>
    <loc>${baseUrl}${u}</loc>
    <changefreq>weekly</changefreq>
    <priority>${u === '/' ? '1.0' : '0.9'}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'
        ? process.env.APP_URL.replace(/\/+$/, '')
        : `${req.protocol}://${req.get('host')}`;
    res
      .type('text/plain')
      .send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  // Google Places API (New) proxy — keeps API key strictly server-side
  app.get('/api/places/reviews/:placeId', async (req, res) => {
    const { placeId } = req.params;
    if (!ALLOWED_PLACE_IDS.has(placeId)) {
      res.status(400).json({ available: false, error: 'Unsupported Place ID' });
      return;
    }

    const googleMapsUrl = `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}`;
    const cached = reviewsCache.get(placeId);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.payload);
      return;
    }

    const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
    if (!apiKey) {
      res.json({ available: false, googleMapsUrl });
      return;
    }

    try {
      const response = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`, {
        headers: {
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': 'displayName,rating,userRatingCount,reviews,googleMapsUri',
        },
      });

      if (!response.ok) {
        res.json({ available: false, googleMapsUrl });
        return;
      }

      const data = (await response.json()) as {
        displayName?: { text?: string };
        rating?: number;
        userRatingCount?: number;
        googleMapsUri?: string;
        reviews?: Array<{
          rating?: number;
          relativePublishTimeDescription?: string;
          publishTime?: string;
          originalText?: { text?: string };
          text?: { text?: string };
          authorAttribution?: { displayName?: string; uri?: string };
        }>;
      };

      const reviews = (data.reviews || []).map((r) => ({
        authorName: r.authorAttribution?.displayName || 'Google Reviewer',
        authorUri: r.authorAttribution?.uri || undefined,
        rating: typeof r.rating === 'number' ? r.rating : 5,
        relativeTime: r.relativePublishTimeDescription || '',
        publishTime: r.publishTime || '',
        text: r.originalText?.text || r.text?.text || '',
      }));

      const payload = {
        available: true,
        placeName: data.displayName?.text || 'Heliox Fitness Gym',
        rating: data.rating ?? null,
        userRatingCount: data.userRatingCount ?? null,
        googleMapsUrl: data.googleMapsUri || googleMapsUrl,
        reviews,
      };

      reviewsCache.set(placeId, {
        expiresAt: Date.now() + 15 * 60 * 1000,
        payload,
      });

      res.json(payload);
    } catch {
      res.json({ available: false, googleMapsUrl });
    }
  });

  // Gemini AI Fitness Coach
  app.post('/api/coach/plan', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'Gemini AI Coach is waiting for a valid GEMINI_API_KEY in Settings -> Secrets.',
      });
      return;
    }

    const { goal, level, daysPerWeek, diet, branchId } = req.body || {};
    const validGoals = ['Fat Loss', 'Muscle Gain', 'Strength & Conditioning', 'General Fitness & Stamina'];
    const validLevels = ['Beginner', 'Intermediate', 'Advanced'];
    const validDiets = ['Vegetarian', 'Non-Vegetarian', 'Eggetarian'];
    const daysNum = Number(daysPerWeek);

    if (
      typeof goal !== 'string' ||
      !validGoals.includes(goal) ||
      typeof level !== 'string' ||
      !validLevels.includes(level) ||
      typeof diet !== 'string' ||
      !validDiets.includes(diet) ||
      !Number.isInteger(daysNum) ||
      daysNum < 2 ||
      daysNum > 7
    ) {
      res.status(400).json({ error: 'Please select valid training goal, experience level, days, and diet.' });
      return;
    }

    const branchContext =
      branchId === 'khandari'
        ? 'Heliox Fitness Gym Khandari (Agra): approx. 10,000 sq ft facility with large cardio deck, large weight-training area, Zumba sessions, showers. Open Mon–Sat 5:30 AM–12:00 PM & 5:00 PM–10:00 PM.'
        : 'Heliox Fitness Gym Kamla Nagar (Agra): spacious gym with separate weight-training and CrossFit areas, Zumba, Boxing, Kickboxing, and MMA. Open Mon–Sat 6:00 AM–10:00 PM.';

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = `Create a practical, realistic sample 7-day fitness and nutrition week for a member in Agra, India training at ${branchContext}
Goal: ${goal}
Experience Level: ${level}
Training Days Per Week: ${daysNum} (remaining days out of 7 should be active recovery or rest)
Diet Preference: ${diet} (use authentic, accessible Indian home-style protein and meal examples—no unrealistic exotic ingredients).
Keep each day concise, specific, and safe for the experience level.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a practical Indian strength and conditioning planner for Heliox Fitness Gym, Agra. Output concise structured JSON matching the requested schema. Never give medical diagnoses or prescribe drugs/supplements.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              weeklyOverview: { type: Type.STRING },
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: { type: Type.STRING },
                    sessionType: { type: Type.STRING },
                    workoutFocus: { type: Type.STRING },
                    mealFocus: { type: Type.STRING },
                  },
                  required: ['day', 'sessionType', 'workoutFocus', 'mealFocus'],
                },
              },
            },
            required: ['headline', 'weeklyOverview', 'days'],
          },
        },
      });

      const raw = (response.text ?? '').trim();
      const parsed = JSON.parse(raw);
      res.json({
        ...parsed,
        disclaimer:
          'Sample 7-day plan generated for general fitness planning only. Not medical advice — consult a physician or certified Heliox trainer before starting a new routine.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate fitness plan right now.';
      res.status(502).json({ error: msg });
    }
  });

  // Public content getter
  app.get('/api/content', (_req, res) => {
    const saved = readJsonFile<Partial<typeof DEFAULT_CONTENT>>(CONTENT_FILE, {});
    res.json({ ...DEFAULT_CONTENT, ...saved });
  });

  // Admin-protected content update
  app.put('/api/content', requireAdmin, (req, res) => {
    const body = req.body || {};
    const current = readJsonFile<Partial<typeof DEFAULT_CONTENT>>(CONTENT_FILE, {});
    const next = {
      activeOfferBannerPlaceholder:
        typeof body.activeOfferBannerPlaceholder === 'string'
          ? body.activeOfferBannerPlaceholder.slice(0, 220)
          : current.activeOfferBannerPlaceholder ?? DEFAULT_CONTENT.activeOfferBannerPlaceholder,
      kamlaSundayHoursPlaceholder:
        typeof body.kamlaSundayHoursPlaceholder === 'string'
          ? body.kamlaSundayHoursPlaceholder.slice(0, 120)
          : current.kamlaSundayHoursPlaceholder ?? DEFAULT_CONTENT.kamlaSundayHoursPlaceholder,
      khandariSundayHoursPlaceholder:
        typeof body.khandariSundayHoursPlaceholder === 'string'
          ? body.khandariSundayHoursPlaceholder.slice(0, 120)
          : current.khandariSundayHoursPlaceholder ?? DEFAULT_CONTENT.khandariSundayHoursPlaceholder,
      monthlyStarterPricePlaceholder:
        typeof body.monthlyStarterPricePlaceholder === 'string'
          ? body.monthlyStarterPricePlaceholder.slice(0, 80)
          : current.monthlyStarterPricePlaceholder ?? DEFAULT_CONTENT.monthlyStarterPricePlaceholder,
      yearlyStarterPricePlaceholder:
        typeof body.yearlyStarterPricePlaceholder === 'string'
          ? body.yearlyStarterPricePlaceholder.slice(0, 80)
          : current.yearlyStarterPricePlaceholder ?? DEFAULT_CONTENT.yearlyStarterPricePlaceholder,
      monthlyProPricePlaceholder:
        typeof body.monthlyProPricePlaceholder === 'string'
          ? body.monthlyProPricePlaceholder.slice(0, 80)
          : current.monthlyProPricePlaceholder ?? DEFAULT_CONTENT.monthlyProPricePlaceholder,
      yearlyProPricePlaceholder:
        typeof body.yearlyProPricePlaceholder === 'string'
          ? body.yearlyProPricePlaceholder.slice(0, 80)
          : current.yearlyProPricePlaceholder ?? DEFAULT_CONTENT.yearlyProPricePlaceholder,
      transformationsEnabled:
        typeof body.transformationsEnabled === 'boolean'
          ? body.transformationsEnabled
          : current.transformationsEnabled ?? DEFAULT_CONTENT.transformationsEnabled,
    };
    writeJsonFile(CONTENT_FILE, next);
    res.json(next);
  });

  // Public lead creation (with honeypot + rate limit)
  app.post('/api/leads', (req, res) => {
    const { name, mobile, branch, goal, timeSlot, website } = req.body || {};

    // Honeypot check
    if (typeof website === 'string' && website.trim().length > 0) {
      res.status(400).json({ error: 'Submission rejected.' });
      return;
    }

    // Validate fields
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanMobile = typeof mobile === 'string' ? mobile.replace(/\D/g, '') : '';
    const cleanGoal = typeof goal === 'string' ? goal.trim() : '';
    const cleanSlot = typeof timeSlot === 'string' ? timeSlot.trim() : '';

    if (cleanName.length < 2 || cleanName.length > 80) {
      res.status(400).json({ error: 'Please enter your full name (2–80 characters).' });
      return;
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
      return;
    }
    if (branch !== 'kamla-nagar' && branch !== 'khandari') {
      res.status(400).json({ error: 'Please choose Kamla Nagar or Khandari branch.' });
      return;
    }
    if (cleanGoal.length < 2 || cleanGoal.length > 100 || cleanSlot.length < 2 || cleanSlot.length > 100) {
      res.status(400).json({ error: 'Please select a fitness goal and preferred time slot.' });
      return;
    }

    // Rate limiting
    const now = Date.now();
    const clientIp = req.ip || 'unknown';
    const recentTimestamps = (leadRateWindow.get(clientIp) || []).filter((ts) => now - ts < 15 * 60 * 1000);
    if (recentTimestamps.length >= 5) {
      res.status(429).json({ error: 'Too many trial requests. Please try again in a few minutes or call the branch.' });
      return;
    }

    const lastMobileTime = mobileCooldown.get(cleanMobile) || 0;
    if (now - lastMobileTime < 30 * 1000) {
      res.status(429).json({ error: 'We already received your trial request. You can continue directly on WhatsApp.' });
      return;
    }

    recentTimestamps.push(now);
    leadRateWindow.set(clientIp, recentTimestamps);
    mobileCooldown.set(cleanMobile, now);

    const leads = readJsonFile<LeadRecord[]>(LEADS_FILE, []);
    const record: LeadRecord = {
      id: `lead_${crypto.randomUUID().slice(0, 8)}`,
      name: cleanName,
      mobile: cleanMobile,
      branch,
      goal: cleanGoal,
      timeSlot: cleanSlot,
      status: 'New',
      createdAt: new Date(now).toISOString(),
    };
    leads.unshift(record);
    writeJsonFile(LEADS_FILE, leads);

    res.status(201).json({ lead: record });
  });

  // Admin auth status
  app.get('/api/admin/status', (_req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const savedAdmin = readJsonFile<AdminCredential | null>(ADMIN_FILE, null);
    res.json({
      envConfigured: Boolean(envPasscode),
      claimed: Boolean(envPasscode || savedAdmin?.hash),
    });
  });

  // First-run admin setup/claim (only when ADMIN_PASSCODE is unset and no admin hash exists)
  app.post('/api/admin/claim', (req, res) => {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const existingAdmin = readJsonFile<AdminCredential | null>(ADMIN_FILE, null);
    if (envPasscode || existingAdmin?.hash) {
      res.status(409).json({ error: 'Admin access is already configured. Please sign in.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (password.length < 8 || password.length > 100) {
      res.status(400).json({ error: 'Choose an admin passcode between 8 and 100 characters.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    writeJsonFile(ADMIN_FILE, {
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    } satisfies AdminCredential);

    const token = signToken({ role: 'admin', exp: Date.now() + 8 * 60 * 60 * 1000 });
    res.status(201).json({ token });
  });

  // Admin login
  app.post('/api/admin/login', (req, res) => {
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (envPasscode) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
      const token = signToken({ role: 'admin', exp: Date.now() + 8 * 60 * 60 * 1000 });
      res.json({ token });
      return;
    }

    const savedAdmin = readJsonFile<AdminCredential | null>(ADMIN_FILE, null);
    if (!savedAdmin?.hash || !savedAdmin?.salt) {
      res.status(404).json({ error: 'Admin passcode not yet claimed. Complete setup first.' });
      return;
    }

    const candidateHash = crypto.scryptSync(password, savedAdmin.salt, 64);
    const savedBuf = Buffer.from(savedAdmin.hash, 'hex');
    if (candidateHash.length !== savedBuf.length || !crypto.timingSafeEqual(candidateHash, savedBuf)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }

    const token = signToken({ role: 'admin', exp: Date.now() + 8 * 60 * 60 * 1000 });
    res.json({ token });
  });

  // Protected admin leads endpoints
  app.get('/api/leads', requireAdmin, (_req, res) => {
    const leads = readJsonFile<LeadRecord[]>(LEADS_FILE, []);
    res.json({ leads });
  });

  app.patch('/api/leads/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};
    const validStatuses = ['New', 'Contacted', 'Trial Booked', 'Joined'];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid status' });
      return;
    }
    const leads = readJsonFile<LeadRecord[]>(LEADS_FILE, []);
    const idx = leads.findIndex((l) => l.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }
    leads[idx] = { ...leads[idx], status };
    writeJsonFile(LEADS_FILE, leads);
    res.json({ lead: leads[idx] });
  });

  // Vite middleware in development, static serve in production
  const distDir = path.resolve(__dirname, 'dist');
  const serveProductionStatic = () => {
    if (!fs.existsSync(path.join(distDir, 'index.html'))) {
      app.get('*', (_req, res) => {
        res.status(503).send('Build output missing. Run "npm run build" before starting in production.');
      });
      return;
    }
    app.use(express.static(distDir, { maxAge: '1d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  };

  if (process.env.NODE_ENV !== 'production') {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch {
      serveProductionStatic();
    }
  } else {
    serveProductionStatic();
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Heliox Fitness Gym server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
