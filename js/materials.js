'use strict';
/* =====================================================================
   NetWiz v5 — Giai đoạn 5: Tài liệu giáo trình + báo cáo học tập
   Nạp sau notify.js.
   - Tệp tài liệu lưu trong IndexedDB (không nhồi vào LocalStorage); thông tin
     mô tả (`materials`) lưu cùng DB demo. Quyền truy cập kiểm tra ở MT.download.
   - Mọi thứ nằm trong trình duyệt hiện tại: đây là bản demo, không phải kho
     tệp phía máy chủ.
   - Báo cáo học tập tổng hợp từ dữ liệu thật của các giai đoạn trước.
   ===================================================================== */
const MT={};
const MT_MAX=10*1024*1024; // 10 MB
const MT_TYPES={pdf:'PDF',doc:'Word',docx:'Word',ppt:'PowerPoint',pptx:'PowerPoint',xls:'Excel',xlsx:'Excel',csv:'CSV',txt:'Văn bản',md:'Markdown',zip:'Nén',png:'Ảnh',jpg:'Ảnh',jpeg:'Ảnh',gif:'Ảnh'};
const fmtSize=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB';
const fileExt=name=>{const m=/\.([A-Za-z0-9]+)$/.exec(String(name||''));return m?m[1].toLowerCase():''};
const cleanName=name=>String(name||'').split(/[\\/]/).pop().replace(/[\u0000-\u001f<>:"|?*]/g,'').trim().slice(0,120);

/* ---------------- IndexedDB ---------------- */
const MT_DB={
  _p:null,
  open(){
    if(this._p)return this._p;
    this._p=new Promise((res,rej)=>{
      if(!window.indexedDB)return rej(new Error('Trình duyệt không hỗ trợ lưu tệp (IndexedDB).'));
      const r=indexedDB.open('netwiz_files',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('blobs');
      r.onsuccess=()=>res(r.result);
      r.onerror=()=>rej(new Error('Không mở được kho lưu tệp của trình duyệt.'));
    });
    this._p.catch(()=>{this._p=null});
    return this._p;
  },
  async tx(mode,fn){
    const db=await this.open();
    return new Promise((res,rej)=>{
      const t=db.transaction('blobs',mode);const st=t.objectStore('blobs');const rq=fn(st);
      t.oncomplete=()=>res(rq&&rq.result);
      t.onabort=t.onerror=()=>{const e=t.error;rej(new Error(e&&e.name==='QuotaExceededError'?'Bộ nhớ trình duyệt đã đầy nên không thể lưu tệp.':'Không thể ghi tệp vào kho lưu trữ.'))};
    });
  },
  put(id,blob){return this.tx('readwrite',s=>s.put(blob,id))},
  get(id){return this.tx('readonly',s=>s.get(id))},
  del(id){return this.tx('readwrite',s=>s.delete(id))}
};
MT.blobStore=MT_DB;

/* ---------------- Kiểm tra tệp ---------------- */
function mtCheckFile(file){
  if(!file||!file.name)fail('Hãy chọn một tệp.');
  const name=cleanName(file.name),ext=fileExt(name);
  if(!name)fail('Tên tệp không hợp lệ.');
  if(!MT_TYPES[ext])fail('Loại tệp .'+(ext||'?')+' không được hỗ trợ. Cho phép: '+Object.keys(MT_TYPES).join(', ')+'.');
  if(!file.size)fail('Tệp rỗng.');
  if(file.size>MT_MAX)fail(`Tệp quá lớn (${fmtSize(file.size)}). Tối đa ${fmtSize(MT_MAX)}.`);
  return {name,ext};
}
function mtMeta(db,s,v,existing){
  const title=String(v.title||'').trim();
  if(title.length<3)fail('Tên tài liệu cần ít nhất 3 ký tự.');
  if(title.length>120)fail('Tên tài liệu tối đa 120 ký tự.');
  const description=String(v.description||'').trim();if(description.length>300)fail('Mô tả tối đa 300 ký tự.');
  const c=byId(db.classes,existing?existing.classId:v.classId);
  if(!c||c.teacherId!==s.id)fail('Bạn chỉ được thêm tài liệu cho lớp mình chủ nhiệm.');
  let lessonId='';
  if(v.lessonId){if(!byId(db.lessons,v.lessonId))fail('Bài giảng được chọn không tồn tại.');lessonId=v.lessonId}
  return {title,description,classId:c.id,lessonId};
}
function mtOwn(db,s,id){
  const m=byId(db.materials,id);if(!m)fail('Tài liệu không tồn tại hoặc đã bị xóa.');
  const c=byId(db.classes,m.classId);
  if(s.role!=='admin'&&(!c||c.teacherId!==s.id))fail('Bạn không quản lý tài liệu này.');
  return m;
}

/* ---------------- Nghiệp vụ ---------------- */
function mtReadBlob(file,onProgress){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onprogress=e=>{if(e.lengthComputable&&onProgress)onProgress(Math.round(e.loaded/e.total*78),'Đang đọc tệp')};
    reader.onerror=()=>reject(new Error('Không đọc được tệp đã chọn.'));
    reader.onabort=()=>reject(new Error('Đã hủy thao tác đọc tệp.'));
    reader.onload=()=>{if(onProgress)onProgress(82,'Đang chuẩn bị lưu trữ');resolve(new Blob([reader.result],{type:file.type||'application/octet-stream'}))};
    reader.readAsArrayBuffer(file);
  });
}
MT.upload=async function(v,file,onProgress){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const f=mtCheckFile(file);
  const meta=mtMeta(db,s,{...v,title:String(v.title||'').trim()||f.name.replace(/\.[^.]+$/,'')});
  if(db.materials.some(m=>m.classId===meta.classId&&m.fileName===f.name&&m.size===file.size&&m.lessonId===meta.lessonId))fail('Tệp này đã được tải lên cho lớp.');
  const id=uid();
  const blob=await mtReadBlob(file,onProgress);
  if(onProgress)onProgress(88,'Đang lưu vào IndexedDB');
  await MT_DB.put(id,blob);
  try{
    if(onProgress)onProgress(96,'Đang lưu thông tin tài liệu');
    const db2=dbRead();
    const m={id,...meta,fileName:f.name,ext:f.ext,mime:file.type||'application/octet-stream',size:file.size,uploaderId:s.id,uploaderName:s.name,version:1,downloads:0,createdAt:Date.now(),updatedAt:Date.now(),storage:'indexeddb'};
    db2.materials.push(m);mockApi._save(db2);
    CW.log('Tải lên tài liệu',`${meta.title} (${fmtSize(file.size)})`,meta.classId);
    if(onProgress)onProgress(100,'Đã lưu thành công');return m;
  }catch(e){await MT_DB.del(id).catch(()=>{});throw e}
};
MT.replaceFile=async function(id,file,onProgress){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const m=mtOwn(db,s,id);const f=mtCheckFile(file);
  const blob=await mtReadBlob(file,onProgress);if(onProgress)onProgress(88,'Đang thay tệp trong IndexedDB');
  await MT_DB.put(id,blob);
  const db2=dbRead();const m2=byId(db2.materials,id);
  Object.assign(m2,{fileName:f.name,ext:f.ext,mime:file.type||'application/octet-stream',size:file.size,version:(m.version||1)+1,updatedAt:Date.now(),storage:'indexeddb'});
  mockApi._save(db2);CW.log('Thay tài liệu',`${m.title} → v${m2.version}`,m.classId);if(onProgress)onProgress(100,'Đã thay tệp thành công');return m2;
};
MT.update=async function(id,v){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const m=mtOwn(db,s,id);
  const meta=mtMeta(db,s,v,m);Object.assign(m,{title:meta.title,description:meta.description,lessonId:meta.lessonId,updatedAt:Date.now()});
  mockApi._save(db);CW.log('Sửa tài liệu',m.title,m.classId);return m;
};
MT.remove=async function(id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const m=mtOwn(db,s,id);
  db.materials=db.materials.filter(x=>x.id!==id);mockApi._save(db);
  await MT_DB.del(id).catch(()=>{});CW.log('Xóa tài liệu',m.title,m.classId);
};
MT.canAccess=function(db,s,m){
  if(!s||!m)return false;
  if(s.role==='admin')return true;
  if(s.role==='teacher'){const c=byId(db.classes,m.classId);return !!c&&c.teacherId===s.id}
  const u=byId(db.users,s.id);return !!u&&u.status==='active'&&u.classId===m.classId;
};
MT.download=async function(id){
  const s=sess();if(!s)fail('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');
  await mockApi.delay(100);
  const db=dbRead();const m=byId(db.materials,id);
  if(!m)fail('Tài liệu không tồn tại hoặc đã bị xóa.');
  if(!MT.canAccess(db,s,m))fail('Bạn không có quyền tải tài liệu này.');
  const blob=await MT_DB.get(id);
  if(!blob)fail('Không tìm thấy nội dung tệp trong trình duyệt này (tệp được lưu cục bộ theo từng trình duyệt).');
  if(s.role==='student'){const d2=dbRead();const m2=byId(d2.materials,id);if(m2){m2.downloads=(m2.downloads||0)+1;mockApi._save(d2)}}
  return {blob,name:m.fileName};
};
function mtSave(blob,name){
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
MT.preview=async function(id){
  const r=await MT.download(id);const m=byId(dbRead().materials,id);
  if(!m||m.ext!=='pdf')throw new Error('Chỉ hỗ trợ đọc trực tiếp file PDF. Hãy tải tệp này về để mở bằng ứng dụng phù hợp.');
  const url=URL.createObjectURL(new Blob([r.blob],{type:'application/pdf'}));
  const modal=openModal(`<div class="modal-head"><div><h3>Đọc tài liệu PDF</h3><p class="small text-muted">${esc(r.name)}</p></div><div class="head-actions"><button class="btn btn-soft btn-sm" id="mt-pdf-full">Toàn màn hình</button><button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div></div><div class="modal-body mt-pdf-body"><iframe id="mt-pdf-frame" class="mt-pdf-frame" title="Trình đọc PDF: ${esc(r.name)}" src="${url}#toolbar=1&navpanes=0&view=FitH" allow="fullscreen"></iframe><div class="small text-muted mt-pdf-note">Trình đọc PDF tích hợp của trình duyệt cung cấp điều hướng trang, phóng to/thu nhỏ và tìm kiếm. Nếu trình duyệt không hiển thị PDF nhúng, hãy tải tệp về để mở.</div></div><div class="modal-foot"><button class="btn btn-ghost" data-close>Đóng</button><button class="btn btn-primary" id="mt-pdf-download">${icon('arrowR')} Tải PDF</button></div>`,{large:true});
  const frame=$('#mt-pdf-frame',modal);$('#mt-pdf-full',modal).onclick=()=>{if(frame.requestFullscreen)frame.requestFullscreen().catch(()=>toast('Trình duyệt không cho phép toàn màn hình.','info'))};
  $('#mt-pdf-download',modal).onclick=()=>mtSave(r.blob,r.name);
  const root=$('#modal-root'),observer=new MutationObserver(()=>{if(!root.contains(modal)){URL.revokeObjectURL(url);observer.disconnect()}});observer.observe(root,{childList:true,subtree:true});
};
document.addEventListener('click',async e=>{
  const preview=e.target.closest('[data-mpv]');
  if(preview){e.preventDefault();preview.disabled=true;try{await MT.preview(preview.dataset.mpv)}catch(err){toast(err.message,'error')}finally{preview.disabled=false}return}
  const b=e.target.closest('[data-mdl]');if(!b)return;
  e.preventDefault();b.disabled=true;
  try{const r=await MT.download(b.dataset.mdl);mtSave(r.blob,r.name);toast('Đang tải xuống: '+r.name,'success')}
  catch(err){toast(err.message,'error')}
  finally{b.disabled=false}
});

/* ---------------- Dữ liệu, phạm vi, quyền ---------------- */
const _mtInit=initDb;
initDb=function(){_mtInit();const db=mockApi._db();if(!Array.isArray(db.materials)||!db.materials.length){db.materials=seedData().materials;mockApi._save(db)}};
const _mtSeed=seedData;
seedData=function(){const d=_mtSeed();const now=Date.now();d.materials=[
{id:'mt1',title:'Giáo trình Mạng máy tính — Tổng quan OSI & TCP/IP',description:'Slide bài 1: mô hình OSI 7 tầng, TCP/IP 4 tầng, đóng gói dữ liệu.',fileName:'bai1-osi-tcpip.pdf',ext:'pdf',size:2457600,classId:'c1',lessonId:null,version:1,downloads:12,createdAt:now-7*864e5,updatedAt:now-7*864e5},
{id:'mt2',title:'Bài tập tính toán Subnet & VLSM',description:'20 bài tập chia mạng con kèm đáp án chi tiết.',fileName:'bai-tap-subnet-vlsm.pdf',ext:'pdf',size:1228800,classId:'c1',lessonId:null,version:1,downloads:8,createdAt:now-5*864e5,updatedAt:now-5*864e5},
{id:'mt3',title:'Slide Giao thức TCP/UDP & DNS',description:'So sánh TCP/UDP, quá trình phân giải DNS, HTTP/HTTPS.',fileName:'slide-tcp-udp-dns.pdf',ext:'pdf',size:1843200,classId:'c1',lessonId:null,version:2,downloads:15,createdAt:now-3*864e5,updatedAt:now-864e5},
{id:'mt4',title:'Hướng dẫn thực hành Lab tô pô',description:'Các bước dựng tô pô, đặt IP, nối dây và ping kiểm tra.',fileName:'huong-dan-lab-topo.pdf',ext:'pdf',size:921600,classId:'c1',lessonId:null,version:1,downloads:6,createdAt:now-2*864e5,updatedAt:now-2*864e5}
];return d};
(function(){
  const _list=mockApi.list,_get=mockApi.get,_create=mockApi.create,_update=mockApi.update,_remove=mockApi.remove;
  const scope=(col,arr)=>{
    if(col!=='materials')return arr;
    const s=sess();if(!s)return [];const db=dbRead();
    return arr.filter(m=>MT.canAccess(db,s,m));
  };
  const block=col=>{if(col==='materials')fail('Tài liệu chỉ được thay đổi qua chức năng Tài liệu giáo trình.')};
  mockApi.list=async col=>scope(col,await _list.call(mockApi,col));
  mockApi.get=async(col,id)=>{const r=await _get.call(mockApi,col,id);if(!r)return null;return scope(col,[r]).length?r:null};
  mockApi.create=async(col,d)=>{block(col);return _create.call(mockApi,col,d)};
  mockApi.update=async(col,id,p)=>{block(col);return _update.call(mockApi,col,id,p)};
  mockApi.remove=async(col,id)=>{block(col);return _remove.call(mockApi,col,id)};
  const _del=CW.deleteClass;
  CW.deleteClass=async function(id){
    const n=(dbRead().materials||[]).filter(m=>m.classId===id).length;
    if(n)fail(`Lớp còn ${n} tài liệu giáo trình. Hãy xóa các tài liệu này trước khi xóa lớp.`);
    return _del.call(CW,id);
  };
})();
/* Thông báo: tài liệu mới + giảng viên trả lời câu hỏi */
NT_CAT.material={label:'Tài liệu',badge:'badge-cyan',icon:'folder',tone:'cyan'};
const _mtFeed=NT.feed;
NT.feed=function(db,uid){
  const out=_mtFeed(db,uid);const u=byId(db.users,uid);if(!u||u.role!=='student')return out;
  const st=(db.ustate||{})[uid]||{};const now=Date.now();
  const add=(id,cat,title,sub,ts,link)=>out.push({id,cat,title,sub,ts,link,read:!!(st.nread&&st.nread[id]),...NT_CAT[cat],catLabel:NT_CAT[cat].label});
  (db.materials||[]).filter(m=>m.classId===u.classId&&now-m.updatedAt<14*DAY).forEach(m=>add('mt-'+m.id+'-'+m.version,'material',(m.version>1?'Tài liệu cập nhật: ':'Tài liệu mới: ')+m.title,`${m.fileName} · ${fmtSize(m.size)}`,m.updatedAt,'materials'));
  (db.comments||[]).filter(c=>c.parentId&&c.role==='teacher'&&now-c.createdAt<14*DAY).forEach(c=>{
    const p=byId(db.comments,c.parentId);if(!p||p.userId!==uid)return;
    const l=byId(db.lessons,c.lessonId);add('cmr-'+c.id,'class','Giảng viên đã trả lời câu hỏi của bạn',`${l?l.title+' · ':''}${c.text.slice(0,70)}`,c.createdAt,'lesson/'+c.lessonId);
  });
  return out.sort((a,b)=>b.ts-a.ts);
};

/* ---------------- Giao diện: giảng viên / admin ---------------- */
let mtF={cls:'all',q:''};
const extBadge=e=>`<span class="badge badge-blue">${esc((MT_TYPES[e]||e).toString())}</span>`;
VIEWS.tmaterials=async(_,s)=>{
  await mockApi.delay(120);
  const [mats,classes,lessons]=await Promise.all([mockApi.list('materials'),mockApi.list('classes'),mockApi.list('lessons')]);
  const mine=s.role==='admin'?classes:classes.filter(c=>c.teacherId===s.id);
  const q=normName(mtF.q);
  const list=mats.filter(m=>(mtF.cls==='all'||m.classId===mtF.cls)&&(!q||normName(m.title+' '+m.fileName).includes(q))).sort((a,b)=>b.updatedAt-a.updatedAt);
  const ln=id=>(byId(lessons,id)||{}).title||'';
  const total=list.reduce((x,m)=>x+m.size,0);
  return `<div class="page-head"><div><h2>Tài liệu giáo trình</h2><p>${list.length} tài liệu · ${fmtSize(total)} · tối đa ${fmtSize(MT_MAX)} mỗi tệp.${s.role==='admin'?' Admin chỉ xem và xóa.':''}</p></div><div class="head-actions">${s.role==='teacher'?`<button class="btn btn-primary" id="mt-add">${icon('plus')} Tải tài liệu lên</button>`:''}</div></div>
  <div class="card mb" style="padding:12px 16px"><div class="flex" style="flex-wrap:wrap"><input id="mt-q" class="grow" style="min-width:180px" placeholder="Tìm tài liệu…" aria-label="Tìm tài liệu" value="${esc(mtF.q)}"><select class="role-select" id="mt-cls" aria-label="Lớp"><option value="all">Mọi lớp</option>${mine.map(c=>`<option value="${c.id}" ${mtF.cls===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">${list.length?`<table><thead><tr><th>Tài liệu</th><th>Tệp</th><th>Lớp</th><th>Bài giảng</th><th>Cập nhật</th><th>Tải</th><th style="text-align:right">Thao tác</th></tr></thead><tbody>${list.map(m=>`<tr><td><b>${esc(m.title)}</b>${m.description?`<div class="small text-muted" style="max-width:260px">${esc(m.description)}</div>`:''}</td><td>${extBadge(m.ext)} <span class="small">${esc(m.fileName)}</span><div class="small text-muted">${fmtSize(m.size)} · v${m.version}</div></td><td>${classBadge(m.classId)}</td><td class="small">${esc(ln(m.lessonId))||'—'}</td><td class="small">${fmtDateTime(m.updatedAt)}<div class="text-muted">${esc(m.uploaderName||'')}</div></td><td>${m.downloads||0}</td>
   <td><div class="row-actions">${m.ext==='pdf'?`<button class="btn btn-soft btn-sm btn-icon" data-mpv="${m.id}" title="Đọc PDF">${icon('book')}</button>`:''}<button class="btn btn-soft btn-sm btn-icon" data-mdl="${m.id}" title="Tải xuống">${icon('arrowR')}</button>${s.role==='teacher'?`<button class="btn btn-ghost btn-sm btn-icon" data-medit="${m.id}" title="Sửa thông tin">${icon('edit')}</button><button class="btn btn-ghost btn-sm btn-icon" data-mrep="${m.id}" title="Thay tệp">${icon('refresh')}</button>`:''}<button class="btn btn-danger btn-sm btn-icon" data-mdel="${m.id}" title="Xóa">${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table>`:emptyHtml(mats.length?'Không có tài liệu khớp bộ lọc':'Chưa có tài liệu nào',s.role==='teacher'?'Bấm "Tải tài liệu lên" để thêm giáo trình, slide hoặc bài tập cho lớp.':'')}</div></div><input type="file" id="mt-file-rep" hidden>`;
};
function materialForm(s,db,m){
  const classes=db.classes.filter(c=>c.teacherId===s.id);
  const md=openModal(`<div class="modal-head"><h3>${m?'Sửa thông tin tài liệu':'Tải tài liệu lên'}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body">
   ${m?'':`<label class="mt-dropzone" id="mf-dropzone"><input type="file" id="mf-file" accept=".pdf,${Object.keys(MT_TYPES).map(x=>'.'+x).join(',')}"><span class="mt-drop-icon">${icon('file')}</span><b>Kéo thả tệp vào đây hoặc bấm để chọn</b><small>PDF, Word, PowerPoint, Excel, CSV, TXT, ZIP, ảnh · tối đa ${fmtSize(MT_MAX)}</small><span class="mt-selected-file" id="mf-selected">Chưa chọn tệp</span></label>`}
   <div class="field"><label>Tên tài liệu</label><input id="mf-title" maxlength="120" value="${esc(m?m.title:'')}" placeholder="Để trống sẽ lấy theo tên tệp"></div>
   <div class="grid grid-2"><div class="field"><label>Lớp</label><select id="mf-class" ${m?'disabled':''}>${classes.map(c=>`<option value="${c.id}" ${m&&m.classId===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
   <div class="field"><label>Gắn với bài giảng</label><select id="mf-lesson"><option value="">Không gắn</option>${db.lessons.map(l=>`<option value="${l.id}" ${m&&m.lessonId===l.id?'selected':''}>${esc(l.chapter+' · '+l.title)}</option>`).join('')}</select></div></div>
   <div class="field"><label>Mô tả</label><textarea id="mf-desc" rows="2" maxlength="300">${esc(m?m.description:'')}</textarea></div>
   <div class="mt-upload-progress" id="mf-progress-wrap" hidden><div class="flex" style="justify-content:space-between"><b id="mf-progress-label">Đang chuẩn bị</b><span id="mf-progress-value">0%</span></div><div class="progress mt"><span id="mf-progress-bar" style="width:0%"></span></div></div>
   <div class="err" id="mf-err" style="color:var(--red);font-weight:600;font-size:13px"></div></div>
   <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="mf-save">${icon('check')} ${m?'Lưu':'Tải lên'}</button></div>`);
  const fileInput=$('#mf-file',md),drop=$('#mf-dropzone',md),selected=$('#mf-selected',md);
  if(fileInput){
    const showFile=f=>{if(!f)return;selected.textContent=`${f.name} · ${fmtSize(f.size)}`;selected.classList.add('chosen');if(!$('#mf-title',md).value)$('#mf-title',md).value=f.name.replace(/\.[^.]+$/,'')};
    fileInput.onchange=()=>showFile(fileInput.files[0]);
    ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('dragover')}));
    ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('dragover')}));
    drop.addEventListener('drop',e=>{const f=e.dataTransfer.files[0];if(!f)return;try{const dt=new DataTransfer();dt.items.add(f);fileInput.files=dt.files;showFile(f)}catch(_){toast('Không thể gắn tệp kéo thả. Hãy bấm để chọn tệp.','info')}});
  }
  $('#mf-save',md).onclick=async()=>{
    const btn=$('#mf-save',md),err=$('#mf-err',md),wrap=$('#mf-progress-wrap',md);btn.disabled=true;err.textContent='';
    const updateProgress=(pct,label)=>{if(!wrap)return;wrap.hidden=false;$('#mf-progress-label',md).textContent=label;$('#mf-progress-value',md).textContent=pct+'%';$('#mf-progress-bar',md).style.width=pct+'%'};
    try{
      const v={title:$('#mf-title',md).value,classId:$('#mf-class',md).value,lessonId:$('#mf-lesson',md).value,description:$('#mf-desc',md).value};
      if(m)await MT.update(m.id,v);else await MT.upload(v,fileInput.files[0],updateProgress);
      closeModal();toast(m?'Đã cập nhật tài liệu':'Đã tải tài liệu lên kho của trình duyệt','success');render();
    }catch(e){btn.disabled=false;err.textContent=e.message}
  };
}
BINDS.tmaterials=async(_,s)=>{
  const db=dbRead();
  const add=$('#mt-add');if(add)add.onclick=()=>{if(!db.classes.some(c=>c.teacherId===s.id))return toast('Bạn cần có lớp học trước khi tải tài liệu.','error');materialForm(s,db,null)};
  $$('[data-medit]').forEach(b=>b.onclick=()=>materialForm(s,db,byId(db.materials,b.dataset.medit)));
  $$('[data-mdel]').forEach(b=>b.onclick=()=>{const m=byId(db.materials,b.dataset.mdel);openConfirm('Xóa tài liệu?',`"${m.title}" sẽ bị xóa khỏi kho và sinh viên không tải được nữa.`,async()=>{await MT.remove(m.id);toast('Đã xóa tài liệu','info');render()})});
  const rep=$('#mt-file-rep');let target=null;
  $$('[data-mrep]').forEach(b=>b.onclick=()=>{target=b.dataset.mrep;rep.value='';rep.click()});
  if(rep)rep.onchange=async()=>{if(!rep.files[0]||!target)return;try{const m=await MT.replaceFile(target,rep.files[0]);toast('Đã thay tệp (phiên bản '+m.version+')','success');render()}catch(e){toast(e.message,'error')}};
  $('#mt-q').oninput=(()=>{let t;return e=>{clearTimeout(t);t=setTimeout(()=>{mtF.q=e.target.value;render()},350)}})();
  $('#mt-cls').onchange=e=>{mtF.cls=e.target.value;render()};
};

/* ---------------- Giao diện: sinh viên ---------------- */
let mtS={q:'',type:'all'};
VIEWS.materials=async(_,s)=>{
  await mockApi.delay(120);
  const [mats,users,lessons,classes]=await Promise.all([mockApi.list('materials'),mockApi.list('users'),mockApi.list('lessons'),mockApi.list('classes')]);
  const me=byId(users,s.id);
  const head=`<div class="page-head"><div><h2>Tài liệu học tập</h2><p>Giáo trình, slide và bài tập giảng viên chia sẻ cho lớp của bạn.</p></div></div>`;
  if(!me||!me.classId)return head+`<div class="card">${emptyHtml('Bạn chưa tham gia lớp nào','Tài liệu được chia sẻ theo lớp. Vào "Lớp của tôi" để nhập mã lớp.')}<div style="text-align:center"><a class="btn btn-primary" href="#/myclass">Tham gia lớp</a></div></div>`;
  const q=normName(mtS.q);
  const exts=[...new Set(mats.map(m=>MT_TYPES[m.ext]))];
  const list=mats.filter(m=>(mtS.type==='all'||MT_TYPES[m.ext]===mtS.type)&&(!q||normName(m.title+' '+m.description).includes(q))).sort((a,b)=>b.updatedAt-a.updatedAt);
  const ln=id=>(byId(lessons,id)||{});
  return head+`<div class="card mb" style="padding:12px 16px"><div class="flex" style="flex-wrap:wrap"><input id="ms-q" class="grow" style="min-width:180px" placeholder="Tìm tài liệu…" aria-label="Tìm tài liệu" value="${esc(mtS.q)}"><select class="role-select" id="ms-type" aria-label="Loại tệp"><option value="all">Mọi loại</option>${exts.map(t=>`<option ${mtS.type===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div></div>
  ${list.length?`<div class="grid grid-2">${list.map(m=>`<div class="card"><div class="flex" style="justify-content:space-between;align-items:flex-start"><b>${esc(m.title)}</b>${extBadge(m.ext)}</div>${m.description?`<p class="small text-muted mt">${esc(m.description)}</p>`:''}<p class="small text-muted mt">${esc(m.fileName)} · ${fmtSize(m.size)} · cập nhật ${ago(m.updatedAt)}${m.version>1?' · v'+m.version:''}</p>${m.lessonId&&ln(m.lessonId).title?`<p class="small">📖 <a href="#/lesson/${m.lessonId}">${esc(ln(m.lessonId).title)}</a></p>`:''}<div class="mt head-actions">${m.ext==='pdf'?`<button class="btn btn-primary btn-sm" data-mpv="${m.id}">${icon('book')} Đọc PDF</button>`:''}<button class="btn btn-ghost btn-sm" data-mdl="${m.id}">${icon('arrowR')} Tải xuống</button></div></div>`).join('')}</div>`:`<div class="card">${emptyHtml(mats.length?'Không có tài liệu khớp bộ lọc':'Chưa có tài liệu nào','Khi giảng viên đăng tài liệu cho lớp, chúng sẽ xuất hiện ở đây.')}</div>`}`;
};
BINDS.materials=async()=>{
  const q=$('#ms-q');if(q){let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{mtS.q=q.value;render()},350)};$('#ms-type').onchange=e=>{mtS.type=e.target.value;render()}}
};
/* Tài liệu gắn với bài học hiển thị cuối trang bài học */
const _mtLesson=VIEWS.lesson;
VIEWS.lesson=async(param,s)=>{
  const html=await _mtLesson(param,s);
  try{
    const mats=await mockApi.list('materials');const L=mats.filter(m=>m.lessonId===param);
    if(!L.length)return html;
    return html+`<div class="card mt"><div class="card-title">${icon('folder')} Tài liệu đính kèm bài học</div><div class="dl-list">${L.map(m=>`<div class="dl-item"><div class="grow"><b>${esc(m.title)}</b><span>${esc(m.fileName)} · ${fmtSize(m.size)}</span></div>${m.ext==='pdf'?`<button class="btn btn-primary btn-sm" data-mpv="${m.id}">${icon('book')} Đọc</button>`:''}<button class="btn btn-soft btn-sm" data-mdl="${m.id}">${icon('arrowR')} Tải</button></div>`).join('')}</div></div>`;
  }catch(e){return html}
};

/* ---------------- Báo cáo kết quả & tiến độ học tập (GV/Admin) ---------------- */
let prF={cls:''};
function classReport(db,classId){
  const students=db.users.filter(u=>u.role==='student'&&u.status==='active'&&u.classId===classId);
  const nl=(db.lessons||[]).length;
  const sessions=(db.attendance||[]).filter(a=>a.classId===classId);
  const exams=(db.exams||[]).filter(e=>e.classId===classId&&e.status==='published');
  return students.map(u=>{
    const reads=((db.ustate||{})[u.id]||{}).reads||{};
    const lesson=nl?Math.round(Object.values(reads).reduce((x,y)=>x+Math.min(100,y||0),0)/nl):0;
    const as=CW.visible(db,u.id);
    const subs=(db.submissions||[]).filter(x=>x.userId===u.id&&x.type==='assignment'&&as.some(a=>a.id===x.refId));
    const graded=subs.filter(x=>x.status==='graded'&&x.score!=null);
    const asAvg=graded.length?Math.round(graded.reduce((x,y)=>x+y.score,0)/graded.length*100)/100:null;
    const best=exams.map(e=>{const a=(db.examAttempts||[]).filter(t=>t.examId===e.id&&t.userId===u.id&&t.status==='submitted');return a.length?Math.max(...a.map(t=>t.score)):null}).filter(x=>x!=null);
    const exAvg=best.length?Math.round(best.reduce((x,y)=>x+y,0)/best.length*100)/100:null;
    const att=AT.studentStats(sessions,db.attendanceRecords||[],u.id);
    const flags=[];
    if(att.rate!=null&&att.rate<AT_LOW_RATE)flags.push('Chuyên cần thấp');
    if(as.length&&subs.length/as.length<0.5)flags.push('Nộp bài ít');
    if((asAvg!=null&&asAvg<5)||(exAvg!=null&&exAvg<5))flags.push('Điểm thấp');
    if(exams.length&&best.length===0)flags.push('Chưa làm bài kiểm tra');
    return {u,lesson,submitted:subs.length,assigns:as.length,asAvg,exAvg,exDone:best.length,exTotal:exams.length,att,flags};
  });
}
VIEWS.tprogress=async(_,s)=>{
  await mockApi.delay(120);
  const classes=await mockApi.list('classes');
  const mine=s.role==='admin'?classes:classes.filter(c=>c.teacherId===s.id);
  const head=`<div class="page-head"><div><h2>Kết quả học tập</h2><p>Tổng hợp tiến độ bài giảng, bài tập, kiểm tra và chuyên cần của từng sinh viên.</p></div><div class="head-actions">${mine.length?`<select class="role-select" id="pr-cls" aria-label="Lớp">${mine.map(c=>`<option value="${c.id}" ${(prF.cls||mine[0].id)===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select><button class="btn btn-ghost" id="pr-csv">${icon('file')} Xuất CSV</button>`:''}</div></div>`;
  if(!mine.length)return head+`<div class="card">${emptyHtml('Chưa có lớp nào','Tạo lớp trong mục "Lớp của tôi" để xem báo cáo.')}</div>`;
  const cid=prF.cls&&mine.some(c=>c.id===prF.cls)?prF.cls:mine[0].id;
  const rows=classReport(dbRead(),cid);
  const risk=rows.filter(r=>r.flags.length).length;
  const avg=k=>{const v=rows.map(r=>r[k]).filter(x=>x!=null);return v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length*100)/100:'—'};
  return head+`<div class="grid grid-4 mb"><div class="card stat-card"><div><div class="stat-val">${rows.length}</div><div class="small text-muted">Sinh viên</div></div></div><div class="card stat-card"><div><div class="stat-val">${avg('asAvg')}</div><div class="small text-muted">Điểm bài tập TB</div></div></div><div class="card stat-card"><div><div class="stat-val">${avg('exAvg')}</div><div class="small text-muted">Điểm kiểm tra TB</div></div></div><div class="card stat-card"><div><div class="stat-val" style="${risk?'color:var(--red)':''}">${risk}</div><div class="small text-muted">Cần quan tâm</div></div></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">${rows.length?`<table><thead><tr><th>Sinh viên</th><th>Tiến độ bài giảng</th><th>Bài tập</th><th>Điểm BT</th><th>Kiểm tra</th><th>Chuyên cần</th><th>Lưu ý</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.u.name)}</b></td><td>${rateBar(r.lesson)}</td><td>${r.submitted}/${r.assigns}</td><td>${r.asAvg==null?'—':r.asAvg}</td><td>${r.exAvg==null?'—':r.exAvg} <span class="small text-muted">(${r.exDone}/${r.exTotal} đề)</span></td><td>${rateBar(r.att.rate)}</td><td>${r.flags.length?r.flags.map(f=>`<span class="badge badge-red">${f}</span>`).join(' '):'<span class="badge badge-green">Ổn</span>'}</td></tr>`).join('')}</tbody></table>`:emptyHtml('Lớp chưa có sinh viên')}</div></div>
  <p class="small text-muted mt">Tiến độ bài giảng tính theo phần trăm đã đọc trung bình trên toàn bộ bài giảng (ghi nhận trên trình duyệt của sinh viên). Chuyên cần tính trên các buổi điểm danh đã đóng.</p>`;
};
BINDS.tprogress=async(_,s)=>{
  const c=$('#pr-cls');if(!c)return;
  c.onchange=()=>{prF.cls=c.value;render()};
  $('#pr-csv').onclick=()=>{
    const db=dbRead();const cid=c.value;
    const rows=[['Họ tên','Email','Tiến độ bài giảng (%)','Bài tập đã nộp','Tổng bài tập','Điểm bài tập TB','Điểm kiểm tra TB','Đề đã làm','Tổng đề','Chuyên cần (%)','Lưu ý']];
    classReport(db,cid).forEach(r=>rows.push([r.u.name,r.u.email,r.lesson,r.submitted,r.assigns,r.asAvg==null?'':r.asAvg,r.exAvg==null?'':r.exAvg,r.exDone,r.exTotal,r.att.rate==null?'':r.att.rate,r.flags.join('; ')]));
    downloadCsv('ket-qua-hoc-tap-'+norm((byId(db.classes,cid)||{}).name||'lop').replace(/[^a-z0-9]+/g,'-')+'.csv',rows);toast('Đã xuất CSV','success');
  };
};

/* ---------------- Route & sidebar ---------------- */
ROUTES.materials={roles:['student'],label:'Tài liệu học tập',icon:'folder',title:'Tài liệu học tập'};
ROUTES.tmaterials={roles:['teacher','admin'],label:'Tài liệu giáo trình',icon:'folder',title:'Tài liệu giáo trình'};
ROUTES.tprogress={roles:['teacher','admin'],label:'Kết quả học tập',icon:'chart',title:'Kết quả học tập'};
(function(){
  const keys=Object.keys(ROUTES);
  const move=(k,after)=>{keys.splice(keys.indexOf(k),1);keys.splice(keys.indexOf(after)+1,0,k)};
  move('materials','lesson');move('tmaterials','notices');move('tprogress','tmaterials');
  const copy={...ROUTES};keys.forEach(k=>delete ROUTES[k]);keys.forEach(k=>{ROUTES[k]=copy[k]});
})();

/* =====================================================================
   PDF BÀI GIẢNG — giảng viên tải PDF gắn với bài học (Quản lý bài giảng)
   - Tái sử dụng IndexedDB `netwiz_files`/store `blobs` (MT_DB) cho nội dung
     tệp; KHÔNG lưu dữ liệu PDF vào localStorage.
   - Metadata nhỏ nằm ở `db.lecturePdfs`, tách khỏi `materials` vì tài liệu
     giáo trình bị khóa theo lớp (classId), còn bài giảng là toàn cục:
     mọi sinh viên đang hoạt động đều đọc được PDF của bài học.
   - Chỉ giảng viên tải lên; chỉ người đã tải lên mới xóa được (kiểm tra ở
     tầng hàm, không chỉ ẩn nút). Route #/tlessons vốn chỉ dành cho
     giảng viên nên admin không có giao diện quản lý PDF bài giảng.
   ===================================================================== */
const LP={};
LP.MAX=MT_MAX; // 10 MB, cùng giới hạn với tài liệu giáo trình
const lpList=db=>Array.isArray(db.lecturePdfs)?db.lecturePdfs:[];
const lpIcon=()=>`<span class="lp-pdf-icon" aria-hidden="true">${icon('file')}<small>PDF</small></span>`;

/* Di trú cộng thêm: DB cũ chưa có lecturePdfs vẫn chạy bình thường */
const _lpInit=initDb;
initDb=function(){_lpInit();const db=mockApi._db();if(!Array.isArray(db.lecturePdfs)){db.lecturePdfs=[];mockApi._save(db)}};
const _lpSeed=seedData;
seedData=function(){const d=_lpSeed();d.lecturePdfs=[];return d};

/* ---------------- Kiểm tra tệp PDF ---------------- */
async function lpBytesContain(file,start,end,needle){
  const buf=new Uint8Array(await file.slice(start,end).arrayBuffer());
  const n=[...needle].map(c=>c.charCodeAt(0));
  outer:for(let i=0;i<=buf.length-n.length;i++){for(let j=0;j<n.length;j++)if(buf[i+j]!==n[j])continue outer;return true}
  return false;
}
LP.validate=async function(file){
  if(!file||!file.name)fail('Hãy chọn một file PDF.');
  const name=cleanName(file.name);
  if(!name)fail('Tên file không hợp lệ.');
  if(fileExt(name)!=='pdf')fail('Chỉ chấp nhận file PDF (.pdf).');
  if(file.type&&file.type!=='application/pdf'&&file.type!=='application/x-pdf')fail('File được chọn không phải PDF (loại tệp: '+file.type+').');
  if(!file.size)fail('File PDF rỗng (0 B).');
  if(file.size>LP.MAX)fail(`File quá lớn (${fmtSize(file.size)}). Tối đa ${fmtSize(LP.MAX)} mỗi file.`);
  /* Chữ ký %PDF- nằm trong 1024 byte đầu và %%EOF ở cuối file theo đặc tả PDF */
  if(!await lpBytesContain(file,0,Math.min(1024,file.size),'%PDF-'))fail('File không phải PDF thật hoặc đã hỏng (thiếu chữ ký %PDF-).');
  if(!await lpBytesContain(file,Math.max(0,file.size-2048),file.size,'%%EOF'))fail('File PDF có vẻ chưa tải xong hoặc đã hỏng (thiếu dấu kết thúc %%EOF).');
  return {name};
};

/* ---------------- Nghiệp vụ ---------------- */
LP.upload=async function(lessonId,file,onProgress){
  const s=needRole('teacher');
  const db=dbRead();
  const lesson=byId(db.lessons,lessonId);
  if(!lesson)fail('Hãy chọn bài giảng để gắn PDF.');
  const f=await LP.validate(file);
  if(lpList(db).some(p=>p.lessonId===lessonId&&p.fileName===f.name&&p.size===file.size))fail('File PDF này đã được tải lên cho bài giảng đã chọn.');
  const id=uid();
  const raw=await mtReadBlob(file,onProgress);
  if(onProgress)onProgress(88,'Đang lưu PDF vào IndexedDB');
  await MT_DB.put(id,new Blob([raw],{type:'application/pdf'}));
  try{
    if(onProgress)onProgress(96,'Đang lưu thông tin tài liệu');
    const db2=dbRead();if(!Array.isArray(db2.lecturePdfs))db2.lecturePdfs=[];
    if(!byId(db2.lessons,lessonId))fail('Bài giảng đã chọn không còn tồn tại.');
    const p={id,lessonId,fileName:f.name,mime:'application/pdf',size:file.size,uploaderId:s.id,uploaderName:s.name,createdAt:Date.now(),storage:'indexeddb',kind:'lecture-pdf'};
    db2.lecturePdfs.push(p);mockApi._save(db2);
    CW.log('Tải lên PDF bài giảng',`${f.name} · ${lesson.title} (${fmtSize(file.size)})`,'');
    if(onProgress)onProgress(100,'Đã lưu thành công');
    return p;
  }catch(e){await MT_DB.del(id).catch(()=>{});throw e}
};
LP.remove=async function(id){
  const s=needRole('teacher');
  const db=dbRead();const p=byId(lpList(db),id);
  if(!p)fail('File PDF không tồn tại hoặc đã bị xóa.');
  if(p.uploaderId!==s.id)fail('Bạn chỉ xóa được PDF do chính mình tải lên.');
  await MT_DB.del(id); /* lỗi IndexedDB -> giữ nguyên metadata, báo lỗi thật */
  const db2=dbRead();db2.lecturePdfs=lpList(db2).filter(x=>x.id!==id);mockApi._save(db2);
  CW.log('Xóa PDF bài giảng',p.fileName,'');
};
LP.get=async function(id){
  const s=needRole('student','teacher');
  const db=dbRead();
  if(s.role==='student'){const u=byId(db.users,s.id);if(!u||u.status!=='active')fail('Tài khoản của bạn không còn hoạt động.')}
  const p=byId(lpList(db),id);
  if(!p)fail('File PDF không tồn tại hoặc đã bị xóa.');
  const blob=await MT_DB.get(id);
  if(!blob)fail('Không tìm thấy nội dung PDF trong trình duyệt này (file được lưu cục bộ theo từng trình duyệt).');
  return {blob:new Blob([blob],{type:'application/pdf'}),name:p.fileName,meta:p};
};
LP.preview=async function(id){
  const r=await LP.get(id);
  const url=URL.createObjectURL(r.blob);
  const modal=openModal(`<div class="modal-head"><div><h3>Đọc PDF bài giảng</h3><p class="small text-muted">${esc(r.name)} · ${fmtSize(r.meta.size)}</p></div><div class="head-actions"><button class="btn btn-soft btn-sm" id="lp-pdf-full">Toàn màn hình</button><button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div></div><div class="modal-body mt-pdf-body"><iframe id="lp-pdf-frame" class="mt-pdf-frame" title="Trình đọc PDF: ${esc(r.name)}" src="${url}#toolbar=1&navpanes=0&view=FitH" allow="fullscreen"></iframe><div class="small text-muted mt-pdf-note">Trình đọc PDF tích hợp của trình duyệt cung cấp điều hướng trang, phóng to/thu nhỏ và tìm kiếm. Nếu trình duyệt không hiển thị PDF nhúng, hãy tải file về để mở.</div></div><div class="modal-foot"><button class="btn btn-ghost" data-close>Đóng</button><button class="btn btn-primary" id="lp-pdf-download">${icon('arrowR')} Tải PDF</button></div>`,{large:true});
  const frame=$('#lp-pdf-frame',modal);
  $('#lp-pdf-full',modal).onclick=()=>{if(frame.requestFullscreen)frame.requestFullscreen().catch(()=>toast('Trình duyệt không cho phép toàn màn hình.','info'))};
  $('#lp-pdf-download',modal).onclick=()=>mtSave(r.blob,r.name);
  const root=$('#modal-root'),observer=new MutationObserver(()=>{if(!root.contains(modal)){URL.revokeObjectURL(url);observer.disconnect()}});
  observer.observe(root,{childList:true,subtree:true});
};
/* Một listener ủy quyền duy nhất, đăng ký một lần khi nạp file */
document.addEventListener('click',async e=>{
  const pv=e.target.closest('[data-lppv]');
  if(pv){e.preventDefault();pv.disabled=true;try{await LP.preview(pv.dataset.lppv)}catch(err){toast(err.message,'error')}finally{pv.disabled=false}return}
  const dl=e.target.closest('[data-lpdl]');if(!dl)return;
  e.preventDefault();dl.disabled=true;
  try{const r=await LP.get(dl.dataset.lpdl);mtSave(r.blob,r.name);toast('Đang tải xuống: '+r.name,'success')}
  catch(err){toast(err.message,'error')}
  finally{dl.disabled=false}
});

/* ---------------- Modal tải lên (giảng viên) ---------------- */
function lpUploadModal(){
  const db=dbRead();const lessons=db.lessons||[];
  const chapters=[...new Set(lessons.map(l=>l.chapter))];
  const md=openModal(`<div class="modal-head"><h3>Tải lên PDF bài giảng</h3><button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div><div class="modal-body">
   <label class="mt-dropzone lp-dropzone" id="lp-dropzone"><input type="file" id="lp-file" accept="application/pdf,.pdf" aria-label="Chọn file PDF bài giảng">${lpIcon()}<b>Kéo thả file PDF vào đây hoặc bấm để chọn</b><small>Chỉ file PDF · tối đa ${fmtSize(LP.MAX)} mỗi file · lưu trong trình duyệt này (IndexedDB)</small></label>
   <div class="field"><label for="lp-lesson">Bài giảng / chương liên kết</label><select id="lp-lesson"><option value="">— Chọn bài giảng —</option>${chapters.map(c=>`<optgroup label="${esc(c)}">${lessons.filter(l=>l.chapter===c).map(l=>`<option value="${esc(l.id)}">${esc(l.title)}</option>`).join('')}</optgroup>`).join('')}</select></div>
   <div class="lp-status is-empty" id="lp-status" role="status" aria-live="polite">${icon('file')}<span>Chưa chọn file PDF.</span></div>
   <div class="mt-upload-progress" id="lp-progress-wrap" hidden><div class="flex lp-progress-head"><b id="lp-progress-label">Đang chuẩn bị</b><span id="lp-progress-value">0%</span></div><div class="progress mt"><span id="lp-progress-bar" class="lp-progress-bar"></span></div></div>
   </div>
   <div class="modal-foot"><button class="btn btn-ghost" data-close id="lp-cancel">Hủy</button><button class="btn btn-primary" id="lp-save" disabled>${icon('check')} Tải lên PDF</button><button class="btn btn-primary" id="lp-done" hidden>Hoàn tất</button></div>`);
  const input=$('#lp-file',md),drop=$('#lp-dropzone',md),status=$('#lp-status',md),save=$('#lp-save',md),sel=$('#lp-lesson',md);
  let chosen=null,busy=false;
  const setStatus=(kind,msg)=>{status.className='lp-status is-'+kind;status.innerHTML=icon(kind==='error'?'alert':kind==='success'?'check':'file')+`<span>${esc(msg)}</span>`};
  const refresh=()=>{save.disabled=busy||!chosen||!sel.value};
  const choose=async file=>{
    chosen=null;refresh();if(!file){setStatus('empty','Chưa chọn file PDF.');return}
    setStatus('loading','Đang kiểm tra file…');
    try{const f=await LP.validate(file);chosen=file;setStatus('ready',`${f.name} · ${fmtSize(file.size)} — sẵn sàng tải lên.`)}
    catch(e){setStatus('error',e.message)}
    refresh();
  };
  input.onchange=()=>choose(input.files[0]);
  sel.onchange=refresh;
  ['dragenter','dragover'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.add('dragover')}));
  ['dragleave','drop'].forEach(ev=>drop.addEventListener(ev,e=>{e.preventDefault();drop.classList.remove('dragover')}));
  drop.addEventListener('drop',e=>choose(e.dataTransfer&&e.dataTransfer.files[0]));
  save.onclick=async()=>{
    if(busy||!chosen)return;busy=true;refresh();
    const wrap=$('#lp-progress-wrap',md);wrap.hidden=false;
    setStatus('loading','Đang tải PDF lên…');
    const onProgress=(pct,label)=>{$('#lp-progress-label',md).textContent=label;$('#lp-progress-value',md).textContent=pct+'%';$('#lp-progress-bar',md).style.width=pct+'%'};
    try{
      const p=await LP.upload(sel.value,chosen,onProgress);
      setStatus('success',`Đã tải lên thành công: ${p.fileName} (${fmtSize(p.size)}). Sinh viên đọc được ở trang bài học tương ứng.`);
      save.hidden=true;$('#lp-cancel',md).hidden=true;
      const done=$('#lp-done',md);done.hidden=false;done.focus();
      done.onclick=()=>{closeModal();render()};
    }catch(e){busy=false;wrap.hidden=true;setStatus('error',e.message);refresh()}
  };
}

/* ---------------- Khu vực PDF trong Quản lý bài giảng ---------------- */
function lpRowHtml(p,lesson,s,teacher){
  return `<div class="dl-item lp-item">${lpIcon()}<div class="grow"><b>${esc(p.fileName)}</b><span>${fmtSize(p.size)}${lesson?` · ${esc(lesson.chapter)} · ${esc(lesson.title)}`:' · Bài giảng đã bị xóa'} · ${esc(p.uploaderName||'')} · ${fmtDateTime(p.createdAt)}</span></div><div class="head-actions lp-actions"><button class="btn btn-primary btn-sm" data-lppv="${esc(p.id)}">${icon('eye')} Xem trước</button><button class="btn btn-soft btn-sm" data-lpdl="${esc(p.id)}">${icon('arrowR')} Tải xuống</button>${teacher&&s&&p.uploaderId===s.id?`<button class="btn btn-danger btn-sm" data-lpdel="${esc(p.id)}">${icon('trash')} Xóa</button>`:''}</div></div>`;
}
const _lpTLessons=VIEWS.tlessons;
VIEWS.tlessons=async(param,s)=>{
  const html=await _lpTLessons(param,s);
  const db=dbRead();
  const list=[...lpList(db)].sort((a,b)=>b.createdAt-a.createdAt);
  const total=list.reduce((x,p)=>x+p.size,0);
  return html+`<section class="card mt lp-section" aria-labelledby="lp-title"><div class="lp-section-head"><div><div class="card-title lp-card-title" id="lp-title">${icon('file')} PDF bài giảng</div><p class="small text-muted">${list.length} file PDF · ${fmtSize(total)} · tối đa ${fmtSize(LP.MAX)} mỗi file. PDF gắn với bài giảng và sinh viên đọc ngay ở trang bài học.</p></div><button class="btn btn-primary" id="lp-add">${icon('plus')} Tải lên PDF</button></div>
  ${list.length?`<div class="dl-list">${list.map(p=>lpRowHtml(p,byId(db.lessons,p.lessonId),s,true)).join('')}</div>`:emptyHtml('Chưa có PDF bài giảng nào','Bấm "Tải lên PDF", chọn file từ máy tính rồi gắn với bài giảng tương ứng.')}
  <p class="small text-muted mt">File lưu trong IndexedDB của trình duyệt này (bản demo chưa có máy chủ), nên vẫn còn sau khi tải lại trang nhưng không tự đồng bộ sang máy khác.</p></section>`;
};
const _lpTLessonsBind=BINDS.tlessons;
BINDS.tlessons=async(param,s)=>{
  await _lpTLessonsBind(param,s);
  const add=$('#lp-add');
  if(add)add.onclick=()=>{if(!(dbRead().lessons||[]).length)return toast('Hãy tạo bài giảng trước khi tải PDF lên.','error');lpUploadModal()};
  $$('[data-lpdel]').forEach(b=>b.onclick=()=>{
    const p=byId(lpList(dbRead()),b.dataset.lpdel);if(!p)return render();
    openConfirm('Xóa PDF bài giảng?',`"${p.fileName}" sẽ bị xóa khỏi kho và sinh viên không đọc được nữa.`,async()=>{await LP.remove(p.id);toast('Đã xóa PDF bài giảng','info');render()});
  });
};

/* ---------------- PDF ở trang bài học (sinh viên) ---------------- */
const _lpLesson=VIEWS.lesson;
VIEWS.lesson=async(param,s)=>{
  const html=await _lpLesson(param,s);
  if(!html.includes('lesson-content'))return html;
  const db=dbRead();const lesson=byId(db.lessons,param);if(!lesson)return html;
  const list=lpList(db).filter(p=>p.lessonId===param).sort((a,b)=>b.createdAt-a.createdAt);
  return html+`<section class="card mt lp-section" aria-labelledby="lp-lesson-title"><div class="card-title" id="lp-lesson-title">${icon('file')} PDF bài giảng</div>${list.length?`<div class="dl-list">${list.map(p=>lpRowHtml(p,lesson,s,false)).join('')}</div>`:emptyHtml('Bài học này chưa có PDF','Khi giảng viên đăng PDF cho bài học, file sẽ xuất hiện ở đây.')}</section>`;
};
