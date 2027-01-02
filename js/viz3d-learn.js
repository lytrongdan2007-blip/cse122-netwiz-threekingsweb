'use strict';
/* NetWiz v5 GĐ6 — OSI/TCP-IP tách lớp (CSS 3D), Đóng gói/Giải đóng gói, Luồng dữ liệu (Three.js)
   Tất cả đều là mô hình minh họa giáo dục, không phải phân tích gói tin thực. */
const V3_OSI=[
 {n:7,name:'Application',vn:'Ứng dụng',pdu:'Dữ liệu (Data)',tcp:0,proto:'HTTP, HTTPS, DNS, SMTP, FTP, DHCP',dev:'Máy tính, server (phần mềm ứng dụng)',fn:'Cung cấp dịch vụ mạng trực tiếp cho ứng dụng và người dùng.',c:'#2563eb'},
 {n:6,name:'Presentation',vn:'Trình bày',pdu:'Dữ liệu (Data)',tcp:0,proto:'TLS/SSL (mã hóa), JPEG, MPEG, ASCII/UTF-8',dev:'Máy tính, server',fn:'Định dạng, mã hóa/giải mã và nén dữ liệu để hai bên hiểu nhau.',c:'#3b82f6'},
 {n:5,name:'Session',vn:'Phiên',pdu:'Dữ liệu (Data)',tcp:0,proto:'NetBIOS, RPC, SIP',dev:'Máy tính, server',fn:'Thiết lập, duy trì và kết thúc các phiên giao tiếp giữa hai ứng dụng.',c:'#6366f1'},
 {n:4,name:'Transport',vn:'Giao vận',pdu:'Segment (TCP) / Datagram (UDP)',tcp:1,proto:'TCP, UDP; số hiệu cổng (port)',dev:'Máy tính, server, firewall (lọc theo cổng)',fn:'Truyền dữ liệu giữa hai tiến trình đầu cuối: phân đoạn, kiểm soát lỗi, luồng (TCP) hoặc truyền nhanh không bảo đảm (UDP).',c:'#8b5cf6'},
 {n:3,name:'Network',vn:'Mạng',pdu:'Gói tin (Packet)',tcp:2,proto:'IP, ICMP, OSPF, địa chỉ IP',dev:'Router, switch lớp 3',fn:'Đánh địa chỉ logic (IP) và chọn đường đi (định tuyến) qua nhiều mạng.',c:'#0891b2'},
 {n:2,name:'Data Link',vn:'Liên kết dữ liệu',pdu:'Khung (Frame)',tcp:3,proto:'Ethernet, Wi-Fi 802.11, ARP, VLAN; địa chỉ MAC',dev:'Switch, card mạng (NIC), Access Point',fn:'Truyền khung giữa hai nút trong cùng một mạng, đánh địa chỉ MAC và phát hiện lỗi (FCS).',c:'#059669'},
 {n:1,name:'Physical',vn:'Vật lý',pdu:'Bit',tcp:3,proto:'Cáp đồng, cáp quang, sóng vô tuyến, RJ-45',dev:'Hub, repeater, cáp, đầu nối',fn:'Truyền các bit thô dưới dạng tín hiệu điện, ánh sáng hoặc sóng vô tuyến.',c:'#65a30d'}
];
const V3_TCPIP=[{name:'Application',vn:'Ứng dụng',osi:'Tầng 5-7',rows:3},{name:'Transport',vn:'Giao vận',osi:'Tầng 4',rows:1},{name:'Internet',vn:'Liên mạng',osi:'Tầng 3',rows:1},{name:'Network Access',vn:'Truy cập mạng',osi:'Tầng 1-2',rows:2}];

