'use strict';
/* NetWiz v5 GĐ6 — Tab "Topology 3D": Bus, Star, Ring, Mesh, Tree, Hybrid */
const V3_TOPO={
  bus:{name:'Bus',desc:'Tất cả thiết bị cùng nối vào một đường truyền chung (backbone) có bộ kết cuối (terminator) ở hai đầu.',
    pros:['Ít cáp, chi phí lắp đặt thấp','Dễ mở rộng thêm máy ở mức nhỏ'],cons:['Đứt cáp trục chính làm cả mạng ngừng','Dễ xung đột, hiệu năng giảm khi nhiều máy','Khó xác định điểm lỗi'],use:'Rất hiếm hiện nay; chủ yếu mang tính lịch sử (Ethernet cáp đồng trục).'},
  star:{name:'Star',desc:'Mọi thiết bị nối riêng vào một thiết bị trung tâm (switch/hub).',
    pros:['Một cáp hỏng chỉ ảnh hưởng một máy','Dễ quản lý, dễ tìm lỗi','Dễ thêm bớt thiết bị'],cons:['Thiết bị trung tâm hỏng thì cả mạng mất kết nối','Tốn nhiều cáp hơn Bus'],use:'Phổ biến nhất trong mạng LAN hiện nay.'},
  ring:{name:'Ring',desc:'Các thiết bị nối thành vòng kín, dữ liệu đi theo một chiều (hoặc hai chiều với vòng kép).',
    pros:['Mỗi máy chỉ nối với 2 láng giềng','Truy cập có trật tự, ít xung đột (token)'],cons:['Một nút hoặc cáp hỏng có thể làm gián đoạn vòng','Thêm bớt thiết bị phải ngắt vòng'],use:'Token Ring, FDDI; vòng cáp quang trong mạng đô thị.'},
  mesh:{name:'Mesh',desc:'Mỗi thiết bị nối trực tiếp với nhiều (hoặc tất cả) thiết bị còn lại. Hình minh họa là full mesh.',
    pros:['Độ tin cậy rất cao, có nhiều đường dự phòng','Không có điểm lỗi đơn'],cons:['Số liên kết tăng nhanh theo n(n−1)/2','Chi phí và cấu hình phức tạp'],use:'Mạng lõi, liên kết giữa các router quan trọng, mạng mesh Wi-Fi.'},
  tree:{name:'Tree',desc:'Cấu trúc phân cấp: switch gốc (core), các switch phân phối rồi tới máy đầu cuối.',
    pros:['Dễ mở rộng theo nhánh','Phân đoạn quản lý theo cấp'],cons:['Nút gốc hỏng ảnh hưởng toàn cây','Nhánh trên hỏng làm mất nhánh dưới'],use:'Mạng trường học, công ty nhiều tầng/nhiều phòng.'},
  hybrid:{name:'Hybrid',desc:'Kết hợp nhiều topology: ví dụ lõi dạng Ring nối các cụm Star.',
    pros:['Linh hoạt theo nhu cầu từng khu vực','Mở rộng tốt, tận dụng ưu điểm của từng loại'],cons:['Thiết kế và quản trị phức tạp','Chi phí cao hơn'],use:'Hầu hết mạng doanh nghiệp thực tế.'}
};
function v3TopoLayout(k){
  const N=[],L=[],ring=(n,r,y=0,off=0)=>Array.from({length:n},(_,i)=>{const a=off+i/n*Math.PI*2;return [Math.cos(a)*r,y,Math.sin(a)*r]});
  const add=(type,pos,label)=>{N.push({type,pos,label});return N.length-1};
  if(k==='bus'){
    const xs=[-4,-2,0,2,4];
    xs.forEach((x,i)=>{const t=i===4?'server':'pc';add(t,[x,0,i%2?-1.7:1.7],t==='server'?'Server':'PC'+(i+1))});
    const a=add('term',[-5.2,0,0],'Terminator'),b=add('term',[5.2,0,0],'Terminator');
    L.push({a,b,bus:true});
    xs.forEach((x,i)=>L.push({a:i,tap:[x,0,0]}));
  }else if(k==='star'){
    const c=add('switch',[0,0,0],'Switch');
    ring(6,3.8).forEach((p,i)=>{const t=i===0?'server':i===1?'router':'pc';const n=add(t,p,t==='server'?'Server':t==='router'?'Router':'PC'+(i-1));L.push({a:c,b:n})});
  }else if(k==='ring'){
    const ps=ring(6,3.6);ps.forEach((p,i)=>add(i===0?'router':i===3?'server':'pc',p,i===0?'Router':i===3?'Server':'PC'+(i+1)));
    for(let i=0;i<6;i++)L.push({a:i,b:(i+1)%6,dir:true});
  }else if(k==='mesh'){
    const ps=ring(5,3.4);ps.forEach((p,i)=>add(i%2?'router':'switch',p,(i%2?'Router ':'Switch ')+(i+1)));
    for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)L.push({a:i,b:j});
  }else if(k==='tree'){
    const r=add('router',[0,2.6,0],'Core / Router');
    [-3.4,3.4].forEach((x,i)=>{const s=add('switch',[x,.9,0],'Switch '+(i+1));L.push({a:r,b:s});
      [-1.3,1.3].forEach((dx,j)=>{const p=add(i===1&&j===1?'server':'pc',[x+dx,-1,j?1.4:-1.4],i===1&&j===1?'Server':'PC'+(i*2+j+1));L.push({a:s,b:p})})});
  }else{
    const ps=ring(4,3.4,0,Math.PI/4);const sw=ps.map((p,i)=>add('router',p,'Router '+(i+1)));
    for(let i=0;i<4;i++)L.push({a:sw[i],b:sw[(i+1)%4],dir:true});
    sw.forEach((s,i)=>{const p=N[s].pos,d=Math.hypot(p[0],p[2]),ux=p[0]/d,uz=p[2]/d;
      const h=add('switch',[p[0]+ux*2.2,0,p[2]+uz*2.2],'Switch '+(i+1));L.push({a:s,b:h});
      [-.9,.9].forEach((o,j)=>{const q=add('pc',[p[0]+ux*3.6-uz*o,0,p[2]+uz*3.6+ux*o],'PC'+(i*2+j+1));L.push({a:h,b:q})})});
  }
  return {N,L};
}
function v3TopoNode(type){
  const g=new THREE.Group(),c=V3.C,M=(col,m,r,e)=>V3.mat(col,m,r,e);
  const led=(col,x,y,z,s=.035)=>{const l=V3.box(s,s,.02,V3.led(col),x,y,z);l.userData.led=1;g.add(l);return l};
  if(type==='switch'){
    g.add(V3.rbox(1.75,.42,.95,.05,M(c.graphite,.7,.38)));
    g.add(V3.box(1.62,.34,.04,M(c.dark,.6,.4),0,0,.49));
    [-1,1].forEach(s=>g.add(V3.box(.14,.42,.05,M(c.silver,.8,.3),s*.95,0,.47)));
    for(let r=0;r<2;r++)for(let i=0;i<8;i++){const x=-.68+i*.185,y=.085-r*.17;
      g.add(V3.box(.14,.11,.04,M(0x07090d,.2,.9),x,y,.52),V3.box(.095,.06,.025,M(0xd9a441,.9,.3),x,y-.01,.535));
      led((i+r)%5===0?c.amber:c.green,x,y+.085,.53,.028)}
    g.add(V3.box(.16,.11,.04,M(0x07090d,.2,.9),.78,.02,.52),V3.box(.1,.06,.025,M(c.blue,.6,.3),.78,.01,.535));
    for(let i=0;i<8;i++)g.add(V3.box(.04,.012,.6,M(0x0b0e15,.1,.9),-.6+i*.17,.215,-.08));
  }
  else if(type==='router'){
    g.add(V3.rbox(1.6,.36,.95,.14,M(c.white,.15,.35)));
    g.add(V3.box(1.38,.025,.74,M(0x1d4ed8,.4,.3),0,.19,0));
    g.add(V3.box(1.5,.24,.04,M(c.graphite,.5,.45),0,-.02,.49));
    [c.green,c.green,c.blue,c.amber,c.green].forEach((col,i)=>led(col,-.42+i*.21,.0,.52,.055));
    const pb=V3.cyl(.05,.05,.04,V3.led(c.green),14);pb.rotation.x=Math.PI/2;pb.position.set(.62,0,.52);pb.userData.led=1;g.add(pb);
    [-.62,.62].forEach(x=>{const base=V3.cyl(.07,.085,.1,M(c.dark,.5,.4),14);base.position.set(x,.24,-.34);g.add(base);
      g.add(V3.box(.075,1.05,.045,M(c.graphite,.4,.45),x,.78,-.34));
      const tip=new THREE.Mesh(new THREE.SphereGeometry(.045,10,10),M(c.graphite,.4,.45));tip.position.set(x,1.31,-.34);g.add(tip)});
    for(let i=0;i<5;i++)g.add(V3.box(.04,.012,.5,M(0x0b0e15,.1,.9),.25+i*.11,.205,-.05));
  }
  else if(type==='server'){
    g.add(V3.rbox(1.0,1.55,1.05,.05,M(c.graphite,.7,.4)));
    g.add(V3.box(.88,1.42,.04,M(c.dark,.6,.38),0,0,.54));
    for(let i=0;i<4;i++){const y=-.52+i*.32;
      g.add(V3.box(.62,.22,.035,M(c.silver,.85,.3),-.08,y,.57),V3.box(.05,.14,.02,M(c.dark,.4,.5),-.3,y,.59));
      led(i===3?c.amber:c.green,.34,y+.05,.58,.04)}
    const pb=V3.cyl(.055,.055,.03,V3.led(c.blue),14);pb.rotation.x=Math.PI/2;pb.position.set(.34,.62,.57);pb.userData.led=1;g.add(pb);
    g.add(V3.box(.3,.09,.03,M(0x0a2540,.2,.3,{emissive:0x0a3d6b,emissiveIntensity:.8}),-.12,.62,.57));
    g.add(V3.box(.04,1.3,.8,M(0x2e3850,.6,.45),.52,0,0));
  }
  else if(type==='term'){g.add(V3.cyl(.17,.17,.45,M(c.red,.4,.5),16));g.children[0].rotation.z=Math.PI/2;
    const cap=V3.cyl(.1,.1,.08,M(c.dark,.5,.5),14);cap.rotation.z=Math.PI/2;cap.position.x=.26;g.add(cap)}
  else{ // PC: màn hình + bàn phím + chuột + tháp máy kính
    const mon=V3.rbox(1.25,.82,.07,.04,M(c.dark,.4,.4));mon.position.set(-.18,.72,-.1);g.add(mon);
    const scr=new THREE.Mesh(new THREE.PlaneGeometry(1.12,.68),M(0x1d4ed8,.1,.35,{emissive:0x2563eb,emissiveIntensity:.55}));
    scr.position.set(-.18,.72,-.055);scr.userData.led=1;g.add(scr);
    g.add(V3.box(.62,.09,.012,M(c.white,.1,.6),-.38,.94,-.045),V3.box(.8,.05,.012,M(0xbfdbfe,.1,.6),-.3,.76,-.045),V3.box(.66,.05,.012,M(0x93c5fd,.1,.6),-.37,.63,-.045));
    g.add(V3.box(.1,.42,.07,M(c.silver,.8,.3),-.18,.22,-.14));
    const foot=V3.cyl(.34,.4,.05,M(c.silver,.8,.3),22);foot.position.set(-.18,.03,-.08);g.add(foot);
    const kb=V3.rbox(1.05,.05,.34,.03,M(c.chassis,.4,.5));kb.position.set(-.18,.03,.48);g.add(kb);
    for(let r=0;r<3;r++)for(let i=0;i<9;i++)g.add(V3.box(.085,.018,.07,M(0xe8ecf4,.1,.7),-.62+i*.11,.065,.39+r*.1));
    const ms=V3.rbox(.17,.06,.27,.07,M(c.chassis,.4,.5));ms.position.set(.52,.03,.48);g.add(ms);
    g.add(V3.rbox(.52,1.15,.95,.04,M(c.graphite,.6,.4)));
    g.children[g.children.length-1].position.set(.78,.58,-.12);
    g.add(V3.box(.03,.95,.78,M(0x9db8ff,.1,.08,{transparent:true,opacity:.3}),1.05,.58,-.12));
    g.add(V3.box(.02,.5,.5,M(c.pcb,.2,.6),1.02,.62,-.18));
    led(c.blue,.78,1.05,.37,.05);led(c.green,.62,1.05,.37,.04);
  }
  g.userData.nodeType=type;
  return g;
}
const V3_NODE_ROLE={
  pc:['Máy tính (PC)','Thiết bị đầu cuối của người dùng: tạo yêu cầu, đóng gói dữ liệu và gửi khung vào mạng qua card mạng (NIC).'],
  switch:['Switch','Thiết bị Tầng 2: học địa chỉ MAC và chuyển khung tới đúng cổng đích trong cùng một mạng LAN.'],
  router:['Router','Thiết bị Tầng 3: nối các mạng khác nhau, đọc địa chỉ IP đích và chọn đường đi (định tuyến).'],
  server:['Máy chủ (Server)','Cung cấp dịch vụ cho máy khách như Web, DNS, DHCP, Mail; thường chạy liên tục 24/7.'],
  term:['Terminator (bộ kết cuối)','Hấp thụ tín hiệu ở hai đầu cáp trục Bus để tránh phản xạ tín hiệu gây nhiễu.']
};
V3.register('topology','Topology mạng',async function(host,ctx){
  if(!V3.webgl())return v3Fallback2DTopo(host);
  await V3.load();
  const key=V3_TOPO[ctx.sub]?ctx.sub:'star';
  host.innerHTML=`<div class="card v3-card"><div class="v3-toolbar"><div class="chips" id="v3t-pick">${Object.entries(V3_TOPO).map(([k,t])=>`<button class="chip ${k===key?'active':''}" data-topo="${k}">${t.name}</button>`).join('')}</div>
    <div class="v3-tools"><button class="btn btn-ghost btn-sm" id="v3t-lbl" aria-pressed="true">Nhãn: bật</button><button class="btn btn-ghost btn-sm" id="v3t-flow" aria-pressed="true">Dòng dữ liệu: bật</button><button class="btn btn-ghost btn-sm" id="v3t-rot" aria-pressed="false">Tự xoay</button><button class="btn btn-ghost btn-sm" id="v3t-reset">Đặt lại góc nhìn</button></div></div>
    <div class="v3-layout"><div class="v3-view" id="v3t-view"></div><aside class="v3-side" id="v3t-info" aria-live="polite"></aside></div>
    <p class="v3-hint small">Kéo để xoay, nhấp vào thiết bị để xem vai trò. Chấm sáng chạy trên cáp là hoạt ảnh minh họa hướng dữ liệu, không phải lưu lượng thực. Xem thêm phần <a href="#/sim">mô phỏng</a> hiện có của NetWiz.</p></div>`;
  const _tv=$('#v3t-view'),_ta=(_tv.clientWidth||800)/(_tv.clientHeight||460);
  const st=V3.Stage(_tv,{label:'Mô hình 3D topology mạng. Kéo để xoay, cuộn để phóng to.',ground:8.5,groundY:-.88,camera:{pos:[0,_ta<1.1?10.5:7.6,_ta<1.1?15.5:11.6],target:[0,-.1,0]},maxD:30,azimuth:1.15,minPolar:.3});
  const THREE=st.THREE;let cur=null,grp=null,pulses=[],labelsOn=true,flowOn=true,nodeMeshes=[],topoHtml='';
  const info=$('#v3t-info');
  function build(k){
    if(grp){V3.dropLabels(grp);st.scene.remove(grp);grp.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});}
    grp=new THREE.Group();st.scene.add(grp);pulses=[];cur=k;
    const {N,L}=v3TopoLayout(k),T=V3_TOPO[k];
    const lm=V3.mat(0x2563eb,.3,.4,{emissive:0x1d4ed8,emissiveIntensity:.35}),bm=V3.mat(0xf59e0b,.3,.4,{emissive:0xb45309,emissiveIntensity:.3});
    const YOFF={pc:-.8,server:-.05,switch:-.62,router:-.62,term:-.62};
    const at=n=>new THREE.Vector3(N[n].pos[0],N[n].pos[1]+YOFF[N[n].type]+(N[n].type==='pc'?.45:.12),N[n].pos[2]);
    const plug=(pt,dir)=>{const b=V3.box(.13,.1,.22,V3.mat(0x1f2937,.4,.5));b.position.copy(pt);b.lookAt(pt.clone().add(dir));grp.add(b)};
    const link=(p,q,mat,rad=.04)=>{
      const mid=p.clone().add(q).multiplyScalar(.5);mid.y-=Math.min(.7,p.distanceTo(q)*.16);
      const curve=new THREE.QuadraticBezierCurve3(p,mid,q);
      grp.add(new THREE.Mesh(new THREE.TubeGeometry(curve,20,rad,8),mat));
      plug(p,curve.getTangent(0));plug(q,curve.getTangent(1).negate());
      return {curve};
    };
    const pm=new THREE.MeshBasicMaterial({color:0xfde047});
    L.forEach(l=>{
      if(l.bus){const a=at(l.a),b=at(l.b);a.y=b.y=-.5;const s=link(a,b,bm,.085);pulses.push({curve:s.curve,t:Math.random(),m:new THREE.Mesh(new THREE.SphereGeometry(.13,10,10),pm)});return}
      if(l.tap){const p=new THREE.Vector3(...l.tap);p.y=-.5;link(p,at(l.a),lm);return}
      const s=link(at(l.a),at(l.b),lm);pulses.push({curve:s.curve,t:Math.random(),m:new THREE.Mesh(new THREE.SphereGeometry(.11,10,10),pm)});
    });
    pulses.forEach(p=>grp.add(p.m));
    nodeMeshes=[];
    const scale=k==='hybrid'?1.02:1.3;
    N.forEach(n=>{
      const m=v3TopoNode(n.type);m.scale.setScalar(scale);
      m.position.set(n.pos[0],n.pos[1]+YOFF[n.type],n.pos[2]);grp.add(m);
      m.userData.part=n.label;m.userData.nodeLabel=n.label;nodeMeshes.push(m);
      const el=document.createElement('div');el.className='v3-tag';el.textContent=n.label;const o=new THREE.CSS2DObject(el);
      o.position.set(0,n.type==='pc'?1.42:n.type==='server'?1.02:n.type==='router'?1.62:.5,0);m.add(o);
    });
    st.setLabels(labelsOn);
    topoHtml=`<h3>${T.name}</h3><p>${esc(T.desc)}</p><h4>Ưu điểm</h4><ul>${T.pros.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h4>Hạn chế</h4><ul>${T.cons.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h4>Thường gặp</h4><p>${esc(T.use)}</p><p class="small muted">Số thiết bị: ${N.length} · Số liên kết: ${L.filter(l=>l.b!==undefined||l.bus).length}</p><p class="small muted">Nhấp vào một thiết bị để xem vai trò của nó.</p>`;info.innerHTML=topoHtml;
    st.resetView();
  }
  st.onFrame=(dt,t)=>{
    pulses.forEach(p=>{p.m.visible=flowOn;if(!flowOn)return;if(!V3.reduced())p.t=(p.t+dt*.3)%1;p.m.position.copy(p.curve.getPoint(p.t))});
  };
  st.renderer.domElement.addEventListener('pointerdown',ev=>{st._dx=ev.clientX;st._dy=ev.clientY});
  st.renderer.domElement.addEventListener('click',ev=>{
    if(Math.abs(ev.clientX-(st._dx??ev.clientX))>4||Math.abs(ev.clientY-(st._dy??ev.clientY))>4)return;
    const hit=st.pick(ev,nodeMeshes);if(!hit)return;
    nodeMeshes.forEach(m=>V3.setEmissive(m,0x3b82f6,m===hit));
    const role=V3_NODE_ROLE[hit.userData.nodeType]||['Thiết bị',''];
    info.innerHTML=`<h3>${esc(hit.userData.nodeLabel)}</h3><p><b>${esc(role[0])}.</b> ${esc(role[1])}</p><button class="btn btn-ghost btn-sm" id="v3t-back">← Tổng quan topology</button>`;
    $('#v3t-back').onclick=()=>{nodeMeshes.forEach(m=>V3.setEmissive(m,0x3b82f6,false));info.innerHTML=topoHtml};
  });
  build(key);
  $$('#v3t-pick [data-topo]').forEach(b=>b.onclick=()=>{$$('#v3t-pick .chip').forEach(x=>x.classList.toggle('active',x===b));history.replaceState(null,'','#/'+parseHash().name+'/topology.'+b.dataset.topo);build(b.dataset.topo)});
  $('#v3t-lbl').onclick=e=>{labelsOn=!labelsOn;st.setLabels(labelsOn);e.currentTarget.textContent='Nhãn: '+(labelsOn?'bật':'tắt');e.currentTarget.setAttribute('aria-pressed',labelsOn)};
  $('#v3t-flow').onclick=e=>{flowOn=!flowOn;e.currentTarget.textContent='Dòng dữ liệu: '+(flowOn?'bật':'tắt');e.currentTarget.setAttribute('aria-pressed',flowOn)};
  $('#v3t-rot').onclick=e=>{st.autoRotate=!st.autoRotate;e.currentTarget.setAttribute('aria-pressed',st.autoRotate);e.currentTarget.classList.toggle('on',st.autoRotate)};
  $('#v3t-reset').onclick=()=>st.resetView();
  window._v3topo={get st(){return st},get cur(){return cur}};
  return ()=>{st.dispose();window._v3topo=null};
});
function v3Fallback2DTopo(host){
  host.innerHTML=`<div class="card"><div class="alert alert-warn">Thiết bị này không hỗ trợ WebGL nên hình 3D chưa hiển thị. Dưới đây là phần mô tả 2D.</div><div class="grid-2">${Object.values(V3_TOPO).map(t=>`<div class="card" style="box-shadow:none"><b>${t.name}</b><p class="muted small">${esc(t.desc)}</p><p class="small"><b>Ưu:</b> ${t.pros.map(esc).join('; ')}.<br><b>Hạn chế:</b> ${t.cons.map(esc).join('; ')}.</p></div>`).join('')}</div></div>`;
}
