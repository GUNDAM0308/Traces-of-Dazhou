import fs from 'node:fs';
const P = 'D:/戛云旧迹/game/index.html';
let s = fs.readFileSync(P, 'utf8');
let hit = 0; const miss = [];
const rep = (a, b) => { if (!s.includes(a)) { miss.push(a.slice(0, 36)); return; } s = s.replace(a, b); hit++; };

/* B 线 c13_B1：不再替玩家先填好北京 */
rep('（我填了北京。他看了很久，最后什么也没说，把表折好放进口袋。）', '（我把表推回去，说，我再想想。）');
rep('（第二天早上，父亲把表拿出来，在最后一栏写了一行字，又划掉。）', '（第二天早上，父亲把表拿出来，看了一眼，又推回给我。）');
rep('{father}：北京那所学校，好不好。', '{father}：想好了。');

/* C 线 c13_C1：同上 */
rep('（最后我填了北京。）', '（我把笔搁下，说，我再想想。）');

/* D 线 c13_D1：父亲不替玩家拍板 */
rep('{father}：让他填。填不上，他自己担着。', '{father}：让他自己想想。别逼他。');

/* C 线 c9_C2：正文不再写死「我说行」 */
rep('（我说，行。）', '（我把散在地上的最后一件校服捡起来。）');
rep('（她点点头，抱着衣服下楼了。）', '（她抱着衣服下楼了，走到楼梯口停了一下。）');

fs.writeFileSync(P, s, 'utf8');
console.log('replacements:', hit);
if (miss.length) console.log('MISS:', miss);
