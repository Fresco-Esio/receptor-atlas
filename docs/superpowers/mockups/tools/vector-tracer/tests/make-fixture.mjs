/* Writes tests/fixtures/ring.png: a 200 x 200 white page with one dark ring (centre 100,100; radius 60; ~4 px wide).
   Used to test snap-to-image, where the true answer is known. node tests/make-fixture.mjs */
import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const W = 200, H = 200;
const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;                     // filter type: none
  for (let x = 0; x < W; x++) {
    const d = Math.hypot(x + 0.5 - 100, y + 0.5 - 100);
    const edge = Math.abs(d - 60);               // distance from the ring's centre line
    const dark = Math.max(0, Math.min(1, 2 - edge / 1.0));  // 1 inside the 4 px band, anti-aliased at the rim
    const v = Math.round(255 - dark * 235);
    const o = y * (W * 4 + 1) + 1 + x * 4;
    raw[o] = v; raw[o + 1] = v; raw[o + 2] = v; raw[o + 3] = 255;
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = buf => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
  return Buffer.concat([len, td, c]);
};
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]);
fs.mkdirSync(path.join(HERE, 'fixtures'), { recursive: true });
fs.writeFileSync(path.join(HERE, 'fixtures', 'ring.png'), png);
console.log('wrote tests/fixtures/ring.png', png.length, 'bytes');
