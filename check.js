
(()=>{
const $=id=>document.getElementById(id);
const UA=navigator.userAgent;
const LOW=(/iPhone|iPad|iPod/.test(UA)&&/OS (9|10|11|12|13)_/.test(UA))||!!(navigator.deviceMemory&&navigator.deviceMemory<=2)||!window.PointerEvent;
let W=LOW?1280:1280,H=LOW?720:720;
let frames=[],meta=[],fi=0,li=0,layerN=0;
let tool='pen',color='#1b1f2a',size=6,alpha=1,smooth=4,fillShape=false;
let onionN=1,onionOpacity=.42,playing=false,onion=true,loop=true,fps=12,raf=0,lastT=0;
let zoom=1,panX=0,panY=0,autoFit=true;let safeGuides=false;
const undoS=[],redoS=[];
const stage=$('stage'),view=$('view'),paper=$('paper'),comp=$('comp'),onionC=$('onion'),live=$('live'),strip=$('strip');
[paper,comp,onionC,live].forEach(c=>{c.width=W;c.height=H});
view.style.width=W+'px';view.style.height=H+'px';
paper.style.zIndex=0;onionC.style.zIndex=1;comp.style.zIndex=2;live.style.zIndex=3;
const cx=comp.getContext('2d',{willReadFrequently:true}),ox=onionC.getContext('2d'),lx=live.getContext('2d');
const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
function changeCanvasSize(nw,nh,mode='scale'){nw=Math.round(clamp(nw,64,4096));nh=Math.round(clamp(nh,64,4096));if(nw===W&&nh===H)return;commitFloat();if(playing)stop();const ow=W,oh=H;frames.forEach(f=>f.layers.forEach(c=>{const z=document.createElement('canvas');z.width=nw;z.height=nh;const g=z.getContext('2d');if(mode==='scale')g.drawImage(c,0,0,nw,nh);else g.drawImage(c,Math.round((nw-ow)/2),Math.round((nh-oh)/2));c.width=nw;c.height=nh;c.getContext('2d').drawImage(z,0,0)}));W=nw;H=nh;[paper,comp,onionC,live,$('ui')].forEach(c=>{if(c){c.width=W;c.height=H}});view.style.width=W+'px';view.style.height=H+'px';panX=panY=0;autoFit=true;render();requestAnimationFrame(fit);markDirty();toast('Canvas resized to '+W+' × '+H+(mode==='scale'?' (artwork scaled)':' (artwork centered)'))}
const tmp=mk(),tx=tmp.getContext('2d');
let toastT=0;
function toast(m){const t=$('toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2400)}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

/* ---------- model ---------- */
const cloneMeta=m=>m.map(x=>({name:x.name,visible:x.visible,opacity:x.opacity==null?1:x.opacity,depth:x.depth==null?1:x.depth,locked:!!x.locked,object:!!x.object,groupId:x.groupId||null,groupName:x.groupName||null}));
const cloneFx=x=>x?Object.assign({},x):null;
const mkFrame=base=>{base=base||meta;return{layers:base.map(()=>mk()),meta:cloneMeta(base),hold:1,fx:null}};
const fxc=mk(),fxg=fxc.getContext('2d');
const FILTER_OK=(()=>{try{return 'filter' in fxg}catch(_){return false}})();
const colorFx=fx=>!!fx&&(fx.bri!==100||fx.con!==100||fx.sat!==100||fx.hue!==0||fx.blur>0||fx.op!==100||fx.inv);
const fxActive=fx=>!!fx&&(colorFx(fx)||fx.rot!==0||fx.zoom!==100||fx.fh||fx.fv);
function drawFrame(g,f,edit){camNow=edit?null:camFor(f);try{drawFrame0(g,f,edit)}finally{camNow=null}}
function drawFrame0(g,f,edit){
  const fx=f.fx;
  if(!(edit?colorFx(fx):fxActive(fx))){drawLayers(g,f);return}
  fxg.clearRect(0,0,W,H);drawLayers(fxg,f);
  g.save();
  if(FILTER_OK)g.filter='brightness('+fx.bri+'%) contrast('+fx.con+'%) saturate('+fx.sat+'%) hue-rotate('+fx.hue+'deg) blur('+fx.blur+'px)'+(fx.inv?' invert(1)':'');
  g.globalAlpha=fx.op/100;
  if(!edit){g.translate(W/2,H/2);g.rotate(fx.rot*Math.PI/180);g.scale((fx.fh?-1:1)*fx.zoom/100,(fx.fv?-1:1)*fx.zoom/100);g.translate(-W/2,-H/2)}
  g.drawImage(fxc,0,0);g.restore();
}
function tint(f,col){tx.globalCompositeOperation='source-over';tx.clearRect(0,0,W,H);drawFrame(tx,f,true);tx.globalCompositeOperation='source-atop';tx.fillStyle=col;tx.fillRect(0,0,W,H);tx.globalCompositeOperation='source-over';return tmp}
function render(){
  cx.clearRect(0,0,W,H);drawFrame(cx,frames[fi],!playing);
  ox.clearRect(0,0,W,H);
  if(onion&&!playing){
    for(let k=1;k<=onionN;k++){
      ox.globalAlpha=onionOpacity/k;
      if(fi-k>=0)ox.drawImage(tint(frames[fi-k],'#ff3b6b'),0,0);
      if(fi+k<frames.length)ox.drawImage(tint(frames[fi+k],'#2f7bff'),0,0);
    }
    ox.globalAlpha=1;
  }
  hud();
}
function hud(){$('hud').textContent='Frame '+(fi+1)+' / '+frames.length+'  ·  '+(meta[li]?meta[li].name:'')+'  ·  '+Math.round(zoom*100)+'%'}

/* ---------- timeline ---------- */
function thumb(i){
  const el=strip.children[i];if(!el)return;
  const c=el.querySelector('canvas'),g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.save();g.scale(c.width/W,c.height/H);drawFrame(g,frames[i]);g.restore();markDirty();
}
function thumbs(){for(let i=0;i<frames.length;i++)thumb(i)}
function buildStrip(){
  strip.textContent='';
  frames.forEach((f,i)=>{
    const d=document.createElement('div');d.className='fr'+(i===fi?' sel':'');
    const c=document.createElement('canvas');c.width=192;c.height=108;
    const l=document.createElement('div');l.textContent=(i+1)+(f.hold>1?' ×'+f.hold:'')+(f.cam?' 🎥':'');
    d.append(c,l);if(typeof fsel!=='undefined'&&fsel.has(f))d.classList.add('msel');d.onclick=e=>{fselClick(i,e)};
    strip.append(d);
  });
  thumbs();drawWave();syncHold();if(typeof fselPaint==='function')fselPaint();
}
function setFrame(n){
  commitFloat();const prev=meta[li]&&meta[li].name;
  fi=clamp(n,0,frames.length-1);meta=frames[fi].meta;
  let k=-1;if(prev)for(let q=0;q<meta.length;q++)if(meta[q].name===prev){k=q;break}
  li=k>=0?k:Math.min(li,meta.length-1);
  [...strip.children].forEach((el,i)=>el.classList.toggle('sel',i===fi));
  syncHold();const el=strip.children[fi];if(el)el.scrollIntoView({block:'nearest',inline:'nearest'});
  if(!playing)buildLayers();
  if(!$('fxd').hidden)syncFx();
  camPanelSync();
  render();
}
const frameOp=o=>{undoS.push(o);redoS.length=0;if(undoS.length>60)undoS.shift()};
function addBlank(){const nf=mkFrame(frames[fi].meta);frames.splice(fi+1,0,nf);frameOp({t:'ins',frame:nf,at:fi+1});buildStrip();setFrame(fi+1)}
function dupFrame(){
  const src=frames[fi],f={layers:src.layers.map(c=>{const n=mk();n.getContext('2d').drawImage(c,0,0);return n}),meta:cloneMeta(src.meta),hold:src.hold||1,fx:cloneFx(src.fx)};
  frames.splice(fi+1,0,f);frameOp({t:'ins',frame:f,at:fi+1});buildStrip();setFrame(fi+1);
}
function delFrame(){
  if(frames.length<2){toast('A project needs at least one frame');return}
  commitFloat();const at=fi,f=frames.splice(at,1)[0];frameOp({t:'del',frame:f,at});
  buildStrip();setFrame(Math.min(at,frames.length-1));toast('Frame deleted. Press Undo to bring it back.');
}
function moveFrame(d){
  const j=fi+d;if(j<0||j>=frames.length)return;
  commitFloat();[frames[fi],frames[j]]=[frames[j],frames[fi]];frameOp({t:'mv',a:fi,b:j});buildStrip();setFrame(j);
}

/* ---------- layers ---------- */
const multiLayers=new Set();
function updateLayerGroupButtons(){const a=$('laygroup'),b=$('layungroup');if(a){a.disabled=multiLayers.size<2;a.title=multiLayers.size+' layers selected — group only when you click Group'}if(b){b.disabled=!([...multiLayers].some(i=>meta[i]&&meta[i].groupId));b.title='Ungroup selected group members'}}
function metaSnapshot(){return meta.map(m=>({groupId:m.groupId||null,groupName:m.groupName||null}))}
function applyGroupMeta(snap){snap.forEach((v,i)=>{if(meta[i]){meta[i].groupId=v.groupId||null;meta[i].groupName=v.groupName||null}});buildLayers();updateLayerGroupButtons();render();markDirty()}
function groupLayers(){
  commitFloat();if(multiLayers.size<2){toast('Ctrl-click at least two layers first');return}
  const before=metaSnapshot(),id='grp-'+Date.now().toString(36),name='Group '+(1+meta.filter(m=>m.groupId).length);
  for(const i of multiLayers)if(meta[i]){meta[i].groupId=id;meta[i].groupName=name;}
  const after=metaSnapshot();undoS.push({t:'meta',before,after});redoS.length=0;
  buildLayers();updateLayerGroupButtons();markDirty();toast('Grouped '+multiLayers.size+' layers as '+name+' — Undo reverses this');
}
function ungroupLayers(){
  commitFloat();const ids=new Set([...multiLayers].map(i=>meta[i]&&meta[i].groupId).filter(Boolean));if(!ids.size){toast('Select grouped layers first');return}
  const before=metaSnapshot();for(const m of meta)if(ids.has(m.groupId)){m.groupId=null;m.groupName=null}const after=metaSnapshot();undoS.push({t:'meta',before,after});redoS.length=0;
  buildLayers();updateLayerGroupButtons();markDirty();toast('Ungrouped — Undo reverses this');
}
$('laygroup').onclick=groupLayers;$('layungroup').onclick=ungroupLayers;
function buildLayers(){
  const box=$('layerlist');box.textContent='';const lo=$('lopa');if(lo&&meta[li])lo.value=Math.round((meta[li].opacity==null?1:meta[li].opacity)*100);const ldp=$('ldepth');if(ldp&&meta[li])ldp.value=Math.round((meta[li].depth==null?1:meta[li].depth)*100);
  for(let i=meta.length-1;i>=0;i--){
    const row=document.createElement('div');row.className='layer'+(i===li?' sel':'')+(meta[i].object?' object':'')+(multiLayers.has(i)?' multisel':'');
    const v=document.createElement('button');v.textContent=meta[i].visible?'●':'○';v.title='Show or hide';
    v.onclick=e=>{e.stopPropagation();meta[i].visible=!meta[i].visible;buildLayers();render();thumbs()};
    const lk=document.createElement('button');lk.textContent=meta[i].locked?'🔒':'🔓';lk.title=meta[i].locked?'Unlock layer':'Lock layer';lk.onclick=e=>{e.stopPropagation();meta[i].locked=!meta[i].locked;buildLayers();markDirty();toast(meta[i].locked?'Layer locked':'Layer unlocked')};
    const n=document.createElement('span');n.textContent=(meta[i].groupId?'▸ '+(meta[i].groupName||'Group')+' / ':'')+meta[i].name;n.title='Double-click to rename';
    n.ondblclick=e=>{e.stopPropagation();const inp=document.createElement('input');inp.value=meta[i].name;inp.maxLength=24;inp.setAttribute('aria-label','Layer name');inp.style.cssText='flex:1;min-width:0;width:100%';n.replaceWith(inp);inp.focus();inp.select();let done=false;const fin=()=>{if(done)return;done=true;meta[i].name=inp.value.trim()||meta[i].name;buildLayers();hud();markDirty()};inp.onblur=fin;inp.onclick=ev=>ev.stopPropagation();inp.onkeydown=ev=>{ev.stopPropagation();if(ev.key==='Enter')fin()}};
    const up=document.createElement('button');up.textContent='▲';up.title='Move up';
    up.onclick=e=>{e.stopPropagation();moveLayer(i,1)};
    const dn=document.createElement('button');dn.textContent='▼';dn.title='Move down';
    dn.onclick=e=>{e.stopPropagation();moveLayer(i,-1)};
    row.append(v,lk,n,up,dn);row.onclick=e=>{commitFloat();
      // Plain-clicking a member of an explicitly-created group selects that
      // group as a unit in the layer manager. Modifier-click remains manual
      // additive selection, so groups are never created automatically.
      if(e.ctrlKey||e.metaKey){if(multiLayers.has(i))multiLayers.delete(i);else multiLayers.add(i);li=i;}
      else if(e.shiftKey){const anchor=li,lo=Math.min(anchor,i),hi=Math.max(anchor,i);multiLayers.clear();for(let q=lo;q<=hi;q++)multiLayers.add(q);li=i;}
      else if(meta[i].groupId){multiLayers.clear();meta.forEach((m,q)=>{if(m.groupId===meta[i].groupId)multiLayers.add(q)});li=i;}
      else{multiLayers.clear();li=i;}
      buildLayers();hud();updateLayerGroupButtons()};
    box.append(row);
  }updateLayerGroupButtons();
}
function moveLayer(i,d){
  commitFloat();
  const j=i+d,f=frames[fi];if(j<0||j>=meta.length)return;
  [meta[i],meta[j]]=[meta[j],meta[i]];[f.layers[i],f.layers[j]]=[f.layers[j],f.layers[i]];
  if(li===i)li=j;else if(li===j)li=i;
  buildLayers();render();thumbs();
}
function addLayer(all){
  commitFloat();const name='Layer '+(++layerN);
  (all===true?frames:[frames[fi]]).forEach(f=>{f.meta.push({name,visible:true,opacity:1});f.layers.push(mk())});
  li=meta.length-1;buildLayers();render();thumbs();
}
function delLayer(){
  commitFloat();
  if(meta.length<2){toast('Every frame needs at least one layer');return}
  meta.splice(li,1);frames[fi].layers.splice(li,1);
  li=Math.min(li,meta.length-1);buildLayers();render();thumbs();
}

/* ---------- undo ---------- */
function pushUndo(c){
  undoS.push({c,d:c.getContext('2d').getImageData(0,0,W,H)});
  if(undoS.length>(LOW?10:30))undoS.shift();redoS.length=0;
}
function structOp(s,to){
  commitFloat();
  if(s.t==='meta'){const current=metaSnapshot();applyGroupMeta(s.before);to.push({t:'meta',before:s.after,after:current});return}
  if(s.t==='del'){frames.splice(Math.min(s.at,frames.length),0,s.frame);to.push({t:'ins',frame:s.frame,at:s.at});buildStrip();setFrame(s.at);toast('Frame restored')}
  else if(s.t==='ins'){const i=frames.indexOf(s.frame);if(i<0||frames.length<2)return;frames.splice(i,1);to.push({t:'del',frame:s.frame,at:i});buildStrip();setFrame(Math.min(i,frames.length-1))}
  else if(s.t==='insN'){const i=frames.indexOf(s.list[0]);if(i<0||frames.length-s.list.length<1)return;frames.splice(i,s.list.length);to.push({t:'delN',list:s.list,at:i});buildStrip();setFrame(Math.min(i,frames.length-1))}
  else if(s.t==='delN'){frames.splice(Math.min(s.at,frames.length),0,...s.list);to.push({t:'insN',list:s.list,at:s.at});buildStrip();setFrame(s.at)}
  else if(s.t==='delM'){s.items.forEach(it=>frames.splice(Math.min(it.at,frames.length),0,it.frame));to.push({t:'insM',items:s.items});buildStrip();setFrame(s.items[0].at);toast('Frames restored')}
  else if(s.t==='insM'){const fs=s.items.map(it=>it.frame);if(frames.length-fs.length<1)return;const items=fs.map(f=>({frame:f,at:frames.indexOf(f)})).filter(it=>it.at>=0);items.sort((a,b)=>a.at-b.at);for(let k=items.length-1;k>=0;k--)frames.splice(items[k].at,1);to.push({t:'delM',items});buildStrip();setFrame(Math.min(items[0].at,frames.length-1))}
  else if(s.t==='perm'){const cur=s.slots.map(i=>frames[i]);s.slots.forEach((i,k)=>{frames[i]=s.list[k]});to.push({t:'perm',slots:s.slots,list:cur});buildStrip();setFrame(s.slots[0])}
  else if(s.t==='mv'){[frames[s.a],frames[s.b]]=[frames[s.b],frames[s.a]];to.push({t:'mv',a:s.a,b:s.b});buildStrip();setFrame(s.a)}
}
function swapStack(from,to){
  const s=from.pop();if(!s)return;
  if(s.t){structOp(s,to);return}
  const g=s.c.getContext('2d');
  to.push({c:s.c,d:g.getImageData(0,0,W,H)});g.putImageData(s.d,0,0);
  render();thumbs();
}

/* ---------- view ---------- */
function applyView(){view.style.transform='translate('+panX+'px,'+panY+'px) scale('+zoom+')';hud();drawUI()}
function fit(){
  const r=stage.getBoundingClientRect();
  zoom=Math.min((r.width-24)/W,(r.height-24)/H);if(!(zoom>0))zoom=1;
  panX=(r.width-W*zoom)/2;panY=(r.height-H*zoom)/2;applyView();
}
const onRes=()=>{sizeUI();if(autoFit)fit()};
if(window.ResizeObserver)new ResizeObserver(onRes).observe(stage);
else{window.addEventListener('resize',onRes);window.addEventListener('orientationchange',()=>setTimeout(onRes,300));setTimeout(onRes,60)}
stage.addEventListener('wheel',e=>{
  e.preventDefault();autoFit=false;
  const r=stage.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top;
  const nz=clamp(zoom*Math.exp(-e.deltaY*0.0015),.1,8),k=nz/zoom;
  panX=mx-(mx-panX)*k;panY=my-(my-panY)*k;zoom=nz;applyView();
},{passive:false});

/* Wheel behaviour: panels scroll independently; vertical wheel input can move overflowing horizontal strips. */
document.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return;
  const el=e.target&&e.target.closest&&e.target.closest('#top,#tools,#opts,#layerlist,#layers,#time,#tbar,#stripwrap,#strip,.sheet,.card,.fpanel,#multiAudPanel');
  if(!el||el===stage)return;
  const cs=getComputedStyle(el),ox=cs.overflowX,oy=cs.overflowY;
  const hasX=(ox==='auto'||ox==='scroll')&&el.scrollWidth>el.clientWidth+2;
  const hasY=(oy==='auto'||oy==='scroll')&&el.scrollHeight>el.clientHeight+2;
  // Shift-wheel explicitly pans horizontally; otherwise, vertically-only panels
  // consume wheel events and horizontal-only strips convert wheel Y to X.
  if(hasX&&(e.shiftKey||(!hasY&&Math.abs(e.deltaY)>Math.abs(e.deltaX)))){el.scrollLeft+=e.shiftKey?(e.deltaX||e.deltaY):e.deltaY;e.preventDefault();}
  else if(hasY&&!hasX){el.scrollTop+=e.deltaY;e.preventDefault();}
},{passive:false,capture:true});

/* ---------- tools ---------- */
const ICONS={
  sel:'M5 3l13 8-6 1.500 3.500 7-3 1.500-3.500-7L5 18z',
  lasso:'M12 4C7 4 3.500 6 3.500 9s3.500 5 8.500 5 8.500-2 8.500-5S17 4 12 4z M9 14.500c0 3 2 4.500 3.500 5.500',
  marq:'M4 4h3 M10.500 4h3 M17 4h3v3 M20 10.500v3 M20 17v3h-3 M13.500 20h-3 M7 20H4v-3 M4 13.500v-3 M4 7V4',
  pen:'M4 20l1-4L16 5l3 3L8 19z M14 7l3 3',
  eraser:'M4 15l8-8 6 6-5 5H8z M12 19h8',
  line:'M5 19L19 5',
  rect:'M5 6h14v12H5z',
  ellipse:'M3 12a9 6 0 1 0 18 0a9 6 0 1 0-18 0',
  fill:'M5 12l6-7 8 8-7 6z M20 17c1 1.5 1 3 0 3s-1-1.500 0-3',
  pick:'M14 4l6 6-3 3-6-6z M11 7l-7 7v4h4l7-7',
  hand:'M8 13V6a1.500 1.500 0 013 0v5 M11 11V4.500a1.500 1.500 0 013 0V11 M14 11V6a1.500 1.500 0 013 0v7c0 4-2 7-6 7-3 0-4.500-2-5.500-4l-1.500-3a1.500 1.500 0 012.500-1.500L8 14'
};
const TOOLS=[['sel','Select objects (V or Esc)'],['pen','Pen (B)'],['eraser','Eraser (E)'],['line','Line (L)'],['rect','Rectangle (R)'],['ellipse','Ellipse (O)'],['fill','Fill (G)'],['pick','Pick colour (I)'],['lasso','Lasso select (S)'],['marq','Rectangle select (M)'],['hand','Pan (H)']];
const KEYS={b:'pen',e:'eraser',l:'line',r:'rect',o:'ellipse',g:'fill',i:'pick',h:'hand',s:'lasso',m:'marq',v:'sel'};
function setTool(t){
  if(flt&&t!=='hand')commitFloat();
  tool=t;applyToolSettings(t);stage.style.cursor=t==='hand'?'grab':t==='sel'?'default':'crosshair';
  [...$('tools').querySelectorAll('button[data-t]')].forEach(b=>b.classList.toggle('on',b.dataset.t===t));
}
(function buildTools(){
  const box=$('tools');
  TOOLS.forEach(([t,title])=>{
    const b=document.createElement('button');b.dataset.t=t;b.title=title;b.setAttribute('aria-label',title);
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+ICONS[t]+'"/></svg>';
    b.onclick=()=>setTool(t);box.append(b);
  });
  const ci=document.createElement('input');ci.type='color';ci.id='color';ci.value=color;ci.title='Colour';
  ci.oninput=()=>{color=ci.value};box.append(ci);
  ['#1b1f2a','#e8472f','#f5a623','#2fa84f','#2f7bff','#8b5cf6','#ffffff'].forEach(c=>{
    const s=document.createElement('button');s.style.cssText='width:20px;height:20px;min-height:20px;padding:0;background:'+c;
    s.title=c;s.onclick=()=>{color=c;ci.value=c;useColor(c)};box.append(s);
  });
})();
$('size').oninput=e=>{size=+e.target.value;$('sizev').textContent=size};
$('alpha').oninput=e=>{alpha=e.target.value/100};
$('brush').onchange=e=>{brush=e.target.value};$('pressure').onchange=e=>{pressureOn=e.target.checked};
$('smooth').oninput=e=>{smooth=+e.target.value};
$('fillshape').onchange=e=>{fillShape=e.target.checked};

/* ---------- drawing ---------- */
const hexRGB=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function dot(g,p,w){g.beginPath();g.arc(p.x,p.y,w/2,0,Math.PI*2);g.fill()}
function seg(g,a,b,w){g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
function shape(g,t,a,b,w){
  g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.strokeStyle=color;g.fillStyle=color;g.beginPath();
  if(t==='line'){g.moveTo(a.x,a.y);g.lineTo(b.x,b.y)}
  else if(t==='rect')g.rect(a.x,a.y,b.x-a.x,b.y-a.y);
  else g.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.abs(b.x-a.x)/2,Math.abs(b.y-a.y)/2,0,0,Math.PI*2);
  if(fillShape&&t!=='line')g.fill();
  g.stroke();
}
function floodFill(L,sx,sy){
  sx=Math.floor(sx);sy=Math.floor(sy);if(sx<0||sy<0||sx>=W||sy>=H)return;
  const g=L.getContext('2d'),img=g.getImageData(0,0,W,H),d=img.data;
  const [r,gr,b]=hexRGB(color),a=Math.round(alpha*255);
  const i0=(sy*W+sx)*4,tr=d[i0],tg=d[i0+1],tb=d[i0+2],ta=d[i0+3];
  if(ta===a&&tr===r&&tg===gr&&tb===b)return;
  const match=i=>Math.abs(d[i]-tr)+Math.abs(d[i+1]-tg)+Math.abs(d[i+2]-tb)+Math.abs(d[i+3]-ta)<=48;
  const seen=new Uint8Array(W*H),st=[sx,sy];
  while(st.length){
    const y=st.pop();let x=st.pop();
    while(x>=0&&!seen[y*W+x]&&match((y*W+x)*4))x--;
    x++;let up=false,dn=false;
    while(x<W&&!seen[y*W+x]&&match((y*W+x)*4)){
      seen[y*W+x]=1;
      if(y>0){const m=!seen[(y-1)*W+x]&&match(((y-1)*W+x)*4);if(m&&!up){st.push(x,y-1);up=true}else if(!m)up=false}
      if(y<H-1){const m=!seen[(y+1)*W+x]&&match(((y+1)*W+x)*4);if(m&&!dn){st.push(x,y+1);dn=true}else if(!m)dn=false}
      x++;
    }
  }
  const out=new Uint8Array(W*H);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const p=y*W+x;
    if(seen[p]||(x>0&&seen[p-1])||(x<W-1&&seen[p+1])||(y>0&&seen[p-W])||(y<H-1&&seen[p+W]))out[p]=1;
  }
  for(let p=0;p<W*H;p++)if(out[p]){const i=p*4;d[i]=r;d[i+1]=gr;d[i+2]=b;d[i+3]=a}
  g.putImageData(img,0,0);
}

/* ---------- pointer input ---------- */
const ptrs=new Map();
let drawing=null,pinch=null,panning=null;
const world=e=>{const r=stage.getBoundingClientRect();return{x:(e.clientX-r.left-panX)/zoom,y:(e.clientY-r.top-panY)/zoom}};
let brush='round',pressureOn=true;
const widthOf=e=>size*(pressureOn&&e.pointerType==='pen'&&e.pressure>0?Math.max(.2,e.pressure*1.7):1);
function brushSeg(g,a,b,w){
  if(brush==='round'){g.strokeStyle=color;seg(g,a,b,w);return}
  const len=Math.hypot(b.x-a.x,b.y-a.y),sp=Math.max(.8,w*(brush==='soft'?.1:brush==='pencil'?.35:.12)),n=Math.max(1,Math.ceil(len/sp)),c=hexRGB(color);
  g.save();g.fillStyle=color;
  for(let i=0;i<=n;i++){
    const t=n?i/n:0,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
    if(brush==='soft'){const r=w*.75,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba('+c+',.30)');gr.addColorStop(1,'rgba('+c+',0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
    else if(brush==='pencil'){g.globalAlpha=.55;const k=Math.max(2,Math.round(w*.6));for(let j=0;j<k;j++){const ang=Math.random()*6.283,r=Math.sqrt(Math.random())*w*.5;g.beginPath();g.arc(x+Math.cos(ang)*r,y+Math.sin(ang)*r,Math.random()*.7+.4,0,7);g.fill()}g.globalAlpha=1}
    else if(brush==='chisel'){g.save();g.translate(x,y);g.rotate(-.7);g.fillRect(-w*.6,-w*.16,w*1.2,w*.32);g.restore()}
    else if(brush==='calli'){g.beginPath();g.ellipse(x,y,w*.5,w*.17,-.8,0,7);g.fill()}
    else if(brush==='chalk'){g.globalAlpha=.7;const k=Math.max(3,Math.round(w*.9));for(let j=0;j<k;j++){const ang=Math.random()*6.283,r=Math.sqrt(Math.random())*w*.55;g.fillRect(x+Math.cos(ang)*r,y+Math.sin(ang)*r,1.6,1.6)}g.globalAlpha=1}
  }
  g.restore();
}
function layerCanvas(){return frames[fi].layers[li]}
function begin(e){
  if(!meta[li].visible){toast('This layer is hidden');return}
  if(meta[li].locked){toast('This layer is locked');return}
  if(tool==='lasso'||tool==='marq'||tool==='sel'){startSelect(e);return}
  const p=world(e),L=layerCanvas(),lg=L.getContext('2d');
  if(tool==='pick'){
    const px=cx.getImageData(clamp(Math.floor(p.x),0,W-1),clamp(Math.floor(p.y),0,H-1),1,1).data;
    if(px[3]>0){color='#'+[px[0],px[1],px[2]].map(v=>v.toString(16).padStart(2,'0')).join('');$('color').value=color;useColor(color)}
    return;
  }
  if(tool==='fill'){pushUndo(L);floodFill(L,p.x,p.y);render();thumb(fi);return}
  pushUndo(L);
  if(tool==='pen'||tool==='fill'||tool==='line'||tool==='rect'||tool==='ellipse')useColor(color);
  drawing={id:e.pointerId,t:tool,start:p,sm:p,raw:p,L,lg,segs:[],snap:undoS[undoS.length-1].d,straight:false,lastE:e};
  if(ruler.on&&nearRuler(p)){const q=projRuler(p);drawing.ruled=true;drawing.start=drawing.sm=drawing.raw=q}
  lx.clearRect(0,0,W,H);live.style.opacity=alpha;
  lx.strokeStyle=color;lx.fillStyle=color;
  if(tool==='pen')brushSeg(lx,drawing.start,drawing.start,widthOf(e));
  if(tool==='eraser'){lg.globalCompositeOperation='destination-out';lg.globalAlpha=alpha;lg.fillStyle='#000';dot(lg,drawing.start,size);render()}
}
/* Shift while drawing (pen/eraser): the stroke becomes a perfectly straight line start->cursor, CorelDRAW style */
function strokeDraw(d,a,b,w){
  if(d.t==='pen'){brushSeg(lx,a,b,w)}
  else{d.lg.strokeStyle='#000';seg(d.lg,a,b,size)}
}
function strokeClear(d,w0){
  if(d.t==='pen'){lx.clearRect(0,0,W,H);brushSeg(lx,d.start,d.start,w0)}
  else{d.lg.globalCompositeOperation='source-over';d.lg.globalAlpha=1;d.lg.putImageData(d.snap,0,0);
    d.lg.globalCompositeOperation='destination-out';d.lg.globalAlpha=alpha;d.lg.fillStyle='#000';dot(d.lg,d.start,size)}
}
function strokeRefresh(d,e){
  const want=!!(shiftDown||(e&&e.shiftKey)),w0=d.w0||size;
  let end=d.raw;
  if(want){const k=e&&(e.ctrlKey||e.metaKey);if(k){const dx=end.x-d.start.x,dy=end.y-d.start.y,len=Math.hypot(dx,dy),q=Math.PI/12,an=Math.round(Math.atan2(dy,dx)/q)*q;end={x:d.start.x+Math.cos(an)*len,y:d.start.y+Math.sin(an)*len}}}
  if(want){strokeClear(d,w0);strokeDraw(d,d.start,end,d.lw||size);d.straight=true;d.endPt=end;render()}
  else if(d.straight){strokeClear(d,w0);for(const g of d.segs)strokeDraw(d,g.a,g.b,g.w);d.straight=false;d.endPt=null;render()}
}
function step(e){
  const d=drawing,raw=ruleSnap(d,world(e));d.raw=raw;d.lastE=e;
  if(d.t==='pen'||d.t==='eraser'){
    const k=1-smooth*.09,s={x:d.sm.x+(raw.x-d.sm.x)*k,y:d.sm.y+(raw.y-d.sm.y)*k},w=d.t==='pen'?widthOf(e):size;
    d.lw=w;if(!d.w0)d.w0=w;d.segs.push({a:d.sm,b:s,w});
    if(d.segs.length>6000)d.segs.splice(0,2000);
    d.sm=s;
    if(shiftDown||e.shiftKey||d.straight){strokeRefresh(d,e);if(d.t==='eraser')render();return}
    strokeDraw(d,d.segs[d.segs.length-1].a,s,w);
    if(d.t==='eraser')render();
  }else{lx.clearRect(0,0,W,H);const q=constrain(d,raw,e);d.endPt=q;shape(lx,d.t,d.start,q,size)}
}
function end(){
  const d=drawing;drawing=null;if(!d)return;
  if(d.t==='line'||d.t==='rect'||d.t==='ellipse'){if(floatFromLive(alpha)){if(flt){flt.shape={t:d.t,a:d.start,b:d.endPt||d.raw,size,color,fill:fillShape,cx0:flt.cx,cy0:flt.cy};objSync(true)}return}}
  if(d.t==='pen'||d.t==='eraser'){
    if(d.straight){/* already drawn straight */}
    else if(d.t==='pen'){brushSeg(lx,d.sm,d.raw,d.lw||size)}
    else{d.lg.strokeStyle='#000';seg(d.lg,d.sm,d.raw,size)}
  }
  if(d.t==='eraser'){d.lg.globalCompositeOperation='source-over';d.lg.globalAlpha=1}
  else{d.lg.globalAlpha=alpha;d.lg.drawImage(live,0,0);d.lg.globalAlpha=1}
  lx.clearRect(0,0,W,H);live.style.opacity=1;render();thumb(fi);
}
function cancelStroke(){
  if(!drawing)return;
  const s=undoS.pop();if(s)s.c.getContext('2d').putImageData(s.d,0,0);
  drawing.lg.globalCompositeOperation='source-over';drawing.lg.globalAlpha=1;drawing=null;lx.clearRect(0,0,W,H);render();
}
function startPinch(){
  const [a,b]=[...ptrs.values()];
  pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1,z:zoom,mx:(a.x+b.x)/2,my:(a.y+b.y)/2,px:panX,py:panY};autoFit=false;
}
function doPinch(){
  const [a,b]=[...ptrs.values()],r=stage.getBoundingClientRect();
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,nz=clamp(pinch.z*Math.hypot(a.x-b.x,a.y-b.y)/pinch.d,.1,8);
  const wx=(pinch.mx-r.left-pinch.px)/pinch.z,wy=(pinch.my-r.top-pinch.py)/pinch.z;
  zoom=nz;panX=mx-r.left-wx*nz;panY=my-r.top-wy*nz;applyView();
}
const pdown=e=>{
  if(e.target.closest&&e.target.closest('#opts'))return;
  if(pivPick&&flt){const w=world(e),q=fInv(flt,w);flt.pivot={u:q.u,v:q.v};pivPick=false;drawUI();toast('Pivot set. Rotate the object to swing it from that point.');return}
  if(camPick){const w=world(e);camPick=false;$('cm_x').value=Math.round(w.x/W*100);$('cm_y').value=Math.round(w.y/H*100);drawUI();return}
  if(loopPick){const w=world(e),o=loopOrigin();loopPick=false;$('lp_x').value=Math.round((w.x-o.cx)*960/W);$('lp_y').value=Math.round((w.y-o.cy)*960/W);loopMark={o,w};drawUI();return}
  if(lipPlace){const w=world(e);lipPos={x:w.x,y:w.y};lipPlace=false;lipPreviewMouth();$('lip').hidden=false;updLip();return}
  try{stage.setPointerCapture(e.pointerId)}catch(_){}
  ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2){cancelStroke();panning=null;startPinch();return}
  if(ptrs.size>2||playing)return;
  if(ruler.on){const h=rulerHit(e);if(h){rdrag={id:e.pointerId,h,p0:world(e),r0:Object.assign({},ruler)};return}}
  if(flt&&e.button!==1&&tool!=='hand'){const h=hitFloat(e);if(h){startFloatDrag(h,e);return}commitFloat()}
  if(tool==='hand'||e.button===1){panning={x:e.clientX,y:e.clientY,px:panX,py:panY};autoFit=false;return}
  if(e.pointerType==='mouse'&&e.button!==0)return;
  begin(e);
};
const pmove=e=>{
  if(ptrs.has(e.pointerId))ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinch&&ptrs.size===2){doPinch();return}
  if(panning){panX=panning.px+e.clientX-panning.x;panY=panning.py+e.clientY-panning.y;applyView();return}
  if(rdrag&&rdrag.id===e.pointerId){moveRuler(e);return}
  if(fdrag&&fdrag.id===e.pointerId){moveFloatDrag(e);return}
  if(lasso&&lasso.id===e.pointerId){moreSelect(e);return}
  if(!drawing||e.pointerId!==drawing.id)return;
  const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e];
  (evs.length?evs:[e]).forEach(step);
  if(drawing&&drawing.t==='eraser')render();
};
const up=e=>{
  ptrs.delete(e.pointerId);if(ptrs.size<2)pinch=null;
  if(!ptrs.size)panning=null;
  if(rdrag&&rdrag.id===e.pointerId)rdrag=null;
  if(fdrag&&fdrag.id===e.pointerId)fdrag=null;
  if(lasso&&lasso.id===e.pointerId)endSelect();
  if(drawing&&e.pointerId===drawing.id)end();
};
if(window.PointerEvent){
  stage.addEventListener('pointerdown',pdown);stage.addEventListener('pointermove',pmove);
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
}else{
  const tl=(e,t)=>({pointerId:t.identifier+1,clientX:t.clientX,clientY:t.clientY,pointerType:'touch',button:0,pressure:t.force||.5,target:e.target,preventDefault(){}});
  const each=(e,fn)=>Array.prototype.slice.call(e.changedTouches).forEach(t=>fn(tl(e,t)));
  const inOpts=e=>e.target.closest&&e.target.closest('#opts');
  stage.addEventListener('touchstart',e=>{if(inOpts(e))return;e.preventDefault();each(e,pdown)},{passive:false});
  stage.addEventListener('touchmove',e=>{if(inOpts(e))return;e.preventDefault();each(e,pmove)},{passive:false});
  const te=e=>each(e,up);stage.addEventListener('touchend',te);stage.addEventListener('touchcancel',te);
  const ms=e=>({pointerId:1,clientX:e.clientX,clientY:e.clientY,pointerType:'mouse',button:e.button,pressure:.5,target:e.target,preventDefault(){}});
  stage.addEventListener('mousedown',e=>pdown(ms(e)));
  window.addEventListener('mousemove',e=>{if(ptrs.has(1))pmove(ms(e))});
  window.addEventListener('mouseup',e=>{if(ptrs.has(1))up(ms(e))});
}

