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
    const c=add('switch',[0,0,0],'Switch trung tâm');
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
  const g=new THREE.Group(),c=V3.C;
  if(type==='switch'){g.add(V3.rbox(1.3,.35,.7,.04,V3.mat(c.silver,.7,.35)));for(let i=0;i<6;i++)g.add(V3.box(.1,.07,.03,V3.mat(0x0b0e15),-.5+i*.2,0,.36));[0,2,4].forEach(i=>{const l=V3.box(.03,.03,.02,V3.led(c.green),-.5+i*.2,.1,.36);l.userData.led=1;g.add(l)})}
  else if(type==='router'){g.add(V3.rbox(1.2,.32,.8,.12,V3.mat(c.white,.15,.35)));const t=V3.box(1.0,.02,.6,V3.mat(c.blue,.4,.3),0,.17,0);g.add(t);[-.45,.45].forEach(x=>g.add(V3.box(.05,.7,.04,V3.mat(c.graphite),x,.5,-.25)));const l=V3.box(.05,.05,.02,V3.led(c.green),.4,.0,.41);l.userData.led=1;g.add(l)}
  else if(type==='server'){g.add(V3.rbox(.9,1.4,.9,.05,V3.mat(c.graphite,.7,.4)));for(let i=0;i<4;i++){g.add(V3.box(.7,.18,.03,V3.mat(c.silver,.8,.3),0,-.45+i*.3,.46));const l=V3.box(.04,.04,.02,V3.led(c.green),.3,-.45+i*.3,.48);l.userData.led=1;g.add(l)}}
  else if(type==='term'){g.add(V3.cyl(.16,.16,.4,V3.mat(c.red,.4,.5),16));g.children[0].rotation.z=Math.PI/2}
  else{const m=V3.part('s',V3.rbox(1.0,.7,.1,.05,V3.mat(c.dark,.4,.4)));m.children[0].rotation.x=Math.PI/2;m.position.set(0,.55,0);const sc=new THREE.Mesh(new THREE.PlaneGeometry(.88,.58),V3.mat(c.blue,.1,.4,{emissive:0x2563eb,emissiveIntensity:.5}));sc.position.set(0,.55,.055);sc.userData.led=1;g.add(m,sc,V3.box(.1,.3,.08,V3.mat(c.silver,.8,.3),0,.15,-.02),V3.cyl(.35,.4,.05,V3.mat(c.silver,.8,.3),20))}
  return g;
}
V3.register('topology','Topology mạng',async function(host,ctx){
  if(!V3.webgl())return v3Fallback2DTopo(host);
  await V3.load();
  const key=V3_TOPO[ctx.sub]?ctx.sub:'star';
  host.innerHTML=`<div class="card v3-card"><div class="v3-toolbar"><div class="chips" id="v3t-pick">${Object.entries(V3_TOPO).map(([k,t])=>`<button class="chip ${k===key?'active':''}" data-topo="${k}">${t.name}</button>`).join('')}</div>
    <div class="v3-tools"><button class="btn btn-ghost btn-sm" id="v3t-lbl" aria-pressed="true">Nhãn: bật</button><button class="btn btn-ghost btn-sm" id="v3t-flow" aria-pressed="true">Dòng dữ liệu: bật</button><button class="btn btn-ghost btn-sm" id="v3t-rot" aria-pressed="false">Tự xoay</button><button class="btn btn-ghost btn-sm" id="v3t-reset">Đặt lại góc nhìn</button></div></div>
    <div class="v3-layout"><div class="v3-view" id="v3t-view"></div><aside class="v3-side" id="v3t-info" aria-live="polite"></aside></div>
    <p class="v3-hint small">Hình ảnh minh họa khái niệm. Chấm sáng chạy trên đường nối là hoạt ảnh minh họa hướng dữ liệu, không phải lưu lượng thực. Xem thêm phần <a href="#/sim">mô phỏng</a> hiện có của NetWiz.</p></div>`;
  const st=V3.Stage($('#v3t-view'),{label:'Mô hình 3D topology mạng. Kéo để xoay, cuộn để phóng to.',ground:8,groundY:-1.3,camera:{pos:[0,10,13],target:[0,0,0]},maxD:30});
  const THREE=st.THREE;let cur=null,grp=null,pulses=[],labelsOn=true,flowOn=true;
  const info=$('#v3t-info');
  function build(k){
    if(grp){V3.dropLabels(grp);st.scene.remove(grp);grp.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{if(m.map)m.map.dispose();m.dispose()})}});}
    grp=new THREE.Group();st.scene.add(grp);pulses=[];cur=k;
    const {N,L}=v3TopoLayout(k),T=V3_TOPO[k];
    const lm=V3.mat(0x2563eb,.3,.4,{emissive:0x1d4ed8,emissiveIntensity:.35}),bm=V3.mat(0xf59e0b,.3,.4,{emissive:0xb45309,emissiveIntensity:.3});
    const at=n=>new THREE.Vector3(N[n].pos[0],N[n].pos[1]+(N[n].type==='pc'?.3:.0),N[n].pos[2]);
    const link=(p,q,mat,rad=.045)=>{const d=q.clone().sub(p),len=d.length();const m=new THREE.Mesh(new THREE.CylinderGeometry(rad,rad,len,10),mat);m.position.copy(p).add(q).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize());grp.add(m);return {p,q}};
    const pm=new THREE.MeshBasicMaterial({color:0xfde047});
    L.forEach(l=>{
      if(l.bus){const a=at(l.a),b=at(l.b);a.y=b.y=-.1;link(a,b,bm,.09);pulses.push({p:a,q:b,t:Math.random(),m:new THREE.Mesh(new THREE.SphereGeometry(.12,10,10),pm)});return}
      if(l.tap){const p=new THREE.Vector3(...l.tap);p.y=-.1;const q=at(l.a);link(p,q,lm);return}
      const s=link(at(l.a),at(l.b),lm);pulses.push({p:s.p,q:s.q,t:Math.random(),m:new THREE.Mesh(new THREE.SphereGeometry(.1,10,10),pm)});
    });
    pulses.forEach(p=>grp.add(p.m));
    N.forEach(n=>{
      const m=v3TopoNode(n.type);m.position.set(...n.pos);if(k==='bus'&&n.type!=='term')m.position.y=0;grp.add(m);
      const el=document.createElement('div');el.className='v3-tag';el.textContent=n.label;const o=new THREE.CSS2DObject(el);o.position.set(0,n.type==='server'?1.1:n.type==='router'?1.1:.95,0);m.add(o);
    });
    st.setLabels(labelsOn);
    info.innerHTML=`<h3>${T.name}</h3><p>${esc(T.desc)}</p><h4>Ưu điểm</h4><ul>${T.pros.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h4>Hạn chế</h4><ul>${T.cons.map(x=>`<li>${esc(x)}</li>`).join('')}</ul><h4>Thường gặp</h4><p>${esc(T.use)}</p><p class="small muted">Số thiết bị: ${N.length} · Số liên kết: ${L.filter(l=>l.b!==undefined||l.bus).length}</p>`;
    st.resetView();
  }
  st.onFrame=(dt,t)=>{
    pulses.forEach(p=>{p.m.visible=flowOn;if(!flowOn)return;if(!V3.reduced())p.t=(p.t+dt*.35)%1;p.m.position.lerpVectors(p.p,p.q,p.t)});
  };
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
