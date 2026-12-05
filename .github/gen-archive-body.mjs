import fs from "fs";

const man = JSON.parse(fs.readFileSync("archive/manifest.json", "utf8"));
const rows = man.map((m) => {
  const items = (m.items || []).map((s) => "· " + String(s).replace(/\|/g, "\\|")).join("<br>");
  return `| \`${m.version}\` | ${m.at} | **${String(m.title).replace(/\|/g, "\\|")}**<br>${items} | \`index.${m.version}.html\` |`;
});
const body = `# 历史版本归档（alpha.1.0 → beta.10.11）

每个版本的 \`index.html\` 都保留在资产里，双击即可玩。说明一栏取自游戏内 \`CHANGELOG\` 的对应条目（标题 + 变更点），顺序与更新日志一致。

> 当前版本请用 [\`rc.1.0\`](../releases/tag/rc.1.0)；更早的 \`Beta\` 发布页只有 beta.10.11 一个文件。

| 版本 | 日期 | 更新日志说明 | 资产 |
|---|---|---|---|
${rows.join("\n")}
`;
process.stdout.write(body);
