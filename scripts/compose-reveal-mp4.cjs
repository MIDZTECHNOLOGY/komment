const { spawnSync } = require('node:child_process');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const ffmpeg = path.join(root, 'deliverables', '.video-tools', 'node_modules', 'ffmpeg-static', 'ffmpeg.exe');
const voice = path.join(root, 'deliverables', 'komment-voiceover.wav');
const output = path.join(root, 'deliverables', 'komment-product-reveal.mp4');
const filter = [];
const font = "'C\\:/Windows/Fonts/arial.ttf'";
const box = (x,y,w,h,color,enable,thick='fill') => `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${color}:t=${thick}:enable='${enable}'`;
const txt = (value,x,y,size,color,enable,extra='') => `drawtext=fontfile=${font}:text='${value}':x=${x}:y=${y}:fontsize=${size}:fontcolor=${color}:${extra}enable='${enable}'`;
const add=(...items)=>filter.push(...items);
const scene=(start,end)=>`gte(t\\,${start})*lt(t\\,${end})`;

// Persistent brand frame.
add(box(42,48,330,86,'0x211a35','1'),box(84,69,38,38,'0x6842db','1'),box(108,92,24,24,'0xff70b8','1'),txt('komment',150,110,36,'white','1','fontcolor=white:'));
add(box(748,65,285,50,'0x211a35','1'),txt('UNILAG  AKOKA',778,99,21,'0xeee9ff','1'));
add(txt('ANDROID PROTOTYPE  |  CAMPUS DEMO',540,1850,17,'0x9d93b4','1','x=(w-text_w)/2:'));

// 0–5: title / hook.
add(txt('What if conversation',540,575,52,'0xbcb3ce',scene(0,5),'x=(w-text_w)/2:'));
add(txt('started with a topic?',540,660,62,'white',scene(0,5),'x=(w-text_w)/2:'));
add(box(288,780,95,80,'0x6842db',scene(0,5)),box(340,830,50,42,'0xff70b8',scene(0,5)));
add(txt('No follows. No introductions.',540,1010,24,'0xe3dcf2',scene(0,5),'x=(w-text_w)/2:'));

// 5–13: dark campus map with a growing 1 km ring and conversation pins.
add(box(0,210,1080,1290,'0x151126',scene(5,13)));
add(box(20,405,1040,24,'0x302941',scene(5,13)),box(98,705,800,20,'0x302941',scene(5,13)),box(218,245,20,980,'0x302941',scene(5,13)),box(770,248,18,1070,'0x302941',scene(5,13)));
add(txt('UNIVERSITY ROAD',60,390,17,'0xaaa1bc',scene(5,13)),txt('AKOKA',790,680,17,'0xaaa1bc',scene(5,13)));
add(txt('O',540,910,450,'0xff70b8',scene(5,13),'x=(w-text_w)/2:y=470:fontcolor=0xff70b8:'));
add(box(505,710,70,70,'0x6842db',scene(5,13)),txt('...',516,758,31,'white',scene(5,13)));
add(box('240+24*sin(t*2)',420,68,56,'0x6842db',scene(5,13)),txt('...',"240+24*sin(t*2)+8",457,20,'white',scene(5,13)),box(760,630,72,56,'0x6842db',scene(5,13)),txt('...',779,668,20,'white',scene(5,13)),box(358,1060,72,56,'0x6842db',scene(5,13)),txt('...',378,1098,20,'white',scene(5,13)));
add(txt('NEARBY  ·  1 KM',540,1230,32,'white',scene(5,13),'x=(w-text_w)/2:'));
add(txt('Find conversations around you',540,1580,40,'white',scene(5,13),'x=(w-text_w)/2:'));