/* ---------- playback ---------- */
function stop(){audioStop();stopMultiAudio();playing=false;cancelAnimationFrame(raf);$('play').textContent='Play';$('play').classList.remove('on');buildLayers();render()}
function tick(t){
  if(!playing)return;
  const iv=1000/fps*(frames[fi].hold||1);
  if(t-lastT>=iv){
    lastT+=iv;if(t-lastT>iv)lastT=t;
    let n=fi+1;
    if(n>=frames.length){if(loop){n=0;audioRestart();startMultiAudio(0)}else{stop();return}}
    setFrame(n);
  }
  raf=requestAnimationFrame(tick);
}
function play(){
  if(playing){stop();return}
  commitFloat();audioStart(fi);startMultiAudio(fi);
  playing=true;$('play').textContent='Stop';$('play').classList.add('on');
  lastT=performance.now();render();raf=requestAnimationFrame(tick);
}

/* ---------- export / import ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function saveFile(name,data){
  let d=null;
  try{d=window.claude&&window.claude.use?await window.claude.use('downloads'):null}catch(_){}
  if(!d){toast('Saving files is not available in this view');return}
  try{await d.save({filename:name,data});toast('Saved '+name)}
  catch(e){if(!e||e.code!=='declined')toast('Could not save: '+((e&&(e.message||e.code))||'unknown error'))}
}
const flat=i=>{const c=mk(),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);drawFrame(g,frames[i]);return c};
async function exportPNG(){
  const blob=await new Promise(r=>flat(fi).toBlob(r,'image/png'));
  saveFile('frame-'+String(fi+1).padStart(3,'0')+'.png',blob);
}
async function exportWebM(kind){
  const list=kind==='mp4'?['video/mp4;codecs=avc1,mp4a.40.2','video/mp4;codecs=avc1','video/mp4']:['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
  const mime=window.MediaRecorder&&list.find(m=>MediaRecorder.isTypeSupported(m));
  if(!mime){toast('Video export is not supported in this browser');return}
  if(playing)stop();
  const c=mk(),g=c.getContext('2d'),draw=i=>{g.fillStyle='#fff';g.fillRect(0,0,W,H);drawFrame(g,frames[i])};
  const stream=c.captureStream(fps);let aClone=null,aCtx=null;
  if(audioUrl){try{aCtx=new (window.AudioContext||window.webkitAudioContext)();const dest=aCtx.createMediaStreamDestination();aClone=new Audio(audioUrl);aCtx.createMediaElementSource(aClone).connect(dest);dest.stream.getAudioTracks().forEach(t=>stream.addTrack(t))}catch(_){aClone=null}}
  const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:8e6}),chunks=[];
  rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
  const done=new Promise(r=>{rec.onstop=r});
  draw(0);rec.start();if(aClone){try{await aCtx.resume();aClone.volume=audVol;aClone.currentTime=audTrim;if(audDelay>0)setTimeout(()=>aClone.play().catch(()=>{}),audDelay*1000);else await aClone.play()}catch(_){}}toast('Rendering video…');
  for(let i=0;i<frames.length;i++){draw(i);await sleep(1000/fps*(frames[i].hold||1))}
  await sleep(1000/fps);if(aClone)aClone.pause();rec.stop();await done;if(aCtx)aCtx.close();
  saveFile(kind==='mp4'?'animation.mp4':'animation.webm',new Blob(chunks,{type:kind==='mp4'?'video/mp4':'video/webm'}));
}
const projectJSON=()=>JSON.stringify({v:2,name:projName,w:W,h:H,fps,frames:frames.map(f=>({hold:f.hold||1,fx:f.fx||null,cam:f.cam||null,layers:f.meta.map((m,i)=>({name:m.name,visible:m.visible,opacity:m.opacity==null?1:m.opacity,depth:m.depth==null?1:m.depth,locked:!!m.locked,object:!!m.object,groupId:m.groupId||null,groupName:m.groupName||null,data:f.layers[i].toDataURL()}))}))});
const loadImg=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src});
const toCanvas=async src=>{
  if(typeof src!=='string'||src.indexOf('data:image/png')!==0)throw 0;
  const c=mk();c.getContext('2d').drawImage(await loadImg(src),0,0,W,H);return c;
};
async function loadText(text,quiet){
  try{
    const j=JSON.parse(text);
    if(!j||!Array.isArray(j.frames)||!j.frames.length)throw 0;
    if(j.w&&j.h){W=clamp(+j.w,64,4096);H=clamp(+j.h,64,4096);[paper,comp,onionC,live,$('ui')].forEach(c=>{if(c){c.width=W;c.height=H}});view.style.width=W+'px';view.style.height=H+'px';if($('canvasPreset'))$('canvasPreset').value=(W+'x'+H);}
    const nf=[];
    for(let q=0;q<j.frames.length;q++){
      const fr=j.frames[q],layers=[],nm=[];let hold=1,fx=null;
      if(Array.isArray(fr)){
        if(!Array.isArray(j.layers)||fr.length!==j.layers.length)throw 0;
        hold=clamp(Math.round(+(j.holds&&j.holds[q])||1),1,24);
        for(let k=0;k<fr.length;k++){const l=j.layers[k]||{};nm.push({name:String(l.name||'Layer '+(k+1)).slice(0,40),visible:l.visible!==false,opacity:clamp(+l.opacity||1,.05,1)});layers.push(await toCanvas(fr[k]))}
      }else{
        if(!fr||!Array.isArray(fr.layers)||!fr.layers.length)throw 0;
        hold=clamp(Math.round(+fr.hold||1),1,24);fx=cleanFx(fr.fx);
        for(const l of fr.layers){nm.push({name:String(l.name||'Layer').slice(0,40),visible:l.visible!==false,opacity:clamp(+l.opacity||1,.05,1),depth:l.depth==null?1:clamp(+l.depth||0,0,2),locked:!!l.locked,object:!!l.object,groupId:l.groupId||null,groupName:l.groupName||null});layers.push(await toCanvas(l.data))}
      }
      const cm=fr&&fr.cam&&typeof fr.cam==='object'?{x:clamp(+fr.cam.x||.5,-1,2),y:clamp(+fr.cam.y||.5,-1,2),z:clamp(+fr.cam.z||1,.25,8),e:String(fr.cam.e||'linear')}:null;
      nf.push({layers,meta:nm,hold,fx,cam:cm});
    }
    dropFloat();frames=nf;fi=0;meta=frames[0].meta;li=0;layerN=meta.length;undoS.length=0;redoS.length=0;
    fps=clamp(+j.fps||12,1,60);$('fps').value=fps;$('fpsv').textContent=fps;
    buildLayers();buildStrip();setFrame(0);
    if(j.name){projName=String(j.name).slice(0,40);$('pname').value=projName}
    if(!quiet){if(j.audio&&j.audio.data){const bl=dataURLtoBlob(j.audio.data);if(bl){audVol=j.audio.vol==null?1:+j.audio.vol;audDelay=+j.audio.delay||0;audTrim=+j.audio.trim||0;await loadAudio(bl,String(j.audio.name||'audio'))}}else removeAudio();toast('Project opened')}
    return true;
  }catch(_){if(!quiet)toast('That file is not a Tween Studio project');return false}
}

const openProject=f=>importFile(f);
function newProject(){
  if(playing)stop();dropFloat();removeAudio();
  meta=[{name:'Layer 1',visible:true}];layerN=1;frames=[mkFrame()];fi=0;li=0;undoS.length=0;redoS.length=0;
  buildLayers();buildStrip();setFrame(0);
}

/* ---------- example: bouncing ball ---------- */
function seed(){
  meta=[{name:'Ground',visible:true},{name:'Ball',visible:true}];layerN=2;frames=[];
  const N=12;
  for(let i=0;i<N;i++){
    const f=mkFrame(),bg=f.layers[0].getContext('2d'),b=f.layers[1].getContext('2d');bg.scale(W/960,W/960);b.scale(W/960,W/960);
    const t=i/N,h=Math.abs(Math.sin(t*Math.PI*2)),sq=h<.15?1-h/.15:0;
    const x=140+t*680,rx=40*(1+.32*sq),ry=40*(1-.32*sq),cy=450-ry-h*270;
    bg.strokeStyle='#1b1f2a';bg.lineWidth=5;bg.lineCap='round';bg.beginPath();bg.moveTo(50,454);bg.lineTo(910,454);bg.stroke();
    bg.fillStyle='rgba(27,31,42,'+(.1+.25*(1-h))+')';bg.beginPath();bg.ellipse(x,466,rx*(.8+.4*(1-h)),7,0,0,Math.PI*2);bg.fill();
    b.fillStyle='#e8472f';b.strokeStyle='#1b1f2a';b.lineWidth=5;b.beginPath();b.ellipse(x,cy,rx,ry,0,0,Math.PI*2);b.fill();b.stroke();
    b.fillStyle='rgba(255,255,255,.55)';b.beginPath();b.ellipse(x-rx*.35,cy-ry*.4,rx*.18,ry*.12,-.6,0,Math.PI*2);b.fill();
    frames.push(f);
  }
  li=1;fi=0;
}

