import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { deflateSync } from "node:zlib";

// Wordless editorial cartoon, drawn pixel by pixel, no assets, no text:
// the world's worst guard dog is not asleep on the job — he is actively
// HELPING. Big dopey dog, tongue out, chest puffed with pride, boosting
// a tiny masked raccoon up to the cookie jar on the kitchen counter
// with both front paws, hearts floating. The raccoon, delighted, is
// already handing cookies down. Deterministic 1024x1024 PNG <= 1 MiB.

const W = 1024;
const H = 1024;
type RGB = [number, number, number];
const px = new Uint8Array(W * H * 3);

function set(x: number, y: number, c: RGB) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x0: number, y0: number, x1: number, y1: number, c: RGB) {
  for (let y = Math.floor(y0); y < y1; y++)
    for (let x = Math.floor(x0); x < x1; x++) set(x, y, c);
}
function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, c);
    }
}
function ring(cx: number, cy: number, rx: number, ry: number, thick: number, c: RGB) {
  for (let y = Math.floor(cy - ry - thick); y <= cy + ry + thick; y++)
    for (let x = Math.floor(cx - rx - thick); x <= cx + rx + thick; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(d - 1) * Math.min(rx, ry) < thick) set(x, y, c);
    }
}
// Thick stroke between two points, for arms, legs and tails.
function limb(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB) {
  const steps = Math.max(2, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 4));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, r, r, c);
  }
}
function heart(cx: number, cy: number, s: number, c: RGB) {
  ellipse(cx - s * 0.45, cy - s * 0.25, s * 0.55, s * 0.55, c);
  ellipse(cx + s * 0.45, cy - s * 0.25, s * 0.55, s * 0.55, c);
  for (let y = 0; y < s * 1.1; y++) {
    const wHalf = s * (1 - y / (s * 1.15));
    rect(cx - wHalf, cy + y, cx + wHalf, cy + y + 1, c);
  }
}
function cookie(cx: number, cy: number, r: number) {
  ellipse(cx, cy, r, r * 0.92, [206, 152, 92]);
  ellipse(cx, cy, r * 0.82, r * 0.74, [222, 172, 112]);
  for (const [dx, dy] of [[-0.4, -0.3], [0.3, -0.45], [0.05, 0.1], [-0.35, 0.4], [0.45, 0.35]] as const)
    ellipse(cx + dx * r, cy + dy * r, r * 0.16, r * 0.16, [96, 58, 34]);
}
// Deterministic pseudo-random so double runs are byte-identical.
let seed = 20261220;
function rand() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

const WALL: RGB = [214, 235, 226];
const FLOOR: RGB = [232, 204, 168];
const CABINET: RGB = [96, 140, 150];
const CABINET_D: RGB = [74, 114, 124];
const COUNTER: RGB = [250, 244, 230];
const INK: RGB = [42, 36, 32];
const CREAM: RGB = [246, 226, 188];
const TAN: RGB = [214, 164, 104];
const TAN_D: RGB = [182, 132, 76];
const GREY: RGB = [148, 152, 160];
const GREY_D: RGB = [96, 100, 110];
const PINK: RGB = [240, 120, 150];

// Kitchen: wall, tiled floor, window with night sky (the heist hour).
rect(0, 0, W, 780, WALL);
rect(0, 780, W, H, FLOOR);
for (let x = 0; x < W; x += 128) rect(x, 780, x + 4, H, [214, 182, 140]);
rect(0, 900, W, 904, [214, 182, 140]);
rect(70, 80, 330, 340, [52, 68, 110]);
rect(70, 80, 330, 96, [255, 255, 255]); rect(70, 324, 330, 340, [255, 255, 255]);
rect(70, 80, 86, 340, [255, 255, 255]); rect(314, 80, 330, 340, [255, 255, 255]);
rect(192, 80, 208, 340, [255, 255, 255]);
ellipse(262, 150, 34, 34, [248, 240, 200]); // moon
ellipse(246, 140, 30, 30, [52, 68, 110]);
for (let i = 0; i < 22; i++) ellipse(90 + rand() * 220, 100 + rand() * 210, 3, 3, [255, 255, 230]);
// Wall clock, hands near midnight, no numerals.
ellipse(470, 160, 62, 62, [255, 255, 255]);
ring(470, 160, 62, 62, 7, INK);
limb(470, 160, 470, 118, 6, INK);
limb(470, 160, 492, 176, 6, INK);

