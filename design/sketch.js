// Create a Sketch document for Figma's native .sketch import.
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const AdmZip = require('adm-zip');
const { toFile, fromFile } = require('@sketch-hq/sketch-file');
const { frames } = require('./frames');
const id = () => randomUUID().toUpperCase();
const rect = (x,y,width,height) => ({ _class:'rect', constrainProportions:false, x,y,width,height });
const color = (hex, alpha=1) => ({ _class:'color', alpha,
  red:parseInt(hex.slice(1,3),16)/255, green:parseInt(hex.slice(3,5),16)/255, blue:parseInt(hex.slice(5,7),16)/255 });
const context = opacity => ({ _class:'graphicsContextSettings', blendMode:0, opacity:opacity ?? 1 });
const gradient = colors => ({ _class:'gradient', gradientType:0, elipseLength:0,
  from:'{0, 0}', to:'{1, 1}', stops:colors.map((c,i)=>({ _class:'gradientStop', color:color(c), position:i/(colors.length-1) })) });
const fill = c => ({ _class:'fill', isEnabled:true, color:color(typeof c==='string'?c:c.gradient[0]),
  fillType:typeof c==='string'?0:1, noiseIndex:0, noiseIntensity:0, patternFillType:0, patternTileScale:1,
  contextSettings:context(1), gradient:gradient(typeof c==='string'?[c,c]:c.gradient) });
const border = (c,sw) => ({ _class:'border', isEnabled:true, color:color(c), fillType:0, position:0,
  thickness:sw, contextSettings:context(1), gradient:gradient([c,c]) });
const style = (s={}) => ({ _class:'style', do_objectID:id(), fills:s.fill?[fill(s.fill)]:[],
  borders:s.stroke?[border(s.stroke,s.sw || 1)]:[], borderOptions:{_class:'borderOptions',isEnabled:true,
    dashPattern:[],lineCapStyle:1,lineJoinStyle:1}, startMarkerType:0,endMarkerType:0,miterLimit:10,
  windingRule:0,innerShadows:[],contextSettings:context(s.opacity),
  colorControls:{_class:'colorControls',isEnabled:false,brightness:0,contrast:1,hue:0,saturation:1} });
const base = (name,x,y,w,h) => ({ do_objectID:id(), booleanOperation:-1,
  exportOptions:{_class:'exportOptions',exportFormats:[],includedLayerIds:[],layerOptions:0,shouldTrim:false},
  frame:rect(x,y,w,h), isFixedToViewport:false,isFlippedHorizontal:false,isFlippedVertical:false,
  isLocked:false,isTemplate:false,isVisible:true,layerListExpandedType:0,name,nameIsFixed:true,
  resizingConstraint:63,resizingType:0,rotation:0,shouldBreakMaskChain:false });
const point = (x,y,r=0) => ({_class:'curvePoint',cornerRadius:r,cornerStyle:0,
  curveFrom:'{'+x+', '+y+'}',curveTo:'{'+x+', '+y+'}',hasCurveFrom:false,hasCurveTo:false,
  curveMode:1,point:'{'+x+', '+y+'}'});