/* ---------- floating selection: move, scale, rotate, tween ---------- */
const uiC=$('ui'),ug=uiC.getContext('2d');
let flt=null,lasso=null,fdrag=null,clipb=null;
function sizeUI(){const r=stage.getBoundingClientRect(),d=window.devicePixelRatio||1;uiC.width=Math.max(1,Math.round(r.width*d));uiC.height=Math.max(1,Math.round(r.height*d));drawUI()}
const toScr=p=>({x:panX+p.x*zoom,y:panY+p.y*zoom});
const fpt=(f,u,v)=>{const c=Math.cos(f.rot),s=Math.sin(f.rot),a=u*f.sx,b=v*f.sy;return{x:f.cx+a*c-b*s,y:f.cy+a*s+b*c}};
function handles(f){
  const w=f.w/2,h=f.h/2,P={tl:[-w,-h],t:[0,-h],tr:[w,-h],r:[w,0],br:[w,h],b:[0,h],bl:[-w,h],l:[-w,0]},o={};
  for(const k in P)o[k]=toScr(fpt(f,P[k][0],P[k][1]));
  const t=o.t,c=toScr({x:f.cx,y:f.cy}),dx=t.x-c.x,dy=t.y-c.y,L=Math.hypot(dx,dy)||1;
  o.rot={x:t.x+dx/L*30,y:t.y+dy/L*30};return o;
}
function drawUI(){
  const d=window.devicePixelRatio||1;ug.setTransform(d,0,0,d,0,0);ug.clearRect(0,0,uiC.width,uiC.height);
  const acc=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#e8472f';
  drawRuler();drawCamRect();if(safeGuides){const a=toScr({x:W*.05,y:H*.05}),b=toScr({x:W*.95,y:H*.95}),c=toScr({x:W*.5,y:H*.5});ug.save();ug.strokeStyle='rgba(30,160,110,.8)';ug.lineWidth=1;ug.setLineDash([7,5]);ug.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);ug.setLineDash([3,5]);ug.beginPath();ug.moveTo(c.x,a.y);ug.lineTo(c.x,b.y);ug.moveTo(a.x,c.y);ug.lineTo(b.x,c.y);ug.stroke();ug.restore();}
  if(loopMark&&!$('lpd').hidden){const a=toScr({x:loopMark.o.cx,y:loopMark.o.cy}),c=toScr(loopMark.w);ug.save();ug.strokeStyle='#2f7bff';ug.fillStyle='#2f7bff';ug.lineWidth=2;ug.setLineDash([6,4]);ug.beginPath();ug.moveTo(a.x,a.y);ug.lineTo(c.x,c.y);ug.stroke();ug.setLineDash([]);ug.beginPath();ug.arc(c.x,c.y,6,0,Math.PI*2);ug.fill();ug.restore()}
  if(lasso&&lasso.pts.length>1){
    ug.save();ug.setLineDash([6,4]);ug.lineWidth=1.5;ug.strokeStyle='#2f7bff';ug.fillStyle='rgba(47,123,255,.12)';ug.beginPath();
    lasso.pts.forEach((p,i)=>{const s=toScr(p);i?ug.lineTo(s.x,s.y):ug.moveTo(s.x,s.y)});ug.closePath();ug.fill();ug.stroke();ug.restore();
  }
  if(!flt)return;
  const h=handles(flt);
  ug.save();ug.strokeStyle=acc;ug.lineWidth=1.5;ug.setLineDash([5,3]);ug.beginPath();
  ['tl','tr','br','bl'].forEach((k,i)=>i?ug.lineTo(h[k].x,h[k].y):ug.moveTo(h[k].x,h[k].y));ug.closePath();ug.stroke();
  ug.setLineDash([]);ug.beginPath();ug.moveTo(h.t.x,h.t.y);ug.lineTo(h.rot.x,h.rot.y);ug.stroke();ug.fillStyle='#fff';
  for(const k of ['tl','t','tr','r','br','b','bl','l']){ug.beginPath();ug.rect(h[k].x-5,h[k].y-5,10,10);ug.fill();ug.stroke()}
  ug.beginPath();ug.arc(h.rot.x,h.rot.y,6,0,Math.PI*2);ug.fill();ug.stroke();ug.restore();
  if(flt.pivot){const q=toScr(fpt(flt,flt.pivot.u,flt.pivot.v));ug.save();ug.strokeStyle='#e8472f';ug.fillStyle='#fff';ug.lineWidth=2;ug.beginPath();ug.arc(q.x,q.y,7,0,Math.PI*2);ug.fill();ug.stroke();ug.beginPath();ug.moveTo(q.x-11,q.y);ug.lineTo(q.x+11,q.y);ug.moveTo(q.x,q.y-11);ug.lineTo(q.x,q.y+11);ug.stroke();ug.restore()}
}
function paintFloat(g,p,f){f=f||p;g.save();g.translate(p.cx,p.cy);g.rotate(p.rot);g.scale(p.sx,p.sy);g.imageSmoothingQuality='high';g.drawImage(f.bmp,-f.w/2,-f.h/2);g.restore()}
function showFloat(){
  lx.clearRect(0,0,W,H);
  if(flt){live.style.opacity=flt.alpha*(meta[flt.li]&&meta[flt.li].opacity!=null?meta[flt.li].opacity:1);paintFloat(lx,flt)}
  else live.style.opacity=1;
  drawUI();$('floatopts').hidden=!flt;$('contextbar').hidden=!flt;if(flt){objSync();const nm=$('objname');if(nm&&nm.value!==flt.objectName)nm.value=flt.objectName;}
}
function makeFloat(bmp,w,h,cx,cy,al,rest){
  flt={bmp,w,h,cx,cy,sx:1,sy:1,rot:0,alpha:al,frame:frames[fi],li,objectId:(rest&&rest.objectId)||('obj-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,6)),objectName:(rest&&rest.objectName)||'Object'};
  if(rest)Object.assign(flt,rest);
  flt.start={cx:flt.cx,cy:flt.cy,sx:flt.sx,sy:flt.sy,rot:flt.rot};
  render();showFloat();
}
function polyPath(g,poly){g.beginPath();poly.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.closePath()}
function grab(poly,cut){
  const L=layerCanvas();let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  poly.forEach(p=>{x0=Math.min(x0,p.x);y0=Math.min(y0,p.y);x1=Math.max(x1,p.x);y1=Math.max(y1,p.y)});
  x0=Math.max(0,Math.floor(x0));y0=Math.max(0,Math.floor(y0));x1=Math.min(W,Math.ceil(x1));y1=Math.min(H,Math.ceil(y1));
  const w=x1-x0,h=y1-y0;if(w<2||h<2)return null;
  const bmp=document.createElement('canvas');bmp.width=w;bmp.height=h;const g=bmp.getContext('2d');
  g.save();g.translate(-x0,-y0);polyPath(g,poly);g.clip();g.drawImage(L,0,0);g.restore();
  const d=g.getImageData(0,0,w,h).data;let any=false;for(let i=3;i<d.length;i+=4)if(d[i]){any=true;break}
  if(!any)return null;
  if(cut){pushUndo(L);const lg=L.getContext('2d');lg.save();lg.globalCompositeOperation='destination-out';polyPath(lg,poly);lg.fill();lg.restore()}
  return{bmp,w,h,cx:x0+w/2,cy:y0+h/2};
}
function liftPoly(poly){
  if(!meta[li].visible){toast('This layer is hidden');return}
  if(meta[li].locked){toast('This layer is locked');return}
  const r=grab(poly,true);if(!r){toast('Nothing to select there');return}
  makeFloat(r.bmp,r.w,r.h,r.cx,r.cy,1);
}
function layerBox(){
  const d=layerCanvas().getContext('2d').getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return x1<0?null:[{x:x0-1,y:y0-1},{x:x1+2,y:y0-1},{x:x1+2,y:y1+2},{x:x0-1,y:y1+2}];
}
function selectLayer(){if(meta[li].locked){toast('This layer is locked');return}commitFloat();const b=layerBox();if(!b){toast('This layer is empty');return}liftPoly(b)}
function floatFromLive(al){
  const d=lx.getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(d[(y*W+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return false;
  const w=x1-x0+1,h=y1-y0+1,bmp=document.createElement('canvas');bmp.width=w;bmp.height=h;
  bmp.getContext('2d').drawImage(live,x0,y0,w,h,0,0,w,h);
  lx.clearRect(0,0,W,H);makeFloat(bmp,w,h,x0+w/2,y0+h/2,al);return true;
}
/* selection gestures */
function startSelect(e){const p=world(e);lasso={id:e.pointerId,mode:tool,start:p,pts:[p]}}
function moreSelect(e){
  const p=world(e),l=lasso;
  if(l.mode==='sel'){if(!l.drag&&Math.hypot(p.x-l.start.x,p.y-l.start.y)*zoom>5)l.drag=true;if(l.drag)l.pts=[l.start,{x:p.x,y:l.start.y},p,{x:l.start.x,y:p.y}]}
  else if(l.mode==='marq')l.pts=[l.start,{x:p.x,y:l.start.y},p,{x:l.start.x,y:p.y}];
  else{const q=l.pts[l.pts.length-1];if(Math.hypot(p.x-q.x,p.y-q.y)>2/zoom)l.pts.push(p)}
  drawUI();
}
function endSelect(){
  const l=lasso;lasso=null;drawUI();
  if(l.mode==='sel'){if(!meta[li].visible){toast('This layer is hidden');return}if(l.drag&&l.pts.length>=4)pickRect(l.pts);else pickAt(l.start);return}
  if(l.pts.length>=3)liftPoly(l.pts);
}
function hitFloat(e){
  const r=stage.getBoundingClientRect(),sx=e.clientX-r.left,sy=e.clientY-r.top,h=handles(flt),R=e.pointerType==='touch'?20:11;
  for(const k of ['rot','tl','tr','br','bl','t','r','b','l'])if(Math.hypot(h[k].x-sx,h[k].y-sy)<=R)return k;
  const p=world(e),dx=p.x-flt.cx,dy=p.y-flt.cy,c=Math.cos(flt.rot),s=Math.sin(flt.rot);
  const u=(dx*c+dy*s)/flt.sx,v=(-dx*s+dy*c)/flt.sy;
  return Math.abs(u)<=flt.w/2&&Math.abs(v)<=flt.h/2?'move':null;
}
function startFloatDrag(h,e){fdrag={id:e.pointerId,h,p0:world(e),pose:{cx:flt.cx,cy:flt.cy,sx:flt.sx,sy:flt.sy,rot:flt.rot}}}
function moveFloatDrag(e){
  const d=fdrag,p=world(e),o=d.pose,f=flt;
  if(d.h==='move'){f.cx=o.cx+p.x-d.p0.x;f.cy=o.cy+p.y-d.p0.y}
  else if(d.h==='rot'){
    const pv=f.pivot?fpt(o,f.pivot.u,f.pivot.v):{x:o.cx,y:o.cy};
    let a=o.rot+Math.atan2(p.y-pv.y,p.x-pv.x)-Math.atan2(d.p0.y-pv.y,d.p0.x-pv.x);
    const q=Math.PI/12,n=Math.round(a/q)*q;if(Math.abs(a-n)<.05)a=n;f.rot=a;
    if(f.pivot){const dA=a-o.rot,cs=Math.cos(dA),sn=Math.sin(dA),dx=o.cx-pv.x,dy=o.cy-pv.y;f.cx=pv.x+dx*cs-dy*sn;f.cy=pv.y+dx*sn+dy*cs}
  }else if(d.h.length===2){
    const k=Math.max(.03,Math.hypot(p.x-o.cx,p.y-o.cy)/(Math.hypot(d.p0.x-o.cx,d.p0.y-o.cy)||1));f.sx=o.sx*k;f.sy=o.sy*k;
  }else{
    const c=Math.cos(o.rot),s=Math.sin(o.rot),dx=p.x-o.cx,dy=p.y-o.cy;
    if(d.h==='l'||d.h==='r')f.sx=Math.max(.03,Math.abs(dx*c+dy*s)/(f.w/2));
    else f.sy=Math.max(.03,Math.abs(-dx*s+dy*c)/(f.h/2));
  }
  showFloat();
}
/* lifecycle */
function commitFloat(redraw){
  if(!flt)return;const f=flt;flt=null;
  const g=f.frame.layers[f.li].getContext('2d');g.save();g.globalAlpha=f.alpha;paintFloat(g,f);g.restore();
  lx.clearRect(0,0,W,H);live.style.opacity=1;drawUI();$('floatopts').hidden=true;$('contextbar').hidden=true;
  if(redraw!==false){render();const i=frames.indexOf(f.frame);if(i>=0)thumb(i)}
}
function dropFloat(){flt=null;fdrag=null;lx.clearRect(0,0,W,H);live.style.opacity=1;drawUI();$('floatopts').hidden=true;$('contextbar').hidden=true}
const objNameInput=$('objname');if(objNameInput)objNameInput.oninput=()=>{if(flt)flt.objectName=objNameInput.value};
$('cbdup').onclick=()=>OP('op_dup').click();$('cbdelete').onclick=()=>deleteSel();$('cbplace').onclick=()=>commitFloat();$('cbgroup').onclick=()=>toast('Grouping is coming with the persistent object model. For now, separate artwork onto separate layers.');$('cbungroup').onclick=()=>toast('Ungrouping will be available once persistent groups are implemented.');
function undoFloat(){const s=undoS.pop();dropFloat();if(s)s.c.getContext('2d').putImageData(s.d,0,0);render();thumbs()}
function undo(){if(flt)undoFloat();else swapStack(undoS,redoS)}
function redo(){commitFloat();swapStack(redoS,undoS)}
function deleteSel(){if(!flt)return;dropFloat();render();thumb(fi);markDirty();toast('Object deleted. Undo to restore it.')}
function copySel(){
  if(flt)clipb={bmp:flt.bmp,w:flt.w,h:flt.h,cx:flt.cx,cy:flt.cy,sx:flt.sx,sy:flt.sy,rot:flt.rot,alpha:flt.alpha};
  else{const b=layerBox(),r=b&&grab(b,false);if(!r){toast('Nothing to copy');return}clipb={bmp:r.bmp,w:r.w,h:r.h,cx:r.cx,cy:r.cy,sx:1,sy:1,rot:0,alpha:1}}
  toast('Copied. Go to any frame and press Ctrl+V.');
}
function pasteSel(){
  if(!clipb){toast('Nothing copied yet');return}
  commitFloat();if(!meta[li].visible){toast('This layer is hidden');return}if(meta[li].locked){toast('This layer is locked');return}
  pushUndo(layerCanvas());
  makeFloat(clipb.bmp,clipb.w,clipb.h,clipb.cx,clipb.cy,clipb.alpha,{sx:clipb.sx,sy:clipb.sy,rot:clipb.rot});
}
/* tween: in-betweens from the pose the selection started in to its pose now */
const EASE={back:t=>{const c=1.70158;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)},bounce:t=>{const n=7.5625,d=2.75;if(t<1/d)return n*t*t;if(t<2/d)return n*(t-=1.5/d)*t+.75;if(t<2.5/d)return n*(t-=2.25/d)*t+.9375;return n*(t-=2.625/d)*t+.984375},elastic:t=>t===0||t===1?t:Math.pow(2,-10*t)*Math.sin((t*10-.75)*(2*Math.PI/3))+1,linear:t=>t,inout:t=>t<.5?2*t*t:1-2*(1-t)*(1-t),in:t=>t*t,out:t=>1-(1-t)*(1-t)};
const KEYS5=['cx','cy','sx','sy','rot'];
function tween(){
  if(!flt){toast('Select something, move or resize it to where it should end up, then tween');return}
  const f=flt,st=f.start,en={cx:f.cx,cy:f.cy,sx:f.sx,sy:f.sy,rot:f.rot};
  if(KEYS5.every(k=>Math.abs(st[k]-en[k])<1e-6)){toast('Move, resize or rotate the selection first');return}
  const n=+$('twn').value,ez=EASE[$('twe').value]||EASE.linear,src=f.frame,at=frames.indexOf(src),made=[];
  for(let k=1;k<=n;k++){
    const t=ez(k/n),nf={layers:src.layers.map(c=>{const m=mk();m.getContext('2d').drawImage(c,0,0);return m}),meta:cloneMeta(src.meta),fx:cloneFx(src.fx),hold:1},pose={};
    KEYS5.forEach(key=>{pose[key]=st[key]+(en[key]-st[key])*t});
    if(f.pivot){const pa=fpt(st,f.pivot.u,f.pivot.v),pb=fpt(en,f.pivot.u,f.pivot.v),pw={x:pa.x+(pb.x-pa.x)*t,y:pa.y+(pb.y-pa.y)*t},c0=Math.cos(pose.rot),s0=Math.sin(pose.rot),ax=f.pivot.u*pose.sx,by=f.pivot.v*pose.sy;pose.cx=pw.x-(ax*c0-by*s0);pose.cy=pw.y-(ax*s0+by*c0)}
    const g=nf.layers[f.li].getContext('2d');g.save();g.globalAlpha=f.alpha;paintFloat(g,pose,f);g.restore();made.push(nf);
  }
  flt=null;lx.clearRect(0,0,W,H);live.style.opacity=1;$('floatopts').hidden=true;
  const g0=src.layers[f.li].getContext('2d');g0.save();g0.globalAlpha=f.alpha;paintFloat(g0,st,f);g0.restore();
  frames.splice(at+1,0,...made);fi=at;buildStrip();setFrame(at+n);drawUI();
  toast('Created '+n+' in-between frames');
}
$('twgo').onclick=tween;$('fcommit').onclick=()=>commitFloat();$('selall').onclick=selectLayer;
$('twn').oninput=e=>{$('twv').textContent=e.target.value};
$('onionn').oninput=e=>{onionN=+e.target.value;render()};$('onionop').oninput=e=>{onionOpacity=(+e.target.value)/100;render()};
$('lopa').oninput=e=>{if(meta[li]){meta[li].opacity=e.target.value/100;render();thumbs()}};
$('optbtn').onclick=()=>$('opts').classList.toggle('open');
$('safeToggle').onclick=()=>{safeGuides=!safeGuides;$('safeToggle').classList.toggle('on',safeGuides);drawUI();toast(safeGuides?'Safe-area guides enabled':'Safe-area guides hidden')};$('canvasPreset').value=W+'x'+H;$('canvasPreset').onchange=e=>{let d;if(e.target.value==='custom'){const a=prompt('Canvas width (64–4096 pixels):',String(W));if(a==null){e.target.value=W+'x'+H;return}const b=prompt('Canvas height (64–4096 pixels):',String(H));if(b==null){e.target.value=W+'x'+H;return}d=[Number(a),Number(b)];if(!d.every(v=>Number.isFinite(v)&&v>=64&&v<=4096)){toast('Canvas dimensions must be numbers between 64 and 4096');e.target.value=W+'x'+H;return}}else d=e.target.value.split('x').map(Number);const mode=confirm('Scale artwork to fill the new canvas?\n\nOK = scale/stretch artwork\nCancel = keep artwork size and center it (edges may be cropped)')?'scale':'center';changeCanvasSize(d[0],d[1],mode);e.target.value=W+'x'+H};

/* ---------- GIF, ZIP, autosave ---------- */
function lzw(idx){
  const out=[];let cur=0,nb=0,size=9,next=258;const dict=new Map();
  const emit=c=>{cur|=c<<nb;nb+=size;while(nb>=8){out.push(cur&255);cur>>>=8;nb-=8}};
  emit(256);let pre=idx[0];
  for(let i=1;i<idx.length;i++){
    const k=idx[i],key=pre*256+k,v=dict.get(key);
    if(v!==undefined){pre=v;continue}
    emit(pre);
    if(next===4096){emit(256);dict.clear();next=258;size=9}
    else{if(next>=(1<<size))size++;dict.set(key,next++)}
    pre=k;
  }
  emit(pre);emit(257);if(nb>0)out.push(cur&255);return out;
}
function buildGIF(imgs,w,h,pal,delay){
  const o=[],b=v=>o.push(v&255),s=v=>{b(v);b(v>>8)},str=t=>{for(const c of t)b(c.charCodeAt(0))};
  str('GIF89a');s(w);s(h);b(0xF7);b(0);b(0);
  for(let i=0;i<768;i++)b(pal[i]);
  b(0x21);b(0xFF);b(11);str('NETSCAPE2.0');b(3);b(1);s(0);b(0);
  let fk=0;
  for(const idx of imgs){
    b(0x21);b(0xF9);b(4);b(0);s(delay[fk++]);b(0);b(0);
    b(0x2C);s(0);s(0);s(w);s(h);b(0);b(8);
    const d=lzw(idx);
    for(let i=0;i<d.length;i+=255){const n=Math.min(255,d.length-i);b(n);for(let j=0;j<n;j++)b(d[i+j])}
    b(0);
  }
  b(0x3B);return new Uint8Array(o);
}
async function exportGIF(){
  /* GIF preview/export resolution preserves the user's canvas aspect ratio.
     Cap the longest edge to 640px to keep palette quantization responsive. */
  const scale=Math.min(640/W,640/H,1),gw=Math.max(1,Math.round(W*scale)),gh=Math.max(1,Math.round(H*scale)),c=document.createElement('canvas');c.width=gw;c.height=gh;
  const g=c.getContext('2d',{willReadFrequently:true}),data=[],hist=new Map();
  toast('Building GIF…');await sleep(30);
  frames.forEach(f=>{
    g.fillStyle='#fff';g.fillRect(0,0,gw,gh);g.save();g.scale(gw/W,gh/H);drawFrame(g,f);g.restore();
    const px=g.getImageData(0,0,gw,gh).data;data.push(px);
    for(let p=0;p<px.length;p+=4){
      const k=((px[p]>>4)<<8)|((px[p+1]>>4)<<4)|(px[p+2]>>4);let e=hist.get(k);
      if(!e){e=[0,0,0,0];hist.set(k,e)}e[0]++;e[1]+=px[p];e[2]+=px[p+1];e[3]+=px[p+2];
    }
  });
  const top=[...hist.values()].sort((a,b)=>b[0]-a[0]).slice(0,255),pal=new Uint8Array(768);
  top.forEach((e,i)=>{pal[i*3]=e[1]/e[0];pal[i*3+1]=e[2]/e[0];pal[i*3+2]=e[3]/e[0]});
  const cache=new Map();
  const near=(r,gg,b)=>{
    const k=((r>>3)<<10)|((gg>>3)<<5)|(b>>3);let v=cache.get(k);if(v!==undefined)return v;
    let best=0,bd=1e9;
    for(let i=0;i<top.length;i++){const dr=pal[i*3]-r,dg=pal[i*3+1]-gg,db=pal[i*3+2]-b,d=dr*dr+dg*dg+db*db;if(d<bd){bd=d;best=i}}
    cache.set(k,best);return best;
  };
  const imgs=data.map(px=>{const idx=new Uint8Array(gw*gh);for(let p=0,q=0;p<px.length;p+=4,q++)idx[q]=near(px[p],px[p+1],px[p+2]);return idx});
  saveFile('animation.gif',buildGIF(imgs,gw,gh,pal,frames.map(f=>Math.max(2,Math.round(100/fps*(f.hold||1))))));
}
const CRC=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRC[(c^u[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function buildZip(files){
  const parts=[],cen=[],enc=new TextEncoder();let off=0;
  for(const f of files){
    const nm=enc.encode(f.name),crc=crc32(f.data),sz=f.data.length;
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(12,0x21,true);lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,nm.length,true);
    parts.push(new Uint8Array(lh.buffer),nm,f.data);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(14,0x21,true);ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
    cen.push(new Uint8Array(ch.buffer),nm);off+=30+nm.length+sz;
  }
  let cs=0;cen.forEach(a=>{cs+=a.length});
  const end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cs,true);end.setUint32(16,off,true);
  return new Blob([...parts,...cen,new Uint8Array(end.buffer)],{type:'application/zip'});
}
async function exportZip(){
  toast('Packing PNG sequence…');const files=[];
  for(let i=0;i<frames.length;i++){
    const b=await new Promise(r=>flat(i).toBlob(r,'image/png'));
    files.push({name:'frame-'+String(i+1).padStart(4,'0')+'.png',data:new Uint8Array(await readBuf(b))});
  }
  saveFile('animation-frames.zip',buildZip(files));
}
const IDB={
  db:null,
  open(){return new Promise((res,rej)=>{const r=indexedDB.open('tween-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
  async tx(mode,fn){const db=this.db||(this.db=await this.open());return new Promise((res,rej)=>{const t=db.transaction('p',mode),rq=fn(t.objectStore('p'));t.oncomplete=()=>res(rq&&rq.result);t.onerror=()=>rej(t.error)})},
  async put(v){try{await this.tx('readwrite',s=>s.put(v,'cur'))}catch(_){}},
  async get(){try{return await this.tx('readonly',s=>s.get('cur'))}catch(_){return null}},
  async putAudio(v){try{await this.tx('readwrite',s=>s.put(v,'aud'))}catch(_){}},
  async getAudio(){try{return await this.tx('readonly',s=>s.get('aud'))}catch(_){return null}},
  async delAudio(){try{await this.tx('readwrite',s=>s.delete('aud'))}catch(_){}},
  async getK(k){try{return await this.tx('readonly',s=>s.get(k))}catch(_){return null}},
  async putK(k,v){try{await this.tx('readwrite',s=>s.put(v,k));return true}catch(_){return false}},
  async delK(k){try{await this.tx('readwrite',s=>s.delete(k))}catch(_){}},
  async list(pre){try{return await this.tx('readonly',s=>s.getAll(IDBKeyRange.bound(pre,pre+'￿')))||[]}catch(_){return[]}}
};
let saveT=0;
function markDirty(){clearTimeout(saveT);saveT=setTimeout(()=>{if(!playing&&!drawing&&!flt)saveNow()},1800)}


/* ---------- object picking (Select tool) ---------- */
function objMask(d,seeds){
  // Flood-fill only pixels belonging to the seed colour family, not every
  // connected opaque pixel. This prevents differently coloured touching art
  // from being treated as one selection. Antialiasing tolerance is deliberate.
  const mask=new Uint8Array(W*H),st=[];let x0=W,y0=H,x1=-1,y1=-1;
  const seed=seeds.find(q=>d[q*4+3]>24);if(seed==null)return null;
  if(seeds.length>1){for(const q of seeds)if(d[q*4+3]>24)mask[q]=1;for(let q=0;q<mask.length;q++)if(mask[q]){const x=q%W,y=(q/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}return x1<0?null:{mask,x0,y0,x1,y1,exact:true};}
  const sr=d[seed*4],sg=d[seed*4+1],sb=d[seed*4+2],sa=d[seed*4+3],tol=52;
  const match=q=>d[q*4+3]>24&&Math.abs(d[q*4]-sr)+Math.abs(d[q*4+1]-sg)+Math.abs(d[q*4+2]-sb)<=tol*3;
  for(const q0 of seeds){if(!match(q0)||mask[q0])continue;mask[q0]=1;st.push(q0)}
  if(!st.length){mask[seed]=1;st.push(seed)}
  while(st.length){const q=st.pop(),x=q%W,y=(q/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    for(let dy=-1;dy<=1;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-1;dx<=1;dx++){if(dx&&dy)continue;const xx=x+dx;if(xx<0||xx>=W)continue;const n=yy*W+xx;if(!mask[n]&&match(n)){mask[n]=1;st.push(n)}}}
  }
  return x1<0?null:{mask,x0,y0,x1,y1};
}
// Existing promoted object layers are treated as indivisible objects: picking any
// visible pixel lifts the whole layer alpha, rather than re-flood-filling by colour.
function wholeLayerMask(d){
  const mask=new Uint8Array(W*H);let x0=W,y0=H,x1=-1,y1=-1;
  for(let q=0;q<mask.length;q++){if(d[q*4+3]>24){mask[q]=1;const x=q%W,y=(q/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}}
  return x1<0?null:{mask,x0,y0,x1,y1,exact:true};
}
function seedNear(d,x,y,r){
  let best=-1,bd=1e9;
  for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
    const xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=W||yy>=H)continue;
    if(d[(yy*W+xx)*4+3]>24){const q=dx*dx+dy*dy;if(q<bd){bd=q;best=yy*W+xx}}
  }
  return best;
}
function liftMask(L,img,m){
  if(!m)return;
  const d=img.data,mask=m.mask,bx0=Math.max(0,m.x0-2),by0=Math.max(0,m.y0-2),bx1=Math.min(W-1,m.x1+2),by1=Math.min(H-1,m.y1+2),w=bx1-bx0+1,h=by1-by0+1;
  const out=new ImageData(w,h),od=out.data;
  for(let y=by0;y<=by1;y++)for(let x=bx0;x<=bx1;x++){
    const p=y*W+x,i=p*4;if(!d[i+3])continue;
    let take=mask[p]===1;
    if(!m.exact)for(let dy=-1;dy<=1&&!take;dy++){const yy=y+dy;if(yy<0||yy>=H)continue;for(let dx=-1;dx<=1;dx++){if(dx&&dy)continue;const xx=x+dx;if(xx>=0&&xx<W&&mask[yy*W+xx]){take=true;break}}}
    if(!take)continue;
    const o=((y-by0)*w+(x-bx0))*4;od[o]=d[i];od[o+1]=d[i+1];od[o+2]=d[i+2];od[o+3]=d[i+3];d[i+3]=0;
  }
  pushUndo(L);L.getContext('2d').putImageData(img,0,0);
  const bmp=document.createElement('canvas');bmp.width=w;bmp.height=h;bmp.getContext('2d').putImageData(out,0,0);
  makeFloat(bmp,w,h,bx0+w/2,by0+h/2,1);
}
// Promote every manually lifted selection into its own persistent layer/object.
// This prevents placed selections from being fused back into neighbouring artwork.
function promoteFloatToObjectLayer(){
  if(!flt)return;const f=flt,frame=f.frame;
  const name=(f.objectName&&f.objectName!=='Object')?f.objectName:'Object '+(++layerN);
  const c=mk();frame.layers.push(c);frame.meta.push({name,visible:true,opacity:1,depth:1,locked:false,object:true});
  meta=frame.meta;li=meta.length-1;f.li=li;f.objectName=name;
  buildLayers();hud();toast('Separated as '+name+' — it will remain independently selectable');
}
function pickAt(p){
  const x=Math.floor(p.x),y=Math.floor(p.y),r=Math.max(4,Math.round(8/zoom)),order=[li];
  for(let i=meta.length-1;i>=0;i--)if(i!==li&&meta[i].visible)order.push(i);
  for(const i of order){
    const L=frames[fi].layers[i],img=L.getContext('2d').getImageData(0,0,W,H),s=seedNear(img.data,x,y,r);
    if(s<0)continue;
    if(i!==li){li=i;buildLayers();toast('Selected on '+meta[i].name)}
    const wasObject=!!meta[i].object;
    // Object-marked layers are selected as whole entities; legacy raster layers
    // continue to use colour-family pixel selection and can be promoted.
    liftMask(L,img,wasObject?wholeLayerMask(img.data):objMask(img.data,[s]));
    if(!wasObject)promoteFloatToObjectLayer();return;
  }
}
function pickRect(pts){
  const xs=pts.map(q=>q.x),ys=pts.map(q=>q.y);
  const x0=Math.max(0,Math.floor(Math.min(...xs))),x1=Math.min(W-1,Math.ceil(Math.max(...xs)));
  const y0=Math.max(0,Math.floor(Math.min(...ys))),y1=Math.min(H-1,Math.ceil(Math.max(...ys)));
  const L=layerCanvas(),img=L.getContext('2d').getImageData(0,0,W,H),seeds=[];
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(img.data[(y*W+x)*4+3]>24)seeds.push(y*W+x);
  if(!seeds.length){toast('No objects in that area');return}
  const wasObject=!!meta[li].object;liftMask(L,img,objMask(img.data,seeds));if(!wasObject)promoteFloatToObjectLayer();
}

/* ---------- frame hold ---------- */
function syncHold(){$('holdv').textContent=frames[fi]?(frames[fi].hold||1):1}
function setHold(d){commitFloat();frames[fi].hold=clamp((frames[fi].hold||1)+d,1,24);buildStrip();setFrame(fi)}
$('holdm').onclick=()=>setHold(-1);$('holdp').onclick=()=>setHold(1);

/* ---------- audio ---------- */
let audioEl=null,audioBuf=null,audioUrl='',audioBlob=null,audioName='';
const waveC=$('wave');
const frameStart=i=>{let t=0;for(let k=0;k<i;k++)t+=(frames[k].hold||1)/fps;return t};
function drawWave(){
  waveC.hidden=!audioBuf;if(!audioBuf)return;
  const n=frames.length,w=n*102,d=window.devicePixelRatio||1;
  waveC.style.width=w+'px';waveC.width=Math.round(w*d);waveC.height=Math.round(28*d);
  const g=waveC.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,28);
  g.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim()||'#e8472f';
  const ch=audioBuf.getChannelData(0),sr=audioBuf.sampleRate;let t=0;
  for(let i=0;i<n;i++){
    const dur=(frames[i].hold||1)/fps;
    for(let x=0;x<96;x++){
      const a=Math.floor((t+dur*x/96)*sr),b=Math.min(ch.length,Math.floor((t+dur*(x+1)/96)*sr));
      let m=0;const step=Math.max(1,Math.floor((b-a)/24));
      for(let k=a;k<b;k+=step){const v=Math.abs(ch[k]);if(v>m)m=v}
      const h=Math.max(1,m*26);g.fillRect(i*102+x,14-h/2,1,h);
    }
    t+=dur;
  }
}
async function loadAudio(blob,name,quiet){
  try{
    audioStop();if(audioUrl)URL.revokeObjectURL(audioUrl);
    const url=URL.createObjectURL(blob),ac=new (window.AudioContext||window.webkitAudioContext)();
    const ab=await readBuf(blob);const buf=await new Promise((res,rej)=>{const r=ac.decodeAudioData(ab,res,rej);if(r&&r.then)r.then(res,rej)});ac.close();
    audioUrl=url;audioBuf=buf;audioEl=new Audio(url);audioEl.preload='auto';
    audioBlob=blob;audioName=name;audioApply();$('aud').textContent='Remove audio';drawWave();updLip();
    if(!quiet){toast('Audio added: '+name);IDB.putK('aud:'+curId,{name,blob})}
  }catch(_){audioEl=null;audioBuf=null;audioUrl='';drawWave();toast('Could not read that audio file')}
}
function removeAudio(keep){
  audioStop();audioEl=null;audioBuf=null;if(audioUrl)URL.revokeObjectURL(audioUrl);audioUrl='';
  audioBlob=null;audioName='';$('aud').textContent='Add audio';if(!keep){audVol=1;audDelay=0;audTrim=0}drawWave();updLip();if(!keep)IDB.delK('aud:'+curId);
}
$('aud').onclick=()=>{if(audioEl)removeAudio();else $('audf').click()};
$('audf').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)loadAudio(f,f.name)};

/* ---------- multi-track audio clips ---------- */
let extraAudioTracks=[];
const maPanel=document.createElement('div');maPanel.id='multiAudPanel';maPanel.hidden=true;maPanel.innerHTML='<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><strong>Audio tracks</strong><span style="flex:1"></span><button id="maAdd">+ Add clips</button><button id="maStop">Stop previews</button><button id="maClose">Close</button><input id="maFiles" type="file" accept="audio/*" multiple hidden></div><div id="maList"></div><p style="font-size:12px;color:var(--mute);margin:6px 0">Drag clips horizontally to change start time. Trim the beginning/end, preview, or mix tracks. Clips sync to animation playback.</p>';
document.body.appendChild(maPanel);extraAudioTracks.forEach(t=>t.el.addEventListener('timeupdate',()=>{const end=t.el.duration-(t.trimEnd||0);if(end>0&&t.el.currentTime>=end){t.el.pause();t.el.currentTime=end}}));
$('multiAudBtn').onclick=()=>{maPanel.hidden=!maPanel.hidden;renderMultiAudio()};$('maClose').onclick=()=>maPanel.hidden=true;$('maAdd').onclick=()=>$('maFiles').click();
$('maStop').onclick=()=>extraAudioTracks.forEach(t=>{t.el.pause();t.el.currentTime=0});$('maFiles').onchange=async e=>{const fs=[...e.target.files];e.target.value='';for(const f of fs){try{const u=URL.createObjectURL(f),el=new Audio(u);el.preload='auto';const t={id:newId(),name:f.name,blob:f,url:u,el,vol:1,offset:0,trim:0,trimEnd:0};el.addEventListener('timeupdate',()=>{const end=el.duration-(t.trimEnd||0);if(end>0&&el.currentTime>=end){el.pause();el.currentTime=end}});extraAudioTracks.push(t);await IDB.putK('multiAud:'+curId,extraAudioTracks.map(t=>({name:t.name,blob:t.blob,vol:t.vol,offset:t.offset,trim:t.trim})));renderMultiAudio();toast('Added '+f.name)}catch(_){toast('Could not add audio file')}}};
function renderMultiAudio(){const list=$('maList');if(!list)return;list.textContent='';if(!extraAudioTracks.length){list.innerHTML='<p style="color:var(--mute);font-size:12px">No extra tracks yet. Add several audio files here.</p>';return}const projectDur=Math.max(.1,frames.reduce((a,f)=>a+(f.hold||1)/fps,0));extraAudioTracks.forEach((t,i)=>{const row=document.createElement('div');row.className='ma-row';const nm=document.createElement('div');nm.className='ma-name';nm.textContent=(i+1)+'. '+t.name;nm.title=t.name;const track=document.createElement('div');track.className='ma-track';track.title='Drag the clip horizontally to reposition it';const clip=document.createElement('div');clip.className='ma-clip';const duration=Number.isFinite(t.el.duration)?Math.max(0,t.el.duration-(t.trim||0)-(t.trimEnd||0)):projectDur;clip.style.left=Math.min(99,(t.offset/projectDur)*100)+'%';clip.style.width=Math.max(3,Math.min(100,(duration/projectDur)*100))+'%';clip.textContent=t.name;track.append(clip);let dragX=0,origOff=0;clip.onpointerdown=e=>{dragX=e.clientX;origOff=t.offset;clip.setPointerCapture(e.pointerId)};clip.onpointermove=e=>{if(!clip.hasPointerCapture(e.pointerId))return;const rect=track.getBoundingClientRect(),delta=(e.clientX-dragX)/rect.width*projectDur;t.offset=Math.max(0,origOff+delta);clip.style.left=Math.min(99,(t.offset/projectDur)*100)+'%';off.value=t.offset.toFixed(2)};clip.onpointerup=()=>saveMultiAudio();clip.onpointercancel=()=>saveMultiAudio();const controls=document.createElement('div');controls.className='ma-controls';const volLabel=document.createElement('label');volLabel.textContent='Vol';const vol=document.createElement('input');vol.type='range';vol.min=0;vol.max=100;vol.value=Math.round(t.vol*100);vol.title='Volume';volLabel.append(vol);vol.oninput=()=>{t.vol=+vol.value/100;t.el.volume=t.vol};vol.onchange=saveMultiAudio;const offLabel=document.createElement('label');offLabel.textContent='Start s';const off=document.createElement('input');off.type='number';off.min=0;off.step=.05;off.value=t.offset;off.title='Start offset seconds';offLabel.append(off);off.onchange=()=>{t.offset=Math.max(0,+off.value||0);clip.style.left=Math.min(99,(t.offset/projectDur)*100)+'%';saveMultiAudio()};const trimLabel=document.createElement('label');trimLabel.textContent='Trim in';const trim=document.createElement('input');trim.type='number';trim.min=0;trim.step=.05;trim.value=t.trim||0;trimLabel.append(trim);trim.onchange=()=>{t.trim=Math.max(0,+trim.value||0);saveMultiAudio()};const endLabel=document.createElement('label');endLabel.textContent='Trim out';const trimEnd=document.createElement('input');trimEnd.type='number';trimEnd.min=0;trimEnd.step=.05;trimEnd.value=t.trimEnd||0;endLabel.append(trimEnd);trimEnd.onchange=()=>{t.trimEnd=Math.max(0,+trimEnd.value||0);saveMultiAudio()};const preview=document.createElement('button');preview.textContent='Preview';preview.onclick=()=>{try{extraAudioTracks.forEach(x=>x!==t&&x.el.pause());t.el.currentTime=t.trim||0;t.el.volume=t.vol;t.el.play().catch(()=>toast('Playback blocked—tap again'))}catch(_){}};const del=document.createElement('button');del.textContent='Remove';del.onclick=()=>{t.el.pause();URL.revokeObjectURL(t.url);extraAudioTracks.splice(i,1);saveMultiAudio();renderMultiAudio()};controls.append(volLabel,offLabel,trimLabel,endLabel,preview,del);row.append(nm,track,controls);list.append(row)})}
async function saveMultiAudio(){try{await IDB.putK('multiAud:'+curId,extraAudioTracks.map(t=>({name:t.name,blob:t.blob,vol:t.vol,offset:t.offset,trim:t.trim,trimEnd:t.trimEnd})));markDirty()}catch(_){toast('Could not save audio tracks')}}
async function restoreMultiAudio(id){try{const saved=await IDB.getK('multiAud:'+id);if(!saved)return;extraAudioTracks.forEach(t=>{t.el.pause();URL.revokeObjectURL(t.url)});extraAudioTracks=[];for(const a of saved){if(!a.blob)continue;const u=URL.createObjectURL(a.blob),el=new Audio(u);el.preload='auto';el.addEventListener('timeupdate',()=>{const end=el.duration-(a.trimEnd||0);if(end>0&&el.currentTime>=end){el.pause();el.currentTime=end}});extraAudioTracks.push({id:newId(),name:a.name,blob:a.blob,url:u,el,vol:a.vol==null?1:a.vol,offset:a.offset||0,trim:a.trim||0,trimEnd:a.trimEnd||0})}renderMultiAudio()}catch(_){}}
function startMultiAudio(i){const start=frameStart(i);extraAudioTracks.forEach(t=>{try{if(t._delayTimer){clearTimeout(t._delayTimer);t._delayTimer=null}t.el.pause();const pos=start-t.offset,begin=Math.max(0,t.trim||0),end=Math.max(begin,t.el.duration-(t.trimEnd||0));if(pos>=0&&begin+pos<end){t.el.currentTime=begin+pos;t.el.volume=t.vol;t.el.play().catch(()=>{})}else if(pos<0&&begin<end){t.el.currentTime=begin;const delay=-pos*1000;const timer=setTimeout(()=>{if(playing&&t.el.currentTime<end)t.el.play().catch(()=>{})},delay);t._delayTimer=timer}}catch(_){}})}
function stopMultiAudio(){extraAudioTracks.forEach(t=>{try{if(t._delayTimer)clearTimeout(t._delayTimer);t.el.pause()}catch(_){}})}



/* ---------- projects library, stored on this device ---------- */
let curId='',projName='Bouncing ball',saveBusy=false,saveAgain=false;
const newId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fread=(f,m)=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r[m](f)});
const readText=f=>fread(f,'readAsText'),readBuf=f=>fread(f,'readAsArrayBuffer'),readURL=f=>fread(f,'readAsDataURL');
function dataURLtoBlob(u){
  try{const i=u.indexOf(','),m=/data:([^;,]+)/.exec(u.slice(0,i)),bin=atob(u.slice(i+1)),a=new Uint8Array(bin.length);
    for(let k=0;k<bin.length;k++)a[k]=bin.charCodeAt(k);return new Blob([a],{type:m?m[1]:'audio/mpeg'})}catch(_){return null}
}
function thumbURL(){
  const c=document.createElement('canvas');c.width=160;c.height=90;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,160,90);g.save();g.scale(160/W,90/H);drawFrame(g,frames[0]);g.restore();
  return c.toDataURL('image/jpeg',.7);
}
async function saveNow(){
  if(!curId)return;
  if(saveBusy){saveAgain=true;return}
  saveBusy=true;
  try{
    const json=projectJSON();
    await IDB.putK('proj:'+curId,json);
    await IDB.putK('meta:'+curId,{id:curId,name:projName,updated:Date.now(),thumb:thumbURL(),frames:frames.length,bytes:json.length});
    await IDB.putK('last',curId);
    if(!saveNow.p&&navigator.storage&&navigator.storage.persist){saveNow.p=1;navigator.storage.persist().catch(()=>{})}
  }catch(_){}
  saveBusy=false;
  if(saveAgain){saveAgain=false;saveNow()}
}
async function flushSave(){clearTimeout(saveT);commitFloat();await saveNow()}
async function newProj(){
  if(playing)stop();
  await flushSave();
  curId=newId();projName='Untitled';$('pname').value=projName;extraAudioTracks.forEach(t=>{t.el.pause();URL.revokeObjectURL(t.url)});extraAudioTracks=[];renderMultiAudio();
  newProject();IDB.putK('last',curId);markDirty();
  toast('New project started. Your other projects are under Projects.');
}
async function openLib(id){
  if(id===curId){$('projs').hidden=true;return}
  await flushSave();
  const json=await IDB.getK('proj:'+id);
  if(!json){toast('Could not open that project');return}
  const prev=curId;curId=id;
  if(await loadText(json,true)){
    const m=await IDB.getK('meta:'+id);
    if(m&&m.name){projName=m.name;$('pname').value=projName}
    removeAudio(true);
    const a=await IDB.getK('aud:'+id);if(a&&a.blob){audVol=a.vol==null?1:a.vol;audDelay=a.delay||0;audTrim=a.trim||0;await loadAudio(a.blob,a.name,true)}await restoreMultiAudio(id)
    IDB.putK('last',id);$('projs').hidden=true;toast('Opened '+projName);
  }else{curId=prev;toast('That project could not be opened')}
}
async function delProj(id){
  await IDB.delK('proj:'+id);await IDB.delK('meta:'+id);await IDB.delK('aud:'+id);
  if(id===curId){curId=newId();projName='Untitled';$('pname').value=projName;extraAudioTracks.forEach(t=>{t.el.pause();URL.revokeObjectURL(t.url)});extraAudioTracks=[];renderMultiAudio();newProject();IDB.putK('last',curId);markDirty()}
  showProjects(true);
}
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'};
async function showProjects(keep){
  if(!keep){if(playing)stop();await flushSave()}
  const box=$('projlist');box.textContent='';$('projs').hidden=false;
  const list=(await IDB.list('meta:')).sort((a,b)=>b.updated-a.updated);
  if(!list.length)box.textContent='Nothing saved yet. Your work saves itself a moment after each change.';
  list.forEach(m=>{
    const row=document.createElement('div');row.className='pcard'+(m.id===curId?' cur':'');
    const im=new Image();im.alt='';im.src=m.thumb||'';
    const pi=document.createElement('div');pi.className='pi';
    const nm=document.createElement('b');nm.textContent=m.name||'Untitled';
    const sub=document.createElement('span');sub.className='note';sub.textContent=ago(m.updated)+' · '+m.frames+' frames · '+Math.max(1,Math.round(m.bytes/1048576*10)/10)+' MB';
    pi.append(nm,sub);
    const op=document.createElement('button');op.textContent=m.id===curId?'Current':'Open';op.onclick=()=>openLib(m.id);
    const dl=document.createElement('button');dl.textContent='Delete';let armed=0;
    dl.onclick=()=>{if(!armed){armed=1;dl.textContent='Sure?';setTimeout(()=>{armed=0;dl.textContent='Delete'},3000)}else delProj(m.id)};
    row.append(im,pi,op,dl);box.append(row);
  });
  const si=$('storeinfo');si.textContent='Saved on this device only. Nothing is uploaded.';
  if(navigator.storage&&navigator.storage.estimate)navigator.storage.estimate().then(e=>{
    const mb=v=>Math.round(v/1048576);si.textContent='Saved on this device only. Nothing is uploaded. Using '+mb(e.usage)+' MB of about '+mb(e.quota)+' MB available.';
  }).catch(()=>{});
}
async function exportJSON(){
  commitFloat();
  let j=JSON.parse(projectJSON());
  if(audioBlob){try{j.audio={name:audioName,vol:audVol,delay:audDelay,trim:audTrim,data:await readURL(audioBlob)}}catch(_){}}
  // Embed additional audio clips in portable project files instead of leaving
  // them stranded in this browser's IndexedDB.
  if(extraAudioTracks.length){try{j.audioTracks=await Promise.all(extraAudioTracks.map(async t=>({name:t.name,vol:t.vol,offset:t.offset,trim:t.trim||0,trimEnd:t.trimEnd||0,data:await readURL(t.blob)})))}catch(_){toast('Some additional audio could not be embedded')}}
  saveFile(((projName||'animation').replace(/[^\w\- ]+/g,'').trim()||'animation')+'.tween.json',JSON.stringify(j));
}
async function importPortableAudioTracks(list){
  if(!Array.isArray(list))return;
  extraAudioTracks.forEach(t=>{try{t.el.pause();URL.revokeObjectURL(t.url)}catch(_){}});extraAudioTracks=[];
  for(const a of list){try{const blob=dataURLtoBlob(a.data);if(!blob)continue;const url=URL.createObjectURL(blob),el=new Audio(url);el.preload='auto';const t={id:newId(),name:String(a.name||'Audio clip'),blob,url,el,vol:clamp(+a.vol||0,0,1),offset:Math.max(0,+a.offset||0),trim:Math.max(0,+a.trim||0),trimEnd:Math.max(0,+a.trimEnd||0)};el.addEventListener('timeupdate',()=>{const end=el.duration-(t.trimEnd||0);if(end>0&&el.currentTime>=end){el.pause();el.currentTime=end}});extraAudioTracks.push(t)}catch(_){}}
  renderMultiAudio();if(curId)await saveMultiAudio();
}
async function importFile(f){
  let text;try{text=await readText(f)}catch(_){toast('Could not read that file');return}
  await flushSave();
  const prev=curId,prevName=projName;
  curId=newId();projName=(f.name||'Imported').replace(/\.(tween\.)?json$/i,'').slice(0,40)||'Imported';
  if(await loadText(text,false)){$('pname').value=projName;IDB.putK('last',curId);try{const j=JSON.parse(text);await importPortableAudioTracks(j.audioTracks)}catch(_){}markDirty()}
  else{curId=prev;projName=prevName}
}
async function bootProjects(){
  let id=null,json=null,m=null;
  try{
    id=await IDB.getK('last');
    if(id){json=await IDB.getK('proj:'+id);m=await IDB.getK('meta:'+id)}
    if(!json){const old=await IDB.getK('cur');if(old){json=old;id=newId()}}
  }catch(_){}
  if(json&&await loadText(json,true)){
    curId=id;if(m&&m.name){projName=m.name;$('pname').value=projName}
    try{const a=await IDB.getK('aud:'+id);if(a&&a.blob)await loadAudio(a.blob,a.name,true);await restoreMultiAudio(id)}catch(_){}
    toast('Restored '+projName);markDirty();
  }else{
    curId=newId();projName='Bouncing ball';$('pname').value=projName;
    toast('Example loaded. Everything you draw is saved on this device.');markDirty();
  }
}
$('projbtn').onclick=()=>showProjects();$('projclose').onclick=()=>{$('projs').hidden=true};
$('projnew').onclick=async()=>{$('projs').hidden=true;await newProj()};
$('pname').oninput=e=>{projName=e.target.value.slice(0,40)||'Untitled';markDirty()};
$('save').onclick=()=>exportJSON();
window.addEventListener('pagehide',()=>{clearTimeout(saveT);saveNow()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(saveT);saveNow()}});


/* ---------- lip sync ---------- */
const MOUTHS={
  A:{w:.5,t:0,b:0,line:1,name:'Rest'},
  B:{w:.5,t:.07,b:.12,name:'Small'},
  C:{w:.7,t:.13,b:.3,teeth:1,name:'Eh'},
  D:{w:.78,t:.2,b:.55,teeth:1,tongue:1,name:'Ah'},
  E:{w:.46,t:.2,b:.26,round:1,name:'Oh'},
  F:{w:.28,t:.13,b:.15,round:1,name:'Oo'},
  G:{w:.95,t:.09,b:.2,teeth:1,name:'Ee'}
};
let lipPos={x:W*.5,y:H*.62},lipPlace=false;
function drawMouth(g,k,cx,cy,s,col){
  const m=MOUTHS[k],w=m.w*s/2,t=m.t*s,b=m.b*s;
  g.save();g.translate(cx,cy);g.lineJoin='round';g.lineCap='round';g.strokeStyle=col;g.lineWidth=Math.max(2,s*.045);
  g.beginPath();
  if(m.line){g.moveTo(-w,0);g.quadraticCurveTo(0,s*.06,w,0);g.stroke();g.restore();return}
  const path=()=>{g.beginPath();if(m.round)g.ellipse(0,(b-t)/2,w,(t+b)/2,0,0,Math.PI*2);
    else{g.moveTo(-w,0);g.bezierCurveTo(-w*.55,-t*1.35,w*.55,-t*1.35,w,0);g.bezierCurveTo(w*.6,b*1.3,-w*.6,b*1.3,-w,0);g.closePath()}};
  path();g.fillStyle='#4a1717';g.fill();
  g.save();g.clip();
  if(m.tongue){g.fillStyle='#e0707c';g.beginPath();g.ellipse(0,b*.95,w*.55,b*.4,0,0,Math.PI*2);g.fill()}
  if(m.teeth){g.fillStyle='#fff';g.fillRect(-w,-t*1.4,w*2,t*1.4+Math.max(2,s*.05))}
  g.restore();path();g.stroke();g.restore();
}
const lipSize=()=>+$('lipsize').value*(W/960);
function updLip(){
  if(!$('lip'))return;
  $('lipinfo').textContent=audioBuf?'Audio: '+audioName+' ('+audioBuf.duration.toFixed(1)+' s). The mouth shape for each frame is chosen from how loud and sharp the sound is in that frame.':'Add an audio file first. The mouth shapes follow the sound.';
  $('lippos').textContent='Mouth at '+Math.round(lipPos.x)+', '+Math.round(lipPos.y);
  const c=$('lipprev'),g=c.getContext('2d'),col=$('lipcol').value,ks=Object.keys(MOUTHS),cw=c.width/ks.length;
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  ks.forEach((k,i)=>{drawMouth(g,k,(i+.5)*cw,40,52,col);g.fillStyle='#667086';g.font='13px sans-serif';g.textAlign='center';g.fillText(MOUTHS[k].name,(i+.5)*cw,88)});
}
function lipPreviewMouth(){
  lx.clearRect(0,0,W,H);live.style.opacity=1;drawMouth(lx,'C',lipPos.x,lipPos.y,lipSize(),$('lipcol').value);
  setTimeout(()=>{if(!flt&&!drawing)lx.clearRect(0,0,W,H)},1800);
}
function visemes(sens){
  const ch=audioBuf.getChannelData(0),sr=audioBuf.sampleRate,feat=[];let t=0;
  for(let i=0;i<frames.length;i++){
    const dur=(frames[i].hold||1)/fps,a=Math.floor(Math.max(0,t-audDelay+audTrim)*sr),b=Math.min(ch.length,Math.floor(Math.max(0,t+dur-audDelay+audTrim)*sr));
    let e=0,z=0;const c=b-a;
    for(let k=a+1;k<b;k++){e+=ch[k]*ch[k];if((ch[k]>0)!==(ch[k-1]>0))z++}
    feat.push(c>1?{rms:Math.sqrt(e/c),zcr:z/c}:{rms:0,zcr:0});t+=dur;
  }
  const sorted=feat.map(f=>f.rms).sort((x,y)=>x-y),ref=sorted[Math.floor(sorted.length*.95)]||1e-6;
  return feat.map(f=>{
    const lv=Math.min(1.5,f.rms/ref*sens),z=f.zcr;
    if(lv<.09)return'A';
    if(z>.16)return lv>.35?'G':'B';
    if(lv<.25)return'B';
    if(z<.025&&lv<.5)return'F';
    if(z<.045&&lv<.75)return'E';
    return lv<.5?'C':'D';
  });
}
function lipGenerate(){
  if(!audioBuf){toast('Add an audio file first');return}
  if(playing)stop();commitFloat();
  if($('lipext').checked){
    let cover=frameStart(frames.length);
    while(cover<audioBuf.duration-.01&&frames.length<3000){
      const last=frames[frames.length-1];
      frames.push({layers:last.layers.map(c=>{const m=mk();m.getContext('2d').drawImage(c,0,0);return m}),meta:cloneMeta(last.meta),fx:cloneFx(last.fx),hold:1});cover+=1/fps;
    }
  }
  const keys=visemes(+$('lipsens').value/100),col=$('lipcol').value,s=lipSize();
  frames.forEach((f,i)=>{
    let k=f.meta.findIndex(m=>m.name==='Mouth');
    if(k<0){f.meta.push({name:'Mouth',visible:true,opacity:1});f.layers.push(mk());k=f.meta.length-1}
    f.meta[k].visible=true;const g=f.layers[k].getContext('2d');g.clearRect(0,0,W,H);drawMouth(g,keys[i],lipPos.x,lipPos.y,s,col);
  });
  buildStrip();setFrame(0);li=Math.max(0,meta.findIndex(m=>m.name==='Mouth'));buildLayers();hud();
  $('lip').hidden=true;toast('Lip sync done: '+frames.length+' frames. Edit any mouth with the Select tool.');
}
$('lipbtn').onclick=()=>{if(playing)stop();commitFloat();$('lip').hidden=false;updLip()};
$('lipclose').onclick=()=>{$('lip').hidden=true};
$('lipplace').onclick=()=>{$('lip').hidden=true;lipPlace=true;toast('Tap or click where the mouth should go')};
$('lipgo').onclick=lipGenerate;
$('lipcol').oninput=updLip;$('lipsize').oninput=updLip;


/* ---------- separate pen and eraser settings ---------- */
const TOOLSET={pen:{size:6,alpha:1,smooth:4},eraser:{size:22,alpha:1,smooth:2}};
let curGrp='pen';
function applyToolSettings(t){
  const g=t==='eraser'?'eraser':'pen';if(g===curGrp)return;
  TOOLSET[curGrp]={size:size,alpha:alpha,smooth:smooth};curGrp=g;
  const v=TOOLSET[g];size=v.size;alpha=v.alpha;smooth=v.smooth;
  $('size').value=size;$('sizev').textContent=size;$('alpha').value=Math.round(alpha*100);$('smooth').value=smooth;
  $('sizel').textContent=g==='eraser'?'Eraser size':'Pen size';
}

/* ---------- shift keeps lines straight and shapes square ---------- */
let shiftDown=false;
function constrain(d,p,e){
  if(!(shiftDown||(e&&e.shiftKey)))return p;
  const dx=p.x-d.start.x,dy=p.y-d.start.y;
  if(d.t==='rect'||d.t==='ellipse'){const m=Math.max(Math.abs(dx),Math.abs(dy));return{x:d.start.x+(dx<0?-m:m),y:d.start.y+(dy<0?-m:m)}}
  const len=Math.hypot(dx,dy),q=Math.PI/12,a=Math.round(Math.atan2(dy,dx)/q)*q;
  return{x:d.start.x+Math.cos(a)*len,y:d.start.y+Math.sin(a)*len};
}
window.addEventListener('keydown',e=>{if(e.key==='Shift'){shiftDown=true;if(drawing&&(drawing.t==='pen'||drawing.t==='eraser'))strokeRefresh(drawing,drawing.lastE)}});
window.addEventListener('keyup',e=>{if(e.key==='Shift'){shiftDown=false;if(drawing&&(drawing.t==='pen'||drawing.t==='eraser'))strokeRefresh(drawing,null)}});
window.addEventListener('blur',()=>{shiftDown=false});

/* ---------- recent colours ---------- */
let recent=[];
try{recent=JSON.parse(localStorage.getItem('tw-recent')||'[]').filter(c=>/^#[0-9a-f]{6}$/i.test(c)).slice(0,12)}catch(e){}
function buildRecent(){
  const box=$('recent');if(!box)return;box.innerHTML='';
  recent.forEach(c=>{const b=document.createElement('button');b.className='rc';b.style.background=c;b.title='Recent colour '+c;b.setAttribute('aria-label','Recent colour '+c);
    b.onclick=()=>{setColor(c)};box.append(b)});
}
function useColor(c){
  if(!c||!/^#[0-9a-f]{6}$/i.test(c))return;c=c.toLowerCase();
  recent=recent.filter(x=>x!==c);recent.unshift(c);if(recent.length>12)recent.length=12;
  try{localStorage.setItem('tw-recent',JSON.stringify(recent))}catch(e){}
  buildRecent();
}
function setColor(c){color=c;$('color').value=c}
(function(){const box=$('tools'),r=document.createElement('div');r.id='recent';r.title='Recently used colours';box.append(r);buildRecent();
  $('color').addEventListener('change',()=>useColor($('color').value))})();

/* ---------- selected object properties ---------- */
const OP=id=>$(id);
function ensureOwnBmp(){if(flt._own)return;const c=document.createElement('canvas');c.width=flt.bmp.width;c.height=flt.bmp.height;c.getContext('2d').drawImage(flt.bmp,0,0);flt.bmp=c;flt._own=true}
function recolor(bmp,hex){const c=document.createElement('canvas');c.width=bmp.width;c.height=bmp.height;const g=c.getContext('2d');g.drawImage(bmp,0,0);g.globalCompositeOperation='source-in';g.fillStyle=hex;g.fillRect(0,0,c.width,c.height);return c}
const OFFS=[];for(let i=0;i<12;i++){const a=i/12*Math.PI*2;OFFS.push([Math.cos(a),Math.sin(a)])}
function thickness(bmp,dir){ // dir +1 thicker, -1 thinner
  const w=bmp.width,h=bmp.height,pad=dir>0?2:0,c=document.createElement('canvas');c.width=w+pad*2;c.height=h+pad*2;const g=c.getContext('2d');
  if(dir>0){OFFS.forEach(o=>g.drawImage(bmp,pad+o[0]*1.5,pad+o[1]*1.5));g.drawImage(bmp,pad,pad)}
  else{
    g.drawImage(bmp,0,0);
    OFFS.forEach(o=>{const t=document.createElement('canvas');t.width=w;t.height=h;t.getContext('2d').drawImage(bmp,o[0]*1.5,o[1]*1.5);g.globalCompositeOperation='destination-in';g.drawImage(t,0,0);g.globalCompositeOperation='source-over'})
  }
  return c;
}
function trimBmp(c){
  const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  if(x1<0)return null;const o=document.createElement('canvas');o.width=x1-x0+1;o.height=y1-y0+1;o.getContext('2d').drawImage(c,-x0,-y0);return{c:o,x0,y0};
}
function setBmp(c){ // swap bitmap keeping on-screen centre
  const t=trimBmp(c);if(!t)return;
  const ox=(c.width-t.c.width)/2-t.x0,oy=(c.height-t.c.height)/2-t.y0; // centre shift inside padded canvas
  flt.bmp=t.c;flt.w=t.c.width;flt.h=t.c.height;flt._own=true;
  const cs=Math.cos(flt.rot),sn=Math.sin(flt.rot),dx=-ox*flt.sx,dy=-oy*flt.sy;
  flt.cx+=dx*cs-dy*sn;flt.cy+=dx*sn+dy*cs;
}
function shapeOK(){const f=flt;return f&&f.shape&&Math.abs(f.sx-1)<1e-3&&Math.abs(f.sy-1)<1e-3&&Math.abs(f.rot)<1e-3}
function regenShape(){
  const s=flt.shape,dx=flt.cx-s.cx0,dy=flt.cy-s.cy0,c=document.createElement('canvas');c.width=W;c.height=H;
  const g=c.getContext('2d'),oc=color,of=fillShape;color=s.color;fillShape=s.fill;g.fillStyle=g.strokeStyle=s.color;
  shape(g,s.t,{x:s.a.x+dx,y:s.a.y+dy},{x:s.b.x+dx,y:s.b.y+dy},s.size);color=oc;fillShape=of;
  const t=trimBmp(c);if(!t)return;
  s.a={x:s.a.x+dx,y:s.a.y+dy};s.b={x:s.b.x+dx,y:s.b.y+dy};
  flt.bmp=t.c;flt.w=t.c.width;flt.h=t.c.height;flt.cx=t.x0+flt.w/2;flt.cy=t.y0+flt.h/2;s.cx0=flt.cx;s.cy0=flt.cy;flt._own=true;
}
function objChanged(){showFloat();render();objSync(true)}
function objSync(force){
  const f=flt;if(!f)return;const set=(id,v)=>{const e=OP(id);if(e&&(force||document.activeElement!==e))e.value=v};
  set('op_x',Math.round(f.cx));set('op_y',Math.round(f.cy));set('op_w',Math.round(f.w*Math.abs(f.sx)));set('op_h',Math.round(f.h*Math.abs(f.sy)));
  set('op_r',Math.round(((f.rot*180/Math.PI)%360+360)%360));set('op_a',Math.round(f.alpha*100));
  const sh=!!f.shape;OP('op_shape').hidden=!sh;
  if(sh){set('op_lw',f.shape.size);OP('op_fill').checked=!!f.shape.fill;set('op_col',f.shape.color);OP('op_lw').disabled=OP('op_fill').disabled=!shapeOK()}
}
function objColor(hex){
  if(!flt)return;
  if(flt.shape){flt.shape.color=hex;if(shapeOK())regenShape();else{ensureOwnBmp();flt.bmp=recolor(flt.bmp,hex);flt.shape.color=hex}}
  else{ensureOwnBmp();flt.bmp=recolor(flt.bmp,hex)}
  useColor(hex);OP('op_col').value=hex;objChanged();
}
(function(){
  const box=$('floatopts'),p=document.createElement('div');p.id='objprops';
  p.innerHTML='<div class="oph">Object properties</div>'+
  '<label>Colour <input id="op_col" type="color" value="#1b1f2a"></label>'+
  '<label>Opacity <input id="op_a" type="range" min="5" max="100" value="100"></label>'+
  '<div id="op_shape" hidden><label>Line width <input id="op_lw" type="number" min="1" max="120" value="6"></label><label>Filled <input id="op_fill" type="checkbox"></label></div>'+
  '<div class="opg"><label>X<input id="op_x" type="number"></label><label>Y<input id="op_y" type="number"></label><label>W<input id="op_w" type="number" min="1"></label><label>H<input id="op_h" type="number" min="1"></label><label>Rot°<input id="op_r" type="number"></label></div>'+
  '<div class="opb"><button id="op_fh" title="Flip horizontally">Flip ↔</button><button id="op_fv" title="Flip vertically">Flip ↕</button><button id="op_th" title="Thicker lines">Thicker</button><button id="op_tn" title="Thinner lines">Thinner</button><button id="op_dup" title="Duplicate this selection">Duplicate</button><button id="op_del" title="Delete object">Delete</button></div>';
  box.insertBefore(p,box.firstChild);
  const num=(id,fn)=>{OP(id).oninput=()=>{if(!flt)return;const v=parseFloat(OP(id).value);if(isNaN(v))return;fn(v);showFloat();render()}};
  num('op_x',v=>flt.cx=v);num('op_y',v=>flt.cy=v);
  num('op_w',v=>{if(v>0)flt.sx=Math.sign(flt.sx||1)*v/flt.w});num('op_h',v=>{if(v>0)flt.sy=Math.sign(flt.sy||1)*v/flt.h});
  num('op_r',v=>setRotAbout(v*Math.PI/180));num('op_a',v=>flt.alpha=clamp(v,5,100)/100);
  OP('op_col').oninput=e=>{objColor(e.target.value)};
  OP('op_lw').oninput=()=>{if(!flt||!flt.shape)return;const v=clamp(parseInt(OP('op_lw').value)||1,1,120);flt.shape.size=v;regenShape();objChanged()};
  OP('op_fill').onchange=()=>{if(!flt||!flt.shape)return;flt.shape.fill=OP('op_fill').checked;regenShape();objChanged()};
  OP('op_fh').onclick=()=>{if(flt){flt.sx*=-1;objChanged()}};OP('op_fv').onclick=()=>{if(flt){flt.sy*=-1;objChanged()}};
  OP('op_th').onclick=()=>{if(!flt)return;ensureOwnBmp();if(flt.shape){flt.shape=null}setBmp(thickness(flt.bmp,1));objChanged()};
  OP('op_tn').onclick=()=>{if(!flt)return;ensureOwnBmp();if(flt.shape){flt.shape=null}setBmp(thickness(flt.bmp,-1));objChanged()};
  OP('op_dup').onclick=()=>{if(!flt)return;const f=flt;const L=layerCanvas();commitFloat(false);pushUndo(L);makeFloat(f.bmp,f.w,f.h,f.cx+18,f.cy+18,f.alpha,{sx:f.sx,sy:f.sy,rot:f.rot,objectName:(f.objectName||'Object')+' copy'});markDirty();toast('Duplicate created')};OP('op_del').onclick=()=>{if(flt)deleteSel()};
  box.addEventListener('keydown',e=>e.stopPropagation());
})();

/* ---------- animation templates ---------- */
const INK='#1b1f2a',FAR='#6b7385',SKIN='#f4cfa6';
const sPt=(x,y,a,L,f)=>({x:x+f*Math.sin(a)*L,y:y+Math.cos(a)*L});
function limb(g,pts,col,w){g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y));g.stroke()}
function stick(g,o){
  const f=o.f||1,lean=o.lean||0,T=o.legLen||58,TO=o.torsoLen||72,UA=(o.armLen||42),FA=(o.armLen||40),HR=o.headSize||20,th=o.th,sh=o.sh,ua=o.ua||[0,0],fa=o.fa||[.15,.15];
  let hy=o.hy;if(hy==null){let d=0;for(let k=0;k<2;k++)d=Math.max(d,Math.cos(th[k])*T+Math.cos(sh[k])*T);hy=o.gy-d}
  const hip={x:o.x,y:hy},sn=Math.sin(lean),cs=Math.cos(lean);
  const neck={x:hip.x+f*sn*TO,y:hip.y-cs*TO},sho={x:hip.x+f*sn*(TO-8),y:hip.y-cs*(TO-8)},hd=lean+(o.hd||0);
  const head={x:neck.x+f*Math.sin(hd)*HR*1.1,y:neck.y-Math.cos(hd)*HR*1.1};
  const leg=k=>{const kn=sPt(hip.x,hip.y,th[k],T,f);return[hip,kn,sPt(kn.x,kn.y,sh[k],T,f)]};
  const arm=k=>{const el=sPt(sho.x,sho.y,ua[k],UA,f);return[sho,el,sPt(el.x,el.y,fa[k],FA,f)]};
  limb(g,leg(1),FAR,7);limb(g,arm(1),FAR,7);
  limb(g,[hip,neck],INK,8);
  g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=7;g.beginPath();g.arc(head.x,head.y,HR,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle=INK;g.beginPath();g.arc(head.x+f*HR*.45,head.y-HR*.15,Math.max(2,HR*.15),0,Math.PI*2);g.fill();
  limb(g,leg(0),INK,7);limb(g,arm(0),INK,7);
  return{hip,head};
}
function stickFront(g,o){
  const x=o.x,hy=o.gy-116,neck={x,y:hy-72},sho={x,y:hy-64},a=o.arm||0;
  limb(g,[{x:x-8,y:hy},{x:x-22,y:o.gy}],INK,7);limb(g,[{x:x+8,y:hy},{x:x+22,y:o.gy}],INK,7);
  limb(g,[{x,y:hy},neck],INK,8);
  limb(g,[sho,{x:x-26-a*8,y:sho.y+46},{x:x-30-a*14,y:sho.y+84-a*10}],INK,7);limb(g,[sho,{x:x+26+a*8,y:sho.y+46},{x:x+30+a*14,y:sho.y+84-a*10}],INK,7);
  g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=7;g.beginPath();g.arc(x,neck.y-22,20,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle=INK;[-7,7].forEach(d=>{g.beginPath();g.arc(x+d,neck.y-24,3,0,Math.PI*2);g.fill()});
}
function walkPose(ph){const A=.5,t0=A*Math.sin(ph),t1=A*Math.sin(ph+Math.PI),c=Math.cos(ph),s=Math.sin(ph);
  return{th:[t0,t1],sh:[t0-.9*Math.max(0,c),t1-.9*Math.max(0,-c)],ua:[-.55*s,.55*s],fa:[-.55*s+.5,.55*s+.5],lean:.06}}
function ground(g,gy,off){g.strokeStyle=INK;g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(30,gy+3);g.lineTo(930,gy+3);g.stroke();
  if(off!=null){g.lineWidth=3;g.strokeStyle=FAR;for(let x=-110+off;x<980;x+=110){g.beginPath();g.moveTo(x,gy+22);g.lineTo(x+40,gy+22);g.stroke()}}}
function chair(g,gy){
  g.strokeStyle='#8a5a2b';g.lineCap='round';g.lineWidth=9;const sy=gy-58+6;
  g.beginPath();g.moveTo(552,sy);g.lineTo(664,sy);g.stroke();
  g.beginPath();g.moveTo(662,sy);g.lineTo(662,sy-130);g.stroke();
  g.lineWidth=8;g.beginPath();g.moveTo(560,sy);g.lineTo(556,gy);g.moveTo(656,sy);g.lineTo(660,gy);g.stroke();
}
function shadow(g,x,gy,k){g.fillStyle='rgba(0,0,0,.12)';g.beginPath();g.ellipse(x,gy+8,46*k,7*k,0,0,Math.PI*2);g.fill()}
const GY=470,ease=t=>t*t*(3-2*t);
function sitFrame(i,gs){
  const sc=gs[0],ch=gs[1];ground(sc,GY);chair(sc,GY);
  if(i<12){stick(ch,Object.assign(walkPose(i/6*Math.PI*2),{x:120+i*38,gy:GY,f:1}));return}
  if(i<14){stickFront(ch,{x:540,gy:GY,arm:i-12});return}
  if(i<22){const t=(i-13)/8,e=ease(t),st={th:[Math.PI/2*e,Math.PI/2*e],sh:[0,0],ua:[.5*e+.2*Math.sin(Math.PI*e),.5*e],fa:[.9*e+.2*Math.sin(Math.PI*e),.9*e],lean:.35*Math.sin(Math.PI*e),x:540+70*e,gy:GY,f:-1};
    if(t===1)st.hy=GY-58;stick(ch,st);return}
  const k=i-22;stick(ch,{th:[Math.PI/2,Math.PI/2],sh:[0,0],ua:[2.3,.5],fa:[2.3+.7*Math.sin(k*Math.PI),.9],lean:0,hd:.1*(k%2?1:-1),x:610,gy:GY,hy:GY-58,f:-1});
}
function jumpFrame(i,gs){
  const sc=gs[0],ch=gs[1],x=480;let o,h=0;
  if(i<3){const c=[.2,.55,.9][i];o={th:[c,c],sh:[-.3*c,-.3*c],ua:[-c,-c],fa:[-c+.3,-c+.3],lean:c*.5}}
  else if(i===3)o={th:[.1,.1],sh:[0,0],ua:[2.6,2.6],fa:[2.7,2.7],lean:0};
  else if(i<8){const u=(i-3)/5;h=150*4*u*(1-u);o={th:[.5,.3],sh:[-.4,-.9],ua:[2.4-u*1.2,2.4-u*1.2],fa:[2.5-u*1.2,2.5-u*1.2],lean:.05,hy:GY-110-h}}
  else{const c=[.8,.9,.4,0][i-8];o={th:[c,c],sh:[-.3*c,-.3*c],ua:[1.2-(i-8)*.35,1.2-(i-8)*.35],fa:[1.3-(i-8)*.3,1.3-(i-8)*.3],lean:c*.4}}
  ground(sc,GY);shadow(sc,x,GY,1-h/260);stick(ch,Object.assign(o,{x,gy:GY,f:1}));
}
/* hands */
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
function capsOf(g,list){g.lineCap='round';g.strokeStyle=INK;list.forEach(c=>{g.lineWidth=c[4]+7;g.beginPath();g.moveTo(c[0],c[1]);g.lineTo(c[2],c[3]);g.stroke()});
  g.strokeStyle=SKIN;list.forEach(c=>{g.lineWidth=c[4];g.beginPath();g.moveTo(c[0],c[1]);g.lineTo(c[2],c[3]);g.stroke()})}
function hand(g,type,cx,cy,s,rot){
  g.save();g.translate(cx,cy);g.rotate(rot||0);g.scale(s,s);g.lineJoin='round';
  const fist=type==='fist'||type==='point'||type==='thumb'||type==='peace';
  const up=[],base=[];
  if(type==='open'){[[-24,54],[-8,66],[8,60],[24,48]].forEach(a=>up.push([a[0],-6,a[0],-10-a[1],13]));up.push([-30,30,-60,-8,15])}
  if(type==='ok'){[[2,58],[18,52],[34,42]].forEach(a=>up.push([a[0],-6,a[0],-10-a[1],13]));}
  if(type==='point')up.push([-20,-6,-20,-84,13]);
  if(type==='thumb')up.push([-22,-6,-22,-70,16]);
  if(type==='peace'){up.push([-16,-6,-30,-80,13]);up.push([6,-6,20,-80,13])}
  capsOf(g,up);
  g.fillStyle=SKIN;g.strokeStyle=INK;g.lineWidth=7;
  if(fist){rr(g,-36,-20,72,68,22)}else{rr(g,-36,-12,72,66,22)}
  g.fill();g.stroke();capsOf(g,up.map(c=>[c[0],c[1]+ (fist?4:6),c[2],c[3],c[4]]));
  g.strokeStyle=INK;g.lineWidth=4;
  if(fist){[-12,6,24].forEach(x=>{g.beginPath();g.moveTo(x,-18);g.lineTo(x,2);g.stroke()});
    if(type!=='thumb'){capsOf(g,[[-30,26,12,22,16]])}else{g.beginPath()}}
  if(type==='ok'){g.beginPath();g.arc(-20,-30,22,0,Math.PI*2);g.strokeStyle=INK;g.lineWidth=17;g.stroke();g.strokeStyle=SKIN;g.lineWidth=10;g.stroke();capsOf(g,[[-30,34,-14,0,15]])}
  g.restore();
}
const HANDS=['open','fist','point','thumb','peace','ok'];
/* faces and eyes */
function eye(g,cx,cy,o){
  o=o||{};g.save();g.lineCap='round';g.strokeStyle=INK;g.lineWidth=6;
  if(o.mode==='happy'){g.beginPath();g.arc(cx,cy+10,30,Math.PI*1.12,Math.PI*1.88);g.stroke()}
  else if(o.mode==='closed'){g.beginPath();g.arc(cx,cy-12,30,Math.PI*.12,Math.PI*.88);g.stroke()}
  else{const rx=o.big?40:34,ry=o.big?34:26;g.fillStyle='#fff';g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.fill();
    g.fillStyle=INK;g.beginPath();g.arc(cx+(o.px||0)*14,cy+(o.py||0)*10,o.big?8:11,0,Math.PI*2);g.fill();
    if(o.lid){g.save();g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.clip();g.fillStyle=o.skin||SKIN;g.fillRect(cx-rx-2,cy-ry-2,rx*2+4,ry*2*o.lid+2);
      g.restore();g.beginPath();g.moveTo(cx-rx,cy-ry+ry*2*o.lid);g.lineTo(cx+rx,cy-ry+ry*2*o.lid);g.stroke()}
    g.beginPath();g.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);g.stroke()}
  g.restore();
}
function head(g,cx,cy){g.fillStyle=SKIN;g.strokeStyle=INK;g.lineWidth=7;g.beginPath();g.ellipse(cx,cy,150,172,0,0,Math.PI*2);g.fill();g.stroke()}
function brow(g,x1,y1,x2,y2){g.strokeStyle=INK;g.lineWidth=9;g.lineCap='round';g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
function mouthArc(g,cx,cy,r,a0,a1,fill){g.strokeStyle=INK;g.lineWidth=7;g.lineCap='round';g.beginPath();g.arc(cx,cy,r,a0,a1);if(fill){g.fillStyle='#7a2630';g.fill()}g.stroke()}
const FACES=['neutral','happy','sad','angry','surprised','wink'];
function face(g,k,noMouth){
  const cx=480,cy=270;head(g,cx,cy);const L=[410,230],R=[550,230];
  if(k==='neutral'){eye(g,L[0],L[1]);eye(g,R[0],R[1]);brow(g,L[0]-30,L[1]-50,L[0]+30,L[1]-52);brow(g,R[0]-30,R[1]-52,R[0]+30,R[1]-50);if(!noMouth){g.strokeStyle=INK;g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(440,360);g.lineTo(520,360);g.stroke()}}
  if(k==='happy'){eye(g,L[0],L[1],{mode:'happy'});eye(g,R[0],R[1],{mode:'happy'});brow(g,L[0]-30,L[1]-54,L[0]+30,L[1]-62);brow(g,R[0]-30,R[1]-62,R[0]+30,R[1]-54);mouthArc(g,cx,330,62,.12*Math.PI,.88*Math.PI,true)}
  if(k==='sad'){eye(g,L[0],L[1],{py:1,lid:.25});eye(g,R[0],R[1],{py:1,lid:.25});brow(g,L[0]-30,L[1]-34,L[0]+30,L[1]-58);brow(g,R[0]-30,R[1]-58,R[0]+30,R[1]-34);mouthArc(g,cx,400,58,1.15*Math.PI,1.85*Math.PI)}
  if(k==='angry'){eye(g,L[0],L[1],{lid:.3});eye(g,R[0],R[1],{lid:.3});brow(g,L[0]-34,L[1]-62,L[0]+30,L[1]-34);brow(g,R[0]-30,R[1]-34,R[0]+34,R[1]-62);mouthArc(g,cx,392,52,1.15*Math.PI,1.85*Math.PI)}
  if(k==='surprised'){eye(g,L[0],L[1],{big:1});eye(g,R[0],R[1],{big:1});brow(g,L[0]-30,L[1]-70,L[0]+30,L[1]-74);brow(g,R[0]-30,R[1]-74,R[0]+30,R[1]-70);g.fillStyle='#7a2630';g.strokeStyle=INK;g.lineWidth=7;g.beginPath();g.ellipse(cx,370,30,40,0,0,Math.PI*2);g.fill();g.stroke()}
  if(k==='wink'){eye(g,L[0],L[1]);eye(g,R[0],R[1],{mode:'closed'});brow(g,L[0]-30,L[1]-56,L[0]+30,L[1]-62);brow(g,R[0]-30,R[1]-50,R[0]+30,R[1]-52);mouthArc(g,cx,335,58,.12*Math.PI,.88*Math.PI,true)}
  if(k==='lip'){eye(g,L[0],L[1]);eye(g,R[0],R[1]);brow(g,L[0]-30,L[1]-52,L[0]+30,L[1]-56);brow(g,R[0]-30,R[1]-56,R[0]+30,R[1]-52)}
}
const EYES=[{},{px:-1},{px:1},{py:-1},{py:1},{lid:.5},{mode:'closed'},{mode:'happy'}];
const LOOK=[{},{},{},{lid:.5},{mode:'closed'},{lid:.5},{},{px:-1},{px:-1},{px:-1},{},{px:1},{px:1},{px:1},{},{}];
function eyesOnly(g,o){g.fillStyle=SKIN;g.strokeStyle=INK;g.lineWidth=0;eye(g,380,270,Object.assign({skin:SKIN},o));eye(g,580,270,Object.assign({skin:SKIN},o));}
const WK=['Scene','Character'];
const TEMPLATES=[
 {id:'walk',title:'Stick figure walk cycle',desc:'A looping 8-frame side-view walk. The ground scrolls so you can drop it on any scene.',layers:['Ground','Character'],n:8,fps:12,pv:2,
  draw:(i,gs)=>{ground(gs[0],GY,-(222*i/8)%110);stick(gs[1],Object.assign(walkPose(i/8*Math.PI*2),{x:480,gy:GY,f:1}))}},
 {id:'sit',title:'Walk to a chair and sit',desc:'A stick figure walks in, turns around, sits on a chair and waves. Character and scene are on separate layers.',layers:['Scene','Character'],n:26,fps:12,pv:23,draw:sitFrame},
 {id:'wave',title:'Stick figure waves hello',desc:'12-frame waving loop.',layers:['Ground','Character'],n:12,fps:12,pv:3,
  draw:(i,gs)=>{ground(gs[0],GY);stick(gs[1],{th:[.05,-.05],sh:[.05,-.05],ua:[2.3,.1],fa:[2.3+.7*Math.sin(i/12*Math.PI*4),.25],lean:.02,x:480,gy:GY,f:1})}},
 {id:'jump',title:'Stick figure jump',desc:'Crouch, leap, land: 12 frames with a shadow.',layers:['Ground','Character'],n:12,fps:12,pv:5,draw:jumpFrame},
 {id:'hands',title:'Hand poses',desc:'Open palm, fist, pointing, thumbs up, peace and OK: one pose per frame, held for a few ticks.',layers:['Hand'],n:6,fps:12,hold:6,pv:0,
  draw:(i,gs)=>hand(gs[0],HANDS[i],480,320,2.1,0)},
 {id:'handwave',title:'Waving hand',desc:'An open hand swinging from the wrist, 12 frames.',layers:['Hand'],n:12,fps:12,pv:0,
  draw:(i,gs)=>{const r=Math.sin(i/12*Math.PI*2)*.35;const g=gs[0];g.strokeStyle=INK;g.lineWidth=40;g.lineCap='round';g.beginPath();g.moveTo(480,540);g.lineTo(480,470);g.stroke();
    g.save();g.translate(480,470);g.rotate(r);g.translate(-480,-470);hand(g,'open',480,372,2,0);g.restore()}},
 {id:'mouths',title:'Lip shapes (mouth set)',desc:'The 7 mouth shapes used by Lip sync: rest, small, eh, ah, oh, oo, ee.',layers:['Mouth'],n:7,fps:12,hold:6,pv:3,
  draw:(i,gs)=>drawMouth(gs[0],'ABCDEFG'[i],480,290,400,INK)},
 {id:'faces',title:'Face expressions',desc:'Neutral, happy, sad, angry, surprised and wink.',layers:['Face'],n:6,fps:12,hold:6,pv:1,draw:(i,gs)=>face(gs[0],FACES[i])},
 {id:'eyes',title:'Eye shapes',desc:'Open, looking left, right, up, down, half closed, closed and happy.',layers:['Eyes'],n:8,fps:12,hold:6,pv:1,draw:(i,gs)=>eyesOnly(gs[0],EYES[i])},
 {id:'blink',title:'Blink and look around',desc:'A 16-frame idle eye animation: blinks, glances left and right.',layers:['Eyes'],n:16,fps:12,pv:7,draw:(i,gs)=>eyesOnly(gs[0],LOOK[i])},
 {id:'liphead',title:'Face ready for lip sync',desc:'A head with eyes and brows plus an empty Mouth layer. Insert it, then run Lip sync to fill the mouth from audio.',layers:['Face','Mouth'],n:1,fps:12,pv:0,lip:1,
  draw:(i,gs)=>face(gs[0],'lip')}
];
function buildTemplate(t){
  const out=[];
  for(let i=0;i<t.n;i++){
    const f={layers:t.layers.map(()=>mk()),meta:t.layers.map(n=>({name:n,visible:true,opacity:1})),hold:t.hold||1,fx:null};
    const gs=f.layers.map(c=>{const g=c.getContext('2d');g.scale(W/960,W/960);return g});
    t.draw(i,gs);out.push(f);
  }
  return out;
}
function tplPreview(t,cv){
  const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);
  const f=buildTemplate(Object.assign({},t,{n:t.pv+1})).pop();
  f.layers.forEach(l=>c.drawImage(l,0,0,cv.width,cv.height));
}
function afterTplLip(t){if(t.lip){lipPos={x:480*W/960,y:360*W/960};$('lipsize').value=200}}
async function tplNew(t){
  if(playing)stop();await flushSave();
  curId=newId();projName=t.title.slice(0,40);$('pname').value=projName;
  dropFloat();removeAudio();frames=buildTemplate(t);meta=frames[0].meta;layerN=meta.length;fi=0;li=meta.length-1;undoS.length=0;redoS.length=0;
  fps=t.fps;$('fps').value=fps;$('fpsv').textContent=fps;
  buildLayers();buildStrip();setFrame(0);thumbs();afterTplLip(t);IDB.putK('last',curId);markDirty();
  $('tpl').hidden=true;toast('New project from template: '+t.title);
}
function tplInsert(t){
  if(playing)stop();commitFloat();
  const nf=buildTemplate(t);frames.splice(fi+1,0,...nf);buildStrip();setFrame(fi+1);thumbs();afterTplLip(t);markDirty();
  $('tpl').hidden=true;toast(nf.length+' frame'+(nf.length>1?'s':'')+' added after frame '+(fi>0?fi:1));
}
function showTemplates(){
  const box=$('tpllist');box.innerHTML='';
  TEMPLATES.forEach(t=>{
    const d=document.createElement('div');d.className='tc';
    const cv=document.createElement('canvas');cv.width=160;cv.height=90;
    const b=document.createElement('div');b.className='tb';
    const h=document.createElement('b');h.textContent=t.title;
    const p=document.createElement('p');p.textContent=t.desc+' ('+t.n+' frame'+(t.n>1?'s':'')+')';
    const r=document.createElement('div');r.className='tr';
    const a=document.createElement('button');a.textContent='New project';a.onclick=()=>tplNew(t);
    const c=document.createElement('button');c.textContent='Insert after this frame';c.onclick=()=>tplInsert(t);
    r.append(a,c);b.append(h,p,r);d.append(cv,b);box.append(d);
    try{tplPreview(t,cv)}catch(e){}
  });
  $('tpl').hidden=false;
}
(function(){
  const s=document.createElement('div');s.id='tpl';s.className='sheet';s.hidden=true;
  s.innerHTML='<div class="card"><div class="row"><h2>Templates</h2><span class="sp"></span><button id="tplclose">Close</button></div><p class="note">Start a new project from a template, or insert it after the current frame. Every part is drawn on normal layers, so you can edit, recolour or move it afterwards.</p><div id="tpllist"></div></div>';
  document.body.appendChild(s);
  const b=document.createElement('button');b.id='tplbtn';b.textContent='Templates';$('lipbtn').after(b);
  b.onclick=()=>{commitFloat();showTemplates()};$('tplclose').onclick=()=>{s.hidden=true};
  s.addEventListener('keydown',e=>e.stopPropagation());
})();

/* ---------- loop tween: repeat a drawn pattern while travelling ---------- */
let loopPick=false,loopMark=null;
function layerBox(c){
  const d=c.getContext('2d').getImageData(0,0,W,H).data;let x0=W,y0=H,x1=-1,y1=-1;
  for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2)if(d[(y*W+x)*4+3]>8){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  return x1<0?null:{cx:(x0+x1)/2,cy:(y0+y1)/2};
}
function loopOrigin(){const b=layerBox(layerCanvas());return b||{cx:W/2,cy:H/2}}
function loopInfo(){
  const k=clamp(parseInt($('lp_k').value)||1,1,Math.max(1,frames.length-fi)),n=clamp(parseInt($('lp_n').value)||1,1,60);
  $('lpinfo').textContent='Frames '+(fi+1)+(k>1?'–'+(fi+k):'')+' repeat '+n+'× → '+(k*n)+' new frames added after frame '+(fi+k)+'.';
}
function loopRun(){
  if(playing)stop();commitFloat();
  const k=clamp(parseInt($('lp_k').value)||1,1,frames.length-fi),n=clamp(parseInt($('lp_n').value)||1,1,60);
  const S=W/960,tx=(parseFloat($('lp_x').value)||0)*S,ty=(parseFloat($('lp_y').value)||0)*S,ez=EASE[$('lp_e').value]||EASE.linear;
  const all=$('lp_all').value==='all',lname=meta[li]?meta[li].name:'',T=k*n,flip=$('lp_flip').checked;
  if(T*frames[fi].layers.length>400){toast('That would make too many frames; lower the repeats');return}
  const nf=[];
  for(let j=0;j<T;j++){
    const src=frames[fi+(j%k)],t=ez((j+1)/T),dx=tx*t,dy=ty*t;
    const f={layers:[],meta:cloneMeta(src.meta),hold:src.hold||1,fx:cloneFx(src.fx)};
    src.layers.forEach((c,i)=>{
      const o=mk(),g=o.getContext('2d');
      if(all||src.meta[i].name===lname){
        if(flip&&tx<0){const q=mk(),qg=q.getContext('2d');qg.translate(W,0);qg.scale(-1,1);qg.drawImage(c,0,0);g.drawImage(q,dx,dy)}
        else g.drawImage(c,dx,dy);
      }else g.drawImage(c,0,0);
      f.layers.push(o);
    });
    nf.push(f);
  }
  const at=fi+k;frames.splice(at,0,...nf);frameOp({t:'insN',list:nf,at});
  buildStrip();setFrame(at);thumbs();markDirty();
  toast(T+' frames added. Press Play to see it travel.');
}
(function(){
  const d=document.createElement('div');d.id='lpd';d.className='fpanel';d.hidden=true;
  d.innerHTML='<div class="card"><div class="row"><h2>Loop tween</h2><span class="sp"></span><button id="lpclose">Close</button></div>'+
  '<p class="note">Draw one or more frames of a pattern (for example two walking poses). Put the playhead on the first one, then repeat the pattern while the character travels to a spot.</p>'+
  '<label class="frow">Pattern frames (from current) <input id="lp_k" type="number" min="1" max="24" value="2" style="width:56px"></label>'+
  '<label class="frow">Repeat pattern <input id="lp_n" type="number" min="1" max="60" value="6" style="width:56px"> ×</label>'+
  '<label class="frow">Travel X <input id="lp_x" type="number" value="300" style="width:70px"></label>'+
  '<label class="frow">Travel Y <input id="lp_y" type="number" value="0" style="width:70px"></label>'+
  '<div class="row"><button id="lp_pick">Click destination on canvas</button></div>'+
  '<label class="frow">Easing <select id="lp_e"><option value="linear">Steady</option><option value="inout">Speed up and slow down</option><option value="in">Speed up</option><option value="out">Slow down</option><option value="back">Overshoot</option><option value="bounce">Bounce</option><option value="elastic">Elastic</option></select></label>'+
  '<label class="frow">Move <select id="lp_all"><option value="cur">Current layer only</option><option value="all">All layers</option></select></label>'+
  '<label class="frow">Mirror drawing when going left <input id="lp_flip" type="checkbox"></label>'+
  '<p id="lpinfo" class="note"></p><div class="row"><button id="lpgo" class="on">Create loop</button></div></div>';
  document.body.appendChild(d);
  const b=document.createElement('button');b.id='loopbtn';b.textContent='Loop tween';b.title='Repeat a drawn pattern while the object travels';$('tplbtn').after(b);
  const open=()=>{commitFloat();d.hidden=false;loopInfo()};
  b.onclick=()=>{d.hidden?open():(d.hidden=true,loopMark=null,drawUI())};
  $('lpclose').onclick=()=>{d.hidden=true;loopMark=null;drawUI()};
  ['lp_k','lp_n'].forEach(i=>$(i).oninput=loopInfo);
  $('lp_pick').onclick=()=>{loopPick=true;toast('Click or tap where the character should end up')};
  $('lpgo').onclick=loopRun;
  d.addEventListener('keydown',e=>e.stopPropagation());
})();

/* ---------- stick rig: bones as sliders, pose to pose tween, walk across ---------- */
const RIG=[['lean','Body lean',-60,60,0],['hd','Head tilt',-45,45,0],['thN','Near thigh',-100,100,0],['knN','Near knee bend',0,150,0],['thF','Far thigh',-100,100,0],['knF','Far knee bend',0,150,0],
 ['uaN','Near shoulder',-180,180,0],['elN','Near elbow bend',-20,150,15],['uaF','Far shoulder',-180,180,0],['elF','Far elbow bend',-20,150,15],['lift','Lift body (px)',0,200,0],['legLen','Leg length',30,100,58],['armLen','Arm length',25,85,42],['torsoLen','Torso length',40,120,72],['headSize','Head size',10,35,20]];
let rigA=null,rigB=null;
const rigVal=()=>{const o={x:parseFloat($('rg_x').value)||480,gy:parseFloat($('rg_y').value)||470,f:+$('rg_f').value};RIG.forEach(r=>o[r[0]]=parseFloat($('rg_'+r[0]).value)||0);return o};
const rigSet=p=>{$('rg_x').value=Math.round(p.x);$('rg_y').value=Math.round(p.gy);$('rg_f').value=p.f;RIG.forEach(r=>{$('rg_'+r[0]).value=Math.round(p[r[0]])})};
const rad=d=>d*Math.PI/180;
function rigStick(g,p){
  const th=[rad(p.thN),rad(p.thF)],sh=[th[0]-rad(p.knN),th[1]-rad(p.knF)],ua=[rad(p.uaN),rad(p.uaF)],fa=[ua[0]+rad(p.elN),ua[1]+rad(p.elF)];
  let d=0;for(let k=0;k<2;k++)d=Math.max(d,Math.cos(th[k])*58+Math.cos(sh[k])*58);
  g.save();g.scale(W/960,W/960);stick(g,{x:p.x,gy:p.gy,f:p.f,th,sh,ua,fa,lean:rad(p.lean),hd:rad(p.hd),hy:p.gy-d-p.lift});g.restore();
}
function rigPreview(){
  if($('rgd').hidden||flt||drawing)return;
  lx.clearRect(0,0,W,H);live.style.opacity=.55;rigStick(lx,rigVal());
}
function rigDone(){lx.clearRect(0,0,W,H);live.style.opacity=1}
function rigLerp(a,b,t){const o={};for(const k in a)o[k]=k==='f'?(t<.5?a.f:b.f):a[k]+(b[k]-a[k])*t;return o}
function rigDraw(){
  commitFloat();const L=layerCanvas();pushUndo(L);rigStick(L.getContext('2d'),rigVal());rigDone();render();thumb(fi);markDirty();toast('Stick pose drawn on frame '+(fi+1));
}
const RIG_PRESETS={
  'Standing':{},
  'Wave':{uaN:-65,elN:25,uaF:25,elF:35},
  'Run':{lean:18,thN:55,knN:65,thF:-45,knF:80,uaN:-65,elN:65,uaF:55,elF:65,lift:30},
  'Jump':{lift:100,thN:25,knN:40,thF:-25,knF:40,uaN:-100,elN:20,uaF:100,elF:20},
  'Sit':{thN:75,knN:90,thF:75,knF:90,lean:-10,uaN:35,elN:60,uaF:-35,elF:60},
  'Punch':{lean:12,uaN:-110,elN:0,uaF:45,elF:65},
  'Hands on hips':{uaN:-35,elN:100,uaF:35,elF:100},
  'Crouch':{thN:35,knN:110,thF:35,knF:110,lean:20,lift:0}
};
function rigPresetApply(){const name=$('rg_preset').value,base={x:480,gy:470,f:1};RIG.forEach(r=>base[r[0]]=r[4]);Object.assign(base,RIG_PRESETS[name]||{});rigSet(base);rigPreview();toast(name+' pose loaded');}
function rigReset(){
  const p={x:480,gy:470,f:1};RIG.forEach(r=>p[r[0]]=r[4]);rigSet(p);rigPreview();toast('Pose reset');
}
function rigFrames(poseAt,n){
  if(playing)stop();commitFloat();rigDone();
  const src=frames[fi],lname=meta[li].name,nf=[];
  for(let j=1;j<=n;j++){
    const f={layers:src.layers.map(c=>{const o=mk();o.getContext('2d').drawImage(c,0,0);return o}),meta:cloneMeta(src.meta),hold:1,fx:cloneFx(src.fx)};
    const k=Math.max(0,f.meta.findIndex(m=>m.name===lname));
    rigStick(f.layers[k].getContext('2d'),poseAt(j,n));nf.push(f);
  }
  const at=fi+1;frames.splice(at,0,...nf);frameOp({t:'insN',list:nf,at});buildStrip();setFrame(at);thumbs();markDirty();toast(n+' frames added');
}
(function(){
  const d=document.createElement('div');d.id='rgd';d.className='fpanel';d.hidden=true;
  let h='<div class="card"><div class="row"><h2>Stick rig</h2><span class="sp"></span><button id="rgclose">Close</button></div><p class="note">Pose the skeleton with the sliders (a preview shows on the canvas), then draw it on the current layer. Set pose A and pose B to tween between them, or make it walk.</p>';
  h+='<label class="frow">Facing <select id="rg_f"><option value="1">Right</option><option value="-1">Left</option></select></label>';
  h+='<label class="frow">Position X <input id="rg_x" type="number" value="480" style="width:70px"></label><label class="frow">Ground Y <input id="rg_y" type="number" value="470" style="width:70px"></label>';
  h+='<div class="row" style="gap:6px;margin:8px 0"><select id="rg_preset" style="flex:1"><option>Standing</option><option>Wave</option><option>Run</option><option>Jump</option><option>Sit</option><option>Punch</option><option>Hands on hips</option><option>Crouch</option></select><button id="rg_loadpreset">Load pose</button></div>';
  h+='<div class="row" style="gap:8px;margin:8px 0"><button id="rg_draw" class="on" style="flex:1;min-height:44px;font-weight:800;font-size:14px;background:#2563eb;color:white" title="Draw this pose on the current frame">✎ DRAW POSE ON CANVAS</button><button id="rg_reset" title="Reset all sliders and position">Reset</button></div>';
  RIG.forEach(r=>{h+='<label class="frow">'+r[1]+' <input id="rg_'+r[0]+'" type="range" min="'+r[2]+'" max="'+r[3]+'" value="'+r[4]+'"></label>'});
  
  h+='<div class="row"><button id="rg_a">Set pose A</button><button id="rg_b">Set pose B</button><button id="rg_tw">Tween A → B</button></div>';
  h+='<label class="frow">Tween frames <input id="rg_n" type="number" min="2" max="60" value="8" style="width:56px"></label>';
  h+='<label class="frow">Easing <select id="rg_e"><option value="linear">Linear</option><option value="inout">Ease in-out</option><option value="back">Overshoot</option><option value="bounce">Bounce</option></select></label>';
  h+='<div class="row"><button id="rg_walk">Walk to X →</button><input id="rg_wx" type="number" value="800" style="width:70px"><span class="note">(uses Frames above, 8-frame stride)</span></div></div>';
  d.innerHTML=h;document.body.appendChild(d);
  const b=document.createElement('button');b.id='rigbtn';b.textContent='Stick rig';b.title='Pose a stick skeleton with sliders';$('loopbtn').after(b);
  b.onclick=()=>{if(d.hidden){commitFloat();d.hidden=false;rigPreview()}else{d.hidden=true;rigDone()}};
  $('rgclose').onclick=()=>{d.hidden=true;rigDone()};
  d.addEventListener('input',rigPreview);d.addEventListener('change',rigPreview);d.addEventListener('keydown',e=>e.stopPropagation());
  $('rg_draw').onclick=rigDraw;$('rg_reset').onclick=rigReset;$('rg_loadpreset').onclick=rigPresetApply;
  $('rg_a').onclick=()=>{rigA=rigVal();toast('Pose A set')};$('rg_b').onclick=()=>{rigB=rigVal();toast('Pose B set')};
  $('rg_tw').onclick=()=>{
    if(!rigA||!rigB){toast('Set pose A and pose B first');return}
    const n=clamp(parseInt($('rg_n').value)||8,2,60),ez=EASE[$('rg_e').value]||EASE.linear;
    rigFrames((j,N)=>rigLerp(rigA,rigB,ez(j/N)),n);
  };
  $('rg_walk').onclick=()=>{
    const p0=rigVal(),x1=parseFloat($('rg_wx').value)||p0.x,n=clamp(parseInt($('rg_n').value)||8,2,60),f=x1>=p0.x?1:-1;
    rigFrames((j,N)=>{const ph=(j-1)/8*Math.PI*2,A=.5,c=Math.cos(ph),s=Math.sin(ph),dg=180/Math.PI;
      return Object.assign({},p0,{f,x:p0.x+(x1-p0.x)*j/N,thN:A*s*dg,thF:-A*s*dg,knN:.9*Math.max(0,c)*dg,knF:.9*Math.max(0,-c)*dg,uaN:-.55*s*dg,uaF:.55*s*dg,elN:28,elF:28,lean:3,lift:0})},n);
  };
})();

/* ---------- sound settings: volume, delay, skip ---------- */
let audVol=1,audDelay=0,audTrim=0,audTimer=0;
function audioApply(){if(audioEl)audioEl.volume=audVol}
function audioSave(){if(audioBlob)IDB.putK('aud:'+curId,{name:audioName,blob:audioBlob,vol:audVol,delay:audDelay,trim:audTrim})}
function audioStart(i){
  if(!audioEl)return;clearTimeout(audTimer);
  try{audioApply();const t=frameStart(i)-audDelay;
    if(t<0){audioEl.pause();audioEl.currentTime=audTrim;audTimer=setTimeout(()=>{if(playing)audioEl.play().catch(()=>{})},-t*1000)}
    else{audioEl.currentTime=t+audTrim;audioEl.play().catch(()=>{})}}catch(_){}
}
function audioRestart(){audioStart(0)}
function audioStop(){clearTimeout(audTimer);if(!audioEl)return;try{audioEl.pause()}catch(_){}}
(function(){
  const d=document.createElement('div');d.id='sd';d.className='fpanel';d.hidden=true;
  d.innerHTML='<div class="card"><div class="row"><h2>Sound</h2><span class="sp"></span><button id="sdclose">Close</button></div><p class="note">Add audio first. Delay starts the sound later in the animation; Skip trims the beginning of the audio file. Lip sync follows these settings.</p>'+
   '<label class="frow">Volume <input id="sd_v" type="range" min="0" max="100" value="100"></label>'+
   '<label class="frow">Start sound at (seconds) <input id="sd_d" type="number" min="0" step="0.1" value="0" style="width:64px"></label>'+
   '<label class="frow">Skip start of file (seconds) <input id="sd_t" type="number" min="0" step="0.1" value="0" style="width:64px"></label></div>';
  document.body.appendChild(d);
  const b=document.createElement('button');b.id='sdbtn';b.textContent='Sound';b.title='Volume, delay and trim';$('aud').after(b);
  b.onclick=()=>{d.hidden=!d.hidden;if(!d.hidden){$('sd_v').value=Math.round(audVol*100);$('sd_d').value=audDelay;$('sd_t').value=audTrim}};
  $('sdclose').onclick=()=>{d.hidden=true};
  const upd=()=>{audVol=clamp(+$('sd_v').value/100,0,1);audDelay=Math.max(0,parseFloat($('sd_d').value)||0);audTrim=Math.max(0,parseFloat($('sd_t').value)||0);audioApply();audioSave();markDirty();updLip&&updLip()};
  d.addEventListener('input',upd);d.addEventListener('keydown',e=>e.stopPropagation());
})();

/* ---------- multi-frame selection ---------- */
const fsel=new Set();let fselMode=false,fanchor=0;
function fselClean(){for(const f of [...fsel])if(frames.indexOf(f)<0)fsel.delete(f)}
function fselPaint(){
  fselClean();
  [...strip.children].forEach((el,i)=>el.classList.toggle('msel',fsel.has(frames[i])));
  const bar=$('fbar');bar.hidden=!fsel.size;$('fbn').textContent=fsel.size+' of '+frames.length+' frames selected';
  $('fselmode').classList.toggle('on',fselMode);
}
function fselClick(i,e){
  if(playing)stop();const f=frames[i];
  if(e&&e.shiftKey){const a=Math.min(fanchor,i),b=Math.max(fanchor,i);for(let k=a;k<=b;k++)fsel.add(frames[k]);setFrame(i)}
  else if((e&&(e.ctrlKey||e.metaKey))||fselMode){if(fsel.has(f))fsel.delete(f);else fsel.add(f);fanchor=i;setFrame(i)}
  else{fsel.clear();fanchor=i;setFrame(i)}
  fselPaint();
}
const selIdx=()=>{fselClean();return frames.map((f,i)=>fsel.has(f)?i:-1).filter(i=>i>=0)};
function fselDelete(){
  const idx=selIdx();if(!idx.length)return;if(idx.length>=frames.length){toast('A project needs at least one frame. Leave one unselected.');return}
  commitFloat();const items=idx.map(i=>({frame:frames[i],at:i}));
  for(let k=idx.length-1;k>=0;k--)frames.splice(idx[k],1);
  frameOp({t:'delM',items});fsel.clear();buildStrip();setFrame(Math.min(idx[0],frames.length-1));fselPaint();
  toast(idx.length+' frames deleted. Press Undo to bring them back.');
}
function fselDup(){
  const idx=selIdx();if(!idx.length)return;commitFloat();
  const list=idx.map(i=>{const src=frames[i];return{layers:src.layers.map(c=>{const n=mk();n.getContext('2d').drawImage(c,0,0);return n}),meta:cloneMeta(src.meta),hold:src.hold||1,fx:cloneFx(src.fx)}});
  const at=idx[idx.length-1]+1;frames.splice(at,0,...list);frameOp({t:'insN',list,at});
  fsel.clear();list.forEach(f=>fsel.add(f));buildStrip();setFrame(at);fselPaint();toast(list.length+' frames duplicated');
}
function fselReverse(){
  const idx=selIdx();if(idx.length<2)return;commitFloat();
  const cur=idx.map(i=>frames[i]),rev=cur.slice().reverse();idx.forEach((i,k)=>{frames[i]=rev[k]});
  frameOp({t:'perm',slots:idx,list:cur});buildStrip();setFrame(idx[0]);fselPaint();
}
function fselHold(d){
  const idx=selIdx();if(!idx.length)return;commitFloat();idx.forEach(i=>{frames[i].hold=clamp((frames[i].hold||1)+d,1,24)});buildStrip();fselPaint();setFrame(fi);
}
function fselAll(){frames.forEach(f=>fsel.add(f));fselPaint()}
(function(){
  const bar=document.createElement('div');bar.id='fbar';bar.hidden=true;
  bar.innerHTML='<b id="fbn"></b><button id="fb_del">Delete</button><button id="fb_dup">Duplicate</button><button id="fb_rev">Reverse order</button><button id="fb_h1">Hold +</button><button id="fb_h0">Hold −</button><button id="fb_clr">Clear selection</button>';
  $('stripwrap').parentNode.insertBefore(bar,$('stripwrap'));
  const a=document.createElement('button');a.id='fselall';a.textContent='Select all';a.title='Select every frame';
  const m=document.createElement('button');m.id='fselmode';m.textContent='Select frames';m.title='Turn on to tap several frames. On a computer you can also Shift-click a range or Ctrl-click to add one.';
  $('fdel').after(a);a.after(m);
  a.onclick=fselAll;m.onclick=()=>{fselMode=!fselMode;if(fselMode&&!fsel.size)fsel.add(frames[fi]);fselPaint()};
  $('fb_del').onclick=fselDelete;$('fb_dup').onclick=fselDup;$('fb_rev').onclick=fselReverse;
  $('fb_h1').onclick=()=>fselHold(1);$('fb_h0').onclick=()=>fselHold(-1);
  $('fb_clr').onclick=()=>{fsel.clear();fselMode=false;fselPaint()};
})();

/* ---------- pivot for selected objects ---------- */
let pivPick=false;
const fInv=(f,p)=>{const c=Math.cos(f.rot),s=Math.sin(f.rot),dx=p.x-f.cx,dy=p.y-f.cy;return{u:(dx*c+dy*s)/f.sx,v:(-dx*s+dy*c)/f.sy}};
const pivWorld=f=>f.pivot?fpt(f,f.pivot.u,f.pivot.v):null;
function setRotAbout(a){
  const f=flt,pv=pivWorld(f),old=f.rot;f.rot=a;
  if(pv){const dA=a-old,cs=Math.cos(dA),sn=Math.sin(dA),dx=f.cx-pv.x,dy=f.cy-pv.y;f.cx=pv.x+dx*cs-dy*sn;f.cy=pv.y+dx*sn+dy*cs}
}
(function(){
  const a=document.createElement('button');a.id='op_pv';a.textContent='Set pivot';a.title='Click the canvas where the object should swing from (a shoulder, a hip, a hinge)';
  const c=document.createElement('button');c.id='op_pc';c.textContent='Pivot: centre';c.title='Rotate around the middle again';
  $('op_del').after(a);a.after(c);
  a.onclick=()=>{if(!flt)return;pivPick=true;toast('Click or tap the point the object should rotate around')};
  c.onclick=()=>{if(flt){flt.pivot=null;drawUI()}};
})();

/* ---------- camera moves and parallax ---------- */
let camNow=null;
function camFor(f){
  const i=frames.indexOf(f);let a=-1,b=-1;
  for(let k=i;k>=0;k--)if(frames[k].cam){a=k;break}
  for(let k=i;k<frames.length;k++)if(frames[k].cam){b=k;break}
  if(a<0&&b<0)return null;
  const A=frames[a>=0?a:b].cam,B=frames[b>=0?b:a].cam;let t=0;
  if(a>=0&&b>=0&&a!==b)t=(EASE[A.e]||EASE.linear)((i-a)/(b-a));
  return{x:(A.x+(B.x-A.x)*t)*W,y:(A.y+(B.y-A.y)*t)*H,z:A.z+(B.z-A.z)*t};
}
function drawLayers(g,f){
  for(let i=0;i<f.meta.length;i++){const m=f.meta[i];if(!m.visible)continue;
    g.globalAlpha=m.opacity==null?1:m.opacity;
    if(camNow){const d=m.depth==null?1:m.depth,z=1+(camNow.z-1)*d,x=W/2+(camNow.x-W/2)*d,y=H/2+(camNow.y-H/2)*d;
      g.save();g.translate(W/2,H/2);g.scale(z,z);g.translate(-x,-y);g.drawImage(f.layers[i],0,0);g.restore()}
    else g.drawImage(f.layers[i],0,0)}
  g.globalAlpha=1;
}
(function(){
  const d=document.createElement('div');d.id='cmd';d.className='fpanel';d.hidden=true;
  d.innerHTML='<div class="card"><div class="row"><h2>Camera</h2><span class="sp"></span><button id="cmclose">Close</button></div>'+
  '<p class="note">Set camera keys on different frames. The camera glides between them when you play or export. The blue box shows what the camera sees. Parallax: give background layers a lower Camera depth in the Layers panel.</p>'+
  '<label class="frow">Zoom <input id="cm_z" type="range" min="100" max="400" value="100"></label>'+
  '<label class="frow">Centre X <input id="cm_x" type="range" min="0" max="100" value="50"></label>'+
  '<label class="frow">Centre Y <input id="cm_y" type="range" min="0" max="100" value="50"></label>'+
  '<div class="row"><button id="cm_pick">Click centre on canvas</button></div>'+
  '<label class="frow">Glide to next key <select id="cm_e"><option value="linear">Steady</option><option value="inout">Ease in-out</option><option value="in">Speed up</option><option value="out">Slow down</option></select></label>'+
  '<div class="row"><button id="cm_set" class="on">Set camera key here</button><button id="cm_del">Remove key</button><button id="cm_clr">Clear all</button></div>'+
  '<p id="cminfo" class="note"></p></div>';
  document.body.appendChild(d);
  const b=document.createElement('button');b.id='cambtn';b.textContent='Camera';b.title='Pan and zoom the view over time';$('rigbtn').after(b);
  b.onclick=()=>{d.hidden=!d.hidden;if(!d.hidden){commitFloat();camPanelSync(true)}drawUI()};
  $('cmclose').onclick=()=>{d.hidden=true;drawUI()};
  d.addEventListener('input',()=>drawUI());d.addEventListener('keydown',e=>e.stopPropagation());
  $('cm_pick').onclick=()=>{camPick=true;toast('Click the point the camera should centre on')};
  $('cm_set').onclick=()=>{frames[fi].cam={x:$('cm_x').value/100,y:$('cm_y').value/100,z:$('cm_z').value/100,e:$('cm_e').value};buildStrip();camInfo();markDirty();toast('Camera key set on frame '+(fi+1))};
  $('cm_del').onclick=()=>{delete frames[fi].cam;buildStrip();camInfo();markDirty();drawUI()};
  $('cm_clr').onclick=()=>{frames.forEach(f=>{delete f.cam});buildStrip();camInfo();markDirty();drawUI()};
  const ld=document.createElement('div');ld.className='lop';ld.innerHTML='<span title="100% moves with the camera. Lower numbers move less, so they look far away. 0% stays fixed.">Camera depth</span><input id="ldepth" type="range" min="0" max="150" value="100" aria-label="Camera depth">';
  document.querySelector('#layers .lop').after(ld);
  $('ldepth').oninput=e=>{if(!meta[li])return;const v=e.target.value/100,nm=meta[li].name;frames.forEach(f=>f.meta.forEach(m=>{if(m.name===nm)m.depth=v}));markDirty()};
})();
let camPick=false;
function camInfo(){const ks=[];frames.forEach((f,i)=>{if(f.cam)ks.push(i+1)});$('cminfo').textContent=ks.length?'Camera keys on frames: '+ks.join(', '):'No camera keys yet. Without keys the view stays still.'}
function camPanelSync(force){
  const d=$('cmd');if(!d||d.hidden)return;const c=frames[fi].cam||(force?null:null);
  const cur=camFor(frames[fi]);
  if(cur){$('cm_x').value=Math.round(cur.x/W*100);$('cm_y').value=Math.round(cur.y/H*100);$('cm_z').value=Math.round(cur.z*100)}
  else{$('cm_x').value=50;$('cm_y').value=50;$('cm_z').value=100}
  if(c)$('cm_e').value=c.e||'linear';camInfo();drawUI();
}
function drawCamRect(){
  const d=$('cmd');if(!d||d.hidden)return;
  const z=$('cm_z').value/100,cx0=$('cm_x').value/100*W,cy0=$('cm_y').value/100*H,w=W/z,h=H/z;
  const a=toScr({x:cx0-w/2,y:cy0-h/2}),b=toScr({x:cx0+w/2,y:cy0+h/2});
  ug.save();ug.strokeStyle='#2f7bff';ug.lineWidth=2;ug.setLineDash([8,5]);ug.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y);
  ug.setLineDash([]);ug.fillStyle='#2f7bff';ug.font='12px sans-serif';ug.fillText('Camera',a.x+6,a.y+16);ug.restore();
}

/* ---------- back up every project ---------- */
async function backupAll(){
  if(playing)stop();await flushSave();
  const metas=await IDB.list('meta:'),out=[];
  for(const m of metas){
    let str=await IDB.getK('proj:'+m.id);if(!str)continue;
    const a=await IDB.getK('aud:'+m.id);
    if(a&&a.blob){try{str=str.slice(0,-1)+',"audio":'+JSON.stringify({name:a.name,vol:a.vol,delay:a.delay,trim:a.trim,data:await readURL(a.blob)})+'}'}catch(_){}}
    out.push({name:m.name,project:str});
  }
  if(!out.length){toast('Nothing to back up yet');return}
  saveFile('tween-studio-backup-'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({backup:1,projects:out}));
}
async function restoreBackup(text){
  let b;try{b=JSON.parse(text)}catch(_){toast('That backup could not be read');return true}
  let n=0;
  for(const p of b.projects||[]){
    try{
      const j=JSON.parse(p.project),id=newId()+n;
      if(j.audio&&j.audio.data){const bl=dataURLtoBlob(j.audio.data);if(bl)await IDB.putK('aud:'+id,{name:String(j.audio.name||'audio'),blob:bl,vol:j.audio.vol,delay:j.audio.delay,trim:j.audio.trim});delete j.audio}
      const str=JSON.stringify(j);j.name=j.name||p.name;
      await IDB.putK('proj:'+id,str);
      await IDB.putK('meta:'+id,{id,name:String(p.name||j.name||'Restored').slice(0,40),updated:Date.now()-n,thumb:'',frames:(j.frames||[]).length,bytes:str.length});n++;
    }catch(_){}
  }
  toast(n?n+' project'+(n>1?'s':'')+' restored. Find them under Projects.':'No projects found in that file');
  if(n)showProjects(true);return true;
}
(function(){
  const row=document.querySelector('#projs .row');
  const a=document.createElement('button');a.textContent='Back up everything';a.title='Save all projects into one file';
  const r=document.createElement('button');r.textContent='Restore backup';r.title='Choose a backup file made earlier';
  $('projnew').before(a);a.after(r);a.onclick=backupAll;r.onclick=()=>$('file').click();
})();

/* ---------- ruler ---------- */
const ruler={on:false,x1:W*.2,y1:H*.78,x2:W*.8,y2:H*.78};let rdrag=null;
const rvec=()=>{const dx=ruler.x2-ruler.x1,dy=ruler.y2-ruler.y1,L=Math.hypot(dx,dy)||1;return{L,ux:dx/L,uy:dy/L}};
function projRuler(p){const v=rvec(),t=clamp((p.x-ruler.x1)*v.ux+(p.y-ruler.y1)*v.uy,0,v.L);return{x:ruler.x1+v.ux*t,y:ruler.y1+v.uy*t}}
function nearRuler(p){const q=projRuler(p);return Math.hypot(p.x-q.x,p.y-q.y)<=16/zoom}
const ruleSnap=(d,p)=>d.ruled?projRuler(p):p;
function rulerPts(){
  const A=toScr({x:ruler.x1,y:ruler.y1}),B=toScr({x:ruler.x2,y:ruler.y2}),dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;
  return{A,B,ux,uy,nx:-uy,ny:ux,L,T:44,C:{x:(A.x+B.x)/2-uy*22,y:(A.y+B.y)/2+ux*22}};
}
function drawRuler(){
  if(!ruler.on)return;
  const r=rulerPts(),A=r.A,B=r.B;
  ug.save();ug.fillStyle='rgba(245,196,70,.4)';ug.strokeStyle='#a87800';ug.lineWidth=1.5;
  ug.beginPath();ug.moveTo(A.x,A.y);ug.lineTo(B.x,B.y);ug.lineTo(B.x+r.nx*r.T,B.y+r.ny*r.T);ug.lineTo(A.x+r.nx*r.T,A.y+r.ny*r.T);ug.closePath();ug.fill();ug.stroke();
  const st=zoom>=1.2?10:zoom>=.5?20:50,total=r.L/zoom;ug.fillStyle='#5b4300';ug.font='10px sans-serif';
  for(let w=0,k=0;w<=total;w+=st,k++){
    const s=w*zoom,major=k%5===0,len=major?14:7,x=A.x+r.ux*s,y=A.y+r.uy*s;
    ug.beginPath();ug.moveTo(x,y);ug.lineTo(x+r.nx*len,y+r.ny*len);ug.stroke();
    if(major&&w>0){ug.save();ug.translate(x+r.nx*(len+2),y+r.ny*(len+2));ug.rotate(Math.atan2(r.uy,r.ux));ug.fillText(String(Math.round(w)),2,9);ug.restore()}
  }
  ug.fillStyle='#fff';
  [A,B,r.C].forEach(h=>{ug.beginPath();ug.arc(h.x,h.y,9,0,Math.PI*2);ug.fill();ug.stroke()});
  ug.restore();
}
function rulerHit(e){
  const rc=stage.getBoundingClientRect(),x=e.clientX-rc.left,y=e.clientY-rc.top,r=rulerPts(),R=e.pointerType==='touch'?22:13;
  const hs={a:r.A,b:r.B,c:r.C};
  for(const k in hs)if(Math.hypot(hs[k].x-x,hs[k].y-y)<=R)return k;
  return null;
}
function moveRuler(e){
  const d=rdrag,p=world(e),o=d.r0;
  if(d.h==='a'){ruler.x1=p.x;ruler.y1=p.y}
  else if(d.h==='b'){ruler.x2=p.x;ruler.y2=p.y}
  else{const dx=p.x-d.p0.x,dy=p.y-d.p0.y;ruler.x1=o.x1+dx;ruler.y1=o.y1+dy;ruler.x2=o.x2+dx;ruler.y2=o.y2+dy}
  drawUI();
}
function toggleRuler(){
  ruler.on=!ruler.on;$('rulerbtn').classList.toggle('on',ruler.on);drawUI();
  if(ruler.on)toast('Ruler on. Draw along its top edge to keep lines straight. Drag the dots to move or turn it.');
}
(function(){
  const b=document.createElement('button');b.id='rulerbtn';b.title='Ruler (U)';b.setAttribute('aria-label','Ruler');
  b.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 17L17 3l4 4L7 21z M7 13l2 2 M10 10l2 2 M13 7l2 2"/></svg>';
  b.onclick=toggleRuler;$('tools').insertBefore(b,$('color'));
})();
document.addEventListener('keydown',e=>{
  const tg=e.target.tagName;if(tg==='SELECT'||(tg==='INPUT'&&e.target.type!=='range'&&e.target.type!=='checkbox'))return;
  if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='u')toggleRuler();
});

/* ---------- frame effects ---------- */
const FXDEF={bri:100,con:100,sat:100,hue:0,blur:0,op:100,rot:0,zoom:100,fh:0,fv:0,inv:0};
const FXN=['bri','con','sat','hue','blur','op','rot','zoom'],FXB=['fh','fv','inv'];
function cleanFx(x){
  if(!x||typeof x!=='object')return null;
  const o=Object.assign({},FXDEF);
  FXN.forEach(k=>{const v=+x[k];if(isFinite(v))o[k]=v});FXB.forEach(k=>{o[k]=x[k]?1:0});
  o.bri=clamp(o.bri,0,300);o.con=clamp(o.con,0,300);o.sat=clamp(o.sat,0,400);o.hue=clamp(o.hue,-180,180);
  o.blur=clamp(o.blur,0,20);o.op=clamp(o.op,5,100);o.rot=clamp(o.rot,-180,180);o.zoom=clamp(o.zoom,25,300);
  return fxActive(o)?o:null;
}
function syncFx(){
  const fx=frames[fi].fx||FXDEF;
  FXN.forEach(k=>{$('fx_'+k).value=fx[k]});FXB.forEach(k=>{$('fx_'+k).checked=!!fx[k]});
  $('fxn').textContent='Frame '+(fi+1);
  $('fxnote').textContent=(FILTER_OK?'Colour changes show while you edit. ':'This browser cannot do colour effects. ')+'Flip, rotate and zoom show when you play, export or look at the thumbnails.';
}
function fxChange(){
  const o={};FXN.forEach(k=>{o[k]=+$('fx_'+k).value});FXB.forEach(k=>{o[k]=$('fx_'+k).checked?1:0});
  frames[fi].fx=cleanFx(o);render();thumb(fi);
}
FXN.concat(FXB).forEach(k=>{$('fx_'+k).oninput=fxChange;$('fx_'+k).onchange=fxChange});
$('fxbtn').onclick=()=>{if(playing)stop();commitFloat();const h=$('fxd').hidden;$('fxd').hidden=!h;if(h)syncFx()};
$('fxclose').onclick=()=>{$('fxd').hidden=true};
$('fxreset').onclick=()=>{frames[fi].fx=null;syncFx();render();thumb(fi)};
$('fxall').onclick=()=>{const fx=frames[fi].fx;frames.forEach(f=>{f.fx=cloneFx(fx)});thumbs();toast('Effects copied to all '+frames.length+' frames')};

/* ---------- import images and video ---------- */
const loadImgURL=url=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=url});
function fitDraw(g,src,w,h){const k=Math.min(W/w,H/h),dw=w*k,dh=h*k;g.drawImage(src,(W-dw)/2,(H-dh)/2,dw,dh)}
async function readImage(file){
  const url=URL.createObjectURL(file);
  try{return await loadImgURL(url)}finally{setTimeout(()=>URL.revokeObjectURL(url),4000)}
}
async function importImageFloat(file){
  let img;try{img=await readImage(file)}catch(_){toast('That image could not be opened');return}
  commitFloat();if(!meta[li].visible){toast('This layer is hidden');return}
  const k=Math.min(1,W*.9/img.naturalWidth,H*.9/img.naturalHeight),w=Math.max(2,Math.round(img.naturalWidth*k)),h=Math.max(2,Math.round(img.naturalHeight*k));
  const bmp=document.createElement('canvas');bmp.width=w;bmp.height=h;bmp.getContext('2d').drawImage(img,0,0,w,h);
  pushUndo(layerCanvas());makeFloat(bmp,w,h,W/2,H/2,1);
  toast('Image added. Move or resize it, then press Enter.');
}
const impMax=()=>LOW?40:80;
async function importImageSeq(files){
  files=files.slice().sort((a,b)=>a.name<b.name?-1:1).slice(0,impMax());commitFloat();if(playing)stop();
  const at=fi;let n=0;
  for(const f of files){
    toast('Importing image '+(n+1)+' of '+files.length+'…');
    let img;try{img=await readImage(f)}catch(_){continue}
    const lc=mk();fitDraw(lc.getContext('2d'),img,img.naturalWidth,img.naturalHeight);
    const nf=mkFrame([{name:'Draw',visible:true,opacity:1}]);nf.layers.unshift(lc);nf.meta.unshift({name:'Image',visible:true,opacity:1});
    frames.splice(at+1+n,0,nf);n++;
  }
  if(!n){toast('None of those images could be opened');return}
  buildStrip();setFrame(at+1);toast('Added '+n+' frames, each with its own Image layer.');
}
let vidFile=null,vidEl=null,vidUrl='';
const vidMax=()=>LOW?40:80;
function vidFrames(f){return Math.min(vidMax(),Math.max(1,Math.floor(vidEl.duration*f)))}
function updVid(){
  const f=+$('vidfps').value,n=vidFrames(f),all=Math.floor(vidEl.duration*f);
  $('vidfpsv').textContent=f;
  $('vidinfo').textContent=vidFile.name+' · '+vidEl.duration.toFixed(1)+' s · '+vidEl.videoWidth+'×'+vidEl.videoHeight+'. This adds '+n+' frames'+(all>n?' (only the first '+n+', to keep the app fast)':'')+'.';
}
async function openVideoDialog(file){
  if(vidUrl)URL.revokeObjectURL(vidUrl);
  vidFile=file;vidUrl=URL.createObjectURL(file);
  const v=document.createElement('video');v.muted=true;v.setAttribute('playsinline','');v.preload='auto';v.src=vidUrl;
  try{await new Promise((res,rej)=>{v.onloadeddata=res;v.onerror=()=>rej(new Error('video'));setTimeout(()=>rej(new Error('timeout')),10000)})}
  catch(_){toast('That video could not be opened here');return}
  vidEl=v;$('vidfps').value=Math.min(30,fps);updVid();$('vid').hidden=false;
}
const seekTo=(v,t)=>new Promise(res=>{
  let done=false;const fin=()=>{if(done)return;done=true;v.removeEventListener('seeked',fin);res()};
  v.addEventListener('seeked',fin);v.currentTime=Math.min(t,Math.max(0,v.duration-.05));setTimeout(fin,2500);
});
async function importVideo(){
  const v=vidEl,f=+$('vidfps').value,n=vidFrames(f),at=fi;
  $('vid').hidden=true;commitFloat();if(playing)stop();
  for(let i=0;i<n;i++){
    toast('Importing video frame '+(i+1)+' of '+n+'…');
    await seekTo(v,i/f);
    const lc=mk();fitDraw(lc.getContext('2d'),v,v.videoWidth,v.videoHeight);
    const nf=mkFrame([{name:'Draw',visible:true,opacity:1}]);nf.layers.unshift(lc);nf.meta.unshift({name:'Video',visible:true,opacity:1});
    frames.splice(at+1+i,0,nf);
  }
  if($('vidsetfps').checked){fps=f;$('fps').value=f;$('fpsv').textContent=f}
  buildStrip();setFrame(at+1);toast('Added '+n+' frames. Draw on the layer above "Video" to trace.');
  if($('vidsound').checked)loadAudio(vidFile,vidFile.name);
}
async function importFiles(list){
  const files=Array.prototype.slice.call(list);
  const isV=f=>/^video\//.test(f.type)||/\.(mp4|webm|mov|m4v|ogv)$/i.test(f.name);
  const isI=f=>/^image\//.test(f.type)||/\.(png|jpe?g|gif|webp|bmp)$/i.test(f.name);
  const vids=files.filter(isV),imgs=files.filter(isI);
  if(vids.length){await openVideoDialog(vids[0]);return}
  if(imgs.length===1)await importImageFloat(imgs[0]);
  else if(imgs.length)await importImageSeq(imgs);
  else toast('Choose an image or a video file');
}
$('impbtn').onclick=()=>$('impf').click();
$('impf').onchange=e=>{const l=e.target.files;const a=l?Array.prototype.slice.call(l):[];e.target.value='';if(a.length)importFiles(a)};
$('vidfps').oninput=()=>{if(vidEl)updVid()};
$('vidclose').onclick=()=>{$('vid').hidden=true};
$('vidgo').onclick=importVideo;


