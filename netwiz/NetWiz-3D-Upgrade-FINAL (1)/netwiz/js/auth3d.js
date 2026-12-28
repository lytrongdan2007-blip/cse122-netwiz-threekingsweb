'use strict';
/* =====================================================================
   NetWiz — Trang đăng nhập: địa cầu mạng hologram 3D (nâng cấp 2026-12-23)
   ---------------------------------------------------------------------
   Vì sao bản cũ mờ trên nền sáng (đã chẩn đoán, sửa tận gốc):
   1. CSS .login-3d-canvas{opacity:.48} (mobile .3) làm mờ toàn canvas.
   2. Vật liệu cầu trong suốt opacity .15, lưới .28, đường nối .20,
      màu xanh nhạt (#60a5fa/#93c5fd) — chồng hai lớp mờ trên nền trắng
      thì hiệu dụng chỉ còn ~7–20% độ đậm.
   3. Cầu rỗng (không có lục địa/đại dương) nên không có tương phản.
   Bản mới: canvas opacity 1 (login.css ghi đè), đại dương shader xanh
   navy sâu đục hoàn toàn, lục địa chấm cyan sáng, cung kết nối + gói
   tin, vòng quỹ đạo + thiết bị, thẻ thiết bị nổi, bóng đổ mềm.
   Three.js r147 vendored, nạp lười qua V3.load() như trước; không thêm
   thư viện. WebGL/Three lỗi → hiện địa cầu SVG tĩnh (fallback), form
   đăng nhập không bao giờ bị ảnh hưởng. Tôn trọng prefers-reduced-motion
   (địa cầu đứng yên), dừng vẽ khi ẩn tab / rời trang đăng nhập.
   ===================================================================== */
const NWAuth3D={running:false,renderer:null,raf:0,observer:null,resize:null,root:null,
  scene:null,camera:null,group:null,mouse:{x:0,y:0},wanted:{x:0,y:0},token:0,
  base:{x:0,y:0},reduced:false};
NWAuth3D.visible=()=>{const el=document.getElementById('login-screen');
  return !!el&&getComputedStyle(el).display!=='none'};
NWAuth3D.reducedMotion=()=>(typeof V3!=='undefined'&&V3.reduced)?V3.reduced():
  !!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- Bố cục Mẫu 2 "Địa cầu nổi bật" (Lê chọn 2026-12-23) ----------
   Thương hiệu ở trên cột trái, khẩu hiệu ở dưới, địa cầu lớn ở giữa;
   form phẳng cột phải. Chỉ sắp xếp lại trình bày bằng JS để không sửa
   index.html/logic auth; idempotent, chỉ chạy một lần. */
NWAuth3D.decorateHero=function(){
  const hero=document.querySelector('.login-hero');
  if(hero&&!hero.querySelector('.lg-brand')){
    const logo=hero.querySelector('.login-logo'),h1=hero.querySelector('h1');
    const brand=document.createElement('div');brand.className='lg-brand';
    const texts=document.createElement('div');
    if(h1)texts.appendChild(h1);
    const sub=document.createElement('div');sub.className='lg-brand-sub';
    sub.textContent='Học Mạng máy tính';texts.appendChild(sub);
    if(logo)brand.appendChild(logo);
    brand.appendChild(texts);
    hero.insertBefore(brand,hero.firstChild);
    const slogan=document.createElement('div');slogan.className='lg-slogan';
    slogan.innerHTML='<h2>Kết nối tri thức, trực quan từng gói tin 1234</h2>'
      +'<p>Bài giảng OSI/TCP-IP, lab tô pô và mô phỏng mạng trong một nền tảng.</p>';
    hero.appendChild(slogan);
    const hint=document.createElement('div');hint.className='lg-globe-hint';
    hint.innerHTML='<span>Kéo để xoay · Cuộn để phóng to · Bấm điểm sáng để khám phá</span>'
      +'<button type="button" class="lg-tour-btn">Gửi gói tin vòng quanh thế giới</button>';
    hero.insertBefore(hint,slogan);
    const fact=document.createElement('div');fact.className='lg-fact';fact.hidden=true;
    fact.innerHTML='<button type="button" class="lg-fact-close" aria-label="Đóng">×</button>'
      +'<div class="lg-fact-title"></div><p class="lg-fact-text"></p>';
    hero.appendChild(fact);
    fact.querySelector('.lg-fact-close').addEventListener('click',()=>{fact.hidden=true;});
  }
  /* Lời chào theo giờ Việt Nam ở đầu form, tinh tế */
  const card=document.querySelector('.login-form-card');
  if(card&&!card.querySelector('.lg-greeting')){
    let hour=12;
    try{hour=parseInt(new Intl.DateTimeFormat('vi-VN',{hour:'numeric',hour12:false,
      timeZone:'Asia/Ho_Chi_Minh'}).format(new Date()),10)%24;}catch(e){}
    const greet=hour<11?'Chào buổi sáng':hour<14?'Chào buổi trưa':hour<18?'Chào buổi chiều':'Chào buổi tối';
    const g=document.createElement('div');g.className='lg-greeting';
    g.textContent=greet+'! Sẵn sàng học mạng chưa?';
    card.insertBefore(g,card.firstChild);
  }
  /* Gợi ý tài khoản demo rút thành một dòng như mẫu 2 (email chi tiết
     vẫn còn ở chip tài khoản demo bấm đăng nhập nhanh bên dưới). */
  const hint=document.querySelector('.demo-hint');
  if(hint&&!hint.dataset.compact){
    hint.dataset.compact='1';
    hint.innerHTML='<b>Tài khoản demo</b> — mật khẩu chung <span class="mono">123456</span>';
  }
};

