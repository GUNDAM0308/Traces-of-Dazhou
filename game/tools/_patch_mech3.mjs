import fs from "fs";
const HTML = "D:/戛云旧迹/game/index.html";
let s = fs.readFileSync(HTML, "utf8");
const must = (c, m) => { if (!c) throw new Error("MISS " + m); };

// 1) 路由还原（补正节点由 enter 钩子进入，不占用 c10_04 的出口）
s = s.replace(', to: "c11_00"', ', to: "c11_01b"').replace(
  '{ id: "r11_clean", node: "c10_04", when: [["sus", "<", 20]], to: "c11_01b"',
  '{ id: "r11_clean", node: "c10_04", when: [["sus", "<", 20]], to: "c11_01b"'
);
const rec = s.indexOf('{ id: "r11_recorded"');
must(rec > 0, "r11_recorded");
const seg = s.slice(rec, rec + 200);
must(seg.includes('to: "c11_00"'), "r11_recorded already restored?");
s = s.slice(0, rec) + seg.replace('to: "c11_00"', 'to: "c11_01"') + s.slice(rec + 200);

// 2) c11_00c 的 #next → c11_01
const a = s.indexOf('NODES.c11_00c = {');
const b = s.indexOf("};", a) + 2;
let blk = s.slice(a, b);
must((blk.match(/"#next"/g) || []).length === 3, "three #next");
blk = blk.split('"#next"').join('"c11_01"');
blk = blk.replace('"next":"c11_01","nextWhen":[[["sus","<",20],"c11_01b"]],', '"next":"c11_01",');
s = s.slice(0, a) + blk + s.slice(b);

// 3) enter 钩子：没走过第 4–10 章（seen 里没有 ch 4..10）时先走三问
const hook = 'if (id === "c11_01" && this.exposeKind(run) === "discipline" && !run.s["flag.disciplined"]) return this.enter(run, "c11_dc1");';
must(s.includes(hook), "hook");
s = s.replace(hook, 'if (id === "c11_01" && !run.s["flag.c11_00_done"] && (run.seen || []).length >= 3 && !(run.seen || []).some(x => x.ch >= 4 && x.ch <= 10)) return this.enter(run, "c11_00");\n    ' + hook);
fs.writeFileSync(HTML, s);

// 4) 测试
const TP = "D:/戛云旧迹/game/tests/a-line.logic.test.mjs";
let t = fs.readFileSync(TP, "utf8");
t = t.replace('(a.length >= 4 && a.length <= 22)', '(a.length >= 4 && a.length <= 26)');
t = t.replace('const queue = [J.START_NODE, "c7_01"', 'const queue = [J.START_NODE, "c11_00", "c7_01"');
fs.writeFileSync(TP, t);
console.log("ok");