/* ---------- wiring ---------- */
$('undo').onclick=()=>undo();
$('redo').onclick=()=>redo();
$('fit').onclick=()=>{autoFit=true;fit()};
$('new').onclick=()=>newProj();
$('clear').onclick=()=>{if(!meta[li].visible){toast('This layer is hidden');return}const L=layerCanvas();pushUndo(L);L.getContext('2d').clearRect(0,0,W,H);render();thumb(fi)};
$('open').onclick=()=>$('file').click();
$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openProject(f)};
$('exp').onchange=e=>{
  const v=e.target.value;e.target.value='';
  commitFloat();if(v==='png')exportPNG();else if(v==='gif')exportGIF();else if(v==='mp4'||v==='webm')exportWebM(v);else if(v==='zip')exportZip();else if(v==='json')exportJSON();
};
$('ladd').onclick=()=>addLayer();$('laddall').onclick=()=>addLayer(true);$('ldel').onclick=delLayer;
$('prev').onclick=()=>{if(playing)stop();setFrame(fi-1)};
$('next').onclick=()=>{if(playing)stop();setFrame(fi+1)};
$('play').onclick=play;
$('fps').oninput=e=>{fps=+e.target.value;$('fpsv').textContent=fps;drawWave()};
$('onionbtn').onclick=e=>{onion=!onion;e.currentTarget.classList.toggle('on',onion);render()};
$('loop').onclick=e=>{loop=!loop;e.currentTarget.classList.toggle('on',loop)};
$('fadd').onclick=addBlank;$('fdup').onclick=dupFrame;$('fdel').onclick=delFrame;
$('fmoveL').onclick=()=>moveFrame(-1);$('fmoveR').onclick=()=>moveFrame(1);
document.addEventListener('keydown',e=>{
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod&&k==='z'){e.preventDefault();(e.shiftKey?redo():undo());return}
  if(mod&&k==='y'){e.preventDefault();redo();return}
  // Frame editing shortcuts: Ctrl/Cmd+Shift+N inserts a blank frame,
  // Ctrl/Cmd+Shift+D duplicates the current frame, and Ctrl/Cmd+Shift+X deletes it.
  // Keep them out of text fields and avoid browser-default conflicts elsewhere.
  const textTarget=/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable;
  if(mod&&e.shiftKey&&!textTarget){
    if(k==='n'){e.preventDefault();if(playing)stop();addBlank();return}
    if(k==='d'){e.preventDefault();if(playing)stop();dupFrame();return}
    if(k==='x'){e.preventDefault();if(playing)stop();delFrame();return}
  }
  if(mod&&!/INPUT|SELECT/.test(e.target.tagName)){
    if(k==='c'){e.preventDefault();copySel();return}
    if(k==='v'){e.preventDefault();pasteSel();return}
    if(k==='a'){e.preventDefault();selectLayer();return}
  }
  const tg=e.target.tagName;if(tg==='SELECT'||(tg==='INPUT'&&e.target.type!=='range'&&e.target.type!=='checkbox'))return;
  if(mod||e.altKey)return;
  if(e.key==='Escape'){setTool('sel');return}
  if(flt){if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();deleteSel();return}if(e.key==='Enter'){commitFloat();return}if(e.key.startsWith('Arrow')){e.preventDefault();const n=e.shiftKey?10:1;if(e.key==='ArrowLeft')flt.cx-=n;if(e.key==='ArrowRight')flt.cx+=n;if(e.key==='ArrowUp')flt.cy-=n;if(e.key==='ArrowDown')flt.cy+=n;showFloat();return}}
  if(KEYS[k])setTool(KEYS[k]);
  else if(k===' '){e.preventDefault();play()}
  else if(e.key==='ArrowLeft'&&tg!=='INPUT'){if(playing)stop();setFrame(fi-1)}
  else if(e.key==='ArrowRight'&&tg!=='INPUT'){if(playing)stop();setFrame(fi+1)}
  else if(e.key==='PageUp'&&tg!=='INPUT'){e.preventDefault();if(playing)stop();setFrame(fi-10)}
  else if(e.key==='PageDown'&&tg!=='INPUT'){e.preventDefault();if(playing)stop();setFrame(fi+10)}
  else if(e.key==='Home'&&tg!=='INPUT'){e.preventDefault();if(playing)stop();setFrame(0)}
  else if(e.key==='End'&&tg!=='INPUT'){e.preventDefault();if(playing)stop();setFrame(frames.length-1)}
});

