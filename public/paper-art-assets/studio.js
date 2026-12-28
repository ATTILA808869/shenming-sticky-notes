// 紙藝 3D 試搭的互動程式。需先載入 models.js。
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const isOfficial=location.protocol!=='file:' && location.pathname.replace(/\/$/,'')==='/paper-art';
const mobileTools=matchMedia('(max-width:639px), (pointer:coarse) and (orientation:landscape) and (max-width:999px)');
const isMobileStudio=()=>document.body.classList.contains('paper-studio')&&mobileTools.matches;
// Computers get a full-height workbench: tabs and materials on the left, the
// adjust panel floating over the preview, and mouse, trackpad and keyboard controls.
const desktopTools=matchMedia('(min-width:1000px)');
const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
const isDesktopStudio=()=>document.body.classList.contains('paper-studio')&&desktopTools.matches;
function showMobilePanel(panel,focus=false){
 // The adjust and export panels float over the preview on computers, so the side tabs skip them.
 if(isDesktopStudio()&&(panel==='adjust'||panel==='export'))panel='catalog';
 if(document.body.dataset.mobilePanel===panel&&!focus)return;
 document.body.dataset.mobilePanel=panel;
 for(const button of document.querySelectorAll('#mobile-panels [data-panel]')){
   const active=button.dataset.panel===panel;
   button.setAttribute('aria-pressed',String(active));
   if(active&&focus)button.focus({preventScroll:true});
 }
}
if(isOfficial){
 document.body.classList.add('official-paper-art');
 showMobilePanel('catalog');
 const panels=document.getElementById('mobile-panels');
 panels.hidden=false;
 for(const button of panels.querySelectorAll('button')){
   button.onclick=()=>showMobilePanel(button.dataset.panel);
 }
 desktopTools.addEventListener('change',()=>showMobilePanel(document.body.dataset.mobilePanel||'catalog'));
 for(const surface of [canvas,document.getElementById('card-list')]){
   surface.addEventListener('contextmenu',event=>event.preventDefault());
   // With a mouse, a material can be dragged from the list onto the preview.
   surface.addEventListener('dragstart',event=>{if(surface===canvas||!event.target.closest?.('[draggable=true]'))event.preventDefault()});
 }
 document.getElementById('home').hidden=false;
 document.getElementById('workspace').hidden=true;
 document.getElementById('own-art').disabled=true;
 document.getElementById('base').disabled=true;
 document.getElementById('base').replaceChildren(new Option('載入中…'));
 document.getElementById('official-cards').hidden=false;
}
const baseHeights=[.46,.32];
// The source meshes are grounded at y=0. Rescale only the bases, not the decorations.
const baseScales=models.map((model,index)=>{
 let top=0;
 for(const [,vertices] of model)for(const [,y] of vertices)top=Math.max(top,y);
 const scale=baseHeights[index]/top;
 for(const [,vertices] of model)for(const p of vertices){p[0]*=scale;p[1]*=scale;p[2]*=scale}
 return scale;
});
const makeTriangles=data=>data.flatMap(([rgb,v])=>Array.from({length:v.length/3},(_,i)=>[rgb,v.slice(i*3,i*3+3)]));
const itemHeight=item=>item.width*(item.mesh?item.mesh.extentAt(item).height:item.image.height/item.image.width);
let base=0,tris=makeTriangles(models[0]);
let a=.42,b=.43,zoom=1,drag,hitLayers=[],meshCache,frame,fieldsDirty=false;
let meshScene,meshSceneRequest;
// Logical size of the preview; the canvas itself holds more pixels on sharp screens.
const view={w:1,h:1};
const pointers=new Map();
let gesture,panX=0,panY=0,handles=[],selectionBox,inertia,lastTap;
const HANDLE_RADIUS=15,HANDLE_HIT=26;
// Set the angles of a decoration. One that was placed on the paper stays on it; one that
// was lifted by hand keeps its middle in place, so it turns on the spot.
function orient(item,angles,before={...item}){
 Object.assign(item,angles);
 if(item.mesh&&!item.seated)item.y=bounded('y',before.y+item.width*(item.mesh.extentAt(before).below-item.mesh.extentAt(item).below));
}
const hasMesh=()=>activeItems.some(item=>item.mesh);
const viewSize=(w,h)=>Math.min(w,h)*1.3*zoom;
const viewTarget=()=> (base===0?.215:.215)*baseScales[base];
function schedule(){
 if(frame===undefined)frame=requestAnimationFrame(()=>{
   frame=undefined;
   if(fieldsDirty){fieldsDirty=false;updateFields()}
   draw();
 });
}
// The 3D renderer draws everything. The slower 2D drawing below it is only for
// devices without WebGL, and cannot show 3D accessories.
function loadScene(){
 meshSceneRequest??=import('/paper-art-assets/scene.mjs').then(({createPaperArtScene})=>{
   sceneFailed=false;
   meshScene=createPaperArtScene({onRestore:schedule});schedule();return meshScene;
 }).catch(error=>{meshSceneRequest=undefined;sceneFailed=true;schedule();throw error});
 return meshSceneRequest;
}
let sceneFailed=!isOfficial;
if(isOfficial)loadScene().catch(error=>console.warn('3D view unavailable',error));
function draw(showSelection=true,minPixelRatio=1){
 updateViewStatus();
  const w=canvas.clientWidth,h=canvas.clientHeight,s=viewSize(w,h);
 const ratio=Math.max(minPixelRatio,Math.min(2,devicePixelRatio||1)),pw=Math.round(w*ratio),ph=Math.round(h*ratio);
 view.w=w;view.h=h;
 if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph}
 ctx.setTransform(ratio,0,0,ratio,0,0);
 if(!meshScene&&!sceneFailed){ctx.clearRect(0,0,w,h);return}
 if(meshScene){
   const result=meshScene.draw({base:models[base],items:activeItems,selection:showSelection?selected():null,
     width:w,height:h,pixelRatio:ratio,scale:s,yaw:a,pitch:b,target:viewTarget()});
   if(!result)return;
   ctx.clearRect(0,0,w,h);
   ctx.drawImage(result.canvas,panX,panY,w,h);
   const outline=result.outline;
   selectionBox=undefined;
   if(outline){
     ctx.strokeStyle='#ffdf8b';ctx.lineWidth=1.5;
     if(outline.rect){
       const [x,y,width,height]=outline.rect;ctx.strokeRect(x+panX-2,y+panY-2,width+4,height+4);
       selectionBox=boxOf([[x+panX,y+panY],[x+panX+width,y+panY+height]]);
     }else{
       const points=outline.points.map(([x,y])=>[x+panX,y+panY]);
       ctx.beginPath();points.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y));
       ctx.closePath();ctx.stroke();
       selectionBox=boxOf(points);
     }
   }
   drawHandles(showSelection,w,h);
   return;
 }
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),target=viewTarget();
 const transform=([x,y,z])=>{const d=x*sa+z*ca;y-=target;return [x*ca-z*sa,y*cb-d*sb,y*sb+d*cb]};
 const project=([x,y,z])=>{const k=s/(1-.62*z);return [w/2+panX+x*k,h/2+panY-y*k]};
 const makeLayer=(rgb,q)=>{
   const [x,y,z]=q;
   const u=y.map((v,i)=>v-x[i]),v=z.map((v,i)=>v-x[i]);
   const n=u.map((_,i)=>u[(i+1)%3]*v[(i+2)%3]-u[(i+2)%3]*v[(i+1)%3]);
   const light=Math.abs((-.45*n[0]+.69*n[1]+.55*n[2])/(Math.hypot(...n)||1));
   const color='rgb('+rgb.map(c=>Math.min(255,Math.round(c*255*(.59+.50*light)))).join(',')+')';
   return [q.map(project),q.reduce((sum,v)=>sum+v[2],0),color];
 };
  const key=[base,a,b,s,w,h,panX,panY].join('/');
 if(meshCache?.key!==key){
   const layers=tris.map(([rgb,points])=>makeLayer(rgb,points.map(transform))).sort((x,y)=>x[1]-y[1]);
   meshCache={key,layers};
 }
 const sorted=meshCache.layers.slice();
 for(const item of activeItems){
  const theta=item.turn*Math.PI/180,cos=Math.cos(theta),sin=Math.sin(theta);
  const roll=item.roll*Math.PI/180,cr=Math.cos(roll),sr=Math.sin(roll);
  const halfW=item.width/2,halfH=itemHeight(item)/2,centerY=item.y+halfH;
  // Rotate the image around its center before applying its facing direction.
  const pts=[[-halfW,halfH],[halfW,halfH],[-halfW,-halfH]].map(([x,y])=>{
    const along=x*cr+y*sr,up=y*cr-x*sr;
    return transform([item.x+along*cos,centerY+up,item.z+along*sin]);
  });
  sorted.push([pts.map(project),3*transform([item.x,centerY,item.z])[2],null,item]);
 }
 sorted.sort((x,y)=>x[1]-y[1]);
 ctx.clearRect(0,0,w,h);
 hitLayers=[];
 let outline;
 const selection=showSelection?selected():null;
 for(const [pts,,color,item] of sorted){
   const textured=!color;
   hitLayers.push({pts,item,textured});
   if(textured){
     const image=item.image;
     if(item===selection)outline=pts;
     const [[x,y],[xx,xy],[yx,yy]]=pts;
     ctx.save();ctx.transform((xx-x)/image.width,(xy-y)/image.width,(yx-x)/image.height,(yy-y)/image.height,x,y);
     ctx.drawImage(image,0,0);ctx.restore();continue;
   }
   ctx.beginPath();pts.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x,y));
   ctx.closePath();ctx.fillStyle=color;ctx.fill();
 }
 if(outline){
   ctx.lineWidth=1.5;ctx.strokeStyle='#ffdf8b';
   const [[x,y],[u,v],[m,n]]=outline;
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineTo(u+m-x,v+n-y);ctx.lineTo(m,n);ctx.closePath();
   ctx.stroke();
 }
 selectionBox=outline&&boxOf([outline[0],outline[1],outline[2],[outline[1][0]+outline[2][0]-outline[0][0],outline[1][1]+outline[2][1]-outline[0][1]]]);
 drawHandles(showSelection,w,h);

}
function scale(k){zoom=Math.min(2.5,Math.max(.6,zoom*k));schedule()}
function clampPan(){
 const reach=.6*Math.max(1,zoom);
 panX=Math.max(-view.w*reach,Math.min(view.w*reach,panX));
 panY=Math.max(-view.h*reach,Math.min(view.h*reach,panY));
}
// Zoom toward the mouse, so the spot under the cursor stays under the cursor.
function zoomAt(k,point){
 const before=zoom;scale(k);
 if(!point)return;
 const f=zoom/before,[x,y]=localPoint(point),cx=x-view.w/2,cy=y-view.h/2;
 panX=cx-(cx-panX)*f;panY=cy-(cy-panY)*f;clampPan();
}
function updateViewStatus(){
 const label=document.getElementById('zoom-level');
 if(label)label.value=Math.round(zoom*100)+'%';
}
function boxOf(points){
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 return {l:Math.min(...xs),t:Math.min(...ys),r:Math.max(...xs),b:Math.max(...ys)};
}
// Handles around the selected decoration: height (above), facing (right; a ball that turns
// freely for 3D accessories), remove (top-left).
function drawHandles(show,w,h){
 handles=[];
 if(!show||!selectionBox||!selected())return;
 // On computers the toolbar and the adjust panel float over the preview: stay clear of them.
 const panel=isDesktopStudio()?el('edit').getBoundingClientRect():undefined,wrap=panel&&canvas.getBoundingClientRect();
 const top=panel?62:0,panelLeft=panel?.width?panel.left-wrap.left:w,panelBottom=panel?.width?panel.bottom-wrap.top:0;
 const {l,t,r,b}=selectionBox,clampX=(x,y=h)=>Math.max(HANDLE_RADIUS+2,Math.min((y<panelBottom+HANDLE_RADIUS?panelLeft-4:w)-HANDLE_RADIUS-2,x));
 const clampY=y=>Math.max(top+HANDLE_RADIUS+2,Math.min(h-HANDLE_RADIUS-2,y));
 const roomAbove=t-24>=top+HANDLE_RADIUS+2,sideY=clampY((t+b)/2);
 handles=[
   {kind:'height',x:clampX((l+r)/2),y:clampY(roomAbove?t-24:b+24)},
   {kind:selected().mesh?'ball':'rotate',x:clampX(r+24,sideY),y:sideY},
   {kind:'delete',x:clampX(l-20),y:clampY(roomAbove?t-20:b+20)}
 ];
 ctx.save();
 for(const {kind,x,y} of handles){
   ctx.beginPath();ctx.arc(x,y,HANDLE_RADIUS,0,Math.PI*2);
   ctx.fillStyle=kind==='delete'?'#fff4f1':'#fffdf8';ctx.fill();
   ctx.lineWidth=1.5;ctx.strokeStyle=kind==='delete'?'#b8483a':'#2f6f5e';ctx.stroke();
   ctx.lineWidth=kind==='ball'?1.5:2;ctx.lineCap='round';ctx.lineJoin='round';
   ctx.beginPath();
   if(kind==='height'){
     ctx.moveTo(x,y-8);ctx.lineTo(x,y+8);
     ctx.moveTo(x-4,y-4);ctx.lineTo(x,y-8);ctx.lineTo(x+4,y-4);
     ctx.moveTo(x-4,y+4);ctx.lineTo(x,y+8);ctx.lineTo(x+4,y+4);
   }else if(kind==='ball'){
     ctx.ellipse(x,y,8,3.2,0,0,Math.PI*2);
     ctx.moveTo(x+3.2,y);ctx.ellipse(x,y,3.2,8,0,0,Math.PI*2);
     ctx.moveTo(x+8,y);ctx.arc(x,y,8,0,Math.PI*2);
   }else if(kind==='rotate'){
     ctx.arc(x,y,7,-Math.PI*.15,Math.PI*1.35);
     const ex=x+7*Math.cos(-Math.PI*.15),ey=y+7*Math.sin(-Math.PI*.15);
     ctx.moveTo(ex-4,ey-3);ctx.lineTo(ex,ey);ctx.lineTo(ex+1,ey-5);
   }else{
     ctx.moveTo(x-5,y-5);ctx.lineTo(x+5,y+5);ctx.moveTo(x+5,y-5);ctx.lineTo(x-5,y+5);
   }
   ctx.stroke();
 }
 ctx.restore();
}
function handleAt(x,y){
 const inside=selectionBox&&x>selectionBox.l&&x<selectionBox.r&&y>selectionBox.t&&y<selectionBox.b;
 for(const handle of handles){
   if(Math.hypot(x-handle.x,y-handle.y)<=(inside?HANDLE_RADIUS:HANDLE_HIT))return handle.kind;
 }
}
function resetView(){stopInertia();viewIndex=0;[a,b]=oblique();zoom=1;panX=panY=0;markViewPreset(0);schedule()}
function stopInertia(){if(inertia){cancelAnimationFrame(inertia);inertia=undefined}}
function startInertia(vx,vy){
 // Keep the view turning briefly after a flick, like common 3D viewers.
 stopInertia();
 if(Math.hypot(vx,vy)<.02)return;
 const step=()=>{
   a+=vx;b=Math.max(-1.53,Math.min(1.56,b+vy));
   vx*=.9;vy*=.9;schedule();
   inertia=Math.hypot(vx,vy)>.0008?requestAnimationFrame(step):undefined;
 };
 inertia=requestAnimationFrame(step);
}
const hint=document.getElementById('gesture-hint');
function hideHint(){
 if(hint.hidden||hint.classList.contains('fade'))return;
 hint.classList.add('fade');setTimeout(()=>{hint.hidden=true},450);
}
function pickAt(event){
 const rect=canvas.getBoundingClientRect();
 if(meshScene)return meshScene.pick((event.clientX-rect.left-panX*rect.width/view.w)/rect.width,
   (event.clientY-rect.top-panY*rect.height/view.h)/rect.height);
 const x=(event.clientX-rect.left)*view.w/rect.width;
 const y=(event.clientY-rect.top)*view.h/rect.height;
 for(let i=hitLayers.length-1;i>=0;i--){
   const {pts,item,textured}=hitLayers[i], [[ox,oy],[ax,ay],[bx,by]]=pts;
   if(x<Math.min(ox,ax,bx,textured?ax+bx-ox:ox)||x>Math.max(ox,ax,bx,textured?ax+bx-ox:ox)||
      y<Math.min(oy,ay,by,textured?ay+by-oy:oy)||y>Math.max(oy,ay,by,textured?ay+by-oy:oy))continue;
   const dx=ax-ox,dy=ay-oy,ex=bx-ox,ey=by-oy,det=dx*ey-dy*ex;
   if(Math.abs(det)<.01)continue;
   const u=((x-ox)*ey-(y-oy)*ex)/det,v=(dx*(y-oy)-dy*(x-ox))/det;
   if(u<0||v<0||u>=1||v>=1)continue;
   if(!textured){if(u+v<=1)return item;continue}
   if(item.image.getContext('2d').getImageData(Math.floor(u*item.image.width),Math.floor(v*item.image.height),1,1).data[3]>16)return item;
 }
}
const coords=e=>[e.clientX,e.clientY];
// Small cards are hard to hit with a finger: accept a touch just outside the picture.
function nearbyItem(x,y,reach=18){
 if(meshScene)return meshScene.nearby(x-panX,y-panY,reach);
 let best,bestDistance=reach;
 for(const {pts,item,textured} of hitLayers){
   if(!textured)continue;
   const [[ox,oy],[ax,ay],[bx,by]]=pts,box=boxOf([[ox,oy],[ax,ay],[bx,by],[ax+bx-ox,ay+by-oy]]);
   const distance=Math.hypot(Math.max(box.l-x,0,x-box.r),Math.max(box.t-y,0,y-box.b));
   if(distance<bestDistance){best=item;bestDistance=distance}
 }
 return best;
}
function localPoint([x,y]){
 const rect=canvas.getBoundingClientRect();
 return [(x-rect.left)*view.w/rect.width,(y-rect.top)*view.h/rect.height];
}
function twoFingers(){
 const [p,q]=pointers.values();
 return {distance:Math.hypot(p[0]-q[0],p[1]-q[1]),angle:Math.atan2(q[1]-p[1],q[0]-p[0]),mid:[(p[0]+q[0])/2,(p[1]+q[1])/2]};
}
const wrapAngle=value=>(((value%360)+540)%360)-180;
let spaceHeld=false;
canvas.onpointerdown=e=>{
 // Mouse: right or middle button, Shift-drag or Space-drag moves the whole view.
 const pan=e.pointerType==='mouse'&&(e.button===1||e.button===2||(e.button===0&&(e.shiftKey||spaceHeld)));
 if((e.button!==0&&!pan)||pointers.size>=2)return;
 // Leave any text box or list so W A S D and Delete reach the preview next.
 if(document.activeElement?.matches?.('input,select,textarea'))document.activeElement.blur();
 stopInertia();hideHint();
 pointers.set(e.pointerId,coords(e));
 canvas.setPointerCapture(e.pointerId);
 if(pan){
   e.preventDefault();
   drag={id:e.pointerId,mode:'pan',touch:false,point:coords(e),start:coords(e),moved:false};
   canvas.style.cursor='grabbing';return;
 }
 if(pointers.size===2){
   // Two fingers: pinch to zoom, move to pan; twist turns the selected decoration.
   const item=selected();
   gesture={...twoFingers(),item,origin:item&&{...item},twist:0,remembered:false};
   drag=undefined;return;
 }
 if(frame!==undefined)draw();
 const touch=e.pointerType!=='mouse';
 const [lx,ly]=localPoint(coords(e));
 const handle=selected()&&handleAt(lx,ly);
 const hit=handle?selected():pickAt(e)||(touch?nearbyItem(lx,ly):undefined);
 // On touch screens a finger on an unselected decoration still turns the view;
 // tap it first to select it, then drag to move it. A mouse can drag at once.
 const mode=handle||(hit&&(hit===selected()||!touch)?'move':'orbit');
 if(!touch&&!handle)sync(hit?activeItems.indexOf(hit):-1);
 const item=mode==='orbit'?undefined:selected();
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
 const center=viewTarget();
 const depth=item?((item.y+itemHeight(item)/2-center)*sb+(item.x*sa+item.z*ca)*cb):0;
 const rect=canvas.getBoundingClientRect(), units=(1-.62*depth)/viewSize(view.w,view.h);
 const pivot=selectionBox?[(selectionBox.l+selectionBox.r)/2,(selectionBox.t+selectionBox.b)/2]:[lx,ly];
 drag={id:e.pointerId,mode,item,hit,touch,point:coords(e),start:coords(e),
   origin:item&&{...item},startAngle:Math.atan2(ly-pivot[1],lx-pivot[0]),pivot,
   ca,sa,cb,sb,units,rect,moved:false,velocity:[0,0],time:e.timeStamp};
 canvas.style.cursor='grabbing';
};
canvas.onpointermove=e=>{
 if(!pointers.has(e.pointerId))return;
 pointers.set(e.pointerId,coords(e));
 if(pointers.size===2&&gesture){
   const next=twoFingers();
   if(gesture.distance>0&&next.distance>0)scale(next.distance/gesture.distance);
   panX=Math.max(-view.w*.6,Math.min(view.w*.6,panX+next.mid[0]-gesture.mid[0]));
   panY=Math.max(-view.h*.6,Math.min(view.h*.6,panY+next.mid[1]-gesture.mid[1]));
   if(gesture.item&&activeItems.includes(gesture.item)){
     gesture.twist+=wrapAngle((next.angle-gesture.angle)*180/Math.PI);
     // Ignore the small twist that comes with an ordinary pinch.
     if(Math.abs(gesture.twist)>6){if(!gesture.remembered){gesture.remembered=true;remember()}
       if(gesture.item.mesh)orient(gesture.item,meshScene.rotated(gesture.origin,0,0,gesture.twist*Math.PI/180),gesture.origin);
       else gesture.item.turn=Math.round(wrapAngle(gesture.origin.turn+gesture.twist));
       fieldsDirty=true}
   }
   Object.assign(gesture,{distance:next.distance,angle:next.angle,mid:next.mid});
   schedule();return;
 }
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.start[0],dy=e.clientY-drag.start[1];
 if(!drag.moved&&Math.hypot(dx,dy)<(drag.touch?6:3))return;
 if(!drag.moved&&drag.item&&['move','height','rotate','ball'].includes(drag.mode))remember();
 drag.moved=true;
 const {mode,item,origin,ca,sa,cb,sb,units,rect}=drag;
 if(mode==='pan'){
   panX+=e.clientX-drag.point[0];panY+=e.clientY-drag.point[1];clampPan();
   drag.point=coords(e);
 }else if(item&&mode==='move'){
   // Slide along the floor of the current layer so height never changes by accident.
   const u=dx*view.w/rect.width*units,v=-dy*view.h/rect.height*units;
   const forward=v/Math.max(.5,Math.abs(sb));
   item.x=bounded('x',origin.x+u*ca-forward*sa);
   item.z=bounded('z',origin.z-u*sa-forward*ca);
   fieldsDirty=true;
 }else if(item&&mode==='height'){
   const v=-dy*view.h/rect.height*units;
   item.y=bounded('y',origin.y+v/Math.max(.35,cb));item.seated=false;
   fieldsDirty=true;
 }else if(item&&mode==='ball'){
   // Roll the accessory like a ball under the finger: sideways turns it, up and down tilts it.
   orient(item,meshScene.rotated(origin,dx*.012,dy*.012),origin);
   fieldsDirty=true;
 }else if(item&&mode==='rotate'){
   const [lx,ly]=localPoint(coords(e));
   const angle=Math.atan2(ly-drag.pivot[1],lx-drag.pivot[0]);
   item.turn=Math.round(wrapAngle(origin.turn+(angle-drag.startAngle)*180/Math.PI));
   fieldsDirty=true;
 }else if(mode==='orbit'){
   const sensitivity=drag.touch?.008:.009;
   clearViewPreset();
   const mx=e.clientX-drag.point[0],my=e.clientY-drag.point[1],dt=Math.max(1,e.timeStamp-drag.time);
   a+=mx*sensitivity;b=Math.max(-1.53,Math.min(1.56,b+my*sensitivity));
   drag.velocity=[mx*sensitivity*16/dt,my*sensitivity*16/dt];
   drag.point=coords(e);drag.time=e.timeStamp;
 }
 schedule();
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 if(!pointers.delete(e.pointerId))return;
 if(pointers.size<2)gesture=undefined;
 const ended=drag&&drag.id===e.pointerId?drag:undefined;
 drag=undefined;
 canvas.style.cursor='grab';
 if(!ended||e.type!=='pointerup')return;
 if(ended.moved){
   if(ended.mode==='orbit'&&e.timeStamp-ended.time<120)startInertia(...ended.velocity);
   return;
 }
 if(ended.mode==='delete'){el('remove').click();return}
 if(ended.mode!=='orbit'&&ended.mode!=='move')return;
 if(ended.hit){if(ended.touch)sync(activeItems.indexOf(ended.hit));lastTap=undefined;return}
 const now=e.timeStamp,[x,y]=coords(e);
 if(lastTap&&now-lastTap.time<320&&Math.hypot(x-lastTap.x,y-lastTap.y)<30){lastTap=undefined;resetView();return}
 lastTap={time:now,x,y};
 if(ended.touch)sync(-1);
};
canvas.addEventListener('wheel',e=>{
 e.preventDefault();stopInertia();hideHint();
 const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1,dx=e.deltaX*unit,dy=e.deltaY*unit;
 // A sideways trackpad swipe (or Shift + wheel) turns the view; wheel and pinch zoom at the cursor.
 if(!e.ctrlKey&&Math.abs(dx)>Math.abs(dy)){a+=dx*.004;clearViewPreset();schedule();return}
 zoomAt(Math.exp(-Math.max(-120,Math.min(120,dy))*(e.ctrlKey?.01:.0015)),coords(e));
},{passive:false});
// Mouse hover: show what a press will do before it happens.
const hoverCursors={height:['ns-resize','上下拖曳調整高度'],rotate:['grab','拖曳轉動朝向'],ball:['grab','往任何方向拖曳，自由轉動角度'],delete:['pointer','移除此素材'],
 item:['move','拖曳移動素材'],empty:['grab','']};
