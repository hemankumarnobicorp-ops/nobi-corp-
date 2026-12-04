# Nobi Corporation website

Nobi Corporation website: one persistent real-time 3D world, driven by scroll, around one idea: *one line, every solution*. Read [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) first, then [`docs/ASSETS.md`](docs/ASSETS.md) and [`docs/CONTENT-NEEDED.md`](docs/CONTENT-NEEDED.md).

## Run

```bash
npm install
cp .env.example .env.local   # fill in what you have; everything is optional in development
npm run dev                  # http://localhost:3000
npm run typecheck
npm run build && npm start   # production build
```

Useful switches while developing:

| Switch | Effect |
|---|---|
| `?tier=HIGH` / `MEDIUM` / `LOW` | Force a quality tier (pixel ratio, post-processing, particle count, shadows). |
| Footer → **Lite mode** | No canvas at all; CSS art and DOM only. Stored in `localStorage` (`nobi-lite`). |
| OS "reduce motion" | Native scroll, camera cuts instead of glides, pointer-driven effects off. |
| `window.__nobi` (dev builds only) | The live engine, for poking at `director.V`, the camera, chapters. |

## Environment variables

| Variable | Needed for | Notes |
|---|---|---|
| `RESEND_API_KEY` | Contact form email | Without it, development simulates success; production answers 503 and the form shows its error state. |
| `CONTACT_FROM` | Contact form | A sender on a domain verified in Resend, e.g. `Nobi Website <web@nobicorporation.com>`. |
| `CONTACT_TO` | Contact form | Inbox that receives requests. |
| `NEXT_PUBLIC_SITE_URL` | Canonical URLs, sitemap, OG | e.g. `https://nobicorporation.com`. |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | Analytics | Loaded only after the visitor allows analytics in the consent banner. |

No secrets live in the repo. `.env.local` is git-ignored.

## Deploy

The site is set up for **Netlify** (`netlify.toml`: build `npm run build`, publish `.next`, Node 22). Netlify's Next.js runtime is applied automatically, so the contact form's API route runs as a Netlify Function and every page is served prerendered.

1. Netlify → **Add new project → Import an existing project → GitHub**, pick this repository. The build settings are read from `netlify.toml`; leave them as they are.
2. **Site configuration → Environment variables:** add the variables above. Set `NEXT_PUBLIC_SITE_URL` to the site's final URL (the `*.netlify.app` address until the domain is connected).
3. Deploy, then verify the sender domain in Resend and send a test request from `/contact`.
4. Connect the domain (**Domain management**), update `NEXT_PUBLIC_SITE_URL`, redeploy, then check `/sitemap.xml`, `/robots.txt` and the OG image (`/opengraph-image`).

`NEXT_PUBLIC_*` variables are baked in at build time: change them, then redeploy.

The contact route has a honeypot field and an in-memory rate limit (5 per 10 minutes per IP). On serverless hosts the limit is per instance; put a shared store (e.g. Upstash Redis or Netlify Blobs) behind `app/api/contact/route.ts` if spam becomes a problem.

## Edit content

- **Services, headlines, intros, service lists:** `content/services.ts`. Each vertical renders its home chapter, its `/services/[slug]` page, the mega menu, the HUD tick, the form chip and the 360° diorama.
- **Hero, manifesto, about, contact copy:** `content/copy.ts`.
- **Offices, phones, email, time zones:** `content/offices.ts`.
- **Logo geometry** (shared by the SVG preloader and the 3D N, so the handoff lines up): `content/monogram.ts`.

### Add a service to an existing vertical
Add an item to that vertical's `services` array in `content/services.ts`. The home rows, the service page and hover states pick it up. The hover metaphors in the 3D worlds are indexed by position: if a world defines one per service (BizDev, Branding, Digital), add the matching metaphor in that chapter's file or the new row simply has none.

### Add a sixth vertical
That's a new world, not a content edit:
1. Add the vertical to `content/services.ts` with a new chapter key.
2. Add the key to `lib/chapters.ts` (`CHAPTERS`, `CHAPTER_LABEL`) in story order.
3. Write `webgl/chapters/YourWorld.ts` extending `Chapter` (`build`, `pose`, optional `dot`/`update`/`onClick`), place it along the Line in `Engine.init`, and give it `linePoints`.
4. Add its section to `app/page.tsx` and a mini diorama in `webgl/chapters/Minis.ts`.

## Swap in generated or real assets

Every procedural stand-in and its hook is listed in `docs/ASSETS.md`. Real project photography, client logos, stats and testimonials go in the slots in `docs/CONTENT-NEEDED.md`; never let generated concept art stand in for real work.

