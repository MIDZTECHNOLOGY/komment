// Appended to the generated screen data by build.js.
function rgb(hex) {
  return { r: parseInt(hex.slice(1,3),16)/255, g: parseInt(hex.slice(3,5),16)/255, b: parseInt(hex.slice(5,7),16)/255 };
}
function paints(fill) {
  if (!fill) return [];
  if (typeof fill === 'string') return [{ type: 'SOLID', color: rgb(fill) }];
  return [{ type: 'GRADIENT_LINEAR', gradientTransform: [[1,0,0],[0,1,0]],
    gradientStops: fill.gradient.map((color,i) => ({ position: i/(fill.gradient.length-1), color: { ...rgb(color), a: 1 } })) }];
}
async function run() {
  const fonts = {};
  for (const weight of ['Regular','SemiBold']) {
    try { await figma.loadFontAsync({ family:'Poppins', style:weight }); fonts[weight]={ family:'Poppins', style:weight }; }
    catch (_) {
      const fallback={ family:'Inter', style:weight === 'Regular' ? 'Regular' : 'Semi Bold' };
      await figma.loadFontAsync(fallback); fonts[weight]=fallback;
    }
  }
  const page=figma.createPage(); page.name='komment · Canva handoff';
  await figma.setCurrentPageAsync(page);
  const created=[];
  for (let i=0;i<SCREENS.length;i++) {
    const s=SCREENS[i], frame=figma.createFrame();
    frame.name=s.name; frame.resize(s.width,s.height); frame.fills=[]; frame.clipsContent=true;
    page.appendChild(frame); frame.x=(i%5)*438; frame.y=Math.floor(i/5)*916; created.push(frame);
    for (const shape of s.shapes) {
      let n;
      if (shape.type==='text') {
        n=figma.createText(); n.fontName=fonts[shape.weight] || fonts.Regular;
        n.fontSize=shape.size; n.lineHeight={unit:'PIXELS',value:shape.lineHeight};
        n.characters=shape.value; n.textAutoResize='NONE';
        n.textAlignHorizontal=shape.align; n.textAlignVertical='TOP'; n.resize(shape.w,shape.h);
        n.fills=paints(shape.color); n.name=shape.value.replace(/\n/g,' ').slice(0,70);
      } else if (shape.type==='path') {
        n=figma.createVector(); n.vectorPaths=[{windingRule:'NONZERO',data:shape.d}];
        n.fills=paints(shape.fill);
        if (shape.stroke && shape.sw) { n.strokes=paints(shape.stroke); n.strokeWeight=shape.sw; n.strokeCap='ROUND'; n.strokeJoin='ROUND'; }
        n.name='Vector';
      } else {
        n=shape.type==='ellipse' ? figma.createEllipse() : figma.createRectangle();
        n.resize(shape.w,shape.h); n.fills=paints(shape.fill);
        if (shape.r) n.cornerRadius=shape.r;
        if (shape.stroke && shape.sw) { n.strokes=paints(shape.stroke); n.strokeWeight=shape.sw; }
        n.name=shape.type==='ellipse'?'Circle':'Surface';
      }
      frame.appendChild(n); n.x=shape.x; n.y=shape.y;
      if (shape.opacity !== undefined) n.opacity=shape.opacity;
    }
  }
  figma.viewport.scrollAndZoomIntoView(created.slice(0,3));
  figma.closePlugin('Created '+created.length+' editable komment frames.');
}
run().catch(error => figma.closePlugin('Could not finish creating frames: '+String(error)));