let hoverEvent,hoverTimer;
function updateHover(){
 hoverTimer=undefined;
 if(!hoverEvent||pointers.size)return;
 const [lx,ly]=localPoint(coords(hoverEvent));
 const kind=spaceHeld||hoverEvent.shiftKey?'empty':(selected()&&handleAt(lx,ly))||(pickAt(hoverEvent)?'item':'empty');
 const [cursor,title]=hoverCursors[kind];
 canvas.style.cursor=cursor;
 if(canvas.title!==title)canvas.title=title;
}
canvas.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||pointers.size)return;
 hoverEvent=e;hoverTimer??=setTimeout(updateHover,40);
});
canvas.addEventListener('pointerleave',()=>{hoverEvent=undefined;canvas.title=''});
const oblique=()=>hasMesh()?[.53,.34]:[.42,.43];
const viewPresets=()=>[oblique(),[0,.12],[Math.PI/2,.15],[0,1.56]],viewNames=['斜視','正面','側面','俯視'];
let viewIndex=0;
function showView(i){stopInertia();viewIndex=i;[a,b]=viewPresets()[i];zoom=1;panX=panY=0;markViewPreset(i);draw()}
function markViewPreset(i){
 document.querySelectorAll('#views button').forEach((button,j)=>{if(j<4)button.setAttribute('aria-pressed',String(i===j))});
}
function clearViewPreset(){markViewPreset(-1)}
document.querySelectorAll('#views button').forEach((button,i)=>{
 button.type='button';
 button.onclick=()=>{if(i>3){scale(i===4?1.15:.87);return}showView(i)};
 if(i>3){button.dataset.zoom=i===4?'in':'out';button.title=(i===4?'放大':'縮小')+'（'+(i===4?'+':'−')+'）'}
 else button.title=button.textContent+'（'+(i+1)+'）';
});
document.getElementById('view-cycle').onclick=()=>{
 const next=(viewIndex+1)%viewNames.length;showView(next);
 document.getElementById('view-cycle').textContent=viewNames[next];
};
document.getElementById('view-reset').onclick=()=>{viewIndex=0;document.getElementById('view-cycle').textContent='視角';resetView()};
if(matchMedia('(pointer:coarse)').matches){hint.hidden=false;setTimeout(hideHint,7000)}
else if(finePointer.matches&&document.body.classList.contains('paper-studio')&&!desktopTools.matches){
 hint.textContent='拖曳旋轉・右鍵拖曳平移・滾輪縮放・按 ? 看快捷鍵';
 hint.hidden=false;setTimeout(hideHint,9000);
}

