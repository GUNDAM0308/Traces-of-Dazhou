import fs from "fs";
import { HTML, spanOf } from "./_lib.mjs";
let s = fs.readFileSync(HTML, "utf8");
let ok = 0;
const sp = spanOf(s, "c8_B4");
if (sp) {
  let blk = s.slice(sp[0], sp[1]);
  const a = "（十月，剧院。她提前半小时到";
  if (blk.indexOf(a) >= 0) {
    blk = blk.replace(a, "（三个月后，十月，剧院。她提前半小时到");
    s = s.slice(0, sp[0]) + blk + s.slice(sp[1]);
    ok++;
  }
}
const oldCh = '"ch":{"1":"帮她把画板搬上楼"';
const ni = s.indexOf(oldCh);
if (ni >= 0) {
  s = s.slice(0, ni) + '"ch":{"1":"帮她把谱架搬上楼"' + s.slice(ni + oldCh.length);
  ok++;
}
fs.writeFileSync(HTML, s, "utf8");
console.log("ok", ok);