V3.register('osi','OSI & TCP/IP',async function(host,ctx){
  let mv=null,sel=null,expl=true,rotY=-32,rotX=58,drag=null;
  host.innerHTML=`<div class="card v3-card"><div class="v3-toolbar"><div class="muted small">Mô hình tách lớp (exploded view) bằng CSS 3D, không cần WebGL.</div>
    <div class="v3-tools"><button class="btn btn-ghost btn-sm" id="osi-exp" aria-pressed="true">Tách lớp: bật</button><button class="btn btn-ghost btn-sm" id="osi-map" aria-pressed="true">Đối chiếu TCP/IP: bật</button><button class="btn btn-ghost btn-sm" id="osi-reset">Đặt lại góc nhìn</button></div></div>
    <div class="v3-layout"><div class="osi3d-wrap" id="osi-wrap"><div class="osi3d-scene" id="osi-scene" tabindex="0" aria-label="Các tầng mô hình OSI. Kéo để xoay."></div><div class="osi-tcp" id="osi-tcp"></div></div>
    <aside class="v3-side" id="osi-info" aria-live="polite"></aside></div>
    <p class="v3-hint small">Kéo để xoay mô hình. Nhấp một tầng (hoặc dùng bàn phím: Tab rồi Enter) để xem chức năng và vị trí tương ứng trong TCP/IP.</p></div>`;
  const scene=$('#osi-scene'),info=$('#osi-info'),tcp=$('#osi-tcp');
  const layers=V3_OSI.map(l=>`<button class="osi-layer" data-n="${l.n}" style="--c:${l.c}" aria-label="Tầng ${l.n} ${l.name} (${l.vn})"><b>${l.n}</b><span>${l.name}</span><i>${l.vn}</i></button>`).join('');
  scene.innerHTML=`<div class="osi-stack" id="osi-stack">${layers}</div>`;
  tcp.innerHTML=V3_TCPIP.map(t=>`<div class="osi-t" data-t="${V3_TCPIP.indexOf(t)}" style="flex:${t.rows}"><b>${t.name}</b><i>${t.vn}</i><small>${t.osi}</small></div>`).join('');
  function apply(){
    const gap=expl?54:18,stack=$('#osi-stack');
    stack.style.transform=`translateY(${expl?85:40}px) scale(.8) rotateX(${rotX}deg) rotateZ(${rotY}deg)`;
    $$('#osi-stack .osi-layer').forEach((el,i)=>{el.style.transform=`translateZ(${(6-i)*gap}px)`;el.classList.toggle('on',+el.dataset.n===sel)});
    $('#osi-exp').textContent='Tách lớp: '+(expl?'bật':'tắt');$('#osi-exp').setAttribute('aria-pressed',expl);
  }
  function show(n){
    sel=n;const l=V3_OSI.find(x=>x.n===n);
    $$('#osi-tcp .osi-t').forEach(e=>e.classList.toggle('on',!!(l&&+e.dataset.t===l.tcp)));
    if(!l){info.innerHTML=`<h3>Mô hình OSI 7 tầng</h3><p class="muted">Dữ liệu đi xuống từ tầng 7 đến tầng 1 ở máy gửi (đóng gói) và đi lên ở máy nhận (giải đóng gói). Chọn một tầng để xem chi tiết.</p><div class="v3-parts">${V3_OSI.map(x=>`<button class="v3-part" data-pick="${x.n}">Tầng ${x.n} – ${x.name}</button>`).join('')}</div>`}
    else info.innerHTML=`<h3 style="color:${l.c}">Tầng ${l.n}: ${l.name} <small>(${l.vn})</small></h3><p>${esc(l.fn)}</p><dl class="v3-dl"><dt>Đơn vị dữ liệu (PDU)</dt><dd>${esc(l.pdu)}</dd><dt>Giao thức / chuẩn tiêu biểu</dt><dd>${esc(l.proto)}</dd><dt>Thiết bị tiêu biểu</dt><dd>${esc(l.dev)}</dd><dt>Tương ứng TCP/IP</dt><dd>${V3_TCPIP[l.tcp].name} (${V3_TCPIP[l.tcp].vn})</dd></dl><button class="btn btn-ghost btn-sm" data-pick="0">← Tổng quan</button> <a class="btn btn-ghost btn-sm" href="#/models3d/encap">Xem đóng gói dữ liệu</a>`;
    $$('#osi-info [data-pick]').forEach(b=>b.onclick=()=>show(+b.dataset.pick||null));
    apply();
  }
  scene.addEventListener('click',e=>{const b=e.target.closest('.osi-layer');if(b&&!scene._moved)show(+b.dataset.n)});
  scene.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,ry:rotY,rx:rotX};scene._moved=false;});
  window.addEventListener('pointermove',mv=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)scene._moved=true;rotY=drag.ry+dx*.4;rotX=Math.max(20,Math.min(80,drag.rx-dy*.3));apply()});
  const end=()=>{drag=null;setTimeout(()=>{scene._moved=false},0)};window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  scene.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')rotY-=8;else if(e.key==='ArrowRight')rotY+=8;else if(e.key==='ArrowUp')rotX=Math.min(80,rotX+6);else if(e.key==='ArrowDown')rotX=Math.max(20,rotX-6);else return;e.preventDefault();apply()});
  $('#osi-exp').onclick=()=>{expl=!expl;apply()};
  $('#osi-map').onclick=e=>{const on=tcp.style.display==='none';tcp.style.display=on?'':'none';e.currentTarget.textContent='Đối chiếu TCP/IP: '+(on?'bật':'tắt');e.currentTarget.setAttribute('aria-pressed',on)};
  $('#osi-reset').onclick=()=>{rotY=-32;rotX=58;expl=true;show(null)};
  const sub=parseInt(ctx.sub,10);show(sub>=1&&sub<=7?sub:null);
  window._v3osi={show};
  return ()=>{window.removeEventListener('pointermove',mv);window.removeEventListener('pointerup',end);window.removeEventListener('pointercancel',end);window._v3osi=null};
});

