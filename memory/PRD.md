# StyleCraft AI — Product Requirements Document

## Original problem statement
Build a Fashion AI app where users upload a fabric / material / print / design pattern image, choose outfit preferences (Gender, Style, Sleeves, Neckline, Categories…) or hit "Surprise me", and the app generates 5 outfit images using that fabric as the textile. 10 free credits on signup, 2 credits per generation. Razorpay credit packs: 100/₹300, 250/₹790, 500/₹1200. Auth via Emergent Google Social Login.

## User personas
- **Designer / Tailor** — uploads a swatch and visualises outfit options before stitching
- **Boutique owner** — quickly mocks up looks from new fabric arrivals
- **Fashion-curious consumer** — explores what their fabric could become

## Core (static) requirements
- One-click Google sign in (Emergent OAuth)
- Fabric upload (click + drag-and-drop, 8 MB cap)
- Multi-step tailoring controls: Wearer × Style × Categories (multi) × Sleeves × Neckline × Filters (Fit/Occasion/Season/Pattern/Color Mood/Length) × Notes
- 5 editorial outfit images per generation (Gemini Nano Banana, image-to-image)
- Credits system: 10 free, 2 / generation, proportional refund if AI returns <3 of 5
- Razorpay credit packs: 100/₹300, 250/₹790, 500/₹1200
- Personal gallery / history with image lightbox + download

## Architecture
- **Backend**: FastAPI (`/app/backend/server.py`) + Motor (MongoDB) + `emergentintegrations` for Gemini + `razorpay` SDK + Emergent OAuth session exchange
- **Frontend**: React 19 + React Router + Tailwind + shadcn UI + sonner toast
- **AI**: Primary provider **fal.ai** `fal-ai/nano-banana/edit` (Google Nano Banana on fal infra) via `fal_client.submit_async`, asyncio.Semaphore(2). Alternative provider (kept for future): Google Gemini direct via `google-genai` SDK. Switch via `IMAGE_PROVIDER=fal|gemini` env var.
- **Credits**: 3 per generation, 4 images per call; +5 credits when "use my avatar" is on (= 8 total).
- **Auth**: cookie `session_token` (httpOnly, secure, samesite=None) + Bearer header fallback

## What's implemented (2026-02 — initial release)
- Landing page with hero, features, pricing teaser
- Emergent Google OAuth callback + protected routes
- Dashboard with fabric upload (click + drag-and-drop), expandable category tree per gender, multi-select chips, single-select filters, sleeves, neckline, free-text notes, surprise-me, generate
- Gemini Nano Banana 5-image generation with concurrency safety + proportional credit charging
- Buy Credits dialog with Razorpay checkout integration
- Gallery page with bento layout, lightbox modal, per-image download
- Header with credit badge, navigation, logout

## Known issues / next action items
- **P0 — Razorpay test secret invalid** (`PK5CZT5zLaoghB` rejected by Razorpay; needs the 24-char secret from dashboard). UI flow + verification logic ready; only env value needed.
- **P1 — Persist fabric thumbnail** in generations (currently empty) so gallery can show source fabric chip.
- **P1 — Object storage** for generated images instead of base64 in MongoDB (reduces document size for power users).
- **P2 — Per-image regenerate / variation** (re-roll a single look at 1 credit).
- **P2 — Share image / public link**.
- **P2 — OpenAI GPT Image 1 toggle** (backend already accepts `model` field; just needs wiring).
- **P2 — Razorpay webhook** endpoint for async order reconciliation.

## Test credentials
See `/app/memory/test_credentials.md`. Auth is Google OAuth via Emergent — no app-managed passwords.

## Env vars (image generation)
- `FAL_KEY` — fal.ai key (primary provider). Sign up + top up at https://fal.ai/dashboard/billing.
- `GEMINI_API_KEY` — Google Gemini API key (alternative; requires **billing enabled** on the linked Google Cloud project — free tier is 0 for image models).
- `IMAGE_PROVIDER=fal` (default) or `gemini` to switch provider without code changes.
