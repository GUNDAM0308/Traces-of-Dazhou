import fs from "node:fs";
const P = "D:/戛云旧迹/game/index.html";
let h = fs.readFileSync(P, "utf8");
const s0 = h.indexOf("STORY.c2_01 = ");
let e = h.indexOf("\nSTORY.", s0);
if (e < 0) e = h.length - 1;
const o = JSON.parse(h.slice(h.indexOf("{", s0), h.lastIndexOf("}", e) + 1));
const nar = [
  "（球场边的水泥地晒了一天，脚踩上去还是热的。）",
  "（篮板下面有一小片阴影，阴影里蹲着两个高一的学生在系鞋带。）",
  "（报名表被砖压着，纸角还是翘起来。）",
  "（远处的广播响了一下，又停了，像有人在试音。）",
  "（陈小满把笔别在耳朵上，笔帽是咬过的。）",
  "（我签完名，手上留了一点圆珠笔的蓝。）"
];
o.text = o.text.slice(0, -1).concat(nar, o.text.slice(-1));
o.ch = {
  "1": "在球类名单上签名",
  "2": "报羽毛球",
  "d1": "问周雨桐 A 类怎么报",
  "d2": "问陈小满项目怎么定",
  "3": "去后勤帮忙"
};
h = h.slice(0, s0) + "STORY.c2_01 = " + JSON.stringify(o) + ";" + h.slice(e);
fs.writeFileSync(P, h, "utf8");
const dlg = o.text.filter(x => /^([^：，。！？…\s]{1,8})：/.test(x)).length;
console.log("lines", o.text.length, "dlg", dlg, "nar", o.text.length - dlg, "ch", Object.keys(o.ch).length);
