'use strict';
/* =====================================================================
   NetWiz v5 — Member 2: Nâng cấp khu vực sinh viên
   Nạp sau materials.js, ui6.js, viz3d-devices.js, viz3d-topo.js, viz3d-learn.js.
   - Tài liệu học tập: tìm kiếm + lọc theo loại tệp / bài học / trạng thái đã xem;
     xem trực tiếp PDF, ảnh, văn bản ngay trên website (không cần tải về);
     hiển thị tên – mô tả – chương – bài học – thông tin tệp; vẫn tải xuống được.
   - Bài học: thêm nút "Xem" cho tài liệu đính kèm bài học.
   - Mô hình 3D thiết bị: bổ sung đoạn giới thiệu chức năng/tầng hoạt động khi
     chưa chọn bộ phận nào (dùng đúng hook cur.intro có sẵn của viz3d-devices.js).
   - Dashboard sinh viên: thẻ "Luyện tập tính toán mạng" nối tới #/exercises.
   Không sửa file dùng chung hay mã thành viên khác — chỉ bọc (wrap) khi cần.
   ===================================================================== */
(function(){
const M2={};
window.NetWizM2=M2;
M2.state={q:'',type:'all',lesson:'all',seen:'all'};
M2.PREV_EXT=['pdf','png','jpg','jpeg','gif','txt','md','csv'];
M2.canPrev=ext=>M2.PREV_EXT.includes(ext);
M2.urls=[];
M2.revoke=function(){M2.urls.forEach(u=>{try{URL.revokeObjectURL(u)}catch(e){}});M2.urls=[]};

/* Giải phóng URL tạm của trình xem trước mỗi khi đóng modal (mọi loại modal) */
const _m2CloseModal=closeModal;
closeModal=function(){
  const root=$('#modal-root');
  const wasPv=!!(root&&root.querySelector('.modal.pv-modal'));
  _m2CloseModal();
  M2.revoke();
  if(wasPv&&getSession()&&parseHash().name==='materials'){try{render()}catch(e){}}
};

/* ---------------- Trạng thái "đã xem tài liệu" (ustate[uid].mread) ---------------- */
M2.seenMap=function(userId){const u=ustate(userId);return (u&&u.mread&&typeof u.mread==='object')?u.mread:{}};
M2.markSeen=function(userId,id){try{setU(userId,u=>{u.mread=u.mread&&typeof u.mread==='object'?u.mread:{};u.mread[id]=Date.now()})}catch(e){console.warn(e)}};

/* ---------------- Giao diện: Tài liệu học tập ---------------- */
VIEWS.materials=async(_,s)=>{
  await mockApi.delay(120);
  const [mats,users,lessons]=await Promise.all([mockApi.list('materials'),mockApi.list('users'),mockApi.list('lessons')]);
  const me=byId(users,s.id);
  const head=`<div class="page-head"><div><h2>Tài liệu học tập</h2><p>Giáo trình, slide và bài tập giảng viên chia sẻ cho lớp của bạn. Xem trực tiếp PDF, ảnh, văn bản ngay trên website hoặc tải xuống.</p></div></div>`;
  if(!me||!me.classId)return head+`<div class="card">${emptyHtml('Bạn chưa tham gia lớp nào','Tài liệu được chia sẻ theo lớp. Vào "Lớp của tôi" để nhập mã lớp.')}<div style="text-align:center"><a class="btn btn-primary" href="#/myclass">Tham gia lớp</a></div></div>`;
  const ln=id=>(byId(lessons,id)||{});
  const seen=M2.seenMap(s.id);
  const q=normName(M2.state.q);
  const exts=[...new Set(mats.map(m=>MT_TYPES[m.ext]).filter(Boolean))];
  const withMats=lessons.filter(l=>mats.some(m=>m.lessonId===l.id));
  const hasNoLesson=mats.some(m=>!m.lessonId);
  const list=mats.filter(m=>{
    if(M2.state.type!=='all'&&MT_TYPES[m.ext]!==M2.state.type)return false;
    if(M2.state.lesson==='none'&&m.lessonId)return false;
    if(M2.state.lesson!=='all'&&M2.state.lesson!=='none'&&m.lessonId!==M2.state.lesson)return false;
    if(M2.state.seen==='seen'&&!seen[m.id])return false;
    if(M2.state.seen==='unseen'&&seen[m.id])return false;
    return !q||normName(m.title+' '+(m.description||'')+' '+(m.fileName||'')).includes(q);
  }).sort((a,b)=>b.updatedAt-a.updatedAt);
  const seenCount=mats.filter(m=>seen[m.id]).length;
  const filtered=M2.state.q||M2.state.type!=='all'||M2.state.lesson!=='all'||M2.state.seen!=='all';
  const bar=`<div class="card mb" style="padding:14px 16px">
    <div class="m2-filters">
      <div class="search-box">${icon('search')}<input id="ms-q" placeholder="Tìm theo tên, mô tả, tên tệp…" aria-label="Tìm tài liệu" value="${esc(M2.state.q)}"></div>
      <select class="role-select" id="ms-type" aria-label="Lọc theo loại tệp"><option value="all">Mọi loại tệp</option>${exts.map(t=>`<option value="${esc(t)}" ${M2.state.type===t?'selected':''}>${esc(t)}</option>`).join('')}</select>
      <select class="role-select" id="ms-lesson" aria-label="Lọc theo bài học"><option value="all">Mọi chương / bài</option>${withMats.map(l=>`<option value="${esc(l.id)}" ${M2.state.lesson===l.id?'selected':''}>${esc(l.chapter||'')} · ${esc(l.title)}</option>`).join('')}${hasNoLesson?`<option value="none" ${M2.state.lesson==='none'?'selected':''}>Không gắn bài học</option>`:''}</select>
      <select class="role-select" id="ms-seen" aria-label="Lọc theo trạng thái đã xem"><option value="all">Mọi trạng thái</option><option value="unseen" ${M2.state.seen==='unseen'?'selected':''}>Chưa xem</option><option value="seen" ${M2.state.seen==='seen'?'selected':''}>Đã xem</option></select>
      <button class="btn btn-ghost btn-sm" id="ms-reset" type="button" ${filtered?'':'disabled'}>${icon('refresh')} Đặt lại</button>
    </div>
    <p class="small text-muted" style="margin:10px 0 0">Hiển thị <b>${list.length}</b>/${mats.length} tài liệu · Bạn đã xem <b>${seenCount}</b> tài liệu. Nhãn “Đã xem” được ghi nhận khi bạn mở xem trước tài liệu.</p>
  </div>`;
  const cards=list.map(m=>{
    const l=m.lessonId?ln(m.lessonId):null;
    const sv=seen[m.id];
    const viewable=M2.canPrev(m.ext);
    return `<div class="card m2-mat">
      <div class="flex" style="justify-content:space-between;align-items:flex-start;gap:8px"><b>${esc(m.title)}</b><span class="flex" style="gap:5px;flex-wrap:wrap;justify-content:flex-end">${extBadge(m.ext)}${sv?'<span class="badge badge-green">Đã xem</span>':'<span class="badge badge-gray">Chưa xem</span>'}</span></div>
      ${m.description?`<p class="small text-muted mt">${esc(m.description)}</p>`:''}
      ${l&&l.title?`<p class="small mt m2-ch">${icon('book')}<span>${esc(l.chapter||'Chương')} · <a href="#/lesson/${l.id}">${esc(l.title)}</a></span></p>`:''}
      <p class="small text-muted mt m2-file">${icon('file')}<span>${esc(m.fileName)} · ${fmtSize(m.size)} · cập nhật ${ago(m.updatedAt)}${m.version>1?' · v'+m.version:''}</span></p>
      ${sv?`<p class="small text-muted" style="margin-top:6px">Đã xem ${ago(sv)}</p>`:''}
      <div class="m2-mat-act">
        ${viewable?`<button class="btn btn-primary btn-sm" type="button" data-mprev="${m.id}">${icon('eye')} Xem tài liệu</button>`
                  :`<button class="btn btn-soft btn-sm" type="button" data-mprev="${m.id}">${icon('file')} Chi tiết tệp</button>`}
        <button class="btn ${viewable?'btn-soft':'btn-primary'} btn-sm" type="button" data-mdl="${m.id}">${icon('arrowR')} Tải xuống</button>
      </div>
    </div>`;
  }).join('');
  return head+bar+(list.length?`<div class="grid grid-2">${cards}</div>`
    :`<div class="card">${emptyHtml(mats.length?'Không có tài liệu khớp bộ lọc':'Chưa có tài liệu nào',mats.length?'Hãy thử từ khóa khác hoặc bấm "Đặt lại" để bỏ bộ lọc.':'Khi giảng viên đăng tài liệu cho lớp, chúng sẽ xuất hiện ở đây.')}</div>`);
};
BINDS.materials=async()=>{
  const q=$('#ms-q');
  if(q){let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{M2.state.q=q.value;render()},350)}}
  const bind=(id,key)=>{const el=$(id);if(el)el.onchange=e=>{M2.state[key]=e.target.value;render()}};
  bind('#ms-type','type');bind('#ms-lesson','lesson');bind('#ms-seen','seen');
  const rs=$('#ms-reset');if(rs)rs.onclick=()=>{M2.state={q:'',type:'all',lesson:'all',seen:'all'};render()};
};

