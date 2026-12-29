'use strict';
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const game=new StackGame(), ink='#203454', cream='#fff9e7';
let best=0, time=0, old=0, lag=0, gain=0;
try {best=Number(localStorage.getItem('gravity-best'))||0} catch {}
c.scale(2,2);
c.lineJoin=c.lineCap='round';
function paint(fill,stroke,width=2){
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function box(x,y,w,h,r,f,s,l){
  c.beginPath();c.roundRect(x,y,w,h,r);paint(f,s,l)
}
function dot(x,y,r,f){c.beginPath();c.arc(x,y,r,0,7);paint(f)}
function path(a,f,s,w){
  c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);
  if(f)c.closePath();paint(f,s,w)
}
function label(t,x,y,size,color=ink,align='center',border=0){
  c.font='900 '+size+'px "Microsoft YaHei", "PingFang SC", sans-serif';
  c.textAlign=align;c.textBaseline='middle';
  if(border){c.strokeStyle=ink;c.lineWidth=border;c.strokeText(t,x,y)}
  c.fillStyle=color;c.fillText(t,x,y)
}
const sky=c.createLinearGradient(0,0,0,640);
sky.addColorStop(0,'#68baff');sky.addColorStop(.63,'#b6ecff');sky.addColorStop(1,'#ffeec4');
function cloud(x,y,k){
  c.save();c.translate(x,y);c.scale(k,k);
  box(-52,-3,104,19,10,'#ffffff');
  for(const [a,b,r] of [[-29,0,16],[-8,-9,23],[17,-3,18],[34,3,10]])dot(a,b,r,'white');
  c.restore()
}
function scenery(){
  box(0,0,360,640,0,sky);
  dot(287,248,45,'#fff9be55');dot(287,248,35,'#fff6c0');
  for(const [x,y,k] of [[25,215,.92],[316,278,.78],[106,341,.48],[348,368,1.12],[10,410,1.24]]){
    cloud(x+10*Math.sin(time/180+y),y,k)
  }
  for(const [x,y] of [[85,273],[100,265],[241,347]]){
    path([x-5,y-2,x,y+1,x+5,y-2],null,'#5489a8',1.6)
  }
  for(const [x,y,w] of [[67,421,161],[250,391,169],[365,446,120]]){
    path([x-w,590,x,y,x+w,590],'#8ecadd');
    path([x-w*.29,y+(590-y)*.29,x,y,x+w*.3,y+(590-y)*.3,x+12,y+33,x-6,y+46,x-19,y+32],'#eefcff')
  }
  for(let i=0;i<2;i++){
    const f=['#68babd','#4699aa'][i];
    for(let j=-1;j<7;j++)dot(j*72,560+i*49+32*Math.sin(j*2+i),75,f)
  }
  for(let i=0;i<6;i++)cloud(i*82-16,596+8*Math.sin(i*4),1.3);
  box(0,603,360,37,0,'white');
  for(let n=Math.max(1,Math.floor(game.offset/100));n*100<game.offset+390;n++){
    const y=525+game.offset-n*100;
    if(y>530)continue;
    path([0,y,11,y],null,'#38658b',2);
    label(n*10+'m',16,y,10,'#38658b','left')
  }
}
function platform(){
  c.save();c.translate(0,525+game.offset);
  path([80,9,280,9,265,32,226,41,207,55,172,48,136,53,117,37,92,33],'#a26353',ink,3);
  path([95,14,263,14,250,29,208,32,195,45,158,35,124,37],'#df9263');
  box(73,0,214,19,8,'#59be70',ink,3);
  box(77,2,206,7,4,'#b5f57a');
  for(let x=93;x<276;x+=32)box(x,11,10,3,2,'#339e67');
  c.restore()
}
const colors=['#ffbd42','#ff7974','#68e2bf','#ba98ff','#77ccff'];
function block(b){
  c.save();c.translate(b.position.x,b.position.y+game.offset);c.rotate(b.angle);
  const pts=b.vertices.map(p=>{
    const x=p.x-b.position.x,y=p.y-b.position.y;
    return [x*Math.cos(b.angle)+y*Math.sin(b.angle),y*Math.cos(b.angle)-x*Math.sin(b.angle)]
  });
  const h=Math.min(...pts.map(p=>p[1])),v=pts.flat();
  path(v,colors[b.skin],ink,3);
  c.save();c.clip();c.translate(0,-5);path(v,null,'#36235035',10);
  c.translate(0,8);path(v,null,'#ffffff75',6);c.restore();
  path([...v,v[0],v[1]],null,ink,2.7);
  for(const d of [-1,1]){
    box(d*9-2,-4,4,7,2,ink);box(d*15-3,3,6,3,2,'#df526983')
  }
  c.beginPath();c.arc(0,1,3.4,.18,Math.PI-.18);paint(null,ink,1.8);
  c.restore()
}
function draw(){
  scenery();
  box(16,104,328,5,2,ink);box(16,103,328,2,1,'#e1f7ff');
  const p=game.preview;
  if(p){
    const x=p.position.x;
    path([x,111,x,165],null,ink,3);
    box(x-16,99,32,16,6,'#ffbd42',ink,2.5);
    for(let i=-9;i<=9;i+=9)path([x+i-2,111,x+i+2,103],null,ink,3);
    c.setLineDash([3,8]);path([x,191,x,Math.min(525+game.offset,580)],null,'#24486767',2);c.setLineDash([]);
  }
  platform();game.blocks.forEach(block);if(p)block(p);

  label('重力堆叠挑战',18,31,21,cream,'left',4);
  label(game.score+' m',18,68,34,ink,'left');
  box(238,22,105,33,16,cream,ink,2);
  path([249,34,255,38,260,30,265,38,271,34,268,44,252,44],'#ffbb32',ink,1.5);
  label(best+' m',304,39,16);
  if(gain>0)label('+'+gain+' m',130,66,17,'#fff6a0','left',3);
  if(!game.over){
    box(89,580,182,41,20,ink);
    label(p?(game.blocks.length?'点击放下':'瞄准平台，点击放下'):'等待积木停稳',180,601,15,cream);
  }else{
    box(0,0,360,640,0,'#11294385');
    box(47,221,266,208,25,ink);box(47,215,266,208,25,cream,ink,3);
    label('塔倒啦！',180,255,25);
    label(game.score+' m',180,303,40);
    label('最高纪录  '+best+' m',180,340,14);
    box(83,363,194,44,22,'#ffbd42',ink,2.5);label('再来一局',180,385,18)
  }
}
function tap(){
  if(game.over){game.reset();gain=0}
  else if(game.preview){game.drop();gain=0}
  draw()
}
canvas.addEventListener('click',tap);
window.addEventListener('keydown',e=>{
  if(['Space','Enter'].includes(e.code)){e.preventDefault();if(!e.repeat)tap()}
});
function frame(now){
  lag+=Math.min(100,now-old);old=now;
  while(lag>=1000/60){
    const score=game.score;
    game.step();time++;lag-=1000/60;
    if(game.score>score)gain=game.score-score;
    if(game.score>best){
      best=game.score;try{localStorage.setItem('gravity-best',best)}catch{}
    }
  }
  draw();requestAnimationFrame(frame)
}
draw();requestAnimationFrame(frame);