/* ========================= Đóng gói / giải đóng gói ========================= */
const V3_ENC=[
 {side:'send',layer:'Tầng 7-5 (Ứng dụng)',pdu:'Dữ liệu (Data)',add:null,txt:'Ứng dụng tạo dữ liệu, ví dụ một yêu cầu HTTP “GET /index.html”. Tầng Presentation có thể mã hóa (TLS) và tầng Session quản lý phiên.'},
 {side:'send',layer:'Tầng 4 (Giao vận)',pdu:'Segment',add:'tcp',txt:'Tầng Giao vận chia nhỏ dữ liệu và thêm TCP Header: cổng nguồn, cổng đích (ví dụ 443), số thứ tự, cờ điều khiển.'},
 {side:'send',layer:'Tầng 3 (Mạng)',pdu:'Packet',add:'ip',txt:'Tầng Mạng thêm IP Header: địa chỉ IP nguồn và đích, TTL, giao thức (TCP). Đây là địa chỉ logic dùng để định tuyến.'},
 {side:'send',layer:'Tầng 2 (Liên kết dữ liệu)',pdu:'Frame',add:'eth',txt:'Tầng Liên kết dữ liệu thêm Frame Header chứa địa chỉ MAC nguồn/đích và Trailer (FCS) để phát hiện lỗi.'},
 {side:'send',layer:'Tầng 1 (Vật lý)',pdu:'Bit',add:'bits',txt:'Khung được chuyển thành chuỗi bit và gửi đi dưới dạng tín hiệu điện, ánh sáng hoặc sóng vô tuyến.'},
 {side:'recv',layer:'Tầng 1 (Vật lý)',pdu:'Bit',add:'bits',txt:'Máy nhận thu tín hiệu và khôi phục chuỗi bit.'},
 {side:'recv',layer:'Tầng 2 (Liên kết dữ liệu)',pdu:'Frame → Packet',add:'eth',strip:'eth',txt:'Kiểm tra MAC đích và FCS. Nếu đúng, gỡ Frame Header và Trailer, đẩy phần còn lại (Packet) lên tầng 3.'},
 {side:'recv',layer:'Tầng 3 (Mạng)',pdu:'Packet → Segment',add:'ip',strip:'ip',txt:'Kiểm tra IP đích có phải của mình không. Gỡ IP Header, đẩy Segment lên tầng 4.'},
 {side:'recv',layer:'Tầng 4 (Giao vận)',pdu:'Segment → Dữ liệu',add:'tcp',strip:'tcp',txt:'Dựa vào cổng đích để chuyển dữ liệu đến đúng ứng dụng, gỡ TCP Header, sắp xếp lại theo số thứ tự.'},
 {side:'recv',layer:'Tầng 7-5 (Ứng dụng)',pdu:'Dữ liệu (Data)',add:null,txt:'Ứng dụng nhận lại dữ liệu ban đầu và xử lý (ví dụ web server trả trang web).'}
];
function v3EncHtml(i){
  const s=V3_ENC[i];
  // trạng thái các lớp bao quanh dữ liệu
  const sendLayers=['tcp','ip','eth'];let present=[];
  if(s.side==='send'){const k=s.add?sendLayers.indexOf(s.add):-1;present=k<0?[]:sendLayers.slice(0,k+1);if(s.add==='bits')present=sendLayers}
  else{const hit=s.strip?sendLayers.indexOf(s.strip):-2;if(s.add==='bits')present=sendLayers;else if(s.strip==='eth')present=['tcp','ip'];else if(s.strip==='ip')present=['tcp'];else if(s.strip==='tcp')present=[];else present=[]}
  const has=x=>present.includes(x);
  let html=`<div class="enc-box ${s.add==='bits'?'bits':''}"><div class="enc-data">Dữ liệu<br><small>HTTP request</small></div></div>`;
  let inner=`<div class="enc-data">Dữ liệu<small>Payload</small></div>`;
  if(has('tcp'))inner=`<div class="enc-h tcp">TCP Header</div>`+inner;
  if(has('ip'))inner=`<div class="enc-h ip">IP Header</div>`+inner;
  if(has('eth'))inner=`<div class="enc-h eth">Frame Header</div>`+inner+`<div class="enc-h eth trl">Trailer FCS</div>`;
  const cls=has('eth')?'frame':has('ip')?'packet':has('tcp')?'segment':'data';
  let body=`<div class="enc-pdu ${cls}"><span class="enc-lbl">${cls==='frame'?'Frame':cls==='packet'?'Packet':cls==='segment'?'Segment':'Data'}</span><div class="enc-row">${inner}</div></div>`;
  if(s.add==='bits'){const bits=Array.from({length:48},(_,k)=>(k*7+3)%5<2?'1':'0').join('');body=`<div class="enc-bits" aria-label="Chuỗi bit minh họa">${bits.replace(/(.{8})/g,'$1 ')}</div>`}
  return body;
}
V3.register('encap','Đóng gói dữ liệu',async function(host){
  let i=0,playing=false,timer=null;
  host.innerHTML=`<div class="card v3-card"><div class="alert alert-info" style="margin-bottom:12px">Đây là <b>mô hình minh họa giáo dục</b> về cách dữ liệu được thêm/gỡ header theo từng tầng. Nội dung, kích thước và giá trị header là ví dụ, không phải bắt gói tin thật.</div>
    <div class="enc-stage"><div class="enc-side"><div class="enc-host send">Máy gửi</div><div class="enc-arrow" id="enc-dir"></div><div class="enc-host recv">Máy nhận</div></div>
    <div class="enc-visual" id="enc-vis" aria-live="polite"></div></div>
    <div class="enc-steps" id="enc-steps">${V3_ENC.map((s,k)=>`<button class="enc-dot ${s.side}" data-k="${k}" title="${esc(s.layer)}" aria-label="Bước ${k+1}: ${esc(s.layer)}">${k+1}</button>`).join('')}</div>
    <div class="enc-info" id="enc-info" aria-live="polite"></div>
    <div class="v3-controls"><button class="btn btn-ghost" id="enc-prev" aria-label="Bước trước">⏮ Trước</button><button class="btn btn-primary" id="enc-play">▶ Play</button><button class="btn btn-ghost" id="enc-next" aria-label="Bước sau">Sau ⏭</button><button class="btn btn-ghost" id="enc-reset">↺ Reset</button><div class="progress grow" role="progressbar" id="enc-prog" aria-valuemin="0" aria-valuemax="100"><span style="width:0%"></span></div><span class="small muted" id="enc-cnt"></span></div></div>`;
  function render(){
    const s=V3_ENC[i];
    $('#enc-vis').innerHTML=`<div class="enc-layer-tag">${esc(s.layer)} · <b>${esc(s.pdu)}</b></div>${v3EncHtml(i)}`;
    $('#enc-dir').textContent=s.side==='send'?'Đóng gói ↓ (đi xuống các tầng)':'Giải đóng gói ↑ (đi lên các tầng)';
    $('#enc-info').innerHTML=`<b>Bước ${i+1}/${V3_ENC.length} – ${s.side==='send'?'Máy gửi':'Máy nhận'}:</b> ${esc(s.txt)}`;
    $$('#enc-steps .enc-dot').forEach((d,k)=>{d.classList.toggle('on',k===i);d.classList.toggle('done',k<i)});
    const pct=Math.round(i/(V3_ENC.length-1)*100);$('#enc-prog span').style.width=pct+'%';$('#enc-prog').setAttribute('aria-valuenow',pct);
    $('#enc-cnt').textContent=(i+1)+'/'+V3_ENC.length;
    const v=$('#enc-vis');v.classList.remove('pop');void v.offsetWidth;v.classList.add('pop');
  }
  const stop=()=>{playing=false;clearInterval(timer);$('#enc-play').textContent=i>=V3_ENC.length-1?'▶ Phát lại':'▶ Play'};
  const play=()=>{if(i>=V3_ENC.length-1){i=0;render()}playing=true;$('#enc-play').textContent='⏸ Pause';timer=setInterval(()=>{if(i>=V3_ENC.length-1){stop();return}i++;render();if(i>=V3_ENC.length-1)stop()},1800)};
  $('#enc-play').onclick=()=>playing?stop():play();
  $('#enc-next').onclick=()=>{stop();if(i<V3_ENC.length-1){i++;render()}};
  $('#enc-prev').onclick=()=>{stop();if(i>0){i--;render()}};
  $('#enc-reset').onclick=()=>{stop();i=0;render()};
  $$('#enc-steps .enc-dot').forEach(d=>d.onclick=()=>{stop();i=+d.dataset.k;render()});
  render();
  window._v3enc={get i(){return i},get playing(){return playing}};
  return ()=>{clearInterval(timer);window._v3enc=null};
});

