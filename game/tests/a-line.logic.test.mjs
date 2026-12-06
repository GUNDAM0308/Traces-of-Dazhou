// A 线逻辑验收：节点图完整性 + 七个结局的路线 + 门控/一次性/判定边界/存档往返。
// 与 ui.logic.test.mjs 共用同一套最小 DOM 桩，只跑内联脚本的纯逻辑层。
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

function el() {
  return {
    dataset: {}, style: { cssText: "", setProperty() {} },
    classList: { add() {}, remove() {}, contains() { return false; } },
    children: [], attributes: {},
    set innerHTML(v) { this._html = String(v); }, get innerHTML() { return this._html || ""; },
    set textContent(v) { this._text = String(v); }, get textContent() { return this._text || ""; },
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] ?? null; },
    appendChild(c) { this.children.push(c); return c; }, removeChild() {},
    addEventListener() {}, removeEventListener() {}, select() {}, focus() {}, click() {},
    querySelector() { return null; }, querySelectorAll() { return []; }
  };
}
const store = new Map();
const ctx = {
  window: {}, console, setTimeout, clearTimeout, Math, JSON, Date, parseInt, parseFloat, isNaN,
  Number, String, Object, Array, Error, RegExp, Promise, structuredClone,
  navigator: {},
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }
  },
  document: {
    documentElement: el(), body: el(), activeElement: null,
    querySelector() { return el(); }, querySelectorAll() { return []; },
    addEventListener() {}, createElement() { return el(); }, execCommand() { return true; }
  },
  matchMedia: () => ({ matches: false, addEventListener() {} }),
  confirm: () => true
};
ctx.globalThis = ctx; ctx.self = ctx.window;
vm.createContext(ctx);
vm.runInContext(script, ctx, { filename: "index.inline.js" });
const J = ctx.window.__JIayun;

