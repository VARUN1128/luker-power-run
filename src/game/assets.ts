import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type ObstacleType = 'reel' | 'toolbox' | 'fusebox' | 'pipe' | 'sign' | 'barrier' | 'panel';
export type ObstacleKind = 'low' | 'high' | 'full';
export type CollectKind = 'bulb' | 'switch' | 'bolt';
export type PowerKind = 'fan' | 'shield' | 'magnet' | 'mystery';
export type DecoKind = 'ac' | 'solar' | 'tank' | 'lamp';

export interface ObstacleInfo {
  kind: ObstacleKind;
  /** half width (x) */
  hw: number;
  /** half depth (z) */
  hd: number;
  ymin: number;
  ymax: number;
}

/** Collision volumes (deliberately a little smaller than the visuals). */
export const OBSTACLE_INFO: Record<ObstacleType, ObstacleInfo> = {
  reel: { kind: 'low', hw: 0.8, hd: 0.42, ymin: 0, ymax: 0.9 },
  toolbox: { kind: 'low', hw: 0.72, hd: 0.4, ymin: 0, ymax: 0.82 },
  fusebox: { kind: 'low', hw: 0.7, hd: 0.36, ymin: 0, ymax: 0.9 },
  pipe: { kind: 'high', hw: 1.05, hd: 0.22, ymin: 1.22, ymax: 3.4 },
  sign: { kind: 'high', hw: 1.05, hd: 0.15, ymin: 1.25, ymax: 3.4 },
  barrier: { kind: 'full', hw: 1.0, hd: 0.3, ymin: 0, ymax: 3.2 },
  panel: { kind: 'full', hw: 0.9, hd: 0.45, ymin: 0, ymax: 3.2 },
};

export const OBSTACLES_BY_KIND: Record<ObstacleKind, ObstacleType[]> = {
  low: ['reel', 'toolbox', 'fusebox'],
  high: ['pipe', 'sign'],
  full: ['barrier', 'panel'],
};

export interface PlayerRig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  shield: THREE.Group;
  swirl: THREE.Group;
  magnetRing: THREE.Mesh;
  shadow: THREE.Mesh;
}

const PI = Math.PI;
const bx = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const merge = (list: THREE.BufferGeometry[]) => {
  const g = mergeGeometries(list, false)!;
  list.forEach((x) => x.dispose());
  return g;
};

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d')!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function stripes(ctx: CanvasRenderingContext2D, w: number, h: number, a: string, b: string, size: number) {
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = b;
  for (let i = -h; i < w + h; i += size * 2) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, 0);
    ctx.lineTo(i + size - h, h);
    ctx.lineTo(i - h, h);
    ctx.closePath();
    ctx.fill();
  }
}