/* ---------- Fallback SVG tĩnh khi không có WebGL / Three lỗi ---------- */
NWAuth3D.fallbackSVG=function(){
  const host=document.querySelector('.login-bg');if(!host||host.querySelector('.lg-fallback'))return;
  const el=document.createElement('div');el.className='lg-fallback';el.setAttribute('aria-hidden','true');
  el.innerHTML=
  '<svg viewBox="0 0 400 400" role="img" aria-label="Địa cầu mạng">'
  +'<defs><radialGradient id="lg-ocean" cx="38%" cy="32%" r="80%">'
  +'<stop offset="0%" stop-color="#1D6FE0"/><stop offset="55%" stop-color="#0B3D91"/>'
  +'<stop offset="100%" stop-color="#071F52"/></radialGradient></defs>'
  +'<circle cx="200" cy="200" r="150" fill="url(#lg-ocean)"/>'
  +'<g fill="none" stroke="#67E8F9" stroke-width="1.4" opacity=".55">'
  +'<ellipse cx="200" cy="200" rx="150" ry="52"/><ellipse cx="200" cy="200" rx="150" ry="104"/>'
  +'<ellipse cx="200" cy="200" rx="52" ry="150"/><ellipse cx="200" cy="200" rx="104" ry="150"/>'
  +'<line x1="50" y1="200" x2="350" y2="200"/></g>'
  +'<g fill="#22D3EE">'
  +'<circle cx="150" cy="150" r="4"/><circle cx="205" cy="120" r="3.4"/><circle cx="255" cy="165" r="4"/>'
  +'<circle cx="180" cy="225" r="3.4"/><circle cx="240" cy="250" r="4"/><circle cx="130" cy="250" r="3"/>'
  +'<circle cx="285" cy="220" r="3"/><circle cx="215" cy="290" r="3.4"/></g>'
  +'<g fill="none" stroke="#38BDF8" stroke-width="2" opacity=".9">'
  +'<path d="M150 150 Q205 95 255 165"/><path d="M180 225 Q215 180 240 250"/>'
  +'<path d="M130 250 Q205 300 285 220"/></g>'
  +'<circle cx="200" cy="200" r="150" fill="none" stroke="#22D3EE" stroke-width="2.5"/>'
  +'<ellipse cx="200" cy="200" rx="188" ry="62" fill="none" stroke="#14213D" stroke-width="2" opacity=".8" transform="rotate(-18 200 200)"/>'
  +'<ellipse cx="200" cy="200" rx="205" ry="74" fill="none" stroke="#06B6D4" stroke-width="1.6" opacity=".8" transform="rotate(14 200 200)"/>'
  +'</svg>';
  host.appendChild(el);
};

/* ---------- Dữ liệu địa lý rút gọn (kinh độ, vĩ độ) cho lục địa chấm ---------- */
const LG_LAND=[
 /* Bắc Mỹ */[[-168,66],[-140,70],[-125,71],[-110,68],[-95,69],[-85,66],[-80,62],[-78,58],[-65,50],[-60,46],[-70,42],[-74,39],[-76,35],[-80,32],[-81,26],[-84,30],[-89,30],[-94,29],[-97,26],[-97,22],[-94,18],[-90,21],[-87,21],[-88,16],[-83,9],[-79,9],[-83,15],[-90,14],[-95,16],[-102,18],[-105,20],[-110,24],[-114,29],[-117,33],[-122,37],[-124,46],[-130,54],[-145,60],[-158,58],[-165,60]],
 /* Greenland */[[-45,60],[-30,68],[-22,70],[-25,76],[-40,80],[-55,76],[-58,68],[-52,61]],
 /* Nam Mỹ */[[-79,9],[-72,12],[-64,10],[-55,6],[-50,0],[-44,-3],[-35,-8],[-39,-15],[-40,-22],[-48,-26],[-52,-33],[-58,-39],[-65,-41],[-68,-47],[-69,-52],[-71,-54],[-74,-50],[-73,-44],[-73,-37],[-71,-30],[-70,-20],[-70,-18],[-75,-15],[-77,-12],[-80,-5],[-80,1],[-77,4],[-77,7]],
 /* Châu Phi */[[-6,35],[10,37],[11,34],[20,32],[30,31],[35,28],[38,22],[40,15],[43,12],[48,11],[51,12],[48,5],[42,-2],[40,-10],[39,-18],[36,-22],[33,-26],[28,-33],[20,-35],[17,-32],[15,-27],[12,-18],[13,-12],[9,-1],[9,4],[4,6],[-2,5],[-8,5],[-13,8],[-17,15],[-17,21],[-16,24],[-13,28],[-9,31]],
 /* Âu–Á */[[-9,37],[-9,43],[-2,44],[-5,48],[0,50],[5,53],[8,55],[10,57],[18,56],[21,59],[24,65],[28,71],[40,68],[55,68],[70,72],[85,73],[100,77],[115,73],[130,72],[145,72],[160,70],[175,66],[162,60],[156,51],[142,50],[140,40],[135,35],[129,33],[122,31],[120,25],[110,20],[108,15],[109,12],[104,8],[103,2],[100,6],[98,10],[95,16],[92,16],[89,22],[86,20],[80,13],[77,8],[72,20],[66,25],[61,25],[57,27],[52,26],[50,29],[48,30],[50,24],[55,24],[59,22],[55,17],[48,14],[43,12],[42,15],[38,21],[35,28],[36,36],[30,36],[27,37],[23,36],[19,40],[15,38],[16,40],[12,44],[8,44],[3,43],[0,39],[-2,37]],
 /* Anh */[[-5,50],[-3,53],[-5,56],[-3,58],[-1,57],[0,53],[1,51]],
 /* Nhật Bản */[[130,31],[133,34],[137,35],[140,36],[141,40],[142,44],[140,44],[139,38],[136,35],[132,33]],
 /* Sumatra */[[95,5],[100,0],[104,-3],[106,-6],[102,-4],[97,2]],
 /* Borneo */[[109,1],[113,4],[117,6],[119,1],[117,-3],[110,-3]],
 /* New Guinea */[[131,-1],[138,-2],[146,-6],[150,-9],[147,-9],[140,-8],[132,-4]],
 /* Úc */[[113,-22],[114,-28],[115,-34],[118,-35],[124,-33],[130,-32],[135,-35],[138,-36],[140,-38],[145,-38],[150,-37],[153,-27],[153,-22],[150,-20],[146,-19],[143,-15],[142,-11],[142,-14],[140,-18],[136,-15],[135,-12],[132,-11],[130,-13],[126,-14],[122,-17],[118,-20],[114,-21]],
 /* New Zealand */[[167,-45],[172,-41],[174,-37],[176,-38],[174,-41],[169,-46]]
];
function lgInLand(lon,lat){
  for(const poly of LG_LAND){let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
      if(((yi>lat)!==(yj>lat))&&(lon<(xj-xi)*(lat-yi)/(yj-yi)+xi))inside=!inside;}
    if(inside)return true;}
  return false;
}
/* Thành phố nút mạng (kinh độ, vĩ độ) + cặp cung kết nối */
const LG_CITIES={hanoi:[105.8,21],hcm:[106.7,10.8],singapore:[103.8,1.3],jakarta:[106.8,-6.2],
  beijing:[116.4,39.9],seoul:[127,37.5],tokyo:[139.7,35.7],delhi:[77.2,28.6],dubai:[55.3,25.2],
  moscow:[37.6,55.8],london:[-0.1,51.5],paris:[2.3,48.9],nyc:[-74,40.7],sf:[-122.4,37.8],
  saopaulo:[-46.6,-23.5],capetown:[18.4,-33.9],sydney:[151.2,-33.9],la:[-118.2,34]};
