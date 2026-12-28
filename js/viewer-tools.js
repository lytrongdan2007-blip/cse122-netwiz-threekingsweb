'use strict';
/* NetWiz — Công cụ xem dùng chung cho Mô hình 3D và Mô phỏng gói tin.
   Bổ sung phóng to toàn màn hình (giống Lab topology: Fullscreen API thật
   trên thẻ chứa canvas + điều khiển), zoom +/−, đặt lại góc nhìn/nhãn ở
   nơi chưa có, chụp ảnh PNG và phím tắt F. Không sửa logic các module cũ:
   chỉ quan sát DOM và gắn thêm nút một lần cho mỗi thẻ (dataset guard).
   Renderer tự resize nhờ ResizeObserver sẵn có trong V3.Stage.

   CHẾ ĐỘ TRÌNH CHIẾU (cho máy chiếu lớp học): nút "▶ Trình chiếu" dùng lại
   đúng NWVT.toggleFull ở trên (Fullscreen API thật, dự phòng mở rộng trong
   trang) rồi cộng thêm class .nw-presenting để ẩn phần thừa và phóng chữ/
   nút. Có ở Mô hình 3D (5 tab), Mô phỏng gói tin (3D/2D), thẻ mô phỏng
   mạng tự dựng (.nw-ls-card[data-nw-presentable="lab-sim"], gắn qua cùng
   MutationObserver nên lab-sim nạp sau vẫn có nút) và khung Lab 3D.
   Phím trong trình chiếu BẤM ĐÚNG NÚT THẬT sẵn có của từng module
   (#sim-step/#sim-prev, #enc-*, #f-*, #lab3d-step, [data-nw-step]) nên
   không nhân đôi logic mô phỏng; nơi tĩnh thì xoay camera thật 30° hoặc
   chọn tầng OSI thật. Một handler keydown duy nhất cho cả F lẫn trình chiếu. */
const NWVT={};
NWVT.stageOf=card=>{const h=card.querySelector('.v3-view,.sim3d-stage,#lab3d-host');return h?h._nwStage||null:null};
NWVT.isFull=card=>document.fullscreenElement===card||card.classList.contains('nw-vt-expanded');
NWVT.syncBtn=card=>{
  const on=NWVT.isFull(card);
  const b=card.querySelector('[data-nwvt="full"]');
  if(b){
    b.textContent=on?'⛶ Thoát toàn màn hình':'⛶ Toàn màn hình';
    b.title=on?'Thoát toàn màn hình (Esc)':'Phóng to toàn màn hình (phím F)';
    b.setAttribute('aria-pressed',on?'true':'false');
  }
  const p=card.querySelector('[data-nwvt="present"]');
  if(p){
    const pr=card.classList.contains('nw-presenting');
    p.textContent=pr?'✕ Thoát trình chiếu':'▶ Trình chiếu';
    p.title=pr?'Thoát chế độ trình chiếu (Esc)':'Trình chiếu toàn màn hình cho máy chiếu: chữ lớn, phím mũi tên điều khiển';
    p.setAttribute('aria-label',p.title);
    p.setAttribute('aria-pressed',pr?'true':'false');
  }
};
/* Gỡ trình chiếu + trả layout cũ. Gọi ở mọi đường thoát: nút Thoát, phím F,
   Esc của trình duyệt (qua fullscreenchange), Esc ở phương án mở rộng. */
