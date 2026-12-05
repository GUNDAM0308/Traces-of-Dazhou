import fs from "node:fs";
const h = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
const i = h.indexOf('"c2_01"');
const s = h.indexOf("{", i + 8);
const e = h.indexOf('"c2_02"', s);
const block = h.slice(s, e);
const ids = [...block.matchAll(/"id":"([^"]+)"/g)].map(m => m[1]);
console.log("ids", ids.join(","));
console.log(block.slice(0, 1200));