const LG_ARCS=[['hanoi','tokyo'],['hanoi','singapore'],['hcm','sydney'],['singapore','dubai'],
  ['delhi','london'],['london','nyc'],['sf','tokyo'],['beijing','seoul'],['jakarta','singapore'],
  ['dubai','london'],['nyc','saopaulo'],['capetown','dubai'],['hanoi','beijing'],['hcm','jakarta'],
  ['moscow','delhi'],['sf','nyc'],['paris','dubai'],['la','tokyo']];
const LG_CITY_LABELS={hanoi:'Hà Nội',hcm:'TP. Hồ Chí Minh',singapore:'Singapore',jakarta:'Jakarta',
  beijing:'Bắc Kinh',seoul:'Seoul',tokyo:'Tokyo',delhi:'Delhi',dubai:'Dubai',moscow:'Moskva',
  london:'London',paris:'Paris',nyc:'New York',sf:'San Francisco',saopaulo:'São Paulo',
  capetown:'Cape Town',sydney:'Sydney',la:'Los Angeles'};
const LG_CITY_FACTS={
  hanoi:'Từ Hà Nội, gói tin của bạn đi qua mạng cáp quang trong nước rồi nối ra các tuyến cáp biển quốc tế để tới máy chủ khắp thế giới.',
  hcm:'TP. Hồ Chí Minh là đầu mối giao thông mạng lớn: nhiều nhà cung cấp đặt điểm kết nối (PoP) tại đây để rút ngắn đường đi của gói tin.',
  singapore:'Singapore là trung tâm dữ liệu lớn của Đông Nam Á — rất nhiều máy chủ game và đám mây bạn dùng hằng ngày đặt tại đây.',
  jakarta:'Jakarta nối với thế giới qua các tuyến cáp quang biển dưới đáy biển Java. Đứt cáp biển là lý do mạng quốc tế có lúc chậm bất thường.',
  beijing:'Bắc Kinh là nút mạng lớn của châu Á. Gói tin qua đây thường đi theo các tuyến cáp đất liền xuyên lục địa.',
  seoul:'Hàn Quốc có tốc độ Internet thuộc nhóm nhanh nhất thế giới nhờ mạng cáp quang tới tận nhà (FTTH) phủ rộng.',
  tokyo:'Độ trễ từ Việt Nam tới Tokyo thường chỉ vài chục mili-giây — nhanh hơn một cái chớp mắt, nhờ cáp quang biển truyền gần tốc độ ánh sáng.',
  delhi:'Ấn Độ là nơi nhiều tuyến cáp biển châu Âu–châu Á đi qua. Một gói tin từ Việt Nam sang châu Âu có thể ghé qua khu vực này.',
  dubai:'Dubai nằm trên ngã tư cáp biển nối châu Á với châu Âu và châu Phi, nên là điểm trung chuyển dữ liệu quan trọng.',
  moscow:'Các tuyến cáp đất liền xuyên Á–Âu giúp gói tin đi đường bộ qua lục địa thay vì vòng dưới đáy biển.',
  london:'London là một trong những điểm trao đổi Internet (IXP) lớn nhất thế giới, nơi hàng trăm mạng gặp nhau để trao đổi lưu lượng.',
  paris:'Paris là đầu mối của nhiều tuyến cáp xuyên Đại Tây Dương nối châu Âu với Bắc Mỹ.',
  nyc:'New York là cửa ngõ của các tuyến cáp xuyên Đại Tây Dương — gói tin từ châu Âu sang Mỹ thường cập bến quanh khu vực này.',
  sf:'San Francisco và thung lũng Silicon là nhà của nhiều máy chủ đám mây; DNS giúp bạn tìm đúng địa chỉ IP của chúng chỉ bằng tên miền.',
  saopaulo:'São Paulo là trung tâm Internet lớn nhất Nam Mỹ, nơi tập trung nhiều điểm trao đổi lưu lượng của khu vực.',
  capetown:'Cape Town là điểm cập bến của các tuyến cáp biển chạy dọc bờ biển châu Phi.',
  sydney:'Cáp quang biển nối Úc với châu Á phải đi hàng nghìn ki-lô-mét dưới đáy biển, nên độ trễ tới Sydney luôn cao hơn tới Singapore.',
  la:'Los Angeles là điểm cập bến của nhiều tuyến cáp xuyên Thái Bình Dương nối châu Á với Bắc Mỹ.'};
const LG_R=2.1; /* bán kính địa cầu (đơn vị thế giới) */
function lgVec(THREE,lon,lat,r){
  const phi=lat*Math.PI/180,lam=lon*Math.PI/180;
  return new THREE.Vector3(r*Math.cos(phi)*Math.sin(lam),r*Math.sin(phi),r*Math.cos(phi)*Math.cos(lam));
}
function lgGlowTexture(THREE,inner,outer){
  const c=document.createElement('canvas');c.width=c.height=128;
  const x=c.getContext('2d'),g=x.createRadialGradient(64,64,2,64,64,62);
  g.addColorStop(0,inner);g.addColorStop(1,outer);x.fillStyle=g;x.fillRect(0,0,128,128);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;
}
/* Thẻ thiết bị nổi: vẽ bằng canvas 2D (sắc nét, không cần ảnh ngoài) */
function lgChipTexture(THREE,kind,label,sub){
  const c=document.createElement('canvas');c.width=340;c.height=112;
  const x=c.getContext('2d');
  const rr=(a,b,w,h,r)=>{x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);
    x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
  x.shadowColor='rgba(20,51,110,.28)';x.shadowBlur=16;x.shadowOffsetY=6;
  rr(6,6,328,100,26);x.fillStyle='rgba(255,255,255,.97)';x.fill();
  x.shadowColor='transparent';x.lineWidth=2;x.strokeStyle='#C7D8F5';x.stroke();
  const grad=x.createLinearGradient(24,24,88,88);
  grad.addColorStop(0,'#2F6BFF');grad.addColorStop(1,'#06B6D4');
  rr(24,24,64,64,18);x.fillStyle=grad;x.fill();
  x.strokeStyle='#FFFFFF';x.fillStyle='#FFFFFF';x.lineWidth=4.4;x.lineCap='round';x.lineJoin='round';
  if(kind==='router'){x.beginPath();x.moveTo(42,44);x.lineTo(36,28);x.moveTo(70,44);x.lineTo(76,28);x.stroke();
    rr(34,50,44,24,6);x.stroke();x.beginPath();x.arc(46,62,3,0,7);x.arc(60,62,3,0,7);x.fill();}
  else if(kind==='wifi'){for(const r of[26,17,8]){x.beginPath();x.arc(56,72,r,Math.PI*1.22,Math.PI*1.78);x.stroke();}
    x.beginPath();x.arc(56,74,3.6,0,7);x.fill();}
  else if(kind==='server'){rr(38,30,36,20,5);x.stroke();rr(38,56,36,20,5);x.stroke();
    x.beginPath();x.arc(47,40,3,0,7);x.arc(47,66,3,0,7);x.fill();}
  else{x.beginPath();x.moveTo(56,28);x.lineTo(76,36);x.lineTo(76,56);x.quadraticCurveTo(76,76,56,86);
    x.quadraticCurveTo(36,76,36,56);x.lineTo(36,36);x.closePath();x.stroke();
    x.beginPath();x.moveTo(47,57);x.lineTo(54,64);x.lineTo(66,48);x.stroke();}
  x.fillStyle='#14213D';x.font='800 31px Inter,system-ui,sans-serif';x.textBaseline='alphabetic';
  x.fillText(label,106,56);
  x.fillStyle='#5B6B8C';x.font='600 21px Inter,system-ui,sans-serif';x.fillText(sub,106,84);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;
}
/* Thiết bị nhỏ trên vòng quỹ đạo (hộp + panel + ăng-ten + đèn LED) */
function lgDevice(THREE,ledColor){
  const g=new THREE.Group();
  const body=new THREE.Mesh(new THREE.BoxGeometry(.2,.13,.16),
    new THREE.MeshStandardMaterial({color:0xffffff,roughness:.35,metalness:.15}));
  g.add(body);
  const panel=new THREE.Mesh(new THREE.BoxGeometry(.2,.035,.16),
    new THREE.MeshStandardMaterial({color:0x14213D,roughness:.4,metalness:.3}));
  panel.position.y=.082;g.add(panel);
  const ant=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.2,6),
    new THREE.MeshBasicMaterial({color:0x31497C}));
  ant.position.set(.06,.18,0);ant.rotation.z=-.25;g.add(ant);
  const led=new THREE.Mesh(new THREE.SphereGeometry(.028,10,10),
    new THREE.MeshBasicMaterial({color:ledColor}));
  led.position.set(.085,.2,0);g.add(led);g.userData.led=led;
  return g;
}

