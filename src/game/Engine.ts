import * as THREE from 'three';
import { Assets, OBSTACLE_INFO, OBSTACLES_BY_KIND } from './assets';
import type { CollectKind, DecoKind, ObstacleKind, ObstacleType, ParticleColor, PlayerRig, PowerKind } from './assets';
import { audio } from './audio';
import { pickProduct, type ProductId } from '../storage';

// ------------------------------------------------------------------ tuning
const LANES = [-2.3, 0, 2.3];
const SEG_LEN = 20;
const SEG_COUNT = 9;
const SPAN = SEG_LEN * SEG_COUNT;
const SPAWN_Z = -125;
const DESPAWN_Z = 9;
const BASE_SPEED = 14;
const MAX_SPEED = 32;
const SPEED_RAMP = 0.0105; // m/s gained per metre run
const JUMP_V = 10.5;
const GRAVITY = 32;
const FAST_FALL_V = -22;
const SLIDE_TIME = 0.75;
const FAN_TIME = 6;
const FAN_LIFT = 2.5;
const FAN_SPEED_MUL = 1.45;
const MAGNET_TIME = 8;
const TUNNEL_EVERY = 30;
const TUNNEL_TIME = 10;
const STAND_H = 1.75;
const SLIDE_H = 0.8;
const PLAYER_HW = 0.3;
const PLAYER_HD = 0.3;

const DAY_TOP = new THREE.Color('#3aa6ff');
const DAY_HORIZON = new THREE.Color('#e2f3ff');
const NIGHT_TOP = new THREE.Color('#020409');
const NIGHT_HORIZON = new THREE.Color('#090f1c');
const BEAM_WARM = new THREE.Color('#fff0c8');
const BEAM_COOL = new THREE.Color('#d6f4ff');

// ------------------------------------------------------------------ types
export type PowerupEvent = 'fan' | 'shield' | 'magnet' | 'boost' | 'shieldBreak';

export interface HudState {
  distance: number;
  leds: number;
  energy: number;
  fan: number;
  magnet: number;
  shield: boolean;
  tunnel: boolean;
  /** seconds until next tunnel, or remaining seconds when inside one */
  tunnelTimer: number;
}

export interface RunResult {
  distance: number;
  leds: number;
  products: ProductId[];
}

export interface EngineCallbacks {
  onHud?: (s: HudState) => void;
  onGameOver?: (r: RunResult) => void;
  onProduct?: (p: ProductId) => void;
  onTunnel?: (entering: boolean) => void;
  onPowerup?: (p: PowerupEvent) => void;
}

type Mode = 'preview' | 'playing' | 'crashing' | 'over';

