'use strict';
/* =====================================================================
   NetWiz v5 — Giai đoạn 6: Phòng mô hình 3D học tập (lõi)
   - Three.js (r147, bản UMD vendored trong js/vendor/three) chỉ được nạp khi
     người dùng mở trang "Mô hình 3D" (lazy loading).
   - Mỗi tab chỉ giữ MỘT cảnh 3D; chuyển tab/rời trang sẽ giải phóng toàn bộ
     geometry, material, texture, renderer và vòng lặp vẽ.
   - Có phương án 2D khi trình duyệt không hỗ trợ WebGL.
   - Đây là mô hình minh họa giáo dục, không phải mô phỏng gói tin thật.
   ===================================================================== */
const V3={tabs:{},order:[],cur:null,state:{tab:'devices'}};
V3.register=(id,label,mount)=>{V3.tabs[id]={label,mount};if(!V3.order.includes(id))V3.order.push(id)};
V3.reduced=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
V3.webgl=()=>{try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'))}catch(e){return false}};
V3._lib=null;
V3.load=function(){
  if(V3._lib)return V3._lib;
  const files=['three.min.js','OrbitControls.js','CSS2DRenderer.js'].map(f=>'js/vendor/three/'+f);
  V3._lib=files.reduce((p,src)=>p.then(()=>new Promise((res,rej)=>{
    const s=document.createElement('script');s.src=src;s.onload=res;
    s.onerror=()=>rej(new Error('Không tải được thư viện 3D ('+src.split('/').pop()+').'));document.head.appendChild(s);
  })),Promise.resolve());
  V3._lib.catch(()=>{V3._lib=null});
  return V3._lib;
};
V3.dispose=function(){if(V3.cur){try{V3.cur()}catch(e){console.warn(e)}V3.cur=null}};
window.addEventListener('hashchange',()=>V3.dispose());

/* ---------------- Sân khấu 3D dùng chung ---------------- */
function V3Stage(host,opts={}){
  const THREE=window.THREE;
  let w=host.clientWidth||640,h=host.clientHeight||440;
  // Thử lần lượt các cấu hình từ đầy đủ đến tối giản; chỉ ném lỗi khi cả ba đều thất bại.
  let renderer=null,rendererErr=null;
  for(const cfg of [{antialias:true,alpha:true,powerPreference:'low-power'},{antialias:false,alpha:true},{antialias:false,alpha:true,failIfMajorPerformanceCaveat:false,precision:'mediump'}]){
    try{renderer=new THREE.WebGLRenderer(cfg);if(renderer&&renderer.getContext())break;renderer=null}catch(e){rendererErr=e;renderer=null}
  }
  if(!renderer)throw new Error('Không tạo được WebGL context'+(rendererErr&&rendererErr.message?': '+rendererErr.message:'.'));
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setSize(w,h);renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.setClearColor(0x000000,0);
  renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;background:transparent;pointer-events:auto;touch-action:none;outline:none;';
  renderer.domElement.setAttribute('role','img');
  renderer.domElement.setAttribute('aria-label',opts.label||'Mô hình 3D tương tác. Kéo để xoay, cuộn để phóng to.');
  renderer.domElement.tabIndex=0;
  host.appendChild(renderer.domElement);
  const lr=new THREE.CSS2DRenderer();lr.setSize(w,h);lr.domElement.className='v3-labels';
  lr.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;overflow:hidden;background:transparent;border:0;box-shadow:none;pointer-events:none;';
  host.appendChild(lr.domElement);
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(opts.fov||42,w/h,.1,300);
  const home=opts.camera||{pos:[6,4.2,8],target:[0,0,0]};
  camera.position.set(...home.pos);
  const controls=new THREE.OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.dampingFactor=.08;controls.minDistance=opts.minD||3;controls.maxDistance=opts.maxD||22;
  controls.enablePan=!!opts.pan;controls.zoomSpeed=1.15;
  controls.minPolarAngle=opts.minPolar??.18;controls.maxPolarAngle=opts.maxPolar??Math.PI*0.495;
  if(opts.azimuth){controls.minAzimuthAngle=-opts.azimuth;controls.maxAzimuthAngle=opts.azimuth}
  controls.target.set(...home.target);controls.update();
  scene.add(new THREE.HemisphereLight(0xffffff,0x8a9bc2,.95));
  const key=new THREE.DirectionalLight(0xffffff,.95);key.position.set(5,9,7);scene.add(key);
  const fill=new THREE.DirectionalLight(0x9db8ff,.4);fill.position.set(-7,3,-5);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xffffff,.25);rim.position.set(0,2,-9);scene.add(rim);
  // bóng tiếp xúc mềm dưới sàn
  const cv=document.createElement('canvas');cv.width=cv.height=128;const cx=cv.getContext('2d');
  const gr=cx.createRadialGradient(64,64,4,64,64,62);gr.addColorStop(0,'rgba(10,20,50,.38)');gr.addColorStop(1,'rgba(10,20,50,0)');cx.fillStyle=gr;cx.fillRect(0,0,128,128);
  const shadowTex=new THREE.CanvasTexture(cv);
  const ground=new THREE.Mesh(new THREE.CircleGeometry(opts.ground||7,48),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false}));
  ground.rotation.x=-Math.PI/2;ground.position.y=opts.groundY??-.5;ground.renderOrder=-1;scene.add(ground);
  if(opts.grid!==false){const g=new THREE.GridHelper((opts.ground||7)*2,20,0x6b86c9,0x9db0dd);g.position.y=(opts.groundY??-.5)+.002;g.material.transparent=true;g.material.opacity=.22;scene.add(g)}
  const clock=new THREE.Clock();let raf=0,alive=true,visible=true;
  const st={THREE,renderer,scene,camera,controls,host,ground,onFrame:null,labelsLayer:lr.domElement,autoRotate:false,
    setLabels(on){lr.domElement.style.display=on?'':'none'},
    resetView(){camera.position.set(...home.pos);controls.target.set(...home.target);controls.update()},
    setView(pos,target){st._tween={from:camera.position.clone(),to:new THREE.Vector3(...pos),tf:controls.target.clone(),tt:new THREE.Vector3(...(target||home.target)),t:0}},
    pick(ev,roots){
      const r=renderer.domElement.getBoundingClientRect();
      const v=new THREE.Vector2(((ev.clientX-r.left)/r.width)*2-1,-((ev.clientY-r.top)/r.height)*2+1);
      const rc=new THREE.Raycaster();rc.setFromCamera(v,camera);
      const hit=rc.intersectObjects(roots,true).find(i=>i.object.visible);
      if(!hit)return null;let o=hit.object;while(o&&!(o.userData&&o.userData.part))o=o.parent;return o||null;
    },
    dispose(){
      alive=false;cancelAnimationFrame(raf);ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',vis);
      controls.dispose();
      scene.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});
      shadowTex.dispose();renderer.dispose();try{renderer.forceContextLoss()}catch(e){}
      renderer.domElement.remove();lr.domElement.remove();if(host._nwStage===st)host._nwStage=null;
    }
  };
  const tick=()=>{
    if(!alive)return;raf=requestAnimationFrame(tick);
    if(!visible||document.hidden)return;
    const dt=Math.min(clock.getDelta(),.05);
    if(st._tween){const t=st._tween;t.t=Math.min(1,t.t+dt*2.2);const k=t.t*t.t*(3-2*t.t);camera.position.lerpVectors(t.from,t.to,k);controls.target.lerpVectors(t.tf,t.tt,k);if(t.t>=1)st._tween=null}
    controls.autoRotate=st.autoRotate&&!V3.reduced();controls.autoRotateSpeed=1.1;
    controls.update();
    if(st.onFrame)st.onFrame(dt,clock.elapsedTime);
    renderer.render(scene,camera);lr.render(scene,camera);
  };
  const resize=()=>{const nw=host.clientWidth,nh=host.clientHeight;if(!nw||!nh||(nw===w&&nh===h))return;w=nw;h=nh;renderer.setSize(w,h);lr.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()};
  host._nwStage=st; /* để viewer-tools.js zoom/đặt lại góc nhìn/chụp PNG */
  const ro=new ResizeObserver(resize);ro.observe(host);
  const io=new IntersectionObserver(es=>{visible=es[0].isIntersecting});io.observe(host);
  const vis=()=>{};document.addEventListener('visibilitychange',vis);
  tick();
  return st;
}
V3.Stage=V3Stage;

