const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {DatabaseSync}=require('node:sqlite');
const rooms=require('./rooms');
const TOKEN=process.env.BOT_TOKEN||'',OWNER=String(process.env.OWNER_ID||''),URL_=process.env.RENDER_EXTERNAL_URL||'';
const DIR=process.env.DATA_DIR||'/var/data';fs.mkdirSync(DIR,{recursive:true});
const db=new DatabaseSync(path.join(DIR,'billiard.db'));
db.exec(`PRAGMA journal_mode=WAL;CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,username TEXT,photo TEXT,reg INTEGER DEFAULT 0,
games INTEGER DEFAULT 0,wins INTEGER DEFAULT 0,losses INTEGER DEFAULT 0,invites INTEGER DEFAULT 0,seen INTEGER DEFAULT 0,pending TEXT)`);
const q=(s,...a)=>db.prepare(s).get(...a),run=(s,...a)=>db.prepare(s).run(...a);
const tg=(m,b)=>fetch(`https://api.telegram.org/bot${TOKEN}/${m}`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json()).catch(()=>({ok:false}));
const secret=crypto.createHash('sha256').update(TOKEN).digest('hex');
let botName='';const last=new Map();
function upsert(u){run(`INSERT INTO users(id,name,username,photo) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,username=excluded.username,photo=COALESCE(NULLIF(excluded.photo,''),photo)`,
  String(u.id),[u.first_name,u.last_name].filter(Boolean).join(' '),u.username||'',u.photo_url||'')}