// 13–20: map pin opens latest conversation preview.
add(box(0,210,1080,1290,'0x151126',scene(13,20)));
add(box(28,440,1020,20,'0x302941',scene(13,20)),box(160,650,790,22,'0x302941',scene(13,20)),box(240,255,18,1010,'0x302941',scene(13,20)));
add(box(330,515,78,60,'0x6842db',scene(13,20)),txt('•••',344,557,25,'white',scene(13,20)));
add(box(105,655,870,430,'0x211a35',scene(13,20)),txt('LIVE CONVERSATION',150,720,20,'0x19d3c5',scene(13,20)),txt('Campus life',150,785,38,'white',scene(13,20)),txt('Anyone around for a study break?',150,860,25,'0xe0daee',scene(13,20)),txt('Latest message · just now',150,935,19,'0xbcb3ce',scene(13,20)));
add(txt('The preview always shows',540,1510,40,'white',scene(13,20),'x=(w-text_w)/2:'),txt('the latest message.',540,1570,40,'0xff70b8',scene(13,20),'x=(w-text_w)/2:'));

// 20–30: conversation UI, left/right bubbles, image and voice-note waveform.
add(box(78,300,925,1060,'0x17132a',scene(20,30)),box(78,300,925,112,'0x211a35',scene(20,30)),txt('Happy holidays',130,370,27,'white',scene(20,30)),txt('3 members',130,405,17,'0xbcb3ce',scene(20,30)));
add(box(126,480,500,88,'0x2b2242',scene(20,30)),txt('What are we talking about?',158,535,20,'white',scene(20,30)));
add(box(520,602,426,88,'0x6842db',scene(20,30)),txt('Campus life. I am nearby.',552,657,20,'white',scene(20,30)));
add(box(126,720,500,206,'0x2b2242',scene(20,30)),box(153,746,442,121,'0x453c5b',scene(20,30)),txt('Image preview · caption',160,900,16,'0xbcb3ce',scene(20,30)));
add(box(520,968,426,116,'0x6842db',scene(20,30)),txt('>',550,1043,25,'white',scene(20,30)));
for(let i=0;i<22;i++) add(box(600+i*14,1025-(i%5)*7,7,38+(i%5)*14,i<14?'0xffd8ee':'0xa58aff',scene(20,30)));
add(txt('0:04',600,1070,15,'white',scene(20,30)));
add(txt('Text  ·  voice  ·  images',540,1515,42,'white',scene(20,30),'x=(w-text_w)/2:'));

// 30–38: beyond-radius request, admin review.
add(box(0,210,1080,1290,'0x151126',scene(30,38)),box(198,440,680,18,'0x302941',scene(30,38)),box(530,260,18,1040,'0x302941',scene(30,38)));
add(txt('O',470,850,330,'0x6842db',scene(30,38),'x=(w-text_w)/2:y=490:fontcolor=0x6842db:'));
add(box(730,690,32,32,'0xff70b8',scene(30,38)),box(100,820,880,400,'0x211a35',scene(30,38)),txt('Someone wants to join',145,890,33,'white',scene(30,38)),txt('New participant · demo account',145,960,21,'0xbcb3ce',scene(30,38)),txt('About 1.4 km away',145,1012,21,'0xbcb3ce',scene(30,38)),box(145,1070,300,62,'0x6842db',scene(30,38)),txt('Allow to join',205,1110,19,'white',scene(30,38)),box(468,1070,300,62,'0x2b2242',scene(30,38)),txt('Decline',560,1110,19,'white',scene(30,38)));
add(txt('Beyond 1 km?',540,1510,42,'white',scene(30,38),'x=(w-text_w)/2:'),txt('Ask the admin.',540,1570,42,'0xff70b8',scene(30,38),'x=(w-text_w)/2:'));

