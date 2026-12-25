// Editable vector interpretation of the Canva handoff. Coordinates use 390 × 844.
const t = require('../src/tokens');
const W = 390, H = 844;
const frames = [];
let f, dark, p;
function frame(name, isDark = false) {
  dark = isDark;
  p = {
    bg: dark ? t.dark : t.light, surface: dark ? t.darkSurface : '#FFFFFF',
    ink: dark ? t.darkInk : t.ink, muted: dark ? '#B5ABC9' : '#706780',
    tint: dark ? '#302448' : t.lavender, line: dark ? '#3B3151' : '#E8E1F1',
    accent: dark ? '#A58BFF' : t.violet,
  };
  f = { name, width: W, height: H, dark, shapes: [] };
  frames.push(f);
  rect(0, 0, W, H, p.bg);
}
function rect(x,y,w,h,fill,r=0,extra={}) { f.shapes.push({type:'rect',x,y,w,h,fill,r,...extra}); }
function circle(x,y,d,fill,extra={}) { f.shapes.push({type:'ellipse',x,y,w:d,h:d,fill,...extra}); }
function path(points,stroke,sw=2,fill=null,closed=false) {
  const xs=points.map(a=>a[0]), ys=points.map(a=>a[1]);
  const x=Math.min(...xs), y=Math.min(...ys), w=Math.max(1,Math.max(...xs)-x), h=Math.max(1,Math.max(...ys)-y);
  const d=points.map((a,i)=>(i?'L':'M')+(a[0]-x)+' '+(a[1]-y)).join(' ')+(closed?' Z':'');
  f.shapes.push({type:'path',x,y,w,h,d,stroke,sw,fill});
}
function wrap(value,max) {
  return String(value).split('\n').map(par=>{
    let lines=[], line='';
    for(const word of par.split(' ')) {
      if(line && (line+' '+word).length>max) { lines.push(line); line=word; }
      else line+=(line?' ':'')+word;
    }
    lines.push(line); return lines.join('\n');
  }).join('\n');
}
function text(x,y,w,value,size=14,weight='Regular',color=p.ink,align='LEFT') {
  const value2=wrap(value,Math.max(8,Math.floor(w/(size*.53))));
  const lines=value2.split('\n').length, h=Math.ceil(size*1.45*lines+3);
  f.shapes.push({type:'text',x,y,w,h,value:value2,size,weight,color,align,lineHeight:Math.round(size*1.4)});
  return h;
}
function line(x,y,w,color=p.line) { rect(x,y,w,1,color); }
function badge(x,y,label,tone='violet') {
  const bg=tone==='aqua'?(dark?'#164A48':'#C9F6EF'):tone==='pink'?(dark?'#50263F':'#FFE0EE'):p.tint;
  const fg=tone==='aqua'?(dark?t.aqua:'#08786E'):tone==='pink'?(dark?t.pink:'#A52B65'):p.accent;
  const w=Math.max(50,label.length*7+22); rect(x,y,w,25,bg,13);
  text(x+5,y+4,w-10,label,11,'SemiBold',fg,'CENTER'); return w;
}
function btn(y,label,secondary=false,x=24,w=342) {
  rect(x,y,w,50,secondary?p.tint:t.violet,25);
  text(x+10,y+14,w-20,label,15,'SemiBold',secondary?p.ink:'#FFFFFF','CENTER');
}
function card(x,y,w,h,tint=false) { rect(x,y,w,h,tint?p.tint:p.surface,22); }
function header(title,sub='',brand=false) {
  text(24,10,50,'9:41',11,'SemiBold',p.ink);
  rect(330,16,17,7,p.ink,2); rect(352,15,15,9,p.ink,2);
  path([[34,62],[25,71],[34,80]],p.ink,2.5);
  if(brand) { logo(119,49,1); return; }
  text(48,51,320,title,22,'SemiBold');
  if(sub) text(48,82,316,sub,12,'Regular',p.muted);
}
function logo(x,y,scale=1) {
  rect(x,y+3,28*scale,24*scale,t.violet,9*scale);
  rect(x+19*scale,y+15*scale,15*scale,14*scale,t.pink,7*scale);
  text(x+42*scale,y-1,120*scale,'komment',24*scale,'SemiBold');
}
function field(y,label,value='',h=48) {
  text(24,y,340,label,14,'SemiBold');
  rect(24,y+25,342,h,p.surface,19);
  text(40,y+37,310,value||' ',14,'Regular',value.startsWith('What')?p.muted:p.ink);
}
function section(y,label,detail='') {
  text(24,y,235,label,14,'SemiBold');
  if(detail) text(240,y,126,detail,12,'Regular',p.muted,'RIGHT');
}
function chip(x,y,label,selected=false) {
  const w=Math.max(54,label.length*7+22); rect(x,y,w,34,selected?t.violet:p.surface,17);
  text(x+5,y+8,w-10,label,12,'SemiBold',selected?'#FFFFFF':p.ink,'CENTER'); return w;
}
function avatar(x,y,n,d=38) {
  circle(x,y,d,t.avatars[(n-1)%t.avatars.length]);
  text(x,y+d*.24,d,String(n),d*.38,'SemiBold',n===3?'#173B42':'#FFFFFF','CENTER');
}
function mapArt(x,y,w,h,full=false) {
  rect(x,y,w,h,dark?'#263C37':'#DFEDDA',full?0:18);
  if(full) {
    rect(x,y,w,h*.39,dark?'#17383F':'#B8DFE2');
    for(let i=0;i<150;i++) {
      const xx=x+((i*73+17)%Math.floor(w-12)), yy=y+((i*37+13)%Math.floor(h*.37));
      rect(xx,yy,5+(i%3)*2,1,dark?'#25525A':'#8ECACD');
    }
  }
  const top=full?y+h*.40:y+4, usable=full?h*.58:h-8;
  for(let i=0;i<(full?145:12);i++) {
    const bw=full?8+(i%4)*3:12+(i%3)*4, bh=full?6+(i%3)*3:9;
    const xx=x+5+((i*47+11)%Math.max(1,Math.floor(w-bw-10)));
    const yy=top+((i*31+9)%Math.max(1,Math.floor(usable-bh-4)));
    rect(xx,yy,bw,bh,dark?'#3B3151':(i%5===0?'#C6E1C5':'#D7CFC6'),2);
  }
  const road=dark?'#514568':'#FAFAF4';
  path([[x+4,y+h*.58],[x+w*.34,y+h*.54],[x+w*.68,y+h*.60],[x+w-4,y+h*.55]],road,full?10:7);
  path([[x+w*.46,y+4],[x+w*.47,y+h*.46],[x+w*.57,y+h-5]],road,full?9:6);
  path([[x+5,y+h*.88],[x+w*.28,y+h*.75],[x+w*.70,y+h*.80],[x+w-5,y+h*.69]],road,full?7:5);
  if(full) {
    text(x+18,y+h*.48,130,'University Road',10,'Regular',dark?p.muted:'#69635D');
    text(x+225,y+h*.70,125,'UNILAG',10,'Regular',dark?p.muted:'#69635D');
  }
}
function pin(x,y,selected=false) {
  if(selected) circle(x-5,y-5,50,dark?'#493365':'#E9D4FF');
  rect(x,y,40,34,{gradient:[t.violet,t.pink]},12,{stroke:'#FFFFFF',sw:2});
  path([[x+15,y+32],[x+20,y+39],[x+25,y+32]],null,0,t.violet,true);
  [0,1,2].forEach(i=>circle(x+12+i*6,y+14,4,'#FFFFFF'));
  circle(x+33,y-3,9,t.aqua,{stroke:'#FFFFFF',sw:1});
}
function mapFrame(name,isDark,preview) {
  frame(name,isDark); mapArt(0,0,W,H,true);
  text(24,9,48,'9:41',11,'SemiBold',p.ink);
  rect(16,40,132,42,p.surface,22); logo(25,49,.72);
  rect(244,40,130,42,p.surface,22); circle(254,56,9,t.aqua); text(268,52,103,'UNILAG · Akoka',11,'SemiBold');
  [[62,480],[145,536],[287,442],[232,589],[329,656],[112,714]].forEach(([x,y],i)=>pin(x,y,preview&&i===0));
  circle(108,678,22,p.tint); circle(113,683,12,t.violet,{stroke:'#FFFFFF',sw:2});
  if(!preview) { rect(101,775,188,44,t.violet,23); text(108,788,174,'+  Start a conversation',13,'SemiBold','#FFFFFF','CENTER'); }
  else {
    const voice=preview==='voice';
    card(16,voice?537:550,358,voice?289:276);
    const y=voice?537:550;
    text(32,y+15,290,voice?'Late Night Food Runs':'Student Transport Discussion',19,'SemiBold');
    circle(32,y+50,8,t.aqua); text(46,y+45,220,voice?'9 people talking':'24 people talking',12,'Regular',p.muted);
    avatar(32,y+77,voice?7:9,32); text(74,y+75,235,voice?'User 7':'User 9',12,'SemiBold');
    text(74,y+95,270,voice?'Who is selling jollof near the bus stop today?':'Is the 4pm shuttle still running this week?',13,'Regular');
    avatar(32,y+151,voice?2:3,32); text(74,y+150,235,voice?'User 2':'User 3',12,'SemiBold');
    if(voice) { rect(74,y+171,260,29,p.tint,14); circle(83,y+177,16,t.violet);
      for(let i=0;i<19;i++) rect(109+i*7,y+179-(i%3)*2,3,10+(i%3)*4,t.violet,2); }
    else text(74,y+170,270,'The shuttle should run later during exams.',13);
    btn(y+220,'Open conversation',false,32,326);
  }
  text(4,826,180,'Google map · illustrative',9,'Regular',p.muted);
}

