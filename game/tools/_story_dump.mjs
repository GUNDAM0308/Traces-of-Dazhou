import fs from "node:fs";
import vm from "node:vm";

const ROOT = "D:/戛云旧迹";
const html = fs.readFileSync(ROOT + "/game/index.html", "utf8");
const code = html.match(/<script>([\s\S]*)<\/script>/)[1];
const q = () => ({
  appendChild(){}, removeChild(){}, setAttribute(){}, querySelectorAll: () => [],
  classList: { add(){}, remove(){} }, style: { setProperty(){} }, dataset: {},
  addEventListener(){}, set innerHTML(v){}, get innerHTML(){ return ""; }, textContent: ""
});
const ctx = {
  window: {}, document: { createElement: q, getElementById: () => q(), querySelector: () => q(),
    querySelectorAll: () => [], addEventListener(){},
    documentElement: { ...q(), style: { setProperty(){} }, dataset: {} }, body: q(), head: q() },
  localStorage: { getItem: () => null, setItem(){}, removeItem(){} },
  setTimeout, clearTimeout, setInterval: () => 0, clearInterval(){},
  requestAnimationFrame: () => 0, cancelAnimationFrame(){},
  console, location: { hash: "", search: "" }, navigator: { userAgent: "node", languages: ["zh-CN"] },
  matchMedia: () => ({ matches: false, addEventListener(){} })
};
ctx.window = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx);
const J = ctx.__JIayun;

const OUT = ROOT + "/.tmp_reading/story";
fs.mkdirSync(OUT, { recursive: true });

const NODES = J.NODES, STORY = J.STORY;
const routeOf = (id) => {
  const m = id.match(/^c\d+_([BCDE])\d/);
  if (m) return m[1];
  if (/^c\d+_dc/.test(id) || /^c11_00/.test(id)) return "A"; // 代码入口，算主线
  if (/^se_/.test(id)) return "SE";
  return "A";
};
const dateOf = (id) => {
  try { return J.dateOfNode ? J.dateOfNode(id) : ""; } catch (e) { return ""; }
};
const chOf = (id) => {
  const n = NODES[id];
  return n && n.ch ? n.ch : (id.match(/^c(\d+)_/) ? +id.match(/^c(\d+)_/)[1] : 0);
};

function dumpNode(id) {
  const n = NODES[id], st = STORY[id];
  const L = [];
  const scene = n.scene ? (J.SCENE_LABEL[n.scene] || n.scene) : "—";
  L.push(`### ${id}  第${chOf(id)}章 · ${scene}` + (dateOf(id) ? ` · ${dateOf(id)}` : ""));
  const meta = [];
  if (n.at && n.at.length) meta.push("在场：" + n.at.join("、"));
  if (n.when) meta.push("条件：" + JSON.stringify(n.when));
  if (n.next) meta.push("next→" + n.next);
  if (n.nextWhen) meta.push("nextWhen:" + JSON.stringify(n.nextWhen));
  if (n.fx) meta.push("fx:" + JSON.stringify(n.fx));
  if (n.set) meta.push("set:" + JSON.stringify(n.set));
  if (meta.length) L.push("> " + meta.join("　"));
  if (!st) { L.push("（无正文）"); L.push(""); return L.join("\n"); }
  for (const line of st.text) L.push(line);
  if (n.choices && n.choices.length) {
    L.push("");
    L.push("**选项**");
    for (const c of n.choices) {
      const bits = [];
      if (c.fx) bits.push("fx " + JSON.stringify(c.fx));
      if (c.set) bits.push("set " + JSON.stringify(c.set));
      if (c.when) bits.push("when " + JSON.stringify(c.when));
      L.push(`- [${c.id}] ${st.ch && st.ch[c.id] ? st.ch[c.id] : "（缺文案）"} → ${c.to}${bits.length ? "　· " + bits.join("　") : ""}`);
    }
  }
  L.push("");
  return L.join("\n");
}

// 按线路 + 章分文件
const groups = { A: {}, B: {}, C: {}, D: {}, E: {}, SE: {} };
for (const id of Object.keys(NODES)) {
  const r = routeOf(id);
  if (!groups[r]) continue;
  const ch = chOf(id);
  groups[r][ch] = groups[r][ch] || [];
  groups[r][ch].push(id);
}
const names = { A: "A_", B: "B_", C: "C_", D: "D_", E: "E_", SE: "SE_" };
for (const r of Object.keys(groups)) {
  for (const ch of Object.keys(groups[r]).sort((a, b) => a - b)) {
    const ids = groups[r][ch];
    const body = ids.map(dumpNode).join("\n");
    const f = `${OUT}/${names[r]}ch${String(ch).padStart(2, "0")}.txt`;
    fs.writeFileSync(f, `# ${r} 线 第 ${ch} 章（${ids.length} 个节点）\n\n` + body, "utf8");
  }
}

// 结局
const eLines = [];
for (const key of Object.keys(J.ENDING_TEXT || {})) {
  const e = J.ENDING_TEXT[key];
  eLines.push(`## 结局 ${key}　${e.title || ""}　${e.tag || ""}`);
  eLines.push("类型：" + (e.type || "") + "　条件：" + (e.cond || ""));
  for (const p of e.body || []) eLines.push(p);
  eLines.push("");
}
fs.writeFileSync(OUT + "/Z_endings.txt", eLines.join("\n"), "utf8");

// 插曲
const iLines = [];
for (const it of J.INTERLUDES || []) {
  const n = NODES[it.node];
  iLines.push(`## 插曲 ${it.id} → ${it.node}　场景：${n ? (J.SCENE_LABEL[n.scene] || n.scene) : "?"}　落点：${JSON.stringify(it.at)}　条件：${JSON.stringify(it.when || null)}`);
  for (const line of (STORY[it.node] ? STORY[it.node].text : ["（无正文）"])) iLines.push(line);
  iLines.push("");
}
fs.writeFileSync(OUT + "/Z_interludes.txt", iLines.join("\n"), "utf8");

// 索引
const idx = [];
let chars = 0, lines = 0;
for (const [id, s] of Object.entries(STORY)) { chars += s.text.join("").length; lines += s.text.length; }
idx.push(`节点 ${Object.keys(NODES).length}　字幕节点 ${Object.keys(STORY).length}　正文 ${chars} 字 / ${lines} 行　版本 ${J.VERSION}`);
for (const f of fs.readdirSync(OUT)) idx.push("- " + f);
fs.writeFileSync(OUT + "/Z_index.txt", idx.join("\n"), "utf8");
console.log(idx.join("\n"));
