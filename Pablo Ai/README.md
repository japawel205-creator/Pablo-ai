# PabloAI Web App

## Run

1. Install dependencies:

```bash
npm install
```

2. Copy env file and fill values:

```bash
cp .env.example .env.local
```

3. Start dev server:

```bash
npm run dev
```

## Required setup

- Supabase:
  - Run SQL from `supabase/schema.sql`
  - Enable Auth providers: Google, Facebook, Apple, Azure (Microsoft)
  - Enable email confirmations
- OpenAI:
  - Set `OPENAI_API_KEY`
- Resend:
  - Set `RESEND_API_KEY`
  - Verify `pabloai.pl` and allow sender `no-reply@pabloai.pl`
- Stripe:
  - Create products and prices for Pro and Business
  - Set `STRIPE_PRICE_PRO` and `STRIPE_PRICE_BUSINESS`

## Features delivered

- Splash screen from `public/splash.mp4` (always on entry/refresh, max 7s)
- Global background video from `public/tlo.mp4`
- Collapsible sidebar with `localStorage` persistence
- Auth: guest mode + email/password + OAuth (Google/Facebook/Apple/Microsoft)
- Chat (non-streaming) with thinking timer, voice input (PL), file + live camera attachments
- Vision-ready chat attachment pipeline
- Imagine section (image generation)
- Funkcje, Cennik, FAQ, Kontakt sections
- Contact form with Resend -> `japawelkontakt@gmail.com`
- Stripe checkout for Pro/Business
