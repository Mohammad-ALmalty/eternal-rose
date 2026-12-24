// كل دالة توزّع القطع لتكوّن شكلاً داخل صندوق يمتد تقريباً من -1 إلى 1
export type Put = (x: number, y: number, z: number, color: string, size?: number) => void;
type Rnd = () => number;
type Builder = (n: number, rnd: Rnd, put: Put) => void;

const TAU = Math.PI * 2;
const pick = <T,>(r: Rnd, list: T[]) => list[Math.floor(r() * list.length)];

const REDS = ['#ff2f5b', '#e3123f', '#ff5c7f', '#c40a35'];
const BLUSH = ['#ffd9e0', '#ffc2cf', '#fff0f0'];
const GOLD = ['#ffc65c', '#f2a93b', '#ffe0a0'];
const GREENS = ['#2f8f55', '#1f6e42', '#49ab6a'];

const heartXY = (t: number) => [
  (16 * Math.sin(t) ** 3) / 17,
  (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2) / 17,
];

const heartAt = (r: Rnd, s: number, depth: number): [number, number, number] => {
  const [hx, hy] = heartXY(r() * TAU);
  const v = r() * 2 - 1;
  const c = Math.sqrt(1 - v * v);
  return [hx * c * s, hy * c * s, v * depth * s];
};

const torusAt = (r: Rnd, R: number, tube: number): [number, number, number] => {
  const a = r() * TAU, b = r() * TAU;
  return [(R + tube * Math.cos(b)) * Math.cos(a), (R + tube * Math.cos(b)) * Math.sin(a), tube * Math.sin(b)];
};

const boxAt = (r: Rnd, w: number, h: number, d: number): [number, number, number] => {
  const p = [(r() * 2 - 1) * w, (r() * 2 - 1) * h, (r() * 2 - 1) * d];
  const areas = [h * d, w * d, w * h];
  let k = r() * (areas[0] + areas[1] + areas[2]);
  let axis = 0;
  while (axis < 2 && k > areas[axis]) k -= areas[axis++];
  p[axis] = (r() < 0.5 ? -1 : 1) * [w, h, d][axis];
  return p as [number, number, number];
};

const cylAt = (r: Rnd, R: number, y0: number, y1: number): [number, number, number] => {
  const a = r() * TAU, side = 2 * (y1 - y0);
  if (r() * (side + R) < side) return [Math.cos(a) * R, y0 + r() * (y1 - y0), Math.sin(a) * R];
  const q = Math.sqrt(r()) * R;
  return [Math.cos(a) * q, y1, Math.sin(a) * q];
};

// معادلة الوردة: u على طول لفّة البتلات (0 الخارج، 1 القلب)، و x1 من القاعدة إلى الحافة
export const rosePoint = (u: number, x1: number): [number, number, number] => {
  const th = -TAU + u * 17 * Math.PI;
  const phi = (Math.PI / 2) * Math.exp(-th / (8 * Math.PI));
  const m = ((3.6 * th) % TAU + TAU) % TAU;
  const X = 1 - 0.5 * (1.25 * (1 - m / Math.PI) ** 2 - 0.25) ** 2;
  const y = 1.95653 * x1 * x1 * (1.27689 * x1 - 1) ** 2 * Math.sin(phi);
  const rad = X * (x1 * Math.sin(phi) + y * Math.cos(phi));
  return [rad * Math.sin(th), X * (x1 * Math.cos(phi) - y * Math.sin(phi)), rad * Math.cos(th)];
};
export const ROSE_SCALE = 0.68;
export const ROSE_Y = 0.22;

