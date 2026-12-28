import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const framesDir = path.join(root, 'design', 'figma-import');
const outputDir = path.join(root, 'deliverables');
const outputFile = path.join(outputDir, 'komment-product-reveal.webm');
const frameNames = {
  map: '01-01A-Map-collapsed.svg',
  text: '02-01B-Map-text-preview.svg',
  voice: '03-01C-Map-voice-preview.svg',
  members: '17-15-Members-admin.svg',
  vote: '23-21-Voting-in-progress.svg',
};
const fontPath = path.join(root, 'node_modules', '@expo-google-fonts', 'poppins', '500Medium', 'Poppins_500Medium.ttf');

const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
@font-face{font-family:Poppins;src:url(data:font/ttf;base64,{{FONT}})}
*{box-sizing:border-box}body{margin:0;background:#0c0a13;color:#fff;font:15px Poppins,Arial,sans-serif;display:grid;place-items:center;min-height:100vh}
main{width:min(94vw,500px);padding:20px;text-align:center}canvas{display:block;width:100%;aspect-ratio:9/16;background:#120f20;border-radius:20px;box-shadow:0 30px 90px #0009}
button{border:0;border-radius:999px;padding:15px 25px;margin-top:16px;background:#6842db;color:white;font:600 15px Poppins,Arial;cursor:pointer}#status{margin:12px;color:#bcb3d4;font-size:13px;min-height:22px}#download{color:#9f8aff;display:none}
</style></head><body><main><canvas id="c" width="720" height="1280"></canvas><div><button id="go">Render 50-second reveal</button></div><div id="status">Komment · Figma screens · local prototype</div><a id="download" download="komment-product-reveal.webm">Download video</a></main>
<script type="module">
const W=720,H=1280, canvas=document.querySelector('#c'),ctx=canvas.getContext('2d'),statusEl=document.querySelector('#status'),button=document.querySelector('#go'),download=document.querySelector('#download');
const urls={map:'/frame/map',text:'/frame/text',voice:'/frame/voice',members:'/frame/members',vote:'/frame/vote'};
const images={};
await Promise.all(Object.entries(urls).map(async([k,url])=>{const im=new Image();im.src=url;await im.decode();images[k]=im}));
const scenes=[
 {start:0,end:5,kind:'intro',title:'Find your people\\nthrough conversation.',sub:'A topic can bring people together.'},
 {start:5,end:13,kind:'map',title:'Conversations,\\non the map.',sub:'Explore what people nearby are talking about.'},
 {start:13,end:20,kind:'preview',title:'The latest message\\nsets the scene.',sub:'Tap a comment marker to open its live preview.'},
 {start:20,end:30,kind:'chat',title:'Text. Voice. Images.',sub:'Join in, add your voice, and follow the latest messages.'},
 {start:30,end:38,kind:'join',title:'Outside 1 km?\\nAsk the admin.',sub:'A nearby conversation can review your request.'},
 {start:38,end:46,kind:'vote',title:'The group decides\\nwhat happens next.',sub:'A keep-open majority continues the conversation.'},
 {start:46,end:50,kind:'outro',title:'komment',sub:'Find the topic. Join the conversation.'},
];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
function rr(x,y,w,h,r,fill,stroke=null,lw=1){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.lineWidth=lw;ctx.strokeStyle=stroke;ctx.stroke()}}
function gradient(x,y,w,h,c1,c2,vertical=true){let g=ctx.createLinearGradient(x,y,vertical?x:y+w,vertical?y+h:y);g.addColorStop(0,c1);g.addColorStop(1,c2);return g}
function text(str,x,y,size,color='#fff',weight=500,align='left'){ctx.font=weight+' '+size+'px Poppins,Arial,sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillText(str,x,y)}
function lines(str,x,y,size,color='#fff',weight=600,align='center',gap=1.2){str.split('\\n').forEach((s,i)=>text(s,x,y+i*size*gap,size,color,weight,align))}
function wrap(str,x,y,max,size,color='#fff',weight=400,gap=1.5){ctx.font=weight+' '+size+'px Poppins,Arial';let words=str.split(' '),line='',row=0;for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>max&&line){text(line,x,y+row*size*gap,size,color,weight);row++;line=word}else line=test}if(line)text(line,x,y+row*size*gap,size,color,weight);return row+1}
function base(t,accent='#6842db'){
  ctx.fillStyle=gradient(0,0,W,H,'#0e0b18','#17122a');ctx.fillRect(0,0,W,H);
  const glow=ctx.createRadialGradient(W*.5,H*.32,4,W*.5,H*.32,620);glow.addColorStop(0,accent+'42');glow.addColorStop(1,'#10101b00');ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
  ctx.globalAlpha=.11;ctx.strokeStyle='#b3a4e8';ctx.lineWidth=1;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(-100,180+i*160);ctx.bezierCurveTo(120,80+i*150,450,360+i*80,820,180+i*170);ctx.stroke()}ctx.globalAlpha=1;
  for(let i=0;i<85;i++){const x=(i*197)%W,y=(i*317)%H;ctx.fillStyle='#ffffff12';ctx.fillRect(x,y,2,2)}
}
function brand(y=92){rr(38,y-42,220,68,34,'#211a37');ctx.fillStyle='#6842db';ctx.beginPath();ctx.arc(75,y-8,18,0,7);ctx.fill();ctx.fillStyle='#ff64b3';ctx.beginPath();ctx.arc(92,y+2,10,0,7);ctx.fill();text('komment',115,y+5,30,'#fff',600);rr(508,y-31,175,42,22,'#211a37');ctx.fillStyle='#19d3c5';ctx.beginPath();ctx.arc(530,y-10,6,0,7);ctx.fill();text('UNILAG · Akoka',545,y-5,15,'#eee9ff',500)}
function roadMap(yTop=160,yBottom=1060){ctx.save();ctx.beginPath();ctx.rect(0,yTop,W,yBottom-yTop);ctx.clip();ctx.strokeStyle='#28243b';ctx.lineWidth=22;let paths=[[[-100,380],[90,340],[210,240],[380,250],[780,100]],[[80,1200],[140,890],[270,700],[300,430],[480,150]],[[600,1200],[540,970],[590,700],[520,450],[680,180]],[[-100,700],[120,650],[300,760],[500,720],[800,800]]];for(const p of paths){ctx.beginPath();ctx.moveTo(...p[0]);for(let i=1;i<p.length;i++)ctx.lineTo(...p[i]);ctx.stroke();ctx.strokeStyle='#36314c';ctx.lineWidth=2;ctx.strokeStyle='#47415f';ctx.lineWidth=2;ctx.setLineDash([12,16]);ctx.stroke();ctx.setLineDash([]);ctx.strokeStyle='#28243b';ctx.lineWidth=22}ctx.fillStyle='#b5aecb';ctx.globalAlpha=.65;text('UNIVERSITY ROAD',90,365,12,'#b9b1cb',500);text('AKOKA',520,850,13,'#b9b1cb',500);ctx.restore()}
function marker(x,y,label='•••',scale=1){ctx.save();ctx.shadowColor='#9b69ff';ctx.shadowBlur=30;rr(x-29*scale,y-23*scale,58*scale,46*scale,16*scale,'#6842db','#fff',3);ctx.shadowBlur=0;text(label,x,y+7*scale,17*scale,'#fff',600,'center');ctx.fillStyle='#6842db';ctx.beginPath();ctx.moveTo(x-7*scale,y+20*scale);ctx.lineTo(x,y+31*scale);ctx.lineTo(x+7*scale,y+20*scale);ctx.fill();ctx.restore()}
function topTag(label){rr(40,135,270,48,24,'#211a37');ctx.fillStyle='#19d3c5';ctx.beginPath();ctx.arc(64,159,6,0,7);ctx.fill();text(label,82,165,17,'#e7e1f5',500)}
function caption(title,sub,y=1030){ctx.save();ctx.shadowColor='#000';ctx.shadowBlur=24;lines(title,W/2,y,48,'#fff',600,'center',1.18);ctx.shadowBlur=0;wrap(sub,W/2,y+linesCount(title)*56+20,600,22,'#d5cee5',400,1.45);ctx.restore()}
function linesCount(s){return s.split('\\n').length}
function phoneFrame(img,x,y,w,h,scale=1){ctx.save();ctx.shadowColor='#000b';ctx.shadowBlur=34;rr(x,y,w,h,48,'#08070c','#50466a',2);ctx.shadowBlur=0;const pad=10;ctx.beginPath();ctx.roundRect(x+pad,y+pad,w-pad*2,h-pad*2,38);ctx.clip();const iw=img.width,ih=img.height,ar=iw/ih,innerW=w-pad*2,innerH=h-pad*2;let dw=innerW,dh=dw/ar;if(dh>innerH){dh=innerH;dw=dh*ar}ctx.drawImage(img,x+(w-dw)/2,y+(h-dh)/2,dw,dh);ctx.restore()}
function mapScene(local,preview=false){base(local,'#4e36b7');brand(88);topTag(preview?'LIVE CONVERSATION PREVIEW':'NEARBY · 1 KM');roadMap(210,1080);let pulse=.5+.5*Math.sin(local*3);ctx.strokeStyle='#ff70b8';ctx.globalAlpha=.35+.2*pulse;ctx.lineWidth=3;ctx.beginPath();ctx.arc(362,620,185+8*pulse,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle='#6842db';ctx.beginPath();ctx.arc(362,620,13,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();marker(175,440);marker(525,530,'♪');marker(250,850);marker(510,900);phoneFrame(preview?images.voice:images.map,418,220,252,545);if(preview){const p=ease(local/1.4);ctx.save();ctx.globalAlpha=p;rr(420,800,250,100,22,'#211a37','#51436e',2);text('Latest message',442,835,14,'#a89dbf',500);wrap('A voice note from campus life',442,869,210,15,'#fff',500,1.3);ctx.restore()}}
function chatScene(local){base(local,'#6b42dc');brand(88);rr(52,160,616,810,40,'#181329','#51466b',2);rr(52,160,616,92,40,'#211a37');text('‹',83,220,45,'#eee8ff',400);text('Happy holidays',130,203,23,'#fff',600);text('3 members · UNILAG',130,228,13,'#bdb3d0',400);ctx.save();ctx.beginPath();ctx.rect(60,262,600,640);ctx.clip();const shift=ease(local/9)*75;let items=[{y:310,own:false,txt:'Anyone around for a study break?'},{y:420,own:true,txt:'I’m near the library. What topic?'},{y:540,own:false,txt:'Let’s talk campus life.'},{y:655,own:true,txt:'I’m in. See you there.'}];items.forEach((m,i)=>{let y=m.y-shift;rr(m.own?280:102,y,m.own?348:350,68,26,m.own?'#6842db':'#2a2340');text(m.txt,m.own?302:125,y+32,17,'#fff',500);text(m.own?'1:24 PM':'1:23 PM',m.own?610:120,y+55,12,'#c7bfd8',400,m.own?'right':'left');if(!m.own){ctx.fillStyle=i%2?'#ff70b8':'#a087ff';ctx.beginPath();ctx.arc(76,y+31,17,0,7);ctx.fill();text(String(i+1),76,y+36,12,'#fff',600,'center')}});rr(285,800-shift,343,80,24,'#2a2340');ctx.fillStyle='#9a7cf7';ctx.beginPath();ctx.arc(320,839-shift,22,0,7);ctx.fill();text('▶',320,846-shift,16,'#fff',600,'center');for(let i=0;i<23;i++){let bh=10+(i%5)*7;rr(355+i*10,839-shift-bh/2,4,bh,2,'#c0aaff')}ctx.restore();rr(84,904,552,52,25,'#251d3b');text('Message anonymously',110,936,15,'#958ba9',400);text('Send',600,936,15,'#bd9eff',600,'right')}
function joinScene(local){base(local,'#19d3c5');brand(88);topTag('1 KM INTERNET RADIUS');roadMap(210,1030);ctx.strokeStyle='#6842db';ctx.lineWidth=4;ctx.setLineDash([10,10]);ctx.beginPath();ctx.arc(300,560,190,0,7);ctx.stroke();ctx.setLineDash([]);marker(300,560,'•••');ctx.fillStyle='#ff70b8';ctx.beginPath();ctx.arc(570,735,13,0,7);ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.stroke();phoneFrame(images.members,438,245,225,490);rr(60,790,600,210,32,'#241c3b','#594975',2);text('Join request received',92,840,23,'#fff',600);text('New participant · demo account',92,877,16,'#bdb4d1',400);text('Approx. 1.4 km away',92,911,16,'#bdb4d1',400);rr(92,938,245,45,24,'#6842db');text('Allow to join',214,967,15,'#fff',600,'center');rr(352,938,270,45,24,'#302744');text('Admin review',487,967,15,'#e3dcef',500,'center')}
function voteScene(local){base(local,'#8d64ed');brand(88);rr(58,156,604,793,42,'#171329','#4a4064',2);rr(58,156,604,95,42,'#211a37');text('‹',88,217,42,'#fff',400);text('No buses anymore',140,199,21,'#fff',600);text('4 members',140,226,13,'#bdb4d0',400);phoneFrame(images.vote,420,270,220,475);rr(84,274,552,140,24,'#302440','#604d70',2);text('Conversation scheduled to close',110,312,17,'#fff',600);text('10-minute window · deadline 12:30',110,341,14,'#c6bdd4',400);rr(110,365,490,6,3,'#514464');rr(110,365,490*(1-clamp(local/8)),6,3,'#ff70b8');const voteProgress=ease(local/4);rr(84,438,552,234,26,'#241c39');text('Vote to keep this conversation open?',110,481,18,'#fff',600);text('Keep open',110,531,14,'#d7d0e5',500);rr(225,515,350,12,6,'#392f4f');rr(225,515,350*voteProgress*.68,12,6,'#a986ff');text('2',595,531,15,'#fff',600,'right');text('Delete',110,573,14,'#d7d0e5',500);rr(225,557,350,12,6,'#392f4f');rr(225,557,350*(1-voteProgress*.68),12,6,'#ff70b8');text('1',595,573,15,'#fff',600,'right');rr(108,608,240,44,22,'#6842db');text('Keep open',228,636,14,'#fff',600,'center');rr(366,608,240,44,22,'#332944');text('Delete',486,636,14,'#eee8f5',500,'center');for(let i=0;i<3;i++){rr(84,706+i*64,552,48,18,'#211a34');ctx.fillStyle=i===0?'#ff70b8':'#a58af4';ctx.beginPath();ctx.arc(112,730+i*64,13,0,7);ctx.fill();text(['User 2','User 3','You'][i],140,736+i*64,15,'#ddd7e8',500);text(i===0?'Keep open':i===1?'Delete':'Keep open',590,736+i*64,14,'#c7bdd8',400,'right')}text('Prototype vote · majority decides',360,912,14,'#b4a8c8',500,'center')}
function intro(local){base(local,'#6842db');const p=ease(local/1.2);ctx.save();ctx.translate(0,(1-p)*80);ctx.globalAlpha=p;ctx.fillStyle='#6842db';ctx.beginPath();ctx.arc(290,440,82,0,7);ctx.fill();ctx.fillStyle='#ff70b8';ctx.beginPath();ctx.arc(365,485,46,0,7);ctx.fill();text('komment',W/2,630,78,'#fff',600,'center');lines('Find your people\\nthrough conversation.',W/2,785,42,'#e5def3',500,'center',1.28);text('A topic can bring people together.',W/2,930,20,'#bcb2d1',400,'center');ctx.restore()}
function outro(local){base(local,'#6842db');brand(100);for(let i=0;i<7;i++){const a=(i/7)*Math.PI*2+local*.3;marker(360+Math.cos(a)*210,555+Math.sin(a)*180,'•••',.72)}const p=ease(local/1);text('komment',360,835,64,'#fff',600,'center');text('Find the topic. Join the conversation.',360,900,22,'#ddd5ed',500,'center');rr(160,1000,400,58,29,'#6842db');text('ANDROID · UNILAG PROTOTYPE',360,1037,15,'#fff',600,'center');text('1 km internet radius · 10 m Bluetooth planned',360,1112,13,'#aca2c2',400,'center')}
function drawScene(s,local){if(s.kind==='intro')intro(local);if(s.kind==='map')mapScene(local);if(s.kind==='preview'){mapScene(local,true)}if(s.kind==='chat')chatScene(local);if(s.kind==='join')joinScene(local);if(s.kind==='vote')voteScene(local);if(s.kind==='outro')outro(local);if(s.kind!=='intro'&&s.kind!=='outro'){ctx.save();let a=clamp(Math.min(local/0.45,(s.end-s.start-local)/0.4));ctx.globalAlpha=a;let rows=s.title.split('\\n').length;lines(s.title,W/2,1070,42,'#fff',600,'center',1.17);wrap(s.sub,W/2,1070+rows*50+12,580,18,'#d5cce5',400,1.45);ctx.restore()}}
let running=false;
async function render(){if(running)return;running=true;button.disabled=true;button.textContent='Rendering…';statusEl.textContent='Drawing screen motion and encoding 50 seconds of video…';const stream=canvas.captureStream(30);const mime=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));const recorder=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2500000});window.currentRecorder=recorder;window.currentStream=stream;const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder.onstop=async()=>{try{const blob=new Blob(chunks,{type:'video/webm'});window.renderedBlob=blob;statusEl.textContent='Video encoded · ready to save';button.disabled=false;button.textContent='Render again';if(location.protocol==='file:'&&window.showSaveFilePicker){download.href='#save';download.textContent='Save video to project';download.onclick=async e=>{e.preventDefault();try{const handle=await window.showSaveFilePicker({suggestedName:'komment-product-reveal.webm',types:[{description:'WebM video',accept:{'video/webm':['.webm']}}]});const writable=await handle.createWritable();await writable.write(window.renderedBlob);await writable.close();statusEl.textContent='Saved · 50 seconds · 720 × 1280';}catch(err){statusEl.textContent=err.name==='AbortError'?'Save canceled.':'Could not save: '+err.message}};}else{download.href=URL.createObjectURL(blob);download.textContent='Download WebM video';}download.style.display='inline-block';}catch(e){statusEl.textContent='Could not encode: '+e.message}button.disabled=false;button.textContent='Render again';running=false};;const start=performance.now();function tick(now){const t=Math.min(50,(now-start)/1000);let s=scenes.find(v=>t>=v.start&&t<v.end)||scenes[scenes.length-1];drawScene(s,Math.max(0,t-s.start));statusEl.textContent='Rendering '+Math.min(50,Math.floor(t))+' / 50 seconds';if(t<50)requestAnimationFrame(tick);else{statusEl.textContent='Finalizing video…';setTimeout(()=>{try{statusEl.textContent='Stopping recorder · '+recorder.state;if(recorder.state==='recording'){recorder.requestData();recorder.stop()}stream.getTracks().forEach(track=>track.stop())}catch(err){statusEl.textContent='Stop error: '+err.message}},250)}}requestAnimationFrame(tick)}
button.addEventListener('click',render);
</script></body></html>`;

function mime(file) { return file.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream'; }
const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    const font = fs.existsSync(fontPath) ? fs.readFileSync(fontPath).toString('base64') : '';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(html.replace('{{FONT}}', font));
    return;
  }
  if (req.method === 'GET' && req.url?.startsWith('/frame/')) {
    const key = req.url.slice('/frame/'.length);
    const file = frameNames[key];
    if (!file) { res.writeHead(404); res.end('Missing frame'); return; }
    res.writeHead(200, { 'Content-Type': mime(file), 'Cache-Control': 'no-store' });
    fs.createReadStream(path.join(framesDir, file)).pipe(res);
    return;
  }
  if (req.method === 'POST' && req.url === '/save') {
    fs.mkdirSync(outputDir, { recursive: true });
    const temp = outputFile + '.partial';
    const out = fs.createWriteStream(temp);
    let bytes = 0;
    req.on('data', chunk => { bytes += chunk.length; });
    req.pipe(out);
    out.on('finish', () => {
      fs.renameSync(temp, outputFile);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ size: (bytes / 1024 / 1024).toFixed(1), file: outputFile }));
      console.log(`Saved ${outputFile} (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
    });
  } else { res.writeHead(404); res.end('Not found'); }
});
if (process.argv.includes('--standalone')) {
  fs.mkdirSync(outputDir, { recursive: true });
  const dataUrls = Object.fromEntries(Object.entries(frameNames).map(([key, file]) => [key, `data:image/svg+xml;base64,${fs.readFileSync(path.join(framesDir, file)).toString('base64')}`]));
  const standaloneHtml = html.replace("const urls={map:'/frame/map',text:'/frame/text',voice:'/frame/voice',members:'/frame/members',vote:'/frame/vote'};", `const urls=${JSON.stringify(dataUrls)};`);
  const htmlFile = path.join(outputDir, 'render-komment-product-reveal.html');
  fs.writeFileSync(htmlFile, standaloneHtml.replace('{{FONT}}', fs.existsSync(fontPath) ? fs.readFileSync(fontPath).toString('base64') : ''), 'utf8');
  console.log(`Standalone renderer written to ${htmlFile}`);
} else {
  server.listen(3217, '127.0.0.1', () => console.log('Komment reveal renderer: http://127.0.0.1:3217'));
}
