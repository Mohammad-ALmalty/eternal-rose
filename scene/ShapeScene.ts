import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { FORMATIONS, WORD_FONT, word, ROSE_SCALE, ROSE_Y, rosePoint } from './formations';
import { fx, type Cosmos } from './fx';

// لون خلفية الصفحة مع كل شكل
const MOOD: Record<string, string> = {
  heart: '#3a0719', heartLock: '#3a0719', rose: '#43091f', envelope: '#5c0f2e', camera: '#4a0f3a', infinity: '#30092b',
  cake: '#5a1232', cakeOut: '#6b1539', gift: '#3f0a2c', giftOpen: '#5e1038',
  smile: '#54122c', moon: '#21103a', butterfly: '#3b1145', ring: '#43091f',
};
// زاوية المشاهدة: [ميل للأمام، مدى التأرجح]. دوران كامل إن كان المدى 0
const VIEW: Record<string, [number, number]> = {
  rose: [0.5, 0], cake: [0.3, 0], cakeOut: [0.3, 0], gift: [0.38, 0], giftOpen: [0.3, 0.5], ring: [0.22, 0.8],
};

// توقيت التوسع الكوني بالثواني: انكماش إلى نقطة، ثم انفجار وتوسع، ثم عودة للشكل
const IMPLODE = 0.5;
const SEARCH = 18; // مدة البحث عن الحبة الذهبية
const READ = 10; // مدة بقاء الكلام بعد العثور عليها
const COSMOS = ['#ffffff', '#bfe0ff', '#7fb2ff', '#b58cff', '#ff7ad1', '#ffd98a', '#ff9d6b'];

const glowTexture = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.18, 'rgba(255,226,240,.75)');
  r.addColorStop(0.45, 'rgba(190,120,255,.2)');
  r.addColorStop(1, 'rgba(90,60,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
};

const MAX_PEARLS = 18;
const ORBIT = 1.16;

const mulberry = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const heartGeometry = () => {
  const s = new THREE.Shape();
  s.moveTo(0, -1);
  s.bezierCurveTo(-0.5, -0.55, -1.05, -0.1, -1.05, 0.4);
  s.bezierCurveTo(-1.05, 1.05, -0.25, 1.1, 0, 0.5);
  s.bezierCurveTo(0.25, 1.1, 1.05, 1.05, 1.05, 0.4);
  s.bezierCurveTo(1.05, -0.1, 0.5, -0.55, 0, -1);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, curveSegments: 5, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.16, bevelThickness: 0.2 });
  g.center();
  return g;
};