function makeTextures() {
  const floor = canvasTexture(
    256,
    512,
    (c) => {
      c.fillStyle = '#e7ebf1';
      c.fillRect(0, 0, 256, 512);
      for (let i = 0; i < 2200; i++) {
        c.fillStyle = `rgba(30,41,59,${Math.random() * 0.05})`;
        c.fillRect(Math.random() * 256, Math.random() * 512, 2, 2);
      }
      c.strokeStyle = 'rgba(100,116,139,0.22)';
      c.lineWidth = 2;
      for (let y = 0; y <= 512; y += 64) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(256, y);
        c.stroke();
      }
      for (const x of [42.6, 128, 213.3]) {
        c.beginPath();
        c.moveTo(x, 0);
        c.lineTo(x, 512);
        c.stroke();
      }
      // lane dividers
      for (const x of [85.3, 170.6]) {
        c.fillStyle = 'rgba(34,197,94,0.35)';
        c.fillRect(x - 4, 0, 8, 512);
        c.fillStyle = '#ffffff';
        for (let y = 16; y < 512; y += 128) c.fillRect(x - 2.5, y, 5, 70);
      }
      // safety edges
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 7, 512);
      c.fillRect(249, 0, 7, 512);
    },
    [1, 2],
  );

  const facade = canvasTexture(128, 256, (c) => {
    c.fillStyle = '#f3f6fa';
    c.fillRect(0, 0, 128, 256);
    for (let r = 0; r < 10; r++) {
      for (let col = 0; col < 4; col++) {
        const lit = Math.random();
        c.fillStyle = lit > 0.86 ? '#ffe6a1' : lit > 0.5 ? '#9cc3e6' : '#7aa2cc';
        c.fillRect(8 + col * 30, 8 + r * 25, 22, 17);
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(8 + col * 30, 8 + r * 25, 6, 17);
      }
    }
  });

  const sign = canvasTexture(512, 176, (c) => {
    c.fillStyle = '#0f172a';
    c.fillRect(0, 0, 512, 176);
    c.strokeStyle = '#22c55e';
    c.lineWidth = 10;
    c.strokeRect(8, 8, 496, 160);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const fit = (text: string, weight: number, max: number, maxW: number) => {
      let size = max;
      do c.font = `${weight} ${size--}px Outfit, Arial, sans-serif`;
      while (c.measureText(text).width > maxW && size > 10);
    };
    c.fillStyle = '#facc15';
    fit('LOW CLEARANCE', 900, 64, 440);
    c.fillText('LOW CLEARANCE', 256, 72);
    c.fillStyle = '#39ff88';
    fit('▼ LUKER SMART ZONE ▼', 800, 34, 420);
    c.fillText('▼ LUKER SMART ZONE ▼', 256, 130);
  });

  const barrier = canvasTexture(256, 64, (c) => stripes(c, 256, 64, '#ffffff', '#ff7a1a', 26));
  const hazard = canvasTexture(128, 64, (c) => stripes(c, 128, 64, '#facc15', '#111827', 16), [2, 1]);

  const panel = canvasTexture(128, 256, (c) => {
    c.fillStyle = '#a9b4c2';
    c.fillRect(0, 0, 128, 256);
    c.strokeStyle = '#64748b';
    c.lineWidth = 4;
    c.strokeRect(8, 8, 112, 240);
    c.beginPath();
    c.moveTo(64, 8);
    c.lineTo(64, 248);
    c.stroke();
    for (let y = 180; y < 236; y += 9) {
      c.fillStyle = '#7c8797';
      c.fillRect(18, y, 36, 4);
      c.fillRect(74, y, 36, 4);
    }
    c.fillStyle = '#facc15';
    c.beginPath();
    c.moveTo(64, 40);
    c.lineTo(100, 104);
    c.lineTo(28, 104);
    c.closePath();
    c.fill();
    c.strokeStyle = '#111827';
    c.lineWidth = 4;
    c.stroke();
    c.fillStyle = '#111827';
    c.font = '900 40px Arial';
    c.textAlign = 'center';
    c.fillText('⚡', 64, 98);
    c.fillStyle = '#111827';
    c.font = '800 13px Arial';
    c.fillText('HIGH VOLTAGE', 64, 132);
  });

  const mystery = canvasTexture(128, 128, (c) => {
    const g = c.createLinearGradient(0, 0, 128, 128);
    g.addColorStop(0, '#ffe27a');
    g.addColorStop(0.5, '#ffbf1f');
    g.addColorStop(1, '#e08a00');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
    c.strokeStyle = '#fff4c2';
    c.lineWidth = 8;
    c.strokeRect(6, 6, 116, 116);
    c.font = '900 84px Outfit, Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 8;
    c.strokeStyle = '#a15c00';
    c.strokeText('?', 64, 70);
    c.fillStyle = '#ffffff';
    c.fillText('?', 64, 70);
  });

  const solar = canvasTexture(128, 96, (c) => {
    c.fillStyle = '#1d3a8a';
    c.fillRect(0, 0, 128, 96);
    c.strokeStyle = '#93c5fd';
    c.lineWidth = 2;
    for (let x = 0; x <= 128; x += 21) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, 96);
      c.stroke();
    }
    for (let y = 0; y <= 96; y += 24) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(128, y);
      c.stroke();
    }
  });

  const halo = canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

  return { floor, facade, sign, barrier, hazard, panel, mystery, solar, halo };
}

