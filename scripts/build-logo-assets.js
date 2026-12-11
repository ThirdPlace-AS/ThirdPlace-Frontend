#!/usr/bin/env node
/* global __dirname, Buffer */
// Draws the app's logo images from the logo's own geometry
// (src/components/logoGeometry.ts, written by scripts/logo/build-logo.py) and
// the brand colours in src/theme/tokens.js, so the launcher icon, the native
// splash and the in-app logo (src/components/Logo.tsx) are one drawing (0650):
//
//   assets/splash-icon.png          native splash: the mark on the "ember"
//                                   surface (white arch, white-glass wall,
//                                   white dot) as tall as the image, on the
//                                   splash's own emberStrong and fully
//                                   opaque: Expo's prebuild premultiplies the
//                                   alpha of the drawables it resizes from
//                                   this image, which turned the glass wall
//                                   and the mark's edges grey on the device
//                                   (0651). app.json shows it 72 dp, the size
//                                   app/index.tsx draws it at, so the
//                                   hand-over to the JS splash does not jump
//   assets/icon.png                 iOS / store icon: the mark on the brand
//                                   gradient, full bleed (the OS rounds it)
//   assets/adaptive-icon.png        Android foreground: the mark alone
//   assets/adaptive-icon-bg.png     Android background: the brand gradient
//   assets/adaptive-icon-mono.png   Android 13 themed icon: the flat mark
//   assets/favicon.png              web: the flat mark on emberStrong
//
// The mark fills 66 % of the icon's visible height (the adaptive icon shows
// the middle 72 of its 108 dp) and sits a hair above centre. At 66 % its
// bottom corners, the points farthest out, stay 32.3 dp from the centre:
// inside Android's 66 dp safe circle, so no launcher mask clips it (0719;
// at 52 % it sat small in the tile next to other apps' icons, user
// 2026-12-11). No dependencies:
// scanline fills with 4×4 supersampling, written as RGBA PNGs.
//
// Usage: node scripts/build-logo-assets.js [outdir]
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.join(__dirname, "..");
const tokens = require(path.join(ROOT, "src", "theme", "tokens.js"));
const geometry = fs.readFileSync(
  path.join(ROOT, "src", "components", "logoGeometry.ts"),
  "utf8",
);

const SIZE = 1024;
const SS = 4;
const MARK_SHARE = 0.66;
const OPTICAL_LIFT = 1 / 108; // of the visible height

function constant(name) {
  const m = new RegExp(`export const ${name} =\\s*([^;]+);`).exec(geometry);
  if (!m) throw new Error(`logoGeometry.ts has no ${name}`);
  const v = m[1].trim();
  if (v.startsWith('"')) return JSON.parse(v);
  if (v.startsWith("{")) {
    const n = (k) => Number(new RegExp(`${k}: (-?[\\d.]+)`).exec(v)[1]);
    return { cx: n("cx"), cy: n("cy"), r: n("r") };
  }
  return Number(v);
}

const MARK_W = constant("MARK_W");
const MARK_H = constant("MARK_H");
const ARCH_D = constant("ARCH_D");
const PANEL_D = constant("PANEL_D");
const MARK_DOT = constant("MARK_DOT");
const FLAT_DOT = constant("FLAT_DOT");

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const brand = tokens.palette.light;
const WHITE = hex(brand.onEmber);
const STRONG = hex(brand.emberStrong);
const GRADIENT = tokens.brandGradient.map(hex);

// ---------- paths: M L H V A Z (absolute), arcs flattened ----------

function arcPoints(x1, y1, rx, ry, phi, fa, fs, x2, y2, n = 96) {
  const c = Math.cos((phi * Math.PI) / 180);
  const s = Math.sin((phi * Math.PI) / 180);
  const dx = (x1 - x2) / 2;
  const dy = (y1 - y2) / 2;
  const xp = c * dx + s * dy;
  const yp = -s * dx + c * dy;
  const lam = (xp * xp) / (rx * rx) + (yp * yp) / (ry * ry);
  if (lam > 1) {
    rx *= Math.sqrt(lam);
    ry *= Math.sqrt(lam);
  }
  const num = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp;
  const den = rx * rx * yp * yp + ry * ry * xp * xp;
  let k = Math.sqrt(Math.max(0, num / den));
  if (fa === fs) k = -k;
  const cxp = (k * rx * yp) / ry;
  const cyp = (-k * ry * xp) / rx;
  const cx = c * cxp - s * cyp + (x1 + x2) / 2;
  const cy = s * cxp + c * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) =>
    Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const ux = (xp - cxp) / rx;
  const uy = (yp - cyp) / ry;
  const t1 = ang(1, 0, ux, uy);
  let dt = ang(ux, uy, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  else if (fs && dt < 0) dt += 2 * Math.PI;
  const pts = [];
  for (let i = 1; i <= n; i++) {
    const t = t1 + (dt * i) / n;
    pts.push([
      cx + rx * Math.cos(t) * c - ry * Math.sin(t) * s,
      cy + rx * Math.cos(t) * s + ry * Math.sin(t) * c,
    ]);
  }
  return pts;
}

function polygon(d) {
  const pts = [];
  let x = 0;
  let y = 0;
  for (const [, cmd, body] of d.matchAll(/([MLHVAZ])([^MLHVAZ]*)/g)) {
    const n = (body.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? []).map(Number);
    if (cmd === "M" || cmd === "L") [x, y] = n;
    else if (cmd === "H") x = n[0];
    else if (cmd === "V") y = n[0];
    else if (cmd === "A") {
      pts.push(...arcPoints(x, y, n[0], n[1], n[2], n[3], n[4], n[5], n[6]));
      [x, y] = [n[5], n[6]];
      continue;
    } else if (cmd === "Z") continue;
    pts.push([x, y]);
  }
  return pts;
}

