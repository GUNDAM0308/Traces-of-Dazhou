import fs from "node:fs";

let html = fs.readFileSync("index.html", "utf8");
const proj = JSON.parse(fs.readFileSync("data/project.json", "utf8"));

/* ---------- 1. 场景名：从 project.json 取 zone / sub ---------- */
const scenes = [];
(function walk(node) {
  if (Array.isArray(node)) { node.forEach(walk); return; }
  if (node && typeof node === "object") {
    if (typeof node.id === "string" && node.id.startsWith("scene_")) { scenes.push(node); return; }
    Object.values(node).forEach(walk);
  }
})(proj.scenes);

const label = {};
const manual = {
  scene_home_1: "家·卧室", scene_home_2: "家·饭桌", scene_home_3: "家·客厅", scene_home_4: "家·卫生间",
  scene_city_1: "城·街道", scene_city_2: "城·餐厅",
  scene_campus_canteen_1_f1: "一食堂·一层", scene_campus_canteen_1_f2: "一食堂·二层", scene_campus_canteen_1_f3: "一食堂·三层",
  scene_campus_canteen_2_f1: "二食堂·一层", scene_campus_canteen_2_f2: "二食堂·二层",
  scene_campus_track: "操场·跑道", scene_campus_pingpong: "乒乓球室", scene_campus_badminton: "羽毛球场",
  scene_campus_grove: "小树林", scene_campus_yuanjiu_pavilion: "元九亭", scene_campus_lecture_hall: "阶梯教室",
  scene_city_shenghua_plaza: "升华广场", scene_city_tianyi_plaza: "天益广场", scene_city_fenghuang_mountain: "凤凰山",
  scene_city_center_plaza: "中心广场", scene_city_heyue_mall: "和悦广场", scene_city_luofu_plaza: "罗浮广场",
  scene_special_library: "图书馆", scene_special_art_room: "美术室", scene_special_calligraphy: "书法室",
  scene_special_tie_dye: "扎染室", scene_special_music_room: "音乐教室", scene_special_dance_room: "舞蹈房",
  scene_special_club_lit: "文学社", scene_special_club_art: "书画社", scene_special_club_photo: "摄影社",
  scene_special_balcony: "阳台", scene_special_beach: "海滩", scene_special_cinema: "电影院",
  scene_special_mall: "商场", scene_special_concert: "演唱会"
};
for (const s of scenes) {
  const zone = s.zone || s.name || "";
  const sub = s.sub || "";
  label[s.id] = manual[s.id] || (zone && sub ? zone + "·" + sub : zone || s.id);
}
for (const [k, v] of Object.entries(manual)) if (!label[k]) label[k] = v;

const labelSrc = "const SCENE_LABEL = {\n" + Object.entries(label).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join("\n") + "\n};";
{
  const a = html.indexOf("const SCENE_LABEL = {");
  const b = html.indexOf("};", a) + 2;
  if (a < 0) throw new Error("SCENE_LABEL not found");
  html = html.slice(0, a) + labelSrc + html.slice(b);
}

/* ---------- 2. 图块与拼版：整段替换 ---------- */
const plates = fs.readFileSync("tests/_plates.js", "utf8").trimEnd();
const helpers = `
const PLATE_KEYS = Object.keys(PLATES);
function plateKey(scene) {
  if (scene && PLATES[scene]) return scene;
  return "scene_campus_classroom";
}
/* 一个场景背景 = 一张按视口裁切的 SVG */
function plateSvg(key) {
  const k = PLATE_KEYS.includes(key) ? key : "cover";
  const body = (PLATES[k] || []).join("");
  return \`<svg class="plate" viewBox="0 0 100 60" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="pgSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="var(--pl-sky-a)"/><stop offset="1" stop-color="var(--pl-sky-b)"/>
      </linearGradient>
    </defs>\${body}</svg>\`;
}
`;
{
  const a = html.indexOf("const T = {");
  const b = html.indexOf("const STORY = {};");
  if (a < 0 || b < 0 || b < a) throw new Error("plate region not found");
  html = html.slice(0, a) + plates + "\n" + helpers + "\n" + html.slice(b);
}

fs.writeFileSync("index.html", html, "utf8");
const plateCount = (plates.match(/^  (cover|scene_[a-z0-9_]+): \[/gm) || []).length;
console.log("labels:", Object.keys(label).length, "plates:", plateCount);
