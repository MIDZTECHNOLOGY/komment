import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from '../deliverables/.video-tools/node_modules/sharp/lib/index.js';
import ffmpegPath from '../deliverables/.video-tools/node_modules/ffmpeg-static/index.js';

const root = path.resolve(import.meta.dirname, '..');
const frames = path.join(root, 'deliverables', 'reveal-frames');
const out = path.join(root, 'deliverables');
fs.mkdirSync(frames, { recursive: true });
const figma = path.join(root, 'design', 'figma-import');
const frameFiles = [
  '01-01A-Map-collapsed.svg',
  '02-01B-Map-text-preview.svg',
  '03-01C-Map-voice-preview.svg',
  '17-15-Members-admin.svg',
  '23-21-Voting-in-progress.svg',
];
const screen = Object.fromEntries(frameFiles.map((name, i) => [i, fs.readFileSync(path.join(figma, name)).toString('base64')]));
const C = { bg:'#100d19', panel:'#211a35', panel2:'#2b2242', purple:'#6842db', pink:'#ff70b8', aqua:'#19d3c5', white:'#fbfaff', muted:'#bcb3ce' };
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const tx=(s,x,y,size=30,color=C.white,weight=500,anchor='start')=>`<text x="${x}" y="${y}" font-family="Poppins,Arial,sans-serif" font-size="${size}" font-weight="${weight}" fill="${color}" text-anchor="${anchor}">${esc(s)}</text>`;
const rect=(x,y,w,h,r,fill,stroke='none',sw=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
function brand(){return `<g>${rect(54,55,242,74,37,C.panel)}<circle cx="98" cy="92" r="20" fill="${C.purple}"/><circle cx="119" cy="105" r="12" fill="${C.pink}"/>${tx('komment',145,103,34,C.white,600)}${rect(754,67,270,48,24,C.panel)}<circle cx="782" cy="91" r="7" fill="${C.aqua}"/>${tx('UNILAG · Akoka',802,99,19,C.white,500)}</g>`}
function wrapper(inner){return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#100d19"/><stop offset="1" stop-color="#1b1430"/></linearGradient><radialGradient id="glow"><stop stop-color="#6842db" stop-opacity=".35"/><stop offset="1" stop-color="#6842db" stop-opacity="0"/></radialGradient><filter id="shadow"><feGaussianBlur stdDeviation="28"/></filter></defs><rect width="1080" height="1920" fill="url(#bg)"/><ellipse cx="540" cy="720" rx="520" ry="700" fill="url(#glow)"/>${brand()}${inner}</svg>`}
function phone(index,x=620,y=250,w=360,h=780){const img=`data:image/svg+xml;base64,${screen[index]}`;return `${rect(x-12,y-12,w+24,h+24,54,'#08070c','#574b70',3)}<image href="${img}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid meet"/>`}
function roadLines(){let p='';const paths=[[-70,620,180,570,350,390,580,420,1130,200],[80,1300,230,950,370,730,400,390,590,100],[940,1400,810,1100,900,780,800,570,1010,210],[-40,900,220,850,480,1000,750,920,1110,1010]];for(const a of paths){p+=`<path d="M${a[0]} ${a[1]} C${a[2]} ${a[3]} ${a[4]} ${a[5]} ${a[6]} ${a[7]} S${a[8]} ${a[9]} 1120 ${a[9]+180}" fill="none" stroke="#39334e" stroke-width="24"/><path d="M${a[0]} ${a[1]} C${a[2]} ${a[3]} ${a[4]} ${a[5]} ${a[6]} ${a[7]} S${a[8]} ${a[9]} 1120 ${a[9]+180}" fill="none" stroke="#605876" stroke-width="2" stroke-dasharray="10 16"/>`}return p}
function comment(x,y,label='•••'){return `${rect(x-40,y-32,80,62,20,C.purple,C.white,4)}<path d="M${x-10} ${y+27} L${x} ${y+45} L${x+10} ${y+27}" fill="${C.purple}" stroke="${C.white}" stroke-width="3"/>${tx(label,x,y+9,20,C.white,700,'middle')}`}
const scenes=[
 {seconds:5, title:'A topic can bring people together.', kind:'intro', screen:null},
 {seconds:8, title:'Find conversations around you.', kind:'map', screen:0},
 {seconds:7, title:'The preview keeps you up to date.', kind:'preview', screen:1},
 {seconds:10,title:'Text · voice · images.',kind:'chat',screen:2},
 {seconds:8,title:'Outside 1 km? Ask the admin.',kind:'join',screen:3},
 {seconds:8,title:'The group can vote to keep it going.',kind:'vote',screen:4},
 {seconds:6.4,title:'komment — Join the conversation.',kind:'outro',screen:null},
];
function art(s,i){let visual='';if(s.kind==='intro')visual=`${tx('Conversation starts',540,440,54,C.muted,400,'middle')}${tx('with what matters.',540,520,62,C.white,600,'middle')}${comment(400,740,'•')}<circle cx="540" cy="680" r="210" fill="none" stroke="${C.pink}" stroke-opacity=".2" stroke-width="3"/>${comment(680,740,'•••')}${comment(540,950,'♪')}`;
else if(s.kind==='map')visual=`<g opacity=".85">${roadLines()}</g><circle cx="540" cy="740" r="250" fill="${C.purple}" fill-opacity=".07" stroke="${C.pink}" stroke-width="4" stroke-dasharray="12 12"/><circle cx="540" cy="740" r="18" fill="${C.purple}" stroke="${C.white}" stroke-width="5"/>${comment(360,540)}${comment(710,500,'♪')}${comment(750,910)}${rect(390,1015,300,58,28,C.panel)}${tx('Nearby · 1 km',540,1054,25,C.white,600,'middle')}${phone(0,670,225,320,690)}`;
else if(s.kind==='preview')visual=`<g opacity=".35">${roadLines()}</g>${comment(345,570)}${rect(420,660,500,300,34,C.panel,C.purple,2)}${tx('LIVE CONVERSATION',465,720,20,C.aqua,600)}${tx('Campus life',465,785,34,C.white,600)}${tx('“Anyone around for a study break?”',465,845,24,C.muted,400)}${tx('Latest message · just now',465,905,19,C.muted,400)}${phone(1,680,270,300,650)}`;
else if(s.kind==='chat')visual=`${phone(2,110,250,380,820)}${rect(550,335,430,85,28,C.panel2)}${tx('Other participants',585,390,25,C.muted,500)}${rect(640,450,340,90,28,C.purple)}${tx('I’m nearby. What’s the topic?',670,505,21,C.white,500)}${rect(550,570,430,230,30,C.panel2)}${rect(575,600,380,130,18,'#3f3852')}${tx('Image preview',765,775,18,C.muted,400,'middle')}${rect(550,850,430,116,30,C.panel2)}${tx('▶',590,921,26,C.pink,600)}${Array.from({length:24},(_,j)=>`<rect x="${630+j*12}" y="${900-(j%6)*6}" width="5" height="${34+(j%6)*12}" rx="3" fill="${j<14?C.pink:'#71658c'}"/>`).join('')}${tx('0:04',630,945,15,C.muted,400)}`;
else if(s.kind==='join')visual=`<g opacity=".55">${roadLines()}</g><circle cx="355" cy="650" r="175" fill="${C.purple}" fill-opacity=".09" stroke="${C.pink}" stroke-width="3" stroke-dasharray="10 10"/>${comment(355,650)}<circle cx="850" cy="880" r="16" fill="${C.pink}" stroke="${C.white}" stroke-width="5"/>${phone(3,680,250,320,700)}${rect(110,780,530,260,34,C.panel,C.purple,2)}${tx('Someone wants to join',145,840,26,C.white,600)}${tx('Demo age · 21',145,895,20,C.muted,400)}${tx('About 1.4 km away',145,935,20,C.muted,400)}${rect(145,970,230,48,24,C.purple)}${tx('Allow',260,1003,18,C.white,600,'middle')}${rect(395,970,210,48,24,C.panel2)}${tx('Decline',500,1003,18,C.muted,500,'middle')}`;
else if(s.kind==='vote')visual=`${phone(4,650,245,325,700)}${rect(105,300,470,150,30,C.panel,C.pink,2)}${tx('Scheduled to close',140,355,25,C.white,600)}${tx('10 minute window',140,402,20,C.muted,400)}${rect(105,495,470,350,30,C.panel)}${tx('Keep this conversation open?',140,560,23,C.white,600)}${tx('Keep open',140,630,20,C.muted,500)}${rect(280,612,230,14,7,'#443758')}${rect(280,612,155,14,7,'#a58aff')}${tx('2',535,630,18,C.white,600,'end')}${tx('Delete',140,685,20,C.muted,500)}${rect(280,667,230,14,7,'#443758')}${rect(280,667,90,14,7,C.pink)}${tx('1',535,685,18,C.white,600,'end')}${rect(140,740,190,56,28,C.purple)}${tx('Keep open',235,777,18,C.white,600,'middle')}${rect(350,740,190,56,28,C.panel2)}${tx('Delete',445,777,18,C.white,500,'middle')}`;
else visual=`<circle cx="540" cy="640" r="70" fill="${C.purple}"/><circle cx="605" cy="700" r="38" fill="${C.pink}"/>${[0,1,2,3,4,5].map(i=>comment(250+i*116,850+(i%2)*100)).join('')}${tx('komment',540,530,84,C.white,700,'middle')}${tx('Find the topic. Join the conversation.',540,1080,29,C.muted,500,'middle')}${rect(350,1160,380,58,29,C.panel)}${tx('Android prototype · UNILAG',540,1196,17,C.aqua,500,'middle')}${tx('10 m Bluetooth planned',540,1260,17,C.muted,400,'middle')}`;
 const header=`<g>${brand()}${s.kind!=='intro'&&s.kind!=='outro'?`${rect(60,180,278,52,26,C.panel)}<circle cx="88" cy="206" r="7" fill="${C.aqua}"/>${tx(s.kind==='map'?'NEARBY · 1 KM':s.kind==='vote'?'GROUP DECISION':'LIVE ON CAMPUS',110,213,18,C.white,500)}`:''}</g>`;
 const lower=`<g>${rect(50,1515,980,260,40,'#161123','#352b4e',2)}<rect x="50" y="1515" width="8" height="260" rx="4" fill="${i%2?C.pink:C.aqua}"/>${tx('KOMMENT',95,1585,18,C.aqua,600)}${tx(s.title,95,1668,35,C.white,600)}${tx('Prototype reveal · UNILAG campus',95,1725,20,C.muted,400)}<path d="M920 1594h55" stroke="${C.purple}" stroke-width="4" stroke-linecap="round"/><circle cx="975" cy="1594" r="10" fill="${C.pink}"/></g>`;
 return wrapper(header+visual+lower);
}

for(let i=0;i<scenes.length;i++) await sharp(Buffer.from(art(scenes[i],i))).png().toFile(path.join(frames,`scene-${String(i+1).padStart(2,'0')}.png`));
const voicePath=path.join(out,'komment-voiceover.wav');
const psPath=path.join(out,'generate-voiceover.ps1');
const ssml=`<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US"><voice name="Microsoft Zira Desktop"><prosody rate="-8%">What if joining a conversation started with the topic, not who you already know?<break time="400ms"/>Komment brings live conversations onto the map, so you can discover what people nearby are talking about.<break time="400ms"/>Tap a comment to see the latest message. A voice note preview lets you listen in.<break time="350ms"/>Join the topic with text, voice notes, or images. Your own messages stay on the right, and the conversation stays up to date.<break time="400ms"/>Beyond one kilometre, send a join request for the conversation admin to review.<break time="350ms"/>If an admin schedules a conversation to close, participants can vote to keep it open. A majority keeps the conversation going for another day.<break time="400ms"/>Komment. Find the topic. Join the conversation.</prosody></voice></speak>`;
fs.writeFileSync(psPath,`Add-Type -AssemblyName System.Speech\n$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer\n$synth.Rate = -1\n$synth.Volume = 90\n$synth.SetOutputToWaveFile('${voicePath.replaceAll("'","''")}')\n$synth.SpeakSsml(@'\n${ssml}\n'@)\n$synth.Dispose()\n`,'utf8');
const speak=spawnSync('powershell.exe',['-NoProfile','-ExecutionPolicy','Bypass','-File',psPath],{encoding:'utf8'});if(speak.status!==0)throw new Error(speak.stderr||speak.stdout||'Speech synthesis failed');
const ff=(args)=>{const p=spawnSync(ffmpegPath,args,{encoding:'utf8',maxBuffer:20*1024*1024});if(p.status!==0)throw new Error((p.stderr||p.stdout).slice(-5000));};
const stillArgs=[];for(const s of scenes)stillArgs.push('-loop','1','-framerate','30','-t',String(s.seconds),'-i',path.join(frames,`scene-${String(scenes.indexOf(s)+1).padStart(2,'0')}.png`));
const duration=scenes.reduce((n,s)=>n+s.seconds,0);const offsets=[];let elapsed=scenes[0].seconds;for(let i=1;i<scenes.length;i++){offsets.push(elapsed-.4);elapsed+=scenes[i].seconds-.4}
let video='[0:v]fps=30,format=yuv420p[v0]';for(let i=1;i<scenes.length;i++)video+=`;[${i}:v]fps=30,format=yuv420p[v${i}];[v${i-1}][v${i}]xfade=transition=fade:duration=0.4:offset=${offsets[i-1].toFixed(2)}[v${i}]`;
const audioInput=scenes.length;const cueDelays=[0,5,13,20,30,38,46].map(n=>`${n*1000}|${n*1000}`).join('|');
const cueFilters=[];const cueInputs=[];for(let i=0;i<7;i++){const ms=[0,5000,13000,20000,30000,38000,46000][i];cueFilters.push(`sine=frequency=${700+i*35}:sample_rate=48000:duration=0.32,volume='if(lt(t,0.04),t/0.04,if(gt(t,0.25),(0.32-t)/0.07,0.55))',adelay=${ms}|${ms}[cue${i}]`);cueInputs.push(`[cue${i}]`)}
const audio=`[${audioInput}:a]highpass=f=90,lowpass=f=11000,volume=1.15,apad=whole_dur=50[voice];${cueFilters.join(';')};${cueInputs.join('')}amix=inputs=7:duration=longest,volume=0.55[cue];[voice][cue]amix=inputs=2:duration=longest:dropout_transition=0,atrim=duration=50,alimiter=limit=0.9[a]`;
const outMp4=path.join(out,'komment-product-reveal.mp4');
ff([...stillArgs,'-i',voicePath,'-filter_complex',`${video};${audio}`,'-map',`[v${scenes.length-1}]`,'-map','[a]','-t','50','-r','30','-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',outMp4]);
console.log(`Rendered ${outMp4}`);