/* ---------------- Xem trước tài liệu trong modal ---------------- */
M2.openPreview=async function(id){
  const s=sess();if(!s)return;
  const db=dbRead();
  const m=byId(db.materials,id);
  if(!m)return toast('Tài liệu không tồn tại hoặc đã bị xóa.','error');
  if(!MT.canAccess(db,s,m))return toast('Bạn không có quyền xem tài liệu này.','error');
  const l=m.lessonId?byId(db.lessons,m.lessonId):null;
  M2.revoke();
  const modal=openModal(`
    <div class="modal-head"><div><h3>${esc(m.title)}</h3><div class="pv-badges">${extBadge(m.ext)}<span class="small text-muted">${m.version>1?'Phiên bản v'+m.version:'Phiên bản 1'}</span></div></div><button class="btn btn-ghost btn-icon" type="button" data-close aria-label="Đóng">${icon('x')}</button></div>
    <div class="modal-body pv-body">
      <div class="pv-meta">
        ${m.description?`<div class="pv-desc">${esc(m.description)}</div>`:''}
        <div class="pv-meta-row">
          <span>${icon('file')} ${esc(m.fileName)} · ${fmtSize(m.size)}</span>
          <span>${icon('clock')} Cập nhật ${ago(m.updatedAt)}</span>
          ${l?`<span>${icon('book')} ${esc(l.chapter||'Chương')} · <a href="#/lesson/${l.id}">${esc(l.title)}</a></span>`:''}
        </div>
      </div>
      <div id="pv-stage" class="pv-stage"><div class="pv-loading"><div class="spinner"></div><span>Đang tải nội dung tài liệu…</span></div></div>
    </div>
    <div class="modal-foot pv-foot"><span class="small text-muted grow" id="pv-note"></span><button class="btn btn-ghost" type="button" data-close>Đóng</button><button class="btn btn-primary" type="button" data-mdl="${m.id}">${icon('arrowR')} Tải xuống</button></div>`,{large:true});
  modal.classList.add('pv-modal');
  const stage=$('#pv-stage',modal);
  const note=$('#pv-note',modal);
  try{
    const blob=await MT.blobStore.get(m.id);
    if(!stage||!$('#modal-root').classList.contains('open'))return;
    if(!blob){
      stage.innerHTML=`<div class="pv-msg">${icon('alert')}<b>Chưa có nội dung tệp trong trình duyệt này</b><span>Tệp đính kèm được lưu cục bộ theo từng trình duyệt. Nếu giảng viên tải tài liệu lên từ trình duyệt hoặc thiết bị khác, nội dung tệp sẽ không đi kèm dữ liệu mô tả — hãy nhờ giảng viên tải lên lại hoặc đồng bộ dữ liệu demo.</span></div>`;
      return;
    }
    const ext=m.ext;
    if(ext==='pdf'){
      const u=URL.createObjectURL(new Blob([blob],{type:'application/pdf'}));
      M2.urls.push(u);
      stage.innerHTML=`<iframe class="pv-frame" src="${u}#view=FitH" title="Xem trước ${esc(m.fileName)}"></iframe>`;
      if(note)note.innerHTML=`<a href="${u}" target="_blank" rel="noopener">Mở PDF trong tab mới</a>`;
    }else if(['png','jpg','jpeg','gif'].includes(ext)){
      const u=URL.createObjectURL(blob);
      M2.urls.push(u);
      stage.innerHTML=`<img class="pv-img" src="${u}" alt="Xem trước ${esc(m.title)}">`;
      if(note)note.innerHTML=`<a href="${u}" target="_blank" rel="noopener">Mở ảnh trong tab mới</a>`;
    }else if(['txt','md','csv'].includes(ext)){
      let txt=await blob.text();
      if(txt.length>200000)txt=txt.slice(0,200000)+'\n… (nội dung dài, đã rút gọn để hiển thị — hãy tải xuống để xem đầy đủ)';
      stage.innerHTML=`<pre class="pv-text">${esc(txt)}</pre>`;
    }else{
      stage.innerHTML=`<div class="pv-msg">${icon('file')}<b>Định dạng ${esc(MT_TYPES[ext]||ext)} chưa xem trước trực tiếp trên trình duyệt</b><span>Hãy bấm "Tải xuống" để mở bằng ứng dụng phù hợp (Word, PowerPoint, Excel…).</span></div>`;
    }
    M2.markSeen(s.id,m.id);
  }catch(e){
    if(stage)stage.innerHTML=`<div class="pv-msg">${icon('alert')}<b>Không đọc được nội dung tệp</b><span>${esc((e&&e.message)||'Lỗi không xác định')}</span></div>`;
  }
};

