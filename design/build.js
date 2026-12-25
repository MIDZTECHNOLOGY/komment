const fs = require('node:fs');
const path = require('node:path');
const { frames, width, height } = require('./frames');
const root = __dirname;
const imports = path.join(root,'figma-import');
const plugin = path.join(root,'figma-plugin');
fs.mkdirSync(imports,{recursive:true}); fs.mkdirSync(plugin,{recursive:true});
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
function svgBody(shapes,prefix) {
  const defs=[];
  const fill = (v,i) => {
    if(!v) return 'none';
    if(typeof v==='string') return v;
    const id=prefix+'g'+i;
    defs.push('<linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1">'+v.gradient.map((c,j)=>
      '<stop offset="'+j/(v.gradient.length-1)+'" stop-color="'+c+'"/>').join('')+'</linearGradient>');
    return 'url(#'+id+')';
  };
  const items=shapes.map((s,i)=>{
    const opacity=s.opacity===undefined?'':' opacity="'+s.opacity+'"';
    if(s.type==='text') {
      const anchor=s.align==='CENTER'?'middle':s.align==='RIGHT'?'end':'start';
      const x=s.x+(s.align==='CENTER'?s.w/2:s.align==='RIGHT'?s.w:0);
      return '<text x="'+x+'" y="'+(s.y+s.size*.94)+'" font-family="Poppins, sans-serif" font-size="'+s.size+
        '" font-weight="'+(s.weight==='SemiBold'?600:400)+'" text-anchor="'+anchor+'" fill="'+s.color+'">'+
        s.value.split('\n').map((v,j)=>'<tspan x="'+x+'" dy="'+(j?s.lineHeight:0)+'">'+esc(v)+'</tspan>').join('')+'</text>';
    }
    const color=fill(s.fill,i), stroke=s.stroke?' stroke="'+s.stroke+'" stroke-width="'+(s.sw||1)+'"':'';
    if(s.type==='path') return '<path transform="translate('+s.x+' '+s.y+')" d="'+s.d+'" fill="'+color+'"'+stroke+
      ' stroke-linecap="round" stroke-linejoin="round"'+opacity+'/>';
    if(s.type==='ellipse') return '<ellipse cx="'+(s.x+s.w/2)+'" cy="'+(s.y+s.h/2)+'" rx="'+s.w/2+'" ry="'+s.h/2+'" fill="'+color+'"'+stroke+opacity+'/>';
    return '<rect x="'+s.x+'" y="'+s.y+'" width="'+s.w+'" height="'+s.h+'" rx="'+(s.r||0)+'" fill="'+color+'"'+stroke+opacity+'/>';
  }).join('');
  return '<defs>'+defs.join('')+'</defs>'+items;
}
function svg(w,h,body) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>';
}
frames.forEach((f,i)=>{
  const name=String(i+1).padStart(2,'0')+'-'+f.name.replace(/[^a-zA-Z0-9]+/g,'-').replace(/-$/,'')+'.svg';
  fs.writeFileSync(path.join(imports,name),svg(width,height,svgBody(f.shapes,'f'+i)));
});
const cols=5, stepX=438, stepY=910, boardW=cols*stepX+24, boardH=Math.ceil(frames.length/cols)*stepY+24;
const board='<rect width="100%" height="100%" fill="#E9E2FF"/>'+frames.map((f,i)=>{
  const x=24+(i%cols)*stepX,y=24+Math.floor(i/cols)*stepY;
  return '<text x="'+x+'" y="'+(y+18)+'" font-family="Poppins, sans-serif" font-size="15" font-weight="600" fill="#3C248B">'+esc(f.name)+'</text>'+
    '<g id="screen'+i+'" transform="translate('+x+' '+(y+29)+')">'+svgBody(f.shapes,'b'+i)+'</g>';
}).join('');
fs.writeFileSync(path.join(root,'komment-design-board.svg'),svg(boardW,boardH,board));
const runtime=fs.readFileSync(path.join(root,'figma-runtime.js'),'utf8');
fs.writeFileSync(path.join(plugin,'code.js'),'const SCREENS = '+JSON.stringify(frames)+';\n'+runtime);
fs.writeFileSync(path.join(plugin,'manifest.json'),JSON.stringify({
  name:'komment Canva handoff', id:'komment-local-handoff', api:'1.0.0', main:'code.js',
  editorType:['figma'], documentAccess:'dynamic-page', networkAccess:{allowedDomains:['none']}
},null,2));
console.log('Generated '+frames.length+' SVG screens, design board and editable Figma plugin.');
