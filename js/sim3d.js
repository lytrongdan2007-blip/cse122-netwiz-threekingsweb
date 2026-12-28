'use strict';
/* NetWiz – 3D packet simulation layer. Uses the existing OSI step model and SIM_NODES/SIM_LINKS. */
const _nwSimView2D = VIEWS.sim;
const _nwSimBind2D = BINDS.sim;
let nwSimMode = '3d';
let nwSimSelection = {from:'PCA',to:'SRV'};
let nwSimProtocol = 'TCP';
let nwSimCleanup = null;

VIEWS.sim = async function(){
  const html = await _nwSimView2D();
  if(simState){
    simState.sender = nwSimSelection.from;
    simState.receiver = nwSimSelection.to;
    simState.steps = buildSimSteps(simState.sender,simState.receiver);
    simState.idx = -1;
  }
  const modeBar = `<div class="sim3d-modebar"><div><b>Không gian mô phỏng</b><span class="small text-muted">Quan sát đường đi của gói tin trong mô hình mạng 3D.</span></div><div class="sim3d-mode-switch" role="group" aria-label="Chế độ mô phỏng"><button type="button" id="sim-mode-2d" class="${nwSimMode==='2d'?'active':''}">2D sơ đồ</button><button type="button" id="sim-mode-3d" class="${nwSimMode==='3d'?'active':''}">3D tương tác</button></div></div>`;
  let out = html.replace('  <div class="sim-layout">', `  ${modeBar}\n  <div class="sim-layout ${nwSimMode==='3d'?'sim3d-layout':''}">`);
  if(nwSimMode==='3d'){
    out = out.replace('<svg id="sim-svg" viewBox="0 0 960 300"></svg>', '<div id="sim3d-view" class="sim3d-stage" role="img" aria-label="Mô hình 3D truyền gói tin. Kéo để xoay, cuộn để phóng to."></div>');
    out = out.replace('<div class="sim-controls">', `<div class="sim3d-readout"><div class="sim3d-step-title" id="sim3d-step-title">Sẵn sàng mô phỏng</div><p id="sim3d-step-description">Chọn máy gửi, máy nhận và giao thức, sau đó nhấn Play hoặc Từng bước.</p><div class="sim3d-layer-explode" id="sim3d-layer-explode">${OSI_LAYERS.slice().reverse().map(l=>`<span data-layer="${l.n}"><b>L${l.n}</b> ${l.name}</span>`).join('')}</div></div><div class="sim-controls">`);
    out = out.replace('<button class="btn btn-primary btn-sm" id="sim-play">', '<button class="btn btn-ghost btn-sm" id="sim-prev">⏮ Trước</button><button class="btn btn-primary btn-sm" id="sim-play">');
    out = out.replace('<span class="small mono" id="sim-speed-lbl"', '<select id="sim-protocol" class="sim3d-protocol" aria-label="Giao thức vận chuyển"><option value="TCP">TCP / HTTPS</option><option value="UDP">UDP / DNS</option></select><span class="small mono" id="sim-speed-lbl"');
    out = out.replace('<div class="sim-log" id="sim-log"', `<div class="sim3d-packet-card" id="sim3d-packet-card"><div class="card-title">${icon('file')} Packet Inspector <span class="badge badge-cyan">${nwSimProtocol}</span></div><div class="sim3d-packet-grid" id="sim3d-packet-fields"><div><small>Source IP</small><b>192.168.1.10</b></div><div><small>Destination IP</small><b>10.0.0.20</b></div><div><small>Source MAC</small><b>00:1A:2B:3C:4D:10</b></div><div><small>Destination MAC</small><b>00:1A:2B:3C:4D:01</b></div><div><small>Protocol</small><b>${nwSimProtocol}</b></div><div><small>TTL</small><b>64</b></div><div><small>Header</small><b>${nwSimProtocol==='TCP'?'TCP · 20 bytes':'UDP · 8 bytes'}</b></div><div><small>Payload</small><b>HTTP request / DNS query (minh họa)</b></div></div></div><div class="sim-log" id="sim-log"`);
  }
  return out;
};