function shape(s) {
  if(s.type==='text') {
    const font={_class:'fontDescriptor',attributes:{name:s.weight==='SemiBold'?'Poppins-SemiBold':'Poppins-Regular',size:s.size}};
    const paragraphStyle={_class:'paragraphStyle',alignment:s.align==='CENTER'?2:s.align==='RIGHT'?1:0,
      minimumLineHeight:s.lineHeight,maximumLineHeight:s.lineHeight,paragraphSpacing:0};
    const attributes={MSAttributedStringFontAttribute:font,MSAttributedStringColorAttribute:color(s.color),paragraphStyle};
    const st=style(); st.textStyle={_class:'textStyle',verticalAlignment:0,encodedAttributes:attributes};
    return {...base(s.value.slice(0,60),s.x,s.y,s.w,s.h),_class:'text',style:st,
      attributedString:{_class:'attributedString',string:s.value,attributes:[{_class:'stringAttribute',
        location:0,length:s.value.length,attributes}]},automaticallyDrawOnUnderlyingPath:false,
      dontSynchroniseWithSymbol:false,lineSpacingBehaviour:2,textBehaviour:2,glyphBounds:'{{0, 0}, {'+s.w+', '+s.h+'}}'};
  }
  let points, cls, closed=true;
  if(s.type==='path') {
    cls='shapePath'; closed=s.d.endsWith('Z');
    points=[...s.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(m=>point(+m[1]/s.w,+m[2]/s.h));
  } else if(s.type==='ellipse') {
    cls='oval';
    const k=.276142375, nodes=[
      [.5,0,.5-k,0,.5+k,0],[1,.5,1,.5-k,1,.5+k],
      [.5,1,.5+k,1,.5-k,1],[0,.5,0,.5+k,0,.5-k],
    ];
    points=nodes.map(([x,y,fx,fy,tx,ty])=>({ ...point(x,y),curveMode:2,hasCurveFrom:true,hasCurveTo:true,
      curveFrom:'{'+fx+', '+fy+'}',curveTo:'{'+tx+', '+ty+'}' }));
  } else {
    cls='rectangle'; points=[point(0,0,s.r||0),point(1,0,s.r||0),point(1,1,s.r||0),point(0,1,s.r||0)];
  }
  const out={...base(cls,s.x,s.y,s.w,s.h),_class:cls,style:style(s),edited:false,isClosed:closed,
    pointRadiusBehaviour:0,points};
  if(cls==='rectangle') Object.assign(out,{fixedRadius:s.r||0,hasConvertedToNewRoundCorners:false,needsConvertionToNewRoundCorners:false});
  return out;
}
async function main() {
  const pageId=id();
  const boards=frames.map((s,i)=>({...base(s.name,(i%5)*438,Math.floor(i/5)*916,s.width,s.height),
    _class:'artboard',backgroundColor:color('#FFFFFF'),hasBackgroundColor:false,includeBackgroundColorInExport:true,
    isFlowHome:false,resizesContent:false,hasClickThrough:true,layers:s.shapes.map(shape)}));
  const ruler={_class:'rulerData',base:0,guides:[]};
  const page={...base('komment · Canva handoff',0,0,0,0),do_objectID:pageId,_class:'page',hasClickThrough:true,
    horizontalRulerData:ruler,verticalRulerData:ruler,layers:boards};
  const meta={commit:'',pagesAndArtboards:{[pageId]:{name:page.name,artboards:Object.fromEntries(boards.map(b=>[b.do_objectID,{name:b.name}]))}},
    version:146,compatibilityVersion:99,app:'com.bohemiancoding.sketch3',autosaved:0,variant:'NONAPPSTORE',
    created:{commit:'',appVersion:'100.0',build:200000,app:'com.bohemiancoding.sketch3',compatibilityVersion:99,version:146,variant:'NONAPPSTORE'},
    saveHistory:[],appVersion:'100.0',build:200000};
  const document={_class:'document',do_objectID:id(),assets:{_class:'assetCollection',do_objectID:id(),
    colorAssets:[],gradientAssets:[],images:[],colors:[],gradients:[],exportPresets:[]},colorSpace:1,currentPageIndex:0,
    foreignLayerStyles:[],foreignSymbols:[],foreignTextStyles:[],layerStyles:{_class:'sharedStyleContainer',objects:[]},
    layerTextStyles:{_class:'sharedTextStyleContainer',objects:[]},perDocumentLibraries:[],pages:[page]};
  const filepath=path.join(__dirname,'komment-for-figma.sketch');
  await toFile({filepath,contents:{document,meta,user:{document:{pageListHeight:100,pageListCollapsed:1}},workspace:{}}});
  // The writer uses platform separators for archive entries on Windows.
  const original=new AdmZip(filepath), normalized=new AdmZip();
  for(const entry of original.getEntries()) if(!entry.isDirectory)
    normalized.addFile(entry.entryName.replace(/\\/g,'/'),entry.getData());
  normalized.writeZip(filepath);
  const check=await fromFile(filepath);
  if(check.contents.document.pages[0].layers.length!==frames.length) throw Error('Sketch round-trip failed');
  console.log('Wrote '+frames.length+' editable artboards to '+filepath);
}
main().catch(e=>{console.error(e);process.exitCode=1;});