const el=id=>document.getElementById(id), placements=new Map([['0',[]],['1',[]]]), fields=['x','y','z','turn','tilt','roll'],angleFields=['turn','tilt','roll'];
const bounded=(field,value)=>Math.max(Number(el(field).min),Math.min(Number(el(field).max),value));
let activeItems=placements.get('0');
const products=new Map([['0',0],['1',1]]);
const selected=()=>activeItems[el('pick').selectedIndex];
const stepControls=new Map();
if(document.body.classList.contains('paper-studio')){
 for(const k of fields){
   const input=el(k),label=input.closest('label'),name=label.firstChild.textContent.trim();
   const row=document.createElement('div');
   row.className='adjust-row';
   const value=k==='roll'?el('roll-angle'):document.createElement('output');
   value.htmlFor=k;
   value.setAttribute('aria-hidden','true');
   if(k!=='roll')value.className='phone-step';
   label.append(value);
   label.before(row);row.append(label);
   const buttons=[-1,1].map(direction=>{
     const button=document.createElement('button');
     button.type='button';button.className='phone-step';button.textContent=direction<0?'\u2212':'+';
     button.setAttribute('aria-label',direction<0?'減少'+name:'增加'+name);
     button.onclick=()=>{
       const amount=angleFields.includes(k)?1:.002;
       input.value=bounded(k,Math.round((Number(input.value)+direction*amount)*1000)/1000);
       input.dispatchEvent(new Event('input',{bubbles:true}));
     };
     row.append(button);
     return button;
   });
   // Computers: type an exact number beside each slider (cm for position, degrees for angles).
   const angle=angleFields.includes(k),factor=angle?1:100;
   const field=document.createElement('span');field.className='num-field desk-only';
   const number=document.createElement('input');
   number.type='number';number.inputMode='decimal';number.step=angle?'1':'0.1';
   number.min=String(Math.round(Number(input.min)*factor*10)/10);number.max=String(Math.round(Number(input.max)*factor*10)/10);
   number.setAttribute('aria-label',name+(angle?'（度）':'（公分）'));
   const unit=document.createElement('span');unit.textContent=angle?'°':'cm';unit.setAttribute('aria-hidden','true');
   field.append(number,unit);label.append(field);
   number.addEventListener('input',()=>{
     const typed=Number(number.value);
     if(number.value===''||!Number.isFinite(typed)||input.disabled)return;
     const limited=Math.max(Number(number.min),Math.min(Number(number.max),typed));
     input.value=String(Math.round(limited/factor*1000)/1000);
     input.dispatchEvent(new Event('input',{bubbles:true}));
   });
   const showValue=()=>{number.value=input.disabled?'':angle?String(Math.round(Number(input.value))):(Number(input.value)*100).toFixed(1)};
   number.addEventListener('change',showValue);
   number.addEventListener('blur',showValue);
   number.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key==='Escape'){showValue();number.blur()}});
   stepControls.set(k,{value,buttons,number,showValue});
 }
}
const updateRollAngle=item=>{
 const label=item?item.roll+'°':'–';
 el('roll-angle').value=label;
 el('roll').setAttribute('aria-valuetext',label);
};
function updateStep(k,item){
 const controls=stepControls.get(k);
 if(!controls)return;
 const input=el(k),value=Number(input.value),disabled=input.disabled;
 const [minus,plus]=controls.buttons;
 minus.disabled=disabled||value<=Number(input.min);
 plus.disabled=disabled||value>=Number(input.max);
 controls.number.disabled=disabled;
 if(document.activeElement!==controls.number)controls.showValue();
 if(k==='roll')return;
 const label=!item?'–':angleFields.includes(k)?value+'°':(value*100).toFixed(1)+' cm';
 controls.value.value=label;
 input.setAttribute('aria-valuetext',label);
}
function updateFields(){
 const item=selected();
 fields.forEach(k=>{
   el(k).disabled=!item||(k==='tilt'&&!item.mesh);
   if(item)el(k).value=item[k]??0;
   updateStep(k,item);
 });
 el('remove').disabled=!item;
 // Pictures are flat cards: only 3D accessories tilt.
 for(const id of ['tilt','upright']){
   const control=el(id);
   if(control)(control.closest('.adjust-row')??control.closest('label')??control).hidden=!item?.mesh;
 }
 updateRollAngle(item);
}
function sync(index=0){
 const list=activeItems,pick=el('pick');
 pick.replaceChildren(...list.map((item,i)=>new Option(item.name,i)));
 pick.selectedIndex=list.length?Math.max(-1,Math.min(index,list.length-1)):-1;
 el('edit').disabled=!list.length;
 el('empty-edit').hidden=Boolean(list.length);
 updateFields();
 schedule();
}
function updateBaseSize(){
 el('base-height').textContent='高 '+Math.round(baseHeights[base]*100)+' cm';
 el('y').max=base===0?'.66':'.52';
}
el('base').onchange=()=>{
 const key=el('base').value;
 if(!products.has(key))return;
 base=products.get(key);tris=makeTriangles(models[base]);
 updateBaseSize();
 if(!placements.has(key))placements.set(key,[]);
 activeItems=placements.get(key);
 editHistory.undo.length=editHistory.redo.length=0;updateHistoryButtons();
 drag=undefined;hitLayers=[];sync();
};
el('pick').onchange=()=>sync(el('pick').selectedIndex);
fields.forEach(k=>el(k).oninput=()=>{
 const item=selected();
 if(!item||el(k).disabled){updateFields();return}
 remember('field:'+k);
 if(angleFields.includes(k))orient(item,{[k]:Number(el(k).value)});
 else item[k]=Number(el(k).value);
 if(k==='y')item.seated=false;
 updateStep(k,item);
 if(k==='roll')updateRollAngle(item);
 schedule();
});
el('remove').onclick=()=>{if(selected()){remember();const i=el('pick').selectedIndex;activeItems.splice(i,1);sync(i)}};
async function addPictures(event){
 const files=[...event.target.files], target=base, items=activeItems;
 event.target.value='';
 let added=0;
 for(const file of files){
    if(file.size>16*1024*1024)continue;
   const url=URL.createObjectURL(file);
   try{
     await placePicture(url,file.name,target,items);added++;
   }catch(error){console.warn('Image decode failed',error)}finally{URL.revokeObjectURL(url)}
 }
 el('status').textContent=added+' 張已加入'+(files.length>added?'。未能加入的圖片請改用 16 MB 內的 PNG、JPG 或 WebP。':'。');
 if(items===activeItems){
   if(added&&added===files.length)activateAdded('upload');
   else if(added)sync(activeItems.length-1);
 }
}
function activateAdded(from){
 sync(activeItems.length-1);
}
async function placePicture(url,name,model,items,widthCm){
 const photo=new Image();photo.src=url;await photo.decode();
 const picture=document.createElement('canvas'),factor=Math.min(1,1200/Math.max(photo.width,photo.height));
 picture.width=Math.max(1,Math.round(photo.width*factor));
 picture.height=Math.max(1,Math.round(photo.height*factor));
 picture.getContext('2d').drawImage(photo,0,0,picture.width,picture.height);
 const width=typeof widthCm==='number'&&Number.isFinite(widthCm)
   ?widthCm/100:Math.min(.09,.14*picture.width/picture.height);
 const scale=baseScales[model],x=[0,-.042,.042,-.084,.084][items.length%5]*scale;
 if(items===activeItems)remember();
 items.push({name,image:picture,x,y:model===0?baseHeights[model]:.188*scale,z:model===0?0:.126*scale,width,turn:0,roll:0});
}