const roseGeometry = (segU: number, segV: number) => {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const deep = new THREE.Color('#4d0014'), mid = new THREE.Color('#b8052f'), tip = new THREE.Color('#f0305c');
  const c = new THREE.Color();
  // من قلب الوردة إلى الخارج، حتى تتفتح البتلات بالترتيب
  for (let i = 0; i <= segU; i++) {
    for (let j = 0; j <= segV; j++) {
      const v = j / segV;
      pos.push(...rosePoint(1 - i / segU, v));
      if (v < 0.65) c.lerpColors(deep, mid, v / 0.65);
      else c.lerpColors(mid, tip, ((v - 0.65) / 0.35) ** 2);
      col.push(c.r, c.g, c.b);
      if (i < segU && j < segV) {
        const a = i * (segV + 1) + j, b = a + segV + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

type Formation = { pos: Float32Array; col: Float32Array; size: Float32Array };

export class ShapeScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);
  private group = new THREE.Group();
  private meshes: THREE.InstancedMesh[] = [];
  private rose!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
  private drift!: THREE.InstancedMesh;
  private dummy = new THREE.Object3D();

  private n: number;
  private pos: Float32Array;
  private vel: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private seed: Float32Array;
  private cache = new Map<string, Formation>();
  private target!: Formation;

  private stages: HTMLElement[] = [];
  private active: HTMLElement | null = null;
  private shape = '';
  private bangT = -1; // أقل من صفر: لا يوجد انفجار
  private gather = 1;
  private taps = 0;
  private bangEnd = SEARCH;
  private phase: Cosmos = 'off';
  private foundAt = 0;
  private startAngle = 0;
  private gem!: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; // الحبة التي تخبئ الكلام
  private lastTap = 0;
  private cosmos!: Formation; // pos هنا: زاوية، نصف قطر، ارتفاع
  private glow!: THREE.Sprite;
  private waves: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[] = [];
  private orbit = new THREE.Group();
  private band!: THREE.Mesh;
  private pearls: { mesh: THREE.Mesh; angle: number; grow: number }[] = [];
  private pearlCount = 0;
  private orbitIn = 0;
  private offset = new THREE.Vector3();
  private at = new THREE.Vector3();
  private scale = 1;
  private bloom = 0;
  private colorTime = 0;
  private pulseV = 0;
  private pointer = new THREE.Vector2(9, 9);
  private tilt = new THREE.Vector2();
  private local = new THREE.Vector3();
  private W = 1;
  private H = 1;
  private frame = 0;
  private raf = 0;
  private gone = false;
  private last = 0;
  private time = 0;
  private calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(private canvas: HTMLCanvasElement) {
    const small = innerWidth < 768;
    this.n = small ? 1300 : 2200;
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();
    const key = new THREE.DirectionalLight('#fff1ea', 2.6);
    key.position.set(-4, 6, 6);
    const rim = new THREE.DirectionalLight('#ff4f93', 2.2);
    rim.position.set(5, -1, -4);
    this.scene.add(key, rim, this.group);
    this.camera.position.z = 10;

    const n = this.n;
    this.pos = new Float32Array(n * 3);
    this.vel = new Float32Array(n * 3);
    this.col = new Float32Array(n * 3).fill(0.4);
    this.size = new Float32Array(n);
    this.seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      this.seed[i] = Math.random();
      const a = Math.random() * Math.PI * 2, b = Math.acos(Math.random() * 2 - 1), R = 2 + Math.random() * 2.5;
      this.pos.set([Math.sin(b) * Math.cos(a) * R, Math.sin(b) * Math.sin(a) * R, Math.cos(b) * R], i * 3);
    }

    const geos: THREE.BufferGeometry[] = [
      heartGeometry(), new THREE.OctahedronGeometry(1.25), new THREE.SphereGeometry(0.85, 12, 9), new THREE.BoxGeometry(1.35, 1.35, 1.35),
    ];
    geos.forEach((g) => {
      const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.28, metalness: 0.18 }), Math.ceil(n / geos.length));
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(m.count * 3), 3);
      m.frustumCulled = false;
      this.meshes.push(m);
      this.group.add(m);
    });

    this.rose = new THREE.Mesh(
      roseGeometry(small ? 520 : 800, 22),
      new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.5, envMapIntensity: 0.7, sheen: 0.25, sheenColor: new THREE.Color('#ff6d8f'), sheenRoughness: 0.4 }),
    );
    this.rose.scale.setScalar(ROSE_SCALE);
    this.rose.position.y = ROSE_Y;
    this.group.add(this.rose);

    this.drift = new THREE.InstancedMesh(geos[0], new THREE.MeshStandardMaterial({ color: '#5c0b28', roughness: 0.8, envMapIntensity: 0.4 }), small ? 10 : 24);
    this.drift.frustumCulled = false;
    this.scene.add(this.drift);

    this.gem = new THREE.Mesh(geos[0], new THREE.MeshStandardMaterial({ color: '#ffc53d', emissive: '#ff9d00', metalness: 0.5, roughness: 0.2 }));
    this.gem.visible = false;
    this.scene.add(this.gem);
    this.buildCosmos();
    this.buildOrbit();
    this.resize();
    document.addEventListener('click', this.onClick);
    addEventListener('resize', this.resize);
    addEventListener('pointermove', this.onPointer, { passive: true });
    addEventListener('pointerout', this.onLeave);
    fx.pearls = (count) => { this.pearlCount = Math.min(count, MAX_PEARLS); };
    fx.pulse = () => { this.pulseV += 1.6; };
    // ننتظر الخط العربي قبل كتابة الكلمات بالقطع، ولا ننتظر أكثر من ثانيتين ونصف
    Promise.race([document.fonts.load(WORD_FONT, 'أهلاً بكِ يا خطيبتي'), new Promise((r) => setTimeout(r, 2500))])
      .catch(() => {})
      .then(() => {
        if (this.gone) return;
        document.documentElement.dataset.scene = 'on';
        this.raf = requestAnimationFrame(this.tick);
      });
  }

  dispose() {
    this.gone = true;
    delete document.documentElement.dataset.scene;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('click', this.onClick);
    removeEventListener('resize', this.resize);
    removeEventListener('pointermove', this.onPointer);
    removeEventListener('pointerout', this.onLeave);
    document.documentElement.style.cursor = '';
    fx.pulse = fx.pearls = () => {};
    [...this.meshes, ...this.waves, this.band, this.pearls[0].mesh, this.rose, this.drift, this.gem].forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    this.glow.material.map?.dispose();
    this.glow.material.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }

  private buildCosmos() {
    const n = this.n, r = mulberry(42), c = new THREE.Color();
    const f: Formation = { pos: new Float32Array(n * 3), col: new Float32Array(n * 3), size: new Float32Array(n) };
    for (let i = 0; i < n; i++) {
      const spiral = r() < 0.68;
      const R = spiral ? 0.04 + r() ** 0.8 * 0.96 : 0.25 + r() * 0.75;
      const noise = (r() - 0.5) * (r() + 0.25);
      const angle = spiral ? Math.floor(r() * 3) * (Math.PI * 2 / 3) + R * 4.4 + noise * 1.1 : r() * Math.PI * 2;
      // أذرع حلزونية رقيقة، وحولها نجوم متناثرة في كل الاتجاهات
      const lift = spiral ? noise * 0.16 * (1.2 - R) : (r() * 2 - 1) * 0.7;
      f.pos.set([angle, R, lift], i * 3);
      // قلب المجرة دافئ وأطرافها زرقاء وبنفسجية
      c.set(R < 0.22 ? (r() < 0.5 ? '#ffd98a' : '#ffffff') : COSMOS[Math.floor(r() * COSMOS.length)]);
      const shine = 1 + r() * 1.4;
      f.col.set([c.r * shine, c.g * shine, c.b * shine], i * 3);
      f.size[i] = 0.35 + r() ** 3 * 1.3;
    }
    this.cosmos = f;

    const light = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false };
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ ...light, map: glowTexture() }));
    this.glow.visible = false;
    this.scene.add(this.glow);
    ['#ffb3dc', '#8fb4ff'].forEach((color) => {
      const w = new THREE.Mesh(new THREE.RingGeometry(0.965, 1, 128), new THREE.MeshBasicMaterial({ ...light, color, side: THREE.DoubleSide }));
      w.visible = false;
      this.waves.push(w);
      this.scene.add(w);
    });
  }

  // خاتم ذهبي مائل حول القلب، تجلس عليه اللآلئ في الختام
  private buildOrbit() {
    this.band = new THREE.Mesh(
      new THREE.TorusGeometry(ORBIT, 0.017, 16, 160),
      new THREE.MeshStandardMaterial({ color: '#f5b655', metalness: 1, roughness: 0.18, envMapIntensity: 2.2 }),
    );
    this.band.rotation.x = Math.PI / 2;
    this.orbit.add(this.band);
    const sphere = new THREE.SphereGeometry(0.082, 32, 24);
    const nacre = new THREE.MeshPhysicalMaterial({
      color: '#fff1ec', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 0.7, iridescenceIOR: 1.5, envMapIntensity: 1.3,
    });
    for (let i = 0; i < MAX_PEARLS; i++) {
      const mesh = new THREE.Mesh(sphere, nacre);
      this.pearls.push({ mesh, angle: 0, grow: 0 });
      this.orbit.add(mesh);
    }
    this.scene.add(this.orbit);
  }

  private spinOrbit(dt: number) {
    const on = this.shape === 'heartLock' && this.bangT < 0;
    const ease = (rate: number) => (this.calm ? 1 : 1 - Math.exp(-dt * rate));
    this.orbitIn += (+on - this.orbitIn) * ease(on ? 3 : 14);
    this.orbit.visible = this.orbitIn > 0.01;
    if (!this.orbit.visible) return;
    this.orbit.position.copy(this.group.position);
    this.orbit.scale.setScalar(this.scale * this.orbitIn);
    this.orbit.rotation.set(0.34 + this.tilt.y * 0.3, this.tilt.x * 0.5, -0.2 + Math.sin(this.time * 0.6) * 0.05);
    this.pearls.forEach((p, i) => {
      const here = i < this.pearlCount;
      // الأولى تصل من أمام المشاهد، ثم تتباعد كلها بالتساوي
      const slot = Math.PI / 2 - (i / Math.max(1, this.pearlCount)) * Math.PI * 2;
      if (here && p.grow < 0.02) p.angle = slot;
      if (here) p.angle += (slot - p.angle) * ease(5);
      p.grow += (+here - p.grow) * ease(here ? 5 : 3);
      const a = p.angle + this.time * 0.45, away = 1 - p.grow;
      p.mesh.position.set(Math.cos(a) * ORBIT, -away * 0.9, Math.sin(a) * ORBIT + away * 1.6);
      p.mesh.scale.setScalar(p.grow);
      p.mesh.visible = p.grow > 0.02;
    });
  }

  private onClick = (e: MouseEvent) => {
    if (this.bangT >= 0) {
      this.taps = 0;
      if (this.phase === 'search' && this.overGem(e.clientX, e.clientY)) {
        this.foundAt = this.bangT;
        this.bangEnd = this.bangT + READ;
        this.setPhase('found');
      } else if (this.phase === 'found' && this.bangT - this.foundAt > 1.5) this.endBang();
      return;
    }
    // ثلاث ضغطات متتالية، بين كل واحدة والتي تليها أقل من 0.8 ثانية
    if (!(e.target as Element).closest?.('[data-bang]')) { this.taps = 0; return; }
    this.taps = e.timeStamp - this.lastTap < 800 ? this.taps + 1 : 1;
    this.lastTap = e.timeStamp;
    if (this.taps < 3) this.pulseV += 1.6;
    else {
      this.taps = 0;
      this.bang();
    }
  };

  private bang = () => {
    if (this.calm || !this.target || this.bangT >= 0) return;
    this.bangT = 0;
    this.bangEnd = SEARCH;
    this.startAngle = Math.random() * Math.PI * 2;
    this.setPhase('search');
    this.colorTime = 3;
    this.vel.fill(0);
    document.documentElement.style.setProperty('--mood', '#0b0526');
  };

  private setPhase(phase: Cosmos) {
    if (phase === this.phase) return;
    this.phase = phase;
    fx.onCosmos(phase);
  }

  private endBang() {
    this.bangEnd = Math.min(this.bangEnd, this.bangT + 0.5);
  }

  private overGem(x: number, y: number) {
    const p = this.gem.position.clone().project(this.camera);
    return this.gem.visible && Math.hypot(((p.x + 1) / 2) * this.W - x, ((1 - p.y) / 2) * this.H - y) < 38;
  }

  // تدور ببطء داخل حدود الشاشة دائماً، وعند العثور عليها تكبر وتقف فوق الكلام
  private spinGem(dt: number, u: number) {
    const after = this.bangT - IMPLODE, gem = this.gem;
    gem.visible = this.bangT >= 0 && after > 0;
    const hover = this.phase === 'search' && this.overGem(this.pointer.x, this.pointer.y);
    document.documentElement.style.cursor = hover ? 'pointer' : '';
    if (!gem.visible) {
      gem.position.copy(this.group.position);
      gem.scale.setScalar(0.0001);
      return;
    }
    const found = this.phase === 'found', a = this.startAngle + after * 0.16;
    const to = found
      ? new THREE.Vector3(0, this.H * 0.27 * u, 1)
      : new THREE.Vector3(Math.cos(a) * this.W * 0.34 * u, Math.sin(a) * this.H * 0.27 * u, 1);
    gem.position.lerp(to, 1 - Math.exp(-dt * 3));
    const size = Math.max(this.scale * 0.045, 13 * u) * (found ? 2.4 : 1) * (1 + Math.sin(this.time * 5) * 0.12);
    const leaving = Math.min(1, Math.max(0, (this.bangEnd - this.bangT) * 2));
    gem.scale.setScalar(gem.scale.x + (size * leaving - gem.scale.x) * (1 - Math.exp(-dt * 6)));
    gem.rotation.y = Math.sin(this.time * 1.4) * 0.6;
    gem.material.emissiveIntensity = 0.55 + Math.sin(this.time * 5) * 0.35;
  }

  private light() {
    const t = this.bangT, on = t >= 0;
    this.glow.visible = on;
    const after = t - IMPLODE;
    if (on) {
      // نقطة تتوهج، ثم ومضة، ثم قلب مجرة يخفت
      const flash = after < 0 ? (t / IMPLODE) ** 3 * 0.9 : 1.1 + 5.5 * Math.exp(-after * 4.5);
      this.glow.position.copy(this.group.position);
      this.glow.scale.setScalar(this.scale * flash);
      this.glow.material.opacity = after < 0 ? 1 : Math.min(1, Math.max(0, (this.bangEnd - t) * 1.2)) * (0.55 + 0.45 * Math.exp(-after * 2));
    }
    this.waves.forEach((w, i) => {
      const a = after - i * 0.22;
      w.visible = on && a > 0 && a < 1.8;
      if (!w.visible) return;
      w.position.copy(this.group.position);
      w.rotation.set(i ? -1.05 : 0.25, i ? 0.35 : 0, 0);
      w.scale.setScalar((1 - Math.exp(-a * 1.7)) * 8);
      w.material.opacity = (1 - a / 1.8) ** 2 * 0.8;
    });
  }

  private resize = () => {
    this.W = this.canvas.clientWidth || innerWidth;
    this.H = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(this.W, this.H, false);
    this.camera.aspect = this.W / this.H;
    this.camera.updateProjectionMatrix();
  };

  private onPointer = (e: PointerEvent) => {
    this.pointer.set(e.clientX, e.clientY);
    this.tilt.set(e.clientX / this.W - 0.5, e.clientY / this.H - 0.5);
  };
  private onLeave = (e: PointerEvent) => {
    if (!e.relatedTarget) this.pointer.set(-9999, -9999);
  };

  private kick(power: number) {
    if (this.calm || this.bangT >= 0) return;
    const { pos, vel } = this;
    for (let i = 0; i < this.n; i++) {
      const k = i * 3, s = power * (0.35 + this.seed[i]);
      const len = Math.hypot(pos[k], pos[k + 1], pos[k + 2]) + 0.2;
      vel[k] += (pos[k] / len + pos[k + 2] * 0.8) * s;
      vel[k + 1] += (pos[k + 1] / len + (Math.random() - 0.5)) * s;
      vel[k + 2] += (pos[k + 2] / len - pos[k] * 0.8) * s;
    }
  }

  private formation(name: string): Formation {
    const hit = this.cache.get(name);
    if (hit) return hit;
    const n = this.n;
    const f: Formation = { pos: new Float32Array(n * 3), col: new Float32Array(n * 3), size: new Float32Array(n) };
    const c = new THREE.Color();
    // خلط ثابت حتى تتوزع أنواع القطع على كل أجزاء الشكل
    const order = Array.from({ length: n }, (_, i) => i);
    const shuffle = mulberry(7);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(shuffle() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    let i = 0;
    const build = name.startsWith('word:') ? word(name.slice(5)) : FORMATIONS[name];
    build(n, mulberry(name.length * 97 + 3), (x, y, z, color, size = 1) => {
      if (i >= n) return;
      const p = order[i++];
      f.pos.set([x, y, z], p * 3);
      if (color === 'flame') c.setRGB(4, 1.7, 0.35);
      else c.set(color);
      f.col.set([c.r, c.g, c.b], p * 3);
      f.size[p] = size;
    });
    this.cache.set(name, f);
    return f;
  }

  private place(el: HTMLElement, out: THREE.Vector3) {
    const r = el.getBoundingClientRect();
    const u = (2 * this.camera.position.z * Math.tan((this.camera.fov * Math.PI) / 360)) / this.H;
    out.set((r.left + r.width / 2 - this.W / 2) * u, -(r.top + r.height / 2 - this.H / 2) * u, 0);
    if (el.dataset.shape!.startsWith('word:')) return Math.min(r.width * 0.45, r.height * 0.95) * u;
    return Math.min(r.width, r.height) * 0.43 * u;
  }

  private chooseStage() {
    if (this.frame % 10 === 0 || !this.active?.isConnected) this.stages = [...document.querySelectorAll<HTMLElement>('[data-shape]')];
    const dist = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      return Math.abs(r.top + r.height / 2 - this.H / 2);
    };
    let best = this.active?.isConnected ? this.active : null;
    let d = best ? dist(best) - 60 : Infinity;
    for (const el of this.stages) {
      const e = dist(el);
      if (e < d) { d = e; best = el; }
    }
    if (!best) return;
    const next = new THREE.Vector3();
    const s = this.place(best, next);
    if (best !== this.active) {
      if (this.active) this.offset.add(this.at).sub(next);
      else this.scale = s;
      this.active = best;
    }
    this.at.copy(next);
    this.scale += (s - this.scale) * (this.calm ? 1 : 0.08);
    const shape = best.dataset.shape!;
    if (shape !== this.shape && (FORMATIONS[shape] || shape.startsWith('word:'))) {
      if (this.shape) this.kick(2.4);
      this.shape = shape;
      this.target = this.formation(shape);
      if (this.bangT < 0) {
        this.colorTime = 3;
        document.documentElement.style.setProperty('--mood', MOOD[shape] ?? MOOD.heart);
      }
    }
  }

  private tick = (now: number) => {
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(0.033, (now - this.last) / 1000 || 0.016);
    this.last = now;
    this.time += this.calm ? 0 : dt;
    const t = this.time;
    if (this.bangT >= 0) {
      this.bangT += dt;
      if (this.bangT >= this.bangEnd) {
        this.bangT = -1;
        this.setPhase('off');
        this.gather = 0;
        this.colorTime = 3;
        document.documentElement.style.setProperty('--mood', MOOD[this.shape] ?? MOOD.heart);
      }
    } else this.gather = Math.min(1, this.gather + dt / 1.6);
    this.chooseStage();
    // إن نزلت إلى فصل آخر نجمع القطع فوراً
    if (this.bangT >= 0 && this.active && !this.active.matches('[data-bang]')) this.endBang();
    this.frame++;
    if (!this.target) return;

    // المجموعة تلتصق بمكانها في الصفحة، وتنتقل بنعومة عند تغيير القسم
    this.offset.multiplyScalar(this.calm ? 0 : Math.exp(-dt * 3.2));
    this.pulseV *= Math.exp(-dt * 6);
    const beat = this.shape.startsWith('heart') && !this.calm ? Math.max(0, Math.sin(t * 4.2)) ** 8 * 0.05 : 0;
    this.group.position.copy(this.at).add(this.offset);
    this.group.scale.setScalar(this.scale * (1 + beat + Math.min(0.14, this.pulseV * 0.05)));
    const banging = this.bangT >= 0;
    const [lean, swing] = banging ? [0.85, 0.12] : VIEW[this.shape] ?? (this.shape.startsWith('word:') ? [0.05, 0.2] : [0.08, 0.45]);
    const yaw = swing ? Math.sin(t * 0.7) * swing : t * 0.35;
    const full = Math.PI * 2;
    let dy = (yaw + this.tilt.x * 0.7 - this.group.rotation.y) % full;
    if (dy > Math.PI) dy -= full;
    if (dy < -Math.PI) dy += full;
    const ease = this.calm ? 1 : Math.min(1, dt * 4);
    this.group.rotation.y += dy * ease;
    this.group.rotation.x += (lean + this.tilt.y * 0.35 - this.group.rotation.x) * ease;
    this.group.updateMatrixWorld();

    // موضع المؤشر داخل إحداثيات الشكل، لتبتعد القطع عنه
    const u = (2 * 10 * Math.tan((35 * Math.PI) / 360)) / this.H;
    this.local.set((this.pointer.x - this.W / 2) * u, -(this.pointer.y - this.H / 2) * u, 0);
    this.group.worldToLocal(this.local);

    const { pos, vel, col, size, seed, dummy, target } = this;
    const roseOn = this.shape === 'rose' && !banging && this.gather > 0.6;
    const after = this.bangT - IMPLODE;
    // توسع سريع يتباطأ لكنه لا يتوقف، حتى تتجاوز الأطراف حدود الشاشة
    const reach = ((Math.hypot(this.W, this.H) * u * 0.62) / this.scale) * (1 - Math.exp(-after * 1.5) + Math.min(after, 4) * 0.05);
    const shrink = Math.exp(-dt * (2 + (Math.max(0, this.bangT) / IMPLODE) * 16));
    const swirl = Math.min(after, 4) + Math.max(0, after - 4) * 0.2; // تهدأ المجرة ليسهل البحث
    const whirl = dt * 5;
    const look = banging ? this.cosmos : target;
    this.bloom = this.calm ? +roseOn : Math.max(0, Math.min(1, this.bloom + (roseOn ? dt / 2.6 : -dt * 2.5)));
    const kinds = this.meshes.length;
    const recolor = this.colorTime > 0;
    this.colorTime -= dt;
    const flap = 0.35 + Math.sin(t * 5) * 0.55;

    for (let i = 0; i < this.n; i++) {
      const k = i * 3, s = seed[i];
      const tx = target.pos[k], ty = target.pos[k + 1];
      let tz = target.pos[k + 2];
      if (this.shape === 'butterfly') tz += Math.abs(tx) * flap;
      if (banging && after < 0) {
        const x = pos[k], z = pos[k + 2];
        pos[k] = (x + z * whirl) * shrink;
        pos[k + 1] *= shrink;
        pos[k + 2] = (z - x * whirl) * shrink;
      } else if (banging) {
        const c = this.cosmos.pos, R = c[k + 1];
        // الداخل يدور أسرع من الأطراف كما في المجرات
        const a = c[k] - (swirl * 0.5) / (0.3 + R);
        pos[k] = Math.cos(a) * R * reach;
        pos[k + 1] = c[k + 2] * reach;
        pos[k + 2] = Math.sin(a) * R * reach;
      } else if (this.calm) {
        pos[k] = tx; pos[k + 1] = ty; pos[k + 2] = tz;
      } else {
        const stiff = (9 + s * 22) * (0.12 + 0.88 * this.gather * this.gather), damp = Math.exp(-dt * (4.2 + s * 2.6));
        const bob = Math.sin(t * 1.6 + s * 40) * 0.012;
        const dx = pos[k] - this.local.x, dyy = pos[k + 1] - this.local.y, dz = pos[k + 2] - this.local.z;
        const d2 = dx * dx + dyy * dyy + dz * dz * 0.35;
        const push = d2 < 0.12 ? (0.12 - d2) * 160 : 0;
        vel[k] = (vel[k] + ((tx - pos[k]) * stiff + dx * push) * dt) * damp;
        vel[k + 1] = (vel[k + 1] + ((ty + bob - pos[k + 1]) * stiff + dyy * push) * dt) * damp;
        vel[k + 2] = (vel[k + 2] + ((tz - pos[k + 2]) * stiff + dz * push) * dt) * damp;
        pos[k] += vel[k] * dt; pos[k + 1] += vel[k + 1] * dt; pos[k + 2] += vel[k + 2] * dt;
      }
      let want = look.size[i];
      if (want < 0) want = Math.max(0, 1 - this.bloom * 1.6);
      size[i] += (want - size[i]) * (this.calm ? 1 : Math.min(1, dt * 5));

      const mesh = this.meshes[i % kinds], slot = (i / kinds) | 0;
      dummy.position.set(pos[k], pos[k + 1], pos[k + 2]);
      const spin = t * (0.3 + s * 0.9) + s * 50;
      dummy.rotation.set(spin * 0.7, spin, s * 6);
      dummy.scale.setScalar(size[i] * (0.026 + s * 0.016) * (this.n < 2000 ? 1.22 : 1));
      dummy.updateMatrix();
      mesh.setMatrixAt(slot, dummy.matrix);
      if (recolor) {
        const e = this.calm ? 1 : Math.min(1, dt * 4);
        const out = mesh.instanceColor!.array as Float32Array;
        for (let q = 0; q < 3; q++) {
          col[k + q] += (look.col[k + q] - col[k + q]) * e;
          out[slot * 3 + q] = col[k + q];
        }
      }
    }
    this.meshes.forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
      if (recolor) m.instanceColor!.needsUpdate = true;
    });

    const grow = this.bloom * this.bloom * (3 - 2 * this.bloom);
    this.rose.visible = grow > 0.01;
    const step = 22 * 6;
    this.rose.geometry.setDrawRange(0, Math.floor((this.rose.geometry.index!.count / step) * grow) * step);
    this.rose.scale.setScalar(ROSE_SCALE * (0.75 + 0.25 * grow));

    this.light();
    this.spinGem(dt, u);
    this.spinOrbit(dt);

    // قلوب بعيدة تتساقط ببطء في الخلفية
    for (let i = 0; i < this.drift.count; i++) {
      const a = (i * 0.7549) % 1, b = (i * 0.5698 + 0.3) % 1;
      const fall = (b + t * (0.012 + a * 0.014)) % 1;
      dummy.position.set((a - 0.5) * 11 * Math.max(1, this.camera.aspect) + Math.sin(t * 0.4 + i) * 0.4, 6.5 - fall * 13, -7 - b * 4);
      dummy.rotation.set(Math.sin(t * 0.5 + i) * 0.3, Math.sin(t * 0.7 * (a + 0.4) + i * 2) * 0.7, (a - 0.5) * 0.9); // لا تظهر من حافتها أبداً
      dummy.scale.setScalar(0.09 + a * 0.12);
      dummy.updateMatrix();
      this.drift.setMatrixAt(i, dummy.matrix);
    }
    this.drift.instanceMatrix.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  };
}
