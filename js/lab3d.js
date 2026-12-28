/* NetWiz 3D Topology Lab — integrated editor layer.
   Reuses the existing labState, mockApi persistence, 2D SVG editor and V3 Three.js runtime. */
'use strict';

const lab3dOriginalBind = BINDS.lab;
let lab3dStage = null;
let lab3dObserver = null;
let lab3dMode = '3D';
let lab3dInteraction = 'move';
let lab3dSelected = null;
let lab3dWireFrom = null;
let lab3dSceneRoot = null;
let lab3dNodes = new Map();
let lab3dPacket = null;
let lab3dPacketRun = null;
let lab3dBuildTimer = null;
let lab3dInspectorTab = 'config';
let lab3dLastPointer = null;

const LAB3D_PORTS = {pc:1,laptop:1,switch:8,router:4,server:2,firewall:4,printer:1,ap:1,internet:1};
const LAB3D_LABELS = {pc:'PC',laptop:'Laptop',switch:'Switch',router:'Router',server:'Server',firewall:'Firewall',printer:'Printer',ap:'Access Point',internet:'Internet'};
const LAB3D_COLORS = {pc:0x2563eb,laptop:0x2563eb,switch:0x0891b2,router:0x7c3aed,server:0x059669,firewall:0xef4444,printer:0xd97706,ap:0x0891b2,internet:0x2563eb};
const lab3dClamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lab3dToWorld=d=>({x:(Number(d.x)-450)/65,z:(Number(d.y)-240)/50});
const lab3dToCanvas=p=>({x:Math.round(p.x*65+450),y:Math.round(p.z*50+240)});

VIEWS.lab = async () => {
  const rec=(await mockApi.list('lab')).find(x=>x.id==='topo');
  labState={devices:rec?rec.devices:[],links:rec?rec.links:[],mode:'move',selected:null,wireFrom:null};
  lab3dMode=localStorage.getItem('netwiz-lab-mode')==='2D'?'2D':'3D';
  return `
  <div class="page-head nw3-page-head"><div><h2>Lab vẽ tô pô mạng</h2><p>Xây dựng mô hình mạng trực quan trong không gian 3D, cấu hình thiết bị và kiểm tra đường truyền.</p></div><div class="nw3-head-stats"><span><i class="nw3-dot"></i> Phòng lab tương tác</span><span id="lab3d-device-count">0 thiết bị</span><span id="lab3d-link-count">0 kết nối</span></div></div>
  <div class="lab-toolbar nw3-toolbar">
    <div class="palette nw3-palette">
      ${Object.entries(DEV_TYPES).map(([t,d])=>`<div class="pal-item nw3-pal-item" draggable="true" data-type="${t}" title="Kéo vào canvas hoặc bấm để thêm"><span class="nw3-pal-icon" style="--device-color:${d.hex}"><svg viewBox="-20 -20 40 40">${devGlyph(t)}</svg></span><span>${d.label}</span></div>`).join('')}
    </div>
    <div class="sep"></div>
    <div class="nw3-mode-switch" role="group" aria-label="Chế độ hiển thị"><button type="button" id="lab-mode-2d" class="${lab3dMode==='2D'?'active':''}">▦ 2D</button><button type="button" id="lab-mode-3d" class="${lab3dMode==='3D'?'active':''}">◇ 3D</button></div>
    <button class="tool-btn active" data-mode="move" title="Chọn và di chuyển thiết bị">${icon('move')} Di chuyển</button>
    <button class="tool-btn" data-mode="wire" title="Chọn hai thiết bị để nối dây">${icon('link')} Nối dây</button>
    <button class="tool-btn" data-mode="delete" title="Xóa thiết bị hoặc kết nối">${icon('trash')} Xóa</button>
    <div class="sep"></div>
    <button class="btn btn-soft btn-sm" id="lab-sample">${icon('zap')} Mạng mẫu</button>
    <button class="btn btn-ghost btn-sm" id="lab3d-auto">${icon('grid')} Sắp xếp</button>
    <button class="btn btn-ghost btn-sm" id="lab3d-save">${icon('save')} Lưu</button>
    <button class="btn btn-danger btn-sm" id="lab-clear">${icon('trash')} Xóa hết</button>
  </div>
  <div class="lab-layout nw3-layout" id="lab3d-workspace" data-mode="${lab3dMode}">
    <section class="nw3-main-column">
      <div id="lab-canvas-wrap" class="nw3-2d-canvas" ${lab3dMode==='3D'?'hidden':''}><svg id="lab-svg" viewBox="0 0 900 480" aria-label="Sơ đồ topology 2D"></svg></div>
      <div id="lab3d-scene-shell" class="nw3-scene-shell" ${lab3dMode==='2D'?'hidden':''}>
        <div class="nw3-scene-topline"><div><b>Không gian mô hình mạng</b><span>Kéo để xoay · Cuộn để zoom · Chọn thiết bị để cấu hình</span></div><div class="nw3-scene-actions"><button type="button" id="lab3d-reset" title="Đặt lại góc nhìn">⌖ Góc nhìn</button><button type="button" id="lab3d-fullscreen" title="Toàn màn hình">⛶ Toàn màn hình</button></div></div>
        <div id="lab3d-host" class="nw3-scene-host" aria-label="Canvas topology mạng 3D"></div>
        <div class="nw3-scene-compass" aria-hidden="true"><span>TOP</span><b>◆</b><span>FRONT</span></div>
        <div class="nw3-scene-legend"><span><i class="c-blue"></i> Đường truyền</span><span><i class="c-green"></i> Thành công</span><span><i class="c-red"></i> Lỗi</span></div>
        <div class="nw3-scene-status"><span><i class="nw3-dot"></i> Sẵn sàng</span><span id="lab3d-scene-device-count">0 thiết bị</span><span id="lab3d-scene-link-count">0 kết nối</span></div>
        <div id="lab3d-drop-hint" class="nw3-drop-hint" ${labState.devices.length?'hidden':''}><b>Phòng lab đang trống</b><span>Chọn thiết bị trên thanh công cụ hoặc kéo thả vào không gian 3D.</span></div>
      </div>
      <div class="nw3-simulation-panel">
        <div class="nw3-log-panel"><div class="nw3-panel-title"><span>▤ Nhật ký mô phỏng</span><small id="lab3d-log-state">Đang chờ thao tác</small></div><div id="lab3d-log" class="nw3-log-lines"><div class="nw3-log-line muted">[INFO] Sẵn sàng dựng topology mạng.</div><div class="nw3-log-line muted">[TIP] Chọn “Nối dây”, sau đó chọn lần lượt hai thiết bị.</div></div></div>
        <div class="nw3-result-panel" id="lab3d-result-panel"><div class="nw3-result-icon">✓</div><div><b id="lab3d-result-title">Sẵn sàng mô phỏng</b><span id="lab3d-result-text">Chọn máy gửi và máy nhận để kiểm tra kết nối.</span></div><div class="nw3-signal" aria-hidden="true">▂▅▇</div></div>
        <div class="nw3-sim-controls"><button type="button" id="lab3d-play" class="primary" title="Phát mô phỏng">▶<span>Bắt đầu</span></button><button type="button" id="lab3d-pause" title="Tạm dừng">Ⅱ<span>Tạm dừng</span></button><button type="button" id="lab3d-step" title="Bước tiếp theo">⇥<span>Từng bước</span></button><button type="button" id="lab3d-reset-sim" title="Đặt lại mô phỏng">↻<span>Đặt lại</span></button><label class="nw3-speed">Tốc độ<select id="lab3d-speed"><option value="1">1×</option><option value="2">2×</option><option value="4">4×</option></select></label></div>
      </div>
    </section>
    <aside class="lab-side nw3-side">
      <div class="card mb nw3-inspector-card" id="lab-editor"><div class="card-title">${icon('edit')} Thuộc tính thiết bị</div><div class="nw3-empty-inspector"><div class="nw3-empty-icon">◇</div><b>Chưa chọn thiết bị</b><span>Chọn một thiết bị trên mô hình 3D để xem cấu hình, thông tin và các cổng kết nối.</span></div></div>
      <div class="card nw3-ping-card"><div class="card-title">${icon('wifi')} Kiểm tra kết nối</div><div class="field"><label for="ping-a">Máy gửi</label><select id="ping-a"></select></div><div class="field"><label for="ping-b">Máy nhận</label><select id="ping-b"></select></div><button class="btn btn-primary btn-block" id="ping-btn">${icon('zap')} Kiểm tra kết nối</button><div class="ping-result" id="ping-result"></div><p class="nw3-field-hint">Đây là mô phỏng logic cơ bản theo đường kết nối và subnet; không gửi ICMP thật, chưa mô phỏng đầy đủ routing table/VLAN/STP.</p></div>
      <div class="card nw3-diagnostic-card"><div class="card-title">${icon('activity')} Chẩn đoán nhanh <span id="lab3d-diagnostic-count" class="nw3-count-pill">0</span></div><div id="lab3d-diagnostics" class="nw3-diagnostics"><span class="muted small">Chưa phát hiện vấn đề.</span></div></div>
      <div class="card nw3-packet-card"><div class="card-title">${icon('activity')} Packet Inspector</div><div id="lab3d-packet-info" class="nw3-packet-info"><span class="muted small">Thông tin gói tin sẽ xuất hiện sau khi kiểm tra kết nối.</span></div></div>
    </aside>
  </div>`;
};

