export const MOTION_TEMPLATE = String.raw`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; media-src blob:; connect-src 'none'; img-src data: blob:">
<title>Fixprom · 3D Motion Graphic</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#11191d;color:#e9f0ee;font:15px system-ui,sans-serif}main{max-width:1040px;margin:auto;padding:22px;display:grid;grid-template-columns:minmax(250px,430px) minmax(260px,1fr);gap:25px}h1{font-size:24px;margin:0 0 6px}h2{font-size:17px;margin:18px 0 9px}.muted{color:#afbfbe;line-height:1.5}.tag{color:#f6bb72;font-size:12px;letter-spacing:.15em;font-weight:700}canvas{width:100%;height:auto;display:block;border-radius:14px;background:#21383c}button,.file{border:1px solid #526568;border-radius:9px;padding:11px 14px;color:#e9f0ee;background:#25383c;font:inherit;cursor:pointer;display:inline-block}button.primary{background:#f6b45e;color:#20231e;border:0;font-weight:700}button:disabled{opacity:.5;cursor:not-allowed}.controls{display:flex;gap:8px;flex-wrap:wrap;margin:14px 0}input[type=file]{max-width:100%;margin:7px 0}#status{min-height:24px;color:#f6bb72}textarea{width:100%;min-height:130px;background:#18262a;color:#e9f0ee;border:1px solid #526568;border-radius:8px;padding:10px;font:inherit}ol{padding-left:22px;line-height:1.55}details{margin-top:12px}@media(max-width:700px){main{grid-template-columns:1fr;padding:14px}canvas{max-width:420px;margin:auto}}
</style>
</head>
<body><main>
<section><canvas id="screen" width="720" height="1280" aria-label="Pratinjau animasi 3D"></canvas></section>
<section><div class="tag">FIXPROM / 3D MOTION GRAPHIC</div><h1 id="title"></h1>
<p class="muted">Pratinjau 3D lokal. File dan audio diproses di browser ini, tidak diunggah oleh halaman.</p>
<div class="controls"><button id="play" class="primary">Putar pratinjau</button><button id="stop">Berhenti</button></div>
<h2>Voiceover Bahasa Indonesia</h2><p class="muted">Tambahkan rekaman narasi sendiri bila ingin suara masuk ke video. Tanpa audio, ekspor tetap bisa dilakukan dengan teks layar.</p>
<input id="audioFile" type="file" accept="audio/*"><div id="audioStatus" class="muted">Belum ada audio.</div>
<div class="controls"><button id="export" class="primary">Ekspor video</button><button id="vo">Unduh naskah VO</button><button id="spec">Unduh data adegan</button></div>
<p id="status" role="status" aria-live="polite"></p>
<p class="muted">Ekspor berlangsung kira-kira selama durasi video. MP4 dipakai jika browser mendukung codec yang sesuai; jika tidak, hasilnya WebM. Biarkan tab tetap terbuka.</p>
<h2>Urutan adegan</h2><ol id="shots"></ol>
<details><summary>Seluruh naskah voiceover</summary><textarea id="script" readonly></textarea></details>
</section></main>
<script>
const DATA = __SCENE_DATA__;
const $ = id => document.getElementById(id);
const canvas=$('screen'),ctx=canvas.getContext('2d');
const W=canvas.width,H=canvas.height,PI=Math.PI;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const palettes={sawah:['#9bcde0','#e8e6c0','#77a35b'],kampung:['#9fc9dd','#e7d6a9','#759557'],pasar:['#a9cadd','#e6d4aa','#9b8c67'],warung:['#a5cede','#ecdcb5','#8b9f67'],pelabuhan:['#93c9e1','#eee0bc','#4e9ab0'],kota:['#99bcd4','#e4d5bc','#8b9290'],studio:['#83a8bd','#d4c4a2','#768e88']};
let faces=[],projector,clock=0;
function rgb(hex,k=1){let n=parseInt(hex.slice(1),16);return 'rgb('+[n>>16,(n>>8)&255,n&255].map(v=>Math.round(clamp(v*k,0,255))).join(',')+')'}
function poly(v,c){
 let a=v[0],b=v[1],d=v[2],u=b.map((x,i)=>x-a[i]),w=d.map((x,i)=>x-a[i]);
 let n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
 let len=Math.hypot(...n)||1,light=Math.abs((n[0]*-.4+n[1]*.82+n[2]*.4)/len);
 let p=v.map(projector);faces.push({p,depth:p.reduce((s,q)=>s+q[2],0)/p.length,c:rgb(c,.58+.42*light)});
}
function box(x,y,z,a,b,c,col){
 let v=[[x-a/2,y,z-c/2],[x+a/2,y,z-c/2],[x+a/2,y+b,z-c/2],[x-a/2,y+b,z-c/2],
 [x-a/2,y,z+c/2],[x+a/2,y,z+c/2],[x+a/2,y+b,z+c/2],[x-a/2,y+b,z+c/2]];
 for(const f of [[0,1,2,3],[4,7,6,5],[0,4,5,1],[3,2,6,7],[0,3,7,4],[1,5,6,2]])poly(f.map(i=>v[i]),col);
}
function cone(x,y,z,r1,r2,h,col,n=10){
 let lo=[],hi=[];for(let i=0;i<n;i++){let a=2*PI*i/n;lo.push([x+r1*Math.cos(a),y,z+r1*Math.sin(a)]);hi.push([x+r2*Math.cos(a),y+h,z+r2*Math.sin(a)])}
 for(let i=0;i<n;i++){let j=(i+1)%n;poly([lo[i],lo[j],hi[j],hi[i]],col)}poly(hi,col);
}
function ball(x,y,z,rx,ry,rz,col){
 let rings=[];for(let j=0;j<=5;j++){let v=-PI/2+PI*j/5,r=Math.cos(v),row=[];
 for(let i=0;i<9;i++){let a=2*PI*i/9;row.push([x+rx*r*Math.cos(a),y+ry*Math.sin(v),z+rz*r*Math.sin(a)])}rings.push(row)}
 for(let j=0;j<5;j++)for(let i=0;i<9;i++){let k=(i+1)%9;poly([rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],col)}
}
function roof(x,y,z,w,d,col){
 let a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2],
 p=[x-w*.29,y+w*.23,z],q=[x+w*.29,y+w*.23,z];
 poly([a,b,q,p],col);poly([e,p,q,c],col);poly([a,p,e],col);poly([b,c,q],col);
}
function person(x,z,s,cast,t){
 let outfit=cast?.outfit||'batik',skin=({sawo:'#aa7149',hangat:'#c38e62',gelap:'#895737'})[cast?.skin]||'#aa7149';
 let top=({batik:'#28575c',kebaya:'#a8473c',caping:'#b64b35',kasual:'#33718a'})[outfit]||'#28575c';
 let bob=.025*Math.sin(t*3),y=bob*s;
 box(x-.085*s,y,z,.11*s,.48*s,.14*s,'#354b64');box(x+.085*s,y,z,.11*s,.48*s,.14*s,'#354b64');
 box(x,y+.46*s,z,.32*s,.39*s,.19*s,top);
 if(outfit==='batik')for(let i=0;i<3;i++)for(let j=0;j<2;j++)box(x+(i-1)*.09*s,y+(.53+j*.13)*s,z+.101*s,.032*s,.035*s,.012*s,'#d5a763');
 if(outfit==='kebaya')box(x,y+.4*s,z,.29*s,.13*s,.18*s,'#763f4b');
 box(x-.22*s,y+.48*s,z,.10*s,.32*s,.13*s,top);box(x+.22*s,y+.48*s,z,.10*s,.32*s,.13*s,top);
 ball(x-.22*s,y+.46*s,z,.055*s,.08*s,.055*s,skin);ball(x+.22*s,y+.46*s,z,.055*s,.08*s,.055*s,skin);
 ball(x,y+.94*s,z,.14*s,.18*s,.13*s,skin);
 if(outfit==='caping'){cone(x,y+1.04*s,z,.32*s,.025*s,.19*s,'#bd9652',16)}
 else{ball(x,y+1.055*s,z-.02*s,.14*s,.065*s,.13*s,'#322b25');if(outfit==='kebaya')ball(x,y+1.02*s,z-.14*s,.075*s,.075*s,.075*s,'#322b25')}
}
function tree(x,z,s){
 cone(x,0,z,.075*s,.052*s,.7*s,'#735037',7);
 ball(x,.88*s,z,.46*s,.5*s,.44*s,'#487c48');ball(x-.22*s,.76*s,z,.30*s,.32*s,.32*s,'#5a8d48');
}
function object(o,t,cast){
 let x=o.x,z=o.z,s=o.scale||1,c=o.color,kind=o.type;
 let m=o.motion||'none';
 if(m==='slide')x+=.7*Math.sin(t*1.8);
 if(m==='float'){} // vertical motion is reserved for abstract objects
 if(m==='pulse')s*=1+.08*Math.sin(t*3);
 let dy=m==='float'?.18*Math.sin(t*2):0;
 if(kind==='warga'||kind==='petani'){person(x,z,s,cast[o.character]||{outfit:kind==='petani'?'caping':'batik'},t);return}
 // Geometry is built in local coordinates and transformed together.
 let start=faces.length,old=projector,angle=m==='rotate'?t*.9:0;
 if(angle||dy){
  projector=v=>{let dx=v[0]-x,dz=v[2]-z;return old([x+dx*Math.cos(angle)-dz*Math.sin(angle),v[1]+dy,z+dx*Math.sin(angle)+dz*Math.cos(angle)])};
 }
 switch(kind){
 case 'pohon':tree(x,z,s);break;
 case 'padi':
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   cone(x+i*.19*s,0,z+j*.19*s,.018*s,.009*s,.48*s,'#658d36',5);
   ball(x+i*.19*s,.49*s,z+j*.19*s,.045*s,.10*s,.045*s,'#cfb64f');
  }break;
 case 'rumah':case 'warung':case 'sekolah':{
  let wide=(kind==='sekolah'?2.7:kind==='warung'?1.7:2.0)*s,deep=1.35*s;
  box(x,0,z,wide+.12*s,.12*s,deep+.12*s,'#88765c');
  box(x,.12*s,z,wide,1.12*s,deep,c||(kind==='warung'?'#a98053':'#e2c597'));
  roof(x,1.24*s,z,wide+.34*s,deep+.35*s,'#a95135');
  box(x,.13*s,z+deep/2+.01*s,.36*s,.78*s,.03*s,'#68432e');
  for(let k of [-1,1])box(x+k*wide*.32,.61*s,z+deep/2+.01*s,.28*s,.33*s,.03*s,'#527e87');
  box(x,1.24*s,z,wide*.64,.055*s,.08*s,'#93442f');
  for(let k of [-1,1])box(x+k*wide*.32,.59*s,z+deep/2+.025*s,.32*s,.025*s,.035*s,'#ad8051');
  if(kind==='warung'){
   box(x,.40*s,z+deep/2+.15*s,wide*.85,.13*s,.35*s,'#775234');
   for(let k of [-1,0,1])cone(x+k*.30*s,.55*s,z+deep/2+.15*s,.09*s,.085*s,.19*s,'#d4ae68',8);
  }
  break}
 case 'gerobak':case 'becak':
  box(x,.22*s,z,1.02*s,.40*s,.53*s,c||'#398290');
  for(let k of [-1,1])for(let j of [-1,1])ball(x+k*.37*s,.22*s,z+j*.29*s,.19*s,.19*s,.045*s,'#414342');
  if(kind==='gerobak'){for(let k of [-1,1])box(x+k*.43*s,.62*s,z,.045*s,.64*s,.045*s,'#9d7445');box(x,1.23*s,z,1.23*s,.08*s,.72*s,'#b35437')}
  else{box(x-.38*s,.61*s,z,.12*s,.40*s,.53*s,'#a84d36');box(x-.16*s,.99*s,z,.76*s,.08*s,.67*s,'#a84d36')}
  break;
 case 'perahu':
  cone(x,0,z,.34*s,.63*s,.26*s,'#77513a',8);box(x,.22*s,z,1.4*s,.12*s,.55*s,'#9d6845');
  cone(x,.31*s,z,.035*s,.025*s,1.15*s,'#785237',6);
  poly([[x,.53*s,z],[x,.31*s+1.10*s,z],[x+.68*s,.53*s,z]],'#e9d6a6');break;
 case 'jembatan':
  box(x,.44*s,z,2.3*s,.12*s,.72*s,c||'#b28b60');
  for(let k of [-1,1]){box(x+k*.83*s,0,z,.14*s,.45*s,.65*s,'#79694f');box(x,.80*s,z+k*.32*s,2.3*s,.05*s,.05*s,'#a38158');
   for(let j=-2;j<=2;j++)box(x+j*.48*s,.56*s,z+k*.32*s,.04*s,.27*s,.04*s,'#a38158')}break;
 case 'air':box(x,.015*s,z,2.5*s,.025*s,1.7*s,c||'#438aa3');break;
 case 'grafik':for(let i=0;i<4;i++)box(x+(i-1.5)*.34*s,0,z,.24*s,(.4+i*.27)*s,.34*s,c||'#418c91');break;
 case 'panah':box(x,0,z,.25*s,.68*s,.25*s,c||'#e2a64f');cone(x,.68*s,z,.35*s,.01*s,.46*s,c||'#e2a64f',4);break;
 case 'roda_gigi':cone(x,.08*s,z,.43*s,.43*s,.14*s,c||'#71949c',12);
  for(let i=0;i<12;i++){let a=2*PI*i/12;box(x+.44*s*Math.cos(a),.09*s,z+.44*s*Math.sin(a),.14*s,.13*s,.14*s,c||'#71949c')}break;
 default:box(x,0,z,.76*s,.76*s,.76*s,c||'#608b90');break;
 }
 projector=old;
}
function lines(text,max){
 let out=[],line='';for(let word of String(text||'').split(/\s+/)){if(!word)continue;let next=line?line+' '+word:word;
 if(ctx.measureText(next).width>max&&line){out.push(line);line=word}else line=next}if(line)out.push(line);return out;
}
function backdrop(environment,t){
 if(environment==='studio')return;
 const sunX=W*(.73+.015*Math.sin(t*.15)),sunY=H*.19;
 ctx.fillStyle='rgba(255,233,182,.78)';ctx.beginPath();ctx.arc(sunX,sunY,W*.055,0,2*PI);ctx.fill();
 // Layered distant ridges give the local scene a readable horizon.
 for(let layer=0;layer<3;layer++){
  ctx.beginPath();ctx.moveTo(0,H*.51);
  for(let x=0;x<=W+8;x+=8){
   let y=H*(.33+layer*.038)+H*(.024*Math.sin(x/W*9+layer*1.8)+.014*Math.cos(x/W*19+layer));
   ctx.lineTo(x,y);
  }
  ctx.lineTo(W,H*.55);ctx.closePath();
  ctx.fillStyle=(environment==='pelabuhan'?['#9fbcb8','#82aaa7','#699697']:['#a9bda1','#8da887','#789770'])[layer];ctx.fill();
 }
 ctx.fillStyle='rgba(255,255,239,.28)';
 for(let i=0;i<3;i++){let x=((i*.38+t*.002)%1.3-.12)*W,y=H*(.12+i*.045);
  ctx.beginPath();ctx.ellipse(x,y,W*.085,H*.009,0,0,2*PI);ctx.fill();}
}
function shadow(o){
 let x=o.x,z=o.z,s=o.scale,d=o.type==='rumah'||o.type==='warung'||o.type==='sekolah'?1.1:.42;
 let v=[];for(let i=0;i<16;i++){let a=2*PI*i/16;v.push([x+d*s*Math.cos(a),.018,z+d*.68*s*Math.sin(a)])}
 poly(v,'#586b48');
}
function frame(t){
 let at=0,scene=DATA.scenes[DATA.scenes.length-1],index=0;
 for(let i=0;i<DATA.scenes.length;i++){let s=DATA.scenes[i];if(t<at+s.seconds||i===DATA.scenes.length-1){scene=s;index=i;break}at+=s.seconds}
 let local=Math.max(0,t-at),pal=palettes[scene.environment]||palettes.studio;
 let grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,pal[0]);grad.addColorStop(.52,pal[1]);grad.addColorStop(1,pal[2]);ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);backdrop(scene.environment,t);
 let yaw=.48+.12*Math.sin(t*.38)+(scene.camera==='pan'?.22*Math.sin(local*.7):scene.camera==='close'?-.2:scene.camera==='wide'?.16:0),pitch=.38;
 let cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const dims={rumah:[2.4,1.9,1.8],warung:[2.1,1.7,1.7],sekolah:[3,2,1.8],
   petani:[.75,1.25,.7],warga:[.6,1.15,.5],pohon:[1,1.4,1],padi:[.8,.7,.8],
   gerobak:[1.4,1.4,.8],becak:[1.2,1.1,.8],perahu:[1.5,1.5,.8],jembatan:[2.4,1,.8],
   air:[2.5,.1,1.7],grafik:[1.6,1.3,.4],panah:[.8,1.2,.8],roda_gigi:[1,.3,1],boks:[.8,.8,.8]};
 let bounds=scene.objects.map(o=>{let d=dims[o.type],s=o.scale,pad=o.motion==='slide'?.7:0;
   return [o.x-d[0]*s/2-pad,o.x+d[0]*s/2+pad,o.z-d[2]*s/2,o.z+d[2]*s/2,d[1]*s]});
 let xmin=Math.min(...bounds.map(b=>b[0])),xmax=Math.max(...bounds.map(b=>b[1])),
     zmin=Math.min(...bounds.map(b=>b[2])),zmax=Math.max(...bounds.map(b=>b[3])),
     cx=(xmin+xmax)/2,cz=(zmin+zmax)/2,focusY=Math.max(...bounds.map(b=>b[4]))*.48;
 let distance=18+Math.max(xmax-xmin,zmax-zmin)*1.2;
 function project(v){
   let x=v[0]-cx,y=v[1]-focusY,z=v[2]-cz,u=x*cy-z*sy,d=x*sy+z*cy;
   let h=y*cp-d*sp,dep=d*cp+y*sp,f=distance/Math.max(distance*.45,distance-dep);
   return [u*f,-h*f,dep];
 }
 let corners=[];
 for(let b of bounds)for(let x of [b[0],b[1]])for(let z of [b[2],b[3]])for(let y of [0,b[4]])corners.push(project([x,y,z]));
 let u0=Math.min(...corners.map(p=>p[0])),u1=Math.max(...corners.map(p=>p[0])),
     v0=Math.min(...corners.map(p=>p[1])),v1=Math.max(...corners.map(p=>p[1]));
 let zoom=scene.camera==='wide'?.84:scene.camera==='close'?1.20:1;
 let scale=Math.min(Math.min(W*.80/Math.max(1,u1-u0),H*.47/Math.max(1,v1-v0),W*.52)*zoom,W*.94/Math.max(1,u1-u0));
 projector=v=>{let p=project(v);return [W/2+(p[0]-(u0+u1)/2)*scale,H*.53+(p[1]-(v0+v1)/2)*scale,p[2]]};
 faces=[];
 // Ground tiles and rice rows are part of the scene, not external textures.
 box(0,-.12,0,13,.12,12,pal[2]);
 if(scene.environment==='sawah')for(let j=-5;j<=5;j++)box(0,.004,j*.75,12,.008,.025,'#608747');
 const ground=faces.sort((a,b)=>a.depth-b.depth);faces=[];
 const cast=Object.fromEntries(DATA.cast.map(c=>[c.id,c]));
 for(let o of scene.objects)shadow(o);
 const shadows=faces;faces=[];
 for(let o of scene.objects)object(o,local,cast);
 faces.sort((a,b)=>a.depth-b.depth);
 for(let f of [...ground,...shadows,...faces]){ctx.beginPath();f.p.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.strokeStyle=f.c;ctx.lineWidth=.7;ctx.stroke()}
 ctx.fillStyle='rgba(19,34,37,.82)';ctx.fillRect(28,35,Math.min(W-56,310),42);
 ctx.fillStyle='#f4d1a0';ctx.font='bold 21px system-ui';ctx.fillText('FIXPROM  /  ADEGAN '+String(index+1).padStart(2,'0'),43,63);
 if(DATA.captions&&scene.caption){ctx.font='bold 34px system-ui';let ls=lines(scene.caption,W-110).slice(0,3);
 let y=H-125-ls.length*42;ctx.fillStyle='rgba(18,29,31,.82)';ctx.fillRect(30,y-16,W-60,ls.length*42+30);
 ctx.textAlign='center';ctx.fillStyle='#fff8e7';ls.forEach((l,i)=>ctx.fillText(l,W/2,y+24+i*42));ctx.textAlign='left'}
 ctx.fillStyle='rgba(20,34,38,.48)';ctx.fillRect(30,H-49,W-60,5);ctx.fillStyle='#ffc56d';ctx.fillRect(30,H-49,(W-60)*clamp(t/DATA.duration,0,1),5);
}
$('title').textContent=DATA.title;
$('script').value=DATA.scenes.map(s=>s.voiceover).join('\n');
for(const s of DATA.scenes){let li=document.createElement('li');li.textContent=s.seconds+' dtk · '+s.caption+' — '+s.voiceover;$('shots').appendChild(li)}
let audioCtx=null,buffer=null,source=null,anim=0,rec=null,streams=[],running=false,exporting=false;
function stopSource(){if(source){try{source.stop()}catch{}source.disconnect();source=null}}
function stop(){running=false;cancelAnimationFrame(anim);stopSource();if(rec&&rec.state==='recording')rec.stop()}
function save(blob,name){let a=document.createElement('a'),url=URL.createObjectURL(blob);a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function audioReady(){if(!audioCtx)audioCtx=new AudioContext();if(audioCtx.state==='suspended')await audioCtx.resume()}
$('audioFile').onchange=async e=>{if(!e.target.files[0])return;stop();try{await audioReady();buffer=await audioCtx.decodeAudioData(await e.target.files[0].arrayBuffer());
 $('audioStatus').textContent='Audio '+buffer.duration.toFixed(1)+' detik. '+(Math.abs(buffer.duration-DATA.duration)>1?'Durasi berbeda dari video; sesuaikan rekaman untuk sinkronisasi.':'Durasi mendekati video.');
 }catch(err){buffer=null;$('audioStatus').textContent='Audio tidak dapat dibaca.'}};
function playSource(dest){if(!buffer||!audioCtx)return;source=audioCtx.createBufferSource();source.buffer=buffer;
 source.connect(dest||audioCtx.destination);source.start(0,0,Math.min(buffer.duration,DATA.duration))}
function animate(done){let start=performance.now();running=true;function tick(now){if(!running)return;let t=(now-start)/1000;frame(Math.min(t,DATA.duration-.001));
 if(t>=DATA.duration){running=false;stopSource();done();return}anim=requestAnimationFrame(tick)}anim=requestAnimationFrame(tick)}
$('play').onclick=async()=>{if(exporting)return;stop();try{if(buffer){await audioReady();playSource()}$('status').textContent='Memutar…';animate(()=>{$('status').textContent='Pratinjau selesai.'})}catch{$('status').textContent='Pratinjau gagal.'}};
$('stop').onclick=()=>{if(exporting){$('status').textContent='Ekspor sedang berjalan. Tunggu sampai selesai.';return}stop();frame(0);$('status').textContent='Berhenti.'};
$('export').onclick=async()=>{
 if(exporting)return;if(!canvas.captureStream||typeof MediaRecorder==='undefined'){$('status').textContent='Browser ini tidak mendukung ekspor. Coba browser desktop terbaru.';return}
 stop();let video,combined,dest;
 try{
  if(buffer)await audioReady();
  video=canvas.captureStream(30);dest=buffer?audioCtx.createMediaStreamDestination():null;
  combined=new MediaStream([...video.getVideoTracks(),...(dest?dest.stream.getAudioTracks():[])]);
  let mp4=buffer?['video/mp4;codecs=avc1.42E01E,mp4a.40.2']:['video/mp4;codecs=avc1.42E01E','video/mp4'];
  let mime=[...mp4,'video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(v=>MediaRecorder.isTypeSupported(v));
  if(!mime)throw Error('Format tidak didukung');
  rec=new MediaRecorder(combined,{mimeType:mime,videoBitsPerSecond:5000000});let chunks=[];exporting=true;$('export').disabled=true;$('play').disabled=true;$('audioFile').disabled=true;
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  rec.onstop=()=>{combined.getTracks().forEach(t=>t.stop());video.getTracks().forEach(t=>t.stop());stopSource();exporting=false;$('export').disabled=false;$('play').disabled=false;$('audioFile').disabled=false;
   if(chunks.length){let type=rec.mimeType||mime;save(new Blob(chunks,{type}), 'fixprom-motion.'+(type.includes('mp4')?'mp4':'webm'));$('status').textContent='Ekspor selesai.'}else $('status').textContent='Ekspor gagal: tidak ada data.';rec=null};
  frame(0);rec.start();if(dest)playSource(dest);$('status').textContent='Mengekspor… jangan tutup tab.';animate(()=>{if(rec?.state==='recording')rec.stop()});
 }catch(err){if(video)video.getTracks().forEach(t=>t.stop());if(combined)combined.getTracks().forEach(t=>t.stop());stopSource();exporting=false;$('export').disabled=false;$('play').disabled=false;$('audioFile').disabled=false;$('status').textContent='Ekspor gagal: '+err.message}
};
$('vo').onclick=()=>save(new Blob([$('script').value],{type:'text/plain;charset=utf-8'}),'voiceover-indonesia.txt');
$('spec').onclick=()=>save(new Blob([JSON.stringify(DATA,null,2)],{type:'application/json'}),'motion-graphic.json');
frame(0);
</script></body></html>`;
