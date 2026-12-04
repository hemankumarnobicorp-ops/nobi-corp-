/* eslint-disable @typescript-eslint/no-explicit-any */
import * as THREE from "three/webgpu";
import { pass, mrt, output, emissive, screenUV, float, vec4, smoothstep, length, mix, rand, time, Fn } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { chromaticAberration } from "three/addons/tsl/display/ChromaticAberrationNode.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { useStore, type Tier } from "@/lib/store";
import { shared } from "@/lib/shared";
import { CHAPTERS, chapterIndex } from "@/lib/chapters";
import { verticals } from "@/content/services";
import { Chapter, Frame, DOT_R, clamp, damp, dampV, DrawTube, newPose } from "./core";
import { Director } from "./Director";
import { FpsMonitor, TIERS, initialTier, lowerTier } from "./quality";
import { PAL, U, backgroundNode, dotMaterial, groundMaterial, lineMaterial } from "../materials";
import { Hero } from "../chapters/Hero";
import { Manifesto } from "../chapters/Manifesto";
import { BizDev } from "../chapters/BizDev";
import { Branding } from "../chapters/Branding";
import { Digital } from "../chapters/Digital";
import { Events } from "../chapters/Events";
import { Interiors } from "../chapters/Interiors";
import { Orbit } from "../chapters/Orbit";
import { Offices } from "../chapters/Offices";
import { Contact } from "../chapters/Contact";
import { cursiveNobi } from "../geo/cursive";

const INTERACTIVE = "a, button, input, textarea, select, label, .form, .menu__list, .menu__meta, .site-header, .rail, .consent, [data-cursor='default']";

