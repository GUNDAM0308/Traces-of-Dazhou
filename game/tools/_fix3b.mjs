import fs from "fs";
import { HTML, spanOf } from "./_lib.mjs";
let s = fs.readFileSync(HTML, "utf8");
const pairs = [
  ["c12_01",
   `"六月六号晚上，宿舍熄灯比平时早。","六月的宿舍楼九点半就落锁，走廊里的灯只留一半。","桌上摊着错题本，翻到第三遍，字都认得了，还是接着看。","手机放在枕头边，屏幕黑着。","那个号码按下去只要三秒。","楼下有人在最后一遍背单词，背到 abandon 就停了。","隔壁宿舍有人说话，说得很轻。","我把错题本合上，又打开。","翻到最后一页，那上面什么也没写。","窗外有虫叫，叫得很密。","上铺翻身，问我睡不睡。","上铺又说，明天五点起。"`,
   `"六月六号晚上，出租屋的灯关得比平时早。","这栋楼九点半就落锁，楼道里的灯只留一半。","桌上摊着错题本，翻到第三遍，字都认得了，还是接着看。","手机放在枕头边，屏幕黑着。","那个号码按下去只要三秒。","楼下有人在最后一遍背单词，背到 abandon 就停了。","隔壁有人说话，说得很轻。","我把错题本合上，又打开。","翻到最后一页，那上面什么也没写。","窗外有虫叫，叫得很密。","母亲在里屋问，睡不睡。","她又说，明天五点起。"`],
  ["c13_01",
   `"考完第二天，我睡到中午。","醒来的时候，宿舍里只剩我一个，地上堆着别人不要的书。"`,
   `"六月二十三号，我睡到中午。","醒来的时候，出租屋里只剩我一个，地上堆着从学校搬回来的书。"`],
];
let ok = 0;
for (const [id, a, b] of pairs) {
  const sp = spanOf(s, id);
  if (!sp) { console.error("MISS NODE", id); process.exit(1); }
  let block = s.slice(sp[0], sp[1]);
  if (block.indexOf(a) < 0) { console.error("MISS STR", id); process.exit(2); }
  s = s.slice(0, sp[0]) + block.replace(a, b) + s.slice(sp[1]);
  ok++;
}
fs.writeFileSync(HTML, s, "utf8");
console.log("replaced", ok);
