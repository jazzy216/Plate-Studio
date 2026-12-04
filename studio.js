'use strict';
const byId = id => document.getElementById(id);
const blendModes = new Map(Object.entries({
  normal:'source-over', multiply:'multiply', screen:'screen', overlay:'overlay', darken:'darken',
  lighten:'lighten', 'color dodge':'color-dodge', 'color burn':'color-burn', 'hard light':'hard-light',
  'soft light':'soft-light', difference:'difference', exclusion:'exclusion', hue:'hue',
  saturation:'saturation', color:'color', luminosity:'luminosity'
}));
let title = 'Chroma Study';
let busy = false;
function surface(w,h) {
  const c=document.createElement('canvas'); c.width=w; c.height=h; return c;
}
function checkSize(w,h) {
  if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w*h>32000000||Math.max(w,h)>16384)
    throw Error('This document exceeds the 32-megapixel or 16,384-pixel side limit.');
}
function download(blob, filename) {
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob); link.download=filename;
  document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
function status(message) {byId('status').textContent=message}
async function run(fn) {
  if(busy) return;
  busy=true;
  try {await fn()} catch(e){status(e.message || 'The file operation failed.'); alert(e.message || 'The file operation failed.')}
  finally {busy=false}
}
function project(w,h,parts) {
  return {info:{width:w,height:h,version:'4.14.3',layer_active:parts.length},layers:parts.map((p,i)=>({
    id:i+1,order:i+1,type:'image',name:p.name,x:p.x??0,y:p.y??0,width:p.canvas.width,height:p.canvas.height,
    width_original:p.canvas.width,height_original:p.canvas.height,visible:!p.hidden,
    opacity:Math.round((p.opacity??1)*100),composition:blendModes.get(p.blendMode)||'source-over'
  })),data:parts.map((p,i)=>({id:i+1,data:p.canvas.toDataURL()}))};
}
function sample() {
  const w=960,h=620;
  const paper=surface(w,h), ink=surface(w,h), label=surface(w,h);
  const a=paper.getContext('2d');a.fillStyle='#f0e8d6';a.fillRect(0,0,w,h);
  const g=ink.getContext('2d');
  // Draw a ruled, twisting ribbon, sorting its rings in depth.
  const rings=[];
  for(let i=0;i<360;i++){
    const t=i/360*Math.PI*2, s=Math.sin(t), c=Math.cos(t);
    const cx=563+204*c+63*Math.sin(2*t), cy=290+124*s-72*Math.sin(2*t);
    const angle=t+0.9*Math.sin(t*2);
    rings.push({cx,cy,dx:65*Math.cos(angle),dy:74*Math.sin(angle)+36,depth:Math.cos(t-.6),t});
  }
  rings.sort((a,b)=>a.depth-b.depth);
  for(const r of rings){
    const {cx,cy,dx,dy,t}=r;g.beginPath();g.moveTo(cx-dx,cy-dy);
    g.bezierCurveTo(cx-dx*.35-52,cy-dy*.55-32,cx+dx*.62+36,cy+dy*.55+45,cx+dx,cy+dy);
    g.lineWidth=2.2;g.strokeStyle='hsl('+ (12+16*(1+Math.sin(t))) +' 84% '+ (31+17*(1+Math.cos(t-.8))) +'%)';g.stroke();
  }
  const b=label.getContext('2d'); b.fillStyle='#292722';b.strokeStyle='#686258';
  b.font='bold 16px monospace';b.fillText('PLATE  /  FORM STUDIES',45,46);b.textAlign='right';b.fillText('SERIES  01',915,46);
  b.beginPath();b.moveTo(45,66);b.lineTo(915,66);b.moveTo(45,555);b.lineTo(915,555);b.stroke();
  b.textAlign='left';b.font='italic 88px Georgia';b.fillText('Chroma',39,451);b.fillText('Study',39,528);
  b.font='14px monospace';b.fillText('OPTICAL FORMS',45,589);b.textAlign='right';b.fillText('LINE  /  COLOR  /  MOTION',915,589);
  return project(w,h,[{name:'Paper',canvas:paper},{name:'Ribbon engraving',canvas:ink},{name:'Typography',canvas:label}]);
}
async function loadDoc(doc,name) {
  await FileOpen.load_json(doc);
  title=name;byId('document-label').textContent=name;
  byId('zoom_fit')?.click();status(AppConfig.WIDTH+' × '+AppConfig.HEIGHT+' px  ·  '+AppConfig.layers.length+' layers');
}
async function openPSD(file) {
  const data=await file.arrayBuffer(), header=new DataView(data);
  if(header.byteLength<26||header.getUint32(0)!==0x38425053||header.getUint16(4)!==1) throw Error('Choose a standard PSD file.');
  checkSize(header.getUint32(18),header.getUint32(14));
  const psd=agPsd.readPsd(data,{skipThumbnail:true});
  const children=psd.children||[];
  const complex=children.some(l=>l.children||l.mask||l.vectorMask||l.vectorStroke||l.vectorFill||l.text||l.effects||l.adjustment||l.placedLayer||l.clipping||l.fillOpacity<1||!l.canvas||!blendModes.has(l.blendMode||'normal'));
  let parts=children;
  if(complex||!parts.length) {
    if(!psd.canvas) throw Error('This PSD needs a merged compatibility preview. Save it with compatibility enabled in the source editor.');
    if(complex&&!confirm('This PSD uses advanced layers. Open its merged preview as one raster layer? Cancel keeps your current document.')) return;
    parts=[{name:'Merged preview',canvas:psd.canvas}];
  }
  await loadDoc(project(psd.width,psd.height,parts.map(l=>({...l,x:l.left,y:l.top}))),file.name);
}
async function openDocument(file) {
  if(!file)return;
  if(/\.psd$/i.test(file.name))return openPSD(file);
  if(/\.json$/i.test(file.name)){
    const doc=JSON.parse(await file.text());checkSize(doc.info?.width,doc.info?.height);
    if(!doc.layers?.length||!Array.isArray(doc.data))throw Error('Choose a layered Plate Studio or miniPaint JSON project.');
    return loadDoc(doc,file.name);
  }
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();checkSize(img.naturalWidth,img.naturalHeight);
    const c=surface(img.naturalWidth,img.naturalHeight);c.getContext('2d').drawImage(img,0,0);
    await loadDoc(project(c.width,c.height,[{name:file.name,canvas:c}]),file.name);
  }finally{URL.revokeObjectURL(url)}
}
function savePSD() {
  const {WIDTH:w,HEIGHT:h}=AppConfig;checkSize(w,h);
  const layers=AppConfig.layers.filter(l=>l.type).sort((a,b)=>a.order-b.order);
  if(!layers.length)throw Error('Add a layer before exporting a PSD.');
  if(w*h*layers.length>90000000)throw Error('This layer stack is too large for PSD export. Save a JSON project or reduce its dimensions.');
  const reverse=new Map(Array.from(blendModes,([k,v])=>[v,k]));
  const composite=surface(w,h);Layers.convert_layers_to_canvas(composite.getContext('2d'),null,false);
  const unsupported=layers.some(l=>!reverse.has(l.composition));
  if(unsupported && !confirm('This document uses compositing that PSD raster layers cannot reproduce. Export the visible result as one merged layer?'))return;
  const children=unsupported?[{name:'Merged image',canvas:composite}]:layers.map(l=>{
    const c=surface(w,h);
    Layers.render_object(c.getContext('2d'),{...l,visible:true},false);
    return {name:l.name,canvas:c,opacity:l.opacity/100,hidden:!l.visible,blendMode:reverse.get(l.composition)};
  });
  const bytes=agPsd.writePsd({width:w,height:h,canvas:composite,children},{trimImageData:true});
  download(new Blob([bytes],{type:'application/octet-stream'}),baseName()+'.psd');status('PSD exported');
}
function baseName(){return title.replace(/\.(psd|json|png|jpe?g|webp|gif|bmp)$/i,'')||'Untitled'}
function saveProject(){
  download(new Blob([FileSave.export_as_json()],{type:'application/json'}),baseName()+'.json');status('Layered project saved');
}
window.addEventListener('load',()=>{
  const picker=byId('studio-file');
  byId('engine').onclick=()=>{
    const panel=byId('online'), button=byId('engine');
    panel.hidden=!panel.hidden;
    document.body.classList.toggle('online-mode',!panel.hidden);
    button.setAttribute('aria-pressed',String(!panel.hidden));
    button.textContent=panel.hidden?'Photopea online':'Return to Plate Studio';
    const frame=panel.querySelector('iframe');
    if(!panel.hidden&&!frame.hasAttribute('src'))frame.src='https://www.photopea.com/';
    if(!panel.hidden)frame.focus();
  };
  new MutationObserver(()=>{
    if(!busy)status(AppConfig.WIDTH+' × '+AppConfig.HEIGHT+' px  ·  '+AppConfig.layers.length+' layers');
    if(State.action_history[State.action_history_index-1]?.action_id==='new_file'){
      title='Untitled';byId('document-label').textContent=title;
    }
  }).observe(byId('layers_base'),{subtree:true,childList:true});
  byId('open-doc').onclick=()=>picker.click();
  byId('export-doc').onclick=()=>run(savePSD);
  byId('save-doc').onclick=()=>run(saveProject);
  byId('guide').onclick=()=>byId('help').showModal();
  picker.onchange=()=>{const f=picker.files[0];picker.value='';run(()=>openDocument(f))};
  FileOpen.open_file=()=>picker.click();
  window.addEventListener('drop',e=>{
    const file=e.dataTransfer?.files[0];
    if(file&&/\.psd$/i.test(file.name)){e.preventDefault();e.stopImmediatePropagation();run(()=>openPSD(file))}
  },true);
  window.addEventListener('keydown',e=>{
    if(!(e.ctrlKey||e.metaKey)||e.altKey)return;
    const key=e.key.toLowerCase();
    if(key==='s'||key==='o'){
      e.preventDefault();e.stopImmediatePropagation();
      if(key==='o')picker.click();else if(e.shiftKey)FileSave.export();else run(saveProject);
    }
  },true);
  run(()=>loadDoc(sample(),'Chroma Study'));
});
