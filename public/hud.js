// top bar with names, photos and turn-timer ring, plus the pipe mouth; drawn over the table
(()=>{
const u=window.Telegram?.WebApp?.initDataUnsafe?.user||{},cache={};
window.PL=[{name:[u.first_name,u.last_name].filter(Boolean).join(' ')||'بازیکن',photo:u.photo_url},{name:'ربات CACTUC',bot:true}];
const img=src=>{if(!src)return null;if(!cache[src]){cache[src]=new Image();cache[src].src=src}const i=cache[src];return i.complete&&i.naturalWidth?i:null};
const rtl=t=>/^[^A-Za-z\u0600-\u06FF]*[\u0600-\u06FF]/.test(t);
const base=draw;
draw=now=>{base(now);g.save();
  if(!panel){
    // pipe comes out from under the rail
    g.lineCap='butt';for(const [w,c] of [[40,'#aeb4c8'],[34,'#18213a']]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(1192,180);g.lineTo(1205,180);g.stroke()}
    g.fillStyle=lin(g,1192,0,1214,0,'#000d','#0000');g.fillRect(1192,160,22,40);
    box(g,200,0,880,58,18,lin(g,0,0,0,58,'#1b2a4a','#0a1022'));
    [0,1].forEach(i=>{const p=PL[i],x=i?690:590,d=i?1:-1,on=turn===i&&!over;
      const im=img(p.photo);g.save();g.beginPath();g.roundRect(x-24,5,48,48,12);g.clip();
      g.fillStyle='#2b6cd4';g.fillRect(x-24,5,48,48);
      if(im)g.drawImage(im,x-24,5,48,48);else text(p.bot?'🤖':Array.from(p.name)[0],x,31,26,'#fff');g.restore();
      // square ring around the photo: shrinks with the 30 seconds
      g.lineWidth=5;g.strokeStyle='#ffffff25';g.beginPath();g.roundRect(x-27,2,54,54,14);g.stroke();
      if(on){const q=Math.max(0,Math.min(1,timeLeft/30)),len=2*(54+54)-(8-2*Math.PI)*14;g.setLineDash([len*q,len]);g.strokeStyle=timeLeft>10?'#2cf07a':timeLeft>5?'#ffc933':'#ff4d42';g.shadowColor=g.strokeStyle;g.shadowBlur=12;g.stroke();g.shadowBlur=0;g.setLineDash([])}
      const nx=x+d*40;g.direction=rtl(p.name)?'rtl':'ltr';g.textAlign=(i?'left':'right');g.textBaseline='middle';g.font='bold 20px system-ui,sans-serif';g.fillStyle=on?'#fff':'#8e9ab5';g.fillText(p.name,nx,16,270);g.direction='ltr';
      const k=groups[i],own=k?(left(k)?[1,2,3,4,5,6,7].map(n=>k===1?n:n+8).filter(n=>balls.some(b=>b.n===n&&!b.out)):[8]):[];
      for(let j=0;j<7;j++){const X=nx+d*(13+j*30);disc(g,X,42,12,'#050914');if(own[j])drawBall(icons[own[j]],X,42,11)}});
  }
  g.restore()};
})();
