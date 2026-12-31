// online mode for the table; index.html itself stays unchanged
(()=>{
const code=new URLSearchParams(location.search).get('room');if(!code)return;
let S=null,mine=0,busy=false,seen=-1,sending=false;
const localShoot=shoot;
const ui=document.createElement('div');ui.dir='rtl';ui.style.cssText='position:fixed;inset:0;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:14px;background:#04100df2;color:#fff;font:700 17px sans-serif;text-align:center;padding:20px';
document.body.append(ui);
const button=(t,f)=>{const b=document.createElement('button');b.textContent=t;b.onclick=f;b.style.cssText='padding:13px 26px;border-radius:16px;border:1px solid #f6c25b;background:#ffffff18;color:#fff;font:inherit';return b};
ui.onpointerdown=e=>e.stopPropagation();
function show(text,...b){const key=text+b.length;if(ui.dataset.k===key)return;ui.dataset.k=key;const p=document.createElement('p');p.textContent=text;ui.replaceChildren(p,...b,button('بازگشت به لابی',()=>location.href='/'+location.hash));ui.style.display='flex'}
async function post(extra){const r=await fetch('/api',{method:'POST',body:JSON.stringify({initData:tg?.initData,action:'room',code,...extra})});return r.json()}
function share(bot){tg.openTelegramLink('https://t.me/share/url?url='+encodeURIComponent(`https://t.me/${bot}?start=r_${code}`)+'&text='+encodeURIComponent('بیا بیلیارد بازی کنیم 🎱'))}
const view=()=>Math.max(0,S.seat);
function apply(){
  const st=S.state,me=view(),old=tray.map(b=>b.n),now=performance.now();
  for(const q of st.balls){const b=balls.find(x=>x.n===q.n);Object.assign(b,{x:q.x,y:q.y,out:q.out,vx:0,vy:0,dirty:true})}
  tray=st.tray.map(n=>{const b=balls.find(x=>x.n===n);if(!old.includes(n)){b.at=now-900;b.d=0}return b});
  turn=S.seat>=0&&st.turn===me?0:1;groups=[st.groups[me],st.groups[1-me]];inHand=st.inHand;over=st.over;breaking=st.breaking;shot=null;plan=null;
  if(over)say(S.seat<0?S.names[st.winner]+' برد 🏆':st.winner===me?'تو بردی 🏆 برای بازی دوباره بزن':'باختی. برای انتقام بزن');
  else say(S.seat<0?'نوبت '+S.names[st.turn]:'نوبت \u2068'+PL[turn].name+'\u2069');
  seen=S.n;
}
function update(r){
  if(r.error){show(r.error);return}
  S=r;mine=r.seat;[0,1].forEach(i=>{const k=r.seat===1?1-i:i;PL[i]={name:r.names[k]||'رفیق',photo:r.photos?.[k]}});NAME[0]=r.names[Math.max(0,r.seat)]||'تو';NAME[1]=r.names[r.seat===1?0:1]||'رفیق';
  if(!r.state){const link=button('📤 فرستادن لینک به رفیق',async()=>share((await post({do:'bot'})).botName));
    if(r.seat===0)r.ready?show(r.names[1]+' روی صندلی نشست ✅',button('▶️ شروع بازی',()=>tick({do:'start'}))):show('کد میز: '+code+' — منتظر رفیقت…',link);
    else show('روی صندلی نشستی. منتظر شروع میزبان…');return}
  ui.style.display='none';ui.dataset.k='';
  if(seen<0||r.n===0&&seen>0){apply();return}
  if(shot||moving()||r.n===seen)return;
  const l=r.last;
  if(l&&l.n===r.n&&r.n===seen+1&&l.seat!==r.seat){seen=r.n;const c=balls[0];c.x=l.x;c.y=l.y;angle=l.a;spin={x:l.sx,y:l.sy};localShoot(l.p)}
  else apply();
}
async function tick(extra={}){
  if(busy||sending)return;busy=true;
  try{const mineTurn=S?.state&&!turn&&!shot;update(await post({...extra,n:S?.n,aim:mineTurn?angle:undefined}))}catch(e){say('اتصال قطع است…')}
  busy=false;
}
shoot=p=>{const c=balls[0],s={a:angle,p,sx:spin.x,sy:spin.y,x:c.x,y:c.y},n=S.n;localShoot(p);sending=true;seen=n+1;
  post({do:'shoot',n,shot:s}).then(r=>{sending=false;if(r.error||r.n!==n+1)seen=-1;S=r.error?S:r}).catch(()=>{sending=false;seen=-1})};
judge=()=>{shot=null;turn=1;if(S?.last&&S.n===seen&&!sending)apply();else seen=-1};
bot=()=>{};
reset=()=>{panel=false;if(S?.state?.over&&mine>=0)tick({do:'again'})};
turn=1;show('در حال وصل شدن…');
setInterval(()=>{if(S?.state){if(turn&&!shot&&!over)angle=S.aim;timeLeft=Math.max(1,Math.min(30,S.left))}tick()},800);tick();
})();