const cake = (lit: boolean): Builder => (n, r, put) => {
  for (let i = 0; i < n; i++) {
    const f = i / n;
    if (f < 0.42) put(...cylAt(r, 0.82, -0.85, -0.32), pick(r, ['#ff86a2', '#ff6d8f', '#ffa3b8']));
    else if (f < 0.7) put(...cylAt(r, 0.54, -0.3, 0.16), pick(r, BLUSH));
    else if (f < 0.86) {
      const top = f > 0.8;
      const a = r() * TAU, R = top ? 0.55 : 0.83;
      const drip = Math.abs(Math.sin(a * 5)) * 0.13 * r();
      put(Math.cos(a) * R, (top ? 0.17 : -0.31) - drip, Math.sin(a) * R, top ? pick(r, REDS) : '#fff4f2', 1.1);
    } else {
      const c = i % 3, a = (c / 3) * TAU + 0.5;
      const cx = Math.cos(a) * 0.27, cz = Math.sin(a) * 0.27;
      if (f < 0.95) put(cx + (r() - 0.5) * 0.06, 0.18 + r() * 0.42, cz + (r() - 0.5) * 0.06, i % 2 ? '#ffffff' : '#ff5c7f', 0.65);
      else if (lit) {
        const h = r();
        const w = 0.09 * Math.sin(Math.PI * Math.min(1, h + 0.2));
        put(cx + (r() - 0.5) * 2 * w, 0.64 + h * 0.24, cz + (r() - 0.5) * 2 * w, 'flame', 0.75);
      } else put((r() - 0.5) * 2, 0.7 + r() * 0.5, (r() - 0.5) * 0.8, pick(r, REDS), 1.3);
    }
  }
};

const gift = (open: boolean): Builder => (n, r, put) => {
  for (let i = 0; i < n; i++) {
    const f = i / n;
    if (f < 0.46) {
      const p = boxAt(r, 0.62, 0.42, 0.62);
      const ribbon = Math.abs(p[0]) < 0.1 || Math.abs(p[2]) < 0.1;
      put(p[0], p[1] - 0.45, p[2], ribbon ? pick(r, GOLD) : pick(r, REDS));
    } else if (f < 0.68) {
      const p = boxAt(r, 0.7, 0.1, 0.7);
      const c = Math.abs(p[0]) < 0.1 || Math.abs(p[2]) < 0.1 ? pick(r, GOLD) : pick(r, ['#ff5c7f', '#ff7b98']);
      if (open) put(p[0] * 0.85 - 0.62 - p[1] * 0.6, p[1] + p[0] * 0.75 + 0.42, p[2] - 0.2, c);
      else put(p[0], p[1] + 0.07, p[2], c);
    } else if (open) {
      const h = r(), a = r() * TAU, w = 0.12 + h * 0.65;
      put(Math.cos(a) * w * r() + 0.18, -0.05 + h * 1.15, Math.sin(a) * w * r(), pick(r, [...GOLD, ...BLUSH, ...REDS]), 1.15);
    } else {
      const side = i % 2 ? 1 : -1, t = r() * TAU, w = (r() - 0.5) * 0.14;
      const lx = 0.2 + 0.2 * Math.cos(t), ly = 0.13 * Math.sin(t) + lx * 0.45;
      put(side * lx, 0.2 + ly, w, pick(r, GOLD), 0.9);
    }
  }
};