## Regenerate Higgsfield assets

This build had only the read-only Higgsfield connector, so nothing was generated (see `docs/ASSETS.md` → Status). With the full connector:
1. Generate the three style frames first and use them as `image_references` for everything after.
2. Run the prompts in `docs/ASSETS.md` in the order listed. Keep seeds.
3. Compress (`ffmpeg` for video: H.264 + VP9, ≤ 4 MB per loop; `gltf-transform optimize` for GLBs; AVIF/WebP for images) into `public/assets/…`.
4. Swap at the hook, then log model, prompt, settings, seed and use in the generation log at the bottom of `docs/ASSETS.md`.

## Verification done in this build

Screenshots were taken with headless Chrome on the **WebGPU** backend at 1440×900 and 390×844 across every chapter, the sub-pages, Lite mode and reduced motion. The console showed no errors. The fixes this pass produced are listed under "Rendering notes" in `docs/ARCHITECTURE.md`.

The signature moments from the project brief:

| # | Moment | Status |
|---|---|---|
| 1 | SVG → 3D N handoff | Built. Start and end frames checked; the in-between needs a look on a real display at 60 fps. |
| 2 | Dot falls, Line unspools | Built and seen. |
| 3 | Cursor draws a 3D line in the hero | Built (`Hero.ts`, `Trail`); not exercised with a real pointer. |
| 4 | Trade routes grow; hover metaphors | Routes seen; hover metaphors not exercised. |
| 5 | Monolith clay → brand as the Line wraps it | Built and seen. |
| 6 | Particles react to the cursor | Built; not exercised with a real pointer. |
| 7 | Day → night; cursor as follow spot | Night seen; follow spot not exercised. |
| 8 | Blueprint → reality wipe + lens | Wipe seen; drag and lens not exercised. |
| 9 | 360° orbit, draggable ring | Orbit seen; drag not exercised. |
| 10 | Round-the-clock arc, live times | Built and seen. |
| 11 | Check mark becomes the N on success | Built; API verified (valid / invalid / honeypot); the animation itself not seen. |
| 12 | Sound | Built (procedural, opt-in only); not listened to. |

Not built from the brief: the `?debug` panel (curve view, camera helper, FPS meter, tuning panel) from phase 2, and screen-recorded transition videos.

## Self-review against Awwwards criteria

Scored the way a juror would, honestly. Several are below the brief's bar of 8; what would raise them is listed.

| Criterion | Score | Why, and what would raise it |
|---|---|---|
| Design (40%) | 7 | Cohesive light maquette world, confident type, the dot is always the only red. Held back by the procedural stand-ins (rooms, cards, film frames read as diagrams rather than finished art) and the mini dioramas reading white-on-white. Generated assets and a material pass on the minis would lift it. |
| Usability (30%) | 8 | "What do you do" is the first scroll and the mega menu; "contact" is in the header, the mobile CTA bar and every service page. Works without sound and without WebGL. Keyboard paths exist (skip link, focusable rows and chips) but have not been walked end to end. |
| Creativity (20%) | 8 | The unspooling Line and the blueprint → reality wipe are the moments. |
| Content (10%) | 8 | All copy comes from Nobi's own material; no invented clients, stats or awards. Placeholder slots wait in `docs/CONTENT-NEEDED.md`. |
| Developer | 7 | Typecheck and production build are clean; no console errors in the runs above; WebGPU with WebGL2 fallback; Lite and reduced-motion paths. Cold start is ~5 s warm in dev, and no frame-time profiling or low-end device testing has been done yet. |

## Awwwards submission checklist

- [ ] **Title:** Nobi Corporation: One Line. Every Solution.
- [ ] **Description** (≤ 300 characters): suggested: "One continuous line carries the red dot from Nobi's logo through five worlds (business development, branding, digital, events and interiors) in a single real-time WebGPU scene, ending in a 360° view of everything one partner can do."
- [ ] **3 screenshots**, 1600×1200: hero (N + dot), events at night, the blueprint → reality wipe.
- [ ] **30 s screen recording**, 1080p, sound on: preloader → hero unspool → globe → monolith → night switch → wipe → 360°.
- [ ] **Credits:** Nobi Corporation (client and content); design and development team; type: Archivo, Inter Tight, JetBrains Mono, Sansation (Google Fonts, OFL); three.js, GSAP, Lenis, Next.js.
- [ ] Production URL live, real content slots filled or hidden, Resend verified, analytics consented.
- [ ] Run Lighthouse and a real-device pass (a mid-range Android phone, an older iPhone, a laptop on battery) before submitting.
