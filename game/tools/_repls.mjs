import fs from "node:fs";
const s = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
const want = process.argv[2] || "c10_";
const re = new RegExp('"' + want + '[^"]*": \\[[\\s\\S]*?\\]', "g");
for (const m of s.matchAll(re)) console.log(m[0].replace(/\s+/g, " ").slice(0, 600));
