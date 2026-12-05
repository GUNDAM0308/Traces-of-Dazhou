import fs from "node:fs";
const h = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
const re = /STORY\.(c\d+_[A-Z]?\d+b?) = (\{.*?\});\n/g;
let m, rows = [];
while ((m = re.exec(h))) {
  const o = JSON.parse(m[2]);
  const t = o.text || [];
  const dlg = t.filter(x => /^([^：，。！？…\s]{1,8})：/.test(x)).length;
  rows.push({ id: m[1], ch: Number((m[1].match(/^c(\d+)/) || [])[1] || 0), lines: t.length, dlg, nar: t.length - dlg });
}
const by = {};
for (const r of rows) if (r.ch) (by[r.ch] = by[r.ch] || []).push(r);
let out = [];
for (const ch of Object.keys(by).sort((a, b) => a - b)) {
  const a = by[ch];
  const dl = a.map(r => r.dlg), tl = a.map(r => r.lines);
  out.push(`ch${ch}: n=${a.length} dlg ${Math.min(...dl)}–${Math.max(...dl)} (avg ${(dl.reduce((x, y) => x + y, 0) / a.length).toFixed(1)}) lines ${Math.min(...tl)}–${Math.max(...tl)} | ok ${a.filter(r => r.dlg >= 50 && r.nar >= 30).length}`);
}
const short = rows.filter(r => r.dlg < 50 || r.nar < 30).map(r => `${r.id}(${r.dlg}/${r.nar})`);
console.log(out.join("\n"));
console.log("total", rows.length, "meet", rows.filter(r => r.dlg >= 50 && r.nar >= 30).length);
console.log("short sample:", short.slice(0, 12).join(" "));