NWAuth3D.mount=async function(){
  if(this.running||!this.visible())return;
  this.running=true;const token=++this.token;
  this.decorateHero();this.fallbackSVG();
  if(typeof V3==='undefined'||!V3.webgl()){this.running=false;return}
  try{await V3.load()}catch(e){this.running=false;return}
  if(token!==this.token||!this.visible()||!window.THREE){this.running=false;return}
  const THREE=window.THREE,host=document.querySelector('.login-bg');
  if(!host){this.running=false;return}
  const canvas=document.createElement('canvas');canvas.className='login-3d-canvas';
  canvas.setAttribute('aria-hidden','true');host.appendChild(canvas);this.root=host;
  let renderer;
  try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})}
  catch(e){canvas.remove();this.running=false;return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.outputEncoding=THREE.sRGBEncoding;
  renderer.setClearColor(0x000000,0);this.renderer=renderer;
  const scene=new THREE.Scene();
  const camera=new THREE.PerspectiveCamera(38,1,.1,100);camera.position.set(0,0,12);
  this.scene=scene;this.camera=camera;this.reduced=this.reducedMotion();
  scene.add(new THREE.HemisphereLight(0xffffff,0x9db8e8,1.05));
  const key=new THREE.DirectionalLight(0xffffff,.9);key.position.set(4,6,8);scene.add(key);

  const group=new THREE.Group();scene.add(group);this.group=group;
  /* Hào quang nền + bóng đổ mềm dưới địa cầu */
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({
    map:lgGlowTexture(THREE,'rgba(56,189,248,.32)','rgba(56,189,248,0)'),
    transparent:true,depthWrite:false}));
  halo.scale.set(8.4,8.4,1);halo.position.z=-1.6;group.add(halo);
  const shadow=new THREE.Sprite(new THREE.SpriteMaterial({
    map:lgGlowTexture(THREE,'rgba(10,32,80,.42)','rgba(10,32,80,0)'),
    transparent:true,depthWrite:false}));
  shadow.scale.set(5.4,1.25,1);shadow.position.set(0,-2.78,-.4);group.add(shadow);

  /* Địa cầu quay: đại dương shader + lục địa chấm + lưới + cung + nút */
  const earth=new THREE.Group();earth.quaternion.setFromEuler(new THREE.Euler(0,0,.16));
  group.add(earth);this.earth=earth;
  const earthHome=earth.quaternion.clone();
  const spin=new THREE.Group();spin.rotation.y=-1.82; /* hướng châu Á–Việt Nam về phía người xem */
  earth.add(spin);this.spin=spin;
  const ocean=new THREE.Mesh(new THREE.SphereGeometry(LG_R,64,48),new THREE.ShaderMaterial({
    uniforms:{},
    vertexShader:'varying vec3 vN;varying vec3 vW;void main(){vN=normalize(mat3(modelMatrix)*normal);'
      +'vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'varying vec3 vN;varying vec3 vW;void main(){'
      +'vec3 N=normalize(vN);vec3 V=normalize(cameraPosition-vW);'
      +'float fres=pow(1.0-max(dot(N,V),0.0),2.4);'
      +'vec3 deep=vec3(0.006,0.045,0.19);vec3 mid=vec3(0.008,0.13,0.40);vec3 top=vec3(0.02,0.27,0.60);'
      +'vec3 col=mix(deep,mid,smoothstep(-1.0,0.25,N.y));col=mix(col,top,smoothstep(0.25,1.0,N.y)*0.75);'
      +'vec3 L=normalize(vec3(-0.45,0.65,0.75));'
      +'col+=vec3(0.55,0.85,1.0)*pow(max(dot(reflect(-L,N),V),0.0),60.0)*0.34;'
      +'col+=vec3(0.04,0.55,0.85)*fres*0.85;'
      +'gl_FragColor=vec4(col,1.0);}'
  }));
  spin.add(ocean);
  /* Khí quyển: viền cyan sáng quanh mép cầu */
  const atmo=new THREE.Mesh(new THREE.SphereGeometry(LG_R*1.09,64,48),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.BackSide,
    vertexShader:'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);'
      +'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'varying vec3 vN;void main(){'
      +'float i=pow(max(0.72-dot(vN,vec3(0.0,0.0,1.0)),0.0),3.2);'
      +'gl_FragColor=vec4(vec3(0.05,0.65,0.95),1.0)*i*1.05;}'
  }));
  earth.add(atmo);
  /* Lục địa: chấm cyan trên mặt cầu (fibonacci + mặt nạ lục địa) */
  const dotPos=[],dotCol=[],haloPos=[];
  const cA=new THREE.Color(0x22d3ee),cB=new THREE.Color(0x7dd3fc),cC=new THREE.Color(0xe0fbff),tmpC=new THREE.Color();
  const N=17000,golden=Math.PI*(3-Math.sqrt(5));
  for(let i=0;i<N;i++){
    const y=1-(i/(N-1))*2,r=Math.sqrt(Math.max(0,1-y*y)),a=golden*i;
    const lat=Math.asin(y)*180/Math.PI;
    let lon=Math.atan2(Math.cos(a)*r,Math.sin(a)*r)*180/Math.PI;
    if(!lgInLand(lon,lat))continue;
    const p=lgVec(THREE,lon,lat,LG_R*1.006);
    dotPos.push(p.x,p.y,p.z);
    const t=Math.abs(Math.sin(i*12.9898)*43758.5453)%1;
    tmpC.copy(cA).lerp(t>.86?cC:cB,t*.75);dotCol.push(tmpC.r,tmpC.g,tmpC.b);
    if(i%9===0)haloPos.push(p.x,p.y,p.z);
  }
  const dotTex=lgGlowTexture(THREE,'rgba(255,255,255,1)','rgba(255,255,255,0)');
  const mkPoints=(pos,colors,size,opacity)=>{
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    if(colors)geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    return new THREE.Points(geo,new THREE.PointsMaterial({size,map:dotTex,transparent:true,
      opacity,vertexColors:!!colors,color:0x38bdf8,depthWrite:false,sizeAttenuation:true}));
  };
  spin.add(mkPoints(haloPos,null,.16,.42));
  spin.add(mkPoints(dotPos,dotCol,.07,1));
  /* Lưới kinh–vĩ */
  const grat=[];
  for(let lat=-60;lat<=60;lat+=20)for(let lon=-180;lon<180;lon+=4){
    const a=lgVec(THREE,lon,lat,LG_R*1.003),b=lgVec(THREE,lon+4,lat,LG_R*1.003);
    grat.push(a.x,a.y,a.z,b.x,b.y,b.z);}
  for(let lon=-180;lon<180;lon+=20)for(let lat=-84;lat<84;lat+=4){
    const a=lgVec(THREE,lon,lat,LG_R*1.003),b=lgVec(THREE,lon,lat+4,LG_R*1.003);
    grat.push(a.x,a.y,a.z,b.x,b.y,b.z);}
  const gratGeo=new THREE.BufferGeometry();
  gratGeo.setAttribute('position',new THREE.Float32BufferAttribute(grat,3));
  spin.add(new THREE.LineSegments(gratGeo,new THREE.LineBasicMaterial({
    color:0x7dd3fc,transparent:true,opacity:.22})));
  /* Cung kết nối (ống mảnh cho sắc nét) + nút thành phố + gói tin */
  const glowTex=lgGlowTexture(THREE,'rgba(125,240,255,.95)','rgba(56,189,248,0)');
  const arcs=[];
  LG_ARCS.forEach((pair,idx)=>{
    const A=LG_CITIES[pair[0]],B=LG_CITIES[pair[1]];
    const a=lgVec(THREE,A[0],A[1],LG_R*1.01),b=lgVec(THREE,B[0],B[1],LG_R*1.01);
    const mid=a.clone().add(b).multiplyScalar(.5);
    const lift=LG_R*(1.06+a.distanceTo(b)*.16);
    const ctrl=mid.normalize().multiplyScalar(lift);
    const curve=new THREE.QuadraticBezierCurve3(a,ctrl,b);
    const orange=idx%7===3;
    const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,48,.0095,6,false),
      new THREE.MeshBasicMaterial({color:orange?0xf59e0b:0x22c8f5,transparent:true,opacity:.92}));
    spin.add(tube);arcs.push({curve,orange,from:pair[0],to:pair[1]});
  });
  const cityNodes=[];
  Object.entries(LG_CITIES).forEach(([key,c])=>{
    const p=lgVec(THREE,c[0],c[1],LG_R*1.012);
    const node=new THREE.Mesh(new THREE.SphereGeometry(.034,12,12),
      new THREE.MeshBasicMaterial({color:0xffffff}));
    node.position.copy(p);spin.add(node);
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,
      depthWrite:false,opacity:.95}));
    glow.scale.set(.3,.3,1);glow.position.copy(p);spin.add(glow);
    cityNodes.push({key,label:LG_CITY_LABELS[key]||key,node,glow,local:p.clone()});
  });
  const packets=[];
  for(let i=0;i<11;i++){
    const arc=arcs[(i*5)%arcs.length];
    const m=new THREE.Mesh(new THREE.SphereGeometry(.042,12,12),
      new THREE.MeshBasicMaterial({color:arc.orange?0xfca311:0xa5f3fc}));
    const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,
      depthWrite:false,opacity:.9}));
    glow.scale.set(.34,.34,1);m.add(glow);spin.add(m);
    packets.push({mesh:m,arc,t:(i*.37)%1,speed:.10+(i%4)*.035});
  }
  /* Vòng quỹ đạo + thiết bị chạy trên vòng */
  const orbiters=[];
  const mkRing=(radius,tube,color,opacity,rot,arcLen)=>{
    const holder=new THREE.Group();holder.rotation.set(rot[0],rot[1],rot[2]);group.add(holder);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(radius,tube,10,140,arcLen||Math.PI*2),
      new THREE.MeshBasicMaterial({color,transparent:true,opacity}));
    holder.add(ring);return holder;
  };
  const ring1=mkRing(2.52,.02,0x14213d,.9,[1.18,.15,.32]);
  const ring2=mkRing(2.74,.014,0x06b6d4,.9,[1.42,-.3,-.22]);
  mkRing(2.38,.01,0xfca311,.95,[1.05,.5,.9],4.4);
  [[ring1,2.52,0x22d3ee,.16,0],[ring1,2.52,0xfca311,.16,2.6],[ring2,2.74,0x2f6bff,-.11,1.4]]
  .forEach(cfg=>{
    const dev=lgDevice(THREE,cfg[2]);cfg[0].add(dev);
    orbiters.push({dev,radius:cfg[1],speed:cfg[3],angle:cfg[4]});
  });
  /* Thẻ thiết bị nổi quanh địa cầu + dây nối đứt nét */
  const chips=new THREE.Group();group.add(chips);this.chips=chips;
  const chipDefs=[
    ['wifi','Wi-Fi','Truy cập không dây',2.3,1.12],
    ['server','Server','Máy chủ & DNS',2.0,-1.25],
    ['shield','Bảo mật','Firewall · VPN',-2.0,-1.1]
  ];
  const chipObjs=chipDefs.map((d,i)=>{
    const sp=new THREE.Sprite(new THREE.SpriteMaterial({
      map:lgChipTexture(THREE,d[0],d[1],d[2]),transparent:true,depthWrite:false,depthTest:false}));
    sp.renderOrder=20;
    sp.scale.set(1.28,.422,1);sp.position.set(d[3],d[4],.35);chips.add(sp);
    const from=new THREE.Vector3(d[3]*.82,d[4]*.82,.2);
    const to=from.clone().normalize().multiplyScalar(LG_R*1.02);
    const lineGeo=new THREE.BufferGeometry().setFromPoints([from,to]);
    const line=new THREE.Line(lineGeo,new THREE.LineDashedMaterial({
      color:0x7d94bd,dashSize:.09,gapSize:.07,transparent:true,opacity:.75,depthTest:false}));
    line.renderOrder=19;
    line.computeLineDistances();chips.add(line);
    const dot=new THREE.Mesh(new THREE.SphereGeometry(.04,10,10),
      new THREE.MeshBasicMaterial({color:i===3?0xfca311:0x06b6d4,depthTest:false}));
    dot.renderOrder=19;
    dot.position.copy(to);chips.add(dot);
    return {sp,baseY:d[4],phase:i*1.7};
  });
  /* Hạt công nghệ lơ lửng quanh địa cầu */
  const pPos=[],pCol=[];
  const pCols=[new THREE.Color(0x06b6d4),new THREE.Color(0x2f6bff),
    new THREE.Color(0x14213d),new THREE.Color(0xfca311)];
  for(let i=0;i<150;i++){
    const th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1),rr=2.55+Math.random()*1.05;
    pPos.push(rr*Math.sin(ph)*Math.cos(th),rr*Math.cos(ph)*.6,rr*Math.sin(ph)*Math.sin(th)-.6);
    const c=pCols[i%17===0?3:i%3];pCol.push(c.r,c.g,c.b);
  }
  const particles=mkPoints(pPos,pCol,.055,.6);group.add(particles);

  /* Bố cục Mẫu 2: địa cầu LỚN ở giữa cột trái xanh nhạt (desktop),
     giữa panel trên (tablet/mobile); thương hiệu trên, khẩu hiệu dưới,
     không che chữ/form. Khớp breakpoint + panel trong login.css. */
  const layout=()=>{
    const w=host.clientWidth||window.innerWidth,h=host.clientHeight||window.innerHeight;
    renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();
    let cx,cy,radiusPx;
    if(w>=1024&&h<=840){cx=w*.295;cy=h*.46;radiusPx=Math.min(w*.14,h*.24,260);}
    else if(w>=1024){cx=w*.295;cy=h*.475;radiusPx=Math.min(w*.15,h*.27,300);}
    else if(w>=700){cx=w*.5;cy=245;radiusPx=Math.min(w*.17,140);}
    else{cx=w*.5;cy=215;radiusPx=105;}
    const worldH=2*12*Math.tan(19*Math.PI/180),wpp=worldH/h;
    this.base.x=(cx/w-.5)*worldH*(w/h);this.base.y=(.5-cy/h)*worldH;
    group.position.set(this.base.x,this.base.y,0);
    const s=radiusPx*wpp/LG_R;this._baseScale=s;
    group.scale.setScalar(s*(this._zoom||1));
    this._globePx={cx,cy,r:radiusPx};
    if(this._hit){const d=radiusPx*2.12*(this._zoom||1);
      Object.assign(this._hit.style,{left:(cx-d/2)+'px',top:(cy-d/2)+'px',
        width:d+'px',height:d+'px'});}
    chips.visible=false; /* mẫu 2 không có thẻ thiết bị nổi cho gọn */
    if(this.reduced)renderer.render(scene,camera);
  };
  this.resize=layout;window.addEventListener('resize',layout,{passive:true});layout();

  /* ===== Tương tác địa cầu: kéo xoay + quán tính, cuộn zoom,
     hover điểm nút hiện nhãn, bấm điểm hiện thẻ kiến thức + sóng,
     nút gửi gói tin vòng quanh thế giới ===== */
  const heroEl=document.querySelector('.login-hero');
  const hit=document.createElement('div');hit.className='lg-globe-hit';
  hit.setAttribute('aria-label','Địa cầu tương tác: kéo để xoay, cuộn để phóng to');
  document.getElementById('login-screen').appendChild(hit);this._hit=hit;
  const tip=document.createElement('div');tip.className='lg-node-tip';tip.hidden=true;
  document.getElementById('login-screen').appendChild(tip);this._tip=tip;
  if(heroEl)heroEl.classList.add('lg-interactive');
  this._zoom=1;this._zoomTarget=1;
  const ix={dragging:false,lastX:0,lastY:0,vx:0,vy:0,moved:0,hover:null,
    lastTouch:0,spinFactor:this.reduced?0:1,pulses:[],tour:null};
  this._ix=ix;
  const renderOnce=()=>{if(this.renderer)renderer.render(scene,camera);};
  const projectCity=cn=>{
    const v=cn.local.clone();spin.localToWorld(v);
    const world=v.clone();v.project(camera);
    const w=host.clientWidth,h=host.clientHeight;
    const center=new THREE.Vector3();earth.getWorldPosition(center);
    const facing=world.clone().sub(center).normalize()
      .dot(camera.position.clone().sub(world).normalize());
    return {x:(v.x*.5+.5)*w,y:(-v.y*.5+.5)*h,facing};
  };
  const setHover=cn=>{
    if(ix.hover===cn)return;
    if(ix.hover){ix.hover.node.scale.setScalar(1);ix.hover.glow.scale.set(.3,.3,1);}
    ix.hover=cn;
    if(cn){cn.node.scale.setScalar(1.9);cn.glow.scale.set(.55,.55,1);
      tip.textContent=cn.label+' · Nút mạng';tip.hidden=false;hit.style.cursor='pointer';}
    else{tip.hidden=true;hit.style.cursor=ix.dragging?'grabbing':'grab';}
    if(this.reduced)renderOnce();
  };
  const pickCity=(clientX,clientY)=>{
    const rect=host.getBoundingClientRect();
    const px=clientX-rect.left,py=clientY-rect.top;let best=null,bestD=26;
    cityNodes.forEach(cn=>{const pr=projectCity(cn);if(pr.facing<.12)return;
      const d=Math.hypot(pr.x-px,pr.y-py);if(d<bestD){bestD=d;best={cn,pr};}});
    return best;
  };
  const rotateBy=(dx,dy)=>{
    const q=new THREE.Quaternion()
      .setFromEuler(new THREE.Euler(dy*.005,dx*.005,0));
    earth.quaternion.premultiply(q);
  };
  const spawnPulse=cn=>{
    const ring=new THREE.Mesh(new THREE.RingGeometry(.07,.095,40),
      new THREE.MeshBasicMaterial({color:0xfca311,transparent:true,opacity:.95,
        side:THREE.DoubleSide,depthWrite:false}));
    ring.position.copy(cn.local);
    ring.lookAt(cn.local.clone().multiplyScalar(2));
    spin.add(ring);ix.pulses.push({ring,t:0});
    const arc=arcs.find(a=>a.to===cn.key)||arcs.find(a=>a.from===cn.key);
    if(arc&&!this.reduced){
      const m=new THREE.Mesh(new THREE.SphereGeometry(.05,12,12),
        new THREE.MeshBasicMaterial({color:0xfca311}));
      const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false}));
      gl.scale.set(.4,.4,1);m.add(gl);spin.add(m);
      ix.pulses.push({packet:m,arc,reverse:arc.from===cn.key,t:0});
    }
  };
  const showFact=cn=>{
    const fact=heroEl&&heroEl.querySelector('.lg-fact');if(!fact)return;
    fact.querySelector('.lg-fact-title').textContent=cn.label+' · Nút mạng';
    fact.querySelector('.lg-fact-text').textContent=LG_CITY_FACTS[cn.key]||'';
    fact.hidden=false;
  };
  hit.addEventListener('pointerdown',e=>{
    ix.dragging=true;ix.moved=0;ix.lastX=e.clientX;ix.lastY=e.clientY;
    ix.vx=0;ix.vy=0;ix.lastTouch=performance.now();
    hit.setPointerCapture&&e.pointerId!==undefined&&hit.setPointerCapture(e.pointerId);
    hit.style.cursor='grabbing';e.preventDefault();
  });
  hit.addEventListener('pointermove',e=>{
    if(ix.dragging){
      const dx=e.clientX-ix.lastX,dy=e.clientY-ix.lastY;
      ix.lastX=e.clientX;ix.lastY=e.clientY;ix.moved+=Math.abs(dx)+Math.abs(dy);
      rotateBy(dx,dy);ix.vx=dx;ix.vy=dy;ix.lastTouch=performance.now();
      setHover(null);if(this.reduced)renderOnce();
    }else if(e.pointerType==='mouse'){
      const found=pickCity(e.clientX,e.clientY);
      setHover(found?found.cn:null);
      if(found){const r=document.getElementById('login-screen').getBoundingClientRect();
        tip.style.left=(found.pr.x+16)+'px';
        tip.style.top=(found.pr.y-14)+'px';}
    }
  });
  const endDrag=e=>{
    if(!ix.dragging)return;ix.dragging=false;ix.lastTouch=performance.now();
    hit.style.cursor=ix.hover?'pointer':'grab';
    if(ix.moved<7){
      const found=pickCity(e.clientX,e.clientY);
      if(found){spawnPulse(found.cn);showFact(found.cn);setHover(found.cn);
        if(this.reduced)renderOnce();}
      ix.vx=0;ix.vy=0;
    }
    if(this.reduced){ix.vx=0;ix.vy=0;}
  };
  hit.addEventListener('pointerup',endDrag);
  hit.addEventListener('pointercancel',()=>{ix.dragging=false;ix.vx=0;ix.vy=0;});
  hit.addEventListener('pointerleave',()=>{if(!ix.dragging)setHover(null);});
  hit.addEventListener('wheel',e=>{
    e.preventDefault();ix.lastTouch=performance.now();
    this._zoomTarget=Math.min(1.55,Math.max(.72,
      this._zoomTarget*Math.exp(-e.deltaY*.0011)));
    if(this.reduced){this._zoom=this._zoomTarget;layout();renderOnce();}
  },{passive:false});
  /* Gói tin vòng quanh thế giới */
  const tourBtn=heroEl&&heroEl.querySelector('.lg-tour-btn');
  const hintText=heroEl&&heroEl.querySelector('.lg-globe-hint span');
  const startTour=()=>{
    if(ix.tour)return;
    const route=['hanoi','singapore','dubai','london','nyc','sf','tokyo','hanoi'];
    const m=new THREE.Mesh(new THREE.SphereGeometry(.06,14,14),
      new THREE.MeshBasicMaterial({color:0xfca311}));
    const gl=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false}));
    gl.scale.set(.55,.55,1);m.add(gl);spin.add(m);
    ix.tour={route,leg:0,t:0,mesh:m};
    ix.lastTouch=performance.now();
    if(tourBtn){tourBtn.disabled=true;tourBtn.textContent='Gói tin đang đi…';}
    if(this.reduced){ /* reduced: nhảy từng chặng ngắn, không bay lượn */
      ix.tour.leg=route.length-1;ix.tour.t=.999;
    }
  };
  if(tourBtn&&!tourBtn.dataset.bound){tourBtn.dataset.bound='1';
    tourBtn.addEventListener('click',()=>{if(this._startTour)this._startTour();});}
  this._startTour=startTour;
  const tourCurve=(aKey,bKey)=>{
    const A=LG_CITIES[aKey],B=LG_CITIES[bKey];
    const a=lgVec(THREE,A[0],A[1],LG_R*1.02),b=lgVec(THREE,B[0],B[1],LG_R*1.02);
    const mid=a.clone().add(b).multiplyScalar(.5);
    const ctrl=mid.normalize().multiplyScalar(LG_R*(1.1+a.distanceTo(b)*.18));
    return new THREE.QuadraticBezierCurve3(a,ctrl,b);
  };
  this._tourStep=(dt)=>{
    const tour=ix.tour;if(!tour)return;
    const aKey=tour.route[tour.leg],bKey=tour.route[tour.leg+1];
    if(!bKey){spin.remove(tour.mesh);ix.tour=null;ix.lastTouch=performance.now();
      if(hintText)hintText.textContent='Gói tin đã vòng quanh thế giới và về Hà Nội!';
      if(tourBtn){tourBtn.disabled=false;tourBtn.textContent='Gửi gói tin vòng quanh thế giới';}
      setTimeout(()=>{if(hintText&&!ix.tour)hintText.textContent=
        'Kéo để xoay · Cuộn để phóng to · Bấm điểm sáng để khám phá';},4200);
      return;}
    tour.t+=dt/.85;
    const curve=tourCurve(aKey,bKey);
    tour.mesh.position.copy(curve.getPoint(Math.min(1,tour.t)));
    if(hintText)hintText.textContent='Gói tin: '+LG_CITY_LABELS[aKey]+' → '+LG_CITY_LABELS[bKey];
    /* Xoay địa cầu đưa chặng đang đi về phía người xem */
    const midLon=(LG_CITIES[aKey][0]+LG_CITIES[bKey][0])/2;
    let target=-midLon*Math.PI/180;
    while(target-spin.rotation.y>Math.PI)target-=Math.PI*2;
    while(target-spin.rotation.y<-Math.PI)target+=Math.PI*2;
    spin.rotation.y+=(target-spin.rotation.y)*Math.min(1,dt*2.2);
    earth.quaternion.slerp(earthHome,Math.min(1,dt*2.2));
    if(tour.t>=1){tour.leg++;tour.t=0;
      const cn=cityNodes.find(c=>c.key===bKey);if(cn)spawnPulse(cn);}
  };
  layout();

  const move=e=>{this.wanted.x=(e.clientX/window.innerWidth-.5)*.22;
    this.wanted.y=(e.clientY/window.innerHeight-.5)*.14};
  window.addEventListener('pointermove',move,{passive:true});this._move=move;
  const onVis=()=>{if(document.hidden){cancelAnimationFrame(this.raf);this.raf=0;}
    else if(this.running&&!this.raf&&this.visible()){last=performance.now();this.raf=requestAnimationFrame(tick);}};
  document.addEventListener('visibilitychange',onVis);this._vis=onVis;

  let last=performance.now(),elapsed=0,firstFrame=true;
  const tick=t=>{
    if(!this.running)return;
    this.raf=requestAnimationFrame(tick);
    if(!this.visible()){this.destroy();return;}
    const dt=Math.min(.05,(t-last)/1000||0);last=t;elapsed+=dt;
    if(!this.reduced){
      const ix=this._ix;
      if(ix){
        if(!ix.dragging&&(Math.abs(ix.vx)>.05||Math.abs(ix.vy)>.05)){
          const q=new THREE.Quaternion()
            .setFromEuler(new THREE.Euler(ix.vy*.005,ix.vx*.005,0));
          earth.quaternion.premultiply(q);
          ix.vx*=.94;ix.vy*=.94;ix.lastTouch=t;
        }
        const idle=t-ix.lastTouch>2600&&!ix.dragging&&!ix.tour;
        ix.spinFactor+= ((idle?1:0)-ix.spinFactor)*Math.min(1,dt*1.6);
        spin.rotation.y+=dt*.05*ix.spinFactor;
        if(Math.abs(this._zoomTarget-this._zoom)>.001){
          this._zoom+=(this._zoomTarget-this._zoom)*Math.min(1,dt*9);
          const sc=this._baseScale*this._zoom;group.scale.setScalar(sc);
          if(this._hit&&this._globePx){const d=this._globePx.r*2.12*this._zoom;
            Object.assign(this._hit.style,{left:(this._globePx.cx-d/2)+'px',
              top:(this._globePx.cy-d/2)+'px',width:d+'px',height:d+'px'});}
        }
        for(let i=ix.pulses.length-1;i>=0;i--){const pu=ix.pulses[i];pu.t+=dt;
          if(pu.ring){const k=pu.t/.9;pu.ring.scale.setScalar(1+k*3.4);
            pu.ring.material.opacity=Math.max(0,.95*(1-k));
            if(k>=1){spin.remove(pu.ring);ix.pulses.splice(i,1);}}
          else if(pu.packet){const k=Math.min(1,pu.t/.85);
            pu.packet.position.copy(pu.arc.curve.getPoint(pu.reverse?1-k:k));
            if(k>=1){spin.remove(pu.packet);ix.pulses.splice(i,1);}}}
        if(this._tourStep)this._tourStep(dt);
      }else spin.rotation.y+=dt*.05;
      packets.forEach(p=>{p.t=(p.t+dt*p.speed)%1;
        p.mesh.position.copy(p.arc.curve.getPoint(p.t));});
      orbiters.forEach(o=>{o.angle+=dt*o.speed;
        o.dev.position.set(Math.cos(o.angle)*o.radius,Math.sin(o.angle)*o.radius,0);
        o.dev.rotation.z=o.angle+Math.PI/2;
        o.dev.userData.led.scale.setScalar(1+Math.sin(elapsed*4+o.angle)*.35);});
      chipObjs.forEach(c=>{c.sp.position.y=c.baseY+Math.sin(elapsed*.9+c.phase)*.07;});
      particles.rotation.y-=dt*.012;
      const par=(this._ix&&(this._ix.dragging||this._ix.tour))?0:1;
      group.position.x+=(this.base.x+this.wanted.x*par-group.position.x)*.04;
      group.position.y+=(this.base.y-this.wanted.y*par-group.position.y)*.04;
    }else{
      packets.forEach(p=>{p.mesh.position.copy(p.arc.curve.getPoint(p.t));});
      orbiters.forEach(o=>{o.dev.position.set(Math.cos(o.angle)*o.radius,Math.sin(o.angle)*o.radius,0);});
    }
    renderer.render(scene,camera);
    if(firstFrame){firstFrame=false;host.classList.add('lg-3d-ready');
      if(this.reduced){cancelAnimationFrame(this.raf);this.raf=0;}}
  };
  this.raf=requestAnimationFrame(tick);
};
NWAuth3D.destroy=function(){
  this.token++;
  if(!this.running)return;
  this.running=false;cancelAnimationFrame(this.raf);this.raf=0;
  window.removeEventListener('resize',this.resize);
  if(this._move)window.removeEventListener('pointermove',this._move);
  if(this._vis)document.removeEventListener('visibilitychange',this._vis);
  if(this.scene)this.scene.traverse(o=>{
    if(o.geometry)o.geometry.dispose();
    if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{
      if(m.map)m.map.dispose();m.dispose();});
  });
  if(this.renderer){this.renderer.dispose();
    try{this.renderer.forceContextLoss()}catch(e){}
    this.renderer.domElement.remove();}
  if(this.root)this.root.classList.remove('lg-3d-ready');
  if(this._hit)this._hit.remove();if(this._tip)this._tip.remove();
  this._hit=null;this._tip=null;this._ix=null;this._startTour=null;
  this.renderer=null;this.scene=null;this.group=null;this.root=null;
};
NWAuth3D.observer=new MutationObserver(()=>{
  if(NWAuth3D.visible())NWAuth3D.mount();else NWAuth3D.destroy();});
NWAuth3D.observer.observe(document.getElementById('login-screen'),
  {attributes:true,attributeFilter:['style','class']});
document.addEventListener('DOMContentLoaded',()=>{
  NWAuth3D.decorateHero();NWAuth3D.fallbackSVG();
  if(NWAuth3D.visible())NWAuth3D.mount();});
