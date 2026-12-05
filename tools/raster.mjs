import fs from "node:fs";
import vm from "node:vm";
import zlib from "node:zlib";

const html = fs.readFileSync("index.html", "utf8");
const frag = html.slice(html.indexOf("const SCENE_LABEL = {"), html.indexOf("const STORY = {};"));
const sb = {};
vm.createContext(sb);
vm.runInContext(frag + "\n;globalThis.__out={PLATE_KEYS, plateSvg, SCENE_LABEL, PLATES};", sb);
const { PLATE_KEYS, plateSvg, SCENE_LABEL } = sb.__out;

/* 从 CSS 里读 pl 变量（深浅两套） */
function readVars(open) {
  const i = html.indexOf(open);
  const j = html.indexOf("\n  }", i);
  const block = html.slice(i, j);
  const o = {};
  for (const m of block.matchAll(/--pl-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) o[m[1]] = m[2];
  return o;
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function palette(open) {
  const v = readVars(open);
  const o = {};
  for (const [k, val] of Object.entries(v)) o["pl-" + k] = hex(val);
  return o;
}
const PAL = { dark: palette(":root{"), light: palette('html[data-theme="light"]{') };

function attrs(s) { const o = {}; for (const m of s.matchAll(/([\w-]+)="([^"]*)"/g)) o[m[1]] = m[2]; return o; }

function render(key, W, H, pal) {
  const svg = plateSvg(key);
  const img = new Float64Array(W * H * 3).fill(255);
  const col = (c) => {
    if (!c) return null;
    if (c === "url(#pgSky)") return "sky";
    const m = /var\(--(pl-[a-z-]+)\)/.exec(c);
    return m ? pal[m[1]] || [160, 160, 160] : null;
  };
  const blend = (x, y, c, a) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    const i = (y * W + x) * 3;
    img[i] += (c[0] - img[i]) * a; img[i + 1] += (c[1] - img[i + 1]) * a; img[i + 2] += (c[2] - img[i + 2]) * a;
  };
  const fillRect = (x0, y0, x1, y1, c, a) => {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, Math.ceil(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(W, Math.ceil(x1)); x++) {
        if (c === "sky") {
          const t = Math.max(0, Math.min(1, (y / H) / (32 / 60)));
          blend(x, y, pal["pl-sky-a"].map((v, k) => v + (pal["pl-sky-b"][k] - v) * t), 1);
        } else blend(x, y, c, a);
      }
  };
  const strokeLine = (x0, y0, x1, y1, c, w, a) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2) + 1;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      for (let dy = -w / 2; dy <= w / 2; dy += .5) for (let dx = -w / 2; dx <= w / 2; dx += .5) blend(x + dx, y + dy, c, a * .9);
    }
  };
  const body = svg.slice(svg.indexOf("</defs>") + 7, svg.lastIndexOf("</svg>"));
  for (const m of body.matchAll(/<(rect|circle|ellipse|line|polygon)\b([^>]*)>/g)) {
    const tag = m[1], a = attrs(m[2]);
    const sx = W / 100, sy = H / 60;
    const op = a.opacity === undefined ? 1 : parseFloat(a.opacity);
    const fill = col(a.fill), stroke = col(a.stroke);
    const sw = (a["stroke-width"] ? parseFloat(a["stroke-width"]) : 0) * Math.min(sx, sy);
    if (tag === "rect") {
      const x = +a.x * sx, y = +a.y * sy, w = +a.width * sx, h = +a.height * sy;
      if (fill) fillRect(x, y, x + w, y + h, fill, op);
      if (stroke && sw > 0) {
        fillRect(x, y, x + w, y + sw / 2, stroke, op); fillRect(x, y + h - sw / 2, x + w, y + h, stroke, op);
        fillRect(x, y, x + sw / 2, y + h, stroke, op); fillRect(x + w - sw / 2, y, x + w, y + h, stroke, op);
      }
    } else if (tag === "circle") {
      const cx = +a.cx * sx, cy = +a.cy * sy, r = +a.r * Math.min(sx, sy);
      for (let y = Math.max(0, cy - r); y < Math.min(H, cy + r); y++)
        for (let x = Math.max(0, cx - r); x < Math.min(W, cx + r); x++) {
          const d = Math.hypot(x - cx, y - cy);
          if (fill && d <= r) blend(x, y, fill, op);
          else if (stroke && Math.abs(d - r) <= Math.max(.6, sw)) blend(x, y, stroke, op);
        }
    } else if (tag === "ellipse") {
      const cx = +a.cx * sx, cy = +a.cy * sy, rx = +a.rx * sx, ry = +a.ry * sy;
      for (let y = Math.max(0, cy - ry); y < Math.min(H, cy + ry); y++)
        for (let x = Math.max(0, cx - rx); x < Math.min(W, cx + rx); x++) {
          const d = Math.hypot((x - cx) / (rx || 1), (y - cy) / (ry || 1));
          if (fill && d <= 1) blend(x, y, fill, op);
          else if (stroke && Math.abs(d - 1) <= Math.max(.06, sw / (rx || 1))) blend(x, y, stroke, op);
        }
    } else if (tag === "line") {
      strokeLine(+a.x1 * sx, +a.y1 * sy, +a.x2 * sx, +a.y2 * sy, stroke || [0, 0, 0], Math.max(1, sw), op);
    } else if (tag === "polygon") {
      const pts = a.points.trim().split(/\s+/).map(p => p.split(",").map(Number)).map(p => [p[0] * sx, p[1] * sy]);
      const ys = pts.map(p => p[1]);
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(H - 1, Math.ceil(Math.max(...ys))); y++) {
        const xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
          if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + (y - y1) / (y2 - y1) * (x2 - x1));
        }
        xs.sort((p, q) => p - q);
        for (let i = 0; i + 1 < xs.length; i += 2)
          for (let x = Math.max(0, Math.floor(xs[i])); x <= Math.min(W - 1, Math.ceil(xs[i + 1])); x++) if (fill) blend(x, y, fill, op);
      }
      if (stroke && sw > 0) for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        strokeLine(p[0], p[1], q[0], q[1], stroke, Math.max(1, sw), op);
      }
    }
  }
  return img;
}

