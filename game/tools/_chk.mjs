import fs from "fs";
const s = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
for (const id of ["c12_01", "c12_02", "c12_03", "c12_04"]) {
  const i = s.indexOf("STORY." + id + " = ");
  const tail = s.slice(i, i + 60).replace(/\n/g, " ");
  const chIdx = s.indexOf('"ch"', i);
  const show = chIdx > 0 && chIdx - i < 4000 ? s.slice(chIdx, chIdx + 70).replace(/\n/g, " ") : "(no ch nearby)";
  console.log(id, "| head:", tail);
  console.log("   ch:", show);
}