const ARCH = polygon(ARCH_D);
const PANEL = polygon(PANEL_D);
const PANEL_TOP = Math.min(...PANEL.map((p) => p[1]));
const PANEL_BOTTOM = Math.max(...PANEL.map((p) => p[1]));

// x where the polygon's edges cross the line y, sorted (even-odd fill)
function crossings(poly, y) {
  const xs = [];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y) xs.push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
  }
  return xs.sort((a, b) => a - b);
}

function inside(xs, x) {
  let n = 0;
  while (n < xs.length && xs[n] < x) n++;
  return n % 2 === 1;
}

// ---------- drawing ----------

const lerp = (a, b, t) => a + (b - a) * t;
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

function gradientAt(t) {
  const u = Math.min(1, Math.max(0, t)) * (GRADIENT.length - 1);
  const i = Math.min(GRADIENT.length - 2, Math.floor(u));
  return mix(GRADIENT[i], GRADIENT[i + 1], u - i);
}

/**
 * bg: null (transparent), "gradient" (brand gradient, top left → bottom
 * right), or { color, radius } (a rounded square, radius in px).
 * mark: { height (px), flat, lift (px) }. The mark is white on the "ember"
 * surface: arch and dot white, the wall white glass (62 % → 30 %).
 */
function render({ bg, mark }) {
  // without a mark: a tiny one off the canvas, so the fills below find nothing
  const m = mark ?? { height: 1, lift: SIZE * 4 };
  const scale = m.height / MARK_H;
  const ox = (SIZE - MARK_W * scale) / 2;
  const oy = (SIZE - m.height) / 2 - (m.lift ?? 0);
  const dot = m.flat ? FLAT_DOT : MARK_DOT;
  const out = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    const rows = [];
    for (let sy = 0; sy < SS; sy++) {
      const py = y + (sy + 0.5) / SS;
      const my = (py - oy) / scale;
      const dy = my - dot.cy;
      const half = Math.abs(dy) < dot.r ? Math.sqrt(dot.r ** 2 - dy * dy) : -1;
      rows.push({
        py,
        my,
        arch: crossings(ARCH, my),
        panel: m.flat ? [] : crossings(PANEL, my),
        dot: half < 0 ? null : [dot.cx - half, dot.cx + half],
        wall: lerp(0.62, 0.3, (my - PANEL_TOP) / (PANEL_BOTTOM - PANEL_TOP)),
      });
    }
    for (let x = 0; x < SIZE; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (const row of rows) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const mx = (px - ox) / scale;
          // background, premultiplied
          let c = [0, 0, 0];
          let ca = 0;
          if (bg === "gradient") {
            c = gradientAt((px + row.py) / (2 * SIZE));
            ca = 1;
          } else if (bg) {
            const k = bg.radius;
            const qx = Math.min(Math.max(px, k), SIZE - k);
            const qy = Math.min(Math.max(row.py, k), SIZE - k);
            if ((px - qx) ** 2 + (row.py - qy) ** 2 <= k * k) {
              c = bg.color;
              ca = 1;
            }
          }
          c = c.map((v) => v * ca);
          const over = (col, al) => {
            c = c.map((v, i) => col[i] * al + v * (1 - al));
            ca = al + ca * (1 - al);
          };
          if (inside(row.arch, mx)) over(WHITE, 1);
          else if (inside(row.panel, mx)) over(WHITE, row.wall);
          if (row.dot && mx >= row.dot[0] && mx <= row.dot[1]) over(WHITE, 1);
          r += c[0];
          g += c[1];
          b += c[2];
          a += ca;
        }
      }
      const i = (y * SIZE + x) * 4;
      const n = SS * SS;
      out[i + 3] = Math.round((a / n) * 255);
      if (a > 0) {
        out[i] = Math.round(r / a);
        out[i + 1] = Math.round(g / a);
        out[i + 2] = Math.round(b / a);
      }
    }
  }
  return out;
}

// ---------- PNG ----------

function crc32(buf) {
  let c = ~0;
  for (const b of buf) {
    c ^= b;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const rows = [];
  for (let y = 0; y < SIZE; y++) {
    rows.push(
      Buffer.from([0]),
      rgba.subarray(y * SIZE * 4, (y + 1) * SIZE * 4),
    );
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(Buffer.concat(rows), { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------- the set ----------

const FULL = { height: SIZE * MARK_SHARE, lift: SIZE * OPTICAL_LIFT };
const VISIBLE = 72 / 108; // the adaptive icon's visible share
const ADAPTIVE = {
  height: SIZE * VISIBLE * MARK_SHARE,
  lift: SIZE * VISIBLE * OPTICAL_LIFT,
};

const ASSETS = {
  "splash-icon.png": {
    bg: { color: STRONG, radius: 0 },
    mark: { height: SIZE },
  },
  "icon.png": { bg: "gradient", mark: FULL },
  "adaptive-icon.png": { bg: null, mark: ADAPTIVE },
  "adaptive-icon-bg.png": { bg: "gradient", mark: null },
  "adaptive-icon-mono.png": { bg: null, mark: { ...ADAPTIVE, flat: true } },
  "favicon.png": {
    bg: { color: STRONG, radius: (SIZE * 24) / 108 },
    mark: { ...FULL, flat: true },
  },
};

const outDir = process.argv[2] ?? path.join(ROOT, "assets");
for (const [name, spec] of Object.entries(ASSETS)) {
  const rgba = render(spec);
  fs.writeFileSync(path.join(outDir, name), encodePng(rgba));
  console.log(`wrote ${path.join(outDir, name)}`);
}
