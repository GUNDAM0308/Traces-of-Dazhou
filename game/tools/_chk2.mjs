import fs from "fs";
const s = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
const i = s.indexOf("STORY.c12_01 = ");
const nxt = s.indexOf("STORY.c12_02", i);
console.log("c12_01 decl length:", nxt - i);
console.log(s.slice(nxt - 400, nxt + 200).replace(/\n/g, "\n|"));