/* Delegate cho nút "Xem tài liệu" / "Chi tiết tệp" (nút tải xuống vẫn do materials.js xử lý) */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-mprev]');
  if(!b)return;
  e.preventDefault();
  M2.openPreview(b.dataset.mprev);
});

/* ---------------- Bài học: thêm nút Xem cho tài liệu đính kèm ---------------- */
const _m2BindLesson=BINDS.lesson;
if(typeof _m2BindLesson==='function'){
  BINDS.lesson=async(id,s)=>{
    await _m2BindLesson(id,s);
    try{
      const mats=(dbRead().materials||[]).filter(m=>m.lessonId===id);
      if(!mats.length)return;
      const byMid={};mats.forEach(m=>byMid[m.id]=m);
      $$('#view .dl-item').forEach(item=>{
        const dl=item.querySelector('button[data-mdl]');
        if(!dl)return;
        const m=byMid[dl.dataset.mdl];
        if(!m||item.querySelector('[data-mprev]'))return;
        const b=document.createElement('button');
        b.type='button';b.className='btn btn-soft btn-sm';b.dataset.mprev=m.id;
        b.innerHTML=icon(M2.canPrev(m.ext)?'eye':'file')+(M2.canPrev(m.ext)?' Xem':' Chi tiết');
        dl.before(b);
      });
    }catch(e){console.warn(e)}
  };
}

