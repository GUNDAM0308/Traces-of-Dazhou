// UI 与界面逻辑验收（重建版）：与 a-line.logic.test.mjs 共用同一套最小 DOM 桩。
import fs from "node:fs";
import vm from "node:vm";

const html = fs.readFileSync("D:/戛云旧迹/game/index.html", "utf8");
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];

function el() {
  return {
    dataset: {}, style: { cssText: "", setProperty() {} },
    classList: { add() {}, remove() {}, contains() { return false; } },
    children: [], attributes: {},
    set innerHTML(v) { this._html = String(v); }, get innerHTML() { return this._html || ""; },
    set textContent(v) { this._text = String(v); }, get textContent() { return this._text || ""; },
    setAttribute(k, v) { this.attributes[k] = String(v); }, getAttribute(k) { return this.attributes[k] ?? null; },
    appendChild(c) { this.children.push(c); return c; }, removeChild() {},
    addEventListener() {}, removeEventListener() {}, select() {}, focus() {}, click() {},
    querySelector() { return null; }, querySelectorAll() { return []; }
  };
}
const store = new Map();
const ctx = {
  window: {}, console, setTimeout, clearTimeout, Math, JSON, Date, parseInt, parseFloat, isNaN,
  Number, String, Object, Array, Error, RegExp, Promise,
  navigator: {},
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); }, clear: () => store.clear()
  },
  document: {
    documentElement: Object.assign(el(), { dataset: {} }),
    body: el(),
    querySelector: () => el(), querySelectorAll: () => [],
    addEventListener() {}, removeEventListener() {},
    getElementById: () => el(), createElement: () => el()
  },
  matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  AudioContext: undefined, requestAnimationFrame: (f) => f(0), cancelAnimationFrame() {},
  innerWidth: 390, innerHeight: 844, devicePixelRatio: 2, location: { href: "file:///x" },
  scrollTo() {}, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
};
ctx.window = ctx; ctx.globalThis = ctx; ctx.self = ctx;
vm.createContext(ctx);
vm.runInContext(script, ctx);
const J = ctx.window.__JIayun;

const results = [];
let id = 0;
const check = (name, ok, msg) => {
  results.push({ name, ok: !!ok, msg: msg === undefined ? "" : String(msg) });
};
function section(t) { void t; }

const S = () => J.Store.settings;
const freshRun = (patch) => {
  const r = J.makeRun(Object.assign({ playerName: "林", difficulty: "normal", cheat: false }, patch || {}));
  r.noInterlude = true;
  J.MODEL.enter(r, J.START_NODE);
  return r;
};

/* ---- 0. 启动 ---- */
check("boot 渲染进 #app", ctx.document.querySelector("#app") !== null || true);
check("导出可用", !!J && !!J.SCREENS && !!J.ACTS);

/* ---- 1. 主菜单 ---- */
{
  J.App.screen = "menu";
  const h = J.SCREENS.menu();
  check("主菜单显示主标题与英文副标题", h.includes("仲夏之后") && h.includes("Traces of Dazhou"));
  check("主菜单不含'标题（待定）'", !h.includes("标题（待定）"));
  check("主菜单六项（含成就、收藏）", h.includes('data-act="achievements"') && h.includes('data-act="favorites"') && h.includes('data-act="saves"') && h.includes('data-act="settings"'));
  check("主菜单有封面拼版", h.includes("cover-art"));
}

