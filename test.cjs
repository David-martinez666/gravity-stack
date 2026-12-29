const assert=require('node:assert/strict');
global.window=global;
global.Matter=require('./vendor/matter.min.js');
require('./physics.js');
let seed=25559;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
const g=new StackGame();
function until(ok){
  for(let i=0;i<660 && !ok();i++)g.step();
  assert.ok(ok(),'timeout at '+g.score);
}
for(let i=0;i<12;i++){
  until(()=>g.preview && Math.abs(g.preview.position.x-180)<1.7);
  assert.ok(Math.abs(g.preview.position.y+g.offset-165)<.1);
  const prev=g.score;
  assert.ok(g.drop());assert.ok(!g.drop());
  until(()=>g.preview||g.over);
  assert.ok(!g.over && g.score>prev);
  if(i<5)assert.equal(g.offset,0);
}
assert.ok(g.offset>0);
console.log('12 blocks',g.score,g.offset);
g.reset();assert.equal(g.score,0);assert.equal(g.blocks.length,0);
until(()=>g.preview.position.x>301);
g.drop();until(()=>g.over);assert.equal(g.score,0);
g.reset();assert.ok(g.preview&&!g.over);
console.log('edge loss and replay OK');