/* PNG */
const T = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, "ascii");
  const c = Buffer.alloc(4); c.writeUInt32BE(crc(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, c]);
};
function png(path, W, H, img) {
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) {
    raw[y * (W * 3 + 1)] = 0;
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 3, o = y * (W * 3 + 1) + 1 + x * 3;
      raw[o] = img[i]; raw[o + 1] = img[i + 1]; raw[o + 2] = img[i + 2];
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 2;
  fs.writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]));
}

const mode = process.argv[2] || "dark";
const keys = process.argv.slice(3).length ? process.argv.slice(3) : PLATE_KEYS;
const pal = PAL[mode];
fs.mkdirSync("preview", { recursive: true });
if (keys.length > 8) {
  const TW = 320, TH = 192, COLS = 5, rows = Math.ceil(keys.length / COLS);
  const SW = TW * COLS, SH = TH * rows;
  const sheet = new Float64Array(SW * SH * 3).fill(0);
  for (let i = 0; i < sheet.length; i += 3) { sheet[i] = 245; sheet[i + 1] = 245; sheet[i + 2] = 245; }
  keys.forEach((k, idx) => {
    const img = render(k, TW, TH, pal);
    const cx = (idx % COLS) * TW, cy = Math.floor(idx / COLS) * TH;
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const s = (y * TW + x) * 3, d = ((cy + y) * SW + cx + x) * 3;
      sheet[d] = img[s]; sheet[d + 1] = img[s + 1]; sheet[d + 2] = img[s + 2];
    }
  });
  png(`preview/_sheet-${mode}.png`, SW, SH, sheet);
  console.log("sheet", mode, keys.length);
} else {
  for (const k of keys) png(`preview/${k}.png`, 640, 384, render(k, 640, 384, pal));
  console.log("wrote", keys.join(","));
}