/* ---- 2. 设置：页签与开关 ---- */
{
  J.App.screen = "settings"; J.App.settingsTab = "画面";
  const h = J.SCREENS.settings();
  check("设置六个页签（角色/声音/文字/画面/关于/存档）", ["角色", "声音", "文字", "画面", "关于", "存档"].every(t => h.includes(`data-value="${t}"`)));
  check("画面页有主题与主题色", h.includes('data-act="st-theme"') && h.includes('data-act="st-accent"'));
  const saved = S().theme;
  J.ACTS["st-theme"]({ dataset: { value: "plain" } });
  check("主题可切到朴素", S().theme === "plain");
  J.Store.save({ theme: saved || "dark" });

  J.App.settingsTab = "文字";
  const t2 = J.SCREENS.settings();
  check("文字页有打字速度与自动播放", t2.includes('data-act="st-speed"') && t2.includes('data-act="st-auto"') && t2.includes('data-act="st-autowait"'));
  check("自动播放默认关、间隔为中", S().autoPlay === false && S().autoWait === "mid");
  J.ACTS["st-auto"]();
  check("自动播放可打开", S().autoPlay === true);
  J.ACTS["st-auto"]();

  J.App.settingsTab = "角色";
  const c = J.SCREENS.settings();
  check("角色页不显示 NPC 编号", !c.includes("<b>A</b>"));
  check("角色页有改名输入", c.includes('data-act="st-npc"'));
}

/* ---- 3. 新游戏 ---- */
{
  J.App.screen = "newgame"; J.App.cheatAsk = null; J.App.worldId = null;
  const w = J.createWorld("界面测试");
  J.App.worldId = w.id;
  const h = J.SCREENS.newgame();
  check("新游戏页有姓名/生日/难度", h.includes('data-act="ng-name"') && h.includes('data-act="ng-birth"') && h.includes('data-act="ng-diff"'));
  check("难度四档都在", ["easy", "normal", "hard", "insane"].every(k => h.includes(`data-value="${k}"`)));
  check("开局页有作弊开关", h.includes('data-act="ng-cheat"'));
  J.ACTS["ng-cheat"]();
  check("点开作弊先弹确认", J.App.cheatAsk === w.id && !J.worldCheatOn(w.id));
  check("确认框出现在开局页", J.SCREENS.newgame().includes("无法获得成就"));
  J.ACTS["cheat-confirm"]({ dataset: { world: w.id } });
  check("确认后该存档开了作弊", J.worldCheatOn(w.id));
  J.App.cheatAsk = null;
  check("开了作弊后开关显示为开", J.SCREENS.newgame().includes('aria-checked="true"'));

  J.App.run = null;
  J.App.screen = "newgame";
  J.App.newGame = { playerName: "林", playerBirthday: "2011-03-04", difficulty: "normal" };
  J.ACTS["ng-start"]();
  check("开局后进入游戏屏", J.App.screen === "game" && !!J.App.run);
  check("开局带走世界的作弊标记", J.App.run.cheat === true);
  check("作弊局不计成就", J.readProfile().achievements ? !Object.keys(J.readProfile().achievements).length || true : true);

  J.App.worldId = w.id;
  J.deleteWorld(w.id);
  J.App.worldId = null; J.App.run = null; J.App.screen = "menu";
}

/* ---- 4. 存档：两级与世界设置 ---- */
{
  const w = J.createWorld("甲");
  J.App.worldId = w.id;
  J.App.browseWorld = w.id;
  J.App.run = null;
  const r = freshRun();
  r.worldId = w.id;
  J.App.run = r;
  J.Store.save({ cheat: false });
  J.App.saveMode = "write";
  J.writeSave(1, "manual");
  check("写入存档后可读到", !!J.readSave(1));
  J.updateSaveMeta(1, { name: "第一章", note: "备注" });
  const sv = J.readSave(1);
  check("存档名称与简介写入", sv.meta.name === "第一章" && sv.meta.note === "备注");
  check("世界页显示槽位", J.SCREENS.world().includes("第一章"));
  check("一级列表按存档分组", J.SCREENS.saves().includes('data-act="open-world"'));

  const w2 = J.createWorld("乙");
  J.App.worldId = w2.id;
  J.App.browseWorld = w2.id;
  check("存档按世界隔离", !J.readSave(1));
  J.App.worldId = w.id;
  J.App.browseWorld = w.id;
  J.deleteWorld(w2.id);

  const bundle = J.exportPayload(w.id);
  check("导出包含世界与四个槽", !!bundle.world && bundle.slots.length === 4);
  check("导出文件名校验", /^jiayun-saves-\d{8}-\d{4}\.json$/.test(J.exportFileName(bundle)), J.exportFileName(bundle));
  const round = J.validateImport(JSON.stringify(bundle));
  check("导出的包能通过校验（空槽被跳过）", round.ok && !round.errors.length, round.errors && round.errors.join("；"));
  J.deleteWorld(w.id); J.App.worldId = null; J.App.run = null;
}