const accessoryMeshes=new Map();
// Where a new accessory may stand, best spots first: on the piece, then on the table in front.
function accessorySpots(model,width,depth){
 const scale=baseScales[model],gap=.006,spots=[];
 if(model===0){
   // Top of the cake: keep the centre of every piece well inside the edge.
   const radius=.066,step=width+gap,row=depth+gap;
   for(const dz of [0,1,-1,2,-2])for(const dx of [0,-1,1,-2,2]){
     const x=dx*step,z=.005*scale+dz*row;
     if(Math.hypot(Math.abs(x)+width*.3,Math.abs(z)+depth*.3)<=radius||(!dx&&!dz))spots.push([x,z,baseHeights[0]+.05]);
   }
 }else for(const z of [.075,-.075])for(const x of [.109,-.109])spots.push([x*scale,z*scale,.1]);
 const front=(model===0?.137:.103)+depth/2+.012;
 for(let i=0;i<13;i++)spots.push([(i%2?-1:1)*Math.ceil(i/2)*(width+gap),front,.05]);
 return spots.filter(([x,z])=>x===bounded('x',x)&&z===bounded('z',z));
}
async function placeAccessory(entry,model,items){
 const scene=await loadScene();
 if(!accessoryMeshes.has(entry.model)){
   accessoryMeshes.set(entry.model,scene.load(entry.model).catch(error=>{accessoryMeshes.delete(entry.model);throw error}));
 }
 const mesh=await accessoryMeshes.get(entry.model),width=entry.initialWidth,depth=width*mesh.depth;
 const spots=accessorySpots(model,width,depth).map(([x,z,from])=>({x,z,y:scene.surface(models[model],x,z,from,width,depth)}));
 const overlaps=(spot,item)=>Math.abs(spot.x-item.x)<(width+item.width)*.48
   &&Math.abs(spot.z-item.z)<(depth+item.width*item.mesh.depth)*.48
   &&spot.y<item.y+itemHeight(item)&&item.y<spot.y+width*mesh.height;
 const spot=spots.find(spot=>!items.some(item=>item.mesh&&overlaps(spot,item)))??spots.at(-1);
 if(items===activeItems)remember();
 items.push({name:entry.name,mesh,...spot,width,turn:0,tilt:0,roll:0,seated:true});
 if(items===activeItems&&a===.42&&b===.43)[a,b]=oblique();
}
// Width and depth of the area a decoration stands on, along the axes of the base.
function footprint(item){
 if(item.mesh){const {width,depth}=item.mesh.extentAt(item);return [item.width*width,item.width*depth]}
 const theta=item.turn*Math.PI/180,c=Math.abs(Math.cos(theta)),s=Math.abs(Math.sin(theta)),depth=.004;
 return [item.width*c+depth*s,item.width*s+depth*c];
}
// Lower (or lift, when slightly sunk in) the selection onto the paper right below it.
function dropToSurface(){
 const item=selected();
 if(!item||!meshScene)return;
 const from=item.y+Math.max(.01,Math.min(.03,itemHeight(item)/2));
 remember('drop');
 item.y=bounded('y',meshScene.surface(models[base],item.x,item.z,from,...footprint(item)));item.seated=true;
 fieldsDirty=true;schedule();
}