/* ========================= Luồng dữ liệu (Three.js) ========================= */
const V3_FLOW=[
 {a:0,b:0,t:'Máy gửi (PC) tạo yêu cầu và đóng gói qua các tầng: Data → Segment → Packet → Frame (MAC đích là MAC của router vì server ở mạng khác).',col:0x2563eb},
 {a:0,b:1,t:'Khung Ethernet được gửi qua cáp tới Switch A.',col:0x0891b2},
 {a:1,b:1,t:'Switch A (Tầng 2) đọc MAC đích trong bảng MAC rồi chỉ chuyển khung ra cổng nối tới Router. Switch không xem địa chỉ IP.',col:0x059669},
 {a:1,b:2,t:'Khung được chuyển tới Router.',col:0x0891b2},
 {a:2,b:2,t:'Router (Tầng 3) gỡ Frame Header, đọc IP đích, tra bảng định tuyến để chọn cổng ra, giảm TTL, rồi đóng gói lại thành khung mới với MAC khác.',col:0x8b5cf6},
 {a:2,b:3,t:'Khung mới được gửi sang Switch B.',col:0x0891b2},
 {a:3,b:3,t:'Switch B chuyển khung theo bảng MAC tới cổng nối với máy chủ.',col:0x059669},
 {a:3,b:4,t:'Khung tới máy chủ.',col:0x0891b2},
 {a:4,b:4,t:'Máy nhận (Server) giải đóng gói từng tầng: Frame → Packet → Segment → Data, rồi chuyển cho ứng dụng web xử lý.',col:0xf59e0b}
];
V3.register('flow','Luồng dữ liệu',async function(host){
  if(!V3.webgl())return host.innerHTML=`<div class="card"><div class="alert alert-warn">Thiết bị này không hỗ trợ WebGL. Vui lòng dùng tab “Đóng gói dữ liệu” để xem phiên bản 2D của quá trình truyền.</div></div>`;
  await V3.load();
  host.innerHTML=`<div class="card v3-card"><div class="alert alert-info" style="margin-bottom:12px">Hoạt ảnh <b>minh họa giáo dục</b> đường đi của dữ liệu qua switch và router. Đây không phải trình phân tích gói tin thật; giá trị và thời gian chỉ mang tính ví dụ.</div>
    <div class="v3-view" id="v3f-view" style="height:340px"></div>
    <div class="enc-info" id="v3f-info" aria-live="polite"></div>
    <div class="v3-controls"><button class="btn btn-ghost" id="f-prev">⏮ Trước</button><button class="btn btn-primary" id="f-play">▶ Play</button><button class="btn btn-ghost" id="f-next">Sau ⏭</button><button class="btn btn-ghost" id="f-reset">↺ Reset</button><div class="progress grow" role="progressbar" id="f-prog" aria-valuemin="0" aria-valuemax="100"><span style="width:0%"></span></div><span class="small muted" id="f-cnt"></span></div></div>`;
  const _fv=$('#v3f-view'),_fa=(_fv.clientWidth||800)/(_fv.clientHeight||340);
  const st=V3.Stage(_fv,{label:'Mô phỏng 3D luồng dữ liệu từ máy gửi qua switch và router tới máy nhận.',ground:10,groundY:-.92,camera:{pos:[0,_fa<1.4?7.5:4.6,_fa<1.4?17:11.5],target:[0,-.1,0]},maxD:26,minD:6,azimuth:1.05,minPolar:.35});
  const THREE=st.THREE;
  const types=['pc','switch','router','switch','server'],names=['Máy gửi (PC)','Switch A','Router','Switch B','Máy nhận (Server)'];
  const xs=[-8,-4,0,4,8],nodes=[];
  const lm=V3.mat(0x2563eb,.3,.4,{emissive:0x1d4ed8,emissiveIntensity:.3});
  const YOFF={pc:-.85,server:-.1,switch:-.68,router:-.68};
  types.forEach((t,k)=>{const m=v3TopoNode(t);m.position.set(xs[k],YOFF[t],0);m.scale.setScalar(1.32);st.scene.add(m);nodes.push(m);
    m.userData.part=names[k];m.userData.nodeLabel=names[k];
    const el=document.createElement('div');el.className='v3-tag';el.textContent=names[k];const o=new THREE.CSS2DObject(el);
    o.position.set(0,t==='pc'?1.42:t==='server'?1.02:t==='router'?1.62:.5,0);m.add(o)});
  for(let k=0;k<4;k++){
    const a=new THREE.Vector3(xs[k]+1.0,-.42,0),b=new THREE.Vector3(xs[k+1]-1.0,-.42,0);
    const mid=a.clone().add(b).multiplyScalar(.5);mid.y-=.34;
    const curve=new THREE.QuadraticBezierCurve3(a,mid,b);
    st.scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve,20,.045,8),lm));
    [a,b].forEach(pt=>{const plug=V3.box(.14,.11,.24,V3.mat(0x1f2937,.4,.5));plug.position.copy(pt);plug.rotation.y=Math.PI/2;st.scene.add(plug)});
  }
  const pkt=new THREE.Group();const core=new THREE.Mesh(new THREE.BoxGeometry(.5,.35,.35),V3.mat(0x2563eb,.2,.4,{emissive:0x2563eb,emissiveIntensity:1.1}));
  const shell=new THREE.Mesh(new THREE.BoxGeometry(.72,.52,.52),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,wireframe:true}));
  const glowCv=document.createElement('canvas');glowCv.width=glowCv.height=128;const gx=glowCv.getContext('2d');
  const gg=gx.createRadialGradient(64,64,2,64,64,62);gg.addColorStop(0,'rgba(96,165,250,.85)');gg.addColorStop(1,'rgba(96,165,250,0)');gx.fillStyle=gg;gx.fillRect(0,0,128,128);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(glowCv),transparent:true,depthWrite:false}));
  glow.scale.setScalar(2.4);
  const trail=[0,1,2].map(i=>{const t=new THREE.Mesh(new THREE.BoxGeometry(.4-i*.08,.28-i*.05,.28-i*.05),
    new THREE.MeshBasicMaterial({color:0xfde047,transparent:true,opacity:.55-i*.15}));pkt.add(t);return t});
  pkt.add(core,shell,glow);pkt.scale.setScalar(1.7);pkt.position.set(xs[0],.75,0);st.scene.add(pkt);
  let prog=0,playing=false;const N=V3_FLOW.length;
  const apply=()=>{
    const k=Math.min(N-1,Math.floor(prog)),f=Math.min(1,prog-k),s=V3_FLOW[k];
    const mv=s.a!==s.b?(f<1||prog>=N?Math.min(1,f):f):0;
    const x=xs[s.a]+(xs[s.b]-xs[s.a])*(s.a!==s.b?mv:0);
    pkt.position.x=x;pkt.position.y=.75+(s.a===s.b?.3+.12*Math.sin(f*6.28):.28*Math.sin(Math.min(1,mv)*Math.PI));
    trail.forEach((t,i)=>{t.position.set(-(i+1)*.55*(s.b>s.a?1:0),0,0);t.visible=s.a!==s.b;t.material.color.setHex(s.col)});
    glow.material.opacity=s.a===s.b?.75:1;
    core.material.color.setHex(s.col);core.material.emissive.setHex(s.col);
    shell.scale.setScalar(1+(s.a===s.b?.25:0)*Math.abs(Math.sin(f*3.14)));
    $('#v3f-info').innerHTML=`<b>Bước ${k+1}/${N}:</b> ${esc(s.t)}`;
    const pct=Math.round(Math.min(prog,N)/N*100);$('#f-prog span').style.width=pct+'%';$('#f-prog').setAttribute('aria-valuenow',pct);$('#f-cnt').textContent=(k+1)+'/'+N;
    nodes.forEach((n,j)=>{const act=(j===s.a&&s.a===s.b);n.position.y=YOFF[types[j]]+(act?.14:0)});
  };
  const setP=p=>{prog=Math.max(0,Math.min(N-.0001,p));apply()};
  st.onFrame=dt=>{if(!playing)return;prog+=dt*(V3.reduced()?1.4:.55);if(prog>=N-.0001){prog=N-.0001;playing=false;$('#f-play').textContent='▶ Phát lại'}apply()};
  const stop=()=>{playing=false;$('#f-play').textContent='▶ Play'};
  $('#f-play').onclick=()=>{if(playing){stop();return}if(prog>=N-.01)prog=0;playing=true;$('#f-play').textContent='⏸ Pause'};
  $('#f-next').onclick=()=>{stop();setP(Math.floor(prog)+1)};
  $('#f-prev').onclick=()=>{stop();setP(Math.max(0,(prog%1<.05?Math.floor(prog)-1:Math.floor(prog))))};
  $('#f-reset').onclick=()=>{stop();setP(0)};
  st.renderer.domElement.addEventListener('pointerdown',ev=>{st._dx=ev.clientX;st._dy=ev.clientY});
  st.renderer.domElement.addEventListener('click',ev=>{
    if(Math.abs(ev.clientX-(st._dx??ev.clientX))>4||Math.abs(ev.clientY-(st._dy??ev.clientY))>4)return;
    const hit=st.pick(ev,nodes);if(!hit)return;
    nodes.forEach(m=>V3.setEmissive(m,0x3b82f6,m===hit));
    const role=V3_NODE_ROLE[hit.userData.nodeType]||['Thiết bị',''];
    $('#v3f-info').innerHTML=`<b>${esc(hit.userData.nodeLabel)} — ${esc(role[0])}.</b> ${esc(role[1])} <span class="muted">(bấm Play/Sau để tiếp tục luồng)</span>`;
  });
  setP(0);
  window._v3flow={get prog(){return prog},get playing(){return playing},setP};
  return ()=>{st.dispose();window._v3flow=null};
});