seed();setTool('pen');buildLayers();buildStrip();setFrame(0);
requestAnimationFrame(fit);
bootProjects();

/* ---------- compact bars: tuck buttons into a menu when the screen is small ---------- */
function makeCompact(barId,ids,label,heading,title){
  const bar=$(barId),more=document.createElement('div');more.className='cmenu';
  const h=document.createElement('div');h.className='mh';h.textContent=heading;more.append(h);
  ids.forEach(id=>{const e=$(id);if(e)more.append(e)});
  const mb=document.createElement('button');mb.className='cmbtn';mb.textContent=label;mb.title=title;
  const sp=bar.querySelector('.sp');if(sp)bar.insertBefore(mb,sp);else bar.append(mb);
  bar.append(more);
  const close=()=>{more.classList.remove('open');mb.classList.remove('on')};
  mb.onclick=e=>{e.stopPropagation();const o=!more.classList.contains('open');document.querySelectorAll('.cmenu.open').forEach(m=>m.classList.remove('open'));more.classList.toggle('open',o);mb.classList.toggle('on',o)};
  more.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('button'))setTimeout(close,0)});
  document.addEventListener('click',e=>{if(more.classList.contains('open')&&!(e.target.closest&&e.target.closest('.cmenu')))close()});
  let t=0;
  const fit=()=>{close();bar.classList.remove('compact');if(bar.scrollWidth>bar.clientWidth+1)bar.classList.add('compact')};
  const later=()=>{clearTimeout(t);t=setTimeout(fit,60)};
  window.addEventListener('resize',later);window.addEventListener('orientationchange',later);
  if(window.ResizeObserver)new ResizeObserver(later).observe(bar);
  fit();setTimeout(fit,400);setTimeout(fit,1500);
}
/* Timeline actions now wrap naturally into additional rows instead of disappearing into a menu. */
makeCompact('top',['new','save','fit','impbtn','impf','exp','open','file','clear'],'File ▾','File and export','New, save, import, export, open');
})();