// Counter on the right, cabinets below, upper shelf with jars.
rect(560, 448, W, 492, COUNTER);
rect(560, 448, W, 460, [226, 214, 192]);
rect(584, 492, W, 800, CABINET);
for (const x of [620, 760, 900]) {
  rect(x, 530, x + 110, 760, CABINET_D);
  rect(x + 8, 538, x + 102, 752, CABINET);
  ellipse(x + 88, 645, 9, 9, [240, 210, 120]);
}
rect(600, 150, 990, 168, TAN_D); // shelf
for (const [x, c] of [[640, [226, 120, 90]], [730, [120, 180, 120]], [905, [240, 200, 90]]] as const) {
  rect(x, 92, x + 52, 150, c);
  rect(x - 4, 82, x + 56, 94, TAN_D);
}

// The cookie jar, lid flung open, on the counter.
rect(788, 300, 922, 450, [198, 228, 238]);       // glass
rect(788, 300, 922, 316, [160, 200, 214]);
cookie(830, 400, 34); cookie(882, 412, 30); cookie(856, 362, 32);
rect(788, 300, 800, 450, [226, 242, 248]);       // glass shine
ellipse(855, 292, 72, 20, TAN_D);                // rim
limb(918, 292, 972, 238, 17, [198, 92, 72]);     // lid, tossed aside mid-heist
ellipse(976, 234, 30, 16, [198, 92, 72]);
// Snacks already liberated onto the counter.
cookie(700, 438, 26); cookie(748, 444, 22); cookie(960, 440, 24);
rect(612, 392, 676, 450, [240, 170, 60]);        // chip bag
rect(612, 392, 676, 408, [214, 132, 40]);
ellipse(644, 428, 20, 14, [255, 226, 150]);

// --- The guard dog: huge, cream, sitting tall, beaming with pride ---
for (let i = 0; i < 34; i++) {                    // tail wagging hard, left
  const t = i / 34;
  ellipse(215 - t * 95, 800 - Math.sin(t * 3.1) * 90, 34 - t * 10, 24 - t * 7, TAN);
}
ellipse(380, 660, 185, 215, CREAM);               // body
ellipse(392, 700, 128, 160, [252, 240, 216]);     // chest
ellipse(258, 838, 96, 52, TAN);                   // haunches
ellipse(520, 838, 96, 52, TAN);
ellipse(262, 886, 58, 26, CREAM);                 // back paws
ellipse(528, 886, 58, 26, CREAM);
ellipse(300, 600, 62, 88, TAN);                   // side spot
// Front legs raised high, paws flat under the raccoon: the boost.
limb(470, 640, 618, 500, 42, CREAM);
limb(520, 680, 664, 528, 42, CREAM);
ellipse(632, 492, 52, 30, CREAM);                 // paws as a platform
ellipse(678, 520, 52, 30, CREAM);
for (const x of [606, 632, 658]) ellipse(x, 476, 11, 13, TAN); // toe beans
// Head: big, dopey, delighted with himself.
ellipse(388, 372, 152, 136, CREAM);
ellipse(258, 402, 48, 104, TAN_D);                // floppy ears
ellipse(520, 402, 48, 104, TAN_D);
ellipse(300, 300, 66, 54, TAN);                   // eye patch spot
ellipse(398, 452, 76, 54, [252, 240, 216]);       // muzzle
ellipse(398, 420, 30, 21, INK);                   // nose
ring(398, 462, 42, 26, 6, INK);                   // huge grin
rect(356, 438, 440, 464, [252, 240, 216]);
ellipse(410, 496, 26, 40, [244, 140, 160]);       // tongue lolling out
rect(400, 462, 420, 500, [244, 140, 160]);
ellipse(326, 352, 15, 19, INK);                   // eyes, looking up at his partner
ellipse(462, 352, 15, 19, INK);
ellipse(332, 343, 5, 6, [255, 255, 255]);
ellipse(468, 343, 5, 6, [255, 255, 255]);
limb(300, 312, 350, 300, 8, TAN_D);               // proud raised brows
limb(436, 300, 486, 312, 8, TAN_D);
ellipse(300, 428, 30, 18, [248, 190, 170]);       // blush
ellipse(492, 428, 30, 18, [248, 190, 170]);
// Red guard collar with a plain round tag. Officially on duty.
for (let i = 0; i < 26; i++) {
  const t = i / 26, a = Math.PI * (0.15 + 0.7 * t);
  ellipse(388 + Math.cos(a) * 138, 452 + Math.sin(a) * 92, 20, 16, [206, 64, 58]);
}
ellipse(388, 552, 24, 24, [246, 206, 92]);
ring(388, 552, 24, 24, 4, [206, 164, 60]);

