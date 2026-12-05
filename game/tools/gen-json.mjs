import fs from "node:fs";
import vm from "node:vm";

const htmlPath = "D:/戛云旧迹/game/index.html";
const html = fs.readFileSync(htmlPath, "utf8");
const script = html.slice(html.indexOf("<script>") + 8, html.lastIndexOf("</script>"));

const stubDoc = {
  getElementById: () => null,
  querySelector: () => ({ innerHTML: "", style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, appendChild() {}, removeChild() {}, setAttribute() {}, removeAttribute() {}, querySelector: () => null, querySelectorAll: () => [] }),
  querySelectorAll: () => [],
  addEventListener: () => {},
  createElement: () => ({ style: {}, appendChild() {}, setAttribute() {}, classList: { add() {}, remove() {} } }),
  body: { appendChild() {}, classList: { add() {}, remove() {} } },
  documentElement: { dataset: {}, style: { setProperty() {} }, classList: { add() {}, remove() {} } },
  heads: []
};
const storage = { data: {}, getItem(k) { return this.data[k] ?? null; }, setItem(k, v) { this.data[k] = String(v); }, removeItem(k) { delete this.data[k]; } };
const ctx = { console, window: {}, document: stubDoc, localStorage: storage, setTimeout: () => 0, clearTimeout: () => {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
ctx.window = ctx;
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(script, ctx);
const J = ctx.__JIayun;

/* 正文规模与路线节点数一律从 STORY / NODES 现算，别再写死（旧值 12782 字 / 807 行 / A66 / B21 早已过期） */
const textStats = (() => {
  let chars = 0;
  let lines = 0;
  for (const id of Object.keys(J.STORY)) {
    const t = J.STORY[id];
    if (!t || !Array.isArray(t.text)) continue;
    lines += t.text.length;
    for (const s of t.text) chars += String(s).length;
  }
  return { chars, lines };
})();
const isStubId = (id) => /^c\d+_[BCDE]\d$/.test(id);
const isInterludeId = (id) => /^se_/.test(id);
const routeIds = (suffix) =>
  Object.keys(J.NODES).filter((id) => (suffix ? new RegExp("_" + suffix + "\\d+$").test(id) : !isStubId(id) && !isInterludeId(id)));
const routeStatus = (ids) => {
  const missing = ids.filter((id) => !J.STORY[id] || !J.STORY[id].text || J.STORY[id].text.length < 4);
  return missing.length ? `骨架：${missing.length} 个节点无正文` : "正文完整";
};
const routeChars = (ids) =>
  ids.reduce((sum, id) => {
    const t = J.STORY[id];
    return sum + (t && Array.isArray(t.text) ? t.text.join("").length : 0);
  }, 0);

const legacy = ["D:/戛云旧迹/json.txt", "D:/戛云旧迹/json.json"].find((p) => fs.existsSync(p));
const old = JSON.parse(fs.readFileSync(legacy, "utf8"));
const routeSuffix = (r) => (r === "A" ? "" : "_" + r);

/* ---------- 章节与节点 ---------- */
const chapters = [];
for (let ch = 1; ch <= 13; ch++) {
  const ids = Object.keys(J.NODES).filter((id) => J.NODES[id].ch === ch);
  chapters.push({
    index: ch,
    title: J.CHAPTERS[ch],
    date: ["2026.9", "2026.11", "2027.1", "2027.2–7", "2027.9", "2027.11", "2028.2", "2028.6", "2028.9", "2028.12.31", "2029.3", "2029.6", "2029.6–8"][ch - 1],
    nodes: ids,
    variants: (J.CHAPTER_VARIANTS[ch] || []).map((v) => ({ when: v.when, name: v.name, note: v.note })),
    route_titles: J.ROUTE_TITLES[ch] || undefined
  });
}

/* 这几条节点的入口是代码里的条件跳转，不在 next / nextWhen / choices 里；
   标出来，免得把 JSON 当唯一数据源的读者判成死节点 */
const CODE_ENTRY = {
  c11_00: "enter(c11_01) 拦截：已看节点 ≥3 且第 4–10 章一个都没走过时插入（跳章补正）",
  c11_00b: "由 c11_00 的 next 进入",
  c11_00c: "由 c11_00b 的 next 进入",
  c11_dc1: "enter(c11_01) 拦截：exposeKind = discipline 且未记过时改道（政教处分流）",
  c11_dc2: "由 c11_dc1 的 next 进入",
  c11_dc3: "由 c11_dc2 的 next 进入"
};

const nodes = {};
for (const id of Object.keys(J.NODES)) {
  const n = J.NODES[id];
  const o = { chapter: n.ch, scene: n.scene, at: n.at || [] };
  if (CODE_ENTRY[id]) { o.entry = "code"; o.entry_note = CODE_ENTRY[id]; }
  if (n.stub) o.stub = true;
  if (n.next) o.next = n.next;
  if (n.nextWhen) o.nextWhen = n.nextWhen;
  if (n.nextRoute) o.nextRoute = true;
  if (n.when) o.when = n.when;
  if (n.whenAny) o.whenAny = n.whenAny;
  if (n.fx) o.fx = n.fx;
  if (n.set) o.set = n.set;
  if (n.onEnter) o.onEnter = n.onEnter;
  if (n.choices) o.choices = n.choices.map((c) => {
    const cc = { id: c.id, to: c.to };
    if (c.when) cc.when = c.when;
    if (c.fx) cc.fx = c.fx;
    if (c.set) cc.set = c.set;
    return cc;
  });
  nodes[id] = o;
}

const scenes = Object.keys(J.SCENE_LABEL).map((id) => ({
  id,
  label: J.SCENE_LABEL[id],
  routes: J.SCENE_ROUTES && J.SCENE_ROUTES[id] ? J.SCENE_ROUTES[id] : ["A", "B", "C", "D", "E"]
}));

const variables = {
  relation: {
    note: "A–E 各三项，0–10；warmth 是「关系温度」，trust 是「把话交给你的程度」，tension 是「越界后的紧张」",
    sets: ["A", "B", "C", "D", "E"],
    fields: ["w", "tr", "t"],
    range: [0, 10],
    holders: { A: "赵清和", B: "凌见澪", C: "周雨桐", D: "陈小满", E: "祁野" }
  },
  world: {
    fields: ["sus", "reb", "par", "tea", "fat", "sc"],
    labels: { sus: "老师怀疑度", reb: "叛逆值", par: "父母好感度", tea: "老师好感度", fat: "疲劳值", sc: "成绩" },
    range: [0, 100],
    initial: { par: 60, tea: 50, fat: 20, sc: 62 }
  },
  counters: { fields: ["conf", "choices", "aff", "warmthMax"], conf_range: [0, 9], note: "aff 是缓存值，warmthMax 只跟主线" },
  derived: {
    affection: "clamp(round(warmth*7 + trust*3), 0, 100)，逐线可算 aff(s, c)",
    canConfess: "affection ≥ 30 且 tension ≤ 7，逐线 canConfess(s, c)",
    route: "flag.route，取值 A/B/C/D",
    warmthMax: "只取当前主线的那条 warmth 的历史最大值，用于 04_1 / 04_2"
  },
  flags: { storage: "扁平表，键形如 flag.<name>", list: J.FLAG_LIST, labels: J.FLAG_LABEL }
};

const difficulty = {};
for (const k of ["easy", "normal", "hard", "insane"]) {
  const d = J.DIFF_TABLE[k];
  difficulty[k] = {
    label: J.DIFF_FULL[k],
    letter: J.DIFF_NAME[k],
    affection_mult: d.aff,
    suspicion_mult: d.sus,
    rebellion_mult: d.reb,
    exposed_suspicion: d.susThr === 999 ? null : d.susThr,
    exposed_rebellion: d.rebThr === 999 ? null : d.rebThr,
    exposed_parent: d.parThr === 0 ? null : d.parThr,
    fatigue_lock: d.lockFat || null,
    chapter9_record: d.record9 || null,
    early_interrupt_chapter: d.cutChapter || null,
    inner_voice: !!d.inner,
    endings_07_08: k !== "easy"
  };
}

const endingKeys = Object.keys(J.ENDING_TEXT);
/* 旧 json 里的 name 曾经被逐代套娃（{name:{name:…}}），这里一路剥到字符串，避免每跑一次再套一层 */
const plainName = (v) => {
  let x = v;
  while (x && typeof x === "object") x = x.name;
  return typeof x === "string" ? x : null;
};
const byRoute = {};
for (const r of ["A", "B", "C", "D", "E"]) {
  byRoute[r] = {};
  for (const k of ["01", "02", "03", "07"]) {
    const name = old.endings && old.endings.by_route && old.endings.by_route[r]
      ? plainName(old.endings.by_route[r][k]) : null;
    if (name) byRoute[r][k] = { name, key: k + "_" + r, text: endingKeys.includes(k + "_" + r) };
  }
}

const meta = {
  project: "戛云旧迹",
  title: "仲夏之后",
  title_en: "Traces of Dazhou",
  subtitle: "Traces of Dazhou",
  title_candidates: ["仲夏之后", "戛云旧迹", "二十二级楼梯", "翠屏山下的我们"],
  version: J.VERSION,
  version_scheme: "阶段.主版本.构建号；构建号 = changelog 条目数；阶段常量 STAGE",
  stage: J.STAGE,
  changelog_entries: J.CHANGELOG.length,
  spec_version: "5.0",
  timeline: old.meta.timeline,
  main_campus: old.meta.main_campus,
  mention_only_campus: old.meta.mention_only_campus,
  art_style: "tile_plates（图块拼版，48 个场景 + 封面）",
  uniform: old.meta.uniform,
  text: {
    pov: "第一人称「我」",
    format: "对话体：一行一句，`名字：台词` 或 `（场景与动作）`",
    node_lines: [10, 18],
    total_chars: textStats.chars,
    total_lines: textStats.lines,
    forbidden: ["数值写进台词", "旁白替人物总结", "网络梗", "未成年角色的身体描写"]
  }
};

const settings = {
  categories: ["角色", "声音", "文字", "画面", "关于", "存档"],
  character: {
    player_name: { editable: true, max: 12 },
    player_birthday: { editable: true, format: "YYYY-MM-DD", effect: "生日当天插入 bd_01 节点" },
    npc_rename: {
      scope: "主菜单打开＝全局默认名；游玩中打开＝只写当前存档 run.names",
      display: "ID · 默认名（不显示在正文里）",
      list: J.NPC_LIST.map((n) => ({ id: n.id, default: n.name, category: n.cat || null })),
      visibility: "只列已经认识的人；打出任意结局后全部放开"
    },
    hidden_character: old.settings.character.hidden_character
  },
  sound: { chime: "成就解锁两声提示音", volume: [0, 1] },
  text: { speed: ["slow", "mid", "fast", "instant"], autoplay: true, auto_wait: ["short", "mid", "long"] },
  visual: { theme: ["auto", "dark", "light", "plain"], accent: ["gold", "jade", "clay", "indigo"], font_scale: [0.85, 1.35] },
  storage: { quick_export_folder: "浏览器目录选择器 + IndexedDB 句柄", export_all: "含全部存档、成就、收藏、设置" }
};

const systems = {
  saves: { layout: "两级：存档（世界）→ 4 个槽（0 自动 + 1–3 手动）", keys: ["jiayun_worlds_v1", "jiayun_save_<world>_<slot>", "jiayun_settings_v1", "jiayun_profile_v1", "jiayun_favorites_v1"] },
  rewind: { stack: 60, snapshot: ["nodeId", "chapter", "state", "used", "logLen", "choices", "line"], ui: "回溯面板，可回到任意一步；之后的分支作废" },
  history: { stored: "每节点的正文快照（前 80 行）+ 当时的选择", ui: "历史页倒序" },
  favorites: { unit: "整段 / 单句", key: "nodeId 或 nodeId:句号", snapshot: "收藏时的原文" },
  cheat: { gate: "存档页总开关；游玩中只能关不能开", effects: "改当前进度或某个存档副本；开过的存档锁成就", dev_cheat: "开发者面板「作弊」页签不锁成就" },
  achievements: { total: J.DATA.achievements.total, registered: J.DATA.achievements.other.length + J.DATA.achievements.endings.length, missing_ids: [], note: "32 项全部登记：6 个非结局 + 26 个结局" },
  devmode: { gate: "设置·关于 → 开发者模式", tabs: J.DEV_TABS, debug_switches: ["dbgFx", "dbgId", "dbgName"] },
  route_rules: { note: "离开某节点时先按变量改道，再走节点自身的 nextWhen；命中第一条即用", rules: J.ROUTE_RULES.map(r => ({ id: r.id, node: r.node, when: r.when, to: r.to, note: r.note })) },
  events: { note: "进入指定节点时结算一次，记在 flag.ev_<id>", list: J.EVENTS.map(e => ({ id: e.id, node: e.node, when: e.when, once: !!e.once, fx: e.fx || null, set: e.set || null, note: e.note })) },
  ending_rules: { note: "中断与终局判定的顺序、条件、结局 key 都在这里；{route} 会替换成 A/B/C/D", phase: J.PHASE, interrupt: J.ENDING_RULES.interrupt, final: J.ENDING_RULES.final }
};

const routes = (() => {
  const idsA = routeIds("");
  const idsB = routeIds("B");
  const idsC = routeIds("C");
  const idsD = routeIds("D");
  const idsE = routeIds("E");
  return {
    A: { who: "赵清和", nodes: idsA.length, chars: routeChars(idsA), status: routeStatus(idsA), ending_prefix: "_A" },
    B: { who: "绫见澪", nodes: idsB.length, chars: routeChars(idsB), status: routeStatus(idsB), ending_prefix: "_B", id_range: ["c7_B1", "c13_B3"] },
    C: { who: "周雨桐", nodes: idsC.length, chars: routeChars(idsC), status: routeStatus(idsC), ending_prefix: "_C", id_range: ["c7_C1", "c13_C3"] },
    D: { who: "陈小满", nodes: idsD.length, chars: routeChars(idsD), status: routeStatus(idsD), ending_prefix: "_D", id_range: ["c7_D1", "c13_D3"] },
    E: { who: "祁野", nodes: idsE.length, chars: routeChars(idsE), status: routeStatus(idsE), ending_prefix: "_E" },
    note: "A / B / C / D / E 是五条并列的人物线，没有主线／支线之分；第 1–6 章共用，第 6 章末按选择分线",
    scene_events: {
      total: (J.INTERLUDES || []).length,
      scene_interludes: (J.INTERLUDES || []).filter((e) => /^se_/.test(e.node)).length,
      attach: "INTERLUDES：进入 at 节点前先播 node 一段，播过记 flag.itl_<id>",
      rule: ["21 段纯场景插曲（原 21 个空置场景）在任何线都会播一次", "C 线两条特殊事件按 derived.affC ≥ 45 / ≥ 48 触发"]
    },
    split: {
      at: "c6_05",
      rule: ["flag.route 已是 B/C/D → 直接进该线", "否则按 MODEL.routeOf：A 要 w≥3，B/C/D 要 w≥2 或 tr≥3，再取 aff 最高者", "都不满足 → A.w≥3 进 c7_01，否则跳过第 7 章到 c8_01"]
    }
  };
})();

const out = {
  meta,
  player: old.player,
  settings,
  systems,
  lovers: old.lovers,
  families: old.families,
  friends: old.friends,
  others: old.others,
  world: old.world,
  scenes,
  variables,
  routes,
  chapters,
  nodes,
  endings: {
    types: old.endings.types,
    by_route: byRoute,
    global: old.endings.global,
    exposed_source: old.endings.exposed_source,
    hidden_endings: old.endings.hidden_endings,
    e_ending_rule: old.endings.e_ending_rule,
    text_status: (() => {
      const all = J.FORCE_ENDINGS.slice();
      const written = all.filter((k) => J.ENDING_TEXT[k] && (J.ENDING_TEXT[k].body || []).length >= 3);
      return { written, pending: all.filter((k) => !written.includes(k)) };
    })()
  },
  ending_logic: {
    thresholds: J.DATA.ending_logic.thresholds,
    order: [
      "第 11 章末 interrupt：exposed = sus ≥ 难度阈值 或 (parent_aware 且 par ≤ 难度阈值)；exposed 时 reb ≥ 难度阈值 → 08，否则 07_A（支线 07_B/C/D 同规则）",
      "第 13 章末 final：conf ≥ 3 且表白对象 ≥ 2 → 06；conf ≥ 2 且表白对象 ≥ 2 → 05；其余 conf ≥ 2 → 02_<线>；conf === 1 → aff ≥ 60 ? 01_<线> : 02_<线>；conf === 0 → aff ≥ 60 ? 03_<线> : (warmthMax ≥ 6 ? 04_1 : 04_2)；09 需要 conf 0 且 sc ≥ SCORE_PROTECT(660)"
    ],
    ending_08_note: old.ending_logic.ending_08_note
  },
  difficulty,
  achievements: {
    total: J.DATA.achievements.total,
    non_ending: J.DATA.achievements.other,
    ending_achievements: J.DATA.achievements.endings.map((e) => ({ id: e[0], name: e[1], lyric: e[2] }))
  },
  ui: {
    main_menu: ["继续游戏", "新的游戏", "成就", "收藏", "存档", "设置"],
    new_game: ["姓名", "生日", "难度 E/N/H/I", "隐藏对象"],
    chapter_display: { line1: "Chapter X-X", left: "章节名·小章", right: "场景", extra: "日期（节点日期优先，其次章级区间）" },
    game_hud: ["回溯", "历史", "自动", "☆ 收藏", "存档", "快速导出", "设置", "作弊", "调试", "菜单"],
    settings_tabs: ["角色", "声音", "文字", "画面", "关于", "存档"]
  },
  asset_spec: {
    style: "tile_plates",
    tiles: 33,
    scenes: 49,
    tools: ["tools/build-plates.mjs", "tools/raster.mjs", "tools/gallery.mjs"],
    preview: ["preview/scenes.html", "preview/_sheet-dark.png", "preview/_sheet-light.png"],
    limitations: old.asset_spec.limitations
  },
  pending: [
    "E 线（祁野）二期补厚：21 个节点现 1729 字，目标每节 350–400 字",
    "A 线班级表（赵清和 1 班 / 3 班）与 C 线身份（美术 / 音乐）待作者定夺，见 查错报告.md",
    "浏览器实测 showDirectoryPicker 写文件（导出目标文件夹）"
  ]
};

const text = JSON.stringify(out, null, 2) + "\n";
fs.writeFileSync("D:/戛云旧迹/json.json", text, "utf8");
fs.writeFileSync("D:/戛云旧迹/game/data/project.json", text, "utf8");
if (fs.existsSync("D:/戛云旧迹/json.txt")) if (fs.existsSync("D:/戛云旧迹/json.txt")) fs.unlinkSync("D:/戛云旧迹/json.txt");

console.log("bytes", Buffer.byteLength(text), "nodes", Object.keys(nodes).length, "scenes", scenes.length, "version", J.VERSION);
