# Heliox Fitness Gym — Agra

Conversion-focused website for **Heliox Fitness Gym** across both Agra branches (**Kamla Nagar** and **Khandari**).

## Tech Stack
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Motion, `lucide-react`
- **Backend**: Express (`server.ts`) serving Vite in development and static `dist/` in production
- **AI Fitness Coach**: Server-side `@google/genai` (`gemini-4-hydrogen`) via `POST /api/coach/plan`
- **Google Reviews**: Server-side Google Places API (New) proxy via `GET /api/places/reviews/:placeId`
- **Storage**: Local server-side JSON files in `data/` (`data/leads.json`, `data/content.json`, `data/admin.json`) — Firebase is intentionally disconnected per project preference.

## Routes
- `/` — First-visit branch selector gateway + active branch view
- `/kamla-nagar` — Kamla Nagar branch experience
- `/khandari` — Khandari branch experience
- `/admin` — Staff & Admin portal (lead management, CSV export, live content overrides)
- `/sitemap.xml` & `/robots.txt` — Search engine discovery

## Environment Keys Required
Add these keys in AI Studio **Settings -> Secrets** (or `.env` locally):

1. `GEMINI_API_KEY`: Required for the **AI Fitness Coach** (`/api/coach/plan`).
2. `GOOGLE_PLACES_API_KEY`: Restricted server-side API key with **Places API (New)** enabled to fetch live star ratings and unmodified reviews for Place IDs `ChIJbzYf-KJ3dDkRWzr-7HBldTc` and `ChIJCYyhpfN3dDkRUQmtP-GunRc`. When omitted or failing, only the **"Read all reviews on Google"** button is shown.
3. `ADMIN_PASSCODE` *(optional)*: Passcode for `/admin`. If omitted, `/admin` displays a one-time first-run setup form to create an admin passcode.
4. `SESSION_SECRET` *(optional)*: Secret for signing admin Bearer tokens.

## Editable Content & Placeholders (`/src/data/site.ts`)
All content is centralized in `/src/data/site.ts` (with live overrides editable in `/admin`):
- **Membership Pricing**: Replace monthly/yearly fee placeholders (`₹ [PLACEHOLDER: ...]`).
- **Trainers**: Replace placeholder coach names, years of experience, certifications, and portraits in `TRAINERS`.
- **Branch Photos**: Replace editorial preview images in `FACILITIES_BY_BRANCH` and `GALLERY_ITEMS` with real branch photography.
- **Transformations**: Add consented member cases in `TRANSFORMATIONS_PLACEHOLDER` (`consented: true`) and enable `transformationsEnabled` in `/admin` or `site.ts`.

## Deployment & Hosting (Any Domain)
- **Full-Stack Hosting (Render, Railway, Cloud Run, Fly.io, VPS — Node.js 22+)**:
  - Build command: `npm run build`
  - Start command: `npm start` (runs `NODE_ENV=production node server.ts` natively without requiring `tsx`)
  - Health check endpoint: `GET /api/health`
- **Static Hosting (Vercel, Netlify, Cloudflare Pages)**:
  - Build command: `npm run build` | Output directory: `dist`
  - SPA routing (`/` , `/kamla-nagar`, `/khandari`, `/admin`) is handled via `vercel.json` and `public/_redirects`, and frontend API calls fall back gracefully when a backend server is not attached.
