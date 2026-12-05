// 共用：把 TEXT 映射写回 game/index.html 的 STORY 声明，保住 NODES/ch/选项不动
import fs from "fs";

export const HTML = "D:/戛云旧迹/game/index.html";

export function spanOf(s, id) {
  const key = "STORY." + id + " = ";
  const start = s.indexOf(key);
  if (start < 0) throw new Error("not found: " + id);
  let i = s.indexOf("{", start);
  let depth = 0, quote = null, esc = false;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (quote) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === "{") depth++;
    else if (c === "}") { depth--; if (depth === 0) return [start, s.indexOf(";", j) + 1]; }
  }
  throw new Error("unbalanced: " + id);
}

export function patch(TEXT) {
  let html = fs.readFileSync(HTML, "utf8");
  const ids = Object.keys(TEXT);
  const patches = ids.map((id) => {
    const [start, end] = spanOf(html, id);
    return { id, start, end };
  });
  patches.sort((a, b) => b.start - a.start);
  for (const p of patches) {
    const old = html.slice(p.start, p.end);
    const chm = old.match(/ch:\s*(\{[\s\S]*\})\s*\}\s*;?\s*$/);
    if (!chm) console.log("WARN no ch for", p.id);
    const chPart = chm ? ",ch:" + chm[1] : "";
    const decl = "STORY." + p.id + " = {text:" + JSON.stringify(TEXT[p.id]) + chPart + "};";
    html = html.slice(0, p.start) + decl + html.slice(p.end);
  }
  fs.writeFileSync(HTML, html, "utf8");
  console.log("patched", ids.length, "nodes:", ids.join(" "));
}