interface Obstacle {
  type: ObstacleType;
  obj: THREE.Group;
  sparks: THREE.Object3D[];
  lamp: THREE.Object3D | null;
  active: boolean;
  lane: number;
  z: number;
  hit: boolean;
}
interface Collectible {
  kind: CollectKind;
  obj: THREE.Group;
  active: boolean;
  x: number;
  y: number;
  z: number;
  magnet: boolean;
  phase: number;
}
interface PowerItem {
  kind: PowerKind;
  obj: THREE.Group;
  spin: THREE.Object3D | null;
  active: boolean;
  lane: number;
  z: number;
  phase: number;
}
interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  max: number;
  active: boolean;
}
interface Segment {
  group: THREE.Group;
  walls: THREE.Group;
  roofL: THREE.Group;
  roofR: THREE.Group;
  z: number;
}
interface Prop {
  obj: THREE.Object3D;
  z: number;
  kind: 'building' | 'deco';
  w: number;
  decoKind?: DecoKind;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const smoothstep = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
function shuffle<T>(a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Self-contained Three.js game engine. React only talks to it through the
 * public methods and receives throttled state through callbacks.
 */
export class GameEngine {
  private container: HTMLElement;
  private cb: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(60, 1, 0.1, 700);
  private assets = new Assets();
  private raf = 0;
  private last = 0;
  private disposed = false;
  private resizeObs: ResizeObserver | null = null;

  private mode: Mode = 'preview';
  private paused = false;

  // scene objects
  private hemi!: THREE.HemisphereLight;
  private sun!: THREE.DirectionalLight;
  private headlamp!: THREE.SpotLight;
  private glow!: THREE.PointLight;
  private beam!: THREE.Mesh;
  private sky!: THREE.Mesh;
  private skyMat!: THREE.ShaderMaterial;
  private sunSprite!: THREE.Sprite;
  private fog = new THREE.Fog(DAY_HORIZON.clone(), 45, 150);
  private rig!: PlayerRig;

  // pools
  private segments: Segment[] = [];
  private props: Prop[] = [];
  private obstacles: Obstacle[] = [];
  private collectibles: Collectible[] = [];
  private powers: PowerItem[] = [];
  private particles: Particle[] = [];

  // run state
  private time = 0;
  private speed = BASE_SPEED;
  private distance = 0;
  private leds = 0;
  private energy = 0;
  private products: ProductId[] = [];
  private lane = 1;
  private fromLane = 1;
  private px = 0;
  private py = 0;
  private vy = 0;
  private grounded = true;
  private slideT = 0;
  private runPhase = 0;
  private fan = 0;
  private magnet = 0;
  private shield = false;
  private invuln = 0;
  private tunnelClock = 0;
  private inTunnel = false;
  private tunnelF = 0;
  private nextRow = 0;
  private crashT = 0;
  private shake = 0;
  private hudT = 0;
  private streak = 0;
  private lastCollect = -1;
  private aiCooldown = 0;
  private camX = 0;
  private camY = 4.2;
  private pointer: { id: number; x: number; y: number; fired: boolean } | null = null;

  private tmpColor = new THREE.Color();
  private tmpV = new THREE.Vector3();

  constructor(container: HTMLElement, cb: EngineCallbacks = {}) {
    this.container = container;
    this.cb = cb;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.renderer = new THREE.WebGLRenderer({ antialias: dpr < 2, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(dpr);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    const canvas = this.renderer.domElement;
    canvas.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none;';
    container.appendChild(canvas);

    this.scene.fog = this.fog;
    this.buildLights();
    this.buildSky();
    this.buildWorld();
    this.buildPlayer();
    this.buildPools();

    this.resize();
    window.addEventListener('resize', this.resize);
    if ('ResizeObserver' in window) {
      this.resizeObs = new ResizeObserver(this.resize);
      this.resizeObs.observe(container);
    }
    window.addEventListener('keydown', this.onKey);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('touchmove', this.preventTouch, { passive: false });

    // Warm up shader programs so the first spawn of each object doesn't stutter.
    this.scene.traverse((o) => (o.visible = true));
    this.renderer.compile(this.scene, this.camera);

    this.resetWorld(-22);
    this.raf = requestAnimationFrame(this.loop);
  }

  // ============================================================ public API
  startRun() {
    this.resetWorld(-55);
    for (let i = 0; i < 8; i++) this.spawnCollectible('bulb', 1, -8 - i * 3, 0.8);
    this.mode = 'playing';
    this.paused = false;
    this.emitHud();
  }

  toPreview() {
    this.resetWorld(-22);
    this.mode = 'preview';
    this.paused = false;
  }

  setPaused(p: boolean) {
    if (this.mode !== 'playing') return;
    this.paused = p;
    if (p) audio.stopHum();
    else if (this.fan > 0) audio.startHum();
    this.pointer = null;
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    audio.stopHum();
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('touchmove', this.preventTouch);
    this.resizeObs?.disconnect();

    const geos = new Set<THREE.BufferGeometry>();
    const mats = new Set<THREE.Material>();
    const texs = new Set<THREE.Texture>();
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) geos.add(mesh.geometry);
      const mat = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (!mat) return;
      for (const m of Array.isArray(mat) ? mat : [mat]) {
        mats.add(m);
        const rec = m as unknown as Record<string, unknown>;
        for (const k of ['map', 'emissiveMap', 'alphaMap']) {
          const t = rec[k] as THREE.Texture | undefined;
          if (t && t.isTexture) texs.add(t);
        }
      }
    });
    Object.values(this.assets.tex).forEach((t) => texs.add(t));
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
    this.scene.clear();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    canvas.remove();
  }

  // ============================================================ building
  private buildLights() {
    this.hemi = new THREE.HemisphereLight('#cfeaff', '#7b8494', 1.9);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff3dc', 2.4);
    this.sun.position.set(-6, 14, 8);
    this.scene.add(this.sun);
  }

  private buildSky() {
    this.skyMat = this.assets.skyMaterial(DAY_TOP, DAY_HORIZON);
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), this.skyMat);
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1;
    this.scene.add(this.sky);
    this.sunSprite = new THREE.Sprite(this.assets.m.haloSun);
    this.sunSprite.scale.setScalar(110);
    this.sunSprite.position.set(-120, 150, -380);
    this.sky.add(this.sunSprite);
  }

  private buildWorld() {
    for (let i = 0; i < SEG_COUNT; i++) {
      const s = this.assets.makeSegment();
      this.scene.add(s.group);
      this.segments.push({ ...s, z: 0 });
    }
    // neighbouring buildings
    for (let i = 0; i < 20; i++) {
      const b = this.assets.makeBuilding(i);
      this.scene.add(b.obj);
      this.props.push({ obj: b.obj, z: 0, kind: 'building', w: b.w });
    }
    // rooftop decoration
    const kinds: DecoKind[] = ['ac', 'lamp', 'solar', 'tank', 'lamp', 'ac', 'solar', 'lamp', 'tank', 'ac', 'lamp', 'solar', 'lamp', 'tank'];
    kinds.forEach((k) => {
      const d = this.assets.makeDeco(k);
      this.scene.add(d);
      this.props.push({ obj: d, z: 0, kind: 'deco', w: 0, decoKind: k });
    });
  }

  private buildPlayer() {
    this.rig = this.assets.makePlayer();
    this.scene.add(this.rig.root, this.rig.shadow);

    this.headlamp = new THREE.SpotLight('#fff0c8', 0, 70, 0.5, 0.55, 0);
    this.headlamp.position.set(0, 1.85, -0.3);
    this.headlamp.target.position.set(0, 0, -22);
    this.rig.root.add(this.headlamp, this.headlamp.target);

    this.glow = new THREE.PointLight('#ffd98a', 0, 9, 1);
    this.glow.position.set(0, 1.4, 0.4);
    this.rig.root.add(this.glow);

    this.beam = new THREE.Mesh(this.assets.g.beam, this.assets.m.beam);
    this.beam.position.set(0, 1.85, -0.3);
    this.beam.rotation.x = 0.09;
    this.rig.root.add(this.beam);
  }

  private buildPools() {
    (Object.keys(OBSTACLE_INFO) as ObstacleType[]).forEach((t) => {
      for (let i = 0; i < 4; i++) this.createObstacle(t);
    });
    for (let i = 0; i < 70; i++) this.createCollectible('bulb');
    for (let i = 0; i < 24; i++) this.createCollectible('switch');
    for (let i = 0; i < 12; i++) this.createCollectible('bolt');
    (['fan', 'shield', 'magnet', 'mystery'] as PowerKind[]).forEach((k) => {
      this.createPower(k);
      this.createPower(k);
    });
    for (let i = 0; i < 70; i++) {
      const mesh = new THREE.Mesh(this.assets.g.octa, this.assets.m.pWarm);
      this.scene.add(mesh);
      this.particles.push({ mesh, vel: new THREE.Vector3(), life: 0, max: 1, active: false });
    }
  }

  private createObstacle(type: ObstacleType) {
    const made = this.assets.makeObstacle(type);
    this.scene.add(made.obj);
    const o: Obstacle = { type, ...made, active: false, lane: 1, z: 0, hit: false };
    this.obstacles.push(o);
    return o;
  }
  private createCollectible(kind: CollectKind) {
    const obj = this.assets.makeCollectible(kind);
    this.scene.add(obj);
    const c: Collectible = { kind, obj, active: false, x: 0, y: 0, z: 0, magnet: false, phase: 0 };
    this.collectibles.push(c);
    return c;
  }
  private createPower(kind: PowerKind) {
    const made = this.assets.makePower(kind);
    this.scene.add(made.obj);
    const p: PowerItem = { kind, ...made, active: false, lane: 1, z: 0, phase: 0 };
    this.powers.push(p);
    return p;
  }

  // ============================================================ reset
  private resetWorld(prewarmFrom: number) {
    for (const o of this.obstacles) (o.active = false), (o.obj.visible = false);
    for (const c of this.collectibles) (c.active = false), (c.obj.visible = false);
    for (const p of this.powers) (p.active = false), (p.obj.visible = false);
    for (const p of this.particles) (p.active = false), (p.mesh.visible = false);

    audio.stopHum();
    this.speed = BASE_SPEED;
    this.distance = 0;
    this.leds = 0;
    this.energy = 0;
    this.products = [];
    this.lane = this.fromLane = 1;
    this.px = this.py = this.vy = 0;
    this.grounded = true;
    this.slideT = 0;
    this.fan = this.magnet = this.invuln = 0;
    this.shield = false;
    this.tunnelClock = 0;
    this.inTunnel = false;
    this.tunnelF = 0;
    this.crashT = 0;
    this.shake = 0;
    this.streak = 0;
    this.camX = 0;
    this.camY = 4.2;
    this.rig.body.rotation.set(0, 0, 0);
    this.rig.body.position.set(0, 0, 0);
    this.rig.body.visible = true;
    this.rig.root.visible = true;
    this.rig.shadow.visible = true;

    this.segments.forEach((s, i) => {
      s.z = SEG_LEN / 2 - i * SEG_LEN;
      s.group.position.z = s.z;
    });
    let bz = 15;
    let dz = 10;
    for (const p of this.props) {
      if (p.kind === 'building') {
        p.z = bz;
        bz -= SPAN / 10;
      } else {
        p.z = dz;
        dz -= SPAN / 14;
      }
      this.placeProp(p);
    }

    // prewarm obstacle rows so the world isn't empty
    let z = prewarmFrom;
    while (z > SPAWN_Z) {
      this.spawnRow(z);
      z -= this.rowGap();
    }
    this.nextRow = SPAWN_Z - z;
    this.applyEnvironment();
    this.updateCamera(1);
  }

  private placeProp(p: Prop) {
    const side = Math.random() < 0.5 ? -1 : 1;
    if (p.kind === 'building') {
      // alternate sides to keep both edges populated
      const s = this.props.indexOf(p) % 2 === 0 ? -1 : 1;
      p.obj.position.x = s * (13 + p.w / 2 + Math.random() * 5);
    } else {
      p.obj.position.x = side * rand(5.2, 8.6);
      if (p.decoKind === 'lamp') {
        p.obj.position.x = side * 4.6;
        p.obj.rotation.y = side < 0 ? 0 : Math.PI;
      } else p.obj.rotation.y = Math.random() * 0.4 - 0.2;
    }
    p.obj.position.z = p.z;
  }

  // ============================================================ loop
  private loop = (t: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const now = t / 1000;
    const dt = this.last ? Math.min(now - this.last, 1 / 20) : 1 / 60;
    this.last = now;
    if (!this.paused) this.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private update(dt: number) {
    this.time += dt;
    const active = this.mode === 'playing' || this.mode === 'preview';

    if (active) {
      const base = this.mode === 'preview' ? 15 : Math.min(MAX_SPEED, BASE_SPEED + this.distance * SPEED_RAMP);
      const target = base * (this.fan > 0 ? FAN_SPEED_MUL : 1);
      this.speed += (target - this.speed) * Math.min(1, dt * 2.5);
    } else if (this.mode === 'crashing') {
      this.speed *= Math.exp(-dt * 7);
    } else this.speed = 0;

    const move = this.speed * dt;
    if (this.mode === 'playing') this.distance += move;

    this.updateTimers(dt);
    if (this.mode === 'preview') this.autopilot(dt);
    this.updatePlayer(dt);
    this.updateWorld(move);
    if (active) this.updateSpawner(move);
    this.updateObstacles(move);
    this.updateCollectibles(move, dt);
    this.updatePowers(move, dt);
    this.updateParticles(dt);
    this.applyEnvironment(dt);
    this.updateCamera(dt);

    if (this.mode === 'crashing') {
      this.crashT += dt;
      if (this.crashT > 1.1) {
        this.mode = 'over';
        this.cb.onGameOver?.({ distance: this.distance, leds: this.leds, products: [...this.products] });
      }
    }

    if (this.mode === 'playing') {
      this.hudT += dt;
      if (this.hudT >= 0.1) {
        this.hudT = 0;
        this.emitHud();
      }
    }
  }

  private emitHud() {
    this.cb.onHud?.({
      distance: this.distance,
      leds: this.leds,
      energy: this.energy,
      fan: this.fan,
      magnet: this.magnet,
      shield: this.shield,
      tunnel: this.inTunnel,
      tunnelTimer: Math.max(0, (this.inTunnel ? TUNNEL_TIME : TUNNEL_EVERY) - this.tunnelClock),
    });
  }

  private updateTimers(dt: number) {
    if (this.fan > 0) {
      this.fan -= dt;
      if (this.fan <= 0) {
        this.fan = 0;
        audio.stopHum();
        this.invuln = Math.max(this.invuln, 1.0);
        this.grounded = false;
        this.vy = 0;
      }
    }
    if (this.magnet > 0) this.magnet = Math.max(0, this.magnet - dt);
    if (this.invuln > 0) this.invuln = Math.max(0, this.invuln - dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt);

    if (this.mode === 'playing' || this.mode === 'preview') {
      const preview = this.mode === 'preview';
      this.tunnelClock += dt;
      if (!this.inTunnel && this.tunnelClock >= (preview ? 12 : TUNNEL_EVERY)) {
        this.inTunnel = true;
        this.tunnelClock = 0;
        if (!preview) {
          audio.tunnel();
          this.cb.onTunnel?.(true);
        }
      } else if (this.inTunnel && this.tunnelClock >= (preview ? 7 : TUNNEL_TIME)) {
        this.inTunnel = false;
        this.tunnelClock = 0;
        if (!preview) this.cb.onTunnel?.(false);
      }
      // the headlamp slowly drinks stored energy inside the tunnel
      if (this.inTunnel && !preview) this.energy = Math.max(0, this.energy - dt * 2.5);
    }
  }

  // ============================================================ input
  private get canControl() {
    return this.mode === 'playing' && !this.paused;
  }

  private moveLane(d: number) {
    if (!this.canControl) return;
    const n = Math.max(0, Math.min(2, this.lane + d));
    if (n === this.lane) return;
    this.fromLane = this.lane;
    this.lane = n;
  }

  private jump(sfx = true) {
    if (this.fan > 0) return;
    if (this.grounded) {
      this.vy = JUMP_V;
      this.grounded = false;
      this.slideT = 0;
      if (sfx) audio.jump();
    }
  }

  private slide(sfx = true) {
    if (this.fan > 0) return;
    if (!this.grounded) this.vy = Math.min(this.vy, FAST_FALL_V);
    this.slideT = SLIDE_TIME;
    if (sfx) audio.slide();
  }

  private onKey = (e: KeyboardEvent) => {
    if (!this.canControl) return;
    const k = e.key;
    let handled = true;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A') !e.repeat && this.moveLane(-1);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') !e.repeat && this.moveLane(1);
    else if (k === 'ArrowUp' || k === 'w' || k === 'W' || k === ' ') this.jump();
    else if (k === 'ArrowDown' || k === 's' || k === 'S') !e.repeat && this.slide();
    else handled = false;
    if (handled) e.preventDefault();
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, fired: false };
  };

  private onPointerMove = (e: PointerEvent) => {
    const p = this.pointer;
    if (!p || p.id !== e.pointerId || p.fired) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    const th = 22;
    if (Math.abs(dx) < th && Math.abs(dy) < th) return;
    p.fired = true;
    if (!this.canControl) return;
    if (Math.abs(dx) > Math.abs(dy)) this.moveLane(dx > 0 ? 1 : -1);
    else if (dy < 0) this.jump();
    else this.slide();
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.pointer?.id === e.pointerId) this.pointer = null;
  };

  private preventTouch = (e: TouchEvent) => e.preventDefault();

  /** Simple demo AI for the start-screen preview. */
  private autopilot(dt: number) {
    this.aiCooldown -= dt;
    if (this.aiCooldown > 0) return;
    let threat: Obstacle | null = null;
    for (const o of this.obstacles) {
      if (!o.active || o.lane !== this.lane || o.z > -1.5 || o.z < -15) continue;
      if (!threat || o.z > threat.z) threat = o;
    }
    if (!threat) {
      if (Math.random() < dt * 0.25) this.lane = Math.floor(Math.random() * 3);
      return;
    }
    const kind = OBSTACLE_INFO[threat.type].kind;
    if (kind === 'full') {
      const options = [this.lane - 1, this.lane + 1].filter((l) => l >= 0 && l <= 2 && !this.laneBlocked(l, threat!.z));
      if (options.length) {
        this.fromLane = this.lane;
        this.lane = options[Math.floor(Math.random() * options.length)];
        this.aiCooldown = 0.3;
      }
    } else if (kind === 'low' && threat.z > -6.5) {
      this.jump(false);
      this.aiCooldown = 0.4;
    } else if (kind === 'high' && threat.z > -7) {
      this.slide(false);
      this.aiCooldown = 0.4;
    }
  }

  private laneBlocked(lane: number, z: number) {
    return this.obstacles.some(
      (o) => o.active && o.lane === lane && OBSTACLE_INFO[o.type].kind === 'full' && Math.abs(o.z - z) < 6,
    );
  }

  // ============================================================ player
  private updatePlayer(dt: number) {
    const r = this.rig;
    const tx = LANES[this.lane];
    this.px += (tx - this.px) * Math.min(1, dt * 14);
    if (Math.abs(tx - this.px) < 0.05) this.fromLane = this.lane;

    const k = Math.min(1, dt * 14);
    if (this.mode === 'crashing' || this.mode === 'over') {
      if (!this.grounded) {
        this.vy -= GRAVITY * dt;
        this.py += this.vy * dt;
        if (this.py <= 0) {
          this.py = 0;
          this.vy = 0;
          this.grounded = true;
        }
      }
      r.body.rotation.x = lerp(r.body.rotation.x, 1.45, Math.min(1, dt * 6));
      r.body.position.z = lerp(r.body.position.z, 0.9, Math.min(1, dt * 4));
      r.armL.rotation.x = lerp(r.armL.rotation.x, -2.6, k);
      r.armR.rotation.x = lerp(r.armR.rotation.x, -2.4, k);
      r.legL.rotation.x = lerp(r.legL.rotation.x, 0.3, k);
      r.legR.rotation.x = lerp(r.legR.rotation.x, -0.2, k);
      r.body.visible = true;
    } else {
      if (this.fan > 0) {
        this.py += (FAN_LIFT - this.py) * Math.min(1, dt * 4);
        this.vy = 0;
        this.grounded = false;
      } else if (!this.grounded) {
        this.vy -= GRAVITY * dt;
        this.py += this.vy * dt;
        if (this.py <= 0) {
          this.py = 0;
          this.vy = 0;
          this.grounded = true;
        }
      }
      if (this.slideT > 0) this.slideT -= dt;

      const sliding = this.slideT > 0 && this.grounded;
      this.runPhase += dt * this.speed * 0.62;
      const s = Math.sin(this.runPhase);
      let lean = 0.08;
      let bob = 0;
      if (this.fan > 0) {
        lean = 0.12;
        r.legL.rotation.x = lerp(r.legL.rotation.x, 0.35, k);
        r.legR.rotation.x = lerp(r.legR.rotation.x, -0.25, k);
        r.armL.rotation.x = lerp(r.armL.rotation.x, 0, k);
        r.armR.rotation.x = lerp(r.armR.rotation.x, 0, k);
        r.armL.rotation.z = lerp(r.armL.rotation.z, -1.2, k);
        r.armR.rotation.z = lerp(r.armR.rotation.z, 1.2, k);
        bob = Math.sin(this.time * 4) * 0.08;
      } else if (sliding) {
        lean = 1.2;
        r.legL.rotation.x = lerp(r.legL.rotation.x, 0.15, k);
        r.legR.rotation.x = lerp(r.legR.rotation.x, -0.1, k);
        r.armL.rotation.x = lerp(r.armL.rotation.x, -2.5, k);
        r.armR.rotation.x = lerp(r.armR.rotation.x, -2.5, k);
        r.armL.rotation.z = lerp(r.armL.rotation.z, 0, k);
        r.armR.rotation.z = lerp(r.armR.rotation.z, 0, k);
      } else if (!this.grounded) {
        r.legL.rotation.x = lerp(r.legL.rotation.x, -1.0, k);
        r.legR.rotation.x = lerp(r.legR.rotation.x, 0.5, k);
        r.armL.rotation.x = lerp(r.armL.rotation.x, -2.6, k);
        r.armR.rotation.x = lerp(r.armR.rotation.x, -2.3, k);
        r.armL.rotation.z = lerp(r.armL.rotation.z, -0.2, k);
        r.armR.rotation.z = lerp(r.armR.rotation.z, 0.2, k);
      } else {
        r.legL.rotation.x = s * 1.05;
        r.legR.rotation.x = -s * 1.05;
        r.armL.rotation.x = -s * 0.95;
        r.armR.rotation.x = s * 0.95;
        r.armL.rotation.z = lerp(r.armL.rotation.z, -0.12, k);
        r.armR.rotation.z = lerp(r.armR.rotation.z, 0.12, k);
        r.body.rotation.y = s * 0.12;
        r.head.rotation.y = -s * 0.08;
        bob = Math.abs(Math.cos(this.runPhase)) * 0.09;
      }
      r.body.rotation.x = lerp(r.body.rotation.x, sliding ? lean : -lean * 0.5, Math.min(1, dt * 16));
      r.body.rotation.z = lerp(r.body.rotation.z, (this.px - tx) * 0.22, k);
      r.body.position.y = bob;
      r.body.position.z = 0;
      r.body.visible = this.invuln > 0 && this.fan <= 0 ? Math.floor(this.time * 16) % 2 === 0 : true;
    }

    r.root.position.set(this.px, this.py, 0);
    r.shield.visible = this.shield;
    r.shield.rotation.y += dt * 0.8;
    r.swirl.visible = this.fan > 0;
    if (this.fan > 0) {
      r.swirl.rotation.y += dt * 9;
      const pulse = 1 + Math.sin(this.time * 12) * 0.06;
      r.swirl.scale.set(pulse, 1, pulse);
    }
    r.magnetRing.visible = this.magnet > 0;
    if (this.magnet > 0) {
      const p = 1 + ((this.time * 1.5) % 1) * 0.8;
      r.magnetRing.scale.set(p, p, p);
      (r.magnetRing.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - ((this.time * 1.5) % 1));
    }
    r.shadow.position.set(this.px, 0.03, 0);
    const sh = Math.max(0.35, 1 - this.py * 0.22);
    r.shadow.scale.set(sh, 1, sh);
  }

  // ============================================================ world
  private updateWorld(move: number) {
    for (const s of this.segments) {
      s.z += move;
      if (s.z > SEG_LEN / 2 + 10) s.z -= SPAN;
      s.group.position.z = s.z;
    }
    for (const p of this.props) {
      p.z += move;
      if (p.z > 24) {
        p.z -= SPAN;
        this.placeProp(p);
      }
      p.obj.position.z = p.z;
    }
  }

  private rowGap() {
    const d = this.mode === 'preview' ? 250 : this.distance;
    const diff = Math.min(1, d / 1500);
    return (24 - diff * 8 + Math.random() * 7) * Math.max(1, this.speed / 22);
  }

  private updateSpawner(move: number) {
    this.nextRow -= move;
    while (this.nextRow <= 0) {
      this.spawnRow(SPAWN_Z - this.nextRow);
      this.nextRow += this.rowGap();
    }
  }

  private pickObstacle(diff: number): ObstacleType {
    const r = Math.random();
    let kind: ObstacleKind;
    if (this.distance < 80 && this.mode === 'playing') kind = r < 0.6 ? 'low' : 'full';
    else kind = r < 0.38 ? 'low' : r < 0.38 + 0.22 + diff * 0.08 ? 'high' : 'full';
    const list = OBSTACLES_BY_KIND[kind];
    return list[Math.floor(Math.random() * list.length)];
  }

  private spawnRow(z: number) {
    const d = this.mode === 'preview' ? 250 : this.distance;
    const diff = Math.min(1, d / 1500);
    const lanes = shuffle([0, 1, 2]);
    const count = Math.random() < 0.3 + diff * 0.4 ? 2 : 1;
    const blocked = lanes.slice(0, count);
    const free = lanes.slice(count);

    for (const lane of blocked) {
      const type = this.pickObstacle(diff);
      this.spawnObstacle(type, lane, z);
      const kind = OBSTACLE_INFO[type].kind;
      if (kind === 'low' && Math.random() < 0.45) this.spawnArc(lane, z);
      else if (kind === 'high' && Math.random() < 0.35) this.spawnTrail(lane, z, 3, 0.45, 'bulb');
    }

    const fl = free[Math.floor(Math.random() * free.length)];
    const r = Math.random();
    const powerChance = d < 120 ? 0.04 : 0.075;
    if (r < powerChance) {
      const kinds: PowerKind[] = ['fan', 'shield', 'magnet'];
      this.spawnPower(kinds[Math.floor(Math.random() * kinds.length)], fl, z);
    } else if (r < powerChance + 0.022 && d > 60) {
      this.spawnPower('mystery', fl, z);
    } else if (Math.random() < 0.72) {
      const kind: CollectKind = Math.random() < 0.22 ? 'switch' : 'bulb';
      this.spawnTrail(fl, z, 5 + Math.floor(Math.random() * 2), 0.8, kind);
    }
  }

  private spawnObstacle(type: ObstacleType, lane: number, z: number) {
    const o = this.obstacles.find((x) => !x.active && x.type === type) ?? this.createObstacle(type);
    o.active = true;
    o.hit = false;
    o.lane = lane;
    o.z = z;
    o.obj.position.set(LANES[lane], 0, z);
    o.obj.visible = true;
    o.obj.traverse((c) => (c.visible = true));
  }

  private spawnTrail(lane: number, z: number, n: number, y: number, kind: CollectKind) {
    for (let i = 0; i < n; i++) {
      const k: CollectKind = Math.random() < 0.08 ? 'bolt' : kind;
      this.spawnCollectible(k, lane, z + (i - (n - 1) / 2) * 2.6, y);
    }
  }

  private spawnArc(lane: number, z: number) {
    for (let i = 0; i < 5; i++) {
      const off = (i - 2) * 2;
      const y = 0.75 + 1.25 * (1 - (off / 5) ** 2);
      this.spawnCollectible(i === 2 && Math.random() < 0.4 ? 'bolt' : 'bulb', lane, z + off, y);
    }
  }

  private spawnCollectible(kind: CollectKind, lane: number, z: number, y: number) {
    const c = this.collectibles.find((x) => !x.active && x.kind === kind) ?? this.createCollectible(kind);
    c.active = true;
    c.magnet = false;
    c.x = LANES[lane];
    c.y = y;
    c.z = z;
    c.phase = Math.random() * Math.PI * 2;
    c.obj.position.set(c.x, c.y, c.z);
    c.obj.visible = true;
  }

  private spawnPower(kind: PowerKind, lane: number, z: number) {
    const p = this.powers.find((x) => !x.active && x.kind === kind) ?? this.createPower(kind);
    p.active = true;
    p.lane = lane;
    p.z = z;
    p.phase = Math.random() * 6;
    p.obj.position.set(LANES[lane], 1.2, z);
    p.obj.visible = true;
  }

  // ============================================================ entities
  private updateObstacles(move: number) {
    const blink = Math.sin(this.time * 10) > 0;
    for (const o of this.obstacles) {
      if (!o.active) continue;
      o.z += move;
      o.obj.position.z = o.z;
      if (o.z > DESPAWN_Z) {
        o.active = false;
        o.obj.visible = false;
        continue;
      }
      for (const s of o.sparks) {
        s.visible = Math.random() < 0.4;
        if (s.visible) s.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      }
      if (o.lamp) o.lamp.visible = blink;
      if (this.mode === 'playing' && !o.hit) this.checkHit(o);
    }
  }

  private checkHit(o: Obstacle) {
    const info = OBSTACLE_INFO[o.type];
    if (Math.abs(o.z) > info.hd + PLAYER_HD - 0.08) return;
    const ox = LANES[o.lane];
    const dx = Math.abs(this.px - ox);
    if (dx > info.hw + PLAYER_HW - 0.12) return;
    const h = this.slideT > 0 ? SLIDE_H : STAND_H;
    if (this.py >= info.ymax - 0.12 || this.py + h <= info.ymin + 0.1) return;
    if (this.fan > 0 || this.invuln > 0) return;

    // Forgiving lateral contact: only clipped while leaving a lane -> ignore.
    if (o.lane !== this.lane && dx > 0.7) {
      o.hit = true;
      return;
    }
    // Side-swiping into a blocked lane -> bounce back instead of crashing.
    if (o.lane === this.lane && this.fromLane !== this.lane && dx > 0.7) {
      o.hit = true;
      const back = this.fromLane;
      this.fromLane = this.lane;
      this.lane = back;
      this.shake = 0.25;
      audio.bump();
      return;
    }

    if (this.shield) {
      this.shield = false;
      this.invuln = 1.6;
      o.hit = true;
      o.active = false;
      o.obj.visible = false;
      this.tmpV.set(ox, 1, o.z);
      this.burst(this.tmpV, 'shield', 16, 7);
      this.burst(this.tmpV, 'debris', 10, 6);
      this.shake = 0.35;
      audio.shieldBreak();
      this.cb.onPowerup?.('shieldBreak');
      return;
    }
    this.crash();
  }

  private crash() {
    this.mode = 'crashing';
    this.crashT = 0;
    this.shake = 0.6;
    this.vy = 5;
    this.grounded = false;
    this.slideT = 0;
    this.fan = 0;
    this.magnet = 0;
    audio.stopHum();
    audio.crash();
    this.tmpV.set(this.px, 1, -0.4);
    this.burst(this.tmpV, 'debris', 14, 6);
    this.emitHud();
  }

  private updateCollectibles(move: number, dt: number) {
    const pull = this.magnet > 0 || this.fan > 0;
    const playing = this.mode === 'playing';
    const targetY = this.py + 1.0;
    for (const c of this.collectibles) {
      if (!c.active) continue;
      if (c.magnet) {
        const k = Math.min(1, dt * 11);
        c.x += (this.px - c.x) * k;
        c.y += (targetY - c.y) * k;
        c.z += (0 - c.z) * k + move * 0.15;
      } else {
        c.z += move;
        if (pull && playing && c.z > -22 && c.z < 1.5) c.magnet = true;
      }
      if (c.z > DESPAWN_Z) {
        c.active = false;
        c.obj.visible = false;
        continue;
      }
      c.obj.position.set(c.x, c.y + Math.sin(this.time * 3 + c.phase) * 0.08, c.z);
      c.obj.rotation.y += dt * 3;

      if (this.mode === 'crashing' || this.mode === 'over') continue;
      const dz = Math.abs(c.z);
      const dx = Math.abs(c.x - this.px);
      const inY = c.y > this.py - 0.4 && c.y < this.py + 2.1;
      if ((dz < 0.9 && dx < 0.8 && inY) || (c.magnet && dz < 0.6 && dx < 0.6)) this.collect(c);
    }
  }

  private collect(c: Collectible) {
    c.active = false;
    c.obj.visible = false;
    this.burst(c.obj.position, c.kind === 'bulb' ? 'warm' : 'green', 5, 3.5);
    if (this.mode !== 'playing') return;
    this.leds += 1;
    this.energy = Math.min(100, this.energy + (c.kind === 'bolt' ? 12 : c.kind === 'switch' ? 5 : 3));
    this.streak = this.time - this.lastCollect < 0.45 ? Math.min(this.streak + 1, 12) : 0;
    this.lastCollect = this.time;
    audio.collect(this.streak, c.kind);
    if (this.energy >= 100 && this.fan <= 0 && !this.inTunnel) {
      this.energy = 0;
      this.activateFan(true);
    }
  }

  private activateFan(fromEnergy: boolean) {
    this.fan = FAN_TIME;
    this.slideT = 0;
    audio.powerup();
    audio.startHum();
    this.cb.onPowerup?.(fromEnergy ? 'boost' : 'fan');
  }

  private updatePowers(move: number, dt: number) {
    for (const p of this.powers) {
      if (!p.active) continue;
      p.z += move;
      if (p.z > DESPAWN_Z) {
        p.active = false;
        p.obj.visible = false;
        continue;
      }
      p.phase += dt;
      p.obj.position.set(LANES[p.lane], 1.2 + Math.sin(p.phase * 3) * 0.15, p.z);
      if (p.kind === 'fan') {
        if (p.spin) p.spin.rotation.z += dt * 14;
        p.obj.rotation.y = Math.sin(p.phase) * 0.4;
      } else if (p.kind === 'mystery') {
        if (p.spin) p.spin.rotation.set(p.phase * 0.7, p.phase * 1.6, 0);
      } else p.obj.rotation.y += dt * 2.2;

      if (this.mode !== 'playing') continue;
      if (Math.abs(p.z) < 1.0 && Math.abs(LANES[p.lane] - this.px) < 0.95) {
        p.active = false;
        p.obj.visible = false;
        this.activatePower(p.kind, p.obj.position);
      }
    }
  }

  private activatePower(kind: PowerKind, pos: THREE.Vector3) {
    switch (kind) {
      case 'fan':
        this.activateFan(false);
        this.burst(pos, 'green', 14, 5);
        break;
      case 'shield':
        this.shield = true;
        audio.powerup();
        this.burst(pos, 'shield', 14, 5);
        this.cb.onPowerup?.('shield');
        break;
      case 'magnet':
        this.magnet = MAGNET_TIME;
        audio.powerup();
        this.burst(pos, 'warm', 14, 5);
        this.cb.onPowerup?.('magnet');
        break;
      case 'mystery': {
        const prod = pickProduct();
        this.products.push(prod);
        audio.mystery();
        this.burst(pos, 'gold', 24, 6);
        this.cb.onProduct?.(prod);
        break;
      }
    }
  }

  private burst(pos: THREE.Vector3, color: ParticleColor, n: number, power: number) {
    const mat = this.assets.particleMaterial(color);
    for (let i = 0; i < n; i++) {
      const p = this.particles.find((x) => !x.active);
      if (!p) return;
      p.active = true;
      p.mesh.material = mat;
      p.mesh.visible = true;
      p.mesh.position.copy(pos);
      p.vel.set(rand(-1, 1), rand(0.2, 1.3), rand(-1, 1)).normalize().multiplyScalar(power * rand(0.5, 1));
      p.max = p.life = rand(0.35, 0.7);
    }
  }

  private updateParticles(dt: number) {
    const move = this.speed * dt * 0.6;
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 9 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.position.z += move;
      p.mesh.scale.setScalar(Math.max(0.05, p.life / p.max) * 1.4);
      p.mesh.rotation.x += dt * 8;
      p.mesh.rotation.y += dt * 6;
    }
  }

  // ============================================================ environment
  private applyEnvironment(dt = 0) {
    const target = this.inTunnel ? 1 : 0;
    if (dt === 0) this.tunnelF = target;
    else {
      const step = dt / 1.3;
      this.tunnelF = this.tunnelF < target ? Math.min(target, this.tunnelF + step) : Math.max(target, this.tunnelF - step);
    }
    const e = smoothstep(this.tunnelF);

    const top = this.skyMat.uniforms.top.value as THREE.Color;
    const hor = this.skyMat.uniforms.horizon.value as THREE.Color;
    top.lerpColors(DAY_TOP, NIGHT_TOP, e);
    hor.lerpColors(DAY_HORIZON, NIGHT_HORIZON, e);
    this.fog.color.copy(hor);
    this.fog.near = lerp(45, 6, e);
    this.fog.far = lerp(150, 62, e);
    (this.sunSprite.material as THREE.SpriteMaterial).opacity = 1 - e;

    this.hemi.intensity = lerp(1.9, 0.05, e);
    this.sun.intensity = lerp(2.4, 0, e);

    const energyF = this.energy / 100;
    const ledF = Math.min(1, this.leds / 120);
    const flicker = 1 + Math.sin(this.time * 31) * 0.015;
    this.headlamp.intensity = e * (3.2 + energyF * 2.5 + ledF * 1.5) * flicker;
    this.headlamp.angle = 0.42 + ledF * 0.12;
    this.tmpColor.copy(BEAM_WARM).lerp(BEAM_COOL, energyF * 0.6);
    this.headlamp.color.copy(this.tmpColor);
    this.glow.intensity = e * (0.8 + ledF * 3);
    const bm = this.beam.material as THREE.MeshBasicMaterial;
    bm.opacity = e * (0.07 + energyF * 0.05);
    bm.color.copy(this.tmpColor);
    this.beam.visible = e > 0.01;

    const wallScale = Math.max(0.001, smoothstep(Math.min(1, this.tunnelF * 1.25)));
    const roofOpen = 1 - smoothstep(Math.max(0, this.tunnelF * 1.6 - 0.6));
    for (const s of this.segments) {
      const vis = this.tunnelF > 0.001;
      s.walls.visible = vis;
      s.roofL.visible = s.roofR.visible = vis && roofOpen < 0.99;
      s.walls.scale.y = wallScale;
      s.roofL.position.x = -2.15 - roofOpen * 7;
      s.roofR.position.x = 2.15 + roofOpen * 7;
    }
    const outsideVis = e < 0.97;
    for (const p of this.props) p.obj.visible = outsideVis;
  }

  // ============================================================ camera
  private updateCamera(dt: number) {
    const k = Math.min(1, dt * 6);
    const orbit = this.mode === 'preview' ? Math.sin(this.time * 0.35) * 1.4 : 0;
    this.camX = lerp(this.camX, this.px * 0.6 + orbit, k);
    this.camY = lerp(this.camY, 4.2 + this.py * 0.55, Math.min(1, dt * 4));
    let sx = 0;
    let sy = 0;
    if (this.shake > 0) {
      const a = this.shake * 0.5;
      sx = (Math.random() - 0.5) * a;
      sy = (Math.random() - 0.5) * a;
    }
    this.camera.position.set(this.camX + sx, this.camY + sy, 7.2);
    this.camera.lookAt(this.camX * 0.55, 1.1 + this.py * 0.6, -10);
    this.sky.position.copy(this.camera.position);
  }

  private resize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Keep the three lanes in frame on tall portrait screens.
    const halfTanH = 0.47;
    let halfTanV = Math.max(Math.tan(THREE.MathUtils.degToRad(29)), halfTanH / this.camera.aspect);
    halfTanV = Math.min(halfTanV, Math.tan(THREE.MathUtils.degToRad(46)));
    this.camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfTanV));
    this.camera.updateProjectionMatrix();
  };
}