function nwSimIp(node){
  if(!node)return '—';
  const match=String(node.ip||'').match(/(?:\d{1,3}\.){3}\d{1,3}/);
  if(match)return match[0];
  if(node.id==='R1')return '192.168.1.1 / 10.0.0.1';
  return 'Không gán IP (thiết bị L2)';
}
const NW_SIM_MAC={PCA:'00:1A:2B:3C:4D:10',PCB:'00:1A:2B:3C:4D:11',SW1:'00:1A:2B:3C:4D:01',R1:'00:1A:2B:3C:4D:02',SW2:'00:1A:2B:3C:4D:03',SRV:'00:1A:2B:3C:4D:20'};

async function nwSimBind3D(){
  if(nwSimCleanup){nwSimCleanup();nwSimCleanup=null}
  const from=$('#sim-from'),to=$('#sim-to');
  if(!from||!to)return;
  from.value=nwSimSelection.from;to.value=nwSimSelection.to;
  const mode2=$('#sim-mode-2d'),mode3=$('#sim-mode-3d');
  if(mode2)mode2.onclick=()=>{nwSimSelection={from:from.value,to:to.value};nwSimMode='2d';if(nwSimCleanup){nwSimCleanup();nwSimCleanup=null}render()};
  if(mode3)mode3.onclick=()=>{nwSimSelection={from:from.value,to:to.value};nwSimMode='3d';render()};
  if(nwSimMode!=='3d'){
    from.onchange=()=>{nwSimSelection.from=from.value;if(from.value===to.value){to.value=SIM_NODES.find(n=>n.id!==from.value&&['PCA','PCB','SRV'].includes(n.id)).id;nwSimSelection.to=to.value}render()};
    to.onchange=()=>{nwSimSelection.to=to.value;if(to.value===from.value){from.value=SIM_NODES.find(n=>n.id!==to.value&&['PCA','PCB','SRV'].includes(n.id)).id;nwSimSelection.from=from.value}render()};
    await _nwSimBind2D();return;
  }
  if(!V3.webgl()){
    nwSimMode='2d';toast('Thiết bị không hỗ trợ WebGL. Đã chuyển sang sơ đồ 2D.','info');render();return;
  }
  from.onchange=()=>{nwSimSelection.from=from.value;if(from.value===to.value){to.value=SIM_NODES.find(n=>n.id!==from.value&&['PCA','PCB','SRV'].includes(n.id)).id;nwSimSelection.to=to.value}render()};
  to.onchange=()=>{nwSimSelection.to=to.value;if(to.value===from.value){from.value=SIM_NODES.find(n=>n.id!==to.value&&['PCA','PCB','SRV'].includes(n.id)).id;nwSimSelection.from=from.value}render()};
  const protocol=$('#sim-protocol');if(protocol){protocol.value=nwSimProtocol;protocol.onchange=e=>{nwSimProtocol=e.target.value;updatePacket(-1)}}
  const speed=$('#sim-speed');if(speed){speed.value='1';$('#sim-speed-lbl').textContent='1.0×'}
  try{await V3.load()}catch(e){nwSimMode='2d';toast(e.message,'error');render();return}
  const host=$('#sim3d-view');if(!host)return;
  let stage;
  try{
    // Khung hẹp (thu phóng trình duyệt lớn / màn hình nhỏ) → lùi camera để không cắt thiết bị hai đầu.
    const aspect=(host.clientWidth||800)/(host.clientHeight||460),fit=Math.max(1,Math.min(2.2,1.6/aspect));
    stage=V3.Stage(host,{label:'Mô hình 3D mô phỏng đường đi của gói tin qua PC, Switch, Router và Server.',ground:8.5,groundY:-.78,camera:{pos:[0,6.2*fit,11.2*fit],target:[0,.3,0]},maxD:28,minD:5});
  }catch(err){
    console.warn('NetWiz packet 3D initialization failed:',err);
    nwSimMode='2d';
    toast('Không thể khởi tạo khung 3D ('+(err&&err.message||'lỗi không xác định')+'). Đã chuyển sang sơ đồ 2D; bấm "3D tương tác" để thử lại.','warning');
    render();
    return;
  }
  const THREE=stage.THREE;
  const nodeObjects={},positions={};
  const linkObjects=[];
  const route=simPath(nwSimSelection.from,nwSimSelection.to);
  const steps=buildSimSteps(nwSimSelection.from,nwSimSelection.to);
  simState.sender=nwSimSelection.from;simState.receiver=nwSimSelection.to;simState.steps=steps;simState.idx=-1;simState.speed=1;simState.playing=false;
  const posOf=n=>new THREE.Vector3((n.x-487.5)/60,.18,(n.y-170)/60);
  const lineMat=V3.mat(0x1678e8,.35,.3,{emissive:0x0b76ef,emissiveIntensity:.6});
  const glowMat=new THREE.MeshBasicMaterial({color:0x38bdf8,transparent:true,opacity:.20});
  SIM_NODES.forEach(n=>{
    const g=v3TopoNode(n.type);g.position.copy(posOf(n));g.scale.setScalar(n.type==='server'?1.15:1.05);stage.scene.add(g);nodeObjects[n.id]=g;positions[n.id]=posOf(n);
    const tag=document.createElement('div');tag.className='sim3d-device-tag';tag.innerHTML=`<b>${esc(n.name)}</b><small>${esc(n.ip)}</small>`;const label=new THREE.CSS2DObject(tag);label.position.set(0,1.25,0);g.add(label);
  });
  SIM_LINKS.forEach(([a,b])=>{
    const p=positions[a].clone(),q=positions[b].clone();p.y=.08;q.y=.08;const d=q.clone().sub(p),len=d.length();
    const cable=new THREE.Mesh(new THREE.CylinderGeometry(.045,.045,len,10),lineMat);cable.position.copy(p).add(q).multiplyScalar(.5);cable.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());stage.scene.add(cable);
    const glow=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,len,10),glowMat);glow.position.copy(cable.position);glow.quaternion.copy(cable.quaternion);stage.scene.add(glow);
    linkObjects.push({a,b,cable,glow});
  });
  const packet=new THREE.Group();
  const pm=V3.mat(0xfbbf24,.35,.2,{emissive:0xf59e0b,emissiveIntensity:1.5});
  const core=new THREE.Mesh(new THREE.BoxGeometry(.34,.28,.28),pm);const wire=new THREE.Mesh(new THREE.BoxGeometry(.46,.38,.38),new THREE.MeshBasicMaterial({color:0xffffff,wireframe:true,transparent:true,opacity:.8}));packet.add(core,wire);packet.position.copy(positions[nwSimSelection.from]);packet.position.y=1.05;stage.scene.add(packet);
  const pointLight=new THREE.PointLight(0xfbbf24,1.4,4);packet.add(pointLight);
  let activeNode=null,playing=false,manualAnimating=false,idx=-1,anim=null,wait=0,simSpeed=1,disposed=false;
  function highlightLayer(layer,dir){
    $$('.osi-cell-active,.osi-cell-done').forEach(c=>c.classList.remove('osi-cell-active','osi-cell-done'));
    OSI_LAYERS.forEach(l=>{const enc=$('#osi-enc-'+l.n),dec=$('#osi-dec-'+l.n);if(!enc)return;if(dir==='enc'&&l.n>=layer)enc.classList.add('osi-cell-done');if(dir==='dec'&&l.n<=layer)dec.classList.add('osi-cell-done');if(l.n===layer){if(dir==='enc')enc.classList.add('osi-cell-active');else if(dir==='dec')dec.classList.add('osi-cell-active');else{enc.classList.add('osi-cell-active');dec.classList.add('osi-cell-active')}}});
  }
  function updatePacket(stepIndex){
    const fromNode=SIM_NODES.find(n=>n.id===nwSimSelection.from),toNode=SIM_NODES.find(n=>n.id===nwSimSelection.to),step=steps[stepIndex];
    const pathNow=route.slice(0,Math.max(1,route.indexOf(step&&step.node)+1));
    const routerCount=pathNow.filter(id=>SIM_NODES.find(n=>n.id===id)?.type==='router').length;
    const nextHop=route.length>1?route[1]:nwSimSelection.to;
    const srcPort=nwSimProtocol==='TCP'?'51524':'53000',dstPort=nwSimProtocol==='TCP'?'443':'53';
    const payload=nwSimProtocol==='TCP'?'HTTPS GET /index.html':'DNS query A netwiz.edu.vn';
    const fields=[['Source IP',nwSimIp(fromNode)],['Destination IP',nwSimIp(toNode)],['Source MAC',NW_SIM_MAC[fromNode.id]||'Không áp dụng'],['Destination MAC',NW_SIM_MAC[nextHop]||'Không áp dụng'],['Protocol',nwSimProtocol],['TTL',String(64-routerCount)],['Source Port',srcPort],['Destination Port',dstPort],['Header',nwSimProtocol==='TCP'?'TCP 20 bytes + IPv4 20 bytes':'UDP 8 bytes + IPv4 20 bytes'],['Payload',payload]];
    const box=$('#sim3d-packet-fields');if(box)box.innerHTML=fields.map(([k,v])=>`<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('');
    const badge=$('#sim3d-packet-card .badge');if(badge)badge.textContent=nwSimProtocol;
    const layerBox=$('#sim3d-layer-explode');if(layerBox){$$('[data-layer]',layerBox).forEach(el=>{const n=+el.dataset.layer;el.classList.toggle('active',!!step&&n===step.layer);el.classList.toggle('done',!!step&&((step.dir==='enc'&&n>step.layer)||(step.dir==='dec'&&n<step.layer)))})}
    const title=$('#sim3d-step-title'),desc=$('#sim3d-step-description');
    if(title)title.textContent=step?`Bước ${stepIndex+1}/${steps.length} · ${SIM_NODES.find(n=>n.id===step.node)?.name||step.node} · OSI ${step.layer}`:'Sẵn sàng mô phỏng';
    if(desc)desc.textContent=step?step.log:'Chọn máy gửi, máy nhận và giao thức, sau đó nhấn Play hoặc Từng bước.';
    const prog=$('#sim-progress');if(prog)prog.textContent=`Bước ${Math.max(0,stepIndex+1)} / ${steps.length}`;
    const play=$('#sim-play');if(play)play.innerHTML=playing?icon('pause')+' Pause':icon('play')+' Play';
  }
  function setActiveNode(id){
    Object.entries(nodeObjects).forEach(([key,obj])=>V3.setEmissive(obj,0x22c55e,key===id));
    activeNode=id;
  }
  function setStep(next,animate){
    idx=Math.max(-1,Math.min(steps.length-1,next));
    if(idx<0){anim=null;wait=0;packet.position.copy(positions[nwSimSelection.from]);packet.position.y=1.05;setActiveNode(null);highlightLayer(0,'');$('#sim3d-step-title').textContent='Sẵn sàng mô phỏng';$('#sim3d-step-description').textContent='Bấm Play hoặc Từng bước để bắt đầu hành trình của gói tin.';updatePacket(-1);$('#sim-log').innerHTML='<div>Sẵn sàng. Đây là mô phỏng logic phục vụ học tập, không gửi gói tin thật qua card mạng.</div>'}
    else{
      const st=steps[idx],target=positions[st.node].clone();target.y=1.05;const from=packet.position.clone();setActiveNode(st.node);highlightLayer(st.layer,st.dir);updatePacket(idx);
      const log=$('#sim-log');if(log){const d=document.createElement('div');d.textContent=st.log;log.appendChild(d);log.scrollTop=log.scrollHeight}
      if(animate&&from.distanceTo(target)>.08){anim={from,to:target,t:0,duration:Math.max(.25,.82/simSpeed)};manualAnimating=!playing}else{packet.position.copy(target);anim=null;manualAnimating=false;if(playing)wait=.36/simSpeed}
    }
    const pct=idx<0?0:Math.round((idx+1)/steps.length*100),bar=$('#sim-progress');if(bar)bar.textContent=`${Math.max(0,idx+1)} / ${steps.length} · ${pct}%`;
    const play=$('#sim-play');if(play)play.innerHTML=playing?icon('pause')+' Pause':icon('play')+' Play';
  }
  stage.onFrame=(dt,t)=>{
    if(anim&&(playing||manualAnimating)){anim.t=Math.min(1,anim.t+dt/anim.duration);const e=anim.t<.5?2*anim.t*anim.t:1-Math.pow(-2*anim.t+2,2)/2;packet.position.lerpVectors(anim.from,anim.to,e);packet.rotation.y+=dt*1.6;packet.rotation.x=Math.sin(t*2)*.12;if(anim.t>=1){anim=null;manualAnimating=false;if(playing)wait=.36/simSpeed}}
    else if(playing){if(wait>0)wait=Math.max(0,wait-dt);else if(idx<steps.length-1)setStep(idx+1,true);else{playing=false;simState.playing=false;const play=$('#sim-play');if(play)play.innerHTML=icon('play')+' Phát lại';toast('Đã hoàn tất hành trình mô phỏng gói tin.','success')}}
    if(!playing){packet.rotation.y+=dt*.35;packet.position.y=1.05+.035*Math.sin(t*2.2)}
    linkObjects.forEach((l,k)=>{l.glow.material.opacity=.13+.09*(.5+.5*Math.sin(t*2+k))});
  };
  function stop(){playing=false;simState.playing=false;manualAnimating=false;wait=0;const b=$('#sim-play');if(b)b.innerHTML=icon('play')+' Play'}
  $('#sim-play').onclick=()=>{if(playing){stop();return}if(idx>=steps.length-1)setStep(-1,false);playing=true;simState.playing=true;const b=$('#sim-play');if(b)b.innerHTML=icon('pause')+' Pause';if(idx<0)setStep(0,true)};
  $('#sim-step').onclick=()=>{stop();if(idx>=steps.length-1)setStep(-1,false);setStep(idx+1,true)};
  $('#sim-prev').onclick=()=>{stop();setStep(idx-1,false)};
  $('#sim-reset').onclick=()=>{stop();setStep(-1,false)};
  $('#sim-speed').oninput=e=>{simSpeed=+e.target.value;simState.speed=simSpeed;$('#sim-speed-lbl').textContent=simSpeed.toFixed(1)+'×'};
  const explode=document.createElement('button');explode.type='button';explode.id='sim3d-explode';explode.className='btn btn-ghost btn-sm';explode.textContent='Tách lớp OSI';$('.sim3d-readout')?.appendChild(explode);
  explode.onclick=()=>{$('#sim3d-layer-explode')?.classList.toggle('exploded');explode.textContent=$('#sim3d-layer-explode')?.classList.contains('exploded')?'Thu gọn lớp OSI':'Tách lớp OSI'};
  $('#sim-log').innerHTML='<div>Sẵn sàng. Gói tin minh họa sẽ đi qua từng thiết bị và tầng OSI.</div>';
  updatePacket(-1);
  const cleanup=()=>{if(disposed)return;disposed=true;stop();anim=null;stage.dispose();if(V3.cur===cleanup)V3.cur=null};
  nwSimCleanup=cleanup;V3.cur=cleanup;
}
BINDS.sim=async function(){
  if(nwSimMode==='3d'){await nwSimBind3D();return}
  if(nwSimCleanup){nwSimCleanup();nwSimCleanup=null}
  const from=$('#sim-from'),to=$('#sim-to');if(from&&to){from.value=nwSimSelection.from;to.value=nwSimSelection.to}
  const b2=$('#sim-mode-2d'),b3=$('#sim-mode-3d');
  if(b2)b2.onclick=()=>{nwSimSelection={from:from.value,to:to.value};nwSimMode='2d';render()};
  if(b3)b3.onclick=()=>{nwSimSelection={from:from.value,to:to.value};nwSimMode='3d';render()};
  await _nwSimBind2D();
};
window.addEventListener('hashchange',()=>{if(nwSimCleanup){nwSimCleanup();nwSimCleanup=null}});