// يرسم الكلمة بالخط العربي على لوحة مخفية، ثم يوزّع القطع على حبرها. العرض يمتد من -1 إلى 1
export const WORD_FONT = '500 240px "Reem Kufi", Tajawal, sans-serif';
export const word = (text: string): Builder => (n, r, put) => {
  const c = document.createElement('canvas');
  c.width = 1400;
  c.height = 520;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.font = WORD_FONT;
  g.direction = 'rtl';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 700, 260);
  const { data } = g.getImageData(0, 0, c.width, c.height);
  const ink: number[] = [];
  let x0 = c.width, x1 = 0, y0 = c.height, y1 = 0;
  for (let y = 0; y < c.height; y += 2) {
    for (let x = 0; x < c.width; x += 2) {
      if (data[(y * c.width + x) * 4 + 3] < 140) continue;
      ink.push(x, y);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
  if (!ink.length) return;
  const k = 2 / (x1 - x0);
  for (let i = 0; i < n; i++) {
    // توزيع متساوٍ على الحبر بدل العشوائي، حتى تبقى الحروف والنقاط واضحة
    const q = Math.floor(((i + r()) / n) * (ink.length / 2)) * 2;
    put((ink[q] - (x0 + x1) / 2) * k, -(ink[q + 1] - (y0 + y1) / 2) * k, (r() - 0.5) * 0.06, pick(r, [...BLUSH, '#ffffff', '#ff9db0']), 0.4);
  }
};

export const FORMATIONS: Record<string, Builder> = {
  heart: (n, r, put) => {
    for (let i = 0; i < n; i++) {
      if (i < n * 0.93) put(...heartAt(r, 0.95, 0.5), pick(r, REDS), 1.1);
      else {
        const a = r() * TAU, R = 1.08 + r() * 0.25;
        put(Math.cos(a) * R, Math.sin(a) * 0.22 + (r() - 0.5) * 0.08, Math.sin(a) * R, pick(r, BLUSH), 0.7);
      }
    }
  },
  heartLock: (n, r, put) => {
    for (let i = 0; i < n; i++) put(...heartAt(r, 0.86, 0.5), pick(r, REDS), 1.05);
  },
  rose: (n, r, put) => {
    for (let i = 0; i < n; i++) {
      const f = i / n;
      if (f < 0.4) {
        const x1 = Math.sqrt(r());
        const [x, y, z] = rosePoint(r(), x1);
        put(x * ROSE_SCALE, y * ROSE_SCALE + ROSE_Y, z * ROSE_SCALE, pick(r, REDS), -1); // تذوب في البتلات الحقيقية
      } else if (f < 0.6) {
        const h = r(), a = r() * TAU;
        put(Math.sin(h * 2.4) * 0.1 + Math.cos(a) * 0.028, 0.2 - h * 1.35, Math.sin(a) * 0.028, pick(r, GREENS), 0.7);
      } else if (f < 0.84) {
        const s = i % 2 ? 1 : -1, l = r();
        const w = (r() * 2 - 1) * 0.17 * Math.sin(Math.PI * l ** 0.8);
        put(s * (0.08 + l * 0.55), (s > 0 ? -0.62 : -0.42) + l * 0.3 + Math.abs(w) * 0.4, w, pick(r, GREENS), 0.8);
      } else {
        const l = r(), a = l * TAU * 2.2;
        const R = 0.55 + l * 0.5;
        put(Math.cos(a) * R, -0.95 + l * 1.7, Math.sin(a) * R, pick(r, [...BLUSH, ...REDS]), 0.5 + r() * 0.6);
      }
    }
  },
  envelope: (n, r, put) => {
    const w = 0.98, h = 0.64;
    for (let i = 0; i < n; i++) {
      const f = i / n;
      if (f < 0.6) put(...boxAt(r, w, h, 0.07), pick(r, BLUSH));
      else if (f < 0.72) {
        const p = boxAt(r, w, h, 0.09);
        if (r() < 0.6) p[1] = Math.sign(p[1]) * h; else p[0] = Math.sign(p[0]) * w;
        put(...p, pick(r, ['#ff8aa4', '#ff6d8f']));
      } else if (f < 0.86) {
        const t = r() * 2 - 1;
        put(t * w, h - (1 - Math.abs(t)) * 0.72, 0.13, pick(r, ['#ff8aa4', '#ff6d8f']));
      } else {
        const p = heartAt(r, 0.25, 0.4);
        put(p[0], p[1] - 0.08, p[2] + 0.2, pick(r, REDS), 0.85);
      }
    }
  },
  camera: (n, r, put) => {
    for (let i = 0; i < n; i++) {
      const f = i / n;
      if (f < 0.5) {
        const p = boxAt(r, 0.95, 0.56, 0.28);
        put(p[0], p[1] - 0.1, p[2], p[1] > 0.22 ? pick(r, BLUSH) : pick(r, ['#ff86a2', '#ff6d8f']));
      } else if (f < 0.6) {
        const p = boxAt(r, 0.3, 0.12, 0.2);
        put(p[0], p[1] + 0.56, p[2], pick(r, BLUSH));
      } else if (f < 0.85) {
        const k = i % 3, p = torusAt(r, [0.42, 0.42, 0.3][k], 0.05);
        put(p[0], p[1] - 0.12, p[2] + [0.34, 0.46, 0.56][k], pick(r, GOLD));
      } else if (f < 0.95) {
        const p = heartAt(r, 0.2, 0.4);
        put(p[0], p[1] - 0.14, p[2] + 0.5, pick(r, REDS), 0.8);
      } else put(0.68 + (r() - 0.5) * 0.22, 0.29 + (r() - 0.5) * 0.12, 0.31, '#ffffff', 0.8);
    }
  },
  infinity: (n, r, put) => {
    for (let i = 0; i < n; i++) {
      const t = r() * TAU, a = r() * TAU, q = 1 + Math.sin(t) ** 2;
      const tube = 0.1 * Math.sqrt(0.4 + 0.6 * r());
      const mix = (Math.sin(t) + 1) / 2;
      put((Math.cos(t) / q) * 1.12 + Math.cos(a) * tube, ((Math.sin(t) * Math.cos(t)) / q) * 1.25 + Math.sin(a) * tube,
        Math.sin(t) * 0.18 + Math.sin(a + 1) * tube, mix > r() ? pick(r, REDS) : pick(r, [...GOLD, ...BLUSH]));
    }
  },
  cake: cake(true),
  cakeOut: cake(false),
  gift: gift(false),
  giftOpen: gift(true),
  smile: (n, r, put) => {
    for (let i = 0; i < n; i++) {
      const f = i / n;
      if (f < 0.5) put(...torusAt(r, 0.88, 0.07), pick(r, GOLD));
      else if (f < 0.72) {
        const s = i % 2 ? 1 : -1;
        const p = heartAt(r, 0.19, 0.5);
        put(p[0] + s * 0.34, p[1] + 0.22, p[2], pick(r, REDS), 0.85);
      } else {
        const a = Math.PI * (1.12 + r() * 0.76), b = r() * TAU;
        const R = 0.54 + 0.05 * Math.cos(b);
        put(Math.cos(a) * R, Math.sin(a) * R + 0.02, 0.05 * Math.sin(b), pick(r, GOLD));
      }
    }
  },
  moon: (n, r, put) => {
    for (let i = 0; i < n; i++) {
      if (i < n * 0.88) {
        let x = 0, y = 0, d = 0;
        do {
          x = r() * 2 - 1; y = r() * 2 - 1;
          d = Math.hypot(x - 0.42, y - 0.18) - 0.76;
        } while (x * x + y * y > 0.9 || d < 0);
        const th = Math.min(0.26, d, 0.95 - Math.hypot(x, y)) * 0.9;
        put(x, y, (r() < 0.5 ? -1 : 1) * th, pick(r, ['#ffe9bd', '#ffd98a', '#fff6e0']));
      } else {
        const s = i % 3, a = r() * TAU, k = 0.03 + 0.09 * Math.abs(Math.cos(a * 2)) ** 3;
        const q = k * Math.sqrt(r());
        put([0.42, 0.72, 0.28][s] + Math.cos(a) * q, [0.35, -0.12, -0.25][s] + Math.sin(a) * q, 0, '#ffffff', 0.6);
      }
    }
  },
  butterfly: (n, r, put) => {
    for (let i = 0; i < n; i++) {
      if (i < n * 0.9) {
        const s = i % 2 ? 1 : -1, upper = i % 5 < 3;
        const a = r() * TAU, q = Math.sqrt(r()), edge = q > 0.82;
        const L = upper ? 0.5 : 0.34, W = upper ? 0.31 : 0.24, tilt = upper ? 0.62 : -0.72;
        const ex = L + Math.cos(a) * q * L, ey = Math.sin(a) * q * W * (0.55 + ex / (2 * L) * 0.6);
        put(s * (ex * Math.cos(tilt) - ey * Math.sin(tilt) + 0.04), ex * Math.sin(tilt) + ey * Math.cos(tilt) + 0.05, 0,
          edge ? pick(r, ['#8c1f5c', '#a62a6c']) : pick(r, upper ? ['#ff6d9f', '#ff8ab5', '#ffb3cd'] : ['#ffb45c', '#ffd08a', '#ff8ab5']));
      } else if (i < n * 0.97) put((r() - 0.5) * 0.07, (r() - 0.5) * 0.8, (r() - 0.5) * 0.07, '#6b1545', 0.8);
      else {
        const l = r(), s = i % 2 ? 1 : -1;
        put(s * l * l * 0.24, 0.4 + l * 0.32, 0.02, '#a62a6c', 0.55);
      }
    }
  },
  ring: (n, r, put) => {
    for (let i = 0; i < n; i++) {
      if (i < n * 0.66) {
        const p = torusAt(r, 0.62, 0.075);
        put(p[0], p[1] - 0.3, p[2] * 1.3, pick(r, GOLD));
      } else {
        const a = (Math.floor(r() * 8) + r()) / 8 * TAU, h = r();
        const top = h > 0.62;
        const R = top ? 0.34 - (h - 0.62) * 0.35 : (h / 0.62) * 0.34;
        const fill = h > 0.96 ? Math.sqrt(r()) : 1;
        put(Math.cos(a) * R * fill, 0.36 + h * 0.52, Math.sin(a) * R * fill, pick(r, ['#ffffff', '#dff3ff', '#ffe3ec']), 0.85);
      }
    }
  },
};
