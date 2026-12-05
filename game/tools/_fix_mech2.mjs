import fs from 'node:fs';
const P = 'D:/戛云旧迹/game/index.html';
let s = fs.readFileSync(P, 'utf8');
let n = 0;
const rep = (from, to, label) => {
  const k = s.split(from).length - 1;
  if (k !== 1) throw new Error(`[${label}] anchor count=${k}`);
  s = s.replace(from, to);
  n++;
};

/* M1 E 线入口：aff(E) 上限只有 10（c5_07 w1+tr1 → 7+3），门写 40 永远进不去 */
rep('LOVE_THRESHOLD: 60, LOVE_THRESHOLD_E: 70, E_ENTRY: 40,',
    'LOVE_THRESHOLD: 60, LOVE_THRESHOLD_E: 70, E_ENTRY: 10,', 'E_ENTRY');
rep('E: !!(Store.settings && Store.settings.hiddenLover) && this.aff(s, "E") >= 40',
    'E: !!(Store.settings && Store.settings.hiddenLover) && this.aff(s, "E") >= DATA.ending_logic.thresholds.E_ENTRY', 'routeOf E');

/* M2 结局 09：sc 乐观上限 670，700 不可达 */
rep('const SCORE_PROTECT = 700;', 'const SCORE_PROTECT = 660;', 'SCORE_PROTECT');

/* M4 成就总数：other 6 + endings 26 = 32 */
rep('  achievements: {\n    total: 31,', '  achievements: {\n    total: 32,', 'achievements.total');

/* M12 阶段号与版本对齐 */
rep('const STAGE = "beta";', 'const STAGE = "rc";', 'STAGE');

/* M5 存档版本 */
rep('const SAVE_SLOTS = 4; // 0 = 自动，1..3 = 手动',
    'const SAVE_SLOTS = 4; // 0 = 自动，1..3 = 手动\nconst SAVE_VERSION = 2; // 存档结构版本：读档/导入时据此拒绝或迁移', 'SAVE_VERSION');
rep('return { app: "jiayun", version: 1, kind, slot, meta, state: run };',
    'return { app: "jiayun", version: SAVE_VERSION, kind, slot, meta, state: run };', 'buildSave version');
rep(`  if (!raw || raw.app !== "jiayun" || !raw.state) return null;
  return raw;`,
    `  if (!raw || raw.app !== "jiayun" || !raw.state) return null;
  if (Number(raw.version) > SAVE_VERSION) return null; // 更新版本的存档：旧客户端不解读，避免写坏
  raw.state = migrateState(raw.state);
  return raw;`, 'readSave migrate');
rep(`/* =========================================================================
   4. 存档层
   ========================================================================= */`,
    `/* =========================================================================
   4. 存档层
   ========================================================================= */
/* 老存档补齐新字段：缺的键从 STATE_INIT 拷初值，避免 undefined 参与比较后结局静默漂移 */
function migrateState(st) {
  if (!st || typeof st !== "object") return st;
  if (!st.s || typeof st.s !== "object") st.s = {};
  Object.keys(STATE_INIT).forEach((k) => { if (st.s[k] === undefined) st.s[k] = STATE_INIT[k]; });
  if (!Number.isInteger(st.chapter)) st.chapter = 1;
  if (!st.player || typeof st.player !== "object") st.player = { name: "林" };
  if (!Array.isArray(st.seen)) st.seen = [];
  if (!Array.isArray(st.log)) st.log = [];
  if (!st.counters || typeof st.counters !== "object") st.counters = { choices: 0, lines: 0 };
  return st;
}`, 'migrateState fn');
rep(`    if (!Number.isInteger(s.version)) { bad("缺少版本号"); return null; }`,
    `    if (!Number.isInteger(s.version)) { bad("缺少版本号"); return null; }
    if (s.version > SAVE_VERSION) { bad(\`存档版本 \${s.version} 高于当前 \${SAVE_VERSION}\`); return null; }`, 'validateImport version');

/* M6 重置进度：文案与真实删除范围一致 */
rep('if (!confirm(`清空 ${SAVE_SLOTS - 1} 个存档槽与成就进度？此操作不可撤销。`)) return;',
    'if (!confirm(`清空本世界的 ${SAVE_SLOTS} 个存档槽（含自动存档）？`)) return;\n  if (!confirm("还会清空所有世界的成就与结局图鉴，此操作不可撤销。确定继续？")) return;', 'reset-progress');

/* M8/M10 自动播放与打字机：切屏统一复位 */
rep('  if (screen !== "game") cancelAuto();\n  if (screen === "game") syncCheat();',
    '  if (screen !== "game") cancelAuto();\n  stopTypewriter();\n  App.autoPaused = false;\n  if (screen === "game") syncCheat();', 'go() reset');

/* M9 同名判定：并入玩家在设置里改过的名字 */
rep('const pool = [Store.settings.loverAName].concat(DATA.lovers.map(l => l.default_name)).filter(Boolean);',
    'const custom = Object.values((Store.settings && Store.settings.names) || {});\n  const pool = [Store.settings.loverAName].concat(DATA.lovers.map(l => l.default_name), custom).filter(Boolean);', 'nameMatchesLover');

/* M3/M7 成就页说明：把「不可达」改成真实条件说明 */
rep('<p class="hint">解锁后写明结局名与它对应的歌词；未解锁的结局只显示编号。B/C/D/E 线与 05/06 属后续期次，现在不可达。</p>',
    '<p class="hint">解锁后写明结局名与它对应的歌词；未解锁的结局只显示编号。07_A–07_E 与 08 需要「普通」及以上难度；05（三人游）、06（心乱飞）需要多周目或作弊面板；E 线需要在设置里打开隐藏角色。</p>', 'achiev hint');

/* M12 过期注释 */
rep('/* 强制结局：全部结局 id（A–E 各 01/02/03/07，加 04_1/04_2/05/06/08），共 25 个 */',
    '/* 强制结局：全部结局 id（A–E 各 01/02/03/07，加 04_1/04_2/05/06/08/09），共 26 个 */', 'force comment');

fs.writeFileSync(P, s, 'utf8');
console.log('index.html patched:', n, 'edits, bytes', Buffer.byteLength(s));
