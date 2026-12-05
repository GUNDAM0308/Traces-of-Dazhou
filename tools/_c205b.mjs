import fs from "node:fs";
const P = "D:/戛云旧迹/game/index.html";
let h = fs.readFileSync(P, "utf8");
const s0 = h.indexOf("STORY.c2_05 = ");
const e = h.indexOf("\nSTORY.", s0 + 10);
const o = JSON.parse(h.slice(h.indexOf("{", s0), h.lastIndexOf("}", e) + 1));
const rep = [
  ["我：……哦。", "我：……哦，好。"],
  ["我：篮球。", "我：呃，篮球。抽签抽到的。"],
  ["我：没有了。", "我：没、没有了。"],
  ["我：去看节目。", "我：呃……我去看节目了。就、就站在二楼后头，没往前挤。"],
  ["这个问题我准备过，但准备过的答案一开口就变薄了。我说排练到一半我才进去的，她没接，只把红笔放下，笔帽扣上，扣得很慢。", "这个问题我在心里答过两遍，说出来还是只剩半句。「排练到一半我才进去的」，我说。她没接话，只把红笔放下，笔帽扣上，扣得很慢，扣了两次才扣严。"],
  ["我：我没有。", "我：我没有……真的没有。"],
  ["我：……", "我：……（我不知道该看哪儿，就看着桌角。）"],
  ["我：谁的情况。", "我：谁、谁的情况？"],
  ["我：我知道。", "我：我知道，我记住了。"],
  ["我：什么情况。", "我：什么情况……我是说，怎么才算。"],
  ["我说知道了，拉开门。", "我说知道了，声音有点发干。拉开门的时候手滑了一下，门把手是凉的。"],
  ["我：这是什么。", "我：这、这是什么？"]
];
for (const [a, b] of rep) {
  if (!o.text.includes(a)) { console.log("skip", a.slice(0, 12)); continue; }
  o.text = o.text.map(x => (x === a ? b : x));
}
h = h.slice(0, s0) + "STORY.c2_05 = " + JSON.stringify(o) + ";" + h.slice(e);
fs.writeFileSync(P, h, "utf8");
console.log("chars", o.text.join("").replace(/\s/g, "").length);
