# Architecture

## Decisions (and why)

| Decision | Choice | Why |
|---|---|---|
| Framework | Next.js 16 App Router + TypeScript | Server-rendered HTML for every word of copy (SEO, screen readers), file-based routes for the five service pages, a route handler for the contact form. |
| Hosting | Netlify, with Next.js server runtime (not `output: export`) | The contact form needs a server route (`/app/api/contact/route.ts`). Every page is still statically prerendered. |
| 3D | **Plain three.js engine class, no React Three Fiber** | The WebGPU path (`three/webgpu` + TSL node materials + `RenderPipeline`) is first-class in plain three; R3F adds a reconciler and async-init friction for no gain on a single persistent canvas whose content is not React state. React owns the DOM; the engine owns the canvas; Zustand is the bridge. |
| Renderer | `WebGPURenderer` from `three/webgpu` (r187) | Uses WebGPU when `navigator.gpu` exists and falls back to its WebGL2 backend automatically. All materials are TSL node materials, so one shader source compiles to WGSL and GLSL. |
| Post | `RenderPipeline` (r187's name for PostProcessing): scene pass → bloom (threshold 1.1, so only the dot's core and the Line pulse glow) → velocity-driven chromatic aberration → grain + vignette | Scaled by quality tier; LOW renders without post. |
| Smooth scroll | Lenis (lerp 0.09) driven by the GSAP ticker; GSAP + SplitText for DOM reveals | One clock for DOM and canvas. |
| State | Zustand (`lib/store.ts`) | Chapter, progress, quality tier, sound, cursor mode, hovered service, menu, Lite mode, contact chips. |
| WebGL text | Canvas-texture planes with `alphaTest` | troika-three-text and MSDF shaders are written for `WebGLRenderer` and do not run under the node-material system. Alpha-tested planes write glyph-shaped depth, so the Line genuinely weaves in front of and behind words. |

## One world, one shot

All chapters live in **one scene**, laid out along the master Line (`webgl/curves/masterLine.ts`). There are no render-target crossfades between chapters: the camera physically flies from one world to the next, and distance fog hides the worlds that are not in play. This is the Igloo-style continuity the brief asks for, and it is cheaper than rendering two chapters to targets and dissolving between them. (The brief's noise-dissolve crossfade was considered and dropped for this reason.)

### The drive parameter `V`
The Director (`webgl/engine/Director.ts`) reduces everything to one number, `V = chapterIndex + localProgress`.
- **Home:** `V` comes from the scroll position measured against each `<section data-chapter>`. Each chapter's last viewport-height of scroll is its transition window, exactly when its sticky DOM content scrolls away.
- **Service routes:** `V` is tweened to `index + 0.45`, so the camera flies along the Line through the worlds in between, while the DOM swaps under a masked wipe.
- **Menu preview:** `V` is temporarily overridden to the hovered vertical, with `camera.setViewOffset` placing that world inside the menu's live viewport window.

Each chapter module implements:

```ts
cameraPose(t, out)   // where the camera is and looks at local progress t
dotOverride?(t, out) // optional custom dot motion (hero drop, orbit landing)
update(t, frame)     // animate the world
onHover(index|null)  // service-row hover metaphors
```

Between chapters the Director blends chapter *i*'s pose with chapter *i+1*'s opening pose (lifted on an arc), and the red dot travels the master Line between the two worlds. The master Line tube is revealed up to the dot, so **the thread is literally the path the dot has travelled**.

### The N
`content/monogram.ts` is the single trace of the logo. The preloader draws it as SVG; the engine builds the same points into tubes. At handoff, the engine projects the 3D N's bounds to screen, the SVG flies to that rectangle, and the canvas fades in beneath it.

## Quality tiers (`webgl/engine/quality.ts`)
`detect-gpu` was not used: it fetches benchmark data from a CDN at runtime. Instead: a device heuristic (touch, `deviceMemory`, `hardwareConcurrency`) picks a starting tier, and a running frame-time monitor drops the tier if FPS stays under 50 for 3 seconds.

| Tier | Pixel ratio | Post | Particles | Shadows |
|---|---|---|---|---|
| HIGH | ≤ 2 | bloom + CA + grain | 100% | sun shadow map (2048) |
| MEDIUM | ≤ 1.5 | bloom + grain | 60% | sun shadow map (1024) |
| LOW | 1 | none | 35% | off |

Particle counts are fixed when a chapter builds; on-the-fly re-tiering changes pixel ratio and post only.

## Fallbacks
- **No WebGPU and no WebGL2**, or the user picks **Lite mode** (footer toggle): the canvas is never created; CSS art-directed backgrounds take over. All content is DOM, so nothing is lost.
- **`prefers-reduced-motion`**: no Lenis (native scroll), no camera flights or inertia (the camera cuts straight to each scroll position), no hero cursor trail, no particle repulsion or card tilt, no follow-spot tracking, no interiors drag or lens, the offices dot rests instead of shuttling. The 360° orbit still turns with scroll, but only as fast as the reader scrolls. A dedicated veil crossfade for jumps was considered and not built: cuts already read cleanly.

## Directory map
```
app/            routes, layout, metadata, sitemap.ts, robots.ts, opengraph-image, api/contact
components/     DOM: AppShell, Header, Menu, Cursor, ScrollHud, Preloader, sections/, ui/
content/        services.ts, offices.ts, copy.ts, monogram.ts   ← all copy lives here
lib/            store.ts, chapters.ts, hooks
webgl/
  engine/       Engine, Director, quality, pointer, text planes
  curves/       masterLine.ts
  chapters/     Hero, Manifesto, BizDev, Branding, Digital, Events, Interiors, Orbit, Offices, Contact
  materials/    TSL nodes: line (pulse), dot (lacquer), clay, blueprint wipe, background
  geo/          globe land mask, brand marks, cursive "nobi"
audio/          SoundEngine (procedural Web Audio score + UI sounds)
```

## Rendering notes (learned in verification)
- **Selective bloom.** The world is near-white, so a luminance-threshold bloom made sunlit clay glow and washed out every frame. The scene pass now writes an `emissive` MRT target and only that blooms (`Engine.buildPost`). Rule: anything that should glow gets an `emissiveNode`; anything that shouldn't, doesn't (the interiors blueprint is lit `colorNode` for that reason).
- **Cold-start compile.** WebGPU pipeline compiles were ~35 s when every chapter was precompiled before Enter. Now only the chapter at the start position (and the next) compile before Enter; the rest compile one by one in the background, each with a wide camera aimed at its own framing, because `compileAsync` frustum-culls (`Engine.compileRest`).
- **Direct loads of sub-pages** start parked at their chapter instead of flying through from the hero, and the parked world slides right (`setViewOffset`, anchored on the chapter origin) so the copy owns the left.
- **Only the dot is red.** No other red in WebGL: like-bursts are white sparks, the LED wall's rider is white.

