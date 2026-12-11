# Syntra AI website (syntraai.tech)

The Syntra AI marketing site: a scroll-scrubbed rocket launch in three acts, then a normal-scroll outro,
plus the Workforce Navigator demo at `/demo/navigator`. **This repo is public.** No client contact
details, rates, pricing, proposals, lead data or keys here. Those live in private repos.

## Stack and layout

React 19 · Vite 8 · TypeScript · Tailwind v4 · GSAP ScrollTrigger · Lenis · react-three-fiber.
Hosted on Vercel; `vercel.json` holds redirects (apex → www, sample-navigator subdomain) and security headers.

- `src/lib/launchTimeline.ts`: every choreography boundary lives in `PHASES`. Change timing there, nowhere else.
- `src/lib/scrollState.ts`: one mutable object; GSAP writes, everything reads. Nothing on the scroll path
  goes through React state.
- `src/data/acts.ts` act copy; `src/data/portfolio.ts` projects, services, skills (single source for the
  nav overlay and outro).
- `src/components/scene/layers/` Sky, Gantry, Rocket, Exhaust, Smoke, Shockwave, PostFX (see README).
- `src/navigator/` Workforce Navigator demo; the plan comes from the deterministic `engine.ts`, and the
  model only rewords the records it is handed (`api/navigator-explain.ts`).
- `api/*.ts` Vercel functions, each self-contained on purpose (no imports from `src/`). `vite.config.ts`
  serves them in dev. `api/demo-request.ts` is the site's one inbound form.
- `db/migrations/` schema for `public.site_leads` (written before any email is sent).
- `scripts/prerender.mjs` runs after the build and writes the static pages and `sitemap.xml`.
- `.claude/skills/impeccable/` design skill; use it for visual work.

## Commands

```bash
npm install
npm run dev                      # http://localhost:5179 (never 3000, 3100 or 3101: other projects)
npm run lint
npm run build                    # tsc -b, vite build, prerender
npx tsx --test src/navigator/*.test.ts   # navigator unit tests (62, node:test via tsx)
```

Dev URL switches: `?nolenis` (use when scripting or screenshotting), `?noenv`, `?noshadow`, `?nosmaa`, `?noao`, `?novol`.

## Env (names only; values live in Vercel project settings or `.env.local`)

`RESEND_API_KEY`, `EMAIL_FROM` (must be on a Resend-verified domain; no sandbox sender, which once lost a
real lead), `DEMO_NOTIFY_EMAIL`, `DATABASE_URL`, `ANTHROPIC_API_KEY` / `AI_GATEWAY_API_KEY` (navigator),
`VITE_BOOKING_URL`, `GEMINI_API_KEY` (optional asset generator only). Never print or commit a value.

## Rules

- Respect reduced motion and touch: native scroll, fewer particles, no Lenis on touch devices.
- Large generated assets (`public/generated/`, `render/assets|cache|out`) are git-ignored; models in
  `public/models/` are committed, Draco-compressed and credited in `public/models/LICENSE.md`.
- Changing a public claim about what Syntra does, or anything in `api/` that sends email, needs Eris's
  yes before it merges. Pushing to `main` deploys (Vercel status on each commit).