function showOfficialCards(cards,canPlace,options){
 const cardStatus=el('card-status'),list=el('card-list'),filters=el('card-filters');
 const search=el('card-search'),results=el('card-results'),pager=el('card-pagination');
 const pagePick=el('card-page'),categoryPick=el('card-category'),prev=el('card-prev'),next=el('card-next');
 const normalize=value=>value.normalize('NFKC').toLowerCase().trim();
 let indexed=[];
 const pageSize=20;
 let category='',page=1;
 function render(){
   const terms=normalize(search.value).split(/\s+/).filter(Boolean);
   const matching=indexed.filter(card=>(!category||card.category===category)&&terms.every(term=>card.searchName.includes(term)));
   const pages=Math.max(1,Math.ceil(matching.length/pageSize));
   page=Math.max(1,Math.min(page,pages));
   const offset=(page-1)*pageSize;
   const shown=matching.slice(offset,offset+pageSize);
   list.replaceChildren(...shown.map(card=>{
     const button=document.createElement('button');
     const image=new Image();
     image.src=card.image;image.alt='';image.loading='lazy';image.draggable=false;
     button.type='button';
     button.dataset.cardId=card.id;
     if(finePointer.matches){
       button.draggable=true;
       button.title='點一下加入，或拖曳到預覽區';
       button.ondragstart=event=>{event.dataTransfer.setData('application/x-paper-card',card.id);event.dataTransfer.effectAllowed='copy'};
     }
     button.append(image,document.createTextNode(card.name));
     button.disabled=!canPlace;
     button.onclick=async()=>{
       const items=activeItems,model=base;
       button.disabled=true;
       if(card.kind==='accessory')cardStatus.textContent='正在載入「'+card.name+'」的 3D 模型…';
       try{
       if(card.kind==='accessory')await placeAccessory(card,model,items);
       else await placePicture(card.image,card.name,model,items,card.widthCm);
         if(items===activeItems)activateAdded('catalog');
         if(button.isConnected)cardStatus.textContent='已加入「'+card.name+'」。'+(card.kind==='accessory'?'拖曳旁邊的球形把手，可以自由轉動角度。':'');
       }catch{
         if(button.isConnected)cardStatus.textContent=card.kind==='accessory'&&sceneFailed?'這個裝置無法顯示 3D 配件，請換一個瀏覽器再試。':'無法讀取「'+card.name+'」，請再試一次。';
       }finally{
         button.disabled=false;
       }
     };
     return button;
   }));
   list.scrollTop=0;
   results.hidden=false;
   results.textContent=shown.length?`第 ${page} / ${pages} 頁 · ${offset+1}–${offset+shown.length} 張，共 ${matching.length} 張`:'共 0 張';
   pager.hidden=pages<2;
   if(pagePick.options.length!==pages){
     pagePick.replaceChildren(...Array.from({length:pages},(_,i)=>new Option(`第 ${i+1} 頁`,String(i+1))));
   }
   pagePick.value=String(page);
   prev.disabled=page===1;next.disabled=page===pages;
   cardStatus.textContent=shown.length?'':terms.length?'找不到符合名稱的素材。':category?'這個分類尚無素材。':'目前尚無可試搭的素材。';
   categoryPick.value=category;
   for(const button of filters.children)button.setAttribute('aria-pressed',String(button.dataset.category===category));
 }
 function selectCategory(id){if(category!==id){category=id;page=1;render()}}
 categoryPick.onchange=()=>selectCategory(categoryPick.value);
 categoryPick.disabled=false;
 function update(newCards,newOptions){
 const categories=[['','全部'],...newOptions.map(({id,name})=>[id,name])];
 indexed=newCards.map(card=>({...card,searchName:normalize(card.name)}));
 if(!categories.some(([id])=>id===category)){category='';page=1}
 categoryPick.replaceChildren(...categories.map(([id,name])=>new Option(id?name:'全部分類',id)));
 filters.replaceChildren(...categories.map(([id,name])=>{
   const button=document.createElement('button');
   button.type='button';button.dataset.category=id;button.textContent=name;
   button.onclick=()=>selectCategory(id);
   return button;
 }));
 render();
 }
 search.disabled=false;
 let searchValue=search.value;
 function applySearch(){
   if(searchValue===search.value)return;
   searchValue=search.value;page=1;render();
 }
 search.oninput=event=>{if(!event.isComposing)applySearch()};
 search.addEventListener('compositionend',applySearch);
 prev.onclick=()=>{page--;render()};
 next.onclick=()=>{page++;render()};
 pagePick.onchange=()=>{page=Number(pagePick.value);render()};
 update(cards,options);
 return update;
}