/* ---------------- Mô hình 3D: giới thiệu chức năng thiết bị (cur.intro) ---------------- */
(function(){
  if(typeof V3_DEV==='undefined')return;
  const INTRO={
    router:{layer:'Tầng 3 – Mạng (Network)',text:'Router nối các mạng khác nhau và chọn đường đi (định tuyến) cho gói tin dựa trên địa chỉ IP. Router gia đình thường tích hợp thêm cổng switch (LAN) và access point (Wi-Fi).'},
    switch:{layer:'Tầng 2 – Liên kết dữ liệu (Data Link)',text:'Switch chuyển khung (frame) tới đúng cổng theo địa chỉ MAC. Switch học bảng địa chỉ MAC từ địa chỉ nguồn của các khung đi qua; switch lớp 3 có thể định tuyến thêm theo IP.'},
    server:{layer:'Hoạt động ở mọi tầng ứng dụng (tầng 5–7)',text:'Máy chủ cung cấp dịch vụ mạng (Web, DNS, DHCP, Mail, Tệp…) cho máy khách. Cấu hình phần cứng hướng tới chạy liên tục 24/7: nguồn dự phòng, ổ đĩa thay nóng, RAM có kiểm tra lỗi ECC.'},
    pc:{layer:'Thiết bị đầu cuối (host)',text:'Máy tính tạo và nhận dữ liệu. Hệ điều hành cài đặt ngăn xếp giao thức TCP/IP; card mạng (NIC) gửi/nhận khung Ethernet hoặc khung Wi-Fi.'},
    firewall:{layer:'Chủ yếu tầng 3–4, có thể kiểm tra đến tầng 7',text:'Tường lửa kiểm soát lưu lượng giữa vùng tin cậy (LAN) và vùng không tin cậy (Internet) theo bảng luật: địa chỉ IP, số cổng, giao thức và trạng thái kết nối.'},
    ap:{layer:'Tầng 1–2 – Vật lý & Liên kết dữ liệu',text:'Access Point là cầu nối giữa mạng không dây (chuẩn IEEE 802.11) và mạng có dây (Ethernet). AP chuyển tiếp khung giữa hai môi trường và thường nhận nguồn điện qua cáp mạng (PoE).'}
  };
  Object.keys(INTRO).forEach(k=>{
    const orig=V3_DEV[k];
    if(typeof orig!=='function'||orig._m2)return;
    const wrapped=function(){
      const o=orig();
      if(o&&!o.intro)o.intro='Tầng hoạt động: '+INTRO[k].layer+'. '+INTRO[k].text+' Nhấp vào từng bộ phận trên mô hình (hoặc chọn trong danh sách) để xem chức năng chi tiết.';
      return o;
    };
    wrapped._m2=true;
    V3_DEV[k]=wrapped;
  });
})();