function auth(data){
  const p=new URLSearchParams(data||''),hash=p.get('hash')||'';p.delete('hash');
  const str=[...p].map(([k,v])=>k+'='+v).sort().join('\n');
  const key=crypto.createHmac('sha256','WebAppData').update(TOKEN).digest();
  const mine=crypto.createHmac('sha256',key).update(str).digest('hex');
  if(!TOKEN||hash.length!==64||!crypto.timingSafeEqual(Buffer.from(mine),Buffer.from(hash)))return null;
  if(Date.now()/1000-p.get('auth_date')>86400)return null;
  return JSON.parse(p.get('user'));
}
const button=(text,c)=>({inline_keyboard:[[{text,web_app:{url:URL_+(c?'/?room='+c:'')}}]]});
async function update(x){
  const m=x.message;if(!m||!m.text||m.chat.type!=='private'||!m.text.startsWith('/start'))return;
  upsert(m.from);const inv=(m.text.match(/r_([A-Z]{4})/)||[])[1];
  if(inv)run('UPDATE users SET pending=? WHERE id=?',inv,String(m.from.id));
  await tg('sendMessage',{chat_id:m.chat.id,text:'🎱 به بیلیارد_سنوکر CACTUC خوش آمدی'+(inv?'\nدعوت رفیقت محفوظ شد.':''),reply_markup:button('🎱 ورود به بیلیارد',inv)});
}
async function api(b){
  const u=auth(b.initData);if(!u)return{error:'نشست کهنه شده یا از بیرون تلگرام باز شده. بازی را ببند و از دکمه‌ی داخل ربات دوباره باز کن.'};
  const id=String(u.id),now=Date.now(),owner=id===OWNER;upsert(u);run('UPDATE users SET seen=? WHERE id=?',now,id);
  const me=()=>q('SELECT * FROM users WHERE id=?',id);
  if(b.action==='register')run('UPDATE users SET reg=1 WHERE id=?',id);
  if(b.action==='unregister')run('UPDATE users SET reg=0 WHERE id=?',id);
  if(b.action==='remove'&&owner)run('UPDATE users SET reg=0 WHERE id=?',String(b.target));
  if(b.action==='room'||b.action==='create'){
    const m=me();if(!m.reg)return{error:'اول در لابی ثبت‌نام کن.'};
    if(b.action==='create')return{room:rooms.create(id,m.name).code};
    if(b.do==='bot')return{botName};
    const r=rooms.handle(b,id,m.name,(u,won)=>run('UPDATE users SET games=games+1,wins=wins+?,losses=losses+? WHERE id=?',won?1:0,won?0:1,u));
    if(r.ids){r.photos=r.ids.map(i=>i&&q('SELECT photo FROM users WHERE id=?',i)?.photo||'');delete r.ids}return r;
  }
  if(b.action==='invite'){
    if(!me().reg)return{error:'اول ثبت‌نام کن، بعد دعوت بفرست.'};
    const t=String(b.target),k=id+':'+t;
    if(now-(last.get(k)||0)<60000)return{error:'همین حالا دعوت فرستادی. یک دقیقه بعد دوباره بزن.'};
    if(!q('SELECT 1 FROM users WHERE id=?',t))return{error:'این نفر پیدا نشد. لیست را تازه کن.'};
    last.set(k,now);const c=rooms.create(id,me().name).code;run('UPDATE users SET pending=? WHERE id=?',c,t);
    const r=await tg('sendMessage',{chat_id:t,text:`🎱 ${me().name} تو را به بیلیارد_سنوکر دعوت کرد`,reply_markup:button('قبول و ورود',c)});
    if(!r.ok)return{error:'ربات نتوانست به او پیام بدهد. از «دعوت رفیق جدید» لینک بفرست.'};
    run('UPDATE users SET invites=invites+1 WHERE id=?',id);return{ok:true,room:c};
  }
  const m=me(),room=m.pending&&rooms.has(m.pending)?m.pending:'';
  const rows=m.reg?db.prepare('SELECT * FROM users WHERE id<>? ORDER BY seen DESC LIMIT 500').all(id):[];
  return{me:m,owner,ownerId:OWNER,botName,room,from:room?rooms.host(room):'',players:rows.map(r=>r.reg?
    {id:r.id,name:r.name,username:r.username,photo:r.photo,reg:1,online:now-r.seen<60000,games:r.games,wins:r.wins,losses:r.losses}
    :{id:r.id,name:r.name,reg:0})};
}
const pages={'/':'lobby.html','/index.html':'index.html','/net.js':'net.js','/hud.js':'hud.js'};
http.createServer((req,res)=>{
  const p=req.url.split('?')[0];
  if(req.method==='POST'){let s='';req.on('data',d=>{s+=d;if(s.length>2e4)req.destroy()});
    req.on('end',async()=>{try{const b=JSON.parse(s);
      if(p==='/hook'){if(req.headers['x-telegram-bot-api-secret-token']!==secret){res.writeHead(403);return res.end()}await update(b);return res.end('ok')}
      if(p==='/api'){res.setHeader('content-type','application/json');return res.end(JSON.stringify(await api(b)))}
      res.writeHead(404);res.end()}catch(e){console.error(e.message);res.writeHead(400);res.end()}});return}
  const f=pages[p];if(!f){res.writeHead(404);return res.end()}
  fs.readFile(path.join(__dirname,'public',f),(e,d)=>{if(e){res.writeHead(404);return res.end('missing '+f)}
    if(f==='index.html')d=String(d).replace('</body>','<script src="/hud.js"></script><script src="/net.js"></script></body>');
    res.writeHead(200,{'content-type':(f.endsWith('.js')?'text/javascript':'text/html')+'; charset=utf-8','cache-control':'no-cache'});res.end(d)});
}).listen(process.env.PORT||3000,async()=>{
  if(!TOKEN||!URL_)return console.log('BOT_TOKEN missing');
  botName=(await tg('getMe',{})).result?.username||'';
  const r=await tg('setWebhook',{url:URL_+'/hook',secret_token:secret});
  await tg('setChatMenuButton',{menu_button:{type:'web_app',text:'بیلیارد',web_app:{url:URL_}}});
  console.log('ready',botName,r.ok);
});
