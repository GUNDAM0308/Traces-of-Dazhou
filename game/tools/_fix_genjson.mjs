import fs from 'node:fs';
const P = 'D:/戛云旧迹/game/tools/gen-json.mjs';
let s = fs.readFileSync(P, 'utf8');
let n = 0;
const rep = (from, to, label) => {
  const k = s.split(from).length - 1;
  if (k !== 1) throw new Error(`[${label}] anchor count=${k}`);
  s = s.replace(from, to); n++;
};

/* 成就表：从 index.html 的 DATA 重建，不再沿用旧 json.json（以前 out.achievements = old.achievements 导致永远停在 30 条） */
rep(`  achievements: { total: old.achievements.total, registered: old.achievements.non_ending.length + old.achievements.ending_achievements.length, missing_ids: [2], note: "缺 id 2 的名称与条件，未编造" },`,
    `  achievements: { total: J.DATA.achievements.total, registered: J.DATA.achievements.other.length + J.DATA.achievements.endings.length, missing_ids: [], note: "32 项全部登记：6 个非结局 + 26 个结局" },`, 'systems.achievements');

/* 结局文本状态：按 ENDING_TEXT 实际长度算，不再手写 pending */
rep(`    text_status: { written: endingKeys, pending: ["01_B", "02_B", "03_B", "07_B", "01_C", "02_C", "03_C", "07_C", "01_D", "02_D", "03_D", "07_D", "05", "06"] }`,
    `    text_status: (() => {
      const all = J.FORCE_ENDINGS.slice();
      const written = all.filter((k) => J.ENDING_TEXT[k] && (J.ENDING_TEXT[k].body || []).length >= 3);
      return { written, pending: all.filter((k) => !written.includes(k)) };
    })()`, 'text_status');

/* 阈值从 DATA 取（E_ENTRY 已改成实际可达的 10） */
rep(`    thresholds: old.ending_logic.thresholds,`, `    thresholds: J.DATA.ending_logic.thresholds,`, 'thresholds');

/* 结局判定说明更新 */
rep(`      "第 13 章末 final：conf ≥ 2 → 02_<线>（一期守卫，05/06 属二期）；conf === 1 → aff ≥ 60 ? 01_<线> : 02_<线>；conf === 0 → aff ≥ 60 ? 03_<线> : (warmthMax ≥ 6 ? 04_1 : 04_2)"`,
    `      "第 13 章末 final：conf ≥ 3 且表白对象 ≥ 2 → 06；conf ≥ 2 且表白对象 ≥ 2 → 05；其余 conf ≥ 2 → 02_<线>；conf === 1 → aff ≥ 60 ? 01_<线> : 02_<线>；conf === 0 → aff ≥ 60 ? 03_<线> : (warmthMax ≥ 6 ? 04_1 : 04_2)；09 需要 conf 0 且 sc ≥ SCORE_PROTECT(660)"`, 'final order');

/* 成就表本体：重建 */
rep(`  achievements: old.achievements,`,
    `  achievements: {
    total: J.DATA.achievements.total,
    non_ending: J.DATA.achievements.other,
    ending_achievements: J.DATA.achievements.endings.map((e) => ({ id: e[0], name: e[1], lyric: e[2] }))
  },`, 'achievements body');

/* pending 只列真正没做完的 */
rep(`  pending: [
    "B/C/D 六十三个节点的正文与选项文案",
    "01_B…07_D 与 05/06 的终局文本",
    "E 线（祁野）的角色设计与剧情",
    "第 4 章跨半年的逐月节点",
    "成就 id 2 的名称与条件",
    "浏览器实测 showDirectoryPicker 写文件"
  ]`,
    `  pending: [
    "E 线（祁野）二期补厚：21 个节点现 1729 字，目标每节 350–400 字",
    "A 线班级表（赵清和 1 班 / 3 班）与 C 线身份（美术 / 音乐）待作者定夺，见 查错报告.md",
    "浏览器实测 showDirectoryPicker 写文件（导出目标文件夹）"
  ]`, 'pending');

fs.writeFileSync(P, s, 'utf8');
console.log('gen-json patched:', n, 'edits');