mapFrame('01A · Map / collapsed',false,null);
mapFrame('01B · Map / text preview',false,'text');
mapFrame('01C · Map / voice preview',true,'voice');

function createBase(title,filled=false,restricted=false) {
  header('Create conversation');
  field(105,'Conversation topic',filled?(restricted?'Dating advice for final-year students':'Should the shuttle run later during exams?'):'What would you like to discuss?',78);
  section(230,'Category');
  let x=24,y=256;
  ['Education','Technology','Sports','Entertainment','Relationships'].forEach((v,i)=>{
    const w=Math.max(54,v.length*7+22); if(x+w>366){x=24;y+=42;}
    chip(x,y,v,filled&&(restricted?i===4:i===0)); x+=w+7;
  });
  section(350,'Custom tags','Optional'); rect(24,376,342,46,p.surface,20);
  text(40,388,300,'Add a tag',14,'Regular',p.muted);
  if(filled) { let a=chip(24,432,restricted?'#finalyear ×':'#exams ×'); chip(30+a,432,restricted?'#advice ×':'#shuttle ×'); }
  section(484,'Location','UNILAG campus'); mapArt(24,510,342,130);
  pin(172,543); text(40,611,150,filled?(restricted?'Faculty of Law':'Senate Building'):'Pick a spot',10,'Regular',p.muted);
  rect(224,602,126,27,p.surface,14); text(228,609,118,'Change location',11,'SemiBold',p.accent,'CENTER');
  card(24,651,342,110,true); text(40,663,210,'Auto-classification',14,'SemiBold'); badge(304,660,'Live','aqua');
  text(40,696,80,'Rating',12,'Regular',p.muted); badge(130,692,filled?(restricted?'Adult 18+':'PG'):'Waiting for a topic',restricted?'pink':'aqua');
  text(40,725,80,'Audience',12,'Regular',p.muted); badge(130,720,filled?(restricted?'Women only':'Everyone'):'Waiting for a topic');
  btn(778,'Publish conversation');
}
frame('02 · Create / empty'); createBase('empty');
frame('03 · Create / PG'); createBase('PG',true);
frame('04 · Create / verification sheet'); createBase('restricted',true,true);
rect(0,0,W,H,'#100C20',0,{opacity:.58}); rect(0,390,390,454,t.darkSurface,24);
rect(175,405,40,5,'#B5ABC9',3); text(28,430,334,'Verify your age to publish',21,'SemiBold',t.darkInk);
text(28,468,334,'Adult conversations need a quick ID check before they go live. Your ID is never shown publicly.',14,'Regular','#B5ABC9');
['Add a photo of your ID','Take a quick selfie to match it','Checked privately, never shown publicly'].forEach((v,i)=>{
  circle(28,584+i*42,26,t.violet); text(28,588+i*42,26,String(i+1),13,'SemiBold','#FFFFFF','CENTER');
  text(66,588+i*42,290,v,13,'SemiBold',t.darkInk);
});
btn(722,'Verify with ID',false,28,334); text(28,785,334,'Not now',13,'Regular','#B5ABC9','CENTER');
frame('05 · Conversation created'); header('Create conversation');
circle(148,146,94,t.aqua); path([[169,193],[185,208],[216,174]],'#FFFFFF',6);
text(24,268,342,'Conversation created',24,'SemiBold',p.ink,'CENTER');
text(32,310,326,'“Dating advice for final-year students” is live now. It runs for 24 hours, and you’re the admin.',15,'Regular',p.muted,'CENTER');
card(24,410,342,170); [['Time left','24:00:00'],['Audience','Women only'],['Your role','Admin']].forEach(([a,b],i)=>{
  text(40,430+i*46,140,a,14,'Regular',p.muted); text(186,430+i*46,164,b,14,'SemiBold',p.ink,'RIGHT');
});
btn(620,'Open conversation'); btn(682,'View on map',true);
function authBase(signup=false) {
  header('', '', true); mapArt(24,118,342,156);
  [[82,145],[176,155],[278,136],[239,211]].forEach(([x,y],i)=>pin(x,y));
  text(24,294,342,signup?'Create your account':'Welcome to komment',24,'SemiBold',p.ink,'CENTER');
  text(34,332,322,'Discover conversations. Join discussions. Stay anonymous.',14,'Regular',p.muted,'CENTER');
  field(400,'Email or phone number','you@example.com or +234 …');
  field(493,'Password','••••••••'); text(308,533,44,'Show',12,'SemiBold',p.accent,'RIGHT');
  btn(590,signup?'Create account':'Sign in');
  text(24,657,342,signup?'Already registered? Sign in':'New here? Create an account',14,'SemiBold',p.accent,'CENTER');
  btn(702,'Continue as guest',true); text(24,766,342,'Guests can join nearby PG conversations.',12,'Regular',p.muted,'CENTER');
}
frame('06 · Sign in'); authBase();
frame('07 · Create account'); authBase(true);
card(24,407,342,100,true); text(40,419,310,'Your identity stays private',14,'SemiBold');
text(40,447,310,'Public conversations use anonymous numbered usernames. Nobody sees your email, phone or date of birth.',12,'Regular',p.muted);
frame('08 · Verification code',true); header('Enter your code');
text(24,100,342,'We sent a 6-digit code to m•••••@mail.com. It expires in 5 minutes.',14,'Regular',p.muted);
['4','8','2','1','9',''].forEach((v,i)=>{rect(24+i*58,209,50,62,i===4?t.violet:p.tint,14);text(24+i*58,226,50,v,24,'SemiBold',i===4?'#FFFFFF':p.ink,'CENTER');});
text(24,292,342,"Didn't get a code? Resend code",14,'SemiBold',p.accent,'CENTER');
btn(348,'Change email or phone number',true); btn(477,'Verify');
card(24,585,342,98); text(40,600,310,'This code only signs you in. Identity documents are a separate check before publishing a restricted conversation.',13,'Regular',p.muted);
frame('09 · Signed in'); header('', '', true); circle(145,151,100,t.aqua);
path([[169,201],[187,217],[219,181]],'#FFFFFF',6);
text(24,277,342,"You're signed in",25,'SemiBold',p.ink,'CENTER');
text(34,321,322,"Welcome back. You'll appear as User 3 in public conversations.",15,'Regular',p.muted,'CENTER');
card(24,413,342,110); text(40,429,300,'Account',13,'Regular',p.muted); badge(40,465,'Email verified','aqua'); btn(610,'Continue to map');

