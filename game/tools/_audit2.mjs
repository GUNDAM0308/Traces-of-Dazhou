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
const N = J.NODES, S = J.STORY;
const out = [];
const say = (s) => out.push(s);
const ids = Object.keys(N);

// ---------- 1. 出口完整性 ----------
const badEdges = [];
for (const id of ids) {
  const n = N[id];
  const targets = [];
  if (n.next) targets.push(n.next);
  for (const [, t] of (n.nextWhen || [])) targets.push(t);
  for (const c of (n.choices || [])) if (c.to && c.to !== "#stay") targets.push(c.to);
  for (const t of targets) if (!N[t]) badEdges.push(`${id} -> ${t}`);
}
say(`1. 出口指向不存在的节点：${badEdges.length ? badEdges.join("；") : "无"}`);

// ---------- 2. 可达性（含动态入口） ----------
const reach = new Set();
const queue = [J.START_NODE, "c11_00", "c7_01", "c7_B1", "c7_C1", "c7_D1", "c7_E1",
  "c12_01", "c12_B1", "c12_C1", "c12_D1", "c12_E1"];
for (const it of J.INTERLUDES || []) queue.push(it.node);
["c11_dc1", "c11_dc2", "c11_dc3"].forEach(x => queue.push(x));
while (queue.length) {
  const id = queue.shift();
  if (!id || reach.has(id) || !N[id]) continue;
  reach.add(id);
  const n = N[id];
  if (n.next) queue.push(n.next);
  for (const [, t] of (n.nextWhen || [])) queue.push(t);
  for (const c of (n.choices || [])) if (c.to && c.to !== "#stay") queue.push(c.to);
}
const unreachable = ids.filter(id => !reach.has(id));
say(`2. 不可达节点：${unreachable.length ? unreachable.join(",") : "无"}`);

// ---------- 3. 选项文案 / 回应 ----------
const noCh = [], noReply = [];
for (const id of ids) {
  const n = N[id], st = S[id];
  for (const c of (n.choices || [])) {
    if (!st || !st.ch || !st.ch[c.id]) noCh.push(`${id}:${c.id}`);
    if (c.to === "#stay" && !(c.reply || (J.REPLY && J.REPLY[`${id}:${c.id}`]))) noReply.push(`${id}:${c.id}`);
    if (!c.to) noCh.push(`${id}:${c.id}(无去处)`);
  }
}
say(`3. 选项缺文案：${noCh.length ? noCh.join(",") : "无"}`);
say(`4. #stay 选项缺回应：${noReply.length ? noReply.join(",") : "无"}`);

// ---------- 4. 说话人占位符 ----------
const hardSpeakers = [];
for (const [id, st] of Object.entries(S)) {
  for (const line of st.text) {
    if (/^(父亲|母亲|妈妈|妈妈)：/.test(line)) hardSpeakers.push(`${id}「${line.slice(0, 18)}」`);
  }
}
say(`5. 硬编码父母称呼：${hardSpeakers.length ? hardSpeakers.join("；") : "无"}`);

// ---------- 5. 重复句（跨节点） ----------
const map = new Map();
for (const [id, st] of Object.entries(S)) {
  for (const line of st.text) {
    const t = line.replace(/[（）\s]/g, "");
    if (t.length < 10) continue;
    if (!map.has(t)) map.set(t, []);
    map.get(t).push(id);
  }
}
const dups = [...map.entries()].filter(([, v]) => v.length > 1);
say(`6. 跨节点完全重复的句子（≥10 字）：${dups.length ? dups.map(([t, v]) => v.join("/") + "「" + t.slice(0, 16) + "」").join("；") : "无"}`);

// ---------- 6. 在场字段 vs 正文提到的人 ----------
const CHARS = [["赵清和", "A"], ["绫见澪", "B"], ["周雨桐", "C"], ["陈小满", "D"], ["祁野", "E"],
  ["刘一鸣", "刘一鸣"], ["何静", "he_jing"], ["王砚舟", "王砚舟"], ["张乐川", "张乐川"], ["何川", "he_chuan"]];
const atIssues = [];
for (const id of ids) {
  const n = N[id], st = S[id];
  if (!n.at || !st) continue;
  const text = st.text.join("\n");
  const atSet = new Set(n.at);
  for (const [name, key] of CHARS) {
    const mentioned = text.includes(name) || text.includes(key + "：");
    const inAt = atSet.has(key);
    if (key === "A" && atSet.has("A")) continue;
    if (mentioned && !inAt) atIssues.push(`${id} 提到${name}但不在场[${n.at.join(",")}]`);
  }
}
say(`7. 在场字段可疑：${atIssues.length ? atIssues.slice(0, 20).join("；") + (atIssues.length > 20 ? ` …共 ${atIssues.length} 条` : "") : "无"}`);