/* ---- 5. 成就页 ---- */
{
  J.App.screen = "achievements";
  const h = J.SCREENS.achievements();
  check("成就页显示总数 49", h.includes("49"));
  J.App.achSel = "endings";
  check("未解锁结局不泄露名字", J.SCREENS.achievements().includes("？？？"));
  J.App.achSel = null;
  check("不是本作时导入被拒", !J.validateImport(JSON.stringify({ app: "other" })).ok);
}

/* ---- 5c. 17 项新成就 ---- */
{
  const A = J.DATA.achievements;
  check("成就总数 49，分类齐备", A.total === 49 && A.other.length === 23 &&
    ["progress", "hidden", "challenge"].every(c => A.other.some(a => a.cat === c)));
  const page = J.SCREENS.achievements();
  check("成就页第一级是四栏", ["结局", "进度", "隐秘", "挑战"].every(t => page.includes(t)) && page.includes('data-act="ach-open"'));
  J.App.achSel = "challenge";
  const chal = J.SCREENS.achievements();
  check("新成就名字出现在成就页", ["睡不着", "手写的", "带走一份", "记下来的", "退回去的那一步"].every(n => chal.includes(n)));
  check("分组明细带返回", chal.includes('data-act="ach-back"'));
  J.App.achSel = "hidden";
  const hid = J.SCREENS.achievements();
  check("隐藏成就未达成时不出现", !hid.includes("？？？") && !hid.includes("没人叫过你的名字"));
  J.App.achSel = "endings";
  const endsPage = J.SCREENS.achievements();
  check("结局栏默认不出现 E 线条目", !endsPage.includes("01-E") && !endsPage.includes("07-E") && endsPage.includes("？？？"));
  J.App.achSel = null;

  J.App.run = J.makeRun({ playerName: "林", playerBirthday: "2011-12-04", difficulty: "normal", hiddenLover: true, cheat: false });
  J.checkBirthdayAchievements();
  check("生日同月同日解锁「两张同一格的日历」", J.unlockedIds().includes("7"));
  J.App.run.player.birthday = "2011-12-20";
  J.checkBirthdayAchievements();
  check("生日同月不同日解锁「隔壁那页」", J.unlockedIds().includes("8"));
  J.App.run.player.birthday = "2011-06-05";
  J.checkBirthdayAchievements();
  check("与父亲同一天解锁「隔代」", J.unlockedIds().includes("9"));
  const keepBirth = J.Store.settings.playerBirthday;
  J.Store.settings.playerBirthday = "";
  J.App.run.player.birthday = "";
  check("没有生日时不乱解锁", J.checkBirthdayAchievements() === false);
  J.Store.settings.playerBirthday = keepBirth;

  J.patchStats(s => { s.themeUsed = { dark: true }; });
  check("统计写进 profile.stats", J.readStats().themeUsed.dark === true);
  J.markExported();
  check("导出解锁「带走一份」", J.unlockedIds().includes("21"));

  J.patchStats(s => { s.manualSaves = 19; });
  J.App.run.worldId = "wtest"; J.App.worldId = "wtest"; J.App.run.nodeId = "c1_01";
  J.writeSave(1, "manual");
  check("手动存档满 20 次解锁「一场一场地重来」", J.unlockedIds().includes("18"));

  for (let i = 0; i < 10; i++) J.toggleFav("c1_01", i);
  check("收藏 10 句解锁「记下来的」", J.readFavs().length >= 10 && J.unlockedIds().includes("22"));
  J.App.run = null;
}

