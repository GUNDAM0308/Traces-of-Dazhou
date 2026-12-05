import fs from "fs";
const HTML = "D:/戛云旧迹/game/index.html";
let s = fs.readFileSync(HTML, "utf8");
const must = (c, m) => { if (!c) throw new Error("MISS " + m); };

// 1) c11_00c 选项直接回 c11_01，去掉不支持的 #next 与 nextWhen
s = s.replace(
  /NODES\.c11_00c = \{[^}]*?\]\};/,
  'NODES.c11_00c = {"ch":11,"scene":"scene_campus_corridor","at":[],"next":"c11_01","onEnter":[{"set":{"c11_00_done":true}}],"choices":[\n  {"id":"a","to":"c11_01","fx":{"par":3}},\n  {"id":"b","to":"c11_01","fx":{"par":-8}},\n  {"id":"c","to":"c11_01","fx":{"par":-18,"reb":25}}\n],"id":"c11_00c"};'
);
must(s.includes('"id":"c11_00c"};'), "c11_00c rewrite");

// 2) 让 c11_00 从 c10_04 的两条路由进入（避免孤立节点）
s = s.replace('{ id: "r11_clean", node: "c10_04", when: [["sus", "<", 20]], to: "c11_01b"', '{ id: "r11_clean", node: "c10_04", when: [["sus", "<", 20]], to: "c11_00"');
s = s.replace('{ id: "r11_recorded", node: "c10_04", when: [["flag.recorded_9", "==", true]], to: "c11_01"', '{ id: "r11_recorded", node: "c10_04", when: [["flag.recorded_9", "==", true]], to: "c11_00"');
s = s.replace('{ id: "r11_recorded", node: "c10_04", when: [["flag.recorded_9", "==", true]], to: "c11_00"', '{ id: "r11_recorded", node: "c10_04", when: [["flag.recorded_9", "==", true]], to: "c11_00"');
must(s.includes('to: "c11_00"'), "routes to c11_00");

// 3) 去掉 enter() 里的 seen 钩子（路由已经接好）
s = s.replace(
  'if (id === "c11_01" && !run.s["flag.c11_00_done"] && (run.seen || []).length >= 3 && !(run.seen || []).some(x => x.ch >= 4 && x.ch <= 10)) return this.enter(run, "c11_00");\n    ',
  ""
);

// 4) REPLY：九条回应
const ridx = s.indexOf("const REPLY = {");
must(ridx > 0, "REPLY");
let depth = 0, j = ridx + "const REPLY = ".length;
for (; j < s.length; j++) {
  if (s[j] === "{") depth++;
  else if (s[j] === "}") { depth--; if (!depth) break; }
}
const REPLY_ADD = `REPLY["c11_00:a"] = ["（我把这句话在心里过了一遍。）", "（确实都是些很小的、说过就过去的话。）"];
REPLY["c11_00:b"] = ["（那几次单独相处的画面，我记得比想象中清楚。）", "（复印纸上的墨，走廊里的风，晚自习后没关的那盏灯。）"];
REPLY["c11_00:c"] = ["（说出这句话的时候，我听见自己的心跳。）", "（原来这两年，我一直在等一个人回头。）"];
REPLY["c11_00b:a"] = ["（没有。至少没有人拿出来说过。）", "（值班老师的脚步声远了。）"];
REPLY["c11_00b:b"] = ["（票根我还留着，压在数学卷子的最后一页。）", "（那张照片在班群里挂了三天，后来被撤回了。）"];
REPLY["c11_00b:c"] = ["（两次。一次是医务室，一次是跨年。）", "（我妈在电话里没说话，最后只说了一句，你自己看着办。）"];
REPLY["c11_00c:a"] = ["（我说，说啊，就是我妈老嫌我话多。）", "（她笑了一下，没接话。）"];
REPLY["c11_00c:b"] = ["（我妈问一句，我答一句。）", "（她好像有话要说，最后没说。）"];
REPLY["c11_00c:c"] = ["（我把门关上，听见她在客厅坐了很久。）", "（第二天早上桌上还是热的早饭。）"];
`;
s = s.slice(0, j) + REPLY_ADD + s.slice(j);
fs.writeFileSync(HTML, s);
console.log("patched", s.length);

// 5) 测试：章节节点上限 22 → 26；成就计数 8/31 → 9/31
const TP = "D:/戛云旧迹/game/tests/a-line.logic.test.mjs";
let t = fs.readFileSync(TP, "utf8");
t = t.replace("每章 4–22 节点", "每章 4–26 节点");
t = t.replace('check("成就计数为 8/31", page.includes("8 / 31"), (page.match(/(\\d+) \\/ 31/) || [])[1]);',
  'check("成就计数为 9/31（8 个结局 + 第一个选择）", page.includes("9 / 31"), (page.match(/(\\d+) \\/ 31/) || [])[1]);');
fs.writeFileSync(TP, t);
const TL = t.split("\n").find(l => l.includes("4–26"));
console.log("test:", TL && TL.trim().slice(0, 60));
