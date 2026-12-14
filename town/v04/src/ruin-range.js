// The eastern ruins pack fluted column drums, capitals and arch blocks into
// small triangles whose raw area drops them at tiers 1 and 2, leaving almost
// no vertical masonry above the plinth at stages 3 and 4. Promote those real
// structural faces into the outer tiers without modifying villages.bin.
const STRUCTURAL = 1 << 2 | 1 << 12 | 1 << 13 | 1 << 17 | 1 << 25;

export function ruinFaceTier(base, mode, area, nz, zmax, aoSum) {
 if (base === 0 || base >= 4 || mode > 30 || !(STRUCTURAL & (1 << mode))) return base;
 const side = Math.abs(nz) < .85, up = nz >= .85;
 if (base === 3) return side || up ? 4 : 3;
 if (base === 2) {
  if (side && (mode === 25 || (mode === 2 && zmax > 23 && aoSum >= 33))) return 4;
  return side || (up && mode !== 25) ? 3 : 2;
 }
 if (!side || mode === 13) return 1;
 if (mode === 25 && zmax > 24 && area >= .16) return 3;
 if ((mode === 2 || mode === 12) && zmax > 24 && area >= .24) return 3;
 return area >= (zmax > 24 ? .16 : .22) ? 2 : 1;
}

export function ruinTiers(key, faces, flags, x, y, z, a, b, c, brightness, wide) {
 if (key !== 'ruin') return null;
 const out = new Uint8Array(faces);
 let ia = 0, ib = 0, ic = 0;
 for (let j = 0; j < faces; j++) {
  let ua = a[j] | a[j + faces] << 8;
  let ub = b[j] | b[j + faces] << 8;
  let uc = c[j] | c[j + faces] << 8;
  if (wide) {
   ua |= a[j + 2 * faces] << 16 | a[j + 3 * faces] << 24;
   ub |= b[j + 2 * faces] << 16 | b[j + 3 * faces] << 24;
   uc |= c[j + 2 * faces] << 16 | c[j + 3 * faces] << 24;
  }
  ia += (ua >>> 1) ^ -(ua & 1);
  ib += (ub >>> 1) ^ -(ub & 1);
  ic += (uc >>> 1) ^ -(uc & 1);
  const f = flags[j], base = f & 7, mode = f >> 3;
  if (base === 0 || base >= 4 || mode > 30 || !(STRUCTURAL & (1 << mode))) {
   out[j] = base;
   continue;
  }
  const ax = x[ia], ay = y[ia], az = z[ia];
  const ux = x[ib] - ax, uy = y[ib] - ay, uz = z[ib] - az;
  const vx = x[ic] - ax, vy = y[ic] - ay, vz = z[ic] - az;
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  const zmax = Math.max(az, z[ib], z[ic]);
  const aoSum = (brightness[ia] >> 4) + (brightness[ib] >> 4) + (brightness[ic] >> 4);
  out[j] = ruinFaceTier(base, mode, .5 * len, len > 1e-12 ? nz / len : 1, zmax, aoSum);
 }
 return out;
}