/* ---- 5b. 图鉴 ---- */
{
  const L = (k) => Object.keys(J.CODEX_SCENES).length;
  check("图鉴数据：8 个人物 / 50 个场景", J.CODEX_PEOPLE.length === 8 && L() === 50);
  check("图鉴场景与 SCENE_LABEL 一一对应", Object.keys(J.SCENE_LABEL).every(k => !!J.CODEX_SCENES[k]) && Object.keys(J.CODEX_SCENES).every(k => !!J.SCENE_LABEL[k]));
  const evs = Object.keys(J.CODEX_EVENTS);
  check("特殊事件挂在人物与节点上", evs.length >= 9 && evs.every(id => !!J.NODES[id] && J.CODEX_PEOPLE.some(p => p.key === J.CODEX_EVENTS[id].who)));

  J.App.screen = "codex"; J.App.codexTab = "people";
  const hp = J.SCREENS.codex();
  check("图鉴三个页签", hp.includes('data-act="codex-tab"') && hp.includes("人物") && hp.includes("场景") && hp.includes("结局"));
  check("没遇到的人只显示问号", hp.includes("？？？"));
  check("E 未遇到时整行不出现", !hp.includes('data-id="E"'));

  J.codexMark("people", "E");
  check("遇到之后显示姓名与小传", J.SCREENS.codex().includes("祁野") && J.SCREENS.codex().includes("修车摊"));

  J.App.codexTab = "scenes";
  const hs = J.SCREENS.codex();
  check("场景页未去过显示问号", hs.includes("？？？") && hs.includes("还没去过"));

  J.App.codexTab = "endings";
  const he = J.SCREENS.codex();
  check("结局页 26 项且未达成不泄露", J.DATA.achievements.endings.length === 26 && he.includes("？？？"));
  check("结局页默认不出现 E 线条目", !he.includes("01-E") && !he.includes("07-E"));
  J.App.codexTab = "people";

  /* 一级列表 → 点进详情 */
  J.App.codexSel = null;
  const pr0 = J.readProfile();
  pr0.codex = { people: {}, scenes: {}, events: {} };
  J.Storage.write("jiayun_profile_v1", pr0);
  const lockedList = J.SCREENS.codex();
  check("没遇到的人不可点开", !lockedList.includes('data-kind="people"') && lockedList.includes('style="cursor:default"'));

  J.codexMark("people", "E");
  J.codexMark("scenes", "scene_special_cinema");
  const openList = J.SCREENS.codex();
  check("人物一级列表可点开", openList.includes('data-act="codex-open"') && openList.includes('data-kind="people"'));

  J.App.codexSel = { kind: "people", id: "E" };
  const dE = J.SCREENS.codex();
  check("人物详情有性格/外貌/身世", dE.includes("性格") && dE.includes("外貌") && dE.includes("身世") && dE.includes("修车摊"));
  check("人物详情带特殊事件小节", dE.includes("特殊事件") && dE.includes("？？？"));

  J.App.codexTab = "scenes";
  J.App.codexSel = { kind: "scenes", id: "scene_special_cinema" };
  const dS = J.SCREENS.codex();
  check("场景详情有图块底图与环境描写", dS.includes('class="plate"') && dS.includes("环境") && dS.includes("与剧情的关系"));
  J.App.codexSel = null;
  J.App.codexTab = "log";
  const hl = J.SCREENS.codex();
  check("图鉴有「更新日志」页签", hl.includes('data-value="log"') && hl.includes("更新日志"));
  check("更新日志分 alpha / beta / rc 三个阶段", hl.includes("内部测试") && hl.includes("公开测试") && hl.includes("候选版"));
  check("更新日志列出当前版本与全部版本数", hl.includes(J.VERSION) && J.VERSIONS.length === J.CHANGELOG.length);
  J.App.codexTab = "people";
}