// --- The raccoon: tiny, masked, standing on the dog's paws ---
for (let i = 0; i < 26; i++) {                    // striped tail curling down
  const t = i / 26;
  const x = 600 - t * 70, y = 470 + Math.sin(t * 2.6) * 46 + t * 60;
  ellipse(x, y, 30 - t * 8, 24 - t * 6, i % 6 < 3 ? GREY : GREY_D);
}
ellipse(668, 408, 74, 86, GREY);                  // body, stretched tall
ellipse(676, 436, 48, 58, [226, 228, 232]);       // belly
limb(640, 478, 626, 500, 20, GREY_D);             // feet planted on the paws
limb(700, 478, 692, 512, 20, GREY_D);
limb(716, 368, 800, 322, 19, GREY);               // arm reaching into the jar
ellipse(806, 320, 20, 17, GREY_D);
limb(622, 386, 560, 440, 19, GREY);               // other arm handing a cookie down
cookie(548, 456, 27);
ellipse(672, 300, 66, 58, GREY);                  // head
ellipse(622, 252, 22, 26, GREY);                  // ears
ellipse(722, 252, 22, 26, GREY);
ellipse(622, 252, 11, 14, [240, 200, 205]);
ellipse(722, 252, 11, 14, [240, 200, 205]);
ellipse(672, 302, 60, 30, GREY_D);                // the mask
ellipse(646, 300, 11, 13, [255, 255, 255]);       // delighted eyes
ellipse(700, 300, 11, 13, [255, 255, 255]);
ellipse(646, 302, 6, 8, INK);
ellipse(700, 302, 6, 8, INK);
ellipse(672, 340, 34, 24, [226, 228, 232]);       // muzzle
ellipse(672, 328, 11, 8, INK);
ring(672, 344, 17, 11, 4, INK);                   // smug little grin
rect(655, 334, 689, 346, [226, 228, 232]);
ellipse(618, 334, 16, 10, [248, 190, 200]);       // blush
ellipse(726, 334, 16, 10, [248, 190, 200]);

// Hearts: this is friendship, not a crime scene.
heart(520, 210, 30, PINK);
heart(592, 150, 22, [244, 150, 175]);
heart(452, 140, 18, PINK);
heart(760, 200, 20, [244, 150, 175]);
// Crumbs and a spilled cookie trail across the floor.
for (let i = 0; i < 40; i++)
  ellipse(430 + rand() * 520, 800 + rand() * 180, 4 + rand() * 6, 3 + rand() * 4, [196, 146, 88]);
cookie(700, 920, 30); cookie(820, 956, 24); cookie(590, 962, 22);

// --- Minimal PNG encoder (CRC32 + zlib) ---
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0;
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolor
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
if (png.length > 1048576) throw new Error(`PNG too large: ${png.length}`);
if (png[0] !== 137 || png[1] !== 80 || png[2] !== 78 || png[3] !== 71) {
  throw new Error("output is not a PNG");
}

const outputDir =
  process.env.OUTPUT_DIR || process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, "entry.png"), png);
console.log(`wrote entry.png ${W}x${H} ${png.length} bytes`);