// 38–46: sticky deletion panel transitions to vote tally.
add(box(70,290,940,1030,'0x17132a',scene(38,46)),box(70,290,940,110,'0x211a35',scene(38,46)),txt('Conversation',125,358,25,'white',scene(38,46)),box(102,430,875,175,'0x382943',scene(38,46)),txt('Scheduled to close · 10\\:00',142,490,26,'white',scene(38,46)),txt('Vote before the deadline',142,546,20,'0xd2c9e3',scene(38,46)),box(102,642,875,470,'0x211a35',scene(38,46)),txt('Keep this conversation open?',142,710,28,'white',scene(38,46)),txt('KEEP OPEN',142,795,18,'0xbcb3ce',scene(38,46)),box(310,778,550,24,'0x3b3150',scene(38,46)),box(310,778,375,24,'0xa58aff',scene(38,46)),txt('2',900,798,20,'white',scene(38,46)),txt('DELETE',142,860,18,'0xbcb3ce',scene(38,46)),box(310,843,550,24,'0x3b3150',scene(38,46)),box(310,843,180,24,'0xff70b8',scene(38,46)),txt('1',900,863,20,'white',scene(38,46)),box(142,928,340,66,'0x6842db',scene(38,46)),txt('Keep open',236,973,20,'white',scene(38,46)),box(512,928,340,66,'0x392f4c',scene(38,46)),txt('Delete',620,973,20,'white',scene(38,46)));
add(txt('Majority keeps it open for 24 hours.',540,1510,34,'white',scene(38,46),'x=(w-text_w)/2:'));

// 46–50: branded sign-off and truthful prototype boundary.
add(box(475,490,130,115,'0x6842db',scene(46,50)),box(545,560,72,65,'0xff70b8',scene(46,50)),txt('komment',540,790,88,'white',scene(46,50),'x=(w-text_w)/2:'),txt('Find the topic. Join the conversation.',540,875,28,'0xe3dcf2',scene(46,50),'x=(w-text_w)/2:'),txt('ANDROID PROTOTYPE  |  UNILAG',540,1005,20,'0x19d3c5',scene(46,50),'x=(w-text_w)/2:'),txt('Local network demo · Bluetooth planned',540,1060,18,'0xbcb3ce',scene(46,50),'x=(w-text_w)/2:'));

const graph=`[0:v]${filter.join(',')},format=yuv420p[v];[1:a]atempo=1.11,highpass=f=90,lowpass=f=11000,volume=1.15,apad=whole_dur=50,atrim=duration=50[voice];[2:a]aformat=channel_layouts=stereo,volume=0.24,adelay=delays=0|0:all=1[c0];[3:a]aformat=channel_layouts=stereo,volume=0.20,adelay=delays=5000|5000:all=1[c1];[4:a]aformat=channel_layouts=stereo,volume=0.20,adelay=delays=13000|13000:all=1[c2];[5:a]aformat=channel_layouts=stereo,volume=0.20,adelay=delays=20000|20000:all=1[c3];[6:a]aformat=channel_layouts=stereo,volume=0.20,adelay=delays=30000|30000:all=1[c4];[7:a]aformat=channel_layouts=stereo,volume=0.20,adelay=delays=38000|38000:all=1[c5];[8:a]aformat=channel_layouts=stereo,volume=0.20,adelay=delays=46000|46000:all=1[c6];[c0][c1][c2][c3][c4][c5][c6]amix=inputs=7:duration=longest,volume=0.65[cue];[voice][cue]amix=inputs=2:duration=first:dropout_transition=0,alimiter=limit=0.92[a]`;
const args=['-y','-hide_banner','-f','lavfi','-i','color=c=0x100d19:s=1080x1920:r=30:d=50','-i',voice];
for(const hz of [660,740,820,900,980,820,700]) args.push('-f','lavfi','-i',`sine=frequency=${hz}:sample_rate=48000:duration=0.34`);
args.push('-filter_complex',graph,'-map','[v]','-map','[a]','-t','50','-c:v','libx264','-preset','medium','-crf','19','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k','-movflags','+faststart',output);
const run=spawnSync(ffmpeg,args,{encoding:'utf8',maxBuffer:8*1024*1024});
if(run.status!==0) { console.error(run.stderr); process.exit(run.status||1); }
console.log(`Rendered ${output}`);