function idHero(y=118) {
  card(24,y,342,180,true); rect(105,y+36,166,112,p.surface,15);
  circle(121,y+57,44,'#CEC3EC'); [80,66,91].forEach((w,i)=>rect(178,y+61+i*15,w,6,'#CEC3EC',4));
  rect(271,y+40,69,104,t.aqua,18); path([[285,y+91],[300,y+105],[325,y+74]],'#FFFFFF',6);
  circle(309,y+10,14,t.pink);
}
frame('10 · Verify identity'); header('', '', true); idHero();
text(24,322,342,'Verify your identity',24,'SemiBold',p.ink,'CENTER');
text(34,365,322,'To publish this conversation, you need to verify your identity.',14,'Regular',p.muted,'CENTER');
card(24,425,342,76); text(40,435,300,'Conversation classification',12,'Regular',p.muted);
badge(40,465,'Adult 18+','pink'); badge(132,465,'Women only','pink');
text(28,517,334,'Adult and restricted conversations are limited to verified adults, so we check your ID once before they go live.',14,'Regular',p.muted,'CENTER');
card(24,601,342,75,true); text(40,612,306,'Your identity stays private',14,'SemiBold');
text(40,635,306,'Documents and legal names never appear on the map or in chats.',12,'Regular',p.muted);
btn(700,'Verify identity'); btn(763,'Back to draft',true);
frame('11 · Choose ID document'); header('Choose an ID document');
text(24,99,342,'Pick one valid document. We check it privately.',14,'Regular',p.muted);
[['National ID card','Government-issued, front and back'],['International passport','Photo page with your details'],
 ["Driver’s licence",'Current, not expired'],["Voter’s card",'Current registration card']].forEach(([a,b],i)=>{
  const y=157+i*108; card(24,y,342,95,i===1); rect(40,y+23,55,49,p.tint,9);
  rect(49,y+35,34,6,t.violet,3); rect(49,y+47,26,5,p.muted,3);
  text(110,y+18,225,a,15,'SemiBold'); text(110,y+44,225,b,12,'Regular',p.muted);
  if(i===1) circle(333,y+37,18,t.violet);
});
text(24,611,342,'How we protect your information',13,'SemiBold',p.accent,'CENTER'); btn(704,'Continue');
frame('12 · Capture ID',true); header('Capture your ID');
rect(24,113,342,390,'#100C20',22); badge(40,130,'Live camera');
rect(69,202,252,147,'#302448',14); [130,98,150].forEach((w,i)=>rect(84,222+i*24,w,7,'#52466D',4));
path([[57,216],[57,186],[88,186]],t.aqua,4); path([[302,186],[333,186],[333,216]],t.aqua,4);
path([[57,336],[57,364],[88,364]],t.aqua,4); path([[302,364],[333,364],[333,336]],t.aqua,4);
text(24,524,342,'Place your document inside the frame.',15,'SemiBold',p.ink,'CENTER');
text(34,556,322,'Keep it flat, in good light, with all four corners visible.',13,'Regular',p.muted,'CENTER');
btn(654,'Upload',true,24,100); circle(166,651,58,p.surface); btn(654,'Retake',true,266,100); btn(742,'Capture photo');
function verificationResult(success) {
  header('', '', true); circle(147,147,96,success?t.aqua:t.darkDanger);
  path(success?[[168,195],[185,211],[217,175]]:[[173,176],[217,219]],'#FFFFFF',6);
  text(24,270,342,success?'Identity verified':"We couldn't verify this document.",23,'SemiBold',p.ink,'CENTER');
  text(32,315,326,success?'Your draft is safe. Your details stay private and never appear in conversations.':'Your draft is saved, and nothing has been published.',15,'Regular',p.muted,'CENTER');
  card(24,419,342,160);
  if(success) [['Verification','Complete'],['Document','Checked privately'],['Shown publicly','Numbered user']].forEach(([a,b],i)=>{
    text(40,435+i*42,145,a,13,'Regular',p.muted);text(192,435+i*42,157,b,13,'SemiBold',p.ink,'RIGHT');
  });
  else {text(40,435,310,'What might have happened',15,'SemiBold');text(40,468,310,'The photo was blurry or cut off. The document may be expired or covered by glare.',14,'Regular',p.muted);}
  btn(637,success?'Return to conversation':'Try again'); if(!success) btn(699,'Get help',true);
}
frame('13 · Identity verified'); verificationResult(true);
frame('14 · Verification unsuccessful'); verificationResult(false);

