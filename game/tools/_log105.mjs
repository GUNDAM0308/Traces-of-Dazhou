import fs from "node:fs";
const P = "D:/戛云旧迹/game/index.html";
let h = fs.readFileSync(P, "utf8");
const entry = { at: "2026.12.05 15:56", stage: "beta", level: "minor", title: "小章标准：50 句对白 + 30 行环境", items: [
  "定标准：每个节点 ≥50 句对白、≥30 行环境与内心，合计 85 行上下",
  "样板：c1_04 窗台一节做到 98 行（66 句对白 / 32 行环境），人物加了陈小满、刘一鸣、周雨桐进出，事件推进到「换元那道题」与「别跟我妈说」",
  "新增 tools/_dlg.mjs：逐节点统计对白与环境行数，输出各章区间与达标数，作为扩写的验收尺"
]};
h = h.replace("const CHANGELOG = [\n", "const CHANGELOG = [\n  " + JSON.stringify(entry) + ",\n");
fs.writeFileSync(P, h, "utf8");
console.log("ok");
