import fs from "node:fs";
const h = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
for (const pat of ['"c2_01"', "'c2_01'", "c2_01: {"]) {
  console.log(pat, h.indexOf(pat));
}
const i = h.indexOf('"c2_01"');
if (i > 0) console.log(h.slice(i, i + 700));
