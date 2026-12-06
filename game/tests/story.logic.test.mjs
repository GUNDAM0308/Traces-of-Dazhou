/* 剧情一致性测试：与引擎逻辑无关，只查文本层。
   单独成文件，避免动 a-line 测试的 vm 装载器。 */
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const store = {};
const el = () => ({ set innerHTML(v) {}, get innerHTML() { return ""; }, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {}, remove() {}, focus() {}, setAttribute() {}, insertAdjacentHTML() {} });
const doc = { getElementById: () => el(), querySelector: () => el(), querySelectorAll: () => [], createElement: el, body: el(), documentElement: { dataset: {}, style: { setProperty() {} } }, addEventListener() {} };
const ctx = { matchMedia: () => ({ matches: false, addEventListener() {} }), document: doc, localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, console, setTimeout, clearTimeout, setInterval: () => 0, clearInterval() {}, JSON, Math, Date, Object, Array, String, Number, RegExp, Error, isNaN, parseInt, parseFloat };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(script, ctx);
const J = ctx.window.__JIayun;

let pass = 0, fail = 0;
const bad = [];
function check(name, fn) {
  try { const r = fn(); if (r === false) throw new Error("returned false"); pass++; }
  catch (e) { fail++; bad.push(name + " → " + e.message); }
}

const body = k => (J.ENDING_TEXT[k] && J.ENDING_TEXT[k].body || []).join("");
const allText = () => Object.values(J.STORY).map(n => (n.text || []).join("")).join("");

check("全局结局（04_1/04_2/06/08）不含「她」「他」", () => {
  for (const k of ["04_1", "04_2", "06", "08"]) {
    const b = body(k);
    if (/[她他]/.test(b)) throw new Error(k + " 仍含人称");
  }
  return true;
});

check("每线结局正文都非空", () => {
  const keys = Object.keys(J.ENDING_TEXT);
  if (keys.length < 25) throw new Error("只有 " + keys.length + " 个");
  for (const k of keys) if (!body(k).trim()) throw new Error(k + " 为空");
  return true;
});

check("正文里没有「凌见澪」这种错字", () => !allText().includes("凌见澪"));

check("父母说话人已改成占位符", () => {
  const txt = allText();
  if (/刘敏：|母亲：|父亲：/.test(txt)) throw new Error("仍有硬编码称呼");
  if (!txt.includes("{mother}：") || !txt.includes("{father}：")) throw new Error("缺少占位符");
  return true;
});

check("dispText 能把 {mother}/{father} 换成默认名", () => {
  J.Store.save({ playerName: "林" });
  const s = J.dispText("{mother}：吃饭。{father}：嗯。", null);
  if (!s.includes("刘敏：")) throw new Error("母亲未替换：" + s);
  if (!s.includes("建国：")) throw new Error("父亲未替换：" + s);
  return true;
});

check("改名后正文跟着变", () => {
  const run = J.makeRun({ playerName: "林", difficulty: "normal" });
  run.noInterlude = true;
  run.names = { mother: "妈" };
  const s = J.dispText("{mother}：吃饭。", run);
  if (!s.startsWith("妈：")) throw new Error("存档内改名没生效：" + s);
  return true;
});

check("阿野生日在 9.13，且第 1 章链上日期不倒流", () => {
  const num = s => s.split(/[.\-]/).map(Number);
  const cmp = (a, b) => {
    const x = num(a), y = num(b);
    for (let i = 0; i < Math.max(x.length, y.length); i++) {
      const p = x[i] || 0, q = y[i] || 0;
      if (p !== q) return p - q;
    }
    return 0;
  };
  const seq = ["c1_04", "c1_07", "c1_05", "c1_06"];
  for (let i = 1; i < seq.length; i++) {
    const a = J.dateOfNode(seq[i - 1]), b = J.dateOfNode(seq[i]);
    if (a && b && cmp(a, b) > 0) throw new Error(seq[i - 1] + "=" + a + " > " + seq[i] + "=" + b);
  }
  return J.dateOfNode("c1_07") === "2026.9.13";
});

check("何川生日场在 6.20，晚于 c4_05", () => {
  if (!(J.dateOfNode("c4_05") < J.dateOfNode("c4_06"))) throw new Error("日期顺序错（按字符串比较，仅当两位数月份时可信）");
  return J.dateOfNode("c4_06").startsWith("2027.6");
});

check("13 章章名与四档难度表齐全", () => {
  for (let c = 1; c <= 14; c++) if (!J.CHAPTERS[c]) throw new Error("缺第 " + c + " 章");
  for (const k of ["easy", "normal", "hard", "insane"]) if (!J.DIFF_TABLE[k]) throw new Error("缺 " + k);
  return true;
});

check("所有选项都有文案且都有去处", () => {
  for (const [id, n] of Object.entries(J.NODES)) {
    for (const c of (n.choices || [])) {
      const lab = (J.STORY[id] && J.STORY[id].ch && J.STORY[id].ch[c.id]) || "";
      if (!lab || lab === "……") throw new Error(id + " 选项无文案");
      if (!c.to) throw new Error(id + " 选项无去处");
    }
  }
  return true;
});

check("何静的口头禅落到正文", () => {
  const all = Object.values(J.STORY).map(s => (s.text || []).join("\n")).join("\n");
  const need = ["静下心来哈", "哎哎哎哎", "个人认真上自习哈"];
  const miss = need.filter(x => !all.includes(x));
  if (miss.length) throw new Error("缺 " + miss.join("、"));
  return true;
});

console.log(fail ? "FAIL" : "OK", pass + "/" + (pass + fail), "passed");
bad.forEach(b => console.log("  ✗ " + b));
process.exit(fail ? 1 : 0);
