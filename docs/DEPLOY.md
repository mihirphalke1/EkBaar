# Deploy (Mihir does this himself; free tiers)

The app is one Next.js service with no database server, so both hosts run it as-is. Data lives in each visitor's browser.

## Local (what judges run)
```
docker compose up
```
Open http://localhost:3000. No `.env`, no keys needed. The Dockerfile builds a Next.js standalone server (Node 22 alpine) and `docker-compose.yml` maps port 3000. To enable the optional Gemini parser locally: `cp .env.example .env`, add `GEMINI_API_KEY`, then `docker compose up --build`. Without a key the rule parser runs. The Gemini path has not been tested live with a key.

## Vercel (recommended live link; no sleep)
1. vercel.com, New Project, import the GitHub repo.
2. Framework preset: Next.js (auto). Build command and output: defaults. `output: "standalone"` in `next.config.ts` is ignored by Vercel, which is fine.
3. Environment variables (optional, server-side only): `GEMINI_API_KEY`, `GEMINI_MODEL`. Never prefix them with `NEXT_PUBLIC_`.
4. Deploy. Use the `https://<name>.vercel.app` URL as the live link and for phone testing (the mic needs HTTPS).

## Render (alternative)
1. render.com, New, Web Service, connect the repo.
2. Runtime: Docker (uses the repo Dockerfile). Instance type: Free.
3. Environment: `PORT=3000` is already set in the Dockerfile. Optional: `GEMINI_API_KEY`, `GEMINI_MODEL`.
4. Free instances sleep after 15 minutes without traffic and take about a minute to wake. Open the URL a few minutes before anyone evaluates it.

## Phone testing
- On the same Wi-Fi, `http://<laptop-ip>:3000` works for typing and Wispr Flow (the Wispr Flow app types like a keyboard), but the in-app mic needs HTTPS, so use the Vercel URL for mic tests.
- Add to home screen to see the PWA install.