async function loadOfficialCatalog(){
 const status=el('catalog-status');
 const cardStatus=el('card-status');
 try{
   const catalogUrl='/api/paper-art?catalog=1';
   const response=await fetch(catalogUrl,{cache:'no-store'});
   if(!response.ok)throw new Error('Catalog unavailable');
   const {entries,categories}=await response.json();
   const publishedProducts=entries.filter(entry=>entry.kind==='product');
   const cards=entries.filter(entry=>entry.kind==='card'||entry.kind==='accessory');
   products.clear();
   placements.clear();
   publishedProducts.forEach(product=>products.set(product.id,product.model));
   el('base').replaceChildren(...publishedProducts.map(product=>new Option(product.name,product.id)));
   if(publishedProducts.length){
     el('base').disabled=false;
     el('own-art').disabled=false;
     el('workspace').hidden=false;
     el('base').onchange();
   }else{
     el('base').append(new Option('尚無紙藝商品'));
     status.hidden=false;
     status.textContent='紙藝商品上架後，就能選擇胚體開始試搭。';
     document.body.classList.add('studio-unavailable');
   }
   const update=showOfficialCards(cards,publishedProducts.length>0,categories);
   let signature=JSON.stringify([cards,categories]),refreshing=false;
   async function refreshMaterials(){
     if(document.hidden||refreshing)return;
     refreshing=true;
     try{
       const response=await fetch(catalogUrl,{cache:'no-store'});
       if(!response.ok)return;
       const next=await response.json();
       const materials=next.entries.filter(entry=>entry.kind==='card'||entry.kind==='accessory');
       const nextSignature=JSON.stringify([materials,next.categories]);
       if(signature!==nextSignature){update(materials,next.categories);signature=nextSignature}
     }catch{/* Keep the current tools and placements when offline. */}
     finally{refreshing=false}
   }
   window.addEventListener('focus',refreshMaterials);
   document.addEventListener('visibilitychange',refreshMaterials);
   window.setInterval(refreshMaterials,60000);
 }catch{
   el('base').replaceChildren(new Option('暫時無法載入'));
   cardStatus.textContent='暫時無法載入商品與圖卡，請重新整理後再試。';
   document.body.classList.add('studio-unavailable');
 }
}
if(isOfficial)loadOfficialCatalog();
el('upload').onchange=addPictures;
const save=el('save'),exportStatus=document.createElement('p');
const exportActions=document.createElement('div');
exportActions.id='export-actions';
save.before(exportActions);
exportActions.append(save);
exportStatus.id='export-status';
exportStatus.setAttribute('role','status');
exportActions.after(exportStatus);
if(document.body.classList.contains('paper-studio')){
 const exportPanel=document.createElement('section');
 exportPanel.id='export-panel';
 exportPanel.setAttribute('aria-label','匯出示意圖');
 exportPanel.append(exportActions,exportStatus);
 el('stage').append(exportPanel);
}
save.disabled=true;
if(isOfficial){
 const watermark=new Image();
 const fileName='paper-art-preview.png';
 const photoDevice=navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)
   ||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
   ||(navigator.maxTouchPoints>0&&matchMedia('(pointer: coarse)').matches);
 const previewButton=document.createElement('button');
 previewButton.type='button';previewButton.textContent='預覽圖片';previewButton.hidden=!photoDevice;previewButton.disabled=true;
 exportActions.append(previewButton);
 if(photoDevice)save.textContent='儲存到相簿';
 const preview=document.createElement('dialog');
 preview.id='export-preview';
 preview.setAttribute('aria-labelledby','export-preview-title');
 preview.innerHTML=`<header><h2 id="export-preview-title">搭配示意圖</h2><button type="button" aria-label="關閉預覽" title="關閉預覽">&#215;</button></header>
   <img alt="附浮水印的搭配示意圖"><p>長按圖片，從裝置選單選擇儲存圖片。</p><a download="${fileName}">下載 PNG</a>`;
 document.body.append(preview);
 const previewImage=preview.querySelector('img'),previewDownload=preview.querySelector('a');
 function clearPreview(){previewImage.removeAttribute('src');previewDownload.removeAttribute('href')}
 preview.addEventListener('close',clearPreview);
 preview.querySelector('button').onclick=()=>{
   if(typeof preview.close==='function')preview.close();
   else{preview.removeAttribute('open');clearPreview()}
 };
 function showPreview(url){
   previewImage.src=url;previewDownload.href=url;
   if(typeof preview.showModal==='function')preview.showModal();
   else preview.setAttribute('open','');
 }
 function renderExport(){
   try{
     draw(false,2);
     const output=document.createElement('canvas');
     const w=output.width=canvas.width,h=output.height=canvas.height;
     if(!w||!h)throw new Error('Preview is empty');
     const ctx=output.getContext('2d');
     ctx.fillStyle='#33272a';ctx.fillRect(0,0,w,h);ctx.drawImage(canvas,0,0);
     const scale=Math.min(w*.63/watermark.naturalWidth,h*.46/watermark.naturalHeight);
     const markWidth=watermark.naturalWidth*scale,markHeight=watermark.naturalHeight*scale;
     ctx.globalAlpha=.35;
     ctx.drawImage(watermark,(w-markWidth)/2,(h-markHeight)/2,markWidth,markHeight);
     return output.toDataURL('image/png');
   }finally{draw()}
 }
 function downloadPng(url){
   const link=document.createElement('a');
   link.download=fileName;link.href=url;document.body.append(link);link.click();link.remove();
 }
 const showExportError=()=>{exportStatus.textContent='無法產生示意圖，請重新整理後再試。'};
 watermark.src='/images/paper-art-watermark.png';
 watermark.decode().then(()=>{
   save.disabled=false;
   previewButton.disabled=false;
   previewButton.onclick=()=>{
     exportStatus.textContent='';
     try{showPreview(renderExport())}catch{showExportError()}
   };
   save.onclick=async()=>{
     exportStatus.textContent='';
     save.disabled=true;
     try{
       const url=renderExport();
       if(!photoDevice){downloadPng(url);return}
       if(navigator.share&&navigator.canShare){
         try{
           // Build the file synchronously so native sharing still has tap activation.
           const png=Uint8Array.from(atob(url.split(',')[1]),char=>char.charCodeAt(0));
           const files=[new File([png],fileName,{type:'image/png'})];
           if(navigator.canShare({files})){await navigator.share({files});return}
         }catch(error){if(error?.name==='AbortError')return}
       }
       showPreview(url);
     }catch{showExportError()}
     finally{save.disabled=false}
   };
 }).catch(()=>{exportStatus.textContent='浮水印載入失敗，請重新整理後再試。'});
}else{
 exportStatus.textContent='請從官網試搭頁下載附浮水印的示意圖。';
}