/* ---------------- Hàm dựng hình dùng chung ---------------- */
V3.C={chassis:0x3a4763,silver:0xc9d1dc,dark:0x151a25,graphite:0x232a39,blue:0x2563eb,green:0x22c55e,amber:0xf59e0b,red:0xef4444,gold:0xd4af37,white:0xf4f7fb,orange:0xf97316,violet:0x8b5cf6,pcb:0x0f7b4a,cyan:0x06b6d4};
V3.mat=(c,m=.35,r=.5,extra={})=>new THREE.MeshStandardMaterial({color:c,metalness:m,roughness:r,...extra});
V3.led=c=>new THREE.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:1.5,roughness:.4});
V3.box=(w,h,d,mat,x=0,y=0,z=0)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);return m};
V3.cyl=(rt,rb,h,mat,seg=24)=>new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),mat);
V3.rbox=(w,h,d,r,mat)=>{
  const s=new THREE.Shape(),x=-w/2,y=-d/2;
  s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+d-r);s.quadraticCurveTo(x+w,y+d,x+w-r,y+d);
  s.lineTo(x+r,y+d);s.quadraticCurveTo(x,y+d,x,y+d-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
  const bv=Math.min(.035,h/4);
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.01,h-2*bv),bevelEnabled:true,bevelSize:bv,bevelThickness:bv,bevelSegments:2,curveSegments:5});
  g.rotateX(-Math.PI/2);g.translate(0,-(h-2*bv)/2,0);
  return new THREE.Mesh(g,mat);
};
V3.part=(id,...kids)=>{const g=new THREE.Group();g.userData.part=id;kids.forEach(k=>g.add(k));return g};
V3.pin=(text,pos,onClick,title)=>{
  const el=document.createElement('button');el.className='v3-pin';el.textContent=text;el.type='button';el.title=title||'';el.setAttribute('aria-label',title||('Chú thích '+text));
  el.addEventListener('click',e=>{e.stopPropagation();onClick()});
  const o=new THREE.CSS2DObject(el);o.position.copy(pos);return o;
};
V3.setEmissive=(obj,hex,k)=>obj.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive&&!o.userData.led){if(o.userData._e===undefined)o.userData._e=o.material.emissive.getHex();o.material.emissive.setHex(k?hex:o.userData._e);o.material.emissiveIntensity=k?.55:(o.userData._ei??1)}});
V3.dropLabels=root=>root.traverse(o=>{if(o.isCSS2DObject&&o.element&&o.element.parentNode)o.element.parentNode.removeChild(o.element)});
V3.nodeSupport=()=>V3.webgl();

