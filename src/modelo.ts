// modelo.ts — la válvula de una bolsa de café como geometría 2.5D en SVG.
// Se dibuja desde cero en cada fotograma: sin estado, sin aleatoriedad.
//
// El hecho que contamos: la válvula es un dispositivo de una sola dirección.
// El CO2 que liberan los granos recién tostados empuja un diafragma de
// silicona y escapa por una rejilla; cuando la presión baja, el diafragma
// se cierra y bloquea la entrada de oxígeno.

import {Cam, COL, V3, crearLienzo} from './kit';
import {Armado} from './guion';

export type Hl = 'valvula' | 'diafragma' | 'gas' | 'oxigeno' | null;

export const VALVE_Y = 54;
const BAG_H = 42;
const Z: V3 = [0, 0, 1];
const DIAG: V3 = [0.7071, 0.7071, 0];
const DIAG2: V3 = [-0.7071, 0.7071, 0];

export function dibujo(cam: Cam, ex: Armado, hl: Hl, t: number): string {
  const L = crearLienzo(cam);

  /* ── la bolsa: se hincha cuando el gas no tiene salida ────────────────── */
  const hx = 30 + 7 * ex.infla;
  const hz = 13 + 9 * ex.infla;
  const zf = hz; // cara delantera de la bolsa

  // mesa y sombra de contacto
  L.caja([0, -2.2, 0], [82, 2.2, 56], COL.mesa);
  L.caja([0, 0.05, 0], [hx + 4, 0.05, hz + 4], COL.sombra);

  // cuerpo de la bolsa
  L.caja([0, 42, 0], [hx, BAG_H, hz], COL.bolsa);
  // pliegue superior y cierre
  L.caja([0, 86, 0], [31, 3.6, 6.5], COL.bolsa2);
  L.caja([0, 89.8, 0], [31, 0.9, 5.5], COL.bolsa3);
  // etiqueta
  L.caja([0, 22, zf + 0.4], [19, 12, 0.4], COL.bolsa3);
  L.caja([0, 28, zf + 0.35], [12, 1.3, 0.35], COL.bolsa2);
  L.caja([0, 21, zf + 0.35], [16, 0.9, 0.35], COL.bolsa2);

  /* ── la válvula: tres piezas a lo largo de Z ──────────────────────────── */
  const zb0 = zf + 0.2; // base soldada a la bolsa
  const zb1 = zb0 + 2.2;
  const zd0 = zb1 + 0.25 + 26 * ex.abre + 4.5 * ex.sale; // diafragma
  const zc0 = zb1 + 0.25 + 0.9 + 0.25 + 56 * ex.abre; // tapa
  const dzDia = 0.9;
  const dzCap = 2.8;
  const capX = 8 * ex.tapaExtra;
  const capY = VALVE_Y + 46 * ex.tapaExtra;

  // base: un aro grueso con un orificio central por donde entra el gas
  const hiV = hl === 'valvula';
  for (let k = 0; k < 26; k++) {
    const a = (k / 26) * Math.PI * 2;
    const cx = 10.5 * Math.cos(a), cy = VALVE_Y + 10.5 * Math.sin(a);
    const ax: V3[] = [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], Z];
    L.box([cx, cy, (zb0 + zb1) / 2], ax, [2.0, 5.6, (zb1 - zb0) / 2], hiV ? COL.carcasa3 : COL.carcasa);
  }
  // diafragma de silicona
  const hiD = hl === 'diafragma' || hl === 'gas';
  L.cylZ(0, VALVE_Y, 11.2, zd0, zd0 + dzDia, hiD ? COL.silicona : COL.silicona2, 26);

  // tapa: aro exterior + cubo central, con un canal de ventilación entre ambos
  const colCap = hiV ? COL.carcasa3 : COL.carcasa;
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2;
    const cx = capX + 13 * Math.cos(a), cy = capY + 13 * Math.sin(a);
    const ax: V3[] = [[Math.cos(a), Math.sin(a), 0], [-Math.sin(a), Math.cos(a), 0], Z];
    L.box([cx, cy, zc0 + dzCap / 2], ax, [1.9, 1.55, dzCap / 2], colCap);
  }
  L.cylZ(capX, capY, 7.1, zc0, zc0 + dzCap, colCap, 22);
  L.cylZ(capX, capY, 4.2, zc0 + dzCap, zc0 + dzCap + 0.25, COL.carcasa2, 20);

  /* ── el gas: CO2 que sale por el canal de ventilación ──────────────────── */
  if (ex.sale > 0.05) {
    const n = 16;
    for (let k = 0; k < n; k++) {
      const p = ((t * 0.85 + k / n) % 1 + 1) % 1;
      const z = zf - 4 + p * 62;
      // radio desde el eje: orificio de la base → borde del diafragma → rejilla
      let rr: number;
      if (z <= zb1) rr = 2.4;
      else if (z <= zd0) rr = 2.4 + ((z - zb1) / Math.max(1, zd0 - zb1)) * 10.6;
      else if (z <= zc0) rr = 13 - ((z - zd0) / Math.max(1, zc0 - zd0)) * 4.8;
      else rr = 8.2 + (z - zc0) * 0.16;

      const a = k * 2.399 + 0.4;
      const x = Math.cos(a) * rr;
      const y = VALVE_Y + Math.sin(a) * rr * 0.82 + p * 9;
      const s = 1.35 * Math.sin(Math.PI * Math.min(1, p * 1.1));
      if (s < 0.22) continue;
      L.box([x, y, z], [DIAG, DIAG2, Z], [s, s, s], k % 3 === 0 ? COL.co2claro : COL.co2);
    }
  }

  /* ── el oxígeno: entra, choca con el diafragma cerrado y rebota ────────── */
  if (ex.bloqueo > 0.05) {
    const n = 12;
    const zDia = zd0 + dzDia + 1.2;
    for (let k = 0; k < n; k++) {
      const p = ((t * 0.72 + k / n) % 1 + 1) % 1;
      const a = k * 2.399 + 0.9;
      let z: number, rr: number;
      if (p < 0.5) {
        const q = p / 0.5;
        z = zDia + 30 * (1 - q);
        rr = 9.5 - 6 * q;
      } else {
        const q = (p - 0.5) / 0.5;
        z = zDia + 26 * q;
        rr = 3.5 + 11 * q;
      }
      const x = Math.cos(a) * rr;
      const y = VALVE_Y + Math.sin(a) * rr * 0.85;
      const s = 1.15 * Math.min(1, Math.sin(Math.PI * p) * 2.4);
      if (s < 0.2) continue;
      L.box([x, y, z], [DIAG, DIAG2, Z], [s, s, s], k % 3 === 0 ? COL.o2claro : COL.o2);
    }
  }

  return L.fin();
}