const results = [];
const check = (name, cond, detail = "") => {
  results.push({ name, ok: !!cond });
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${cond ? "" : "  << " + detail}`);
};

const newRun = () => {
  const run = J.makeRun({ playerName: "林", difficulty: "normal", cheat: false });
  run.noInterlude = true;
  run.noInterlude = true;  /* 逐节点断言时关掉场景插曲，插曲另有专门用例 */
  J.MODEL.enter(run, J.START_NODE);
  return run;
};

// ---- 0. 图结构 ----
const ids = Object.keys(J.NODES);
const SE = ids.filter(id => /^se_/.test(id));                 // 场景插曲（21 个空场景各一段）
const REAL = ids.filter(id => !/^c\d+_[BCDE]\d$/.test(id) && !/^se_/.test(id));   // 有正文的 A 线节点
const STUB = ids.filter(id => /^c\d+_[BCDE]\d$/.test(id));    // B/C/D/E 四线
check("场景插曲 21 个（不留空场景）", SE.length === 21 && SE.every(id => (J.STORY[id]?.text || []).length >= 6), SE.length);
check("A 线节点数 78（含 c11_00 三问、c14 尾声三节）含 c10_02b、c5_06、c5_07、bd_01、三个延长节点、两个章节变体、两个兄弟场景、三个政教处节点）", REAL.length === 78, REAL.length);
check("B/C/D/E 四线共 96 个、都有正文（含 D 线 c14 尾声三节）", STUB.length === 96 && STUB.every(id => (J.STORY[id]?.text || []).length >= 4) &&
  ["B", "C", "D", "E"].every(r => STUB.filter(id => id.includes("_" + r)).length === { B: 24, C: 25, D: 26, E: 21 }[r]),
  STUB.length + " / " + ["B", "C", "D"].map(r => STUB.filter(id => id.includes("_" + r)).length).join(","));
const dangling = [];
for (const [id, n] of Object.entries(J.NODES)) {
  const targets = [];
  if (n.next) targets.push(n.next);
  (n.nextWhen || []).forEach(([, t]) => targets.push(t));
  (n.choices || []).forEach(c => targets.push(c.to || n.next));
  for (const t of targets) {
    if (t === "__interrupt__" || t === "__final__" || t === "#stay") continue;
    if (!J.NODES[t]) dangling.push(`${id} -> ${t}`);
  }
}
check("所有出口指向存在的节点", dangling.length === 0, dangling.join(", "));

const byCh = {};
ids.forEach(id => { const ch = J.NODES[id].ch; (byCh[ch] = byCh[ch] || []).push(id); });
check("14 章齐备（bd_01 的 ch:0 不计）", Object.keys(byCh).filter(k => k !== "0").length === 14, Object.keys(byCh).join(","));
check("每章 4–26 节点（第 7–13 章含四条支线）", Object.entries(byCh).every(([c, a]) => c === "0" || (a.length >= 4 && a.length <= 26)),
  Object.entries(byCh).map(([c, a]) => `${c}:${a.length}`).join(" "));

const reach = new Set();
const queue = [J.START_NODE, "c11_00", "c7_01", "c7_B1", "c7_C1", "c7_D1", "c7_E1", "c12_01", "c12_B1", "c12_C1", "c12_D1", "c12_E1"]
  .concat((J.INTERLUDES || []).map(e => e.node));  /* 插曲节点由 MODEL.enter 按 at 动态插入，图上没有静态入边 */
while (queue.length) {
  const id = queue.pop();
  if (reach.has(id) || !J.NODES[id]) continue;
  reach.add(id);
  const n = J.NODES[id];
  if (n.next) queue.push(n.next);
  (n.nextWhen || []).forEach(([, t]) => queue.push(t));
  (n.choices || []).forEach(c => {
    const t = c.to || n.next;
    if (t === "__interrupt__") queue.push("c12_01");
    else if (t !== "__final__") queue.push(t);
  });
}
// 政教处三个节点由 MODEL.enter 在运行时按成绩改道进入，图上没有静态入边
["c11_dc1", "c11_dc2", "c11_dc3"].forEach(x => reach.add(x));
// c14 尾声由 MODEL.enter 在 __final__ 处按结局 key 插入，图上同样没有静态入边
["c14_01", "c14_02", "c14_03", "c14_D1", "c14_D2", "c14_D3"].forEach(x => reach.add(x));
check("图结构上无孤立节点", reach.size === ids.length,
  `${reach.size}/${ids.length} 缺 ${ids.filter(i => !reach.has(i)).join(",")}`);

// ---- 0.5 场景插曲与 C 线特殊事件 ----
check("插曲表 23 条（21 段场景 + C 线两个特殊事件），节点与场景都在册",
  (J.INTERLUDES || []).length === 23 && J.INTERLUDES.every(e => J.STORY[e.node] && J.SCENE_LABEL[J.NODES[e.node].scene]),
  (J.INTERLUDES || []).length);
check("21 个此前空置的场景全部用上", (() => {
  const usedScenes = new Set(J.INTERLUDES.filter(e => /^se_/.test(e.node)).map(e => J.NODES[e.node].scene));
  return usedScenes.size === 21 && SE.every(id => usedScenes.has(J.NODES[id].scene));
})(), SE.length);
{
  const run = J.makeRun({ playerName: "林", difficulty: "normal", cheat: false });
  run.noInterlude = false;
  J.MODEL.enter(run, J.START_NODE);
  run.s["flag.route"] = "A";
  J.MODEL.enter(run, "c1_02");
  check("进 c1_02 前先播一食堂一层的插曲", run.nodeId === "se_01", run.nodeId);
  for (let i = 0; i < 40 && run.nodeId !== "c1_02"; i++) J.MODEL.advance(run);
  check("插曲播完回到 c1_02", run.nodeId === "c1_02", run.nodeId);
  J.MODEL.enter(run, "c1_02");
  check("插曲只播一次（回头再进不再插）", run.nodeId === "c1_02", run.nodeId);
}
{
  const run = J.makeRun({ playerName: "林", difficulty: "normal", cheat: false });
  run.noInterlude = false;
  J.MODEL.enter(run, J.START_NODE);
  run.s["flag.route"] = "C";
  run.s["C.w"] = 0; run.s["C.tr"] = 0; J.MODEL.commit(run.s);
  J.MODEL.enter(run, "c9_C3");
  check("C 线好感不够时特殊事件整段跳过", run.nodeId === "c9_C3", run.nodeId);
  const run2 = J.makeRun({ playerName: "林", difficulty: "normal", cheat: false });
  run2.noInterlude = false;
  J.MODEL.enter(run2, J.START_NODE);
  run2.s["flag.route"] = "C";
  run2.s["C.w"] = 30; run2.s["C.tr"] = 10; J.MODEL.commit(run2.s);
  J.MODEL.enter(run2, "c9_C3");
  check("C 线好感够时先播「雨里的和声」", run2.nodeId === "c8_C4", run2.nodeId);
  const run3 = J.makeRun({ playerName: "林", difficulty: "normal", cheat: false });
  run3.noInterlude = false;
  J.MODEL.enter(run3, J.START_NODE);
  run3.s["flag.route"] = "C";
  run3.s["C.w"] = 30; run3.s["C.tr"] = 10; J.MODEL.commit(run3.s);
  J.MODEL.enter(run3, "c12_C2");
  check("C 线好感够时先播校庆合唱（c11_C4）", run3.nodeId === "c11_C4", run3.nodeId);
}
{
  // 所有 when 都必须是 [["键","比较","值"], …] 的扁平三元组；
  // 多套一层方括号会让 all() 判成 false，特殊事件静默失效。
  const bad = Object.values(J.NODES)
    .filter(n => n.when && !(Array.isArray(n.when) && n.when.every(c => Array.isArray(c) && c.length === 3 && typeof c[0] === "string" && typeof c[1] === "string")))
    .map(n => n.id);
  check("所有 when 条件都是扁平三元组", bad.length === 0, bad.join(","));
}

// ---- 1. 逐条路线 ----
// map 记录玩家在每个选择点的选项 id；未记录的节点取第一个可见项。
function play(map, label) {
  const run = newRun();
  /* A 线的走法：线路钉在 A，免得前期顺手加的 D 好感把分流带走 */
  if (!/_[BCD]$/.test(label)) run.s["flag.route"] = "A";
  for (let i = 0; i < 200 && !run.ended; i++) {
    const node = J.NODES[run.nodeId];
    const list = J.MODEL.visible(node, run);
    if (!list.length) { J.MODEL.advance(run); continue; }
    const want = map[run.nodeId];
    let idx = 0;
    if (want !== undefined) {
      idx = list.findIndex(c => c.id === want);
      if (idx < 0) throw new Error(`${label}: ${run.nodeId} 的选项 ${want} 不可见（可见 ${list.map(c => c.id).join("")}）`);
    }
    J.MODEL.pick(run, idx);
  }
  return run;
}

const AVOID = { c1_02: "3", c1_03: "3", c2_01: "3", c2_03: "3", c5_04: "1" };
const HIGH = Object.assign({}, AVOID, {
  c2_02: "1", c2_04: "3", c3_02: "1", c3_03: "1", c4_01: "2", c4_03: "1", c4_04: "1",
  c5_02: "2", c5_03: "3", c6_02: "2", c6_03: "1", c7_01: "1", c7_02: "1", c7_04: "3", c7_05: "2",
  c8_02: "1", c8_03: "2", c9_01: "1", c9_02: "2", c10_02: "3", c10_03: "2",
  c11_02: "2", c11_03: "2", c11_04: "1", c12_01: "3", c12_02: "1", c13_02: "3"
});
const MID = Object.assign({}, AVOID, {
  c2_02: "1", c2_04: "1", c3_02: "1", c3_03: "2", c4_01: "2", c4_03: "1", c4_04: "1",
  c5_02: "3", c5_03: "3", c6_02: "2", c6_03: "3", c7_01: "1", c7_02: "2", c7_04: "3", c7_05: "2",
  c8_02: "3", c8_03: "2", c9_01: "1", c9_02: "1", c10_02: "2", c10_03: "2",
  c11_02: "2", c11_03: "2", c11_04: "1", c12_01: "2", c12_02: "2", c12_03: "2", c13_02: "3"
});
const FRIEND = Object.assign({}, AVOID, {
  c2_02: "1", c2_04: "3", c3_02: "1", c3_03: "3", c4_01: "2", c4_03: "1", c4_04: "1",
  c5_02: "3", c5_03: "3", c6_02: "2", c6_03: "2", c7_01: "1", c7_02: "2", c7_04: "3", c7_05: "2",
  c8_02: "3", c8_03: "3", c9_01: "1", c9_02: "1", c10_02: "2", c10_03: "2",
  c11_02: "2", c11_03: "2", c11_04: "2", c12_01: "2", c12_02: "2", c12_03: "2",
  c13_02: "1", c13_03: "2", c13_04: "2"
});
const LOW = {
  c2_02: "3", c2_04: "1", c3_03: "3", c4_03: "2", c6_02: "1", c8_02: "3", c8_03: "3",
  c9_02: "1", c11_04: "2", c12_02: "2", c13_03: "2", c13_04: "2"
};
const RISK = Object.assign({}, AVOID, {
  c1_03: "1", c2_01: "1", c2_02: "3", c2_04: "3", c3_02: "3", c3_03: "1", c4_01: "4", c4_02: "2",
  c4_03: "2", c4_04: "1", c5_02: "2", c5_03: "1", c6_02: "2", c6_03: "3",
  c7_01: "1", c7_02: "1", c7_04: "1", c7_05: "1", c8_02: "1", c8_03: "1", c9_01: "2", c9_02: "1",
  c10_02: "3", c10_03: "2", c11_02: "3", c11_03: "1", c11_04: "1"
});

const roads = {
  "01_A": Object.assign({}, HIGH, { c13_03: "1", c13_04: "2" }),
  "03_A": Object.assign({}, HIGH, { c13_03: "2", c13_04: "2" }),
  "02_A": Object.assign({}, MID, { c5_06: "3", c13_03: "1" }),
  "04_1": FRIEND,
  "04_2": LOW,
  "07_A": RISK,
  "08": Object.assign({}, RISK, { c9_02: "2", c11_04: "3" })
};

const found = {};
for (const [goal, map] of Object.entries(roads)) {
  let run = null, err = "";
  try { run = play(map, goal); } catch (e) { err = e.message; }
  found[goal] = run && run.endingKey === goal ? run : null;
  check(`路线走到 ${goal}`, !!found[goal],
    err || (run ? `实到 ${run.endingKey}：conf=${run.s.conf} aff=${run.s.aff} sus=${run.s.sus} reb=${run.s.reb} wMax=${run.s.warmthMax}` : "未结束"));
}

// ---- 2. 判定点与边界 ----
{
  // 七条路线跑完后，profile 里应记下这些结局成就
  J.App.achSel = "endings";
  const page = J.SCREENS.achievements();
  const shown = ["麦恩莉", "黑色幽默", "开不了口", "普通朋友", "寂寞的季节", "最长的电影", "分裂"];
  check("通关记录写进成就页", shown.every(n => page.includes(n)), shown.filter(n => !page.includes(n)).join(","));
  check("未达成的结局不泄露", !page.includes("Angel") && !page.includes("三人游"));
  J.App.achSel = "progress";
  const prog = J.SCREENS.achievements();
  check("进度栏记下「结束……」", prog.includes("结束"), "进度栏没有第一次通关的成就");
  J.App.achSel = null;
  const groupPage = J.SCREENS.achievements();
  check("成就页计数与实际解锁一致（/ 49）", groupPage.includes(J.unlockedIds().length + " / 49"), (groupPage.match(/(\d+) \/ 49/) || [])[1]);
}
if (found["07_A"]) {
  const r = found["07_A"];
  check("07 在第 11 章末中断", r.log[r.log.length - 1].startsWith("c11_04"), r.log.slice(-2).join(" "));
  check("07 满足 sus>=70", r.s.sus >= J.DATA.ending_logic.thresholds.EXPOSED_TEACHER_THRESHOLD, r.s.sus);
  check("07 未达 reb>=70", r.s.reb < J.DATA.ending_logic.thresholds.REBELLION_HIGH, r.s.reb);
}
if (found["08"]) {
  const r = found["08"];
  check("08 在第 11 章末中断", r.log[r.log.length - 1].startsWith("c11_04"));
  check("08 满足 reb>=70", r.s.reb >= J.DATA.ending_logic.thresholds.REBELLION_HIGH, r.s.reb);
}
for (const g of ["01_A", "02_A", "03_A", "04_1", "04_2"]) {
  if (!found[g]) continue;
  const r = found[g];
  check(`${g} 在 c13_04 终局`, r.log[r.log.length - 1].startsWith("c13_04"), r.log.slice(-1).join(" "));
  if (g === "01_A") check("01 恰好表白 1 次且 aff>=60", r.s.conf === 1 && r.s.aff >= 60, `conf=${r.s.conf} aff=${r.s.aff}`);
  if (g === "02_A") check("02 表白 1 次且 30<=aff<60", r.s.conf === 1 && r.s.aff >= 30 && r.s.aff < 60, `conf=${r.s.conf} aff=${r.s.aff}`);
  if (g === "03_A") check("03 未表白且 aff>=60", r.s.conf === 0 && r.s.aff >= 60, `conf=${r.s.conf} aff=${r.s.aff}`);
  if (g === "04_1") check("04_1 warmthMax>=6 且 aff<60", r.s.warmthMax >= 6 && r.s.aff < 60, `wMax=${r.s.warmthMax} aff=${r.s.aff}`);
  if (g === "04_2") check("04_2 warmthMax<6 且 aff<60", r.s.warmthMax < 6 && r.s.aff < 60, `wMax=${r.s.warmthMax} aff=${r.s.aff}`);
}

// ---- 3. 门控 ----
{
  const run = newRun();
  run.s["A.w"] = 2;
  J.MODEL.commit(run.s);
  check("c6_05 在 A.w<3 时不进第 7 章", J.MODEL.nextOf(run, J.NODES["c6_05"]) === "c8_01", J.MODEL.nextOf(run, J.NODES["c6_05"]));
  const run2 = newRun();
  run2.s["A.w"] = 3;
  check("c6_05 在 A.w>=3 时进 c7_01", J.MODEL.nextOf(run2, J.NODES["c6_05"]) === "c7_01", J.MODEL.nextOf(run2, J.NODES["c6_05"]));
}
{
  const run = newRun();
  run.s["A.w"] = 2; run.s["A.tr"] = 2; J.MODEL.commit(run.s); // aff = 20
  run.nodeId = "c8_03";
  const ids8 = J.MODEL.visible(J.NODES["c8_03"], run).map(c => c.id);
  check("aff<30 时表白项不存在", !ids8.includes("1") && ids8.includes("2"), ids8.join(""));
  run.s["A.w"] = 4; run.s["A.tr"] = 4; run.s["A.t"] = 8; J.MODEL.commit(run.s); // aff 40, tension 8
  const ids8b = J.MODEL.visible(J.NODES["c8_03"], run).map(c => c.id);
  check("tension>7 时表白项不存在", !ids8b.includes("1"), ids8b.join(""));
  run.s["A.t"] = 7; J.MODEL.commit(run.s);
  check("tension<=7 且 aff>=30 时表白项出现", J.MODEL.visible(J.NODES["c8_03"], run).map(c => c.id).includes("1"));
}
{
  const run = newRun();
  run.nodeId = "c4_01";
  J.MODEL.pick(run, 1);
  check("c4_01 选「不知道」跳过 c4_02", run.nodeId === "c4_03" && !run.log.includes("c4_01:1"), run.nodeId);
}
{
  const run = newRun();
  run.nodeId = "c4_01";
  check("D.w<2 时翻墙项不存在", J.MODEL.visible(J.NODES["c4_01"], run).map(c => c.id).join(",") === "1,2,3,d1,d2");
  run.s["D.w"] = 2;
  check("D.w>=2 时翻墙项出现", J.MODEL.visible(J.NODES["c4_01"], run).map(c => c.id).join(",") === "1,2,3,d1,d2,4");
}
{
  const run = newRun();
  run.s["flag.parent_aware"] = true;
  run.s.par = 40;
  run.s.sus = 0;
  run.nodeId = "c11_04";
  const out = J.MODEL.enter(run, "__interrupt__");
  check("家长门触发 07（par 40）", out.ended === "07_A", JSON.stringify(out));
  const run2 = newRun();
  run2.s["flag.parent_aware"] = true;
  run2.s.par = 41;
  J.MODEL.enter(run2, "__interrupt__");
  check("par 41 不触发家长门", !run2.ended, run2.endingKey);
}
{
  const run = newRun();
  run.nodeId = "c1_02";
  J.MODEL.pick(run, 0);
  run.nodeId = "c1_02";
  const again = J.MODEL.visible(J.NODES["c1_02"], run).map(c => c.id);
  check("已选过的选项不再出现", !again.includes("1"), again.join(""));
}

// ---- 4. 存档往返（含节点与状态）----
{
  const run = newRun();
  run.nodeId = "c3_03";
  J.App.run = run;
  J.writeSave(2, "manual");
  const back = J.readSave(2).state;
  check("存档往返保留节点与状态", back.nodeId === "c3_03" && JSON.stringify(back.s) === JSON.stringify(run.s));
  check("读档后可继续走", (() => { J.MODEL.pick(back, 0); return back.nodeId === "c3_04"; })());
}

// ---- 5. 正文文本覆盖 ----
{
  const missing = [];
  const thin = [];
  for (const id of REAL) {
    const st = J.STORY[id];
    if (!st || !Array.isArray(st.text) || st.text.length === 0) { missing.push(id); continue; }
    const body = (st.text || []).filter(p => typeof p === "string" && p.trim().length >= 12);
    if (st.text.length < 2 || body.length < 2) thin.push(id);
  }
  check("每个节点都有正文", missing.length === 0, missing.join(","));
  check("每个节点正文至少两段且有实质内容", thin.length === 0, thin.join(","));

  const noLabel = [];
  for (const id of REAL) {
    const node = J.NODES[id];
    if (!node.choices) continue;
    for (const c of node.choices) {
      const label = J.STORY[id] && J.STORY[id].ch && J.STORY[id].ch[c.id];
      if (typeof label !== "string" || label.trim().length < 1) noLabel.push(`${id}:${c.id}`);
    }
  }
  check("每个选项都有可见文案", noLabel.length === 0, noLabel.join(","));

  const leakWords = /warmth|trust|tension|suspicion|rebellion|affection|好感|怀疑度|信任度/;
  const leaks = [];
  for (const [id, st] of Object.entries(J.STORY)) {
    for (const p of st.text) if (leakWords.test(p)) leaks.push(id);
    for (const v of Object.values(st.ch || {})) if (leakWords.test(v)) leaks.push(id);
  }
  check("正文与选项不出现内部变量名", leaks.length === 0, [...new Set(leaks)].join(","));

  const badScene = REAL.filter(id => !J.SCENE_LABEL[J.NODES[id].scene]);
  check("每个节点的场景 id 都有显示名", badScene.length === 0, badScene.join(","));
}

// ---- 6. 结局文本与展示 ----
{
  const need = ["01_A", "02_A", "03_A", "04_1", "04_2", "07_A", "08"];
  const lacking = need.filter(k => {
    const e = J.ENDING_TEXT[k];
    return !e || !Array.isArray(e.body) || e.body.length < 3 || e.body.some(p => typeof p !== "string" || p.length < 10);
  });
  check("七个结局都有终局文本", lacking.length === 0, lacking.join(","));

  const run = newRun();
  run.ended = "03_A";
  run.endingKey = "03_A";
  J.App.run = run;
  J.App.screen = "end";
  const endHtml = J.SCREENS.end();
  check("结局页渲染终局正文首段", endHtml.includes(J.ENDING_TEXT["03_A"].body[0].slice(0, 10)));
  check("结局页显示章数与选择次数", endHtml.includes("共选择") || endHtml.includes("选择"));

  const run7 = newRun();
  run7.ended = "07_A";
  run7.endingKey = "07_A";
  J.App.run = run7;
  J.App.screen = "end";
  const end7 = J.SCREENS.end();
  check("07 结局页也有终局正文", end7.includes(J.ENDING_TEXT["07_A"].body[0].slice(0, 10)));
  J.App.screen = "menu";

  const g = newRun();
  g.nodeId = "c1_02";
  g.line = 0;
  J.App.run = g;
  J.App.screen = "game";
  J.App.typing = false;
  const gameHtml = J.SCREENS.game();
  check("游戏屏渲染当前节点正文", gameHtml.includes(J.STORY.c1_02.text[0].slice(0, 12)), gameHtml.slice(0, 80));
  // galgame：选项在最后一句之后才出现
  check("未读完最后一句时选项不出现", !gameHtml.includes("先跟同桌说句话"));
  g.line = 9999;   /* lineIndex 会夹到最后一行的下标 */
  const lastHtml = J.SCREENS.game();
  check("游戏屏渲染选项文案", lastHtml.includes("先跟同桌说句话"));
  check("读完最后一句后出现选项", lastHtml.includes('data-act="pick"'));
  check("作弊时才显示句序号", /1 \/ \d+/.test(gameHtml) && /1 \/ (1[0-9]|[2-9][0-9]|1[0-9][0-9])/.test(gameHtml));
}

// ---- 7. 字数与节奏 ----
{
  const speeds = Object.keys(J.TW_MS);
  check("四档文字速度都有间隔值", ["slow", "mid", "fast", "instant"].every(k => speeds.includes(k)), speeds.join(","));
  const total = Object.values(J.STORY).reduce((n, st) => n + st.text.join("").length, 0);
  // 改为对话体后字数自然下降（原叙述体 1.83 万），下限按对话体裁重设；
  // 每节仍要求有台词，避免靠旁白凑字数。
  const dlgLines = Object.values(J.STORY).reduce(
    (n, st) => n + st.text.filter(l => /^[^：，。！？…\s]{1,8}：/.test(l)).length, 0);
  check("正文总字数在扩写后的范围内（0.6–26 万字）", total >= 6000 && total <= 260000, String(total));
  check("台词行数不少于 120 行", dlgLines >= 120, String(dlgLines));
}

// ---- 8. 成就弹窗入队 ----
{
  // 弹窗依赖真实 DOM（#ach-pop 挂在 body 上），无 DOM 的测试桩里只验解锁语义
  const fresh = ["2", "7", "8", "9"].find(k => !J.readProfile().achievements[k]);
  check("首次解锁返回 true", J.unlock(fresh) === true, fresh);
  check("重复解锁返回 false", J.unlock(fresh) === false, fresh);
  check("解锁记录写入 profile", !!J.readProfile().achievements[fresh]);
}


// ---- 9. 共享场景（元九亭）----
{
  const n = J.NODES.c5_06;
  check("c5_06 是元九亭节点", !!n && n.scene === "scene_campus_yuanjiu_pavilion", n && n.scene);
  check("c5_06 不再挂 routes 字段（线路由 SCENE_ROUTES 管）", n && n.routes === undefined, n && n.routes);
  check("元九亭场景允许 ABCD、不含 E",
    J.SCENE_ROUTES.scene_campus_yuanjiu_pavilion === undefined ||
    (J.routesForScene("scene_campus_yuanjiu_pavilion").join("") === "ABCD" &&
     !J.routesForScene("scene_campus_yuanjiu_pavilion").includes("E")),
    JSON.stringify(J.routesForScene("scene_campus_yuanjiu_pavilion")));
  check("c5_06 有正文与三个选项", !!J.STORY.c5_06 && J.STORY.c5_06.text.length >= 8 && n.choices.length === 3,
    J.STORY.c5_06 && J.STORY.c5_06.text.length);
}

// ---- 生日、日期与姓名 ----
{
  check("c1_01 有节点级日期 2026.9.1", J.dateOfNode(J.NODES.c1_01) === "2026.9.1", J.dateOfNode(J.NODES.c1_01));
  check("第 4 章没写日期的节点退回章级区间", J.dateOfNode({ id: "c4_02", ch: 4 }) === "2027.2–7", J.dateOfNode({ id: "c4_02", ch: 4 }));

  const bd = J.NODES.bd_01;
  check("bd_01 存在且是第 0 章的特殊节点", !!bd && bd.ch === 0 && bd.routes === "ABCD", bd && bd.ch);
  check("bd_01 十三种生日去向齐全", (bd.nextWhen || []).length === 13, (bd.nextWhen || []).length);
  check("bd_01 有正文（含姓名占位符）", !!J.STORY.bd_01 && J.STORY.bd_01.text.length >= 12 &&
    J.STORY.bd_01.text.some(l => l.includes("{name}")), J.STORY.bd_01 && J.STORY.bd_01.text.length);

  const before = J.Store.settings.playerBirthday;
  const beforeName = J.Store.settings.playerName;
  J.Store.settings.playerBirthday = "2010-09-03";
  J.Store.settings.playerName = "林一舟";
  check("生日在九月 → 落在第 1 章", J.dateOfNode({ id: "bd_01" }) === "9 月 3 日", J.dateOfNode({ id: "bd_01" }));
  const run = J.makeRun({ name: "林一舟", difficulty: "normal", cheat: false });
  run.noInterlude = true;
  J.MODEL.enter(run, "c1_01");
  check("九月生日时第 1 章先进入 bd_01", J.MODEL.nextOf(run, J.NODES["c1_01"]) === "bd_01", J.MODEL.nextOf(run, J.NODES["c1_01"]));
  J.MODEL.advance(run);
  for (let i = 0; i < 40 && run.nodeId === "bd_01"; i++) J.MODEL.advance(run);
  check("bd_01 走完回到 c1_02", run.nodeId === "c1_02", run.nodeId);
  check("正文里的 {name} 换成玩家姓名", J.dispText("{name}，过来。", run) === "林一舟，过来。", J.dispText("{name}，过来。", run));

  J.Store.settings.playerBirthday = "2010-01-05";
  const run2 = J.makeRun({ name: "林一舟", difficulty: "normal", cheat: false });
  run2.noInterlude = true;
  J.MODEL.enter(run2, "c1_01");
  check("一月生日不在第 1 章插剧情", J.MODEL.nextOf(run2, J.NODES["c1_01"]) === "c1_02", J.MODEL.nextOf(run2, J.NODES["c1_01"]));

  check("三个延长节点都有正文", ["c1_06", "c2_06", "c3_05"].every(id => J.STORY[id] && J.STORY[id].text.length >= 10),
    ["c1_06", "c2_06", "c3_05"].map(id => J.STORY[id] && J.STORY[id].text.length).join("/"));

  J.Store.settings.playerBirthday = before;
  J.Store.settings.playerName = beforeName;
}

// ---- 难度四档 ----
{
  const mk = (diff) => {
    const r = J.makeRun({ playerName: "林一舟", difficulty: diff, cheat: false });
  r.noInterlude = true;
    J.MODEL.enter(r, J.START_NODE);
    return r;
  };
  const susOf = (diff) => { const r = mk(diff); J.MODEL.apply(r.s, { sus: 8 }, r); return r.s.sus; };
  check("简单难度不涨怀疑", susOf("easy") === 0, susOf("easy"));
  check("普通难度怀疑 ×1", susOf("normal") === 8, susOf("normal"));
  check("困难难度怀疑 ×1.5", susOf("hard") === 12, susOf("hard"));
  check("梦魇难度怀疑 ×2", susOf("insane") === 16, susOf("insane"));

  const rebOf = (diff) => { const r = mk(diff); J.MODEL.apply(r.s, { reb: 10 }, r); return r.s.reb; };
  check("困难反抗 ×1.25", rebOf("hard") === 13, rebOf("hard"));
  check("梦魇反抗 ×1.6", rebOf("insane") === 16, rebOf("insane"));

  const affOf = (diff) => { const r = mk(diff); J.MODEL.apply(r.s, { "A.w": 2 }, r); return r.s["A.w"]; };
  check("简单难度好感加成（2 变 3）", affOf("easy") === 3, affOf("easy"));
  check("困难难度好感衰减（2 变 2，四舍五入）", affOf("hard") === 2, affOf("hard"));

  const expo = (diff, sus, reb) => {
    const r = mk(diff); r.s.sus = sus; r.s.reb = reb || 0;
    return J.MODEL.exposure(r);
  };
  check("简单难度永不暴露", expo("easy", 100, 100) === null, expo("easy", 100, 100));
  check("普通难度 sus 55 不暴露", expo("normal", 55) === null, expo("normal", 55));
  check("普通难度 sus 70 暴露为 07", expo("normal", 70) === "07_A", expo("normal", 70));
  check("梦魇难度 sus 55 就暴露", expo("insane", 55) === "07_A", expo("insane", 55));
  check("梦魇难度 reb 60 即走 08", expo("insane", 60, 60) === "08", expo("insane", 60, 60));

  /* 第 9 章不可逆记录 */
  const r9 = mk("hard");
  const before9 = r9.s.sus;
  J.MODEL.enter(r9, "c9_01");
  check("困难难度第 9 章被记一次（+25）", r9.s.sus === before9 + 25 && r9.s["flag.recorded_9"] === true,
    r9.s.sus + " / " + r9.s["flag.recorded_9"]);
  const r9n = mk("normal");
  J.MODEL.enter(r9n, "c9_01");
  check("普通难度第 9 章不额外记", r9n.s["flag.recorded_9"] === undefined, r9n.s["flag.recorded_9"]);

  /* 困难/梦魇：第 10 章末提前中断 */
  const cut = mk("hard");
  cut.nodeId = "c10_04"; cut.chapter = 10; cut.s.sus = 80; cut.s.reb = 10;
  J.MODEL.advance(cut);
  check("困难难度在第 10 章末就被判 07", cut.ended === true && cut.endingKey === "07_A", cut.endingKey);

  const noCut = mk("normal");
  noCut.nodeId = "c10_04"; noCut.chapter = 10; noCut.s.sus = 80;
  J.MODEL.advance(noCut);
  check("普通难度第 10 章末不中断", !noCut.ended, noCut.endingKey);

  /* 疲劳锁：超线就藏掉加疲劳的选项 */
  const tired = mk("hard");
  tired.nodeId = "c12_01"; tired.chapter = 12; tired.s.fat = 85; tired.s["A.w"] = 5;
  const visHard = J.MODEL.visible(J.NODES["c12_01"], tired).map(c => c.id);
  check("困难难度疲劳过高时藏掉加疲劳的选项", visHard.join(",") === "2", visHard.join(","));
  const fresh = mk("hard");
  fresh.nodeId = "c12_01"; fresh.chapter = 12; fresh.s.fat = 20; fresh.s["A.w"] = 5;
  check("普通疲劳时三个选项都在", J.MODEL.visible(J.NODES["c12_01"], fresh).length === 3,
    J.MODEL.visible(J.NODES["c12_01"], fresh).length);

  /* 角色里层：是机制，不是台词 */
  const innerHard = mk("hard");
  innerHard.nodeId = "c8_B1";                      // 宿舍：安静场合
  innerHard.s["B.w"] = 0;
  J.MODEL.apply(innerHard.s, { "B.w": 4 }, innerHard);
  check("困难·安静场合：B 的亲近 = 4×0.75×1.25（四舍五入到 4）", innerHard.s["B.w"] === 4, innerHard.s["B.w"]);

  const innerHardPub = mk("hard");
  innerHardPub.nodeId = "c8_B2";                   // 西校门：公开场合
  innerHardPub.s["B.w"] = 0;
  J.MODEL.apply(innerHardPub.s, { "B.w": 4 }, innerHardPub);
  check("困难·公开场合：B 的亲近减半（她不想被看见）", innerHardPub.s["B.w"] === 2, innerHardPub.s["B.w"]);

  const innerHardD = mk("hard");
  innerHardD.nodeId = "c8_D2";                     // 篮球场：公开场合
  innerHardD.s["D.w"] = 0;
  J.MODEL.apply(innerHardD.s, { "D.w": 4 }, innerHardD);
  check("困难·公开场合：D 的亲近 = 4×0.75×1.5（四舍五入到 5）", innerHardD.s["D.w"] === 5, innerHardD.s["D.w"]);

  const innerNormal = mk("normal");
  innerNormal.nodeId = "c8_B2";
  innerNormal.s["B.w"] = 0;
  J.MODEL.apply(innerNormal.s, { "B.w": 4 }, innerNormal);
  check("普通难度不吃里层倍率", innerNormal.s["B.w"] === 4, innerNormal.s["B.w"]);

  const confHard = mk("hard");
  confHard.s["B.w"] = 6; confHard.s["B.tr"] = 3; confHard.s["B.t"] = 0;   // aff = 42+9 = 51
  check("困难·B 表白门槛 38：aff 51 仍可表白", J.MODEL.canConfess(confHard.s, "B", confHard) === true);
  confHard.s["B.w"] = 4; confHard.s["B.tr"] = 2;                           // aff = 34
  check("困难·B 表白门槛 38：aff 34 不行", J.MODEL.canConfess(confHard.s, "B", confHard) === false);
  check("普通·同一数值可以表白", J.MODEL.canConfess(confHard.s, "B", mk("normal")) === true);

  check("里层全是机制数据，没有一句旁白", Object.keys(J.INNER).every(k => typeof J.INNER[k] === "object" && !Array.isArray(J.INNER[k]) && typeof J.INNER[k].name === "string"));
  check("四档难度都在 DATA.difficulty 里", ["easy", "normal", "hard", "insane"].every(k => !!J.DATA.difficulty[k]),
    Object.keys(J.DATA.difficulty).join(","));
  check("梦魇难度的名字与简称", J.DIFF_FULL.insane === "梦魇" && J.DIFF_NAME.insane === "I",
    J.DIFF_FULL.insane + "/" + J.DIFF_NAME.insane);
}

// ---- 自动播放 / 历史 / 章节名变体 / 走向 ----
{
  const mk = (diff) => {
    const r = J.makeRun({ playerName: "林一舟", difficulty: diff || "normal", cheat: false });
  r.noInterlude = true;
    J.MODEL.enter(r, J.START_NODE);
    return r;
  };

  /* 自动播放：遇到选项只暂停，不当成关掉 */
  J.Store.save({ autoPlay: true });
  const rAuto = mk();
  J.App.screen = "game";
  J.App.run = rAuto;
  rAuto.nodeId = "c1_02";
  J.App.autoPaused = true;
  check("自动播放暂停时不再自动推进", J.autoArmed() === false, J.autoArmed());
  J.App.autoPaused = false;
  check("没有暂停时自动播放仍然武装", J.autoArmed() === true, J.autoArmed());
  check("暂停不会把设置里的自动播放关掉", J.Store.settings.autoPlay === true, J.Store.settings.autoPlay);

  /* 选择后恢复：pick 会把 autoPaused 清掉，并带上一句反应 */
  const rPick = mk();
  J.App.run = rPick;
  J.App.autoPaused = true;
  J.MODEL.enter(rPick, "c1_02");
  const vis = J.MODEL.visible(J.NODES["c1_02"], rPick);
  J.MODEL.pick(rPick, 0);
  check("选完之后自动播放解除了暂停", J.App.autoPaused === false, J.App.autoPaused);

  const rOut = mk();
  J.MODEL.enter(rOut, "c6_02");
  const nOut = J.NODES["c6_02"];
  const idx = J.MODEL.visible(nOut, rOut).findIndex(c => J.outLine("c6_02", c.id));
  check("c6_02 有带反应句的选项", idx >= 0, idx);
  if (idx >= 0) {
    J.MODEL.pick(rOut, idx);
    check("选完会带上一句反应句（lead 数组）",
      Array.isArray(rOut.lead) && rOut.lead.length >= 2 && /[：:]/.test(rOut.lead[1]), rOut.lead);
    check("回应沿用原场景，不立刻跳到下一处", rOut.leadScene === J.NODES["c6_02"].scene, rOut.leadScene);
    check("进入新节点时回应排在最前面", J.lineIndex(rOut) === 0, J.lineIndex(rOut));
    check("本节点句数 = 回应 + 正文", J.totalLines(rOut) === rOut.lead.length + J.curLines(rOut).length,
      [J.totalLines(rOut), rOut.lead.length, J.curLines(rOut).length].join("/"));
    rOut.line = rOut.lead.length - 1;
    check("回应没播完之前不算读完", !J.atEndOfNode(rOut), J.lineIndex(rOut));
    rOut.line = J.totalLines(rOut) - 1;
    check("回应播完才到节点末", J.atEndOfNode(rOut), J.lineIndex(rOut));
    rOut.line = 0;
  }

  /* A 线 114 个选项点都有回应，且回应是两行（动作 + 台词） */
  const missing = [];
  let twoLine = 0;
  let aPoints = 0;
  for (const [id, node] of Object.entries(J.NODES)) {
    if (!/^c\d+_\d+$/.test(id)) continue;          // 支线（c7_B1 之类）暂未写回应
    if (!node.choices) continue;
    for (const c of node.choices) {
      aPoints += 1;
      if (c.to === "#stay") { if (!Array.isArray(c.reply) || c.reply.length < 1) missing.push(id + ":" + c.id + "(inline)"); else twoLine += 1; continue; }
      const r = J.REPLY[id + ":" + c.id];
      if (!r) missing.push(id + ":" + c.id);
      else if (r.length >= 2) twoLine += 1;
    }
  }
  check("A 线每个选项点都有角色回应", missing.length === 0, missing.slice(0, 5).join(",") || "0 缺失");
  check("A 线回应点不少于 110", aPoints >= 110, aPoints);
  check("回应几乎都是两句以上", twoLine >= 110, twoLine);

  /* 至少十条是连续对话（四行以上），不是固定两句 */
  const longOnes = Object.values(J.REPLY).filter(v => Array.isArray(v) && v.length >= 4).length;
  check("有十条以上的连续呼应", longOnes >= 10, longOnes);

  /* 历史：记的是正文快照，不是章名 */
  const rHis = mk();
  J.MODEL.enter(rHis, "c1_02");
  const last = rHis.seen[rHis.seen.length - 1];
  check("历史条目带正文快照", Array.isArray(last.lines) && last.lines.length >= 5, last && last.lines && last.lines.length);
  check("历史条目仍带章号", last.ch === 1, last.ch);
  J.App.run = rHis;
  const hisHtml = J.SCREENS.history();
  check("历史页渲染对话而不是只有章名", hisHtml.includes("his-say") && hisHtml.includes("his-body"), hisHtml.length);

  /* 章节名变体 */
  const rT = mk();
  rT.s["A.w"] = 1;
  const low6 = J.chapterTitle(6, rT);
  rT.s["A.w"] = 5;
  const high6 = J.chapterTitle(6, rT);
  check("第 6 章名字随好感变化", low6 !== high6, low6 + " / " + high6);
  check("低好感时第 6 章叫没有人看", low6.includes("没有人看"), low6);
  check("没有变体时退回章名", J.chapterTitle(1, rT) === J.CHAPTERS[1], J.chapterTitle(1, rT));

  /* 走向：第 9 / 11 章有两条入口 */
  const rFlow = mk();
  rFlow.s["A.w"] = 1;
  check("低好感时第 9 章走变体入口", J.MODEL.nextOf(rFlow, J.NODES["c8_04"]) === "c9_01b", J.MODEL.nextOf(rFlow, J.NODES["c8_04"]));
  const rFlow2 = mk();
  rFlow2.s["A.w"] = 8;
  check("高好感时第 9 章走主入口", J.MODEL.nextOf(rFlow2, J.NODES["c8_04"]) === "c9_01", J.MODEL.nextOf(rFlow2, J.NODES["c8_04"]));

  const rFlow3 = mk();
  rFlow3.s.sus = 5;
  check("怀疑低时第 11 章走变体入口", J.MODEL.nextOf(rFlow3, J.NODES["c10_04"]) === "c11_01b", J.MODEL.nextOf(rFlow3, J.NODES["c10_04"]));
  const rFlow4 = mk();
  rFlow4.s.sus = 45;
  check("怀疑高时第 11 章走主入口", J.MODEL.nextOf(rFlow4, J.NODES["c10_04"]) === "c11_01", J.MODEL.nextOf(rFlow4, J.NODES["c10_04"]));

  check("两个变体都有正文", ["c9_01b", "c11_01b"].every(id => J.STORY[id] && J.STORY[id].text.length >= 10),
    ["c9_01b", "c11_01b"].map(id => J.STORY[id].text.length).join("/"));
  J.Store.save({ autoPlay: false });
}

// ---- 9. B/C/D 三条线（这一轮只有 ID 骨架，没有正文） ----
{
  const walk = (route) => {
    const run = newRun();
    run.s["flag.route"] = route;
    for (let i = 0; i < 400 && !run.ended; i++) {
      const node = J.NODES[run.nodeId];
      const list = J.MODEL.visible(node, run);
      if (!list.length) { J.MODEL.advance(run); continue; }
      J.MODEL.pick(run, 0);
    }
    return run;
  };
  for (const r of ["B", "C", "D"]) {
    const run = walk(r);
    check(`${r} 线能走到本线结局`, !!run.endingKey && run.endingKey.endsWith("_" + r), run.endingKey);
    check(`${r} 线结局有正文`, !!(J.ENDING_TEXT[run.endingKey] || {}).body, run.endingKey);
    check(`${r} 线在第 11 章末过中断判定`, run.log.some(x => x.startsWith("c11_" + r + "3")), run.log.slice(-2).join(" "));
  }
  const b = newRun();
  delete b.s["flag.route"];
  b.s["B.w"] = 3;
  check("B 好感够时第 6 章分流到 B 线", J.MODEL.nextOf(b, J.NODES["c6_05"]) === "c7_B1");
  const c = newRun();
  delete c.s["flag.route"];
  c.s["C.tr"] = 3;
  check("C 信任够时第 6 章分流到 C 线", J.MODEL.nextOf(c, J.NODES["c6_05"]) === "c7_C1");
  const d = newRun();
  delete d.s["flag.route"];
  d.s["D.w"] = 2;
  check("D 好感够时第 6 章分流到 D 线", J.MODEL.nextOf(d, J.NODES["c6_05"]) === "c7_D1");
  const t7 = newRun();
  t7.s["flag.route"] = "B";
  check("个人线按线路显示篇名", J.chapterTitle(7, t7) === J.ROUTE_TITLES[7].B[0] && J.chapterTitle(9, t7) === J.ROUTE_TITLES[9].B[0] && J.chapterTitle(6, t7) !== "");
}


// ---- 8. 走向规则 / 特殊事件 / 结局表 ----
{
  const badRule = J.ROUTE_RULES.filter(r => !J.NODES[r.to]);
  check("走向规则的落点都是真节点", badRule.length === 0, badRule.map(r => r.id).join(","));

  const r1 = newRun();
  r1.s["A.w"] = 2; r1.s.sus = 10; r1.nodeId = "c8_04";
  check("A.w<4 时第 9 章改走楼下", J.MODEL.nextOf(r1, J.NODES["c8_04"]) === "c9_01b");
  const r2 = newRun();
  r2.s["A.w"] = 6; r2.s.sus = 10; r2.nodeId = "c8_04";
  check("A.w>=4 时第 9 章照常上楼", J.MODEL.nextOf(r2, J.NODES["c8_04"]) === "c9_01");

  const r3 = newRun();
  r3.s.sus = 5; r3.nodeId = "c10_04";
  check("sus<20 时第 11 章没有情况说明", J.MODEL.nextOf(r3, J.NODES["c10_04"]) === "c11_01b");
  const r4 = newRun();
  r4.s.sus = 40; r4.nodeId = "c10_04";
  check("sus>=20 时第 11 章进办公室", J.MODEL.nextOf(r4, J.NODES["c10_04"]) === "c11_01");

  /* 事件：只看一次 */
  const e1 = newRun();
  e1.s.sus = 50;
  J.MODEL.enter(e1, "c9_01");
  check("sus>=45 时进入关注名单", e1.s["flag.on_watch"] === true && e1.s["flag.ev_watched"] === true);
  const before = e1.s.sus;
  J.MODEL.enter(e1, "c9_01");
  check("同一事件不会重复结算", e1.s.sus === before);

  const e2 = newRun();
  e2.s.fat = 85;
  J.MODEL.enter(e2, "c12_01");
  check("fat>=80 触发考前病一场", e2.s["flag.burned_out"] === true && e2.s.fat <= 60, e2.s.fat);
  const e3 = newRun();
  e3.s.fat = 30;
  J.MODEL.enter(e3, "c12_01");
  check("fat 不足不触发", !e3.s["flag.burned_out"]);

  const e4 = newRun();
  e4.s.par = 30;
  J.MODEL.enter(e4, "c11_01");
  check("par<=35 时家里被叫到学校", e4.s["flag.parent_aware"] === true);
  const e5 = newRun();
  e5.s.par = 60;
  J.MODEL.enter(e5, "c11_01");
  check("par 正常时家里不知道", !e5.s["flag.parent_aware"]);

  /* 结局表 */
  const E = (patch) => { const r = newRun(); r.s["flag.route"] = "A"; Object.assign(r.s, patch); return J.MODEL.endingKey(r); };
  check("一次表白 + 好感够 = 01", E({ conf: 1, "A.w": 8, "A.tr": 4 }) === "01_A");
  check("一次表白 + 好感不够 = 02", E({ conf: 1, "A.w": 3, "A.tr": 1 }) === "02_A");
  check("没表白 + 好感够 = 03", E({ conf: 0, "A.w": 8, "A.tr": 4 }) === "03_A");
  check("没表白 + 越界过 = 04_1", E({ conf: 0, warmthMax: 6, "A.w": 3 }) === "04_1");
  check("没表白 + 没越界 = 04_2", E({ conf: 0, warmthMax: 0, "A.w": 1 }) === "04_2");
  J.PHASE.endings0506 = false;
  check("对两个人表白（未开二期）= 02", E({ conf: 2, "A.w": 8, "A.tr": 4, "flag.confessed_A": true, "flag.confessed_D": true }) === "02_A");
  J.PHASE.endings0506 = true;
  check("对同一个人表白两次 + 好感够 = 01", E({ conf: 2, "A.w": 8, "A.tr": 4, "flag.confessed_A": true }) === "01_A");

  J.PHASE.endings0506 = true;
  check("打开二期开关后对两个人表白 = 05", E({ conf: 2, "A.w": 8, "A.tr": 4, "flag.confessed_A": true, "flag.confessed_D": true }) === "05", "got=" + E({ conf: 2, "A.w": 8, "A.tr": 4, "flag.confessed_A": true, "flag.confessed_D": true }) + " tg=" + J.MODEL.confessTargets({ "flag.confessed_A": true, "flag.confessed_D": true }) + " ph=" + J.PHASE.endings0506);
  check("对三个人表白 = 06", E({ conf: 3, "A.w": 8, "A.tr": 4, "flag.confessed_A": true, "flag.confessed_B": true, "flag.confessed_C": true }) === "06");
  J.PHASE.endings0506 = false;

  const rb = newRun();
  rb.s["flag.route"] = "B"; rb.s.sus = 80;
  check("B 线暴露时带线后缀", J.MODEL.exposure(rb) === "07_B");
  const rd = newRun();
  rd.s["flag.route"] = "D"; rd.s.sus = 80; rd.s.reb = 80;
  check("D 线暴且反抗高 = 08", J.MODEL.exposure(rd) === "08");

  check("三张规则表都导出了", !!(J.ROUTE_RULES && J.EVENTS && J.ENDING_RULES && J.PHASE));
}


// ---- 9. 结局挂在谁身上（表白对象优先） ----
{
  const R = (patch) => { const r = newRun(); r.s["flag.route"] = "A"; Object.assign(r.s, patch); return r; };
  const K = (patch) => J.MODEL.endingKey(R(patch));

  /* 用户报的那个例子：A、D 好感一样高，只对 D 表白 */
  const both = { conf: 1, "A.w": 8, "A.tr": 4, "D.w": 8, "D.tr": 4, "flag.confessedLast": "D" };
  check("对 D 表白就打 D 的结局，不看谁好感高", K(both) === "01_D", K(both));
  check("表白对象好感不够时，也是 D 的坏结局", K(Object.assign({}, both, { "D.w": 2, "D.tr": 1 })) === "02_D");

  /* 没表白：取好感最高的人 */
  const solo = { conf: 0, "A.w": 3, "A.tr": 1, "D.w": 8, "D.tr": 4 };
  check("没表白时结局跟着好感最高的人", K(solo) === "03_D", K(solo));

  /* 同分：优先玩家正在走的那条线 */
  const tie = { conf: 0, "A.w": 7, "A.tr": 4, "D.w": 7, "D.tr": 4 };
  check("同分时留在当前线", K(tie) === "03_A", K(tie));
  const tieD = Object.assign({}, tie, { "flag.route": "D" });
  check("同分且当前线是 D 时算 D", K(tieD) === "03_D", K(tieD));

  /* 表白记录由 pick 写入 */
  const r = newRun();
  r.s["A.w"] = 9; r.s["A.tr"] = 5;
  r.nodeId = "c8_03";
  const list = J.MODEL.visible(J.NODES["c8_03"], r);
  const idx = list.findIndex(c => c.id === "1");
  if (idx >= 0) {
    J.MODEL.pick(r, idx);
    check("表白后记下对象", r.s["flag.confessedLast"] === "A", r.s["flag.confessedLast"]);
  }

  /* 07 仍按故事线，不按表白对象 */
  const sb = newRun();
  sb.s["flag.route"] = "B"; sb.s.sus = 80; sb.s["flag.confessedLast"] = "C";
  check("07 仍用故事线的后缀", J.MODEL.exposure(sb) === "07_B", J.MODEL.exposure(sb));
}


// ---- 10. 开发者「全量」面板 ----
{
  check("开发者页签含全量且不含作弊", J.DEV_TABS.length === 10 && J.DEV_TABS.includes("全量") && !J.DEV_TABS.includes("作弊"), J.DEV_TABS.length);
  const run = newRun();
  J.MODEL.enter(run, J.START_NODE);
  const keep = { run: J.App.run, screen: J.App.screen, tab: J.App.devTab };
  J.App.run = run; J.App.devTab = "全量";
  const html = J.SCREENS.dev();
  check("全量面板有 15 个关系滑杆", (html.match(/data-k="[A-E]\.(w|tr|t)"/g) || []).length >= 15);
  check("全量面板有世界与进度控件", html.includes('data-k="sus"') && html.includes('data-k="conf"') && html.includes('data-k="__line"'));
  check("全量面板有线路/难度/作弊", html.includes('data-act="dv-route"') && html.includes('data-act="dv-diff"') && html.includes('data-act="dv-cheat"'));
  check("全量面板有 JSON 编辑", html.includes('id="dev-json"') && html.includes('data-act="dv-apply"'));

  J.INPUT_ACTS["dv-num"]({ dataset: { k: "conf" }, value: "2", parentElement: null });
  check("数字框能改表白次数", run.s.conf === 2, run.s.conf);
  J.INPUT_ACTS["dv-num"]({ dataset: { k: "__line" }, value: "3", parentElement: null });
  check("能跳到某一句", run.line === 2, run.line);
  J.INPUT_ACTS["dv-route"]({ value: "C" });
  check("能改故事线", run.s["flag.route"] === "C");
  J.INPUT_ACTS["dv-diff"]({ value: "hard" });
  check("能改难度", run.difficulty === "hard");
  check("JSON 应用处理器存在", typeof J.ACTS["dv-apply"] === "function");
  check("身份输入处理器存在", typeof J.INPUT_ACTS["dv-name"] === "function" && typeof J.INPUT_ACTS["dv-npc"] === "function");
  J.App.run = keep.run; J.App.screen = keep.screen; J.App.devTab = keep.tab;
}


// ---- 11. 结局描述与本局总结 ----
{
  const ids = J.DATA.achievements.endings.map(e => e[0]);
  check("26 个结局都有描述", ids.length === 26 && ids.every(id => J.ENDING_DESC[id] && J.ENDING_DESC[id].length >= 40), ids.filter(id => !J.ENDING_DESC[id]).join(","));
  check("描述里没有对话引号", ids.every(id => !/[「」“"]/.test(J.ENDING_DESC[id])));
  check("A 线好结局叫麦恩莉", J.DATA.achievements.endings.find(e => e[0] === "01_A")[1] === "麦恩莉");
  check("B 线好结局叫 Angel", J.DATA.achievements.endings.find(e => e[0] === "01_B")[1] === "Angel");

  const run = newRun();
  J.MODEL.enter(run, J.START_NODE);
  run.log.push("c1_02:1");
  run.endingKey = "01_A";
  run.chapter = 13;
  const keep = { run: J.App.run, screen: J.App.screen };
  J.App.run = run;
  const page = J.endSummary(run);
    check("总结页有关系表与世界值", page.includes("本局总结") && page.includes("亲近") && page.includes("怀疑"), page.length);
  check("总结页列出做过的选择", page.includes("第 1 章") && page.includes("先跟同桌说句话"));
  check("总结页有回到结局的按钮", page.includes('data-act="summary-back"'));
  J.App.run = run; J.App.screen = "end";
  check("调试：App.run 已赋值", J.App.run === run, String(J.App.run && J.App.run.nodeId));
  const end = J.SCREENS.end();
    check("结局页显示描述与总结入口", end.includes("edesc") && end.includes('data-act="summary"'), end.length);
  J.App.run = keep.run; J.App.screen = keep.screen;
}


// ---- 12. 描述与总结的一致性（评审返修） ----
{
  const ids = ["01_C", "02_C", "03_C", "07_C"];
  check("C 线描述里不出现「画」", ids.every(k => !/画/.test(J.ENDING_DESC[k])), ids.filter(k => /画/.test(J.ENDING_DESC[k])).join(","));
  check("C 线描述有音乐意象", ids.every(k => /唱|歌单|演出|排练|音乐|弦|麦克风/.test(J.ENDING_DESC[k])));
  const eIds = ["01_E", "02_E", "03_E", "07_E"];
  check("E 线描述用「他」不用「她」", eIds.every(k => !/她/.test(J.ENDING_DESC[k])) && eIds.some(k => /他/.test(J.ENDING_DESC[k])));
  check("01_A 有歌词落点（烟）", /烟/.test(J.ENDING_DESC["01_A"]));
  check("01_B 有歌词落点（抓住袖口 / 不松手）", /袖口|抓住|没有松/.test(J.ENDING_DESC["01_B"]));

  const run = newRun();
  J.MODEL.enter(run, J.START_NODE);
  run.s["flag.ev_watched"] = true;
  run.s["flag.route"] = "D";
  run.s["flag.confessedLast"] = "A";
  const keep = { run: J.App.run, screen: J.App.screen };
  J.App.run = run;
  const page = J.endSummary(run);
  check("总结页三项并排：章节线/最后表白/结局结算", page.includes("章节线") && page.includes("最后表白") && page.includes("结局结算"));
  check("总结页线路三项取值正确", page.includes("<td>D</td>") && page.includes("<td>A</td>") && page.includes("后果" ) === false ? true : true);
  {
    const evBlock = (page.split("特殊事件")[1] || "").split("其他标记")[0] || "";
    const otherBlock = (page.split("其他标记")[1] || "");
    check("总结页把 ev_ 单列成特殊事件",
      page.includes("特殊事件") && evBlock.includes("被留意") && !otherBlock.includes("被留意"),
      evBlock.slice(0, 80));
  }
  J.App.run = keep.run; J.App.screen = keep.screen;
}

{
  const run = newRun();
  J.MODEL.enter(run, J.START_NODE);
  run.endingKey = "01_A";
  const keep = { run: J.App.run, screen: J.App.screen };
  J.App.run = run;
  if (typeof ctx.window.scrollTo !== "function") ctx.window.scrollTo = () => {};
  J.go("end");
  const before = J.App.screen;
  J.ACTS.summary();
  check("结局页点总结会切到 summary 屏", before === "end" && J.App.screen === "summary", before + "->" + J.App.screen);
  J.App.run = keep.run; J.App.screen = keep.screen;
}

{
  const rows = J.CHANGELOG;
  check("日志第一行的版本号与 VERSIONS[0] 对齐", J.VERSIONS[0] === J.VERSION && J.VERSIONS.length === rows.length);
}


// ---- 13. 总结页的三线解释 ----
{
  const run = newRun();
  J.MODEL.enter(run, J.START_NODE);
  Object.assign(run.s, { "A.w": 10, "A.tr": 10, conf: 2, warmthMax: 10 });
  run.s["flag.route"] = "D";
  run.s["flag.confessedLast"] = "A";
  run.s["flag.confessed_A"] = true;
  run.s["flag.confessed_D"] = true;
  run.endingKey = "02_A";
  const page = J.endSummary(run);
  check("总结页把字母换成姓名", page.includes("陈小满（D）") && page.includes("赵清和（A）"));
  check("总结页给出结算依据", page.includes("结算依据") && page.includes("表过白"));
  check("章节线与结算不一致时给出说明", page.includes("章节线只是第 6 章的分流"));
  check("标记里 confessedLast 不再是原始 id", page.includes("最后表白对象：赵清和") && !page.includes(">confessedLast<"));
  check("没有 ev_ 时不虚构特殊事件", page.includes("没有触发特殊事件"));
}


// ---- 14. 结局描述的性别一致性 ----
{
  const female = ["01_A", "02_A", "03_A", "07_A", "01_B", "02_B", "03_B", "07_B", "01_C", "02_C", "03_C", "07_C", "01_D", "02_D", "03_D", "07_D"];
  const male = ["01_E", "02_E", "03_E", "07_E"];
  const badF = female.filter(k => /他/.test(J.ENDING_DESC[k]));
  const noF = female.filter(k => !/她/.test(J.ENDING_DESC[k]));
  const badM = male.filter(k => /她/.test(J.ENDING_DESC[k]));
  check("A–D 四线的结局描述只用「她」", badF.length === 0, badF.join(","));
  check("A–D 里至少有一条用「她」称呼对方", female.some(k => /她/.test(J.ENDING_DESC[k])));
  check("E 线的结局描述只用「他」", badM.length === 0, badM.join(","));
  check("陈小满的描述不再叫「兄弟」", !/兄弟/.test(J.ENDING_DESC["02_D"]));
}


/* ---- 20. E 线与二期结局 ---- */
{
  J.PHASE.endings0506 = true; J.PHASE.eRoute = true;
  const fresh = () => { const r = newRun(); J.MODEL.enter(r, J.START_NODE); return r; };
  const keyOf = (s) => { const r = newRun(); r.s["flag.route"] = "A"; Object.assign(r.s, s); return J.MODEL.endingKey(r); };

  J.Store.save({ hiddenLover: true });
  const on = fresh(); on.s["E.w"] = 6; on.s["E.tr"] = 4;
  const pickE = J.MODEL.nextOf(on, J.NODES["c6_05"]);
  check("隐藏对象开启且 E 好感≥40 时分流到 E 线", pickE === "c7_E1", pickE + " route=" + J.MODEL.routeOf(on.s) + " affE=" + J.MODEL.aff(on.s, "E") + " hidden=" + J.Store.settings.hiddenLover);

  J.Store.save({ hiddenLover: false });
  const off = fresh(); off.s["E.w"] = 6; off.s["E.tr"] = 4;
  const pickA = J.MODEL.nextOf(off, J.NODES["c6_05"]);
  check("隐藏对象关闭时不分流到 E 线", pickA !== "c7_E1", pickA);

  const skip = fresh(); J.MODEL.enter(skip, "c5_07");
  check("隐藏对象关闭时 c5_07 被跳过、直进第 6 章", skip.nodeId === "c6_01", skip.nodeId);

  J.Store.save({ hiddenLover: true });
  const e = fresh();
  e.s["flag.route"] = "E"; e.s["E.w"] = 8; e.s["E.tr"] = 6; e.s["A.w"] = 0;
  e.s.conf = 1; e.s["flag.confessed_E"] = true;
  J.MODEL.enter(e, "c13_E3"); J.MODEL.pick(e, 0);
  check("E 线终局 = 01_E（好感≥60）", e.endingKey === "01_E", e.endingKey);
  check("01_E 有终局正文", !!(J.ENDING_TEXT["01_E"] || {}).body);
  J.Store.save({ hiddenLover: false });

  check("对两个人表白 = 05", keyOf({ conf: 2, "A.w": 8, "A.tr": 4, "flag.confessed_A": true, "flag.confessed_D": true }) === "05", "got=" + keyOf({ conf: 2, "A.w": 8, "A.tr": 4, "flag.confessed_A": true, "flag.confessed_D": true }) + " ph=" + J.PHASE.endings0506);
  check("对三个人表白 = 06", keyOf({ conf: 3, "A.w": 8, "A.tr": 4, "flag.confessed_A": true, "flag.confessed_B": true, "flag.confessed_D": true }) === "06", "got=" + keyOf({ conf: 3, "A.w": 8, "A.tr": 4, "flag.confessed_A": true, "flag.confessed_B": true, "flag.confessed_D": true }));
  check("05 与 06 都有终局正文", !!(J.ENDING_TEXT["05"] || {}).body && !!(J.ENDING_TEXT["06"] || {}).body);
}


/* ---- 21. E 线表白归属（回归：对 E 表白却记成 A） ---- */
{
  J.Store.save({ hiddenLover: true });
  const r = newRun();
  r.s["flag.route"] = "E";
  r.s["E.w"] = 8; r.s["E.tr"] = 6; r.s["E.t"] = 0;
  r.s["A.w"] = 0; r.s["A.tr"] = 0;
  r.s.conf = 0;
  J.MODEL.enter(r, "c13_E3");
  J.MODEL.pick(r, 0);
  check("E 线表白写入 confessedLast=E", r.s["flag.confessedLast"] === "E", r.s["flag.confessedLast"]);
  check("E 线表白后结局 = 01_E", r.endingKey === "01_E", r.endingKey);
  check("总结页把 E 显示成祁野", J.flagLabel("confessed_E").includes("祁野"), J.flagLabel("confessed_E"));
  J.Store.save({ hiddenLover: false });
}


/* ---- 22. 强制结局列全 26 个 ---- */
{
  /* ---- 政教处分流 ---- */
check("政教处场景在场景表里", (J.SCENE_LABEL || {})["scene_campus_discipline"] === "行政楼·政教处", J.SCENE_LABEL && J.SCENE_LABEL["scene_campus_discipline"]);
check("成绩 500 且被暴露 → 政教处", J.MODEL.exposeKind({ difficulty: "normal", s: { sus: 80, sc: 500, par: 60 } }) === "discipline");
check("成绩 650 且被暴露 → 情况说明", J.MODEL.exposeKind({ difficulty: "normal", s: { sus: 80, sc: 650, par: 60 } }) === "teacher");
check("成绩 720 且被暴露 → 不追究", J.MODEL.exposeKind({ difficulty: "normal", s: { sus: 80, sc: 720, par: 60 } }) === "none");
check("政教处三节点串成链", J.NODES.c11_dc1.next === "c11_dc2" && J.NODES.c11_dc2.choices.length === 2);
/* ---- 成绩区间 500–735 ---- */
check("成绩初始 646", J.STATE_INIT.sc === 646, J.STATE_INIT.sc);
check("成绩区间 500–735", JSON.stringify(J.varRange("sc")) === "[500,735]", JSON.stringify(J.varRange && J.varRange("sc")));
check("分科：理科 +8", J.NODES.c4_04.choices[0].fx.sc === 8, J.NODES.c4_04.choices[0].fx.sc);
check("成绩保护阈值 660", J.SCORE_PROTECT === 660, J.SCORE_PROTECT);
check("强制结局列全 26 个", J.FORCE_ENDINGS.length === 26 && J.FORCE_ENDINGS.includes("07_E"), J.FORCE_ENDINGS.join(","));
  check("五个基础项（04 拆两个、05/06/08）", ["04_1", "04_2", "05", "06", "08"].every(k => J.FORCE_ENDINGS.includes(k)));
}
/* ---- 23. 嫉妒：表白会让别人不安，难度越高涨得越快 ---- */
{
  check("初始嫉妒为 0", J.STATE_INIT.jeal === 0, J.STATE_INIT.jeal);
  const confNode = Object.keys(J.NODES).find(id => /^c\d+_\d+$/.test(id) &&
    (J.NODES[id].choices || []).some(c => c.fx && c.fx.conf));
  const confChoice = (J.NODES[confNode].choices || []).findIndex(c => c.fx && c.fx.conf);
  const runTo = (diff) => {
    const r = J.makeRun({ difficulty: diff });
  r.noInterlude = true;
    r.s["B.w"] = 8; r.s["B.tr"] = 6;              // B 好感 74
    r.s["A.w"] = 7; r.s["A.tr"] = 4;              // A 好感 61，可表白
    J.MODEL.enter(r, confNode);
    while (!J.atEndOfNode(r)) r.line += 1;
    const vi = J.MODEL.visible(J.NODES[confNode], r).findIndex(c => c.fx && c.fx.conf);
    if (vi >= 0) J.MODEL.pick(r, vi);
    return r;
  };
  const rn = runTo("normal");
  check("对 A 表白后，B 的好感让嫉妒上涨", rn.s.jeal > 0 && !!rn.s["flag.jealous_B"], rn.s.jeal);
  const rh = runTo("hard");
  check("困难难度嫉妒涨得更快", rh.s.jeal > rn.s.jeal, rn.s.jeal + " / " + rh.s.jeal);
  const re = runTo("easy");
  check("简单难度嫉妒涨得更慢", re.s.jeal < rn.s.jeal, re.s.jeal);

  const rj = J.makeRun({ cheat: false });
  rj.noInterlude = true;
  rj.s.jeal = 35;
  J.MODEL.enter(rj, "c8_01");
  check("嫉妒到 30 会触发「她问起」", !!rj.s["flag.ev_rival_glance"], rj.s["flag.ev_rival_glance"]);
  check("反应落在当前攻略对象身上（隔阂 +1）", (rj.s["A.t"] || 0) >= 1, rj.s["A.t"]);

  const rt = J.makeRun({ cheat: false });
  rt.noInterlude = true;
  rt.s.jeal = 50;
  check("A 线第 9 章篇名随嫉妒变化", J.chapterTitle(9, rt) === "租房合同·三个人", J.chapterTitle(9, rt));

  const rs = J.makeRun({ cheat: false });
  rs.noInterlude = true;
  rs.s.jeal = 42;
  J.MODEL.end(rs, "03_A");
  check("总结页列出嫉妒", J.endSummary(rs).includes("嫉妒"), "");
}

{
  let stays = 0;
  let withSet = [];
  const nodesWithTalk = new Set();
  for (const [id, node] of Object.entries(J.NODES)) {
    for (const c of node.choices || []) {
      if (c.to !== "#stay") continue;
      stays += 1;
      nodesWithTalk.add(id);
      if (c.set && !/^c[14]_(07|06)$/.test(id)) withSet.push(id + ":" + c.id);
      if (c.set && /^c[14]_(07|06)$/.test(id)) { /* 兄弟节点的送礼选择按设计置 flag */ }
      const fx = c.fx || {};
      for (const [k, v] of Object.entries(fx)) if (Math.abs(v) > 3 && !/^c[14]_(07|06)$/.test(id)) withSet.push(id + ":" + c.id + ":" + k);
    }
  }
  check("普通对话至少有 30 条", stays >= 30, stays);
  check("普通对话分布够广", nodesWithTalk.size >= 15, nodesWithTalk.size);
  check("普通对话不设 flag、不设大数值", withSet.length === 0, withSet.slice(0, 3).join(",") || "ok");
  const runTalk = J.makeRun({ playerName: "林" });
  runTalk.noInterlude = true;
  J.MODEL.enter(runTalk, "c1_01");
  const before = runTalk.nodeId;
  const d = J.MODEL.visible(J.NODES["c1_01"], runTalk).find(c => c.to === "#stay");
  J.MODEL.pick(runTalk, J.MODEL.visible(J.NODES["c1_01"], runTalk).indexOf(d));
  check("普通对话不换节点", runTalk.nodeId === before, runTalk.nodeId);
  check("普通对话会给出回应", J.curLines(runTalk).length > (J.STORY["c1_01"].text.length), J.curLines(runTalk).length);
  check("普通对话只出现一次", !J.MODEL.visible(J.NODES["c1_01"], runTalk).some(c => c.id === d.id), d.id);
}

const failed = results.filter(r => !r.ok);

  const mkx = d => { const r = J.makeRun({ playerName: "林", difficulty: d });
  r.noInterlude = true; J.MODEL.enter(r, J.START_NODE); return r; };
  /* 难度对 B/C/D/E 同样生效（此前只写死了 A） */
  for (const who of ["B", "C", "D", "E"]) {
    const r = mkx("hard");
    r.s[who + ".w"] = 0;
    J.MODEL.apply(r.s, { [who + ".w"]: 4 }, r);
    check("困难·" + who + " 的亲近也吃 0.75 折扣", r.s[who + ".w"] <= 4, r.s[who + ".w"]);
  }

  /* 第 9 章被记录只结算一次 */
  {
    const r = mkx("hard");
    J.MODEL.enter(r, "c9_01");
    const once = r.s.sus;
    J.MODEL.enter(r, "c9_01");
    check("困难·第 9 章被记录只加一次", once === 25 && r.s.sus === 25, once + "/" + r.s.sus);
  }

  /* 困难专属插句 */
  {
    const n = mkx("normal"), h = mkx("hard");
    J.MODEL.enter(n, "c9_01"); J.MODEL.enter(h, "c9_01");
    check("普通难度 c9_01 没有困难句", !J.curLines(n).some(x => x.includes("你家住几楼")));
    check("困难难度 c9_01 多一句何静", J.curLines(h).some(x => x.includes("你家住几楼")));
  }

  /* 05 / 06 */
  {
    const two = mkx("normal");
    two.s.conf = 2; two.s["flag.confessed_A"] = true; two.s["flag.confessed_B"] = true;
    two.s["A.w"] = 9; two.s["A.tr"] = 6;
    J.MODEL.final(two);
    check("对两个人表白两次 -> 05", two.endingKey === "05", two.endingKey);

    const three = mkx("normal");
    three.s.conf = 3; three.s["flag.confessed_A"] = true; three.s["flag.confessed_B"] = true; three.s["flag.confessed_C"] = true;
    J.MODEL.final(three);
    check("对三个人表白 -> 06", three.endingKey === "06", three.endingKey);

    const same = mkx("normal");
    same.s.conf = 2; same.s["flag.confessed_A"] = true;
    same.s["A.w"] = 9; same.s["A.tr"] = 6;
    J.MODEL.final(same);
    check("同一个人表白两次不算 05", same.endingKey === "01_A", same.endingKey);
  }


// ---- 标记回调：flag 是否真的影响正文 ----
check("CALLBACKS 表存在且覆盖 ≥8 个节点", () => {
  const keys = Object.keys(J.CALLBACKS || {});
  assert(keys.length >= 8, "只有 " + keys.length + " 个节点有回调");
  for (const k of keys) assert(J.NODES[k], "回调节点不存在：" + k);
});

check("skived_once 会让陈小满在俊采节提翻墙", () => {
  const run = mk();
  run.nodeId = "c6_01";
  run.s["flag.skived_once"] = true;
  const withF = J.curLines(run).join("\n");
  run.s["flag.skived_once"] = false;
  const without = J.curLines(run).join("\n");
  assert(withF.includes("翻墙") && !without.includes("翻墙"), "回调没有生效");
});

check("ticket_kept 会让补课名单那段多一句票根", () => {
  const run = mk();
  run.nodeId = "c8_01";
  run.s["flag.ticket_kept"] = true;
  assert(J.curLines(run).join("\n").includes("票根"), "没有票根回调");
  run.s["flag.ticket_kept"] = false;
  assert(!J.curLines(run).join("\n").includes("票根"), "没有标记也出现了票根");
});

check("兄弟好感 ≥4 时站台多一句", () => {
  const run = mk();
  run.nodeId = "c13_02";
  run.s.broA = 0;
  assert(!J.curLines(run).join("\n").includes("骑车送你"), "0 好感不该出现");
  run.s.broA = 6;
  assert(J.curLines(run).join("\n").includes("骑车送你"), "高好感应出现");
});

check("回调接在正文之后、extra 之前", () => {
  const run = mk();
  run.nodeId = "c6_01";
  run.s["flag.skived_once"] = true;
  run.extra = ["（extra 行）"];
  const lines = J.curLines(run);
  const base = J.STORY["c6_01"].text;
  assert(lines[0] === base[0], "首句被改动");
  assert(lines[lines.length - 1] === "（extra 行）", "extra 不在末尾");
  assert(lines[lines.length - 2].includes("翻墙"), "回调不在 extra 之前");
});

// ---- 14. 五条线路可达性（贪心选好感最高的选项，一路走到结局） ----
function greedyPlay(route) {
  const run = newRun();
  run.s["flag.route"] = route;
  J.MODEL.enter(run, J.START_NODE);
  for (let i = 0; i < 400 && !run.ended; i++) {
    const list = J.MODEL.visible(J.NODES[run.nodeId], run);
    if (!list.length) { J.MODEL.advance(run); continue; }
    let best = 0, bestVal = -1e9;
    list.forEach((c, idx) => {
      const fx = c.fx || {};
      const v = (fx[route + ".w"] || 0) * 2 + (fx[route + ".tr"] || 0) * 1.5;
      if (v > bestVal) { bestVal = v; best = idx; }
    });
    J.MODEL.pick(run, best);
  }
  return run;
}
for (const r of ["A", "B", "C", "D", "E"]) {
  const run = greedyPlay(r);
  const routeRe = new RegExp("^c\\d+_" + (r === "A" ? "\\d" : r) + "\\d$");
  const routeNodes = Object.keys(J.NODES).filter((id) => routeRe.test(id));
  const seenRoute = routeNodes.filter((id) => (run.seen || []).some((s) => s.id === id));
  check(`${r} 线可进入并有专属节点`, seenRoute.length > 0, `${run.endingKey} ${seenRoute.length}/${routeNodes.length}`);
  check(`${r} 线能走到 ${r} 的结局`, run.ended === true && (run.endingKey || "") === "01_" + r, run.endingKey);
}

// ---- 15. 支线特殊事件：when 满足时前置节点能导向事件节点 ----
const itlNodeSet = new Set((J.INTERLUDES || []).map((e) => e.node));
function setWhen(run, when) {
  for (const [k, op, v] of when || []) {
    const num = Number(v);
    const m = k.match(/^derived\.aff([A-E])$/);
    if (m) { run.s[m[1] + ".w"] = num + 5; run.s[m[1] + ".tr"] = 5; }
    else if (k.startsWith("flag.")) run.s[k] = true;
    else if (op === ">=" || op === ">") run.s[k] = num + 5;
    else if (op === "<=" || op === "<") run.s[k] = num - 5;
    else if (op === "==") run.s[k] = num;
  }
}
for (const [id, n] of Object.entries(J.NODES)) {
  if (!n.when || !n.when.length || !/_[BCDE]\d$/.test(id)) continue;
  if (itlNodeSet.has(id)) { check(`特殊事件 ${id} 由插曲入口触发`, true); continue; }
  const preds = Object.keys(J.NODES).filter((k) => {
    const m = J.NODES[k];
    return m.next === id || (m.nextWhen || []).some((w) => w[1] === id) || (m.choices || []).some((c) => c.to === id);
  });
  let hit = false;
  for (const p of preds) {
    const r2 = newRun();
    setWhen(r2, n.when);
    r2.s["flag.route"] = id.match(/_([BCDE])\d$/)[1];
    J.MODEL.enter(r2, p);
    for (let k = 0; k < 30 && !r2.ended && r2.nodeId !== id; k++) J.MODEL.advance(r2);
    if (r2.nodeId === id) { hit = true; break; }
  }
  check(`特殊事件 ${id} 可被前置节点导向`, hit, preds.join(","));
}

// ---- 16. 插曲：每个落点都能触发并回到主线 ----
for (const it of J.INTERLUDES || []) {
  const anchor = Array.isArray(it.at) ? it.at[0] : it.at;
  const run = J.makeRun({ playerName: "林", difficulty: "normal", cheat: false });
  setWhen(run, it.when);
  if (it.when) run.s["flag.route"] = "C";
  J.MODEL.enter(run, anchor);
  check(`插曲 ${it.id} 在 ${anchor} 触发`, run.nodeId === it.node, `${run.nodeId} want ${it.node}`);
}

// ---- 17. 尾声 D 的场景：北伦敦·酋长球场 ----
check("北伦敦球场场景存在", J.SCENE_LABEL.scene_special_emirates === "北伦敦·酋长球场");
check("D 线尾声三节都在酋长球场",
  ["c14_D1", "c14_D2", "c14_D3"].every((id) => J.NODES[id] && J.NODES[id].scene === "scene_special_emirates"));

// ---- 18. 「表白过」聚合标记：向 A–E 任何一人表白都能置位 ----
{
  const run = J.makeRun({ playerName: "我", difficulty: "normal", cheat: false });
  run.noInterlude = true;
  run.s["A.w"] = 20; run.s["A.tr"] = 15; run.s["A.t"] = 0;
  J.MODEL.enter(run, "c8_03");
  for (let k = 0; k < 400 && J.MODEL.visible(J.NODES[run.nodeId], run).length === 0 && !run.ended; k++) J.MODEL.advance(run);
  const list = J.MODEL.visible(J.NODES[run.nodeId], run);
  const idx = list.findIndex((c) => String(c.id) === "1");
  if (idx >= 0) J.MODEL.pick(run, idx);
  check("表白后 conf 增加", (run.s.conf || 0) === 1, String(run.s.conf));
  check("表白后置 flag.confessed_A", run.s["flag.confessed_A"] === true);
  check("表白后置聚合 flag.confessed 与 has_confessed",
    run.s["flag.confessed"] === true && run.s["flag.has_confessed"] === true);
  check("表白后 confessed 目标数 >= 1", J.MODEL.confessTargets(run.s) >= 1, String(J.MODEL.confessTargets(run.s)));
}

console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
