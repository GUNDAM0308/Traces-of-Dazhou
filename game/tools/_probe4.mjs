import fs from 'node:fs';
const j = JSON.parse(fs.readFileSync('data/project.json', 'utf8'));
for (const id of ['c1_01', 'c1_02', 'c5_07', 'c13_01']) {
  console.log('=====', id);
  console.log(JSON.stringify(j.nodes[id], null, 1).slice(0, 1800));
}
console.log('node keys sample', Object.keys(j.nodes.c1_01));