function membersBase(admin=true,dialog='') {
  header('Conversation members'); text(24,104,342,'Student Transport Discussion',15,'SemiBold');
  text(24,130,342,admin?'8 members':'6 members',12,'Regular',p.muted);
  if(admin) btn(170,'+ Add member');
  const start=admin?239:171, count=admin?8:6; card(24,start,342,count*60+12);
  for(let i=0;i<count;i++) {
    const y=start+8+i*60; avatar(40,y+8,i+1,40);text(92,y+15,90,'User '+(i+1),15,'SemiBold');
    if(i===0) {badge(178,y+10,'Admin','pink'); if(admin)badge(254,y+10,'You','aqua');}
    else if(!admin&&i===1) badge(218,y+10,'You','aqua');
    else if(admin) {circle(320,y+14,28,p.tint);text(320,y+14,28,'•••',12,'SemiBold',p.accent,'CENTER');}
    if(i<count-1)line(92,y+58,255);
  }
  text(24,760,342,admin?'Only admins can add or remove members. Numbers follow join order.':'If you leave, the next member in join order becomes admin.',12,'Regular',p.muted,'CENTER');
  if(dialog)rect(0,0,W,H,'#100C20',0,{opacity:.55});
}
frame('15 · Members / admin'); membersBase();
frame('16 · Members / regular'); membersBase(false);
frame('17 · Remove member'); membersBase(true,'remove'); card(0,510,390,334);
rect(175,525,40,5,p.muted,3);text(28,550,334,'Remove User 4?',21,'SemiBold');
text(28,589,334,'This person will lose access to this conversation.',14,'Regular',p.muted);
btn(676,'Remove member'); btn(736,'Cancel',true);
frame('18 · Add member'); header('Add member'); text(24,104,342,'Student Transport Discussion',15,'SemiBold');
text(24,132,342,'Eligible participants, shown anonymously',13,'Regular',p.muted);
card(24,178,342,98,true); text(40,191,309,'This conversation is Women only, so only eligible members can be added.',13,'Regular');
for(let i=0;i<5;i++){const y=292+i*84;card(24,y,342,74);avatar(40,y+16,i+1,38);text(92,y+12,110,'User '+(i+9),14,'SemiBold');
  if(i===3)text(208,y+24,144,'Not eligible',12,'Regular',p.muted,'RIGHT');else {badge(214,y+12,'Eligible','aqua');}}