// ---------- 7. 天数/日期硬数字 ----------
const numIssues = [];
for (const [id, st] of Object.entries(S)) {
  for (const line of st.text) {
    const m = line.match(/(一百[零一二三四五六七八九十百]+|七十[零一二三四五六七八九]|六十[零一二三四五六七八九]|五十[零一二三四五六七八九]|[0-9]{2,3})\s*天/);
    if (m && /还有|剩/.test(line)) numIssues.push(`${id}「${line.slice(0, 24)}」`);
  }
}
say(`8. 倒计时天数句：${numIssues.join("；") || "无"}`);

// ---------- 8. E 线性别 ----------
const eIssues = [];
for (const id of ids.filter(x => /_E\d/.test(x))) {
  const st = S[id]; if (!st) continue;
  for (const line of st.text) if (/她/.test(line)) eIssues.push(`${id}「${line.slice(0, 20)}」`);
}
say(`9. E 线正文明写「她」的行：${eIssues.join("；") || "无"}`);

// ---------- 9. 场景使用与插曲 ----------
const used = new Set();
for (const id of ids) if (N[id].scene) used.add(N[id].scene);
const unused = Object.keys(J.SCENE_LABEL).filter(s => !used.has(s));
say(`10. 空置场景：${unused.length ? unused.join(",") : "无"}`);
const itlIssues = [];
for (const it of J.INTERLUDES || []) {
  const ats = Array.isArray(it.at) ? it.at : [it.at];
  for (const a of ats) if (!N[a]) itlIssues.push(`${it.id} 落点 ${a} 不存在`);
  const n = N[it.node];
  if (!n) itlIssues.push(`${it.id} 节点 ${it.node} 不存在`);
  else if (!S[it.node] || S[it.node].text.length < 6) itlIssues.push(`${it.id} 正文不足 6 行`);
  else if (n.next && !ats.includes(n.next) && !N[n.next]) itlIssues.push(`${it.id} 返回目标 ${n.next} 不存在`);
}
say(`11. 插曲问题：${itlIssues.join("；") || "无"}`);

// ---------- 10. 结局完整性 ----------
const endIssues = [];
for (const [k, e] of Object.entries(J.ENDING_TEXT || {})) {
  if (!e.title) endIssues.push(`${k} 无标题`);
  if (!Array.isArray(e.body) || e.body.length < 3) endIssues.push(`${k} 正文不足 3 段`);
  if (e.body && e.body.some(p => p.length < 10)) endIssues.push(`${k} 有短段`);
}
say(`12. 结局问题：${endIssues.join("；") || "无"}`);

// ---------- 11. 分章字数 ----------
const byCh = {};
for (const [id, st] of Object.entries(S)) {
  const m = id.match(/^c(\d+)_/);
  const ch = m ? +m[1] : 0;
  byCh[ch] = (byCh[ch] || 0) + st.text.join("").length;
}
say("13. 分章字数：" + Object.keys(byCh).sort((a, b) => a - b).map(k => `${k}:${byCh[k]}`).join(" "));

// ---------- 12. 关键词自检 ----------
const kw = [["体校", "D 线不该读体校"], ["东莞", "应统一成都"], ["二胡", "B 线是小提琴"], ["北京", "c13 不该预写北京"],
  ["十点四十", "旧时间"], ["一百五十七", "应为 155"], ["县医院", "应为中心医院"], ["工地上", "父亲不是工地"],
  ["安康", "应改南充/渠县"], ["高二（3）班", "应高一"], ["第四排靠门", "陈小满座位"], ["八月中走", "日期口径"]];
const kwHits = [];
for (const [w, why] of kw) {
  for (const [id, st] of Object.entries(S)) {
    for (const line of st.text) if (line.includes(w)) kwHits.push(`${id}「${w}」${line.slice(0, 22)}（${why}）`);
  }
}
say(`14. 关键词命中：${kwHits.slice(0, 15).join("；") || "无"}${kwHits.length > 15 ? ` …共 ${kwHits.length}` : ""}`);

fs.mkdirSync(ROOT + "/.tmp_reading", { recursive: true });
fs.writeFileSync(ROOT + "/.tmp_reading/audit2.txt", out.join("\n") + "\n", "utf8");
console.log(out.join("\n"));
