const API_URL = "https://script.google.com/macros/s/AKfycbxCmMHZ7OmfD995Na2yZ03ud52Aja-A05n90Qq9DW-Y4OjmSkRiW3PlEtrJWQxvM956hA/exec";
const id = (new URLSearchParams(location.search).get("id") || "").toLowerCase();
const canvas = document.getElementById("scene"), ctx = canvas.getContext("2d");
const loading = document.getElementById("loading"), errorBox = document.getElementById("error");
let config = null, flakes = [], lastCode = "";
function safeColor(value, fallback) {
  const s = String(value || "");
  return /^(#[0-9a-f]{3,8}|[a-z]{3,20})$/i.test(s) ? s : fallback;
}
function fetchCard() {
  if (!/^[a-z0-9-]{2,30}$/.test(id)) { errorBox.textContent = "Неверная ссылка."; loading.hidden=true; return; }
  const callback = "cardCallback";
  window[callback] = data => {
    delete window[callback];
    if (!data || !data.success) { errorBox.textContent = "Открытка пока не опубликована."; loading.hidden=true; return; }
    if (data.code !== lastCode) {
      lastCode = data.code;
      try { config = JSON.parse(data.code); initFlakes(); errorBox.textContent=""; loading.hidden=true; }
      catch(e) { errorBox.textContent = "Не удалось прочитать открытку."; }
    }
  };
  const script = document.createElement("script");
  script.src = API_URL + "?id=" + encodeURIComponent(id) + "&callback=" + callback + "&t=" + Date.now();
  script.onerror = () => { errorBox.textContent = "Не удалось загрузить открытку. Попробуй обновить страницу."; loading.hidden=true; };
  document.body.appendChild(script);
  script.onload = () => script.remove();
}
function initFlakes() {
  const n = Math.max(0, Math.min(250, Number(config.snow_count) || 0));
  flakes = Array.from({length:n}, () => ({x:Math.random()*900,y:Math.random()*650,r:1+Math.random()*3,s:.5+Math.random()*2}));
}
function draw() {
  requestAnimationFrame(draw);
  if (!config) return;
  const w=900,h=650;
  const bg=ctx.createLinearGradient(0,0,0,h); bg.addColorStop(0,"#071b36"); bg.addColorStop(1,"#16436b");
  ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
  // stars in the sky
  for(let i=0;i<65;i++){ctx.fillStyle="rgba(255,255,255,.55)";ctx.fillRect((i*137)%w,(i*71)%390,2,2);}
  // snow-covered ground
  ctx.fillStyle="#eaf5ff";ctx.beginPath();ctx.ellipse(450,625,470,90,0,0,Math.PI*2);ctx.fill();
  // tree
  const tree=safeColor(config.tree_color,"#16834A");
  ctx.fillStyle="#75452a";ctx.fillRect(418,500,64,100);
  const tiers=[[450,180,120],[450,285,165],[450,405,215],[450,525,260]];
  tiers.forEach(([x,y,r],i)=>{ctx.fillStyle=tree;ctx.beginPath();ctx.moveTo(x,y-r*.55);ctx.lineTo(x-r,y+r*.48);ctx.lineTo(x+r,y+r*.48);ctx.closePath();ctx.fill();});
  // ornaments
  const colors=(Array.isArray(config.ornament_colors)&&config.ornament_colors.length?config.ornament_colors:["#F44336","#42A5F5","#FFD54A"]).map(c=>safeColor(c,"#F44336"));
  const balls=[[450,235],[410,300],[495,325],[370,400],[455,390],[535,420],[330,500],[410,480],[490,500],[570,510]];
  balls.forEach(([x,y],i)=>{ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fillStyle=colors[i%colors.length];ctx.fill();ctx.strokeStyle="#ffffff99";ctx.stroke();});
  // star
  const pulse=.85+Math.sin(Date.now()/280)*.15;
  drawStar(450,104,35*pulse, safeColor(config.star_color,"#FFD54A"));
  // greeting
  ctx.textAlign="center";ctx.fillStyle="#fff";ctx.shadowColor="#000";ctx.shadowBlur=8;
  ctx.font="bold 38px system-ui, sans-serif";ctx.fillText(String(config.message||"С Новым годом!").slice(0,90),450,65,820);ctx.shadowBlur=0;
  // falling snow
  ctx.fillStyle="#fff";
  flakes.forEach(f=>{ctx.globalAlpha=.55+f.r/7;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,Math.PI*2);ctx.fill();f.y+=f.s;f.x+=Math.sin((f.y+f.r)*.02)*.45;if(f.y>650){f.y=-5;f.x=Math.random()*900;}});
  ctx.globalAlpha=1;
}
function drawStar(cx,cy,r,color){ctx.save();ctx.translate(cx,cy);ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=22;ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.43:r;ctx.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}ctx.closePath();ctx.fill();ctx.restore();}
window.addEventListener("message",e=>{if(e.data&&e.data.type==="refresh-card")fetchCard();});
fetchCard();setInterval(fetchCard,2500);draw();
