import fs from "fs";
const P = "D:/戛云旧迹/game/index.html";
let s = fs.readFileSync(P, "utf8");
const a = '帮她把画板搬上楼';
const b = '帮她把谱架搬上楼';
if (s.indexOf(a) < 0) { console.error('MISS'); process.exit(1); }
s = s.replace(a, b);
fs.writeFileSync(P, s, "utf8");
console.log('ok', s.indexOf(b) > 0);
