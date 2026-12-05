import fs from 'node:fs';
const P = 'D:/戛云旧迹/game/index.html';
let s = fs.readFileSync(P, 'utf8');
let hit = 0; const miss = [];
const rep = (a, b) => { if (!s.includes(a)) { miss.push(a.slice(0, 36)); return; } s = s.replace(a, b); hit++; };

/* D 线：表姐地点统一成都（原来东莞/成都两套） */
rep('陈小满：我表姐在东莞，一个月四千五。', '陈小满：我表姐在成都，一个月四千五。');
rep('陈小满：我表姐说，东莞那边的厂子，管吃管住。', '陈小满：我表姐说，成都那边的厂子，管吃管住。');

/* D 线：不再写「体校的退学通知」（她并没有去体校） */
rep('陈小满：体校的退学通知。', '陈小满：体校那边，我妈替我回了信。不去了。');

/* A12：毕业照按班拍，赵清和在隔壁班队伍里 */
rep('赵清和站在第一排的边上，中间隔了十几个人。', '赵清和站在隔壁那班的队伍里，中间隔了两排人。');

/* A26：达州到成都的火车不经过安康 */
rep('她说，四点那趟要路过安康。', '她说，四点那趟要路过南充。');

fs.writeFileSync(P, s, 'utf8');
console.log('replacements:', hit);
if (miss.length) console.log('MISS:', miss);
