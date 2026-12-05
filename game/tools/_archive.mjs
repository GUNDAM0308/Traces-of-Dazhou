import fs from "fs";
import path from "path";
import vm from "vm";

const ROOT = "D:/戛云旧迹";
const html = fs.readFileSync(path.join(ROOT, "game/index.html"), "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const q = () => ({ dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, appendChild() {}, setAttribute() {}, addEventListener() {}, children: [] });
const store = {};
const ctx = { console, document: { documentElement: q(), querySelector: q, querySelectorAll: () => [], getElementById: q, createElement: q, body: q(), head: q(), addEventListener() {} }, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } }, setTimeout, clearTimeout, requestAnimationFrame() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), navigator: { userAgent: "node" }, location: { href: "" } };
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx); vm.runInContext(js, ctx);
const J = ctx.__JIayun;

const backupDir = path.join(ROOT, "game/backup");
const files = fs.readdirSync(backupDir).filter((f) => f.endsWith(".html"));
const parsed = [];
for (const f of files) {
  const m = f.match(/-(\d{8})-(\d{4})(?:-|\.html$)/) || f.match(/^index\.(\d{8})-(\d{4})/) || f.match(/^index\.exp-(\d{8})(\d{4})/);
  if (!m) continue;
  parsed.push({ f, d: m[1], t: m[2] });
}
const mins = (d, t) => Date.UTC(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6, 8), +t.slice(0, 2), +t.slice(2, 4)) / 60000;

const outDir = path.join(ROOT, "archive");
fs.mkdirSync(outDir, { recursive: true });
const manifest = [];
const unused = [];
J.VERSIONS.forEach((v, i) => {
  const e = J.CHANGELOG[i] || {};
  if (v === "rc.1.0") return; // 当前版本不进归档
  const m = (e.at || "").match(/^(\d{4})\.(\d{2})\.(\d{2}) (\d{2}):(\d{2})/);
  if (!m) return;
  const d = m[1] + m[2] + m[3], t = m[4] + m[5];
  // 1) 文件名里带这个版本号的优先；2) 否则取时间最近的
  let exact = parsed.filter((p) => p.f.includes(v));
  exact.sort((a, b) => (a.f.length - b.f.length));
  let best = exact[0];
  let diff = 0;
  if (!best) {
    const cands = parsed.filter((p) => p.d === d && !p.f.includes("exp-"));
    cands.sort((a, b) => Math.abs(mins(d, a.t) - mins(d, t)) - Math.abs(mins(d, b.t) - mins(d, t)));
    best = cands[0];
    diff = best ? Math.abs(mins(d, best.t) - mins(d, t)) : 1e9;
    if (!best || diff > 15) { unused.push(v + "(" + (e.at || "?") + ")"); return; }
  }
  const asset = `index.${v}.html`;
  fs.copyFileSync(path.join(backupDir, best.f), path.join(outDir, asset));
  manifest.push({ version: v, at: e.at, title: e.title || "", items: e.items || [], source: best.f });
});
fs.writeFileSync(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 1));
const total = manifest.reduce((s, x) => s + fs.statSync(path.join(outDir, `index.${x.version}.html`)).size, 0);
console.log("归档版本", manifest.length, "总大小", (total / 1024 / 1024).toFixed(1), "MB");
console.log("缺快照的版本:", unused.join(", "));
console.log("样例:", manifest.slice(0, 2).map((x) => x.version + " <- " + x.source).join(" | "));