function makeMaterials(t: ReturnType<typeof makeTextures>) {
  const lam = (color: THREE.ColorRepresentation, extra: THREE.MeshLambertMaterialParameters = {}) =>
    new THREE.MeshLambertMaterial({ color, ...extra });
  const std = (color: THREE.ColorRepresentation, roughness = 0.55, metalness = 0.05) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const basic = (color: THREE.ColorRepresentation, extra: THREE.MeshBasicMaterialParameters = {}) =>
    new THREE.MeshBasicMaterial({ color, ...extra });
  const glow = (color: THREE.ColorRepresentation, opacity: number, extra: THREE.MeshBasicMaterialParameters = {}) =>
    basic(color, { transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, ...extra });
  const halo = (color: THREE.ColorRepresentation, opacity = 0.9) =>
    new THREE.SpriteMaterial({
      map: t.halo,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

  const slate = lam('#334155');
  const darkMetal = lam('#475569');
  return {
    floor: lam('#ffffff', { map: t.floor }),
    roofGround: lam('#a7b0bc'),
    curb: lam('#e2e8f0'),
    neonGreen: basic('#39ff88'),
    neonWarm: basic('#ffd166'),
    neonCool: basic('#dff3ff'),
    tunnelWall: lam('#1b2332'),
    tunnelRoof: lam('#111827'),
    slate,
    darkMetal,
    metal: lam('#a8b3c2'),
    white: lam('#f8fafc'),
    orange: lam('#ff8a1f'),
    red: lam('#e23b3b'),
    darkRed: lam('#a61e1e'),
    yellow: lam('#facc15'),
    green: lam('#22c55e'),
    hazard: lam('#ffffff', { map: t.hazard }),
    barrier: lam('#ffffff', { map: t.barrier }),
    signFront: lam('#ffffff', { map: t.sign, emissive: '#ffffff', emissiveMap: t.sign, emissiveIntensity: 0.35 }),
    panelFront: lam('#ffffff', { map: t.panel }),
    mystery: lam('#ffffff', { map: t.mystery, emissive: '#ffb300', emissiveMap: t.mystery, emissiveIntensity: 0.55 }),
    solar: lam('#ffffff', { map: t.solar }),
    lampRed: basic('#ff3b3b'),
    lampAmber: basic('#ffb020'),
    spark: basic('#fff27a'),
    bulbGlass: basic('#fffbea'),
    bulbBase: lam('#cbd5e1'),
    switchPlate: lam('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.25 }),
    switchBtn: basic('#39ff88'),
    bolt: basic('#4dff8f'),
    fanRing: basic('#39ff88'),
    shieldBody: lam('#16a34a', { emissive: '#22c55e', emissiveIntensity: 0.45 }),
    shieldInner: basic('#ecfdf5'),
    flame: basic('#ff7a1a'),
    magnetRed: lam('#ef4444', { emissive: '#ef4444', emissiveIntensity: 0.3 }),
    magnetTip: lam('#e5e7eb', { emissive: '#ffffff', emissiveIntensity: 0.2 }),
    // player (smooth organic cartoon boy)
    jacket: std('#556b5d', 0.65),
    jacketTrim: std('#f97316', 0.55),
    hoodieInner: std('#7c5840', 0.7),
    pants: std('#495e52', 0.72),
    skin: std('#f3c49b', 0.62),
    hair: std('#2b211b', 0.8),
    eyeWhite: basic('#ffffff'),
    eyeIris: basic('#3b2314'),
    goggleLens: std('#67e8f9', 0.15, 0.3),
    helmet: std('#f97316', 0.45),
    shoe: std('#7c4324', 0.65),
    shoeSole: std('#94a3b8', 0.75),
    pack: std('#8c6b53', 0.65),
    // fx
    bubble: glow('#4dffa0', 0.16),
    bubbleWire: glow('#9affc8', 0.5, { wireframe: true }),
    swirlA: glow('#7df9ff', 0.75, { side: THREE.DoubleSide }),
    swirlB: glow('#39ff88', 0.7, { side: THREE.DoubleSide }),
    magnetRing: glow('#ff5d7a', 0.8),
    shadow: basic('#000000', { transparent: true, opacity: 0.25, depthWrite: false }),
    beam: glow('#fff1c4', 0, { side: THREE.DoubleSide }),
    haloWarm: halo('#ffe7a3', 0.85),
    haloGreen: halo('#39ff88', 0.7),
    haloGold: halo('#ffc533', 0.9),
    haloRed: halo('#ff6b81', 0.6),
    haloSun: new THREE.SpriteMaterial({
      map: t.halo,
      color: '#fff3c9',
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    }),
    pWarm: basic('#fff3c4'),
    pGreen: basic('#39ff88'),
    pGold: basic('#ffcc33'),
    pShield: basic('#8affc1'),
    pDebris: basic('#ff8a1f'),
  };
}

export type ParticleColor = 'warm' | 'green' | 'gold' | 'shield' | 'debris';

const BUILDING_VARIANTS: [number, number, number, string][] = [
  [7, 32, 9, '#ffffff'],
  [9, 24, 8, '#ffeede'],
  [6, 40, 7, '#dde9ff'],
  [10, 20, 10, '#e3f7ea'],
  [8, 28, 8, '#f1f5f9'],
];

export class Assets {
  readonly tex = makeTextures();
  readonly m = makeMaterials(this.tex);
  readonly g = {
    sphere: new THREE.SphereGeometry(0.5, 16, 12),
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 18),
    box: new THREE.BoxGeometry(1, 1, 1),
    octa: new THREE.OctahedronGeometry(0.09),
    floor: new THREE.PlaneGeometry(6.9, 20).rotateX(-PI / 2),
    roofGround: merge([
      new THREE.PlaneGeometry(7.2, 20).rotateX(-PI / 2).translate(-7.05, -0.02, 0),
      new THREE.PlaneGeometry(7.2, 20).rotateX(-PI / 2).translate(7.05, -0.02, 0),
    ]),
    curbs: merge([
      bx(0.35, 0.3, 20, -3.62, 0.15, 0),
      bx(0.35, 0.3, 20, 3.62, 0.15, 0),
      bx(0.45, 0.9, 20, -10.6, 0.45, 0),
      bx(0.45, 0.9, 20, 10.6, 0.45, 0),
    ]),
    curbNeon: merge([bx(0.07, 0.05, 20, -3.46, 0.31, 0), bx(0.07, 0.05, 20, 3.46, 0.31, 0)]),
    tunnelWalls: merge([bx(0.5, 5.8, 20, -4.25, 2.9, 0), bx(0.5, 5.8, 20, 4.25, 2.9, 0)]),
    tunnelGreen: merge([bx(0.05, 0.09, 20, -3.99, 0.55, 0), bx(0.05, 0.09, 20, 3.99, 0.55, 0)]),
    tunnelWarm: merge([bx(0.05, 0.09, 20, -3.99, 3.5, 0), bx(0.05, 0.09, 20, 3.99, 3.5, 0)]),
    tunnelRibs: merge(
      [-7.5, -2.5, 2.5, 7.5].flatMap((z) => [bx(0.06, 5.3, 0.16, -3.99, 2.75, z), bx(0.06, 5.3, 0.16, 3.99, 2.75, z)]),
    ),
    roofHalf: bx(4.6, 0.35, 20),
    roofPanels: merge([-7.5, -2.5, 2.5, 7.5].map((z) => bx(1.6, 0.05, 0.5, 0, -0.2, z))),
    buildings: BUILDING_VARIANTS.map(([w, h, d]) => bx(w, h, d)),
    capsuleTorso: new THREE.CapsuleGeometry(0.29, 0.42, 4, 12),
    capsuleArm: new THREE.CapsuleGeometry(0.075, 0.38, 4, 8),
    capsuleLeg: new THREE.CapsuleGeometry(0.1, 0.42, 4, 8),
    helmet: new THREE.SphereGeometry(0.255, 16, 10, 0, PI * 2, 0, PI / 2),
    bolt: (() => {
      const s = new THREE.Shape();
      s.moveTo(0.08, 0.42);
      s.lineTo(-0.22, -0.02);
      s.lineTo(-0.02, -0.02);
      s.lineTo(-0.1, -0.42);
      s.lineTo(0.22, 0.07);
      s.lineTo(0.02, 0.07);
      s.closePath();
      return new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }).center();
    })(),
    torusFan: new THREE.TorusGeometry(0.62, 0.05, 8, 36),
    hexRing: new THREE.TorusGeometry(0.62, 0.04, 6, 6),
    magnet: new THREE.TorusGeometry(0.32, 0.11, 10, 20, PI),
    hex: new THREE.CylinderGeometry(0.5, 0.5, 0.14, 6).rotateX(PI / 2),
    hexInner: new THREE.CylinderGeometry(0.3, 0.3, 0.05, 6).rotateX(PI / 2),
    swirlA: new THREE.TorusGeometry(0.9, 0.06, 6, 40),
    swirlB: new THREE.TorusGeometry(0.62, 0.05, 6, 32),
    swirlCone: new THREE.CylinderGeometry(0.95, 0.25, 0.7, 20, 1, true),
    beam: new THREE.ConeGeometry(3.2, 20, 24, 1, true).rotateX(PI / 2).translate(0, 0, -10),
    disc: new THREE.CircleGeometry(0.55, 24).rotateX(-PI / 2),
  };

  private buildingMats = BUILDING_VARIANTS.map(([w, h, , color]) => {
    const t = this.tex.facade.clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, Math.round(w / 3)), Math.max(1, Math.round(h / 7)));
    t.needsUpdate = true;
    return new THREE.MeshLambertMaterial({ color, map: t });
  });

  mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], sx = 1, sy = 1, sz = 1, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    return m;
  }

  particleMaterial(c: ParticleColor) {
    const m = this.m;
    return { warm: m.pWarm, green: m.pGreen, gold: m.pGold, shield: m.pShield, debris: m.pDebris }[c];
  }

  skyMaterial(top: THREE.Color, horizon: THREE.Color) {
    return new THREE.ShaderMaterial({
      uniforms: { top: { value: top.clone() }, horizon: { value: horizon.clone() } },
      vertexShader: /* glsl */ `
        varying vec3 vP;
        void main() {
          vP = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 top;
        uniform vec3 horizon;
        varying vec3 vP;
        void main() {
          float h = clamp(vP.y * 1.7, 0.0, 1.0);
          gl_FragColor = vec4(mix(horizon, top, pow(h, 0.75)), 1.0);
          #include <colorspace_fragment>
        }`,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
  }

  // ---------------------------------------------------------------- track
  makeSegment() {
    const { g, m } = this;
    const group = new THREE.Group();
    group.add(new THREE.Mesh(g.floor, m.floor));
    group.add(new THREE.Mesh(g.roofGround, m.roofGround));
    group.add(new THREE.Mesh(g.curbs, m.curb));
    group.add(new THREE.Mesh(g.curbNeon, m.neonGreen));

    const walls = new THREE.Group();
    walls.add(new THREE.Mesh(g.tunnelWalls, m.tunnelWall));
    walls.add(new THREE.Mesh(g.tunnelGreen, m.neonGreen));
    walls.add(new THREE.Mesh(g.tunnelWarm, m.neonWarm));
    walls.add(new THREE.Mesh(g.tunnelRibs, m.neonCool));
    group.add(walls);

    const mkRoof = () => {
      const r = new THREE.Group();
      r.position.y = 5.75;
      r.add(new THREE.Mesh(g.roofHalf, m.tunnelRoof));
      r.add(new THREE.Mesh(g.roofPanels, m.neonCool));
      group.add(r);
      return r;
    };
    const roofL = mkRoof();
    const roofR = mkRoof();
    return { group, walls, roofL, roofR };
  }

  makeBuilding(i: number) {
    const v = i % BUILDING_VARIANTS.length;
    const [w, h] = BUILDING_VARIANTS[v];
    const mesh = new THREE.Mesh(this.g.buildings[v], this.buildingMats[v]);
    mesh.position.y = h / 2 - 16 + Math.random() * 4;
    return { obj: mesh, w };
  }

  makeDeco(kind: DecoKind) {
    const { g, m } = this;
    const grp = new THREE.Group();
    if (kind === 'ac') {
      grp.add(this.mesh(g.box, m.metal, 1.4, 0.9, 1.0, 0, 0.45, 0));
      grp.add(this.mesh(g.cyl, m.darkMetal, 0.7, 0.06, 0.7, 0, 0.93, 0));
      grp.add(this.mesh(g.box, m.darkMetal, 1.42, 0.06, 1.02, 0, 0.2, 0));
    } else if (kind === 'solar') {
      const p = this.mesh(g.box, m.solar, 2.3, 0.06, 1.3, 0, 0.85, 0);
      p.rotation.x = -0.45;
      grp.add(p);
      grp.add(this.mesh(g.box, m.metal, 0.08, 0.9, 0.08, -0.9, 0.45, 0.3));
      grp.add(this.mesh(g.box, m.metal, 0.08, 0.9, 0.08, 0.9, 0.45, 0.3));
      grp.add(this.mesh(g.box, m.metal, 0.08, 0.5, 0.08, -0.9, 0.25, -0.3));
      grp.add(this.mesh(g.box, m.metal, 0.08, 0.5, 0.08, 0.9, 0.25, -0.3));
    } else if (kind === 'tank') {
      grp.add(this.mesh(g.cyl, m.white, 1.2, 1.7, 1.2, 0, 0.85, 0));
      grp.add(this.mesh(g.cyl, m.green, 1.22, 0.16, 1.22, 0, 1.15, 0));
      grp.add(this.mesh(g.sphere, m.white, 1.2, 0.4, 1.2, 0, 1.7, 0));
      grp.add(this.mesh(g.cyl, m.metal, 0.1, 0.8, 0.1, 0.5, 0.4, 0.5));
    } else {
      grp.add(this.mesh(g.cyl, m.slate, 0.12, 3.4, 0.12, 0, 1.7, 0));
      grp.add(this.mesh(g.box, m.slate, 0.9, 0.08, 0.08, 0.42, 3.38, 0));
      grp.add(this.mesh(g.box, m.neonWarm, 0.46, 0.08, 0.22, 0.75, 3.32, 0));
      grp.add(this.mesh(g.cyl, m.slate, 0.35, 0.12, 0.35, 0, 0.06, 0));
    }
    return grp;
  }

  // ------------------------------------------------------------ obstacles
  makeObstacle(type: ObstacleType) {
    const { g, m } = this;
    const grp = new THREE.Group();
    const sparks: THREE.Object3D[] = [];
    let lamp: THREE.Object3D | null = null;

    switch (type) {
      case 'reel': {
        for (const sx of [-0.72, 0.72]) {
          const d = this.mesh(g.cyl, m.orange, 0.95, 0.1, 0.95, sx, 0.47, 0);
          d.rotation.z = PI / 2;
          grp.add(d);
        }
        const wrap = this.mesh(g.cyl, m.slate, 0.72, 1.34, 0.72, 0, 0.47, 0);
        wrap.rotation.z = PI / 2;
        grp.add(wrap);
        const core = this.mesh(g.cyl, m.metal, 0.22, 1.7, 0.22, 0, 0.47, 0);
        core.rotation.z = PI / 2;
        grp.add(core);
        // tangled loose cable on the floor
        for (let i = 0; i < 3; i++) {
          const t = new THREE.Mesh(new THREE.TorusGeometry(0.28 + i * 0.07, 0.035, 6, 18), m.slate);
          t.rotation.x = PI / 2 + (Math.random() - 0.5) * 0.6;
          t.position.set(-0.3 + i * 0.35, 0.05, 0.55);
          grp.add(t);
        }
        break;
      }
      case 'toolbox': {
        grp.add(this.mesh(g.box, m.red, 1.5, 0.62, 0.75, 0, 0.31, 0));
        grp.add(this.mesh(g.box, m.darkRed, 1.54, 0.1, 0.79, 0, 0.62, 0));
        grp.add(this.mesh(g.box, m.darkMetal, 0.7, 0.07, 0.08, 0, 0.8, 0));
        grp.add(this.mesh(g.box, m.darkMetal, 0.07, 0.16, 0.08, -0.33, 0.72, 0));
        grp.add(this.mesh(g.box, m.darkMetal, 0.07, 0.16, 0.08, 0.33, 0.72, 0));
        grp.add(this.mesh(g.box, m.yellow, 0.14, 0.12, 0.05, -0.45, 0.5, 0.4));
        grp.add(this.mesh(g.box, m.yellow, 0.14, 0.12, 0.05, 0.45, 0.5, 0.4));
        grp.add(this.mesh(g.box, m.darkRed, 1.3, 0.05, 0.02, 0, 0.3, 0.385));
        break;
      }
      case 'fusebox': {
        grp.add(this.mesh(g.box, m.metal, 1.4, 0.82, 0.68, 0, 0.41, 0));
        grp.add(this.mesh(g.box, m.hazard, 1.42, 0.16, 0.7, 0, 0.12, 0));
        grp.add(this.mesh(g.box, m.darkMetal, 1.0, 0.45, 0.03, 0, 0.5, 0.35));
        grp.add(this.mesh(g.box, m.lampRed, 0.08, 0.08, 0.03, 0.4, 0.68, 0.36));
        for (let i = 0; i < 5; i++) {
          const s = this.mesh(g.octa, m.spark, 1.4, 1.4, 1.4, (Math.random() - 0.5) * 1.1, 0.88 + Math.random() * 0.15, 0.2);
          sparks.push(s);
          grp.add(s);
        }
        break;
      }
      case 'pipe': {
        const p = this.mesh(g.cyl, m.hazard, 0.42, 2.5, 0.42, 0, 1.5, 0);
        p.rotation.z = PI / 2;
        grp.add(p);
        const p2 = this.mesh(g.cyl, m.green, 0.22, 2.5, 0.22, 0, 1.92, 0);
        p2.rotation.z = PI / 2;
        grp.add(p2);
        grp.add(this.mesh(g.cyl, m.slate, 0.14, 2.3, 0.14, -1.12, 1.15, 0));
        grp.add(this.mesh(g.cyl, m.slate, 0.14, 2.3, 0.14, 1.12, 1.15, 0));
        for (const x of [-0.6, 0.6]) {
          const d = this.mesh(g.octa, m.spark, 0.6, 0.6, 0.6, x, 1.27, 0);
          sparks.push(d);
          grp.add(d);
        }
        break;
      }
      case 'sign': {
        const mats = [m.slate, m.slate, m.slate, m.slate, m.signFront, m.slate];
        grp.add(this.mesh(g.box, mats, 2.3, 0.78, 0.1, 0, 1.7, 0));
        grp.add(this.mesh(g.box, m.neonGreen, 2.34, 0.05, 0.12, 0, 1.3, 0));
        grp.add(this.mesh(g.cyl, m.slate, 0.12, 2.4, 0.12, -1.13, 1.2, 0));
        grp.add(this.mesh(g.cyl, m.slate, 0.12, 2.4, 0.12, 1.13, 1.2, 0));
        break;
      }
      case 'barrier': {
        for (const y of [0.45, 1.05, 1.65, 2.25]) grp.add(this.mesh(g.box, m.barrier, 2.05, 0.42, 0.12, 0, y, 0));
        for (const x of [-0.95, 0.95]) {
          grp.add(this.mesh(g.box, m.white, 0.12, 2.6, 0.5, x, 1.3, -0.1));
          grp.add(this.mesh(g.box, m.slate, 0.3, 0.12, 0.7, x, 0.06, -0.1));
        }
        const l = this.mesh(g.sphere, m.lampAmber, 0.26, 0.26, 0.26, 0.7, 2.66, 0);
        grp.add(l);
        lamp = l;
        grp.add(this.mesh(g.sphere, m.lampAmber, 0.26, 0.26, 0.26, -0.7, 2.66, 0));
        break;
      }
      case 'panel': {
        const mats = [m.darkMetal, m.darkMetal, m.darkMetal, m.darkMetal, m.panelFront, m.darkMetal];
        grp.add(this.mesh(g.box, mats, 1.75, 3.0, 0.85, 0, 1.5, 0));
        grp.add(this.mesh(g.box, m.slate, 1.85, 0.12, 0.95, 0, 3.05, 0));
        grp.add(this.mesh(g.box, m.neonGreen, 0.12, 0.12, 0.03, -0.55, 2.7, 0.44));
        const r = this.mesh(g.box, m.lampRed, 0.12, 0.12, 0.03, -0.35, 2.7, 0.44);
        grp.add(r);
        lamp = r;
        grp.add(this.mesh(g.box, m.slate, 1.85, 0.12, 0.95, 0, 0.06, 0));
        break;
      }
    }
    return { obj: grp, sparks, lamp };
  }

  // ---------------------------------------------------------- collectibles
  makeCollectible(kind: CollectKind) {
    const { g, m } = this;
    const grp = new THREE.Group();
    if (kind === 'bulb') {
      grp.add(this.mesh(g.sphere, m.bulbGlass, 0.44, 0.48, 0.44, 0, 0.06, 0));
      grp.add(this.mesh(g.cyl, m.bulbBase, 0.2, 0.16, 0.2, 0, -0.2, 0));
      grp.add(this.mesh(g.cyl, m.metal, 0.17, 0.12, 0.17, 0, -0.3, 0));
      const h = new THREE.Sprite(m.haloWarm);
      h.scale.setScalar(1.25);
      h.position.y = 0.05;
      grp.add(h);
    } else if (kind === 'switch') {
      grp.add(this.mesh(g.box, m.switchPlate, 0.55, 0.55, 0.08));
      grp.add(this.mesh(g.box, m.switchBtn, 0.26, 0.34, 0.05, 0, 0, 0.06));
      grp.add(this.mesh(g.sphere, m.neonWarm, 0.06, 0.06, 0.06, 0, 0.21, 0.06));
      const h = new THREE.Sprite(m.haloGreen);
      h.scale.setScalar(1.0);
      grp.add(h);
    } else {
      grp.add(new THREE.Mesh(g.bolt, m.bolt));
      const h = new THREE.Sprite(m.haloGreen);
      h.scale.setScalar(1.3);
      grp.add(h);
    }
    return grp;
  }

  makePower(kind: PowerKind) {
    const { g, m } = this;
    const grp = new THREE.Group();
    let spin: THREE.Object3D | null = null;
    if (kind === 'fan') {
      const s = new THREE.Group();
      const hub = this.mesh(g.cyl, m.white, 0.26, 0.14, 0.26);
      hub.rotation.x = PI / 2;
      s.add(hub);
      for (let i = 0; i < 3; i++) {
        const piv = new THREE.Group();
        piv.rotation.z = (i * PI * 2) / 3;
        const blade = this.mesh(g.box, m.white, 0.2, 0.52, 0.03, 0, 0.34, 0);
        blade.rotation.y = 0.35;
        piv.add(blade);
        s.add(piv);
      }
      grp.add(s);
      spin = s;
      grp.add(new THREE.Mesh(g.torusFan, m.fanRing));
      const h = new THREE.Sprite(m.haloGreen);
      h.scale.setScalar(2.2);
      grp.add(h);
    } else if (kind === 'shield') {
      grp.add(new THREE.Mesh(g.hex, m.shieldBody));
      grp.add(this.mesh(g.hexInner, m.shieldInner, 1, 1, 1, 0, 0, 0.06));
      const f = this.mesh(g.sphere, m.flame, 0.2, 0.32, 0.1, 0, 0.02, 0.1);
      grp.add(f);
      const r = new THREE.Mesh(g.hexRing, m.neonGreen);
      r.rotation.z = PI / 6;
      grp.add(r);
      const h = new THREE.Sprite(m.haloGreen);
      h.scale.setScalar(2.0);
      grp.add(h);
    } else if (kind === 'magnet') {
      grp.add(new THREE.Mesh(g.magnet, m.magnetRed));
      grp.add(this.mesh(g.cyl, m.magnetTip, 0.22, 0.24, 0.22, -0.32, -0.12, 0));
      grp.add(this.mesh(g.cyl, m.magnetTip, 0.22, 0.24, 0.22, 0.32, -0.12, 0));
      grp.add(this.mesh(g.sphere, m.bulbGlass, 0.22, 0.24, 0.22, 0, 0.0, 0));
      const h = new THREE.Sprite(m.haloRed);
      h.scale.setScalar(1.9);
      grp.add(h);
    } else {
      const b = this.mesh(g.box, m.mystery, 0.85, 0.85, 0.85);
      grp.add(b);
      spin = b;
      const h = new THREE.Sprite(m.haloGold);
      h.scale.setScalar(2.6);
      grp.add(h);
    }
    return { obj: grp, spin };
  }

  // --------------------------------------------------------------- player
  makePlayer(): PlayerRig {
    const { g, m } = this;
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);

    // Smooth human torso: tapered chest, waist, and hips
    body.add(this.mesh(g.sphere, m.jacket, 0.54, 0.62, 0.42, 0, 1.18, 0));
    body.add(this.mesh(g.cyl, m.jacket, 0.42, 0.46, 0.34, 0, 0.96, 0));
    body.add(this.mesh(g.sphere, m.pants, 0.48, 0.36, 0.4, 0, 0.82, 0));
    body.add(this.mesh(g.sphere, m.jacketTrim, 0.32, 0.54, 0.24, 0, 1.14, -0.11));
    // Chunky rounded orange scarf around neck
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.085, 14, 28), m.jacketTrim);
    scarf.rotation.x = PI / 2;
    scarf.position.y = 1.44;
    body.add(scarf);
    body.add(this.mesh(g.capsuleArm, m.jacketTrim, 0.95, 0.45, 0.75, 0.08, 1.32, 0.2));
    // Brown utility belt with rounded pouches
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.038, 10, 24), m.hoodieInner);
    belt.rotation.x = PI / 2;
    belt.position.y = 0.86;
    body.add(belt);
    for (const sx of [-0.21, 0.21]) {
      body.add(this.mesh(g.sphere, m.pack, 0.12, 0.14, 0.1, sx, 0.86, 0.04));
    }

    // Oversized expressive human cartoon head
    const head = new THREE.Group();
    head.position.y = 1.72;
    body.add(head);
    head.add(this.mesh(g.cyl, m.skin, 0.14, 0.18, 0.14, 0, -0.22, 0));
    head.add(this.mesh(g.sphere, m.skin, 0.56, 0.54, 0.52));
    head.add(this.mesh(g.sphere, m.skin, 0.36, 0.26, 0.34, 0, -0.12, -0.06));
    head.add(this.mesh(g.sphere, m.hair, 0.55, 0.38, 0.48, 0, 0.08, 0.05));
    for (const [x, y, rz] of [[-0.08, 0.14, 0.35], [0.06, 0.15, -0.25], [0.0, 0.16, 0.05]]) {
      const tuft = this.mesh(g.sphere, m.hair, 0.16, 0.1, 0.1, x, y, -0.22);
      tuft.rotation.z = rz;
      head.add(tuft);
    }
    for (const sx of [-0.1, 0.1]) {
      head.add(this.mesh(g.sphere, m.eyeWhite, 0.11, 0.125, 0.05, sx, -0.01, -0.235));
      head.add(this.mesh(g.sphere, m.eyeIris, 0.065, 0.075, 0.03, sx, -0.01, -0.26));
      head.add(this.mesh(g.capsuleArm, m.hair, 0.25, 0.18, 0.25, sx, 0.08, -0.245)).rotation.z = PI / 2;
    }
    head.add(this.mesh(g.sphere, m.skin, 0.075, 0.06, 0.075, 0, -0.06, -0.265));
    // Full red-and-white trucker/baseball cap (white front panel, red back/brim/button)
    head.add(this.mesh(g.helmet, m.red, 1.24, 1.15, 1.24, 0, 0.05, 0.01)); // red back/sides
    head.add(this.mesh(g.sphere, m.white, 0.56, 0.44, 0.34, 0, 0.14, -0.14)); // white front panel
    const brim = this.mesh(g.cyl, m.red, 0.58, 0.04, 0.52, 0, 0.08, -0.27);
    brim.rotation.x = 0.18;
    head.add(brim);
    head.add(this.mesh(g.sphere, m.red, 0.06, 0.04, 0.06, 0, 0.35, 0.01)); // red top button
    for (const sx of [-0.29, 0.29]) {
      head.add(this.mesh(g.sphere, m.pack, 0.14, 0.22, 0.22, sx, -0.02, 0.02));
      head.add(this.mesh(g.sphere, m.white, 0.08, 0.14, 0.14, sx * 1.08, -0.02, 0.02));
    }
    for (const sx of [-0.12, 0.12]) {
      const frame = this.mesh(g.cyl, m.pack, 0.21, 0.08, 0.21, sx, 0.22, -0.22);
      frame.rotation.x = PI / 2 - 0.25;
      head.add(frame);
      const lens = this.mesh(g.sphere, m.goggleLens, 0.15, 0.15, 0.08, sx, 0.22, -0.245);
      lens.rotation.x = -0.25;
      head.add(lens);
    }

    const mkArm = (side: number) => {
      const a = new THREE.Group();
      a.position.set(side * 0.31, 1.36, 0);
      a.add(this.mesh(g.sphere, m.jacket, 0.18, 0.18, 0.18, 0, 0, 0));
      a.add(this.mesh(g.capsuleArm, m.jacket, 1.0, 0.85, 1.0, 0, -0.2, 0));
      a.add(this.mesh(g.sphere, m.jacketTrim, 0.16, 0.11, 0.16, 0, -0.36, 0));
      a.add(this.mesh(g.sphere, m.hoodieInner, 0.14, 0.12, 0.14, 0, -0.44, 0));
      a.add(this.mesh(g.sphere, m.skin, 0.12, 0.12, 0.12, 0, -0.49, 0));
      body.add(a);
      return a;
    };
    const mkLeg = (side: number) => {
      const l = new THREE.Group();
      l.position.set(side * 0.13, 0.78, 0);
      l.add(this.mesh(g.capsuleLeg, m.pants, 1.02, 0.92, 1.02, 0, -0.26, 0));
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.022, 8, 18), m.jacketTrim);
      strap.rotation.x = PI / 2;
      strap.position.y = -0.22;
      l.add(strap);
      l.add(this.mesh(g.cyl, m.shoe, 0.22, 0.22, 0.22, 0, -0.54, 0));
      l.add(this.mesh(g.sphere, m.jacketTrim, 0.24, 0.16, 0.36, 0, -0.68, -0.05));
      l.add(this.mesh(g.cyl, m.shoeSole, 0.23, 0.06, 0.35, 0, -0.75, -0.05));
      body.add(l);
      return l;
    };

    const shield = new THREE.Group();
    shield.position.y = 0.95;
    shield.add(this.mesh(g.sphere, m.bubble, 2.2, 2.3, 2.2));
    shield.add(new THREE.Mesh(new THREE.IcosahedronGeometry(1.12, 1), m.bubbleWire));
    root.add(shield);

    const swirl = new THREE.Group();
    swirl.position.y = -0.15;
    const sA = new THREE.Mesh(g.swirlA, m.swirlA);
    sA.rotation.x = PI / 2;
    const sB = new THREE.Mesh(g.swirlB, m.swirlB);
    sB.rotation.x = PI / 2;
    sB.position.y = -0.25;
    const cone = new THREE.Mesh(g.swirlCone, m.swirlA);
    cone.position.y = -0.2;
    swirl.add(sA, sB, cone);
    root.add(swirl);

    const magnetRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 6, 32), m.magnetRing);
    magnetRing.rotation.x = PI / 2;
    magnetRing.position.y = 1.0;
    root.add(magnetRing);

    const shadow = new THREE.Mesh(g.disc, m.shadow);
    shadow.position.y = 0.03;

    return { root, body, head, armL: mkArm(-1), armR: mkArm(1), legL: mkLeg(-1), legR: mkLeg(1), shield, swirl, magnetRing, shadow };
  }
}