export class Engine {
  host: HTMLElement;
  renderer!: THREE.WebGPURenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400);
  pipeline: THREE.RenderPipeline | null = null;
  director = new Director();
  chapters: Chapter[] = [];
  tier: Tier = "HIGH";
  hemi!: THREE.HemisphereLight;
  sun!: THREE.DirectionalLight;
  dot!: THREE.Mesh;
  private dotVel = new THREE.Vector3();
  private dotGlow = 0;
  private dotHovered = false;
  private camTarget = new THREE.Vector3();
  private fps = new FpsMonitor();
  private clock = new THREE.Timer();
  private raycaster = new THREE.Raycaster();
  private lastChapter = -1;
  private nightClass = false;
  private viewOffset = { x: 0, y: 0, k: 0 };
  private _v = new THREE.Vector3();
  private fx: { mesh: DrawTube; t: number }[] = [];
  private heldSince = 0;
  private velSmooth = 0;
  private started = false;
  private gyro = new THREE.Vector2();

  frame: Frame = {
    time: 0,
    dt: 0,
    V: 0,
    velocity: 0,
    pointer: new THREE.Vector2(0, 0),
    pointerUV: new THREE.Vector2(0.5, 0.5),
    pointerPx: new THREE.Vector2(-999, -999),
    pointerDown: false,
    pointerActive: false,
    portrait: false,
    aspect: 1,
    width: 1,
    height: 1,
    hover: null,
    reduced: false,
    tier: "HIGH",
    camera: this.camera,
    entered: false,
    night: 0,
  };

  constructor(host: HTMLElement) {
    this.host = host;
  }

  attach(host: HTMLElement) {
    this.host = host;
    if (this.renderer && this.renderer.domElement.parentElement !== host) host.appendChild(this.renderer.domElement);
  }

  get hero() {
    return this.chapters[0] as Hero;
  }

  async init(onProgress: (p: number) => void) {
    const yieldFrame = () => new Promise((r) => setTimeout(r, 0));
    this.tier = initialTier();
    this.frame.reduced = document.documentElement.classList.contains("reduce-motion");
    useStore.getState().set({ tier: this.tier });

    this.renderer = new THREE.WebGPURenderer({ antialias: true, powerPreference: "high-performance" });
    await this.renderer.init();
    const isGPU = (this.renderer.backend as any).isWebGPUBackend === true;
    useStore.getState().set({ backend: isGPU ? "webgpu" : "webgl2" });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = TIERS[this.tier].shadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.host.appendChild(this.renderer.domElement);
    this.resize();
    onProgress(0.1);

    // World: background, fog, lights, environment, floor
    this.scene.backgroundNode = backgroundNode();
    this.scene.fog = new THREE.Fog(PAL.mist, 16, 52);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0xf2dfe4, 1.55);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff6ef, 2.1);
    this.sun.castShadow = TIERS[this.tier].shadows;
    this.sun.shadow.mapSize.setScalar(this.tier === "HIGH" ? 2048 : 1024);
    const sc = this.sun.shadow.camera as THREE.OrthographicCamera;
    sc.left = sc.bottom = -14;
    sc.right = sc.top = 14;
    sc.near = 1;
    sc.far = 60;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundMaterial());
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, 0, -160);
    ground.receiveShadow = true;
    this.scene.add(ground);
    onProgress(0.18);
    await yieldFrame();

    // Chapters, laid out along the Line
    const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    this.chapters = [
      new Hero(this, P(0, 0, 0)),
      new Manifesto(this, P(0, 0, -34)),
      new BizDev(this, P(30, 0, -70)),
      new Branding(this, P(0, 0, -104)),
      new Digital(this, P(-30, 0, -138)),
      new Events(this, P(0, 0, -176)),
      new Interiors(this, P(34, 0, -214)),
      new Orbit(this, P(0, 0, -262)),
      new Offices(this, P(-34, 0, -300)),
      new Contact(this, P(-34, 0, -322)),
    ];
    for (let i = 0; i < this.chapters.length; i++) {
      const ch = this.chapters[i];
      ch.index = i;
      await ch.build();
      this.scene.add(ch.group);
      onProgress(0.18 + 0.6 * ((i + 1) / this.chapters.length));
      await yieldFrame();
    }
    this.director.chapters = this.chapters;
    this.director.build(this.scene);

    // The red dot
    this.dot = new THREE.Mesh(new THREE.SphereGeometry(DOT_R, 48, 32), dotMaterial());
    this.dot.castShadow = true;
    this.scene.add(this.dot);

    this.buildPost();
    onProgress(0.84);
    await yieldFrame();

    // First pose, snapped (no lag) so the preloader handoff lines up exactly.
    this.director.measure();
    this.updateFrame(0);
    // A sub-page loaded directly starts parked at its chapter (no fly-through from the hero).
    const park = useStore.getState().park;
    this.director.V = park ?? 0;
    this.director.evaluate(this.frame);
    this.camera.position.copy(this.director.pose.pos);
    this.camTarget.copy(this.director.pose.target);
    this.camera.lookAt(this.camTarget);
    this.camera.fov = this.director.pose.fov;
    this.camera.updateProjectionMatrix();
    this.dot.position.copy(this.director.dotTarget);

    // Pre-compile what the first screens need; the rest compiles chapter by chapter in the
    // background after load (pipeline compiles are the slowest part of a cold start).
    const vis = this.chapters.map((c) => c.group.visible);
    const v0 = Math.floor(this.director.V);
    this.chapters.forEach((c, i) => (c.group.visible = i === v0 || i === v0 + 1));
    try {
      await this.renderer.compileAsync(this.scene, this.camera);
    } catch (e) {
      console.warn("[nobi] precompile skipped", e);
    }
    this.chapters.forEach((c, i) => (c.group.visible = vis[i]));
    onProgress(0.97);
    void this.compileRest();

    this.bindEvents();
    shared.monogramRect = () => this.hero.screenRect();
    shared.remeasure = () => this.director.measure();
    shared.easter = () => this.writeNobi();
    this.clock.connect(document);
    this.renderer.setAnimationLoop(() => this.tick());
    this.started = true;
    onProgress(1);
  }

  private buildPost() {
    const cfg = TIERS[this.tier];
    if (cfg.post === "none") {
      this.pipeline = null;
      return;
    }
    const pipeline = new THREE.RenderPipeline(this.renderer);
    const scenePass = pass(this.scene, this.camera);
    // Selective bloom: only emissive light (the dot, the Line's pulse, glows) blooms. A luminance
    // threshold can't work in a near-white world: sunlit clay outshines the red dot.
    scenePass.setMRT(mrt({ output, emissive }));
    const col: any = scenePass.getTextureNode("output");
    const em: any = scenePass.getTextureNode("emissive");
    const bloomPass: any = bloom(em, cfg.post === "full" ? 0.9 : 0.7, 0.45, 0.05);
    let out: any = col.add(bloomPass);
    if (cfg.post === "full") out = chromaticAberration(out, U.ca as any, null as any, float(1.06) as any);
    const final = Fn(() => {
      const c: any = out;
      const d: any = length((screenUV as any).sub(0.5).mul(1.25));
      const vign: any = mix(float(0.88), float(1), float(1).sub(smoothstep(0.45, 1.15, d)));
      const grain: any = rand((screenUV as any).mul(917.0).add((time as any).mul(0.37))).sub(0.5).mul(0.028);
      return vec4(c.rgb.mul(vign).add(grain), 1);
    })();
    pipeline.outputNode = final;
    this.pipeline = pipeline;
  }

  setTier(t: Tier) {
    if (t === this.tier) return;
    this.tier = t;
    useStore.getState().set({ tier: t });
    this.renderer.shadowMap.enabled = TIERS[t].shadows;
    this.sun.castShadow = TIERS[t].shadows;
    this.buildPost();
    this.resize();
  }

  resize() {
    const w = window.innerWidth,
      h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, TIERS[this.tier].dpr));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.frame.width = w;
    this.frame.height = h;
    this.frame.aspect = w / h;
    this.frame.portrait = w / h < 0.85;
    U.aspect.value = w / h;
  }

  private bindEvents() {
    const f = this.frame;
    let moveTimer = 0;
    window.addEventListener("resize", () => {
      this.resize();
      this.director.measure();
    });
    const ro = new ResizeObserver(() => this.director.measure());
    ro.observe(document.body);
    window.addEventListener(
      "pointermove",
      (e) => {
        f.pointerPx.set(e.clientX, e.clientY);
        f.pointer.set((e.clientX / f.width) * 2 - 1, -(e.clientY / f.height) * 2 + 1);
        f.pointerUV.set(e.clientX / f.width, e.clientY / f.height);
        if (e.pointerType === "mouse") {
          f.pointerActive = true;
          clearTimeout(moveTimer);
          moveTimer = window.setTimeout(() => (f.pointerActive = false), 2500);
        }
      },
      { passive: true }
    );
    const interactive = (e: Event) => !!(e.target as HTMLElement)?.closest?.(INTERACTIVE);
    window.addEventListener("pointerdown", (e) => {
      if (interactive(e)) return;
      f.pointerDown = true;
      this.heldSince = performance.now();
      this.current()?.onPointerDown(f);
    });
    window.addEventListener("pointerup", () => {
      if (!f.pointerDown) return;
      f.pointerDown = false;
      this.current()?.onPointerUp(f);
    });
    window.addEventListener("click", (e) => {
      if (interactive(e) || useStore.getState().menuOpen) return;
      this.raycaster.setFromCamera(f.pointer, this.camera);
      this.current()?.onClick(this.raycaster, f);
    });
    window.addEventListener("deviceorientation", (e) => {
      if (e.gamma == null || e.beta == null) return;
      this.gyro.set(clamp(e.gamma / 30, -1, 1), clamp((e.beta - 45) / 30, -1, 1));
      if (!f.pointerActive) f.pointer.set(this.gyro.x * 0.8, -this.gyro.y * 0.5);
    });
    document.addEventListener("visibilitychange", () => this.fps.reset());
  }

  current() {
    const i = Math.floor(this.director.V);
    const ch = this.chapters[i];
    return ch && this.director.V - i <= this.director.tw(i) ? ch : null;
  }

  private updateFrame(dt: number) {
    const f = this.frame;
    const s = useStore.getState();
    f.dt = dt;
    f.time += dt;
    f.entered = s.entered;
    f.tier = this.tier;
    const raw = clamp((shared.velocity || 0) / 35, -1.6, 1.6);
    this.velSmooth = damp(this.velSmooth, raw, 6, dt);
    f.velocity = this.velSmooth;
  }

  private targetV() {
    const s = useStore.getState();
    if (!s.entered) return 0;
    if (s.menuOpen && s.menuPreview) return chapterIndex(s.menuPreview) + 0.45;
    if (s.park != null) return s.park;
    if (this.director.measured) return this.director.scrollV(window.scrollY);
    return this.director.V;
  }

  private tick() {
    if (!this.started) return;
    this.clock.update();
    const dt = Math.min(this.clock.getDelta(), 1 / 20);
    this.updateFrame(dt);
    const f = this.frame;
    const s = useStore.getState();
    const d = this.director;

    if (!d.measured && document.querySelector("main [data-chapter]")) d.measure();
    d.step(this.targetV(), dt, f.reduced);
    f.V = d.V;
    shared.V = d.V;
    const { i } = d.evaluate(f);
    f.night = d.night;

    // Camera with inertia
    const lam = d.flying ? 9 : f.reduced ? 30 : 5.5;
    dampV(this.camera.position, d.pose.pos, lam, dt);
    dampV(this.camTarget, d.pose.target, lam, dt);
    this.camera.lookAt(this.camTarget);
    if (Math.abs(this.camera.fov - d.pose.fov) > 0.01) {
      this.camera.fov = damp(this.camera.fov, d.pose.fov, 4, dt);
      this.camera.updateProjectionMatrix();
    }
    this.applyViewOffset(s.menuOpen && !!s.menuPreview, dt, s.park != null && !f.portrait);

    // Chapters: visibility + update
    const hover = s.hover;
    for (const ch of this.chapters) {
      const local = d.V - ch.index;
      const visible = local > -0.75 && local < 1.3;
      ch.group.visible = visible;
      if (!visible) continue;
      f.hover = hover && hover.chapter === ch.id ? hover.index : null;
      ch.update(local, f);
    }
    d.thread.setProgress(d.threadU);

    // The dot: an underdamped spring, so it overshoots and settles.
    if (f.reduced) this.dot.position.copy(d.dotTarget);
    else {
      const k = d.flying ? 260 : 150;
      const c = 2 * Math.sqrt(k) * 0.72;
      const acc = d.dotTarget.clone().sub(this.dot.position).multiplyScalar(k).addScaledVector(this.dotVel, -c);
      this.dotVel.addScaledVector(acc, dt);
      this.dot.position.addScaledVector(this.dotVel, dt);
      if (this.dot.position.distanceTo(d.dotTarget) > 12) this.dot.position.copy(d.dotTarget);
    }
    this.updateDotScreen(dt);

    // Day ↔ night
    const night = d.night;
    U.night.value = night;
    U.pointerUV.value.copy(f.pointerUV);
    U.velocity.value = f.velocity;
    U.ca.value = this.tier === "HIGH" ? Math.min(0.9, Math.abs(f.velocity) * 0.5) : 0;
    this.hemi.intensity = 1.55 * (1 - night * 0.93);
    this.sun.intensity = 2.1 * (1 - night);
    (this.scene.fog as THREE.Fog).color.setHex(PAL.mist).lerp(new THREE.Color(0x0c0f14), night);
    this.scene.environmentIntensity = 0.55 * (1 - night * 0.85);
    if (night > 0.5 !== this.nightClass) {
      this.nightClass = night > 0.5;
      document.documentElement.classList.toggle("is-night", this.nightClass);
    }

    // Shadow camera follows the action
    this.sun.position.copy(this.camTarget).add(new THREE.Vector3(7, 14, 6));
    this.sun.target.position.copy(this.camTarget);

    // Store sync (only on change)
    if (i !== this.lastChapter) {
      this.lastChapter = i;
      useStore.getState().set({ chapter: i });
    }
    const cur = this.current();
    const mode = cur?.cursorMode ?? "default";
    if (s.cursor !== mode) useStore.getState().set({ cursor: mode });

    this.updateFx(dt);

    if (this.fps.sample(dt) && this.tier !== "LOW" && s.entered) this.setTier(lowerTier(this.tier));

    if (this.pipeline) this.pipeline.render();
    else this.renderer.render(this.scene, this.camera);
  }

  private updateDotScreen(dt: number) {
    const f = this.frame;
    const p = this.dot.position.clone().project(this.camera);
    const x = (p.x * 0.5 + 0.5) * f.width;
    const y = (-p.y * 0.5 + 0.5) * f.height;
    const visible = p.z < 1 && x > 0 && x < f.width && y > 0 && y < f.height && f.entered;
    shared.dotScreen.x = x;
    shared.dotScreen.y = y;
    shared.dotScreen.visible = visible;
    const near = visible && Math.hypot(f.pointerPx.x - x, f.pointerPx.y - y) < 46;
    if (near && !this.dotHovered) shared.sfx?.("tick");
    this.dotHovered = near;
    this.dotGlow = damp(this.dotGlow, near ? 1 : 0, 8, dt);
    (this.dot.material as any).userData.glow.value = this.dotGlow;
  }

  /** Compile the remaining chapters one at a time, nearest first, without blocking the loop. */
  private async compileRest() {
    // Compilation frustum-culls, so aim a wide camera at each chapter's own framing.
    const cam = new THREE.PerspectiveCamera(110, this.camera.aspect, 0.1, 400);
    const pose = newPose();
    const v0 = Math.floor(this.director.V);
    const order = this.chapters.map((_, i) => i).filter((i) => i !== v0 && i !== v0 + 1);
    order.sort((a, b) => Math.abs(a - v0) - Math.abs(b - v0));
    for (const i of order) {
      await new Promise<void>((r) => setTimeout(r, 120));
      const ch = this.chapters[i];
      const g = ch.group;
      ch.pose(0.5, pose, this.frame);
      cam.position.copy(pose.pos);
      cam.lookAt(pose.target);
      cam.updateMatrixWorld();
      const was = g.visible;
      g.visible = true;
      try {
        // Projection runs synchronously inside compileAsync, so visibility can be restored at once.
        const p = this.renderer.compileAsync(g, cam, this.scene);
        g.visible = was;
        await p;
      } catch (e) {
        g.visible = was;
        console.warn("[nobi] background compile skipped", e);
      }
    }
  }

  get dotHover() {
    return this.dotGlow;
  }

  /** Menu preview: shift the projection so the world sits inside the menu's live window. */
  private applyViewOffset(on: boolean, dt: number, park = false) {
    const f = this.frame;
    const r = shared.previewRect;
    const vo = this.viewOffset;
    let tx = on && r ? f.width / 2 - (r.x + r.w / 2) : 0;
    const ty = on && r ? f.height / 2 - (r.y + r.h / 2) : 0;
    if (!on && park) {
      // Sub-pages put their copy on the left: slide the parked world so its subject (the
      // chapter's origin, which every world is built around) sits at ~72% of the width.
      // Feedback through the current offset converges.
      const ch = this.chapters[Math.min(this.chapters.length - 1, Math.round(this.director.V))];
      this._v.copy(ch.origin).project(this.camera);
      const xs = (this._v.x * 0.5 + 0.5) * f.width;
      tx = THREE.MathUtils.clamp(vo.x + (xs - f.width * 0.72), -f.width * 0.45, f.width * 0.45);
      on = true;
    }
    vo.x = damp(vo.x, tx, 6, dt);
    vo.y = damp(vo.y, ty, 6, dt);
    if (Math.abs(vo.x) < 0.5 && Math.abs(vo.y) < 0.5 && !on) {
      if (this.camera.view?.enabled) {
        this.camera.clearViewOffset();
      }
      return;
    }
    this.camera.setViewOffset(f.width, f.height, vo.x, vo.y, f.width, f.height);
  }

  /** Easter egg: the Line writes "nobi" in cursive, in front of the camera. */
  writeNobi() {
    const pts = cursiveNobi().map((p) => new THREE.Vector3(p.x * 0.9, p.y * 0.9, 0));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    const tube = new DrawTube(curve, 600, 0.018, lineMaterial({ freq: 3, speed: 0.8, pulse: 3 }), 6);
    tube.setProgress(0);
    const fwd = new THREE.Vector3();
    this.camera.getWorldDirection(fwd);
    tube.position.copy(this.camera.position).addScaledVector(fwd, 4.2);
    tube.quaternion.copy(this.camera.quaternion);
    this.scene.add(tube);
    this.fx.push({ mesh: tube, t: 0 });
    shared.sfx?.("swell");
  }

  private updateFx(dt: number) {
    for (let k = this.fx.length - 1; k >= 0; k--) {
      const e = this.fx[k];
      e.t += dt;
      const p = e.t < 1.8 ? e.t / 1.8 : e.t < 3.6 ? 1 : 1 - (e.t - 3.6) / 0.8;
      e.mesh.setProgress(p);
      if (e.t > 4.4) {
        this.scene.remove(e.mesh);
        e.mesh.geometry.dispose();
        this.fx.splice(k, 1);
      }
    }
  }

  /** Called by Digital's like burst etc. */
  pulseDot() {
    this.dotVel.y += 3.5;
  }

  serviceSlug(chapter: string) {
    return verticals.find((v) => v.chapter === chapter)?.slug;
  }

  heldFor() {
    return this.frame.pointerDown ? (performance.now() - this.heldSince) / 1000 : 0;
  }
}

export { CHAPTERS };