NWVT.clearPresent=card=>{
  if(card._nwHintTimer){clearTimeout(card._nwHintTimer);card._nwHintTimer=null}
  card.classList.remove('nw-presenting');
  const h=card.querySelector('.nw-vt-keys');if(h)h.classList.remove('nw-vt-keys-dim');
};
NWVT.toggleFull=async card=>{
  if(document.fullscreenElement===card){NWVT.clearPresent(card);try{await document.exitFullscreen()}catch(e){}NWVT.syncBtn(card);return}
  if(card.classList.contains('nw-vt-expanded')){NWVT.clearPresent(card);card.classList.remove('nw-vt-expanded');document.body.classList.remove('nw-vt-lock');NWVT.syncBtn(card);return}
  try{
    if(!card.requestFullscreen)throw new Error('no-fullscreen');
    await card.requestFullscreen();
  }catch(e){
    /* Trình duyệt chặn/không hỗ trợ Fullscreen API: mở rộng trong trang, báo rõ. */
    card.classList.add('nw-vt-expanded');document.body.classList.add('nw-vt-lock');
    if(typeof toast==='function')toast('Trình duyệt không cho phép toàn màn hình thật, NetWiz đã mở rộng khung xem trong trang. Bấm “Thoát toàn màn hình” để quay lại.','info');
  }
  NWVT.syncBtn(card);
};
NWVT.zoom=(card,factor)=>{
  const st=NWVT.stageOf(card);if(!st)return;
  const t=st.controls.target,off=st.camera.position.clone().sub(t);
  const len=Math.max(st.controls.minDistance,Math.min(st.controls.maxDistance,off.length()*factor));
  st.camera.position.copy(t).add(off.setLength(len));st.controls.update();
};
/* Xoay camera thật quanh trục đứng qua tâm nhìn (OrbitControls vẫn giữ
   quyền kéo/zoom sau đó). Trả false nếu khung 3D chưa sẵn sàng. */
NWVT.rotate=(card,deg)=>{
  const st=NWVT.stageOf(card);if(!st)return false;
  const t=st.controls.target,off=st.camera.position.clone().sub(t);
  off.applyAxisAngle(new st.THREE.Vector3(0,1,0),deg*Math.PI/180);
  st.camera.position.copy(t).add(off);st.controls.update();return true;
};
NWVT.png=(card,name)=>{
  const st=NWVT.stageOf(card);
  if(!st){if(typeof toast==='function')toast('Khung 3D chưa sẵn sàng để chụp ảnh.','info');return}
  /* Vẽ lại ngay trước khi đọc canvas (không cần preserveDrawingBuffer),
     ghép lên nền sáng vì renderer để trong suốt. Nhãn CSS2D không nằm
     trong canvas nên không xuất hiện trong ảnh. */
  st.renderer.render(st.scene,st.camera);
  const src=st.renderer.domElement,cv=document.createElement('canvas');
  cv.width=src.width;cv.height=src.height;
  const cx=cv.getContext('2d');
  const g=cx.createRadialGradient(cv.width/2,cv.height*.3,40,cv.width/2,cv.height*.3,Math.max(cv.width,cv.height)*.75);
  g.addColorStop(0,'#eaf1ff');g.addColorStop(1,'#cfdcf7');cx.fillStyle=g;cx.fillRect(0,0,cv.width,cv.height);
  cx.drawImage(src,0,0);
  const a=document.createElement('a');
  a.download=name+'-'+new Date().toISOString().slice(0,19).replace(/[:T]/g,'-')+'.png';
  a.href=cv.toDataURL('image/png');a.click();
  if(typeof toast==='function')toast('Đã tải ảnh PNG khung hình hiện tại (không gồm nhãn chữ).','success');
};

/* ---------- Trình chiếu: nút thật của từng nơi ---------- */
/* Tìm nút điều khiển THẬT đang có trong thẻ (tra lúc bấm phím, không cache,
   vì các module dựng lại DOM theo bước/tab). Lab 3D: nút mô phỏng nằm ở
   panel ngoài khung nên tra toàn trang — .click() vẫn chạy đúng logic gốc
   và gói tin chuyển động ngay trong canvas đang trình chiếu. */
NWVT.controls=card=>{
  const q=s=>card.querySelector(s);
  if(card.matches('[data-nw-presentable="lab-sim"]'))
    return {kind:'lab-sim',prev:q('[data-nw-step="prev"]'),next:q('[data-nw-step="next"]'),play:q('[data-nw-step="play"]')};
  if(card.id==='lab3d-scene-shell')
    return {kind:'lab3d',prev:null,next:document.getElementById('lab3d-step'),
      play:document.getElementById('lab3d-play'),pause:document.getElementById('lab3d-pause')};
  if(q('#sim-play')) /* Mô phỏng gói tin: 3D có #sim-prev, sơ đồ 2D thì không */
    return {kind:'sim',prev:q('#sim-prev'),next:q('#sim-step'),play:q('#sim-play')};
  if(q('#enc-play'))return {kind:'step',prev:q('#enc-prev'),next:q('#enc-next'),play:q('#enc-play')};
  if(q('#f-play'))return {kind:'step',prev:q('#f-prev'),next:q('#f-next'),play:q('#f-play')};
  if(q('#osi-stack .osi-layer'))return {kind:'osi',prev:null,next:null,play:null};
  return {kind:'static3d',prev:null,next:null,play:null};
};
/* OSI không có nút bước: mũi tên chọn tầng kế/trước bằng cách bấm đúng nút
   tầng thật trong mô hình (thứ tự 7 → 1 như hiển thị), dừng ở hai đầu. */
