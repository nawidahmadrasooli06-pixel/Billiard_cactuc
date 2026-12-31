// friend rooms: the server runs the table's own physics from public/index.html
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const rooms=new Map();
function makeSim(){
  const src=fs.readFileSync(path.join(__dirname,'public','index.html'),'utf8').match(/<script>([\s\S]*)<\/script>/)[1].replace('reset();resize();requestAnimationFrame(frame);','');
  const any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:any,apply:()=>any,set:()=>true});
  const c={clock:0,addEventListener(){},Path2D:class{},document:{getElementById:()=>({getContext:()=>any}),createElement:()=>({getContext:()=>any})}};
  c.window=c;c.performance={now:()=>c.clock};vm.createContext(c);
  vm.runInContext(src+`
  ;reset();globalThis.sim={
  state:()=>({balls:balls.map(b=>({n:b.n,x:b.x,y:b.y,out:!!b.out})),tray:tray.map(b=>b.n),turn,groups:[...groups],inHand,over,breaking,winner:over?(msg.startsWith('ربات برد')?1:0):-1}),
  shoot(s){const q=balls[0];if(inHand&&s.x>=R&&s.x<=W-R&&s.y>=R&&s.y<=H-R&&!balls.some(b=>b!==q&&!b.out&&Math.hypot(b.x-s.x,b.y-s.y)<2*R)){q.x=s.x;q.y=s.y}
    angle=s.a;spin={x:s.sx,y:s.sy};const t0=clock;shoot(s.p);let i=0;while(shot&&i++<12000){clock+=DT*1000;step()}
    if(shot){balls.forEach(b=>b.vx=b.vy=0);judge()}return clock-t0},
  timeout(){turn=1-turn;inHand=true}}`,c,{timeout:3000});
  return c.sim;
}
const code=()=>[...Array(4)].map(()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[crypto.randomInt(24)]).join('');
function create(id,name){
  for(const r of rooms.values())if(r.p[0]===id&&!r.sim)return r;
  let c;do c=code();while(rooms.has(c));
  const r={code:c,p:[id,null],names:[name,''],sim:null,n:0,last:null,deadline:0,aim:0,t:Date.now()};rooms.set(c,r);return r;
}
function handle(b,id,name,rec){
  const r=rooms.get(String(b.code||''));
  if(!r)return{error:'این اتاق بسته شده یا لینک کهنه است. از لابی میز تازه بساز.'};
  r.t=Date.now();let seat=r.p.indexOf(id);
  if(seat<0&&!r.p[1]){r.p[1]=id;r.names[1]=name;seat=1}
  const over=()=>r.sim&&r.sim.state().over;
  const start=()=>{r.sim=makeSim();r.n=0;r.last=null;r.deadline=Date.now()+33000};
  if(b.do==='start'&&seat===0&&r.p[1]&&!r.sim)start();
  if(b.do==='again'&&seat>=0&&over())start();
  if(r.sim&&!over()){
    const turn=r.sim.state().turn;
    if(Date.now()>r.deadline){r.sim.timeout();r.n++;r.last=null;r.deadline=Date.now()+30000}
    else if(seat===turn){
      if(Number.isFinite(b.aim))r.aim=b.aim;
      const s=b.shot;
      if(b.do==='shoot'&&s&&b.n===r.n&&['a','p','sx','sy','x','y'].every(k=>Number.isFinite(s[k]))&&s.p>0&&s.p<=1&&Math.hypot(s.sx,s.sy)<=1.01){
        const ms=r.sim.shoot(s);r.n++;r.last={...s,n:r.n,seat};r.deadline=Date.now()+ms+31000;
        const st=r.sim.state();if(st.over)r.p.forEach((u,i)=>rec(u,i===st.winner));
      }
    }
  }
  return{code:r.code,seat,names:r.names,ids:r.p,ready:!!r.p[1],n:r.n,last:r.last,aim:r.aim,left:Math.max(0,(r.deadline-Date.now())/1000),state:r.sim?r.sim.state():null};
}
setInterval(()=>{for(const [c,r] of rooms)if(Date.now()-r.t>36e5)rooms.delete(c)},6e5).unref();
module.exports={create,handle,has:c=>rooms.has(c),host:c=>rooms.get(c)?.names[0]||''};
