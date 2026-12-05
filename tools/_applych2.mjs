import fs from "node:fs";
const P = "D:/戛云旧迹/game/index.html";
let h = fs.readFileSync(P, "utf8");
const data = JSON.parse(fs.readFileSync("D:/戛云旧迹/game/tools/_ch2.json", "utf8"));
const report = [];
for (const id of Object.keys(data)) {
  const s0 = h.indexOf("STORY." + id + " = ");
  if (s0 < 0) { report.push(id + " MISSING"); continue; }
  let e = h.indexOf("\nSTORY.", s0 + 10);
  const endIdx = e < 0 ? h.length - 1 : e;
  const obj = JSON.parse(h.slice(h.indexOf("{", s0), h.lastIndexOf("}", endIdx) + 1));
  const text = data[id];
  const out = { text, ch: obj.ch || {} };
  h = h.slice(0, s0) + "STORY." + id + " = " + JSON.stringify(out) + ";" + h.slice(endIdx);
  const dlg = text.filter(x => /^([^：，。！？…\s]{1,8})：/.test(x)).length;
  report.push(`${id} lines=${text.length} dlg=${dlg} nar=${text.length - dlg} ch=${Object.keys(out.ch).length}`);
}
fs.writeFileSync(P, h, "utf8");
console.log(report.join("\n"));