/* ---------------- Trang "Mô hình 3D" ---------------- */
const V3_TAB_ORDER=['devices','topology','osi','encap','flow'];
function v3Shell(s,param){
  const [tab,sub]=String(param||'').split('.');
  if(tab&&V3.tabs[tab])V3.state.tab=tab;
  V3.state.sub=sub||'';
  return `<div class="page-head"><div><h2>Mô hình 3D học tập</h2><p>Quan sát, xoay và tương tác với thiết bị mạng, topology, mô hình OSI/TCP-IP và luồng dữ liệu. Đây là hình minh họa giáo dục, không phải thiết bị hay gói tin thực.</p></div></div>
  <div class="tabs v3-tabs" role="tablist">${V3_TAB_ORDER.filter(t=>V3.tabs[t]).map(t=>`<button class="tab ${V3.state.tab===t?'active':''}" role="tab" aria-selected="${V3.state.tab===t}" data-v3tab="${t}">${V3.tabs[t].label}</button>`).join('')}</div>
  <div id="v3-body" class="v3-body"></div>`;
}
async function v3Bind(s){
  V3.dispose();
  $$('[data-v3tab]').forEach(b=>b.onclick=()=>{V3.state.tab=b.dataset.v3tab;V3.state.sub='';history.replaceState(null,'','#/'+parseHash().name+'/'+V3.state.tab);v3Mount()});
  await v3Mount();
}
async function v3Mount(){
  V3.dispose();
  $$('[data-v3tab]').forEach(b=>{const on=b.dataset.v3tab===V3.state.tab;b.classList.toggle('active',on);b.setAttribute('aria-selected',on)});
  const host=$('#v3-body');if(!host)return;
  const tab=V3.tabs[V3.state.tab];
  host.innerHTML=`<div class="card v3-loading"><div class="skel skel-block" style="height:360px"></div></div>`;
  const myTab=V3.state.tab;
  try{
    const cleanup=await tab.mount(host,{sub:V3.state.sub,session:getSession()});
    if(V3.state.tab!==myTab||!$('#v3-body')){if(cleanup)cleanup();return}
    V3.cur=cleanup||null;
  }catch(e){
    host.innerHTML=`<div class="card">${emptyHtml('Không tải được mô hình 3D',e.message||'Lỗi không xác định')}<div style="text-align:center"><button class="btn btn-primary" id="v3-retry">${icon('refresh')} Thử lại</button></div></div>`;
    const r=$('#v3-retry');if(r)r.onclick=()=>v3Mount();
  }
}
VIEWS.models3d=async(param,s)=>v3Shell(s,param);BINDS.models3d=async(param,s)=>v3Bind(s);
VIEWS.tmodels3d=async(param,s)=>v3Shell(s,param);BINDS.tmodels3d=async(param,s)=>v3Bind(s);
ROUTES.models3d={roles:['student'],label:'Mô hình 3D',icon:'network',title:'Mô hình 3D học tập'};
ROUTES.tmodels3d={roles:['teacher'],label:'Mô hình 3D',icon:'network',title:'Mô hình 3D học tập'};
(function(){
  const keys=Object.keys(ROUTES);
  const move=(k,after)=>{keys.splice(keys.indexOf(k),1);keys.splice(keys.indexOf(after)+1,0,k)};
  move('models3d','lab');move('tmodels3d','tlessons');
  const copy={...ROUTES};keys.forEach(k=>delete ROUTES[k]);keys.forEach(k=>{ROUTES[k]=copy[k]});
})();
/* Liên kết từ bài học tới mô hình 3D phù hợp */
const V3_LESSON_LINKS={
  l1:[['osi','Xem các tầng OSI/TCP-IP dạng 3D tách lớp'],['encap','Quan sát quá trình đóng gói dữ liệu'],['devices','Khám phá thiết bị mạng']],
  l2:[['topology','So sánh các topology mạng bằng 3D'],['flow','Theo dõi gói tin đi qua switch và router']],
  l3:[['devices.router','Xem cấu tạo router'],['flow','Theo dõi đường đi của gói tin']],
  l4:[['encap','Xem phần header TCP trong quá trình đóng gói']],
  l5:[['flow','Theo dõi luồng truy cập từ máy khách tới máy chủ'],['devices.server','Xem cấu tạo máy chủ']]
};
const _v3Lesson=VIEWS.lesson;
VIEWS.lesson=async(param,s)=>{
  const html=await _v3Lesson(param,s);const L=V3_LESSON_LINKS[param];
  if(!L)return html;
  return html+`<div class="card mt v3-lesson"><div class="card-title">${icon('network')} Khám phá mô hình 3D liên quan</div><div class="dl-list">${L.map(([t,txt])=>`<a class="dl-item" href="#/models3d/${t}" style="text-decoration:none;color:inherit"><div class="grow"><b>${txt}</b><span>Mô hình tương tác 3D</span></div>${icon('arrowR')}</a>`).join('')}</div></div>`;
};
