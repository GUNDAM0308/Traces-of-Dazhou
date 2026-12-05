import fs from "node:fs";

const html = fs.readFileSync("index.html", "utf8");
const a = html.indexOf("const T = {");
const b = html.indexOf("const STORY = {};");
const code = html.slice(a, b);
const labelSrc = html.slice(html.indexOf("const SCENE_LABEL = {"), html.indexOf("};", html.indexOf("const SCENE_LABEL = {")) + 2);

/* 取页面里的 --pl-* 配色，深浅两套 */
function pickVars(sel) {
  const i = html.indexOf(sel);
  const j = html.indexOf("}", i);
  const block = html.slice(i, j);
  return (block.match(/--pl-[a-z-]+:\s*[^;]+;/g) || []).join("\n  ");
}
const varsDark = pickVars(":root {");
const varsLight = pickVars('html[data-theme="light"] {');

const groups = [
  ["校园", "campus"],
  ["家", "home"],
  ["城市", "city"],
  ["特殊", "special"]
];

const galleryJS = `
${code}
${labelSrc}
const GROUPS = ${JSON.stringify(groups)};
const ORDER = Object.keys(SCENE_LABEL);
const groupOf = {};
for (const [g, prefix] of GROUPS) for (const id of ORDER) if (id.includes("_" + prefix.slice(0, 4)) || id.startsWith("scene_" + prefix)) groupOf[id] = g;

function card(id, w, h) {
  return \`<figure class="card">
    <div class="art" style="--ar:\${w}/\${h}">\${plateSvg(id)}</div>
    <figcaption><b>\${SCENE_LABEL[id] || id}</b><code>\${id}</code></figcaption>
  </figure>\`;
}

const app = document.getElementById("app");
let out = \`<section class="grp"><h2>封面</h2><div class="grid">\${card("cover", 3, 2)}</div></section>\`;
for (const [g] of GROUPS) {
  const ids = ORDER.filter(id => (g === "校园" ? id.startsWith("scene_campus") : g === "家" ? id.startsWith("scene_home") : g === "城市" ? id.startsWith("scene_city") : id.startsWith("scene_special")));
  if (!ids.length) continue;
  out += \`<section class="grp"><h2>\${g} <span>\${ids.length}</span></h2><div class="grid">\${ids.map(id => card(id, 3, 2)).join("")}</div></section>\`;
}
out += \`<section class="grp"><h2>竖屏裁切预览（手机 390×844 下实际看到的部分）</h2><div class="grid tall">\${["scene_campus_classroom","scene_campus_corridor","scene_campus_basketball_court","scene_special_cinema"].map(id => card(id, 390, 500)).join("")}</div></section>\`;
app.innerHTML = out;
document.getElementById("count").textContent = ORDER.length + 1;
`;

const page = `<!doctype html>
<html lang="zh-CN" data-theme="dark" data-accent="gold">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>场景示意图 · 仲夏之后</title>
<style>
  :root {
  ${varsDark}
  --bg:#15130f; --panel:#1d1a14; --line:#3a342a; --ink:#e8e2d4; --ink-dim:#a89e8b;
  }
  html[data-theme="light"] { ${varsLight} --bg:#f4efe3; --panel:#fbf7ee; --line:#d8cfbb; --ink:#2a2620; --ink-dim:#6b6355; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--bg); color:var(--ink); font:14px/1.6 "Noto Serif SC",serif; padding:28px 22px 60px; }
  h1 { font-size:20px; letter-spacing:.14em; margin:0 0 4px; }
  .lead { color:var(--ink-dim); font-size:12px; letter-spacing:.08em; margin-bottom:24px; }
  .grp { margin:0 0 32px; }
  .grp h2 { font-size:13px; letter-spacing:.22em; color:var(--ink-dim); font-weight:400; margin:0 0 12px; padding-bottom:6px; border-bottom:1px solid var(--line); }
  .grp h2 span { color:var(--ink-dim); font-size:11px; }
  .grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(230px,1fr)); gap:14px; }
  .card { margin:0; border:1px solid var(--line); border-radius:8px; overflow:hidden; background:var(--panel); }
  .art { position:relative; aspect-ratio:3/2; overflow:hidden; }
  .art svg.plate { position:absolute; inset:0; width:100%; height:100%; }
  .tall .art { aspect-ratio:390/500; }
  figcaption { display:flex; justify-content:space-between; align-items:baseline; gap:8px; padding:7px 10px; font-size:12px; border-top:1px solid var(--line); }
  figcaption b { font-weight:400; letter-spacing:.06em; }
  code { font:10px/1 ui-monospace,monospace; color:var(--ink-dim); }
</style>
</head>
<body>
<h1>场景示意图 · 仲夏之后</h1>
<p class="lead">共 <b id="count">0</b> 张：13 章用到的 18 个场景 + 其余 30 个 + 封面。全部由几何图块拼成（非图片），随主题与主题色变色。</p>
<div id="app"></div>
<script>${galleryJS}</script>
</body>
</html>
`;

fs.mkdirSync("preview", { recursive: true });
fs.writeFileSync("preview/scenes.html", page, "utf8");
console.log("wrote preview/scenes.html", page.length, "bytes");