/* ---------------- Dashboard sinh viên: thẻ luyện tập tính toán ---------------- */
M2.dashCard=function(s){
  const XQ=window.NetWizXQ;
  if(!XQ)return '';
  let st;try{st=XQ.stats(s.id)}catch(e){return ''}
  const last=st.history[0];
  const label=h=>h.topic==='mixed'?'Đề tổng hợp':((XQ.TOPICS[h.topic]||{}).label||h.topic);
  return `<div class="card mt m2-dash"><div class="flex" style="justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center">
    <div class="grow" style="min-width:220px"><div class="card-title" style="margin:0">${icon('calc')} Luyện tập tính toán mạng</div>
      <p class="small text-muted" style="margin-top:6px">${last?`Lượt gần nhất: <b>${esc(label(last))}</b> — đúng <b>${last.correct}/${last.total}</b> (${Math.round(last.correct/last.total*100)}%), ${esc(ago(last.ts))}. Tổng cộng ${st.rounds} lượt · ${st.total} câu · tỉ lệ đúng ${st.pct}%.`:'Bạn chưa có lượt luyện tập nào. Làm bài tập subnetting, địa chỉ IP/CIDR và kiến thức mạng để theo dõi tiến bộ tại đây.'}</p></div>
    <a class="btn btn-primary btn-sm" href="#/exercises">${icon('edit')} ${last?'Luyện tiếp':'Bắt đầu luyện tập'}</a></div></div>`;
};
const _m2Dash=VIEWS.dashboard;
if(typeof _m2Dash==='function'){
  VIEWS.dashboard=async(p,s)=>{
    const html=await _m2Dash(p,s);
    try{return html+M2.dashCard(s)}catch(e){console.warn(e);return html}
  };
}
})();