// Undo and redo for placing, moving, adjusting and removing decorations.
const editHistory={undo:[],redo:[],tag:'',time:0};
const snapshot=()=>({items:activeItems,state:activeItems.map(item=>({...item})),index:el('pick').selectedIndex});
function remember(tag=''){
 const now=performance.now();
 // A run of slider moves or key presses on the same control counts as one step.
 if(tag&&tag===editHistory.tag&&now-editHistory.time<800){editHistory.time=now;return}
 editHistory.tag=tag;editHistory.time=now;
 editHistory.undo.push(snapshot());
 if(editHistory.undo.length>100)editHistory.undo.shift();
 editHistory.redo.length=0;
 updateHistoryButtons();
}
function stepHistory(from,to){
 const entry=from.pop();
 editHistory.tag='';
 if(!entry||entry.items!==activeItems){updateHistoryButtons();return}
 to.push(snapshot());
 activeItems.splice(0,activeItems.length,...entry.state.map(item=>({...item})));
 sync(entry.index);updateHistoryButtons();
}
const undo=()=>stepHistory(editHistory.undo,editHistory.redo),redo=()=>stepHistory(editHistory.redo,editHistory.undo);
function updateHistoryButtons(){
 const undoButton=document.getElementById('undo'),redoButton=document.getElementById('redo');
 if(undoButton)undoButton.disabled=!editHistory.undo.length;
 if(redoButton)redoButton.disabled=!editHistory.redo.length;
}
function duplicateSelected(){
 const item=selected();
 if(!item)return;
 remember();
 activeItems.push({...item,x:bounded('x',item.x+.02),z:bounded('z',item.z+.02)});
 sync(activeItems.length-1);
}
// Move the selection relative to the current view, so "right" is always right on screen.
function nudge(right,forward,big){
 const item=selected();
 if(!item)return;
 remember('nudge');
 const step=big?.01:.002,ca=Math.cos(a),sa=Math.sin(a);
 item.x=bounded('x',item.x+step*(right*ca-forward*sa));
 item.z=bounded('z',item.z+step*(-right*sa-forward*ca));
 fieldsDirty=true;schedule();
}
function adjustSelected(field,amount){
 const item=selected();
 if(!item)return;
 remember('key:'+field);
 if(field==='y'){item.y=bounded('y',item.y+amount);item.seated=false}
 else orient(item,{[field]:Math.round(field==='tilt'?bounded('tilt',item.tilt+amount):wrapAngle(item[field]+amount))});
 fieldsDirty=true;schedule();
}
const desktopShortcuts=[
 ['拖曳空白處','旋轉視角'],['右鍵、Shift 或空白鍵＋拖曳','平移視角'],['滾輪／觸控板雙指捏合','縮放（以游標為中心）'],
 ['觸控板左右滑','水平轉動'],['點素材','選取並出現把手'],['雙擊空白處','回到預設視角'],
 ['W A S D／方向鍵','移動素材（Shift 加大）'],['Q／E','左右轉動視角（Shift 加大）'],['R／F 或 PageUp／PageDown','升高／降低素材'],['G','放到正下方的檯面'],
 ['Z／X','轉動素材朝向（Shift 微調）'],['C／V','3D 配件仰角（Shift 微調）'],['B／N','左右旋轉素材（Shift 微調）'],['點選後 Delete／Backspace','刪除素材'],['數值欄','直接輸入數字'],['Enter／Esc','輸入完離開數值欄'],['Ctrl／⌘＋D','複製素材'],['Ctrl／⌘＋Z','復原（加 Shift 重做）'],['[ ／ ]','切換上一個／下一個素材'],
 ['Esc','取消選取'],['1–4','斜視／正面／側面／俯視'],['+ ／ −','放大／縮小'],['0','重置視角']
];
let shortcutHelp;
function toggleShortcuts(force){
 if(!shortcutHelp)return;
 const open=force??shortcutHelp.hidden;
 shortcutHelp.hidden=!open;
 document.getElementById('shortcut-button')?.setAttribute('aria-expanded',String(open));
}
if(document.body.classList.contains('paper-studio')){
 const views=el('views'),wrap=el('canvas-wrap');
 views.setAttribute('role','toolbar');views.setAttribute('aria-label','視角工具');
 const tool=(id,text,label,onclick)=>{
   const button=document.createElement('button');
   button.type='button';button.id=id;button.className='desk-only';button.textContent=text;
   button.setAttribute('aria-label',label);button.title=label;button.onclick=onclick;
   return button;
 };
 const zoomLabel=document.createElement('output');
 zoomLabel.id='zoom-level';zoomLabel.className='desk-only';zoomLabel.setAttribute('aria-label','縮放比例');
 zoomLabel.title='點一下回到 100%';
 zoomLabel.onclick=()=>{zoom=1;panX=panY=0;schedule()};
 views.querySelector('[data-zoom=out]').after(zoomLabel);
 views.append(
   tool('view-home','重置','重置視角（0）',()=>resetView()),
   tool('undo','\u21b6','復原（Ctrl／⌘＋Z）',undo),
   tool('redo','\u21b7','重做（Ctrl／⌘＋Shift＋Z）',redo),
   tool('shortcut-button','?','快捷鍵（?）',()=>toggleShortcuts())
 );
 el('shortcut-button').setAttribute('aria-expanded','false');
 el('shortcut-button').setAttribute('aria-controls','shortcut-help');
 updateHistoryButtons();markViewPreset(0);
 shortcutHelp=document.createElement('section');
 shortcutHelp.id='shortcut-help';shortcutHelp.hidden=true;shortcutHelp.setAttribute('aria-label','快捷鍵');
 const title=document.createElement('h2');title.textContent='滑鼠與鍵盤操作';
 const close=document.createElement('button');close.type='button';close.textContent='\u00d7';close.setAttribute('aria-label','關閉快捷鍵說明');
 close.onclick=()=>toggleShortcuts(false);
 const list=document.createElement('dl');
 for(const [keys,action] of desktopShortcuts){
   const dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=keys;dd.textContent=action;list.append(dt,dd);
 }
 const header=document.createElement('header');header.append(title,close);
 shortcutHelp.append(header,list);
 wrap.append(shortcutHelp);
 // Always-visible key guide in the corner of the preview; it can be folded away and stays folded.
 const guide=document.createElement('section');
 guide.id='key-guide';guide.className='desk-only';guide.setAttribute('aria-label','按鍵使用說明');
 const guideGroups=[
   ['滑鼠',[['拖曳空白處','轉視角'],['右鍵拖曳','平移'],['滾輪','縮放'],['點素材','選取']]],
   ['選取素材後',[['W A S D','移動'],['R F','升降'],['Z X','轉向'],['C V B N','仰角、旋轉'],['Delete','刪除']]],
   ['隨時可用',[['Q E','轉視角'],['Ctrl／⌘ Z','復原'],['Ctrl／⌘ D','複製'],['?','全部按鍵']]]
 ];
 const guideHead=document.createElement('header');
 const guideTitle=document.createElement('h2');guideTitle.textContent='按鍵使用說明';
 const fold=document.createElement('button');fold.type='button';fold.setAttribute('aria-controls','key-guide-body');
 guideHead.append(guideTitle,fold);
 const guideBody=document.createElement('div');guideBody.id='key-guide-body';
 for(const [heading,rows] of guideGroups){
   const group=document.createElement('div'),name=document.createElement('h3');
   name.textContent=heading;group.append(name);
   for(const [keys,action] of rows){
     const row=document.createElement('p'),kbd=document.createElement('kbd'),text=document.createElement('span');
     kbd.textContent=keys;text.textContent=action;row.append(kbd,text);group.append(row);
   }
   guideBody.append(group);
 }
 guide.append(guideHead,guideBody);
 const setGuide=open=>{
   guide.classList.toggle('folded',!open);guideBody.hidden=!open;
   fold.textContent=open?'收起':'展開';fold.setAttribute('aria-expanded',String(open));
   try{localStorage.setItem('paper-art-key-guide',open?'open':'folded')}catch{/* private mode */}
 };
 let guideOpen=true;
 try{guideOpen=localStorage.getItem('paper-art-key-guide')!=='folded'}catch{/* private mode */}
 setGuide(guideOpen);
 fold.onclick=()=>setGuide(guideBody.hidden);
 guideTitle.onclick=()=>setGuide(guideBody.hidden);
 wrap.append(guide);
 // Extra actions in the floating adjust panel.
 const duplicate=document.createElement('button');
 duplicate.type='button';duplicate.id='duplicate';duplicate.className='desk-only';duplicate.textContent='複製';
 duplicate.title='複製此素材（Ctrl／⌘＋D）';duplicate.onclick=duplicateSelected;
 el('remove').before(duplicate);
 el('remove').title='移除此素材（Delete）';
 const seat=document.createElement('button');
 seat.type='button';seat.id='seat';seat.textContent='放到檯面';
 seat.title='讓素材落在正下方的紙藝表面（G）';seat.onclick=dropToSurface;
 el('remove').before(seat);
 const upright=document.createElement('button');
 upright.type='button';upright.id='upright';upright.textContent='轉正';upright.hidden=true;
 upright.title='讓 3D 配件回到原本的角度';
 upright.onclick=()=>{const item=selected();if(!item?.mesh)return;remember();orient(item,{turn:0,tilt:0,roll:0});updateFields();schedule()};
 el('remove').before(upright);
 // Drop official materials or image files onto the preview.
 const dropped=event=>event.dataTransfer&&[...event.dataTransfer.types].some(type=>type==='application/x-paper-card'||type==='Files');
 wrap.addEventListener('dragover',event=>{
   if(!dropped(event)||el('workspace').hidden)return;
   event.preventDefault();event.dataTransfer.dropEffect='copy';wrap.classList.add('drop-target');
 });
 wrap.addEventListener('dragleave',event=>{if(!wrap.contains(event.relatedTarget))wrap.classList.remove('drop-target')});
 wrap.addEventListener('drop',event=>{
   wrap.classList.remove('drop-target');
   if(!dropped(event)||el('workspace').hidden)return;
   event.preventDefault();
   const id=event.dataTransfer.getData('application/x-paper-card');
   if(id){el('card-list').querySelector('[data-card-id="'+CSS.escape(id)+'"]')?.click();return}
   const files=[...event.dataTransfer.files].filter(file=>file.type.startsWith('image/'));
   if(files.length&&!el('own-art').disabled)addPictures({target:{files,value:''}});
 });
}
// W A S D and the arrow keys move the selected piece relative to the view: [right, forward].
const moveKeys={w:[0,1],s:[0,-1],a:[-1,0],d:[1,0],arrowup:[0,1],arrowdown:[0,-1],arrowleft:[-1,0],arrowright:[1,0]};
const typing=target=>target instanceof Element&&(target.isContentEditable||target.matches('input:not([type=range]):not([type=button]),select,textarea'));
document.addEventListener('keydown',e=>{
 if(e.key===' '&&!typing(e.target)&&!(e.target instanceof HTMLButtonElement)&&hoverEvent){
   // Space + drag pans, as in drawing apps; only while the mouse is over the preview.
   spaceHeld=true;e.preventDefault();canvas.style.cursor='grab';return;
 }
 if(e.defaultPrevented||typing(e.target)||document.querySelector('dialog[open]')||el('workspace').hidden)return;
 const key=e.key,lower=key.toLowerCase(),mod=e.ctrlKey||e.metaKey,item=selected();
 // Arrow keys still move a focused slider; everything else works anywhere on the page.
 const onSlider=e.target instanceof HTMLInputElement;
 let handled=true;
 if(mod&&!e.altKey){
   if(lower==='z')(e.shiftKey?redo:undo)();
   else if(lower==='y')redo();
   else if(lower==='d'&&item)duplicateSelected();
   else handled=false;
 }else if(e.altKey)handled=false;
 else if((key==='Delete'||key==='Backspace')&&item)el('remove').click();
 else if(key==='Escape'){if(shortcutHelp&&!shortcutHelp.hidden)toggleShortcuts(false);else if(item)sync(-1);else handled=false}
 else if(moveKeys[lower]&&item&&!(onSlider&&key.startsWith('Arrow')))nudge(...moveKeys[lower],e.shiftKey);
 else if(lower==='q'||lower==='e'){
   // Q / E turn the view around the piece, like the camera keys in many games.
   stopInertia();a+=(lower==='e'?1:-1)*(e.shiftKey?.26:.07);clearViewPreset();schedule();
 }
 else if((key==='PageUp'||key==='PageDown'||lower==='r'||lower==='f')&&item)
   adjustSelected('y',(key==='PageUp'||lower==='r'?1:-1)*(e.shiftKey?.02:.005));
 else if(lower==='g'&&item)dropToSurface();
 else if((lower==='z'||lower==='x')&&item)adjustSelected('turn',(lower==='x'?1:-1)*(e.shiftKey?1:15));
 else if((lower==='c'||lower==='v')&&item?.mesh)adjustSelected('tilt',(lower==='v'?1:-1)*(e.shiftKey?1:15));
 else if((lower==='b'||lower==='n')&&item)adjustSelected('roll',(lower==='n'?1:-1)*(e.shiftKey?1:15));
 else if((key==='['||key===']')&&activeItems.length){
   const count=activeItems.length,index=el('pick').selectedIndex;
   sync(((index<0?(key===']'?-1:0):index)+(key===']'?1:-1)+count)%count);
 }
 else if(/^[1-4]$/.test(key)&&!onSlider)showView(Number(key)-1);
 else if(key==='0'&&!onSlider)resetView();
 else if((key==='+'||key==='=')&&!onSlider)scale(1.15);
 else if((key==='-'||key==='_')&&!onSlider)scale(.87);
 else if(key==='?')toggleShortcuts();
 else handled=false;
 if(handled){e.preventDefault();hideHint()}
});
document.addEventListener('keyup',e=>{if(e.key===' ')spaceHeld=false});
window.addEventListener('blur',()=>{spaceHeld=false});
new ResizeObserver(schedule).observe(canvas);if(!isOfficial)updateBaseSize();sync();
