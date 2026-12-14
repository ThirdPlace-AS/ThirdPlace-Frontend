#!/usr/bin/env node
/* global __dirname, Buffer */
// Draws assets/splash-icon.png, the native splash image (expo-splash-screen in
// app.json). It is the JS splash's tile (app/index.tsx): a white rounded square
// (radius 14 of 72) holding the pink pin of LogoMark "mark" (56 of 72, inset 8),
// so the native splash and the JS splash show the same mark in the same place
// and the hand-over does not jump (0648). The pin geometry is LogoMark's
// (src/components/Logo.tsx, 100×100 viewBox). No dependencies: a scanline fill
// with 4×4 supersampling, written as an RGBA PNG.
//
// Usage: node scripts/build-splash-icon.js [out.png]
// app.json's imageWidth must stay 72 (the tile's size in dp).
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const SIZE = 1024;
const TILE_DP = 72;
const RADIUS_DP = 14;
const MARK_DP = 56;
const INSET_DP = (TILE_DP - MARK_DP) / 2;
const PX = SIZE / TILE_DP;

const WHITE = [255, 255, 255];
const EMBER = [0xff, 0x38, 0x5c]; // tokens.js ember (the pin)

// LogoMark's pin and head, in its 100×100 viewBox.
const PIN = [
  ["M", 50, 18],
  ["C", 37, 18, 27, 28, 27, 41],
  ["C", 27, 58, 50, 76, 50, 76],
  ["C", 50, 76, 73, 58, 73, 41],
  ["C", 73, 28, 63, 18, 50, 18],
];
const HEAD = { cx: 50, cy: 40, r: 8 };

const toPx = (v) => (INSET_DP + (v * MARK_DP) / 100) * PX;

function flattenPin() {
  const pts = [];
  let x = 0;
  let y = 0;
  for (const seg of PIN) {
    if (seg[0] === "M") {
      [x, y] = [seg[1], seg[2]];
      pts.push([toPx(x), toPx(y)]);
      continue;
    }
    const [, x1, y1, x2, y2, x3, y3] = seg;
    for (let i = 1; i <= 64; i++) {
      const t = i / 64;
      const u = 1 - t;
      const bx =
        u * u * u * x +
        3 * u * u * t * x1 +
        3 * u * t * t * x2 +
        t * t * t * x3;
      const by =
        u * u * u * y +
        3 * u * u * t * y1 +
        3 * u * t * t * y2 +
        t * t * t * y3;
      pts.push([toPx(bx), toPx(by)]);
    }
    [x, y] = [x3, y3];
  }
  return pts;
}

function insidePolygon(pts, px, py) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function insideRoundedSquare(px, py) {
  const r = RADIUS_DP * PX;
  const cx = Math.min(Math.max(px, r), SIZE - r);
  const cy = Math.min(Math.max(py, r), SIZE - r);
  return (px - cx) ** 2 + (py - cy) ** 2 <= r * r;
}

function render() {
  const pin = flattenPin();
  const head = {
    cx: toPx(HEAD.cx),
    cy: toPx(HEAD.cy),
    r: (HEAD.r * MARK_DP * PX) / 100,
  };
  const pinBox = pin.reduce(
    (b, [x, y]) => [
      Math.min(b[0], x),
      Math.min(b[1], y),
      Math.max(b[2], x),
      Math.max(b[3], y),
    ],
    [Infinity, Infinity, -Infinity, -Infinity],
  );
  const S = 4;
  const out = Buffer.alloc(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      let tile = 0;
      let pinCov = 0;
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const px = x + (sx + 0.5) / S;
          const py = y + (sy + 0.5) / S;
          if (!insideRoundedSquare(px, py)) continue;
          tile++;
          const inBox =
            px >= pinBox[0] &&
            px <= pinBox[2] &&
            py >= pinBox[1] &&
            py <= pinBox[3];
          const inHead =
            (px - head.cx) ** 2 + (py - head.cy) ** 2 <= head.r * head.r;
          if (inBox && !inHead && insidePolygon(pin, px, py)) pinCov++;
        }
      }
      const a = tile / (S * S);
      const p = tile ? pinCov / tile : 0;
      const i = (y * SIZE + x) * 4;
      for (let c = 0; c < 3; c++) {
        out[i + c] = Math.round(WHITE[c] * (1 - p) + EMBER[c] * p);
      }
      out[i + 3] = Math.round(a * 255);
    }
  }
  return out;
}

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

const out =
  process.argv[2] ?? path.join(__dirname, "..", "assets", "splash-icon.png");
fs.writeFileSync(out, encodePng(render()));
console.log(`wrote ${out}`);