frame('19 · Admin handover'); membersBase(true,'leave'); card(0,480,390,364);
rect(175,495,40,5,p.muted,3); text(28,520,334,'Leave this conversation?',21,'SemiBold');
text(28,562,334,'User 2 will become the new admin. Remaining members are renumbered in join order.',14,'Regular',p.muted);
btn(665,'Leave conversation');btn(724,'Stay',true);

function chatBase(closed=false) {
  header('Student Transport Discussion',closed?'Closed · final vote':'Ends in 1h 12m · 8 members');
  [[3,'Is the 4pm shuttle still running this week?'],[8,'Still waiting at the gate. No sign of it yet.']].forEach(([n,msg],i)=>{
    const y=115+i*76; avatar(24,y,n,34); text(70,y,260,'User '+n,12,'SemiBold',p.muted);
    rect(70,y+22,278,49,p.surface,16);text(82,y+27,252,msg,13,'Regular');
  });
  rect(24,773,342,48,p.surface,24);text(44,785,296,'Message anonymously',14,'Regular',p.muted);
}
function voteCard(progress=false) {
  card(24,320,342,progress?254:274);
  text(42,337,223,progress?'Community vote':'Continue or close?',20,'SemiBold');
  badge(280,338,progress?'06:42':'09:48','pink');
  text(42,373,307,progress?'Voting ends in 6 minutes.':'Voting ends in 10 minutes.',14,'Regular',p.muted);
  if(progress) {
    [['Continue','6 votes'],['Close','4 votes']].forEach(([a,b],i)=>{
      rect(42,415+i*51,306,42,p.tint,14);text(54,424+i*51,130,a,15,'SemiBold');text(202,424+i*51,132,b,14,'SemiBold',p.ink,'RIGHT');
    });
    text(42,526,306,'Your vote: Continue',13,'SemiBold',p.accent,'CENTER');
  } else {
    rect(42,416,144,92,t.violet,18);text(48,449,132,'→ Continue',15,'SemiBold','#FFFFFF','CENTER');
    rect(202,416,146,92,dark?'#50263F':'#FFE0EE',18);text(208,449,134,'× Close',15,'SemiBold',dark?t.darkDanger:t.danger,'CENTER');
    text(42,515,144,'Your vote',11,'Regular',p.accent,'CENTER');
  }
  text(42,560,306,'One vote per participant.',12,'Regular',p.muted,'CENTER');
}
frame('20 · Voting card'); chatBase(); voteCard();
frame('21 · Voting in progress'); chatBase(); voteCard(true);
frame('22 · Admin expiry prompt'); chatBase(); rect(0,0,W,H,'#100C20',0,{opacity:.18});
card(0,360,390,484); rect(175,377,40,5,p.muted,3);
text(30,399,330,'Your conversation expires soon',22,'SemiBold',p.ink,'CENTER');
text(30,459,330,'Student Transport Discussion',14,'Regular',p.muted,'CENTER');
rect(112,500,166,90,p.tint,21);text(112,508,166,'10:00',34,'SemiBold',p.accent,'CENTER');
text(112,552,166,'Time remaining',12,'Regular',p.muted,'CENTER');
text(34,611,322,'Continue this conversation for another 24 hours?',16,'SemiBold',p.ink,'CENTER');
text(34,671,322,'Only you see this prompt. Your choice extends the conversation right away.',12,'Regular',p.muted,'CENTER');
btn(737,'Continue for 24h',false,30,330);btn(793,'Let it expire',true,30,330);
function voteResult(closed=false) {
  circle(136,139,118,closed?t.darkDanger:t.violet);
  text(136,163,118,closed?'×':'→',45,'SemiBold','#FFFFFF','CENTER');
  text(24,286,342,closed?'Conversation closed':'Conversation continued',24,'SemiBold',p.ink,'CENTER');
  text(34,334,322,closed?'The participants voted to close this conversation.':'The conversation will remain open for another 24 hours.',15,'Regular',p.muted,'CENTER');
  card(24,414,342,190);
  text(40,428,310,'Decided by community vote',12,'Regular',p.muted);
  [['Continue',closed?'4 votes':'6 votes'],['Close',closed?'6 votes':'4 votes'],[closed?'Status':'Time left',closed?'Closed':'24:00:00']].forEach(([a,b],i)=>{
    text(40,461+i*42,150,a,14,'Regular');text(195,461+i*42,153,b,14,'SemiBold',i===2?t.aqua:p.ink,'RIGHT');
    if(i<2)line(40,491+i*42,310);
  });
  btn(643,closed?'Back to map':'Return to conversation');
}
frame('23 · Conversation continued',true); voteResult();
frame('24 · Conversation closed',true); voteResult(true);
frame('25 · Start closure vote'); chatBase();rect(0,0,W,H,'#100C20',0,{opacity:.28});
card(24,452,342,280);text(42,472,306,'Start a closure vote?',21,'SemiBold');
text(42,518,306,'Participants will have 10 minutes to vote Continue or Close. One ballot is allowed per 24-hour cycle.',14,'Regular',p.muted);
btn(617,'Start vote',false,42,306);btn(674,'Cancel',true,42,306);