function lab3dLog(message,kind='info'){
  const host=document.getElementById('lab3d-log');if(!host)return;
  const line=document.createElement('div');line.className='nw3-log-line '+kind;
  const stamp=new Date().toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit',second:'2-digit'});
  line.textContent=`[${kind.toUpperCase()} ${stamp}] ${message}`;host.appendChild(line);
  while(host.children.length>7)host.firstElementChild.remove();host.scrollTop=host.scrollHeight;
  const state=document.getElementById('lab3d-log-state');if(state)state.textContent=kind==='success'?'Đã cập nhật':kind==='error'?'Có cảnh báo':'Đang hoạt động';
}
function lab3dSetResult(title,detail,kind='ready'){
  const p=document.getElementById('lab3d-result-panel');if(!p)return;
  p.dataset.state=kind;
  const i=p.querySelector('.nw3-result-icon');if(i)i.textContent=kind==='success'?'✓':kind==='error'?'!':kind==='warning'?'!':'◇';
  document.getElementById('lab3d-result-title').textContent=title;
  document.getElementById('lab3d-result-text').textContent=detail;
}
function lab3dRefreshPingOptions(){
  const a=document.getElementById('ping-a'),b=document.getElementById('ping-b');if(!a||!b||!labState)return;
  const av=a.value,bv=b.value;const options=labState.devices.map(d=>`<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');a.innerHTML=options;b.innerHTML=options;
  if(labState.devices.some(d=>d.id===av))a.value=av;if(labState.devices.some(d=>d.id===bv))b.value=bv;else if(labState.devices.length>1)b.value=labState.devices[1].id;
}
function lab3dUpdateStats(){
  const n=labState?.devices?.length||0,l=labState?.links?.length||0;
  ['lab3d-device-count','lab3d-scene-device-count'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=n+' thiết bị'});
  ['lab3d-link-count','lab3d-scene-link-count'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=l+' kết nối'});
  const h=document.getElementById('lab3d-drop-hint');if(h)h.hidden=n>0;lab3dRefreshPingOptions();
}
function lab3dPortCount(type){return LAB3D_PORTS[type]||1}
function lab3dPortName(type,index){return type==='switch'?`Gi0/${index+1}`:type==='router'?`Gi0/${index}`:type==='server'?`eth${index}`:type==='firewall'?`eth${index}`:'eth0'}
function lab3dUsedPorts(deviceId){
  const list=labState.links.filter(l=>l.a===deviceId||l.b===deviceId);
  const d=labState.devices.find(x=>x.id===deviceId);return list.map((l,i)=>({name:(l.a===deviceId?l.portA:l.portB)||lab3dPortName(d?.type||'pc',i),link:l}));
}
function lab3dDiagnostics(){
  const issues=[],seen=new Map();
  for(const d of labState.devices){
    const raw=(d.ip||'').trim();
    if(raw){const ip=raw.split('/')[0];if(seen.has(ip))issues.push({kind:'error',text:`IP ${ip} bị trùng giữa ${seen.get(ip)} và ${d.name}.`});else seen.set(ip,d.name);
      const m=raw.match(/^((?:\d{1,3}\.){3}\d{1,3})\/(\d{1,2})$/);
      if(!m||!validIp(m[1])||Number(m[2])>32)issues.push({kind:'error',text:`Địa chỉ IP/prefix của ${d.name} không hợp lệ.`});}
    else if(['pc','laptop','server','printer'].includes(d.type))issues.push({kind:'warning',text:`${d.name} chưa được cấu hình địa chỉ IP.`});
    if(!labState.links.some(l=>l.a===d.id||l.b===d.id))issues.push({kind:'warning',text:`${d.name} chưa kết nối với thiết bị nào.`});
  }
  const h=document.getElementById('lab3d-diagnostics'),c=document.getElementById('lab3d-diagnostic-count');
  if(c)c.textContent=issues.length;
  if(h)h.innerHTML=issues.length?issues.slice(0,5).map(x=>`<div class="nw3-diagnostic ${x.kind}"><i>${x.kind==='error'?'!':'·'}</i><span>${esc(x.text)}</span></div>`).join(''):'<div class="nw3-diagnostic success"><i>✓</i><span>Chưa phát hiện lỗi IP trùng hoặc thiết bị bị cô lập.</span></div>';
}
function lab3dSync2D(){
  const svg=document.getElementById('lab-svg');if(!svg)return;
  const links=labState.links.map((l,i)=>{const a=labState.devices.find(d=>d.id===l.a),b=labState.devices.find(d=>d.id===l.b);if(!a||!b)return '';return `<line class="lab-link" data-link="${i}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><line class="lab-link-hit" data-linkhit="${i}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`}).join('');
  const devs=labState.devices.map(d=>`<g class="lab-dev ${lab3dSelected===d.id||lab3dWireFrom===d.id?'selected':''}" data-dev="${esc(d.id)}" transform="translate(${d.x},${d.y})"><rect class="dev-box" x="-42" y="-30" width="84" height="60" rx="13" fill="var(--surface)" stroke="${DEV_TYPES[d.type].hex}" stroke-width="2"/><g transform="translate(0,-2)">${devGlyph(d.type)}</g><text class="dev-label" text-anchor="middle" y="46">${esc(d.name)}</text><text class="dev-ip" text-anchor="middle" y="61">${esc(d.ip||'chưa đặt IP')}</text></g>`).join('');
  const hint=labState.devices.length?'':`<text x="450" y="230" text-anchor="middle" fill="var(--faint)" font-size="15" font-weight="600">Kéo thiết bị từ thanh công cụ vào canvas</text><text x="450" y="255" text-anchor="middle" fill="var(--faint)" font-size="12">Hoặc bấm vào thiết bị trên thanh công cụ để thêm nhanh</text>`;
  svg.innerHTML=links+devs+hint;lab3dRefreshPingOptions();
}
function lab3dRenderInspector(d){
  const host=document.getElementById('lab-editor');if(!host)return;
  if(!d){host.innerHTML=`<div class="card-title">${icon('edit')} Thuộc tính thiết bị</div><div class="nw3-empty-inspector"><div class="nw3-empty-icon">◇</div><b>Chưa chọn thiết bị</b><span>Chọn một thiết bị trên mô hình 3D để xem cấu hình, thông tin và các cổng kết nối.</span></div>`;return}
  const used=lab3dUsedPorts(d.id),total=lab3dPortCount(d.type);
  const tabs=[['config','Cấu hình'],['info','Thông tin'],['ports','Cổng']];
  let body='';
  if(lab3dInspectorTab==='config')body=`<div class="nw3-device-hero"><div class="nw3-device-mini" style="--device-color:${DEV_TYPES[d.type].hex}">${icon(d.type==='router'?'router':d.type==='server'?'server':d.type==='switch'?'network':d.type==='firewall'?'shield':d.type==='internet'?'globe':'monitor')}</div><div><b>${esc(d.name)}</b><span class="nw3-device-status"><i></i> Sẵn sàng cấu hình</span></div></div>
    <div class="nw3-form-grid"><div class="field"><label for="lab3d-name">Tên thiết bị</label><input id="lab3d-name" maxlength="36" value="${esc(d.name)}"></div><div class="field"><label for="lab3d-ip">Địa chỉ IP / Prefix</label><input id="lab3d-ip" class="mono" placeholder="192.168.1.10/24" value="${esc(d.ip||'')}"></div><div class="field"><label for="lab3d-gateway">Default Gateway</label><input id="lab3d-gateway" class="mono" placeholder="192.168.1.1" value="${esc(d.gateway||'')}"></div><div class="field"><label for="lab3d-mac">MAC Address</label><input id="lab3d-mac" class="mono" placeholder="00:1A:2B:3C:4D:5E" value="${esc(d.mac||'')}"></div></div><button type="button" class="btn btn-primary btn-block" id="lab3d-apply">${icon('check')} Lưu cấu hình</button><p class="nw3-field-hint">Switch lớp 2 có thể để trống IP nếu không quản trị từ xa.</p>`;
  else if(lab3dInspectorTab==='info')body=`<div class="nw3-info-list"><div><span>Loại thiết bị</span><b>${esc(LAB3D_LABELS[d.type]||d.type)}</b></div><div><span>Device ID</span><b class="mono">${esc(d.id)}</b></div><div><span>Địa chỉ IP</span><b class="mono">${esc(d.ip||'Chưa cấu hình')}</b></div><div><span>Số kết nối</span><b>${used.length}</b></div><div><span>Model minh họa</span><b>NetWiz ${String(d.type).toUpperCase()}-01</b></div><div><span>Trạng thái</span><b class="text-success">Sẵn sàng</b></div></div>`;
  else body=`<div class="nw3-port-list">${Array.from({length:total},(_,i)=>{const p=used[i];return `<div class="nw3-port-row"><span class="nw3-port-led ${p?'active':''}"></span><b>${lab3dPortName(d.type,i)}</b><span>${p?'Đã kết nối':'Chưa kết nối'}</span></div>`}).join('')}</div><p class="nw3-field-hint">Trạng thái cổng được suy ra từ các dây đang nối trong topology.</p>`;
  host.innerHTML=`<div class="card-title">${icon('edit')} Thuộc tính thiết bị <button type="button" class="nw3-close-inspector" id="lab3d-deselect" aria-label="Bỏ chọn">×</button></div><div class="nw3-inspector-tabs">${tabs.map(([k,t])=>`<button type="button" data-inspector-tab="${k}" class="${lab3dInspectorTab===k?'active':''}">${t}</button>`).join('')}</div>${body}`;
  host.querySelectorAll('[data-inspector-tab]').forEach(b=>b.onclick=()=>{lab3dInspectorTab=b.dataset.inspectorTab;lab3dRenderInspector(d)});
  const close=host.querySelector('#lab3d-deselect');if(close)close.onclick=()=>{lab3dSelected=null;labState.selected=null;renderSelection();};
  const apply=host.querySelector('#lab3d-apply');if(apply)apply.onclick=async()=>{
    const name=host.querySelector('#lab3d-name').value.trim(),ip=host.querySelector('#lab3d-ip').value.trim(),gateway=host.querySelector('#lab3d-gateway').value.trim(),mac=host.querySelector('#lab3d-mac').value.trim();
    if(!name){toast('Tên thiết bị không được để trống.','error');return}
    if(ip){const m=ip.match(/^((?:\d{1,3}\.){3}\d{1,3})\/(\d{1,2})$/);if(!m||!validIp(m[1])||Number(m[2])>32){toast('IP/prefix không hợp lệ. Ví dụ 192.168.1.10/24','error');return}}
    if(gateway&&!validIp(gateway)){toast('Default Gateway không hợp lệ.','error');return}
    if(mac&&!/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/i.test(mac)){toast('MAC Address cần có dạng 00:1A:2B:3C:4D:5E.','error');return}
    d.name=name;d.ip=ip;d.gateway=gateway;d.mac=mac;await saveLab();lab3dRenderScene();lab3dRenderInspector(d);lab3dSync2D();lab3dDiagnostics();toast('Đã lưu cấu hình thiết bị.','success');lab3dLog(`Đã cập nhật cấu hình ${name}.`,'success');
  };
}
function renderSelection(){
  if(labState.selected&&labState.devices.some(d=>d.id===labState.selected))lab3dSelected=labState.selected;
  if(lab3dSelected&&!labState.devices.some(d=>d.id===lab3dSelected))lab3dSelected=null;
  lab3dRenderInspector(labState.devices.find(d=>d.id===lab3dSelected)||null);
  if(lab3dNodes)lab3dNodes.forEach((root,id)=>{root.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive&&!o.userData.led){o.material.emissiveIntensity=id===lab3dSelected?.48:.10}})});
}

function lab3dMat(THREE,color,metalness=.22,roughness=.42,extra={}){return new THREE.MeshStandardMaterial({color,metalness,roughness,...extra})}
function lab3dBox(THREE,parent,w,h,d,color,x=0,y=0,z=0,opts={}){
  const g=new THREE.BoxGeometry(w,h,d),m=lab3dMat(THREE,color,opts.metalness??.22,opts.roughness??.42,opts.extra||{}),o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
}
function lab3dCylinder(THREE,parent,r1,r2,h,color,x=0,y=0,z=0,rotX=0,rotZ=0){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,24),lab3dMat(THREE,color,.4,.32));o.position.set(x,y,z);o.rotation.set(rotX,0,rotZ);o.castShadow=true;parent.add(o);return o}
function lab3dLed(THREE,parent,x,y,z,color=0x22c55e){const o=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.8,roughness:.25}));o.position.set(x,y,z);o.userData.led=true;parent.add(o);return o}
function lab3dPlatform(THREE,g,color){lab3dBox(THREE,g,1.45,.12,1.08,0xdce8fb,0,.08,0,{metalness:.12,roughness:.3});lab3dBox(THREE,g,1.32,.045,.95,0xffffff,0,.16,0,{metalness:.1,roughness:.28});const rim=lab3dBox(THREE,g,1.46,.025,1.09,color,0,.025,0,{metalness:.35,roughness:.3});rim.material.transparent=true;rim.material.opacity=.24;}
function lab3dMakeModel(THREE,d){
  const root=V3.part('lab-device');root.userData.deviceId=d.id;const group=new THREE.Group();root.add(group);const c=LAB3D_COLORS[d.type]||0x2563eb;
  lab3dPlatform(THREE,group,c);
  if(d.type==='pc'){
    lab3dBox(THREE,group,.76,.48,.1,0x17243b,0,.82,-.16);lab3dBox(THREE,group,.66,.37,.025,0x0c65d7,0,.84,-.105,{extra:{emissive:0x0754bd,emissiveIntensity:.35}});lab3dBox(THREE,group,.09,.3,.08,0x8fa7c9,0,.48,-.16);lab3dBox(THREE,group,.38,.045,.25,0xaab8ce,0,.23,-.12);lab3dBox(THREE,group,.32,.25,.46,0x26354e,.48,.35,.12);lab3dBox(THREE,group,.25,.015,.35,0x5c7192,.48,.48,.12);lab3dLed(THREE,group,.59,.35,.36,c);
  }else if(d.type==='laptop'){
    lab3dBox(THREE,group,.9,.07,.65,0x71849f,0,.28,.08);
    const screen=new THREE.Group();screen.position.set(0,.32,-.23);screen.rotation.x=-.16;group.add(screen);lab3dBox(THREE,screen,.88,.55,.065,0x17243b,0,.28,0);lab3dBox(THREE,screen,.78,.45,.018,0x087bd8,0,.28,.04,{extra:{emissive:0x087bd8,emissiveIntensity:.42}});for(let i=0;i<5;i++)lab3dBox(THREE,group,.7,.008,.025,0x9eacc2,0,.32+i*.012,-.07);
  }else if(d.type==='switch'){
    lab3dBox(THREE,group,1.12,.22,.68,0x1d3554,0,.42,0);lab3dBox(THREE,group,1.04,.05,.58,0x315a83,0,.55,0);for(let i=0;i<8;i++){const x=-.45+i*.13;lab3dBox(THREE,group,.085,.075,.035,0x101d30,x,.42,.36);lab3dLed(THREE,group,x,.52,.39,i%3===0?0x22c55e:0x06b6d4)}
  }else if(d.type==='router'){
    lab3dBox(THREE,group,1.02,.25,.72,0x1b2d49,0,.38,0);lab3dBox(THREE,group,.92,.055,.62,0x1476d4,0,.53,0);for(let i=0;i<3;i++){const x=-.38+i*.38;lab3dCylinder(THREE,group,.025,.035,.66,0x18283c,x,.87,-.22,-.12,0);lab3dLed(THREE,group,x,.55,.34,0x34d399)}
  }else if(d.type==='server'){
    lab3dBox(THREE,group,.78,1.15,.72,0x27344b,0,.77,0);lab3dBox(THREE,group,.69,1.03,.04,0x3d506e,0,.77,.38);for(let i=0;i<4;i++){const y=.38+i*.23;lab3dBox(THREE,group,.57,.17,.035,0x18243a,0,y,.415);lab3dBox(THREE,group,.42,.035,.018,0x8799b3,-.04,y,.44);lab3dLed(THREE,group,.24,y,.45,0x22c55e)}
  }else if(d.type==='firewall'){
    lab3dBox(THREE,group,1.0,.36,.65,0xa83232,0,.42,0);lab3dBox(THREE,group,.9,.04,.55,0xf05b52,0,.62,0);for(let i=0;i<4;i++){lab3dBox(THREE,group,.13,.1,.04,0x692222,-.32+i*.21,.42,.35);lab3dLed(THREE,group,-.32+i*.21,.55,.37,0xffc15a)}
  }else if(d.type==='printer'){
    lab3dBox(THREE,group,.82,.42,.58,0x71829a,0,.48,0);lab3dBox(THREE,group,.62,.05,.38,0x263a55,0,.72,-.02);lab3dBox(THREE,group,.48,.04,.35,0xffffff,0,.82,-.24);lab3dBox(THREE,group,.58,.04,.22,0xcbd7e8,0,.3,.32);lab3dLed(THREE,group,.3,.56,.3,0x22c55e);
  }else if(d.type==='ap'){
    lab3dCylinder(THREE,group,.42,.42,.16,0xf3f7fd,0,.42,0);lab3dCylinder(THREE,group,.34,.34,.04,0x1478d4,0,.52,0);lab3dLed(THREE,group,0,.56,0,0x4ade80);for(let i=0;i<3;i++){const x=-.24+i*.24;lab3dCylinder(THREE,group,.015,.02,.42,0x263952,x,.78,-.15,-.1,0)}
  }else if(d.type==='internet'){
    const globe=new THREE.Mesh(new THREE.SphereGeometry(.46,28,20),new THREE.MeshStandardMaterial({color:0x1688ed,metalness:.22,roughness:.28,emissive:0x0757b5,emissiveIntensity:.16}));globe.position.set(0,.86,0);globe.castShadow=true;group.add(globe);const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.018,8,48),lab3dMat(THREE,0x8bd7ff,.55,.25));ring.position.set(0,.86,0);ring.rotation.x=Math.PI/2;group.add(ring);lab3dLed(THREE,group,0,.42,.42,0x34d399);
  }
  const label=document.createElement('div');label.className='nw3-device-label';label.innerHTML=`<b>${esc(d.name)}</b><span>${esc(d.ip||'Chưa đặt IP')}</span>`;const tag=new THREE.CSS2DObject(label);tag.position.set(0,d.type==='server'?1.55:1.28,0);root.add(tag);
  return root;
}
function lab3dDisposeGroup(group){if(!group)return;group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});}
function lab3dBuildLinks(){
  if(!lab3dStage||!lab3dSceneRoot)return;const THREE=lab3dStage.THREE;
  const old=lab3dSceneRoot.getObjectByName('connections');if(old){lab3dSceneRoot.remove(old);lab3dDisposeGroup(old)}
  const linksRoot=new THREE.Group();linksRoot.name='connections';lab3dSceneRoot.add(linksRoot);const curves=[];
  labState.links.forEach((l,index)=>{
    const a=labState.devices.find(d=>d.id===l.a),b=labState.devices.find(d=>d.id===l.b);if(!a||!b)return;
    const pa=lab3dToWorld(a),pb=lab3dToWorld(b);const p1=new THREE.Vector3(pa.x,.34,pa.z),p2=new THREE.Vector3(pb.x,.34,pb.z);const lift=new THREE.Vector3((pa.x+pb.x)/2,.48,(pa.z+pb.z)/2);
    const curve=new THREE.QuadraticBezierCurve3(p1,lift,p2);const active=lab3dPacketRun?.path?.some((id,i)=>i<lab3dPacketRun.path.length-1&&((id===l.a&&lab3dPacketRun.path[i+1]===l.b)||(id===l.b&&lab3dPacketRun.path[i+1]===l.a)));
    const outer=new THREE.Mesh(new THREE.TubeGeometry(curve,28,.075,8,false),new THREE.MeshBasicMaterial({color:active?0x22c55e:0x54aaff,transparent:true,opacity:.24}));outer.userData.linkIndex=index;linksRoot.add(outer);
    const inner=new THREE.Mesh(new THREE.TubeGeometry(curve,28,.024,8,false),new THREE.MeshStandardMaterial({color:active?0x22c55e:0x1188ef,metalness:.25,roughness:.25,emissive:active?0x16a34a:0x0565d2,emissiveIntensity:.42}));inner.userData.linkIndex=index;linksRoot.add(inner);
    const bead=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),new THREE.MeshBasicMaterial({color:active?0x86efac:0x9be7ff}));linksRoot.add(bead);curves.push({curve,bead,offset:index*.21});
  });
  lab3dStage._linkCurves=curves;
}
function lab3dRenderScene(){
  if(!lab3dStage||!lab3dSceneRoot)return;const THREE=lab3dStage.THREE;
  const old=lab3dSceneRoot.getObjectByName('devices');if(old){V3.dropLabels(old);lab3dSceneRoot.remove(old);lab3dDisposeGroup(old)}
  const devicesRoot=new THREE.Group();devicesRoot.name='devices';lab3dSceneRoot.add(devicesRoot);lab3dNodes=new Map();
  labState.devices.forEach(d=>{const model=lab3dMakeModel(THREE,d);const p=lab3dToWorld(d);model.position.set(p.x,0,p.z);devicesRoot.add(model);lab3dNodes.set(d.id,model)});
  lab3dBuildLinks();renderSelection();lab3dUpdateStats();lab3dDiagnostics();
}
function lab3dSelect(id){lab3dSelected=id;labState.selected=id;lab3dInspectorTab='config';renderSelection();const d=labState.devices.find(x=>x.id===id);lab3dRenderInspector(d||null);if(d)lab3dLog(`Đã chọn ${d.name}.`,'info')}
function lab3dCreateDevice(type,world){
  if(!DEV_TYPES[type])return;const count=labState.devices.filter(d=>d.type===type).length+1;
  const ipMap={pc:`192.168.1.${10+count}/24`,laptop:`192.168.1.${30+count}/24`,server:'10.0.0.20/24',router:'192.168.1.1/24',printer:'192.168.1.50/24',ap:'192.168.1.2/24'};
  const pos=world||{x:Math.random()*8-4,z:Math.random()*5-2.5};const c=lab3dToCanvas(pos);
  const d={id:uid(),type,name:`${DEV_TYPES[type].label} ${count}`,x:lab3dClamp(c.x,50,850),y:lab3dClamp(c.y,45,410),ip:ipMap[type]||''};labState.devices.push(d);lab3dSelected=d.id;labState.selected=d.id;saveLab();lab3dRenderScene();lab3dRenderInspector(d);lab3dSync2D();lab3dUpdateStats();lab3dLog(`Đã thêm ${d.name} vào mô hình.`,'success');toast(`Đã thêm ${d.name}`,'success');
}
function lab3dRemoveDevice(id){const d=labState.devices.find(x=>x.id===id);if(!d)return;labState.devices=labState.devices.filter(x=>x.id!==id);labState.links=labState.links.filter(l=>l.a!==id&&l.b!==id);if(lab3dSelected===id){lab3dSelected=null;labState.selected=null}if(lab3dWireFrom===id)lab3dWireFrom=null;saveLab();lab3dRenderScene();lab3dRenderInspector(null);lab3dSync2D();lab3dUpdateStats();lab3dLog(`Đã xóa ${d.name} và các dây liên quan.`,'warning');}
function lab3dAddLink(aId,bId){
  if(aId===bId)return toast('Không thể nối thiết bị với chính nó.','error');
  const exists=labState.links.some(l=>(l.a===aId&&l.b===bId)||(l.a===bId&&l.b===aId));if(exists)return toast('Hai thiết bị này đã được nối.','error');
  const a=labState.devices.find(d=>d.id===aId),b=labState.devices.find(d=>d.id===bId);if(!a||!b)return;
  const usedA=lab3dUsedPorts(aId).length,usedB=lab3dUsedPorts(bId).length;
  if(usedA>=lab3dPortCount(a.type)||usedB>=lab3dPortCount(b.type))return toast('Thiết bị đã hết cổng kết nối khả dụng.','error');
  const link={a:aId,b:bId,portA:lab3dPortName(a.type,usedA),portB:lab3dPortName(b.type,usedB)};labState.links.push(link);saveLab();lab3dRenderScene();lab3dSync2D();lab3dRenderInspector(a);lab3dLog(`Đã nối ${a.name} (${link.portA}) ↔ ${b.name} (${link.portB}).`,'success');toast('Đã nối dây thành công.','success');
}
function lab3dRemoveLink(index){const link=labState.links[index];if(!link)return;labState.links.splice(index,1);saveLab();lab3dRenderScene();lab3dSync2D();if(lab3dSelected)lab3dRenderInspector(labState.devices.find(d=>d.id===lab3dSelected)||null);lab3dLog('Đã xóa dây kết nối.','warning');toast('Đã xóa kết nối.','info')}
function lab3dUpdatePacketInspector(path){
  const host=document.getElementById('lab3d-packet-info');if(!host)return;if(!path||path.length<2){host.innerHTML='<span class="muted small">Chưa có gói tin để phân tích.</span>';return;}
  const nodes=path.map(id=>labState.devices.find(d=>d.id===id)).filter(Boolean),a=nodes[0],b=nodes[nodes.length-1],routers=nodes.slice(1,-1).filter(d=>d.type==='router').length;
  host.innerHTML=`<div><span>Protocol</span><b>ICMP · mô phỏng</b></div><div><span>Source IP</span><b class="mono">${esc(a?.ip||'Chưa đặt IP')}</b></div><div><span>Destination IP</span><b class="mono">${esc(b?.ip||'Chưa đặt IP')}</b></div><div><span>Hop qua Router</span><b>${routers}</b></div><div><span>Số liên kết</span><b>${nodes.length-1}</b></div><div class="nw3-packet-route"><span>Đường đi</span><b>${nodes.map(d=>esc(d.name)).join(' → ')}</b></div><small>TTL chỉ là minh họa (64 − số Router trung gian); đây không phải gói tin được gửi qua mạng thật.</small>`;
}
function lab3dStartPacket(path){
  if(!path||path.length<2)return;lab3dUpdatePacketInspector(path);lab3dPacketRun={path,index:0,t:0,playing:true,speed:Number(document.getElementById('lab3d-speed')?.value||1)};
  lab3dSetResult('Đang truyền gói tin',`${path.map(id=>labState.devices.find(d=>d.id===id)?.name||'').join(' → ')}`,'running');lab3dLog('ICMP Echo Request bắt đầu di chuyển qua topology.','info');lab3dBuildLinks();
}
function lab3dUpdatePacket(dt){
  if(!lab3dStage||!lab3dPacketRun||!lab3dPacketRun.playing)return;const run=lab3dPacketRun;
  run.t+=dt*(.72*run.speed);if(run.t>=1){run.t=0;run.index++;if(run.index>=run.path.length-1){run.playing=false;lab3dSetResult('Gói tin đã đến đích','Đường đi mô phỏng đã hoàn tất. Kết quả dựa trên logic topology hiện tại.','success');lab3dLog('ICMP Echo Reply: mô phỏng hoàn tất.','success');return}}
  const a=labState.devices.find(d=>d.id===run.path[run.index]),b=labState.devices.find(d=>d.id===run.path[run.index+1]);if(!a||!b)return;
  const pa=lab3dToWorld(a),pb=lab3dToWorld(b);if(!lab3dPacket){const THREE=lab3dStage.THREE;lab3dPacket=new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),new THREE.MeshStandardMaterial({color:0xffd44d,emissive:0xf59e0b,emissiveIntensity:1.7}));lab3dSceneRoot.add(lab3dPacket)}
  lab3dPacket.visible=true;lab3dPacket.position.set(pa.x+(pb.x-pa.x)*run.t,.72,pa.z+(pb.z-pa.z)*run.t);
}
function lab3dSetupScene(){
  const host=document.getElementById('lab3d-host');if(!host||!V3.webgl())throw new Error('Trình duyệt hoặc thiết bị chưa hỗ trợ WebGL.');
  return V3.load().then(()=>{
    if(lab3dStage)lab3dStage.dispose();
    lab3dStage=V3.Stage(host,{label:'Mô hình Lab topology 3D. Kéo để xoay, cuộn để phóng to.',ground:9,groundY:-.02,camera:{pos:[8,9,11],target:[0,.1,0]},maxD:28,minD:5});
    const THREE=lab3dStage.THREE;lab3dStage.renderer.shadowMap.enabled=true;lab3dStage.renderer.shadowMap.type=THREE.PCFSoftShadowMap;lab3dStage.scene.traverse(o=>{if(o.isDirectionalLight){o.castShadow=true;o.shadow.mapSize.set(1024,1024)}});lab3dSceneRoot=new THREE.Group();lab3dStage.scene.add(lab3dSceneRoot);
    lab3dPacket=null;lab3dRenderScene();
    lab3dStage.onFrame=(dt,t)=>{
      (lab3dStage._linkCurves||[]).forEach((p,i)=>{p.bead.position.copy(p.curve.getPoint(V3.reduced()?.5:(t*.17+p.offset)%1));});
      if(!V3.reduced())lab3dUpdatePacket(dt);
      if(lab3dSelected&&!V3.reduced()&&lab3dNodes.has(lab3dSelected)){const selected=lab3dNodes.get(lab3dSelected);selected.traverse(o=>{if(o.userData.led&&o.material&&o.material.emissive)o.material.emissiveIntensity=.9+Math.sin(t*4)*.55})}
    };
    lab3dBindSceneEvents(host);
  });
}
function lab3dBindSceneEvents(host){
  const canvas=lab3dStage.renderer.domElement,THREE=lab3dStage.THREE,raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),hitPoint=new THREE.Vector3();let drag=null;
  const cast=(e)=>{const r=canvas.getBoundingClientRect();pointer.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(pointer,lab3dStage.camera)};const pick=(e)=>{cast(e);const roots=[...lab3dNodes.values()];const hits=raycaster.intersectObjects(roots,true);for(const h of hits){let o=h.object;while(o&&!o.userData.deviceId)o=o.parent;if(o?.userData.deviceId)return o.userData.deviceId}return null};const pickLink=(e)=>{cast(e);const group=lab3dSceneRoot.getObjectByName('connections');if(!group)return -1;const hit=raycaster.intersectObjects(group.children,false).find(h=>Number.isInteger(h.object.userData.linkIndex));return hit?hit.object.userData.linkIndex:-1};
  const worldPoint=e=>{const r=canvas.getBoundingClientRect();pointer.set(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(pointer,lab3dStage.camera);return raycaster.ray.intersectPlane(plane,hitPoint)?hitPoint.clone():null};
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return;const id=pick(e);
    if(lab3dInteraction==='wire'&&id){e.preventDefault();if(!lab3dWireFrom){lab3dWireFrom=id;lab3dSelected=id;renderSelection();lab3dLog('Đã chọn đầu dây. Chọn thiết bị thứ hai để hoàn tất.','info')}else{lab3dAddLink(lab3dWireFrom,id);lab3dWireFrom=null}return}
    if(lab3dInteraction==='delete'){e.preventDefault();if(id)lab3dRemoveDevice(id);else{const linkIndex=pickLink(e);if(linkIndex>=0)lab3dRemoveLink(linkIndex)}return}
    if(id&&lab3dInteraction==='move'){
      const d=labState.devices.find(x=>x.id===id);const pt=worldPoint(e);if(!d||!pt)return;
      lab3dSelect(id);drag={id,offset:{x:pt.x-lab3dNodes.get(id).position.x,z:pt.z-lab3dNodes.get(id).position.z},start:{x:e.clientX,y:e.clientY},moved:false};lab3dStage.controls.enabled=false;canvas.setPointerCapture(e.pointerId);e.preventDefault();
    }
  });
  canvas.addEventListener('pointermove',e=>{if(!drag)return;const pt=worldPoint(e);if(!pt)return;const x=pt.x-drag.offset.x,z=pt.z-drag.offset.z;const c=lab3dToCanvas({x,z});const d=labState.devices.find(x=>x.id===drag.id);const root=lab3dNodes.get(drag.id);if(!d||!root)return;d.x=lab3dClamp(c.x,50,850);d.y=lab3dClamp(c.y,45,410);const p=lab3dToWorld(d);root.position.set(p.x,0,p.z);drag.moved=Math.hypot(e.clientX-drag.start.x,e.clientY-drag.start.y)>4;});
  const end=()=>{if(!drag)return;lab3dStage.controls.enabled=true;if(drag.moved){saveLab();lab3dBuildLinks();lab3dSync2D();lab3dLog('Đã cập nhật vị trí thiết bị.','success')}drag=null};
  canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
  canvas.addEventListener('dblclick',e=>{const id=pick(e);if(id){lab3dSelect(id);lab3dStage.setView([lab3dNodes.get(id).position.x+4,5,lab3dNodes.get(id).position.z+5],[lab3dNodes.get(id).position.x,.3,lab3dNodes.get(id).position.z])}});
  hostDropSetup(host.parentElement,host);
}
function hostDropSetup(shell,host){
  shell.addEventListener('dragover',e=>{e.preventDefault();shell.classList.add('drag-over')});shell.addEventListener('dragleave',e=>{if(!shell.contains(e.relatedTarget))shell.classList.remove('drag-over')});shell.addEventListener('drop',e=>{e.preventDefault();shell.classList.remove('drag-over');const type=e.dataTransfer.getData('text/plain');if(!DEV_TYPES[type]||!lab3dStage)return;const canvas=host.querySelector('canvas');if(!canvas)return;const r=canvas.getBoundingClientRect(),THREE=lab3dStage.THREE,ray=new THREE.Raycaster(),p=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1),plane=new THREE.Plane(new THREE.Vector3(0,1,0),0),out=new THREE.Vector3();ray.setFromCamera(p,lab3dStage.camera);const w=ray.ray.intersectPlane(plane,out);lab3dCreateDevice(type,w?{x:w.x,z:w.z}:null)});
}
function lab3dSetMode(mode){
  lab3dMode=mode;localStorage.setItem('netwiz-lab-mode',mode);if(mode==='3D'&&labState?.selected&&labState.devices.some(d=>d.id===labState.selected))lab3dSelected=labState.selected;const w=document.getElementById('lab3d-workspace');if(w)w.dataset.mode=mode;
  const two=document.getElementById('lab-canvas-wrap'),three=document.getElementById('lab3d-scene-shell');if(two)two.hidden=mode!=='2D';if(three)three.hidden=mode!=='3D';
  document.getElementById('lab-mode-2d')?.classList.toggle('active',mode==='2D');document.getElementById('lab-mode-3d')?.classList.toggle('active',mode==='3D');
  if(mode==='3D'&&!lab3dStage)lab3dSetupScene().catch(err=>{toast('Không thể khởi tạo 3D: '+err.message,'error');lab3dSetMode('2D')});
  if(mode==='3D'&&lab3dStage){setTimeout(()=>{lab3dStage.renderer.setSize(document.getElementById('lab3d-host').clientWidth,document.getElementById('lab3d-host').clientHeight);lab3dRenderScene()},60)}
}
function lab3dAutoLayout(){
  if(!labState.devices.length)return toast('Hãy thêm thiết bị trước khi sắp xếp.','info');
  const center=labState.devices.find(d=>d.type==='router')||labState.devices.find(d=>d.type==='switch')||labState.devices[0];const rest=labState.devices.filter(d=>d!==center);center.x=450;center.y=240;
  rest.forEach((d,i)=>{const a=-Math.PI/2+i/rest.length*Math.PI*2;d.x=Math.round(450+Math.cos(a)*260);d.y=Math.round(240+Math.sin(a)*155)});
  saveLab();lab3dSync2D();lab3dRenderScene();lab3dLog('Đã tự động sắp xếp topology quanh thiết bị trung tâm.','success');toast('Đã sắp xếp mô hình.','success');
}
function lab3dBindControls(){
  document.getElementById('lab-mode-2d').onclick=()=>lab3dSetMode('2D');document.getElementById('lab-mode-3d').onclick=()=>lab3dSetMode('3D');
  document.querySelectorAll('.tool-btn[data-mode]').forEach(b=>b.onclick=()=>{labState.mode=b.dataset.mode;labState.wireFrom=null;lab3dInteraction=b.dataset.mode;lab3dWireFrom=null;document.querySelectorAll('.tool-btn[data-mode]').forEach(x=>x.classList.toggle('active',x===b));const note={move:'Chọn và kéo thiết bị để di chuyển.',wire:'Chọn lần lượt hai thiết bị để nối dây.',delete:'Chọn thiết bị trên mô hình để xóa.'};lab3dLog(note[lab3dInteraction],'info');toast(note[lab3dInteraction],'info')});
  document.getElementById('lab3d-reset').onclick=()=>lab3dStage?.resetView();
  document.getElementById('lab3d-fullscreen').onclick=()=>{const el=document.getElementById('lab3d-scene-shell');if(!document.fullscreenElement)el.requestFullscreen?.();else document.exitFullscreen?.()};
  document.getElementById('lab3d-auto').onclick=lab3dAutoLayout;
  document.getElementById('lab3d-save').onclick=async()=>{await saveLab();toast('Topology đã được lưu.','success');lab3dLog('Đã lưu topology vào dữ liệu NetWiz.','success')};
  document.getElementById('lab3d-play').onclick=()=>{if(lab3dPacketRun){lab3dPacketRun.playing=true;lab3dPacketRun.speed=Number(document.getElementById('lab3d-speed').value);lab3dSetResult('Đang chạy mô phỏng','Tiếp tục phát gói tin trên đường truyền.','running')}else{const a=document.getElementById('ping-a').value,b=document.getElementById('ping-b').value;const path=labPath(a,b);if(path)lab3dStartPacket(path);else toast('Hãy kiểm tra kết nối trước hoặc tạo đường đi giữa hai thiết bị.','info')}};
  document.getElementById('lab3d-pause').onclick=()=>{if(lab3dPacketRun)lab3dPacketRun.playing=false;lab3dSetResult('Đã tạm dừng','Nhấn Bắt đầu để tiếp tục mô phỏng.','ready')};
  document.getElementById('lab3d-step').onclick=()=>{if(!lab3dPacketRun){const path=labPath(document.getElementById('ping-a').value,document.getElementById('ping-b').value);if(path)lab3dStartPacket(path);else return toast('Chưa có đường đi để mô phỏng.','info')}if(lab3dPacketRun){lab3dPacketRun.playing=false;lab3dPacketRun.t=0;lab3dPacketRun.index=Math.min(lab3dPacketRun.index+1,lab3dPacketRun.path.length-2);const aa=labState.devices.find(d=>d.id===lab3dPacketRun.path[lab3dPacketRun.index]),bb=labState.devices.find(d=>d.id===lab3dPacketRun.path[lab3dPacketRun.index+1]);if(aa&&bb&&lab3dStage){const THREE=lab3dStage.THREE,pa=lab3dToWorld(aa),pb=lab3dToWorld(bb);if(!lab3dPacket){lab3dPacket=new THREE.Mesh(new THREE.SphereGeometry(.14,16,12),new THREE.MeshStandardMaterial({color:0xffd44d,emissive:0xf59e0b,emissiveIntensity:1.7}));lab3dSceneRoot.add(lab3dPacket)}lab3dPacket.visible=true;lab3dPacket.position.set(pa.x,.72,pa.z)}lab3dSetResult('Đang xem từng bước',`Gói tin đang ở chặng ${lab3dPacketRun.index+1}/${lab3dPacketRun.path.length-1}.`,'running')}};
  document.getElementById('lab3d-reset-sim').onclick=()=>{lab3dPacketRun=null;if(lab3dPacket)lab3dPacket.visible=false;lab3dSetResult('Đã đặt lại mô phỏng','Chọn máy gửi và máy nhận để kiểm tra kết nối.','ready');lab3dBuildLinks()};
  document.getElementById('lab3d-speed').onchange=e=>{if(lab3dPacketRun)lab3dPacketRun.speed=Number(e.target.value)};
  const ping=document.getElementById('ping-btn'),legacy=ping.onclick;ping.onclick=()=>{legacy?.();const a=ping?document.getElementById('ping-a').value:'',b=document.getElementById('ping-b').value,out=document.getElementById('ping-result');if(out.classList.contains('ok')){const path=labPath(a,b);if(path){lab3dStartPacket(path);lab3dSetResult('Kết nối thành công','Gói tin đang di chuyển theo đường đi đã xác định.','success')}}else if(out.classList.contains('bad')){lab3dPacketRun=null;if(lab3dPacket)lab3dPacket.visible=false;lab3dSetResult('Kết nối thất bại','Không tìm thấy đường đi hoặc cấu hình mạng chưa phù hợp.','error');lab3dLog('Ping thất bại. Kiểm tra kết nối vật lý và cấu hình IP.','error')}else if(out.classList.contains('warn')){lab3dSetResult('Cần kiểm tra thêm','Đường đi có cảnh báo. Xem chi tiết ở khung kết quả.','warning')}};
}

BINDS.lab = async () => {
  await lab3dOriginalBind();
  lab3dInteraction='move';lab3dWireFrom=null;lab3dSelected=null;lab3dInspectorTab='config';lab3dPacketRun=null;
  lab3dBindControls();lab3dUpdateStats();lab3dDiagnostics();
  const svg=document.getElementById('lab-svg');
  if(lab3dObserver)lab3dObserver.disconnect();
  if(svg){lab3dObserver=new MutationObserver(()=>{clearTimeout(lab3dBuildTimer);lab3dBuildTimer=setTimeout(()=>{lab3dUpdateStats();lab3dDiagnostics();if(lab3dStage)lab3dRenderScene()},90)});lab3dObserver.observe(svg,{childList:true,subtree:true});}
  if(lab3dMode==='3D'){
    try{await lab3dSetupScene()}catch(err){console.warn('NetWiz 3D Lab fallback:',err);if(lab3dStage){try{lab3dStage.dispose()}catch(e){}lab3dStage=null;lab3dSceneRoot=null;lab3dNodes=new Map()}lab3dSetMode('2D');toast('Thiết bị chưa khởi tạo được 3D. Đã chuyển sang chế độ 2D.','warning')}
  }
};

window.addEventListener('hashchange',()=>{const route=String(location.hash||'').replace(/^#\/?/,'').split(/[./?]/)[0];if(route!=='lab'&&lab3dStage){try{lab3dStage.dispose()}catch(e){}lab3dStage=null;lab3dSceneRoot=null;lab3dNodes=new Map();lab3dPacket=null;if(lab3dObserver)lab3dObserver.disconnect();lab3dObserver=null}});
