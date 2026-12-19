// kit.ts — proyección y piezas básicas para dibujar la válvula en SVG.
// Todo se calcula desde cero en cada fotograma: sin estado, sin aleatoriedad.

export type V3 = [number, number, number];
export type Cam = {az: number; el: number; z: number; c: V3};

export const COL: Record<string, V3> = {
  // bolsa de café
  bolsa: [176, 125, 78],
  bolsa2: [142, 97, 58],
  bolsa3: [204, 154, 105],
  interior: [46, 31, 22],
  cafe: [92, 54, 32],
  cafe2: [70, 40, 24],
  // válvula
  carcasa: [58, 44, 38],
  carcasa2: [40, 30, 27],
  carcasa3: [86, 69, 60],
  silicona: [246, 232, 208],
  silicona2: [222, 203, 174],
  metal: [186, 193, 200],
  metal2: [120, 129, 138],
  metal3: [218, 224, 230],
  // gases
  co2: [240, 168, 62],
  co2claro: [255, 213, 138],
  o2: [104, 170, 226],
  o2claro: [162, 210, 246],
  // entorno
  mesa: [38, 31, 27],
  sombra: [16, 13, 12],
  flecha: [255, 236, 200],
};

const D = Math.PI / 180;
const SC = 1.35;
const LIGHT = norm([-0.45, 0.62, 0.64]);

function norm(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];

const Y: V3 = [0, 1, 0];
const X: V3 = [1, 0, 0];
const Z: V3 = [0, 0, 1];

/**
 * Lienzo con proyección 3D: las piezas se añaden y `fin()` devuelve los
 * polígonos ordenados de atrás hacia adelante.
 */
export function crearLienzo(cam: Cam) {
  const polys: [number, string][] = [];
  let hi = false;
  const sa = Math.sin(cam.az), ca = Math.cos(cam.az);
  const se = Math.sin(cam.el), ce = Math.cos(cam.el);
  const R: V3 = [ca, 0, -sa];
  const U: V3 = [-sa * se, ce, -ca * se];
  const V: V3 = [sa * ce, se, ca * ce];
  const CEN = cam.c;

  const proj = (p: V3): [number, number, number] => {
    const q = sub(p, CEN);
    return [320 + cam.z * SC * dot(q, R), 250 - cam.z * SC * dot(q, U), dot(q, V)];
  };

  const shade = (c: V3, k: number) => {
    const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k + (hi ? 38 : 0))));
    return `rgb(${f(c[0])},${f(c[1])},${f(c[2])})`;
  };

  const face = (pts: V3[], n: V3, col: V3) => {
    if (dot(n, V) <= 0) return;
    const m = pts.length;
    let cx = 0, cy = 0, cz = 0;
    for (const p of pts) { cx += p[0]; cy += p[1]; cz += p[2]; }
    const k = 0.42 + 0.58 * Math.max(0, dot(n, LIGHT));
    let s = '';
    for (const p of pts) {
      const q = proj(p);
      s += q[0].toFixed(1) + ',' + q[1].toFixed(1) + ' ';
    }
    const centro: V3 = [cx / m, cy / m, cz / m];
    polys.push([dot(sub(centro, CEN), V), `<polygon points="${s.trim()}" fill="${shade(col, k)}"/>`]);
  };

  // Caja orientada: centro, tres ejes unitarios y semilongitudes.
  const box = (c: V3, ax: V3[], h: V3, col: V3) => {
    for (let k = 0; k < 3; k++) {
      const i = (k + 1) % 3, j = (k + 2) % 3;
      for (const s of [-1, 1]) {
        const fc = add(c, mul(ax[k], s * h[k]));
        const pts = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as [number, number][]).map(([a, b]) =>
          add(fc, add(mul(ax[i], a * h[i]), mul(ax[j], b * h[j]))),
        );
        face(pts, mul(ax[k], s), col);
      }
    }
  };

  const caja = (c: V3, h: V3, col: V3) => box(c, [X, Y, Z], h, col);

  // Cilindro con eje vertical (Y).
  const cylY = (cx: number, cz: number, r: number, y0: number, y1: number, col: V3, N = 24) => {
    const ring: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      ring.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]);
    }
    face(ring.map(([x, z]): V3 => [x, y1, z]), Y, col);
    face(ring.map(([x, z]): V3 => [x, y0, z]), mul(Y, -1), col);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const [ax, az] = ring[i], [bx, bz] = ring[j];
      const n = norm([(ax + bx) / 2 - cx, 0, (az + bz) / 2 - cz]);
      face([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], n, col);
    }
  };

  // Cilindro con eje Z (discos de la válvula, mirando de frente).
  const cylZ = (cx: number, cy: number, r: number, z0: number, z1: number, col: V3, N = 24) => {
    const ring: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      ring.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
    face(ring.map(([x, y]): V3 => [x, y, z1]), Z, col);
    face(ring.map(([x, y]): V3 => [x, y, z0]), mul(Z, -1), col);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const [ax, ay] = ring[i], [bx, by] = ring[j];
      const n = norm([(ax + bx) / 2 - cx, (ay + by) / 2 - cy, 0]);
      face([[ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1]], n, col);
    }
  };

  // Cilindro con eje X.
  const cylX = (cy: number, z: number, x0: number, x1: number, r: number, col: V3, N = 20) => {
    const ring: [number, number][] = [];
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2;
      ring.push([cy + r * Math.cos(a), z + r * Math.sin(a)]);
    }
    face(ring.map(([y, zz]): V3 => [x1, y, zz]), X, col);
    face(ring.map(([y, zz]): V3 => [x0, y, zz]), mul(X, -1), col);
    for (let i = 0; i < N; i++) {
      const j = (i + 1) % N;
      const [ay, az] = ring[i], [by, bz] = ring[j];
      const n = norm([0, (ay + by) / 2 - cy, (az + bz) / 2 - z]);
      face([[x0, ay, az], [x0, by, bz], [x1, by, bz], [x1, ay, az]], n, col);
    }
  };

  // Varilla entre dos puntos, con sección w × h.
  const beam = (a: V3, b: V3, w: number, h: number, col: V3) => {
    const d = sub(b, a);
    const L = Math.hypot(d[0], d[1], d[2]) || 1;
    const ax1 = mul(d, 1 / L);
    let ax2 = cross(ax1, Y);
    const l2 = Math.hypot(ax2[0], ax2[1], ax2[2]);
    ax2 = l2 < 1e-6 ? X : mul(ax2, 1 / l2);
    const ax3 = cross(ax1, ax2);
    box(mul(add(a, b), 0.5), [ax1, ax2, ax3], [L / 2, w / 2, h / 2], col);
  };

  // Esfera por anillos apilados.
  const esfera = (c: V3, r: number, col: V3, N = 12) => {
    for (let i = 0; i < N; i++) {
      const y0 = c[1] - r + (2 * r * i) / N;
      const rr = Math.sqrt(Math.max(0, r * r - Math.pow(y0 + r / N - c[1], 2)));
      if (rr < 0.01) continue;
      cylY(c[0], c[2], rr, y0, y0 + (2 * r) / N, col, 10);
    }
  };

  return {
    box, caja, cylY, cylX, cylZ, beam, esfera,
    resaltar: (v: boolean) => { hi = v; },
    fin: () => {
      polys.sort((a, b) => a[0] - b[0]);
      return polys.map((p) => p[1]).join('');
    },
  };
}

export const grados = D;
