import fs from "node:fs";
const P = "D:/戛云旧迹/game/index.html";
let h = fs.readFileSync(P, "utf8");
const s0 = h.indexOf("STORY.c1_04 = ");
let e = h.indexOf("\nSTORY.", s0);
if (e < 0) e = h.length - 1;
const o = JSON.parse(h.slice(h.indexOf("{", s0), h.lastIndexOf("}", e) + 1));
const extra = [
  "（她的袖口有一点粉笔灰，是刚才擦黑板留下的。）",
  "（楼下有人在喊集合，喊了两遍，没人应。）",
  "（窗玻璃上的水汽被谁用手指划过一道，从里到外。）",
  "（我低头看自己的鞋，鞋边沾着操场带回来的红土。）",
  "（铃响过之后，走廊会先安静两秒，再吵起来。）",
  "（她走远了，书抱在胸前，背挺得很直。）"
];
o.text = o.text.slice(0, -2).concat(extra, o.text.slice(-2));
h = h.slice(0, s0) + "STORY.c1_04 = " + JSON.stringify(o) + ";" + h.slice(e);
fs.writeFileSync(P, h, "utf8");
const dlg = o.text.filter(x => /^([^：，。！？…\s]{1,8})：/.test(x)).length;
console.log("lines", o.text.length, "dlg", dlg, "nar", o.text.length - dlg);
