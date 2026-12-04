# Assets

## Status

Only the **read-only** Higgsfield connector was connected during this build, so no media was generated. Following the brief's fallback rule, every visual in the current build is **procedural** (code-built geometry, TSL shaders, canvas textures) and the score is a **procedural Web Audio synth**. Nothing in the build is presented as real client work.

When the full Higgsfield connector is connected, generate the assets below, drop them into `public/assets/…` and swap them in at the hook listed. Log model, prompt, settings, seed and usage in the table at the bottom.

## Procedural (permanent: never generate these)
| Asset | Source |
|---|---|
| N monogram (SVG + 3D tube) | `content/monogram.ts`, `webgl/chapters/Hero.ts` |
| The Line / master thread | `webgl/engine/Director.ts` (curve + thread), `lineMaterial()` in `webgl/materials/index.ts` |
| Dot-matrix globe | `webgl/geo/land.ts`, `webgl/chapters/Globe.ts` |
| UI, icons, favicon | `app/icon.svg`, components |

## Procedural stand-ins (replace with generated media)
| # | Stand-in now | Replace with | Hook |
|---|---|---|---|
| 1 | — | Style frames ×3 (GPT Image 2.6, 16:9, 4k) | Moodboard; `image_references` for all later generations |
| 2 | 3D maquette rooms rendered in blueprint/real modes | Interior pairs ×6: Cinema Studio Image 2.5 render + Seedream 5.5 blueprint edit | `webgl/chapters/Interiors.ts` (room functions `factory()` … `landscape()` built by `RoomBuilder`; swap a room's mesh for a textured plane or GLB); Lite mode backgrounds |
| 3 | Shader-drawn LED wall | Seedance 2.5 LED-wall loop (start = end frame) | `webgl/chapters/Events.ts` (`ledMat`: replace its `colorNode` with a `VideoTexture`) |
| 4 | Shader-drawn film frames | Cinema Studio Video 3.0 clips ×6 | `webgl/chapters/Branding.ts` (`buildFilm()`, the `frames` material: replace its `colorNode` with a video atlas) |
| 5 | Canvas-drawn concept cards | GPT Image 2.6 concept posts ×12 for fictional brands | `webgl/chapters/Digital.ts` (`drawCard()`: swap the canvas drawing for a loaded image) |
| 6 | Parametric monoline marks ×8 | Recraft V4.1 vector marks ×8 | `webgl/geo/marks.ts` |
| 7 | Primitive props | Meshy 7 / Tripo GLBs, then `gltf-transform optimize` | Events, Interiors |
| 8 | Procedural synth | ElevenLabs Music v2.5 score + 5 stems | `audio/SoundEngine.ts` (add a stem loader beside the synth voices; keep the per-chapter `MIX` table) |
| 9 | `next/og` composition | Optional generated OG image | `app/opengraph-image.tsx` |

## Prompts (from the project brief, ready to run)

**Shared art direction:** pale mist and blush daylight, architectural-maquette whites and greys, graphite line work, one red accent, soft global illumination, editorial calm.

1. **Style frames:** "Architectural maquette world in soft pale mist (#EEF0F7) with warm blush glow, a single continuous thin graphite line curving through space forming paths and structures, one glossy red lacquer sphere as the only saturated colour, white clay miniature buildings, soft global illumination, editorial minimal, ultra clean, Swiss precision, cinematic depth of field, no text."
2. **Interior render (×6, swap the space):** "Premium modern MD office interior, warm walnut and stone, floor-to-ceiling glass, soft daylight, architectural photography, 24mm, straight verticals, calm, high-end, subtle deep teal accents (#20576E), no people, no text, no logos."
   **Blueprint edit (Seedream 5.5 on the render):** "Convert this exact image into a white technical architectural line drawing on a deep blueprint-blue background; keep every edge, object and the perspective exactly aligned; fine construction lines; no shading."
3. **LED wall:** "Abstract corporate event visuals: flowing graphite lines and a red light point tracing stage outlines, slow light sweeps, elegant conference opening sequence, dark background, no text." Second clip: "Exhibition booth being assembled in time-lapse, clean modern design, white and deep teal, dramatic spotlights, dark hall."
4. **Film frames (×6):** product macro; factory floor; healthcare lab; tech office at dusk; retail launch; drone over a coastal city at golden hour. No identifiable brands, no close-up faces.
5. **Concept cards (×12):** polished social posts and website hero mockups for fictional brands, in the site palette, marked as concept work.
6. **Marks (×8):** "Minimal abstract geometric logo mark, single continuous line, monoline, balanced, timeless, black on white", varied for healthcare, IT, industrial, retail, hospitality.
7. **Props:** truss segment, line-array speaker, exhibition counter, office chair, warehouse rack, potted tree, forklift: GPT Image 2.6 product shot on white, then Meshy 7 image-to-3D, 5k–30k polys.
8. **Score:** "Minimal ambient corporate-cinematic score, warm analog pads, sparse felt piano, gentle pulse at 90 BPM, optimistic and calm, seamless loop", plus stems (Event: deeper, rhythmic; Interior: airy, plucked).

## Generation log
| Asset | Model | Prompt ref | Settings | Seed | Used in |
|---|---|---|---|---|---|
| _none yet_ | | | | | |