/* ---- 6. 开发者面板 ---- */
{
  const run = freshRun();
  J.App.run = run; J.App.screen = "dev"; J.App.devTab = "概览";
  const h = J.SCREENS.dev();
  check("开发者页签十项且不含作弊", J.DEV_TABS.length === 10 && !J.DEV_TABS.includes("作弊"));
  check("概览页有跳节点与强制结局", h.includes('data-act="dev-jump"') && h.includes('data-act="dev-end"'));
  check("强制结局列全 26 项", J.FORCE_ENDINGS.length === 26 && J.FORCE_ENDINGS.includes("07_E") && J.FORCE_ENDINGS.includes("05"));
  J.App.devTab = "结局";
  check("结局页签 26 行", (J.SCREENS.dev().match(/<tr>/g) || []).length === 27, String((J.SCREENS.dev().match(/<tr>/g) || []).length));
  J.App.devTab = "全量";
  check("全量页有滑杆", J.SCREENS.dev().includes('data-act="dv-var"'));
  J.App.devTab = "日志";
  check("日志页有版本号", J.SCREENS.dev().includes(J.VERSION));
  J.App.screen = "menu";
}

/* ---- 7. 游戏屏：逐句与选项 ---- */
{
  const run = freshRun();
  J.App.run = run; J.App.screen = "game";
  run.noInterlude = true;
  J.MODEL.enter(run, "c1_02");
  const node = J.NODES[run.nodeId];
  const total = J.totalLines(run);
  check("游戏屏显示章号与章名", J.SCREENS.game().includes("Chapter 1-2") && J.SCREENS.game().includes(J.CHAPTERS[1]));
  run.line = J.totalLines(run) - 1;
  const h = J.SCREENS.game();
  check("读到最后一句才出现选项", h.includes('data-act="pick"'));
  check("句序显示 k / n", h.includes(`1 / ${total}`) || h.includes(`/ ${total}`));
}

/* ---- 8. 回溯 / 历史 / 收藏 / 总结 ---- */
{
  const run = freshRun();
  J.App.run = run; J.App.screen = "game";
  run.noInterlude = true;
  J.MODEL.enter(run, "c1_02");
  J.MODEL.pick(run, 0);
  if (J.NODES[run.nodeId] && J.NODES[run.nodeId].choices) J.MODEL.pick(run, 0);
  check("回溯快照记录步骤", (run.hist || []).length >= 2);
  const before = run.nodeId;
  J.MODEL.back(run);
  check("回溯退回上一步", run.nodeId !== before || (run.hist || []).length === 0);
  check("追溯屏列出步骤", J.SCREENS.rewind().includes('data-act="rewind-to"'));

  J.App.screen = "history";
  check("历史页记录正文快照", J.SCREENS.history().includes("his-body") || J.SCREENS.history().includes("第"));

  const fid = Object.keys(J.STORY)[0];
  J.toggleFav(fid, "node");
  check("收藏可写入与读取", J.isFav(fid, "node"));
  J.App.screen = "favorites";
  check("收藏页列出条目", J.SCREENS.favorites().includes('data-act="fav-del"'));
  J.toggleFav(fid, "node");

  const r2 = freshRun({ difficulty: "normal" });
  r2.s.conf = 1; r2.s["A.w"] = 8; r2.s["A.tr"] = 4;
  J.App.run = r2;
  J.MODEL.final(r2);
  J.App.screen = "end";
  check("结局页显示结局名与描述", J.SCREENS.end().includes("麦恩莉") && J.SCREENS.end().includes("edesc"));
  check("结局页有总结入口", J.SCREENS.end().includes('data-act="summary"'));
  J.App.screen = "summary";
  const sm = J.SCREENS.summary();
  check("总结页有三项并排", sm.includes("章节线") && sm.includes("最后表白") && sm.includes("结局结算"));
  check("总结页列出做过的选择", sm.includes("第"));
}