NWVT.osiStep=(card,dir)=>{
  const ls=[...card.querySelectorAll('#osi-stack .osi-layer')];if(!ls.length)return false;
  const cur=ls.findIndex(el=>el.classList.contains('on'));
  const i=cur<0?(dir>0?0:ls.length-1):Math.max(0,Math.min(ls.length-1,cur+dir));
  ls[i].click();return true;
};
NWVT.step=(card,dir)=>{
  const c=NWVT.controls(card);
  if(c.kind==='osi')return NWVT.osiStep(card,dir);
  if(c.kind==='static3d')return NWVT.rotate(card,dir>0?-30:30);
  const b=dir>0?c.next:c.prev;
  if(b){if(!b.disabled)b.click();return true}
  if(dir>0&&c.play){c.play.click();return true} /* không có nút bước thì phát */
  /* Lab 3D gốc không có bước trước: ← xoay góc nhìn thật thay vì phím chết
     (gợi ý phím nói đúng điều này). Sơ đồ 2D không có gì để xoay: không làm gì. */
  if(c.kind==='lab3d')return NWVT.rotate(card,30);
  return false;
};
NWVT.togglePlay=card=>{
  const c=NWVT.controls(card);if(!c.play)return false;
  /* Lab tách nút Phát/Tạm dừng riêng: xem trạng thái chạy thật của lab3d. */
  if(c.pause){let running=false;try{running=!!(typeof lab3dPacketRun!=='undefined'&&lab3dPacketRun&&lab3dPacketRun.playing)}catch(e){}
    (running?c.pause:c.play).click();return true}
  c.play.click();return true; /* các nút Play còn lại tự đổi thành Pause */
};
/* Gợi ý phím phải nói đúng việc phím làm ở TỪNG nơi. */
NWVT.hintText=card=>{
  const c=NWVT.controls(card),exit='F / Esc: thoát';
  if(c.kind==='osi')return '→ / Space: tầng tiếp theo · ←: tầng trước · kéo để xoay · '+exit;
  if(c.kind==='static3d')return '→ / Space: xoay góc nhìn 30° · ←: xoay ngược lại · kéo để xoay tự do · '+exit;
  if(c.kind==='lab3d')return '→ / Space: gói tin đi từng bước · ←: xoay góc nhìn 30° (Lab chưa có bước trước) · P: phát / tạm dừng · '+exit;
  if(!c.prev)return '→ / Space: bước tiếp · P: phát / tạm dừng · '+exit+' (sơ đồ 2D chưa có bước trước — dùng 3D để lùi bước)';
  return '→ / Space: bước tiếp · ←: bước trước · P: phát / tạm dừng · '+exit;
};
NWVT.ensureHint=card=>{
  let h=card.querySelector(':scope > .nw-vt-keys');
  if(!h){h=document.createElement('div');h.className='nw-vt-keys';h.setAttribute('role','note');card.appendChild(h)}
  return h;
};
NWVT.present=async card=>{
  if(card.classList.contains('nw-presenting')){await NWVT.toggleFull(card);return} /* nút đã thành "Thoát trình chiếu" */
  const h=NWVT.ensureHint(card);
  h.textContent=NWVT.hintText(card);h.classList.remove('nw-vt-keys-dim');
  card.classList.add('nw-presenting');
  if(!NWVT.isFull(card))await NWVT.toggleFull(card); /* đang toàn màn hình thường thì chỉ bật trình chiếu */
  NWVT.syncBtn(card);
  /* Gợi ý nổi rõ lúc mới vào rồi mờ thành một dòng nhỏ, không che nội dung. */
  if(card._nwHintTimer)clearTimeout(card._nwHintTimer);
  card._nwHintTimer=setTimeout(()=>h.classList.add('nw-vt-keys-dim'),4500);
  const p=card.querySelector('[data-nwvt="present"]');if(p)p.focus({preventScroll:true});
};
NWVT.presentBtn=()=>{
  const b=document.createElement('button');
  b.type='button';b.className='btn btn-sm nw-vt-btn nw-vt-present';b.dataset.nwvt='present';
  b.textContent='▶ Trình chiếu';
  b.title='Trình chiếu toàn màn hình cho máy chiếu: chữ lớn, phím mũi tên điều khiển';
  b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed','false');return b;
};