function settingGroup(y,title,rows) {
  text(24,y,342,title,14,'SemiBold',p.muted);
  card(24,y+27,342,rows.length*46+12);
  rows.forEach(([a,b],i)=>{
    const yy=y+33+i*46;
    rect(40,yy+9,23,23,p.tint,8);circle(48,yy+17,7,t.violet);
    text(75,yy+9,170,a,14,'SemiBold');text(240,yy+10,103,b||'',11,'Regular',p.muted,'RIGHT');
    path([[350,yy+13],[356,yy+20],[350,yy+27]],p.muted,1.5);
    if(i<rows.length-1)line(75,yy+45,270);
  });
}
function profileBase() {
  header('My profile');card(24,104,342,96);
  circle(40,116,64,t.violet);circle(78,121,28,t.pink);circle(50,139,13,t.aqua);
  text(119,113,225,'Komment Member',17,'SemiBold');text(119,143,225,'Account K-7F3Q9 · anonymous',11,'Regular',p.muted);
  badge(119,166,'Identity verified','aqua');
  text(24,216,342,'PRIVATE ACCOUNT INFORMATION',11,'SemiBold',p.muted);
  text(24,238,342,'Your identity stays private in conversations. You appear as a numbered user.',14,'Regular',p.muted);
  settingGroup(268,'Account',[['Identity verification','Verified'],['Age eligibility','18+'],['Account details','Private']]);
  settingGroup(440,'Preferences',[['Appearance','Follow device'],['Voice playback','Auto-play on'],['Notifications','On'],['Location permissions','While using']]);
  settingGroup(649,'Privacy & safety',[['Blocked users','2'],['Report history','None'],['Privacy information','']]);
  text(24,825,342,'Sign out',13,'SemiBold',dark?t.darkDanger:t.danger,'CENTER');
}
frame('26 · My profile / light');profileBase();
frame('27 · My profile / dark',true);profileBase();
frame('28 · Appearance'); header('Appearance');
text(24,101,342,'Choose how komment looks on the map and in chats.',14,'Regular',p.muted);
[['Light','Bright map and chat'],['Dark','Night map and chat'],['Follow device','Matches your phone setting']].forEach(([a,b],i)=>{
  const y=165+i*183;card(24,y,342,164,i===0);
  rect(40,y+15,145,134,i===1?t.dark:'#DFEDDA',15);
  rect(54,y+32,94,22,i===1?t.darkSurface:'#FFFFFF',9);rect(54,y+68,89,21,t.violet,9);
  text(201,y+29,150,a,17,'SemiBold');text(201,y+58,150,b,13,'Regular',p.muted);
  if(i===0)circle(326,y+121,25,t.violet);
});
text(24,726,342,'Your choice applies to the map, conversations and profile.',12,'Regular',p.muted,'CENTER');
frame('29 · Voice playback');header('Voice playback');
text(24,101,342,'Settings for voice notes in map previews.',14,'Regular',p.muted);
card(24,158,342,144);text(40,172,310,'Playback',15,'SemiBold');
[['Auto-play latest voice note',true],['Mute voice previews',false]].forEach(([a,on],i)=>{
  text(40,206+i*43,245,a,14,'Regular');rect(299,209+i*43,49,25,on?t.violet:p.line,13);
  circle(on?325:302,212+i*43,19,'#FFFFFF');
});
card(24,320,342,144);text(40,337,310,'Playback volume',15,'SemiBold');
rect(40,381,306,7,p.line,4);rect(40,381,199,7,t.violet,4);circle(231,374,21,t.violet);
text(40,405,110,'Quiet',12,'Regular',p.muted);text(196,405,150,'65% · Loud',12,'Regular',p.muted,'RIGHT');
card(24,483,342,123,true);text(40,500,310,'Only one preview plays at a time',14,'SemiBold');
text(40,530,310,'The active map preview plays the latest voice note when audio is enabled.',13,'Regular',p.muted);
frame('30 · Location & privacy');header('Location & privacy');
card(24,110,342,111);text(40,125,200,'Location permission',15,'SemiBold');badge(264,124,'Allowed','aqua');
text(40,159,310,'Allowed while using the app.',13,'Regular',p.muted);
card(24,240,342,150);text(40,257,310,'Nearby discovery',16,'SemiBold');
text(40,289,310,'About 10 metres discovery radius',14,'Regular');text(40,325,310,'Shows conversations close to you.',13,'Regular',p.muted);
card(24,410,342,139,true);text(40,426,310,'Your exact location stays private',15,'SemiBold');
text(40,460,310,'Other participants never see your exact coordinates.',14,'Regular',p.muted);
btn(582,'Manage Android location permissions',true);text(24,645,342,'Permissions are managed in Android settings.',13,'Regular',p.muted,'CENTER');
frame('31 · Guest settings');header('Settings');
card(24,110,342,150,true);text(40,126,310,"You're browsing as a guest",18,'SemiBold');
text(40,161,310,'Guests can join nearby PG conversations. Sign in to join public chats and keep your settings.',14,'Regular',p.muted);
btn(278,'Continue to map');settingGroup(355,'Explore',[['Appearance','Follow device'],['Voice playback','Auto-play on'],['Location permissions','While using']]);
btn(562,'Sign in');btn(623,'Create account',true);
frame('32 · Developer handoff');header('komment · developer handoff');
text(24,104,342,'390 × 844 px · portrait · Poppins',14,'Regular',p.muted);
text(24,150,342,'Colour tokens',20,'SemiBold');
Object.entries(t).filter(([k,v])=>typeof v==='string').forEach(([k,v],i)=>{
  const y=190+i*38;rect(24,y,26,26,v,8,{stroke:p.line,sw:1});text(62,y+3,160,k,13,'SemiBold');text(225,y+3,141,v,13,'Regular',p.muted,'RIGHT');
});
text(24,675,342,'Layout and behaviour',18,'SemiBold');
text(24,711,342,'24 px margins · 16 px cards · 10-minute ballots · 24-hour cycles · anonymous numbered users',13,'Regular',p.muted);

module.exports = { frames, width:W, height:H };
