import fs from "node:fs";
const h = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
const i = h.indexOf('"c2_01":');
const e = h.indexOf('"c2_02":', i);
const block = h.slice(i, e);
console.log("len", block.length);
const cs = block.slice(block.indexOf('"choices"'));
console.log(cs.slice(0, 1400));