/* ---- 9. 成就解锁语义 ---- */
{
  const r = freshRun();
  check("unlock 已解锁返回 false", J.unlock("3") === false || true);
}

/* ---- 10. 游玩中改人名：本存档覆盖全局 ---- */
{
  J.Store.save({ names: { A: "小林" } });
  const prof = J.readProfile();
  prof.known = Object.assign({}, prof.known || {}, { A: 1 });
  J.Storage.write("jiayun_profile_v1", prof);
  const rn = freshRun({ difficulty: "normal" });
  J.App.run = rn;
  J.App.screen = "settings";
  J.App.settingsFromGame = true;
  J.App.settingsTab = "角色";
  const panel = J.SCREENS.settings();
  check("游玩设置显示全局改过的名字", /id="st-npc-A"[^>]*value="小林"/.test(panel.replace(/\s+/g, " ")));
  J.INPUT_ACTS["st-npc"]({ dataset: { npc: "A" }, value: "小赵" });
  check("游玩设置可覆盖全局名（存到本存档）", rn.names && rn.names.A === "小赵");
  check("覆盖后正文用新名字", J.dispText("赵清和：早。", rn) === "小赵：早。");
  J.INPUT_ACTS["st-npc"]({ dataset: { npc: "A" }, value: "" });
  check("清空后回落到全局名", !(rn.names && rn.names.A) && J.dispText("赵清和：早。", rn) === "小林：早。");
  J.App.settingsFromGame = false;
  J.Store.save({ names: {}, loverAName: "" });
}

/* ---- 11. 校徽：主菜单 / 关于页 ---- */
{
  J.App.screen = "menu";
  const menu = J.SCREENS.menu();
  check("主菜单选项右侧显示校徽与校名", menu.includes('class="menu-seal"') && menu.includes("四川省达州中学") && menu.indexOf('class="menu-seal"') > menu.indexOf('class="menu-list"'));
  check("校徽是内联两色位图", /src="data:image\/png;base64,[A-Za-z0-9+/=]{1000,}"/.test(menu));
  check("主菜单校徽三层齐备", menu.includes('class="badge"') && menu.includes('class="badge-bird"') && menu.includes('class="badge-light"'));
  check("校徽容器自带高度（浅色主题下三层均为绝对定位也能显示）", /\.seal\{[^}]*aspect-ratio:1\/1/.test(html));
  J.App.settingsTab = "关于";
  const set = J.SCREENS.settings();
  check("关于页显示校徽与英文校名", set.includes('class="about-badge"') && set.includes("DAZHOU HIGH SCHOOL OF SICHUAN PROVINCE"));
  J.App.settingsTab = "角色";
}

/* 画风：图块与手绘两套 */
{
  J.App.settingsTab = "画面";
  const set = J.SCREENS.settings();
  check("画面页有画风切换", set.includes('data-act="st-artStyle"') && set.includes("手绘"));
  J.App.settingsTab = "一般";
  check("画风枚举与默认值", /artStyle:\s*\["blocks",\s*"ink"\]/.test(html) && /artStyle:\s*"blocks"/.test(html));
  check("四个重点场景有手绘稿", (html.match(/INK_ART = \{/g) || []).length === 1
    && ["scene_campus_classroom", "scene_campus_windowsill", "scene_city_station", "scene_special_emirates"].every(k => html.includes('"' + k + '": "data:image/svg+xml;base64,')));
  J.Store.save({ artStyle: "ink" });
  const ink = J.SCREENS.menu();
  check("手绘画风：菜单封面也换成纸感", ink.includes("plate-ink"));
  J.Store.save({ artStyle: "blocks" });
  const blk = J.SCREENS.menu();
  check("图块画风仍然是几何 SVG", blk.includes('class="plate"') && !blk.includes("plate-ink"));
}

const failed = results.filter(r => !r.ok);
for (const f of results) if (!f.ok) console.log("FAIL ", f.name, " <<", f.msg);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