NWVT.btn=(act,text,title)=>{
  const b=document.createElement('button');
  b.type='button';b.className='btn btn-ghost btn-sm nw-vt-btn';b.dataset.nwvt=act;
  b.textContent=text;b.title=title;b.setAttribute('aria-label',title);return b;
};
NWVT.enhance=(card,name)=>{
  if(!card||card.dataset.nwVt)return;
  card.dataset.nwVt='1';card.classList.add('nw-vt-target');
  const bar=document.createElement('span');bar.className='nw-vt-bar';bar.setAttribute('role','group');bar.setAttribute('aria-label','Công cụ xem');
  const has3D=!!card.querySelector('.v3-view,.sim3d-stage');
  if(has3D){
    bar.appendChild(NWVT.btn('zout','−','Thu nhỏ góc nhìn'));
    bar.appendChild(NWVT.btn('zin','+','Phóng gần góc nhìn'));
    /* Thiết bị/Topology/OSI đã có nút góc nhìn + nhãn riêng — không làm trùng. */
    if(!card.querySelector('#v3d-reset,#v3t-reset,#osi-reset')){
      bar.appendChild(NWVT.btn('reset','⌖ Góc nhìn','Đặt lại góc nhìn'));
      const lb=NWVT.btn('labels','Nhãn: bật','Bật/tắt nhãn thiết bị');lb.setAttribute('aria-pressed','true');bar.appendChild(lb);
    }
    bar.appendChild(NWVT.btn('png','⬇ Ảnh PNG','Tải ảnh PNG khung hình hiện tại để đưa vào báo cáo (không gồm nhãn chữ)'));
  }
  bar.appendChild(NWVT.btn('full','⛶ Toàn màn hình','Phóng to toàn màn hình (phím F)'));
  bar.appendChild(NWVT.presentBtn());
  bar.addEventListener('click',e=>{
    const b=e.target.closest('[data-nwvt]');if(!b)return;
    const act=b.dataset.nwvt,st=NWVT.stageOf(card);
    if(act==='full')NWVT.toggleFull(card);
    else if(act==='present')NWVT.present(card);
    else if(act==='zin')NWVT.zoom(card,.78);
    else if(act==='zout')NWVT.zoom(card,1.28);
    else if(act==='reset'&&st)st.resetView();
    else if(act==='png')NWVT.png(card,name);
    else if(act==='labels'&&st){
      const on=b.getAttribute('aria-pressed')!=='true';
      st.setLabels(on);b.setAttribute('aria-pressed',on?'true':'false');b.textContent='Nhãn: '+(on?'bật':'tắt');
    }
  });
  const simEl=card.querySelector('#sim3d-view,#sim-svg');
  if(simEl){
    /* Giống thanh trên cùng của Lab: nút luôn nhìn thấy ngay trên khung,
       không giấu dưới hàng điều khiển Play ở cuối thẻ. */
    const top=document.createElement('div');top.className='nw-vt-topbar';
    const hint=document.createElement('span');hint.className='nw-vt-hint';
    hint.textContent=simEl.id==='sim3d-view'?'Kéo để xoay · Cuộn để zoom · Phím F toàn màn hình':'Sơ đồ 2D · Phím F toàn màn hình';
    top.appendChild(hint);top.appendChild(bar);simEl.before(top);
  }else{
    const host=card.querySelector('.v3-tools,.v3-controls');
    if(host)host.appendChild(bar);else card.prepend(bar);
  }
  NWVT.ensureHint(card);
  NWVT.syncBtn(card);
};
/* Thẻ chỉ cần nút Trình chiếu (Lab 3D đã có toàn màn hình gốc; thẻ mạng tự
   dựng của lab-sim tự lo điều khiển). Kiểm tra theo sự hiện diện của nút chứ
   không chỉ dataset, để module dựng lại phần trong thẻ thì observer gắn lại
   đúng một nút, không nhân đôi. */
NWVT.enhancePresentOnly=(card,place)=>{
  if(!card)return;
  card.classList.add('nw-vt-target');
  if(!card.querySelector('[data-nwvt="present"]')){
    const b=NWVT.presentBtn();
    b.addEventListener('click',()=>NWVT.present(card));
    place(card,b);NWVT.syncBtn(card);
  }
  NWVT.ensureHint(card);
};
NWVT.scan=()=>{
  document.querySelectorAll('#v3-body .v3-card').forEach(c=>NWVT.enhance(c,'netwiz-mo-hinh-3d'));
  const sim=document.querySelector('#sim3d-view,#sim-svg');
  if(sim)NWVT.enhance(sim.closest('.card'),'netwiz-mo-phong-goi-tin');
  /* Hợp đồng lab-sim: thẻ mô phỏng mạng tự dựng, xuất hiện lúc nào cũng gắn. */
  document.querySelectorAll('.nw-ls-card[data-nw-presentable="lab-sim"]').forEach(c=>
    NWVT.enhancePresentOnly(c,(card,b)=>{
      const ctl=card.querySelector('.nw-ls-controls');
      if(ctl)ctl.appendChild(b);else card.prepend(b);
    }));
  /* Lab 3D: thêm đúng một nút vào thanh trên sẵn có, giữ nguyên nút gốc
     Góc nhìn/Toàn màn hình và không gắn thanh công cụ thứ hai. */
  NWVT.enhancePresentOnly(document.getElementById('lab3d-scene-shell'),(card,b)=>{
    b.classList.remove('btn','btn-sm');
    const acts=card.querySelector('.nw3-scene-actions');
    if(acts)acts.appendChild(b);else card.prepend(b);
  });
};
(function(){
  let queued=false;
  const queue=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;NWVT.scan()})};
  /* Một observer duy nhất: các tab 3D/mô phỏng dựng DOM động, dataset guard
     bảo đảm không gắn nút/listener trùng khi chuyển view nhiều lần. */
  new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
  document.addEventListener('fullscreenchange',()=>{
    /* Esc của trình duyệt (hoặc thoát từ ngoài): gỡ trình chiếu, trả layout. */
    if(!document.fullscreenElement)
      document.querySelectorAll('.nw-presenting').forEach(c=>{if(!c.classList.contains('nw-vt-expanded'))NWVT.clearPresent(c)});
    document.querySelectorAll('.nw-vt-target').forEach(c=>NWVT.syncBtn(c));
  });
  /* Handler phím DUY NHẤT: F như cũ + phím trình chiếu khi đang trình chiếu. */
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const t=e.target;
    if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;
    const presenting=document.querySelector('.nw-presenting');
    if(presenting&&NWVT.isFull(presenting)){
      if(e.key==='ArrowRight'||e.key===' '||e.key==='Spacebar'){
        e.preventDefault(); /* Space không cuộn trang, không bấm nhầm nút đang focus */
        NWVT.step(presenting,1);return;
      }
      if(e.key==='ArrowLeft'){if(NWVT.step(presenting,-1))e.preventDefault();return}
      if(e.key==='p'||e.key==='P'||e.key==='k'||e.key==='K'){
        if(NWVT.togglePlay(presenting))e.preventDefault();return;
      }
      if(e.key==='Escape'&&presenting.classList.contains('nw-vt-expanded')){
        e.preventDefault();NWVT.toggleFull(presenting);return; /* Esc thật do trình duyệt lo */
      }
      if(e.key!=='f'&&e.key!=='F')return;
      e.preventDefault();NWVT.toggleFull(presenting);return;
    }
    if(e.key!=='f'&&e.key!=='F')return;
    if(!document.querySelector('#v3-body,#sim3d-view,#sim-svg'))return;
    const simEl=document.querySelector('#sim3d-view,#sim-svg');
    const card=document.fullscreenElement||document.querySelector('#v3-body .nw-vt-target')||(simEl&&simEl.closest('.nw-vt-target'));
    if(card&&card.classList&&card.classList.contains('nw-vt-target')){e.preventDefault();NWVT.toggleFull(card)}
  });
  queue();
})();
