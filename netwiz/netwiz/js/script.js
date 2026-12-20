'use strict';
/* ================= UTILITIES ================= */
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* Lọc HTML do giảng viên nhập (chống XSS): chỉ giữ thẻ định dạng bài giảng */
const SAFE_TAGS=['h3','h4','h5','p','b','i','u','strong','em','ul','ol','li','table','thead','tbody','tr','th','td','code','pre','br','div','span','details','summary','sup','sub','a','blockquote','hr'];
function safeHtml(html){
  const src=String(html??'');
  if(typeof DOMPurify==='undefined')return esc(src).replace(/\n/g,'<br>');
  return DOMPurify.sanitize(src,{ALLOWED_TAGS:SAFE_TAGS,ALLOWED_ATTR:['class','href','title','colspan','rowspan'],ALLOW_DATA_ATTR:false});
}
const uid=()=> 'id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
const fmtDate=t=>new Date(t).toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'});
const fmtDateTime=t=>new Date(t).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const daysLeft=t=>Math.ceil((t-Date.now())/86400000);
const initials=n=>n.trim().split(/\s+/).slice(-2).map(w=>w[0]).join('').toUpperCase();
const ROLE_LABEL={student:'Sinh viên',teacher:'Giảng viên',admin:'Quản trị viên'};
const ROLE_BADGE={student:'badge-blue',teacher:'badge-violet',admin:'badge-red'};

const ICONS={
home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
book:'<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
network:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
zap:'<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
calc:'<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="12" x2="8" y2="12.01"/><line x1="12" y1="12" x2="12" y2="12.01"/><line x1="16" y1="12" x2="16" y2="12.01"/><line x1="8" y1="16" x2="8" y2="16.01"/><line x1="12" y1="16" x2="12" y2="16.01"/><line x1="16" y1="16" x2="16" y2="16.01"/>',
quiz:'<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/><path d="M9 12l2 2 4-4"/>',
chat:'<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
chart:'<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="16"/>',
logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
moon:'<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
sun:'<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
edit:'<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
trash:'<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
x:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
check:'<polyline points="20 6 9 17 4 12"/>',
search:'<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
play:'<polygon points="6 3 20 12 6 21 6 3"/>',
pause:'<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
step:'<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
refresh:'<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
send:'<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
award:'<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>',
alert:'<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12" y2="17.01"/>',
eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
inbox:'<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
link:'<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
move:'<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>',
wifi:'<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12" y2="20.01"/>',
arrowL:'<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
grad:'<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/>',
db:'<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
mail:'<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
lock:'<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
eyeOff:'<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
arrowR:'<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>'
};
Object.assign(ICONS,{
  save:'<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  activity:'<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  router:'<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8V4m10 4V4M7 13h.01M11 13h.01M15 13h.01M7 17h10"/>',
  server:'<rect x="4" y="3" width="16" height="8" rx="2"/><rect x="4" y="13" width="16" height="8" rx="2"/><path d="M8 7h.01M8 17h.01M12 7h5M12 17h5"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
  monitor:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21h8m-4-5v5"/>'
});
const icon=(n,cls='ic')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[n]||ICONS.file}</svg>`;

/* ================= TOAST ================= */
function toast(msg,type='info'){
  const t=document.createElement('div');
  t.className='toast '+type;
  t.innerHTML=icon(type==='success'?'check':type==='error'?'alert':'zap')+`<span>${esc(msg)}</span>`;
  $('#toasts').appendChild(t);
  setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),320)},3200);
}

/* ================= MODAL ================= */
let modalCleanup=null;
function openModal(html,{large=false}={}){
  const root=$('#modal-root');
  root.innerHTML=`<div class="modal-backdrop"></div><div class="modal ${large?'modal-lg':''}">${html}</div>`;
  root.classList.add('open');
  $('.modal-backdrop',root).onclick=closeModal;
  $$('[data-close]',root).forEach(b=>b.onclick=closeModal);
  const onKey=e=>{if(e.key==='Escape')closeModal()};
  document.addEventListener('keydown',onKey);
  modalCleanup=()=>document.removeEventListener('keydown',onKey);
  return $('.modal',root);
}
function closeModal(){
  const root=$('#modal-root');
  root.classList.remove('open');root.innerHTML='';
  if(modalCleanup){modalCleanup();modalCleanup=null}
}
function openConfirm(title,msg,onYes,yesLabel='Xóa'){
  const m=openModal(`
    <div class="modal-head"><h3>${esc(title)}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
    <div class="modal-body"><p>${esc(msg)}</p></div>
    <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-danger" id="cf-yes">${esc(yesLabel)}</button></div>`);
  $('#cf-yes',m).onclick=async()=>{closeModal();try{await onYes()}catch(e){toast((e&&e.message)||'Có lỗi xảy ra','error')}};
}
/* Generic form modal. fields: {name,label,type,options,required,placeholder,min,max,step,rows} */
function openFormModal({title,fields,values={},submitLabel='Lưu',onSubmit}){
  const body=fields.map(f=>{
    const v=values[f.name]??'';
    let input;
    if(f.type==='textarea')input=`<textarea name="${f.name}" rows="${f.rows||4}" placeholder="${esc(f.placeholder||'')}">${esc(v)}</textarea>`;
    else if(f.type==='select')input=`<select name="${f.name}">${f.options.map(o=>`<option value="${esc(o.value)}" ${String(o.value)===String(v)?'selected':''}>${esc(o.label)}</option>`).join('')}</select>`;
    else input=`<input type="${f.type||'text'}" name="${f.name}" value="${esc(v)}" placeholder="${esc(f.placeholder||'')}" ${f.min!==undefined?`min="${f.min}"`:''} ${f.max!==undefined?`max="${f.max}"`:''} ${f.step!==undefined?`step="${f.step}"`:''}>`;
    return `<div class="field" data-field="${f.name}"><label>${esc(f.label)}${f.required?' <span style="color:var(--red)">*</span>':''}</label>${input}<div class="err"></div>${f.hint?`<div class="hint" style="margin-top:4px">${esc(f.hint)}</div>`:''}</div>`;
  }).join('');
  const m=openModal(`
    <div class="modal-head"><h3>${esc(title)}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
    <div class="modal-body"><form id="modal-form" novalidate>${body}</form></div>
    <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="mf-submit">${icon('check')} ${esc(submitLabel)}</button></div>`,{large:fields.length>5});
  const form=$('#modal-form',m);
  const submit=async()=>{
    let ok=true;const out={};
    for(const f of fields){
      const wrap=$(`[data-field="${f.name}"]`,m);const el=form.elements[f.name];
      let val=el.value.trim();const errEl=$('.err',wrap);
      wrap.classList.remove('invalid');errEl.textContent='';
      if(f.required&&!val){wrap.classList.add('invalid');errEl.textContent='Vui lòng nhập trường này.';ok=false;continue}
      if(val&&f.type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)){wrap.classList.add('invalid');errEl.textContent='Email không hợp lệ.';ok=false;continue}
      if(val&&f.type==='number'){const n=Number(val);if(isNaN(n)||(f.min!==undefined&&n<f.min)||(f.max!==undefined&&n>f.max)){wrap.classList.add('invalid');errEl.textContent=`Giá trị phải từ ${f.min??'-∞'} đến ${f.max??'∞'}.`;ok=false;continue}val=n}
      out[f.name]=val;
    }
    if(!ok)return;
    const btn=$('#mf-submit',m);btn.disabled=true;btn.innerHTML='<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> Đang lưu...';
    try{await onSubmit(out);closeModal()}catch(e){btn.disabled=false;btn.innerHTML=icon('check')+' '+esc(submitLabel);toast(e.message||'Có lỗi xảy ra','error')}
  };
  form.onsubmit=e=>{e.preventDefault();submit()};
  $('#mf-submit',m).onclick=submit;
  setTimeout(()=>{const first=$('input,textarea,select',form);if(first)first.focus()},60);
  return m;
}

/* ================= MOCK API (LocalStorage + 300ms delay) ================= */
const DB_KEY='netwiz_db_v1';
const SESSION_KEY='netwiz_session';
const DAY=86400000;
const LESSONS_VER=2;
function buildLessons(now){
  return [
{id:'l1',title:'Mô hình OSI & TCP/IP',chapter:'Chương 1',duration:75,summary:'Từ khái niệm mạng máy tính, phân loại, chuyển mạch gói đến mô hình OSI 7 tầng và TCP/IP: chức năng, PDU, thiết bị, đóng gói, địa chỉ từng tầng, độ trễ và cách xử lý sự cố theo tầng.',createdAt:now-30*DAY,content:`
<div class="lesson-intro"><b>Mục tiêu bài học.</b> Sau bài này bạn có thể: (1) mô tả các thành phần và cách phân loại mạng; (2) giải thích vì sao mạng dùng mô hình phân tầng; (3) trình bày chức năng, PDU, giao thức và thiết bị của từng tầng OSI; (4) đối chiếu OSI với TCP/IP; (5) mô tả quá trình đóng gói và giải đóng gói, kể cả khi gói tin đi qua router; (6) tính được độ trễ cơ bản và (7) chẩn đoán sự cố theo từng tầng.</div>

<h3>1. Mạng máy tính là gì?</h3>
<p><b>Mạng máy tính</b> là tập hợp các thiết bị tính toán (máy tính, điện thoại, máy chủ, camera IP, thiết bị IoT…) được nối với nhau bằng môi trường truyền dẫn và tuân theo những quy tắc chung để trao đổi dữ liệu và chia sẻ tài nguyên (tệp, máy in, kết nối Internet, dịch vụ).</p>
<h4>1.1. Các thành phần cơ bản</h4>
<table><tr><th>Thành phần</th><th>Vai trò</th><th>Ví dụ</th></tr>
<tr><td>Thiết bị đầu cuối (host / end device)</td><td>Nơi phát sinh hoặc nhận dữ liệu</td><td>Laptop, điện thoại, web server, máy in mạng</td></tr>
<tr><td>Thiết bị trung gian</td><td>Kết nối các host, chuyển tiếp dữ liệu</td><td>Switch, router, access point, firewall</td></tr>
<tr><td>Môi trường truyền dẫn</td><td>Mang tín hiệu từ nơi này đến nơi khác</td><td>Cáp xoắn đôi UTP, cáp quang, sóng Wi-Fi, sóng di động</td></tr>
<tr><td>Giao thức (protocol)</td><td>Tập quy tắc về định dạng, thứ tự và cách xử lý thông điệp</td><td>Ethernet, IP, TCP, HTTP, DNS</td></tr>
<tr><td>Phần mềm / dịch vụ mạng</td><td>Cung cấp chức năng cho người dùng</td><td>Trình duyệt, email, chia sẻ file</td></tr></table>

<h4>1.2. Phân loại theo phạm vi địa lý</h4>
<table><tr><th>Loại</th><th>Phạm vi</th><th>Đặc điểm</th></tr>
<tr><td>PAN</td><td>Vài mét quanh một người</td><td>Bluetooth giữa điện thoại và tai nghe</td></tr>
<tr><td>LAN</td><td>Một phòng, tòa nhà, khuôn viên</td><td>Tốc độ cao (1–100 Gbps), do một tổ chức quản lý, Ethernet/Wi-Fi</td></tr>
<tr><td>MAN</td><td>Một thành phố</td><td>Nối nhiều LAN trong cùng đô thị</td></tr>
<tr><td>WAN</td><td>Quốc gia, châu lục</td><td>Thuê đường truyền của nhà mạng; Internet là WAN lớn nhất</td></tr></table>

<h4>1.3. Topology (hình trạng mạng)</h4>
<ul><li><b>Bus:</b> mọi máy chung một đường cáp — rẻ nhưng một điểm hỏng làm sập cả mạng; nay hầu như không dùng.</li><li><b>Star (hình sao):</b> mọi máy nối về switch trung tâm — dễ quản lý, hỏng một máy không ảnh hưởng máy khác; nhược điểm là switch trung tâm là điểm hỏng duy nhất. Đây là topology phổ biến nhất trong LAN hiện nay.</li><li><b>Ring (vòng):</b> mỗi máy nối với hai máy lân cận; dữ liệu đi theo vòng (Token Ring, FDDI — đã lỗi thời).</li><li><b>Mesh:</b> nhiều đường nối chéo giữa các nút. Full mesh có n(n−1)/2 liên kết — rất tin cậy nhưng đắt; partial mesh thường dùng ở lõi WAN.</li><li><b>Hybrid:</b> kết hợp nhiều kiểu, thực tế là hầu hết mạng doanh nghiệp.</li></ul>
<div class="tip"><b>Tính nhanh:</b> full mesh 6 nút cần 6×5/2 = <b>15</b> liên kết; 10 nút cần 45. Số liên kết tăng theo bình phương nên chi phí tăng rất nhanh.</div>

<h4>1.4. Chuyển mạch kênh và chuyển mạch gói</h4>
<table><tr><th>Tiêu chí</th><th>Chuyển mạch kênh (circuit switching)</th><th>Chuyển mạch gói (packet switching)</th></tr>
<tr><td>Cách hoạt động</td><td>Thiết lập một kênh riêng từ đầu đến cuối trước khi truyền</td><td>Chia dữ liệu thành các gói, mỗi gói được định tuyến độc lập</td></tr>
<tr><td>Tài nguyên</td><td>Dành riêng, kể cả lúc không có dữ liệu</td><td>Chia sẻ thống kê giữa nhiều người dùng</td></tr>
<tr><td>Hiệu quả</td><td>Thấp nếu lưu lượng thất thường</td><td>Cao; có thể tắc nghẽn khi quá tải</td></tr>
<tr><td>Ví dụ</td><td>Mạng điện thoại cố định truyền thống</td><td>Internet</td></tr></table>
<p>Internet dùng chuyển mạch gói. Mỗi gói mang địa chỉ đích, nên router quyết định đường đi cho từng gói; các gói của cùng một luồng có thể đi đường khác nhau và đến sai thứ tự — tầng trên (TCP) sẽ sắp xếp lại.</p>

<h3>2. Giao thức và tổ chức chuẩn hóa</h3>
<p>Một <b>giao thức</b> định nghĩa: <i>cú pháp</i> (định dạng thông điệp), <i>ngữ nghĩa</i> (ý nghĩa từng trường) và <i>thời gian biểu</i> (khi nào gửi, chờ bao lâu, xử lý lỗi thế nào). Để thiết bị của nhiều hãng nói chuyện được với nhau, giao thức phải được chuẩn hóa bởi các tổ chức:</p>
<ul><li><b>ISO</b> — Tổ chức Tiêu chuẩn hóa Quốc tế, tác giả của mô hình tham chiếu OSI.</li><li><b>IETF</b> — Lực lượng đặc nhiệm kỹ thuật Internet, ban hành các tài liệu <b>RFC</b> (ví dụ RFC 791 cho IPv4, RFC 9293 cho TCP, RFC 9110 cho HTTP).</li><li><b>IEEE</b> — chuẩn tầng 1–2: 802.3 (Ethernet), 802.11 (Wi-Fi), 802.1Q (VLAN).</li><li><b>ITU-T</b> — viễn thông; <b>W3C</b> — chuẩn web (HTML, CSS).</li></ul>

<h3>3. Vì sao cần mô hình phân tầng?</h3>
<p>Hãy hình dung việc gửi một lá thư: bạn viết nội dung (ứng dụng), bỏ vào phong bì và ghi địa chỉ (mạng), nhân viên bưu điện phân loại theo tỉnh/thành, xe tải chở đi (vật lý). Bạn không cần biết xe tải chạy tuyến nào; người lái xe không cần biết bên trong thư viết gì. Mỗi bước chỉ làm một việc và chỉ cần hiểu "giao diện" với bước kế bên. Mạng máy tính áp dụng đúng ý tưởng đó.</p>
<h4>Lợi ích của phân tầng</h4>
<ul><li><b>Chia để trị:</b> bài toán truyền thông phức tạp được tách thành các bài toán nhỏ, độc lập.</li><li><b>Chuẩn hóa và tương thích:</b> mỗi tầng có giao diện rõ ràng, các hãng khác nhau có thể làm sản phẩm ở từng tầng.</li><li><b>Thay thế linh hoạt:</b> đổi Wi-Fi sang cáp Ethernet (tầng 1–2) không buộc trình duyệt (tầng 7) phải sửa.</li><li><b>Dễ dạy, học và gỡ lỗi:</b> khoanh vùng sự cố theo tầng.</li></ul>
<h4>Nguyên tắc hoạt động giữa các tầng</h4>
<ul><li>Mỗi tầng N <b>cung cấp dịch vụ</b> cho tầng N+1 và <b>sử dụng dịch vụ</b> của tầng N−1.</li><li>Tầng N ở máy gửi <b>giao tiếp logic</b> với tầng N ở máy nhận thông qua giao thức tầng N (gọi là <i>peer-to-peer communication</i>) — dù về vật lý dữ liệu phải đi xuống hết các tầng bên dưới rồi mới sang bên kia.</li><li>Dữ liệu của tầng trên được coi là "phần tải" (payload) của tầng dưới; tầng dưới chỉ thêm thông tin điều khiển (header, đôi khi cả trailer) mà không xem nội dung.</li></ul>

<h3>4. Mô hình OSI chi tiết</h3>
<p>OSI (Open Systems Interconnection) do ISO công bố năm 1984 làm <b>mô hình tham chiếu</b>. Hiện nay Internet chạy bộ giao thức TCP/IP, nhưng thuật ngữ "tầng 2", "tầng 3", "tầng 7" của OSI vẫn được dùng hằng ngày (switch tầng 2, router tầng 3, firewall tầng 7…).</p>

<h4>Tầng 7 — Application (Ứng dụng)</h4>
<p>Là cửa ngõ để <i>ứng dụng</i> truy cập dịch vụ mạng. Lưu ý: "tầng ứng dụng" không phải là trình duyệt hay Word, mà là các <b>giao thức</b> mà ứng dụng dùng như HTTP, HTTPS, DNS, SMTP, IMAP, POP3, FTP, SSH, DHCP, SNMP. Đơn vị dữ liệu: <b>Data / Message</b>.</p>
<h4>Tầng 6 — Presentation (Trình diễn)</h4>
<p>Bảo đảm dữ liệu của hệ thống này được hệ thống kia đọc được: <b>chuyển đổi định dạng</b> (ASCII/Unicode, JSON/XML), <b>nén</b>, <b>mã hóa/giải mã</b> (SSL/TLS thường được xếp ở đây). Ví dụ: ảnh JPEG, âm thanh MP3, video MPEG.</p>
<h4>Tầng 5 — Session (Phiên)</h4>
<p>Thiết lập, duy trì, đồng bộ và kết thúc các <b>phiên hội thoại</b> giữa hai ứng dụng; có thể đặt "điểm kiểm tra" (checkpoint) để khôi phục khi đứt giữa chừng. Ví dụ: NetBIOS, RPC, SQL session. Trong thực tế, chức năng tầng 5–6–7 thường được gộp vào chính ứng dụng.</p>
<h4>Tầng 4 — Transport (Giao vận)</h4>
<p>Truyền dữ liệu <b>đầu cuối – đầu cuối giữa các tiến trình</b> nhờ <b>số cổng (port)</b>. Chia dữ liệu lớn thành các <b>segment</b>, đánh số thứ tự; (với TCP) xác nhận, truyền lại, kiểm soát lưu lượng và tắc nghẽn. Giao thức: <b>TCP</b>, <b>UDP</b>. PDU: <b>Segment</b> (TCP) / <b>Datagram</b> (UDP). Thiết bị liên quan: firewall tầng 4, load balancer tầng 4.</p>
<h4>Tầng 3 — Network (Mạng)</h4>
<p>Đánh <b>địa chỉ logic (IP)</b> và <b>định tuyến</b> gói tin qua nhiều mạng để từ nguồn đến đích. Giao thức: IPv4, IPv6, ICMP, IPsec, các giao thức định tuyến (OSPF, BGP…). PDU: <b>Packet</b>. Thiết bị: <b>Router</b>, switch tầng 3.</p>
<h4>Tầng 2 — Data Link (Liên kết dữ liệu)</h4>
<p>Truyền dữ liệu giữa hai nút <b>kề nhau trên cùng một liên kết</b>. Đóng thành <b>frame</b> có địa chỉ <b>MAC</b> nguồn/đích và trường <b>FCS</b> (kiểm tra lỗi CRC); điều khiển truy cập đường truyền (CSMA/CD, CSMA/CA). Gồm hai tầng con: <b>LLC</b> và <b>MAC</b>. Giao thức/chuẩn: Ethernet (802.3), Wi-Fi (802.11), PPP, ARP (giáp ranh 2–3), VLAN 802.1Q, STP. PDU: <b>Frame</b>. Thiết bị: <b>Switch</b>, bridge, card mạng (NIC).</p>
<h4>Tầng 1 — Physical (Vật lý)</h4>
<p>Truyền <b>bit thô</b> dưới dạng tín hiệu điện, ánh sáng hoặc sóng vô tuyến; quy định đầu nối, chân cắm, mức điện áp, tần số, tốc độ bit, mã hóa đường truyền. Thiết bị: cáp đồng, cáp quang, <b>hub</b>, repeater, modem, đầu nối RJ-45. PDU: <b>Bit</b>.</p>

<h4>Bảng tổng hợp</h4>
<table><tr><th>Tầng</th><th>Tên</th><th>PDU</th><th>Địa chỉ / định danh</th><th>Giao thức tiêu biểu</th><th>Thiết bị</th></tr>
<tr><td>7</td><td>Application</td><td>Data</td><td>URL, tên miền, email</td><td>HTTP, DNS, SMTP, SSH</td><td>Gateway, WAF</td></tr>
<tr><td>6</td><td>Presentation</td><td>Data</td><td>—</td><td>TLS/SSL, JPEG, MPEG</td><td>—</td></tr>
<tr><td>5</td><td>Session</td><td>Data</td><td>—</td><td>RPC, NetBIOS</td><td>—</td></tr>
<tr><td>4</td><td>Transport</td><td>Segment / Datagram</td><td>Số cổng (port)</td><td>TCP, UDP</td><td>Firewall L4</td></tr>
<tr><td>3</td><td>Network</td><td>Packet</td><td>Địa chỉ IP</td><td>IP, ICMP, OSPF</td><td>Router, L3 switch</td></tr>
<tr><td>2</td><td>Data Link</td><td>Frame</td><td>Địa chỉ MAC</td><td>Ethernet, PPP, ARP</td><td>Switch, bridge, NIC</td></tr>
<tr><td>1</td><td>Physical</td><td>Bit</td><td>—</td><td>RJ-45, 1000BASE-T, quang</td><td>Hub, repeater, cáp</td></tr></table>
<div class="note"><b>Mẹo nhớ (từ tầng 7 xuống 1):</b> <b>A</b>ll <b>P</b>eople <b>S</b>eem <b>T</b>o <b>N</b>eed <b>D</b>ata <b>P</b>rocessing — Application, Presentation, Session, Transport, Network, Data Link, Physical.</div>

<h3>5. Mô hình TCP/IP</h3>
<p>TCP/IP ra đời từ dự án ARPANET, đơn giản và thực dụng hơn OSI, và là mô hình mà Internet thực sự chạy. Nó có 4 tầng (nhiều giáo trình dùng bản 5 tầng bằng cách tách tầng Network Access thành Data Link + Physical).</p>
<table><tr><th>OSI</th><th>TCP/IP (4 tầng)</th><th>TCP/IP (5 tầng)</th><th>Ví dụ</th></tr>
<tr><td>7 Application<br>6 Presentation<br>5 Session</td><td>Application</td><td>Application</td><td>HTTP, DNS, SMTP, TLS</td></tr>
<tr><td>4 Transport</td><td>Transport</td><td>Transport</td><td>TCP, UDP, QUIC</td></tr>
<tr><td>3 Network</td><td>Internet</td><td>Network</td><td>IP, ICMP, IPsec</td></tr>
<tr><td>2 Data Link</td><td rowspan="2">Network Access (Link)</td><td>Data Link</td><td>Ethernet, Wi-Fi</td></tr>
<tr><td>1 Physical</td><td>Physical</td><td>Cáp, sóng, tín hiệu</td></tr></table>
<h4>So sánh OSI và TCP/IP</h4>
<table><tr><th>Tiêu chí</th><th>OSI</th><th>TCP/IP</th></tr>
<tr><td>Bản chất</td><td>Mô hình tham chiếu, lý thuyết, có trước giao thức</td><td>Mô hình gắn với giao thức thực tế, giao thức có trước mô hình</td></tr>
<tr><td>Số tầng</td><td>7</td><td>4 (hoặc 5)</td></tr>
<tr><td>Tầng ứng dụng</td><td>Tách 3 tầng riêng (5, 6, 7)</td><td>Gộp thành một tầng</td></tr>
<tr><td>Mức độ sử dụng</td><td>Dạy học, thuật ngữ, gỡ lỗi</td><td>Triển khai thực tế trên Internet</td></tr></table>

<h3>6. Đóng gói (encapsulation) và giải đóng gói</h3>
<p>Giả sử trình duyệt trên PC gửi yêu cầu <code>GET /index.html</code> đến web server. Dữ liệu đi xuống các tầng của máy gửi, mỗi tầng "bọc" thêm thông tin điều khiển:</p>
<table><tr><th>Bước</th><th>Tầng</th><th>Việc xảy ra</th><th>Kết quả</th></tr>
<tr><td>1</td><td>Application</td><td>Trình duyệt tạo thông điệp HTTP</td><td>Data: <code>GET /index.html HTTP/1.1 …</code></td></tr>
<tr><td>2</td><td>Transport</td><td>Thêm header TCP: cổng nguồn (ngẫu nhiên, ví dụ 52114), cổng đích 80, số thứ tự, cờ…</td><td>Segment (header TCP + data)</td></tr>
<tr><td>3</td><td>Network</td><td>Thêm header IP: IP nguồn, IP đích, TTL, giao thức = 6 (TCP)</td><td>Packet</td></tr>
<tr><td>4</td><td>Data Link</td><td>Thêm header Ethernet (MAC đích, MAC nguồn, EtherType 0x0800) và trailer FCS</td><td>Frame</td></tr>
<tr><td>5</td><td>Physical</td><td>Mã hóa frame thành chuỗi bit, phát tín hiệu lên cáp/sóng</td><td>Bit</td></tr></table>
<p>Bên nhận thực hiện ngược lại: tầng 1 thu tín hiệu thành bit; tầng 2 kiểm tra MAC đích và FCS rồi gỡ header Ethernet; tầng 3 kiểm tra IP đích rồi gỡ header IP; tầng 4 dựa vào số cổng đích chuyển dữ liệu đến đúng tiến trình, gỡ header TCP; cuối cùng ứng dụng nhận thông điệp HTTP.</p>
<h4>Kích thước điển hình</h4>
<table><tr><th>Thành phần</th><th>Kích thước</th></tr>
<tr><td>Header Ethernet (MAC đích 6 + MAC nguồn 6 + EtherType 2)</td><td>14 byte</td></tr>
<tr><td>FCS (trailer Ethernet)</td><td>4 byte</td></tr>
<tr><td>Header IPv4 (không có option)</td><td>20 byte</td></tr>
<tr><td>Header TCP (không có option)</td><td>20 byte</td></tr>
<tr><td>Header UDP</td><td>8 byte</td></tr>
<tr><td><b>MTU</b> Ethernet — tải tối đa của frame</td><td>1500 byte</td></tr>
<tr><td><b>MSS</b> TCP điển hình = 1500 − 20 − 20</td><td>1460 byte</td></tr></table>
<div class="note"><b>Ví dụ:</b> Tải về tệp 1 MB (1.048.576 byte) qua TCP với MSS 1460 cần khoảng ⌈1.048.576 / 1460⌉ = <b>719 segment</b>. Mỗi segment thêm 20 byte TCP + 20 byte IP + 18 byte Ethernet = 58 byte overhead, tương đương ~4% dung lượng.</div>

<h3>7. Địa chỉ ở từng tầng — và điều gì thay đổi khi qua router</h3>
<table><tr><th>Tầng</th><th>Loại địa chỉ</th><th>Phạm vi ý nghĩa</th><th>Ví dụ</th></tr>
<tr><td>7</td><td>Tên miền / URL</td><td>Toàn cầu</td><td>www.netwiz.edu.vn</td></tr>
<tr><td>4</td><td>Số cổng</td><td>Trong một máy — chỉ tiến trình</td><td>443, 52114</td></tr>
<tr><td>3</td><td>Địa chỉ IP</td><td>Toàn mạng, đầu cuối – đầu cuối</td><td>192.168.1.10</td></tr>
<tr><td>2</td><td>Địa chỉ MAC (48 bit)</td><td>Chỉ trong một mạng LAN / một liên kết</td><td>00:1A:2B:3C:4D:5E</td></tr></table>
<p><b>Quy tắc vàng:</b> trên đường từ nguồn đến đích, <b>IP nguồn/đích giữ nguyên</b> (trừ khi có NAT), còn <b>MAC nguồn/đích thay đổi sau mỗi chặng (hop)</b> vì MAC chỉ có ý nghĩa trên một liên kết.</p>
<h4>Ví dụ: PC A (192.168.1.10) gửi cho Server (10.0.0.20) qua Router R1</h4>
<table><tr><th>Chặng</th><th>MAC nguồn → MAC đích</th><th>IP nguồn → IP đích</th></tr>
<tr><td>PC A → R1 (qua Switch 1)</td><td>MAC của PC A → MAC cổng LAN của R1</td><td>192.168.1.10 → 10.0.0.20</td></tr>
<tr><td>R1 → Server (qua Switch 2)</td><td>MAC cổng phía server của R1 → MAC của Server</td><td>192.168.1.10 → 10.0.0.20 (không đổi), TTL giảm 1</td></tr></table>
<p>PC A biết đích khác mạng nên gói được gửi tới <b>default gateway</b>; PC A dùng <b>ARP</b> để hỏi MAC của gateway chứ không hỏi MAC của server.</p>

<h3>8. Vai trò của từng thiết bị theo tầng</h3>
<table><tr><th>Thiết bị</th><th>Tầng</th><th>Cách xử lý</th><th>Collision domain</th><th>Broadcast domain</th></tr>
<tr><td>Hub</td><td>1</td><td>Khuếch đại và phát tín hiệu ra mọi cổng</td><td>Một chung cho tất cả cổng</td><td>Một chung</td></tr>
<tr><td>Switch L2</td><td>2</td><td>Học MAC nguồn, chuyển frame đúng cổng đích; broadcast thì flood</td><td>Mỗi cổng một domain riêng</td><td>Một chung (trừ khi chia VLAN)</td></tr>
<tr><td>Router</td><td>3</td><td>Chọn đường theo IP đích, giảm TTL, không chuyển tiếp broadcast</td><td>Mỗi cổng riêng</td><td>Mỗi cổng một domain riêng</td></tr></table>
<h4>Cách switch học địa chỉ MAC</h4>
<ol><li><b>Learning:</b> khi frame đi vào một cổng, switch ghi MAC nguồn gắn với cổng đó vào bảng MAC (CAM table).</li><li><b>Forwarding:</b> nếu MAC đích có trong bảng, gửi ra đúng cổng đó.</li><li><b>Flooding:</b> nếu MAC đích chưa biết hoặc là broadcast, gửi ra mọi cổng trừ cổng vào.</li><li><b>Aging:</b> mục trong bảng bị xóa sau khoảng 300 giây không dùng.</li></ol>

<h3>9. Hiệu năng mạng: băng thông, thông lượng, độ trễ</h3>
<ul><li><b>Băng thông (bandwidth):</b> dung lượng lý thuyết tối đa của đường truyền (bit/s).</li><li><b>Thông lượng (throughput):</b> tốc độ thực tế đạt được, thường thấp hơn băng thông do overhead, tắc nghẽn, lỗi.</li><li><b>Goodput:</b> thông lượng của dữ liệu hữu ích (không tính header, truyền lại).</li><li><b>Mất gói (packet loss)</b> và <b>jitter</b> (độ biến thiên của trễ) ảnh hưởng mạnh đến thoại và video.</li></ul>
<h4>Bốn thành phần của độ trễ tại mỗi nút</h4>
<table><tr><th>Loại trễ</th><th>Ý nghĩa</th><th>Công thức / ghi chú</th></tr>
<tr><td>Processing delay</td><td>Thời gian router kiểm tra header, tra bảng định tuyến</td><td>Cỡ micro-giây</td></tr>
<tr><td>Queuing delay</td><td>Chờ trong hàng đợi khi cổng ra đang bận</td><td>Biến thiên mạnh; gây jitter; quá tải thì mất gói</td></tr>
<tr><td>Transmission delay</td><td>Thời gian đẩy toàn bộ bit của gói lên đường truyền</td><td>d<sub>trans</sub> = L / R (L: kích thước gói, bit; R: tốc độ liên kết, bit/s)</td></tr>
<tr><td>Propagation delay</td><td>Thời gian tín hiệu lan truyền trên môi trường</td><td>d<sub>prop</sub> = D / v (D: chiều dài; v ≈ 2×10<sup>8</sup> m/s trong cáp)</td></tr></table>
<div class="note"><b>Ví dụ tính toán.</b> Gửi gói 1500 byte qua liên kết 100 Mbps dài 2000 km.<br>L = 1500 × 8 = 12.000 bit → d<sub>trans</sub> = 12.000 / 100.000.000 = <b>0,12 ms</b>.<br>d<sub>prop</sub> = 2.000.000 m / (2×10<sup>8</sup> m/s) = <b>10 ms</b>.<br>Tổng (bỏ qua xử lý và hàng đợi) ≈ 10,12 ms. Ở đường dài, trễ lan truyền chiếm ưu thế; ở đường ngắn tốc độ thấp, trễ truyền chiếm ưu thế.</div>
<p>Với chuyển mạch gói kiểu <i>store-and-forward</i>, mỗi router phải nhận đủ gói rồi mới chuyển đi, nên qua N liên kết có cùng tốc độ R, trễ truyền tổng cộng là N × L/R.</p>

<h3>10. Khắc phục sự cố theo tầng</h3>
<p>Mô hình tầng cho ta một quy trình gỡ lỗi có hệ thống. Phương pháp phổ biến nhất là <b>bottom-up</b> (từ tầng 1 lên):</p>
<table><tr><th>Tầng</th><th>Câu hỏi cần kiểm tra</th><th>Công cụ / dấu hiệu</th></tr>
<tr><td>1</td><td>Cáp đã cắm chưa? Đèn link sáng không? Wi-Fi đã kết nối chưa?</td><td>Quan sát đèn LED, thử cáp khác, kiểm tra trạng thái adapter</td></tr>
<tr><td>2</td><td>Có đúng VLAN/SSID không? Có xung đột MAC, lỗi CRC không?</td><td><code>arp -a</code>, bảng MAC trên switch, thống kê lỗi cổng</td></tr>
<tr><td>3</td><td>IP, mask, gateway đúng chưa? Có tới được gateway không?</td><td><code>ipconfig</code> / <code>ip a</code>, <code>ping</code>, <code>traceroute</code></td></tr>
<tr><td>4</td><td>Cổng dịch vụ có mở không? Firewall có chặn không?</td><td><code>telnet host 443</code>, <code>nc -vz host 443</code>, <code>ss -tuln</code></td></tr>
<tr><td>5–7</td><td>Dịch vụ có chạy đúng? DNS phân giải được không? Chứng chỉ còn hạn?</td><td><code>nslookup</code>, <code>dig</code>, <code>curl -v</code>, nhật ký ứng dụng</td></tr></table>
<h4>Ví dụ ngữ cảnh</h4>
<ul><li><b>Ping 8.8.8.8 được nhưng không vào được google.com:</b> tầng 3 ổn, nghi vấn ở <b>DNS</b> (tầng 7). Thử <code>nslookup google.com</code>.</li><li><b>Ping được gateway nhưng không ra Internet:</b> kiểm tra tuyến mặc định, NAT hoặc đường lên ISP.</li><li><b>Địa chỉ 169.254.x.x:</b> máy không nhận được cấu hình từ DHCP (APIPA) — nhìn về DHCP server hoặc đường nối tới nó.</li></ul>

<h3>11. Những hiểu lầm thường gặp</h3>
<ul><li><b>"Tầng ứng dụng là phần mềm như Chrome":</b> sai — là giao thức (HTTP, DNS…) mà phần mềm dùng.</li><li><b>"Switch xem địa chỉ IP":</b> switch L2 chỉ xem MAC. Switch L3 mới định tuyến theo IP.</li><li><b>"MAC đích giữ nguyên từ đầu đến cuối":</b> sai — MAC đổi mỗi chặng, chỉ IP giữ nguyên.</li><li><b>"Mỗi gói luôn đi chung một đường":</b> không nhất thiết; router quyết định từng gói.</li><li><b>"OSI là thứ Internet đang chạy":</b> Internet chạy TCP/IP; OSI dùng làm khung tham chiếu.</li></ul>

<div class="summary-box"><h4>Tóm tắt bài học</h4>
<ul><li>Mạng gồm host, thiết bị trung gian, môi trường truyền và giao thức; Internet dùng chuyển mạch gói.</li><li>Phân tầng giúp chuẩn hóa, thay thế linh hoạt và gỡ lỗi dễ hơn.</li><li>OSI 7 tầng: Application, Presentation, Session, Transport, Network, Data Link, Physical — PDU lần lượt: Data, Segment, Packet, Frame, Bit.</li><li>TCP/IP 4 tầng gộp 3 tầng trên của OSI thành Application và 2 tầng dưới thành Network Access.</li><li>Đóng gói thêm header ở mỗi tầng; qua router thì MAC đổi, IP giữ nguyên, TTL giảm 1.</li><li>Hub — tầng 1; Switch — tầng 2; Router — tầng 3.</li><li>Độ trễ = xử lý + hàng đợi + truyền (L/R) + lan truyền (D/v).</li></ul></div>

<h3>12. Câu hỏi ôn tập</h3>
<details class="qa"><summary>1. Tại sao máy gửi phải dùng ARP để tìm MAC của default gateway, chứ không phải của server ở xa?</summary><p>Vì frame chỉ đi được trong phạm vi một liên kết. Server ở mạng khác nên gói phải được giao cho router (gateway) trước; frame có MAC đích là MAC của gateway, còn IP đích vẫn là IP của server.</p></details>
<details class="qa"><summary>2. Một gói 1000 byte đi qua 3 liên kết, mỗi liên kết 10 Mbps, bỏ qua các loại trễ khác. Tổng trễ truyền là bao nhiêu?</summary><p>L = 8000 bit; mỗi liên kết 8000 / 10.000.000 = 0,8 ms; ba liên kết store-and-forward: 3 × 0,8 = <b>2,4 ms</b>.</p></details>
<details class="qa"><summary>3. Phân biệt collision domain và broadcast domain. Switch và router chia chúng ra sao?</summary><p>Collision domain là vùng mà các thiết bị có thể va chạm khi truyền cùng lúc; broadcast domain là vùng nhận chung một gói broadcast. Switch chia collision domain theo từng cổng nhưng giữ một broadcast domain (nếu không có VLAN); router chia cả hai.</p></details>
<details class="qa"><summary>4. Dữ liệu HTTP được gọi bằng tên PDU nào ở mỗi tầng khi gửi qua TCP/IP?</summary><p>Data (tầng ứng dụng) → Segment (TCP) → Packet (IP) → Frame (Ethernet) → Bit (vật lý).</p></details>
<details class="qa"><summary>5. Ping thành công đến 8.8.8.8 nhưng trình duyệt báo không tìm thấy trang google.com. Sự cố nằm ở tầng nào?</summary><p>Kết nối IP (tầng 3 trở xuống) ổn; vấn đề nằm ở phân giải tên — DNS ở tầng ứng dụng.</p></details>
`},
{id:'l2',title:'Địa chỉ IP & Subnetting',chapter:'Chương 2',duration:90,summary:'IPv4 và nhị phân, CIDR, địa chỉ đặc biệt, cách tính network/broadcast/host, chia subnet FLSM và VLSM, gộp tuyến, NAT, DHCP, ARP và nhập môn IPv6 — kèm nhiều ví dụ giải chi tiết.',createdAt:now-28*DAY,content:`
<div class="lesson-intro"><b>Mục tiêu bài học.</b> Bạn sẽ chuyển đổi nhị phân ↔ thập phân thành thạo; đọc hiểu ký pháp CIDR; tính network, broadcast, dải host và số host của bất kỳ mạng nào; chia mạng bằng FLSM và VLSM; gộp nhiều mạng thành một tuyến tổng hợp; hiểu vai trò của NAT, DHCP, ARP, default gateway; và nắm các khái niệm cơ bản của IPv6.</div>

<h3>1. Địa chỉ IPv4 và hệ nhị phân</h3>
<p>Địa chỉ IPv4 dài <b>32 bit</b>, chia thành 4 nhóm 8 bit gọi là <b>octet</b>, viết dạng thập phân phân tách bằng dấu chấm (<i>dotted decimal</i>). Mỗi octet có giá trị 0–255. Tổng số địa chỉ lý thuyết là 2<sup>32</sup> = 4.294.967.296.</p>
<h4>1.1. Chuyển đổi nhị phân ↔ thập phân</h4>
<p>Mỗi bit trong một octet có trọng số (từ trái sang phải):</p>
<table><tr><th>Bit</th><th>7</th><th>6</th><th>5</th><th>4</th><th>3</th><th>2</th><th>1</th><th>0</th></tr>
<tr><td><b>Trọng số</b></td><td>128</td><td>64</td><td>32</td><td>16</td><td>8</td><td>4</td><td>2</td><td>1</td></tr></table>
<p><b>Ví dụ 1 (nhị phân → thập phân):</b> <code>11000000</code> = 128 + 64 = <b>192</b>. <code>10101000</code> = 128 + 32 + 8 = <b>168</b>.</p>
<p><b>Ví dụ 2 (thập phân → nhị phân):</b> đổi 77: 77 ≥ 64 → bit 64 = 1, còn 13; 13 &lt; 32 → 0; 13 &lt; 16 → 0; 13 ≥ 8 → 1, còn 5; 5 ≥ 4 → 1, còn 1; 2 → 0; 1 → 1. Kết quả: <code>01001101</code>.</p>
<p><b>Ví dụ 3:</b> <code>192.168.10.77</code> = <code>11000000.10101000.00001010.01001101</code>.</p>
<div class="tip"><b>Mẹo:</b> thuộc các giá trị mask của một octet: 128, 192, 224, 240, 248, 252, 254, 255 — tương ứng 1, 2, 3, 4, 5, 6, 7, 8 bit 1 liên tiếp từ trái.</div>

<h4>1.2. Hai phần của một địa chỉ IP</h4>
<p>Mỗi địa chỉ gồm <b>phần mạng (network)</b> — cho biết máy thuộc mạng nào, và <b>phần máy (host)</b> — định danh máy trong mạng đó. Ranh giới do <b>subnet mask</b> hoặc độ dài prefix quyết định: bit 1 của mask ứng với phần mạng, bit 0 ứng với phần host. Hai máy muốn nói chuyện trực tiếp (không qua router) phải có <b>cùng phần mạng</b>.</p>

<h3>2. Phân lớp địa chỉ (classful) — kiến thức lịch sử</h3>
<table><tr><th>Lớp</th><th>Dải octet đầu</th><th>Bit đầu</th><th>Mask mặc định</th><th>Số host / mạng</th><th>Ghi chú</th></tr>
<tr><td>A</td><td>1 – 126</td><td>0</td><td>/8</td><td>16.777.214</td><td>127.x.x.x dành cho loopback</td></tr>
<tr><td>B</td><td>128 – 191</td><td>10</td><td>/16</td><td>65.534</td><td></td></tr>
<tr><td>C</td><td>192 – 223</td><td>110</td><td>/24</td><td>254</td><td></td></tr>
<tr><td>D</td><td>224 – 239</td><td>1110</td><td>—</td><td>—</td><td>Multicast</td></tr>
<tr><td>E</td><td>240 – 255</td><td>1111</td><td>—</td><td>—</td><td>Dự phòng / thử nghiệm</td></tr></table>
<p>Cách chia cứng nhắc này gây lãng phí (công ty cần 300 máy phải xin lớp B với 65.534 địa chỉ). Từ năm 1993, Internet chuyển sang <b>CIDR (Classless Inter-Domain Routing)</b> — mask có độ dài tùy ý — nên ngày nay lớp chỉ còn ý nghĩa tham khảo.</p>

<h3>3. CIDR và subnet mask</h3>
<p>Ký pháp <code>/n</code> (prefix length) cho biết n bit đầu là phần mạng. Ví dụ <code>192.168.1.10/24</code> nghĩa là mask có 24 bit 1 = <code>255.255.255.0</code>.</p>
<table><tr><th>CIDR</th><th>Subnet mask</th><th>Bit host</th><th>Tổng địa chỉ</th><th>Host dùng được</th><th>Block size (octet đổi)</th></tr>
<tr><td>/8</td><td>255.0.0.0</td><td>24</td><td>16.777.216</td><td>16.777.214</td><td>—</td></tr>
<tr><td>/16</td><td>255.255.0.0</td><td>16</td><td>65.536</td><td>65.534</td><td>—</td></tr>
<tr><td>/20</td><td>255.255.240.0</td><td>12</td><td>4.096</td><td>4.094</td><td>16 (octet 3)</td></tr>
<tr><td>/22</td><td>255.255.252.0</td><td>10</td><td>1.024</td><td>1.022</td><td>4 (octet 3)</td></tr>
<tr><td>/23</td><td>255.255.254.0</td><td>9</td><td>512</td><td>510</td><td>2 (octet 3)</td></tr>
<tr><td>/24</td><td>255.255.255.0</td><td>8</td><td>256</td><td>254</td><td>—</td></tr>
<tr><td>/25</td><td>255.255.255.128</td><td>7</td><td>128</td><td>126</td><td>128 (octet 4)</td></tr>
<tr><td>/26</td><td>255.255.255.192</td><td>6</td><td>64</td><td>62</td><td>64</td></tr>
<tr><td>/27</td><td>255.255.255.224</td><td>5</td><td>32</td><td>30</td><td>32</td></tr>
<tr><td>/28</td><td>255.255.255.240</td><td>4</td><td>16</td><td>14</td><td>16</td></tr>
<tr><td>/29</td><td>255.255.255.248</td><td>3</td><td>8</td><td>6</td><td>8</td></tr>
<tr><td>/30</td><td>255.255.255.252</td><td>2</td><td>4</td><td>2</td><td>4</td></tr>
<tr><td>/31</td><td>255.255.255.254</td><td>1</td><td>2</td><td>2 (RFC 3021, liên kết điểm-điểm)</td><td>2</td></tr>
<tr><td>/32</td><td>255.255.255.255</td><td>0</td><td>1</td><td>1 (host route)</td><td>1</td></tr></table>

<h3>4. Các địa chỉ đặc biệt</h3>
<table><tr><th>Địa chỉ / dải</th><th>Ý nghĩa</th></tr>
<tr><td>Địa chỉ network (bit host toàn 0)</td><td>Định danh của cả mạng, <b>không gán</b> cho máy</td></tr>
<tr><td>Địa chỉ broadcast (bit host toàn 1)</td><td>Gửi tới mọi máy trong mạng, <b>không gán</b> cho máy</td></tr>
<tr><td>255.255.255.255</td><td>Limited broadcast — broadcast trong mạng cục bộ, router không chuyển tiếp</td></tr>
<tr><td>0.0.0.0</td><td>"Chưa xác định" / mặc định; trong định tuyến <code>0.0.0.0/0</code> là default route</td></tr>
<tr><td>127.0.0.0/8</td><td>Loopback (thường dùng 127.0.0.1 — "localhost"), kiểm tra chồng giao thức của chính máy</td></tr>
<tr><td>169.254.0.0/16</td><td>APIPA / link-local — máy tự gán khi không nhận được địa chỉ từ DHCP</td></tr>
<tr><td>224.0.0.0/4</td><td>Multicast (ví dụ 224.0.0.5 cho OSPF)</td></tr>
<tr><td>10.0.0.0/8<br>172.16.0.0/12 (172.16.0.0 – 172.31.255.255)<br>192.168.0.0/16</td><td><b>Địa chỉ riêng (private)</b> theo RFC 1918 — không định tuyến trên Internet công cộng, cần NAT để ra ngoài</td></tr>
<tr><td>100.64.0.0/10</td><td>Shared Address Space (RFC 6598) — dùng cho CGNAT của nhà mạng</td></tr></table>

<h3>5. Cách tính network, broadcast và dải host</h3>
<h4>5.1. Phương pháp tổng quát bằng phép AND</h4>
<ol><li>Viết IP và mask dưới dạng nhị phân.</li><li><b>Network = IP AND Mask</b> (nhân từng bit).</li><li><b>Broadcast</b> = giữ phần mạng, đặt mọi bit host = 1.</li><li><b>Host đầu</b> = network + 1; <b>host cuối</b> = broadcast − 1.</li><li><b>Số host</b> = 2<sup>(32−n)</sup> − 2.</li></ol>
<h4>5.2. Phương pháp nhanh "block size" (bước nhảy)</h4>
<ol><li>Tìm <b>octet "thú vị"</b> — octet đầu tiên mà mask không phải 0 hoặc 255.</li><li><b>Block size</b> = 256 − giá trị mask ở octet đó.</li><li>Các network trong octet đó là bội số của block size; lấy bội số lớn nhất không vượt quá giá trị IP làm network.</li><li>Broadcast = network kế tiếp − 1.</li></ol>

<h4>Ví dụ 1: 192.168.10.77/26</h4>
<ul><li>Mask /26 = 255.255.255.192; octet thú vị là octet 4; block size = 256 − 192 = <b>64</b>.</li><li>Các network: 0, 64, 128, 192. 77 nằm giữa 64 và 128 → network = <b>192.168.10.64</b>.</li><li>Network kế tiếp là .128 → broadcast = <b>192.168.10.127</b>.</li><li>Dải host: <b>192.168.10.65 – 192.168.10.126</b>; số host = 2<sup>6</sup> − 2 = <b>62</b>.</li></ul>
<p>Kiểm tra bằng nhị phân: 77 = <code>01001101</code>; mask octet 4 = <code>11000000</code>; AND = <code>01000000</code> = 64. ✔</p>

<h4>Ví dụ 2: 172.16.45.200/20</h4>
<ul><li>Mask /20 = 255.255.240.0; octet thú vị là octet 3; block size = 256 − 240 = <b>16</b>.</li><li>Octet 3 của IP là 45; bội số của 16 không vượt quá 45 là 32 → network = <b>172.16.32.0</b>.</li><li>Network kế tiếp: 172.16.48.0 → broadcast = <b>172.16.47.255</b>.</li><li>Dải host: <b>172.16.32.1 – 172.16.47.254</b>; số host = 2<sup>12</sup> − 2 = <b>4094</b>.</li></ul>

<h4>Ví dụ 3: 10.1.130.5/22</h4>
<ul><li>Mask /22 = 255.255.252.0; block size = 256 − 252 = <b>4</b> (ở octet 3).</li><li>130 = 4 × 32 + 2 → network octet 3 = 128 → network = <b>10.1.128.0</b>.</li><li>Broadcast = <b>10.1.131.255</b>.</li><li>Dải host: <b>10.1.128.1 – 10.1.131.254</b>; số host = 2<sup>10</sup> − 2 = <b>1022</b>.</li></ul>

<h4>5.3. Hai máy có cùng mạng không?</h4>
<p>Tính network của cả hai với cùng một mask. Ví dụ <code>192.168.1.130/25</code> và <code>192.168.1.100/25</code>: block size 128 → máy thứ nhất thuộc mạng .128, máy thứ hai thuộc mạng .0 → <b>khác mạng</b> dù chỉ khác nhau chút ít; muốn liên lạc phải qua router.</p>

<h3>6. Chia mạng con (subnetting)</h3>
<p>Chia một mạng lớn thành nhiều mạng con để: giảm kích thước broadcast domain, tăng bảo mật (cách ly phòng ban), dễ quản lý và dùng địa chỉ hiệu quả. Bản chất là <b>mượn bit từ phần host</b> sang phần mạng.</p>
<ul><li>Mượn <i>k</i> bit → có 2<sup>k</sup> mạng con.</li><li>Số bit host còn lại <i>h</i> → mỗi mạng con có 2<sup>h</sup> − 2 host.</li><li>Prefix mới = prefix cũ + k.</li></ul>

<h4>6.1. FLSM — chia mạng con kích thước bằng nhau</h4>
<p><b>Bài toán:</b> chia <code>192.168.10.0/24</code> cho 4 phòng ban (mỗi phòng ≤ 50 máy).</p>
<ol><li>Cần 4 mạng → mượn k = 2 bit (2<sup>2</sup> = 4). Prefix mới = /26.</li><li>Host còn lại 6 bit → 62 host / mạng ≥ 50 ✔.</li><li>Block size = 64.</li></ol>
<table><tr><th>Subnet</th><th>Network</th><th>Host đầu – cuối</th><th>Broadcast</th></tr>
<tr><td>1 (Kế toán)</td><td>192.168.10.0/26</td><td>.1 – .62</td><td>.63</td></tr>
<tr><td>2 (Kinh doanh)</td><td>192.168.10.64/26</td><td>.65 – .126</td><td>.127</td></tr>
<tr><td>3 (Kỹ thuật)</td><td>192.168.10.128/26</td><td>.129 – .190</td><td>.191</td></tr>
<tr><td>4 (Nhân sự)</td><td>192.168.10.192/26</td><td>.193 – .254</td><td>.255</td></tr></table>

<h4>6.2. Chia mạng lớn hơn: 172.16.0.0/16 thành 8 mạng</h4>
<p>Cần 8 mạng → mượn 3 bit → /19; mask 255.255.224.0; block size = 32 ở octet 3. Các network: 172.16.0.0, 172.16.32.0, 172.16.64.0, 172.16.96.0, 172.16.128.0, 172.16.160.0, 172.16.192.0, 172.16.224.0. Mỗi mạng có 2<sup>13</sup> − 2 = 8190 host.</p>

<h4>6.3. VLSM — chia mạng con kích thước khác nhau</h4>
<p>FLSM lãng phí khi các phòng ban có nhu cầu khác nhau. <b>VLSM (Variable Length Subnet Mask)</b> cho phép mỗi mạng con có prefix riêng. Quy trình:</p>
<ol><li>Liệt kê nhu cầu host của mỗi mạng (nhớ tính cả các liên kết điểm-điểm giữa router).</li><li><b>Sắp xếp từ lớn đến nhỏ.</b></li><li>Với mỗi mạng chọn prefix nhỏ nhất thỏa 2<sup>h</sup> − 2 ≥ nhu cầu.</li><li>Cấp phát lần lượt, liên tục từ địa chỉ thấp nhất, không chồng lấn; mỗi mạng bắt đầu ở địa chỉ chia hết cho block size của nó.</li></ol>
<p><b>Bài toán:</b> từ <code>192.168.1.0/24</code> cấp địa chỉ cho: LAN A (100 host), LAN B (50 host), LAN C (25 host), hai liên kết điểm-điểm giữa router.</p>
<table><tr><th>Mạng</th><th>Cần</th><th>Prefix</th><th>Network</th><th>Host đầu – cuối</th><th>Broadcast</th></tr>
<tr><td>LAN A</td><td>100</td><td>/25 (126)</td><td>192.168.1.0/25</td><td>.1 – .126</td><td>.127</td></tr>
<tr><td>LAN B</td><td>50</td><td>/26 (62)</td><td>192.168.1.128/26</td><td>.129 – .190</td><td>.191</td></tr>
<tr><td>LAN C</td><td>25</td><td>/27 (30)</td><td>192.168.1.192/27</td><td>.193 – .222</td><td>.223</td></tr>
<tr><td>Link 1</td><td>2</td><td>/30 (2)</td><td>192.168.1.224/30</td><td>.225 – .226</td><td>.227</td></tr>
<tr><td>Link 2</td><td>2</td><td>/30 (2)</td><td>192.168.1.228/30</td><td>.229 – .230</td><td>.231</td></tr></table>
<p>Phần còn lại <b>192.168.1.232 – .255</b> (24 địa chỉ) vẫn trống để mở rộng. Nếu dùng FLSM /25 cho mọi mạng thì chỉ chia được 2 mạng — VLSM tiết kiệm rõ rệt.</p>
<div class="warn"><b>Lỗi hay gặp:</b> quên cộng các liên kết điểm-điểm; cấp mạng nhỏ trước làm các mạng lớn không còn đủ chỗ căn chỉnh; chọn prefix chỉ đủ host hiện tại mà không dự phòng tăng trưởng (nên chừa 20–30%).</div>

<h3>7. Gộp tuyến (route summarization / supernetting)</h3>
<p>Ngược với chia mạng: gộp nhiều mạng liền kề thành một tuyến duy nhất giúp bảng định tuyến gọn và ổn định hơn.</p>
<p><b>Ví dụ:</b> gộp 192.168.0.0/24, 192.168.1.0/24, 192.168.2.0/24, 192.168.3.0/24.</p>
<ol><li>Octet 3 lần lượt: 0, 1, 2, 3 = <code>00000000</code>, <code>00000001</code>, <code>00000010</code>, <code>00000011</code>.</li><li>Các bit chung ở đầu: 6 bit đầu của octet 3 (<code>000000</code>) → prefix chung = 16 + 6 = <b>/22</b>.</li><li>Kết quả: <b>192.168.0.0/22</b> (mask 255.255.252.0), bao trùm 192.168.0.0 – 192.168.3.255.</li></ol>
<div class="note">Điều kiện để gộp chính xác: các mạng phải <b>liền kề</b>, số lượng là lũy thừa của 2 và địa chỉ đầu tiên chia hết cho kích thước khối tổng hợp.</div>

<h3>8. Cách một máy quyết định đường đi</h3>
<ol><li>Máy lấy IP đích AND với mask của chính mình, so với network của mình.</li><li><b>Cùng mạng:</b> dùng ARP hỏi MAC của chính IP đích rồi gửi trực tiếp.</li><li><b>Khác mạng:</b> gửi cho <b>default gateway</b> (ARP lấy MAC của gateway). Gateway phải nằm <b>cùng subnet</b> với máy; nếu không, máy không thể ARP được nó.</li></ol>
<h4>ARP (Address Resolution Protocol)</h4>
<p>Máy gửi broadcast "Ai có IP 192.168.1.1? Hãy cho tôi biết MAC" (ARP Request); máy sở hữu IP trả lời unicast (ARP Reply). Kết quả được lưu trong <b>ARP cache</b> (xem bằng <code>arp -a</code>) trong vài phút.</p>

<h3>9. DHCP — cấp địa chỉ tự động</h3>
<p>DHCP giúp máy nhận <b>IP, mask, gateway, DNS</b> mà không cần cấu hình tay. Chạy trên UDP, server cổng 67, client cổng 68. Quy trình <b>DORA</b>:</p>
<table><tr><th>Bước</th><th>Thông điệp</th><th>Hướng</th><th>Ý nghĩa</th></tr>
<tr><td>1</td><td>Discover</td><td>Client → broadcast</td><td>"Có DHCP server nào không?"</td></tr>
<tr><td>2</td><td>Offer</td><td>Server → client</td><td>Đề nghị một IP và cấu hình</td></tr>
<tr><td>3</td><td>Request</td><td>Client → broadcast</td><td>"Tôi chọn đề nghị này"</td></tr>
<tr><td>4</td><td>Acknowledge</td><td>Server → client</td><td>Xác nhận cho thuê (lease) trong một thời hạn</td></tr></table>
<p>Khi lease hết nửa thời gian, client xin gia hạn (renew). Nếu không có server phản hồi, máy tự đặt 169.254.x.x (APIPA).</p>

<h3>10. NAT và PAT</h3>
<p>Địa chỉ IPv4 công cộng không đủ nên mạng nội bộ dùng địa chỉ private, và router biên <b>dịch địa chỉ (NAT)</b> khi ra Internet.</p>
<ul><li><b>NAT tĩnh:</b> 1 private ↔ 1 public cố định (thường để công bố server).</li><li><b>NAT động:</b> ánh xạ từ một nhóm địa chỉ public.</li><li><b>PAT / NAT overload:</b> nhiều máy dùng chung một IP public, phân biệt bằng <b>số cổng nguồn</b>. Đây là dạng router gia đình đang dùng.</li></ul>
<table><tr><th>Trước NAT (mạng trong)</th><th>Sau NAT (ra Internet)</th></tr>
<tr><td>192.168.1.10:51000 → 203.0.113.5:443</td><td>198.51.100.7:40001 → 203.0.113.5:443</td></tr>
<tr><td>192.168.1.11:51000 → 203.0.113.5:443</td><td>198.51.100.7:40002 → 203.0.113.5:443</td></tr></table>
<p>Router giữ bảng dịch để đưa gói trả lời về đúng máy. Hạn chế: phá tính đầu-cuối (kết nối từ ngoài vào cần port forwarding), phức tạp với một số giao thức.</p>

<h3>11. Nhập môn IPv6</h3>
<p>IPv6 dài <b>128 bit</b>, viết thành 8 nhóm 16 bit dạng thập lục phân, phân tách bằng dấu hai chấm. Không gian địa chỉ 2<sup>128</sup> ≈ 3,4×10<sup>38</sup>.</p>
<h4>Quy tắc rút gọn</h4>
<ol><li>Bỏ các số 0 ở đầu mỗi nhóm.</li><li>Thay <b>một</b> chuỗi liên tiếp các nhóm toàn 0 bằng <code>::</code> (chỉ dùng được một lần trong địa chỉ).</li></ol>
<p><b>Ví dụ:</b> <code>2001:0db8:0000:0000:0000:ff00:0042:8329</code> → bỏ số 0 đầu: <code>2001:db8:0:0:0:ff00:42:8329</code> → rút gọn: <code>2001:db8::ff00:42:8329</code>.</p>
<table><tr><th>Loại</th><th>Dải</th><th>Ghi chú</th></tr>
<tr><td>Global unicast</td><td>2000::/3</td><td>Địa chỉ công cộng, định tuyến toàn cầu</td></tr>
<tr><td>Link-local</td><td>fe80::/10</td><td>Chỉ có hiệu lực trong liên kết, mọi interface đều có; dùng cho neighbor discovery, định tuyến</td></tr>
<tr><td>Unique local (ULA)</td><td>fc00::/7</td><td>Tương đương private của IPv4</td></tr>
<tr><td>Multicast</td><td>ff00::/8</td><td>Thay thế broadcast (IPv6 không có broadcast)</td></tr>
<tr><td>Loopback</td><td>::1/128</td><td>Tương đương 127.0.0.1</td></tr></table>
<ul><li>Subnet chuẩn của IPv6 là <b>/64</b>: 64 bit đầu là mạng, 64 bit sau là interface ID.</li><li>Cấp phát cho một site thường là /48 (65.536 subnet /64) hoặc /56.</li><li>Máy có thể tự cấu hình bằng <b>SLAAC</b> (dựa trên Router Advertisement) hoặc dùng DHCPv6.</li><li>ARP được thay bằng <b>NDP (Neighbor Discovery Protocol)</b> chạy trên ICMPv6.</li></ul>

<h3>12. Công cụ kiểm tra thường dùng</h3>
<table><tr><th>Lệnh</th><th>Công dụng</th></tr>
<tr><td><code>ipconfig /all</code> (Windows) / <code>ip addr</code>, <code>ip route</code> (Linux)</td><td>Xem IP, mask, gateway, DNS, bảng định tuyến</td></tr>
<tr><td><code>ping 192.168.1.1</code></td><td>Kiểm tra liên thông tầng 3 (ICMP echo)</td></tr>
<tr><td><code>arp -a</code></td><td>Xem bảng ARP</td></tr>
<tr><td><code>ipconfig /release</code> và <code>/renew</code></td><td>Trả và xin lại địa chỉ DHCP</td></tr></table>

<h3>13. Lỗi cấu hình IP thường gặp</h3>
<ul><li><b>Trùng IP:</b> hai máy cùng địa chỉ → mất kết nối chập chờn, hệ điều hành cảnh báo "IP conflict".</li><li><b>Sai mask:</b> máy tưởng đích cùng mạng nên không gửi qua gateway (hoặc ngược lại).</li><li><b>Gateway ngoài subnet:</b> không ARP được gateway nên không ra ngoài được.</li><li><b>Gán địa chỉ network hoặc broadcast cho host.</b></li><li><b>Địa chỉ 169.254.x.x:</b> DHCP không hoạt động.</li><li><b>Chồng lấn subnet</b> giữa hai chi nhánh gây định tuyến sai.</li></ul>

<div class="summary-box"><h4>Tóm tắt bài học</h4>
<ul><li>IPv4 = 32 bit = 4 octet; phần mạng/phần host do mask hoặc /prefix quyết định.</li><li>Network = IP AND mask; broadcast = bit host toàn 1; số host = 2<sup>h</sup> − 2.</li><li>Dùng block size = 256 − mask để tính nhanh.</li><li>FLSM chia đều bằng cách mượn bit; VLSM chia theo nhu cầu, xử lý từ mạng lớn đến nhỏ.</li><li>Gộp tuyến giảm kích thước bảng định tuyến (ví dụ 4 mạng /24 liền kề → /22).</li><li>Khác mạng → qua default gateway; ARP map IP → MAC trong LAN.</li><li>DHCP (DORA) cấp địa chỉ tự động; NAT/PAT cho phép địa chỉ private ra Internet.</li><li>IPv6 128 bit, subnet /64, không có broadcast, dùng NDP.</li></ul></div>

<h3>14. Bài luyện tập (có đáp án)</h3>
<details class="qa"><summary>Bài 1. Tính network, broadcast, dải host, số host của 192.168.5.130/25.</summary><p>Block size = 128; 130 nằm trong [128, 256) → network <b>192.168.5.128</b>, broadcast <b>192.168.5.255</b>, host <b>.129 – .254</b>, <b>126</b> host.</p></details>
<details class="qa"><summary>Bài 2. 10.10.10.10/28 thuộc mạng nào?</summary><p>Mask 255.255.255.240, block size 16. 10 nằm trong [0, 16) → network <b>10.10.10.0</b>, broadcast <b>10.10.10.15</b>, host .1 – .14 (14 host).</p></details>
<details class="qa"><summary>Bài 3. Mạng cần 500 host thì chọn prefix nào?</summary><p>2<sup>8</sup> − 2 = 254 (thiếu), 2<sup>9</sup> − 2 = 510 (đủ) → 9 bit host → prefix 32 − 9 = <b>/23</b> (mask 255.255.254.0).</p></details>
<details class="qa"><summary>Bài 4. Hai máy 192.168.1.50/26 và 192.168.1.70/26 có cùng mạng không?</summary><p>Block size 64: .50 thuộc mạng .0 (0–63), .70 thuộc mạng .64 (64–127) → <b>khác mạng</b>.</p></details>
<details class="qa"><summary>Bài 5. Viết gọn địa chỉ IPv6 fe80:0000:0000:0000:02aa:00ff:fe28:9c5a.</summary><p><b>fe80::2aa:ff:fe28:9c5a</b></p></details>
<details class="qa"><summary>Bài 6. Gộp 172.16.8.0/24 đến 172.16.15.0/24 thành một tuyến.</summary><p>Octet 3 từ 8 đến 15 = 8 mạng liên tiếp, block 8 → mask octet 3 = 248 → prefix /21 → <b>172.16.8.0/21</b>.</p></details>
`},
{id:'l3',title:'Định tuyến: Tĩnh & Động',chapter:'Chương 3',duration:80,summary:'Bảng định tuyến, quy trình chuyển tiếp gói, longest prefix match, static/default/floating route, distance-vector và link-state, RIP, OSPF, EIGRP, BGP, thuật toán Dijkstra từng bước và cách gỡ lỗi định tuyến.',createdAt:now-25*DAY,content:`
<div class="lesson-intro"><b>Mục tiêu bài học.</b> Bạn sẽ hiểu router ra quyết định thế nào; đọc được bảng định tuyến; cấu hình định tuyến tĩnh và tuyến mặc định; phân biệt distance-vector với link-state; nắm cơ chế và đặc điểm của RIP, OSPF, EIGRP, BGP; tự chạy thuật toán Dijkstra bằng tay; và gỡ lỗi sự cố định tuyến cơ bản.</div>

<h3>1. Định tuyến và chuyển tiếp</h3>
<p><b>Định tuyến (routing)</b> là quá trình xác định đường đi tốt nhất cho gói tin từ mạng nguồn đến mạng đích. Hai khái niệm thường bị nhầm:</p>
<table><tr><th>Khái niệm</th><th>Mặt phẳng</th><th>Việc làm</th><th>Tần suất</th></tr>
<tr><td><b>Routing</b> (định tuyến)</td><td>Control plane</td><td>Xây dựng bảng định tuyến: học tuyến, tính đường đi tốt nhất, trao đổi thông tin với router khác</td><td>Khi cấu hình hoặc khi topology thay đổi</td></tr>
<tr><td><b>Forwarding</b> (chuyển tiếp)</td><td>Data plane</td><td>Với từng gói: tra bảng, chọn cổng ra, giảm TTL, đóng frame mới</td><td>Mỗi gói, tốc độ rất cao (phần cứng)</td></tr></table>
<p>Router hoạt động ở tầng 3: dùng <b>địa chỉ IP đích</b> để quyết định. Mỗi cổng của router thuộc một mạng khác nhau và là một broadcast domain riêng.</p>

<h3>2. Bảng định tuyến (routing table)</h3>
<p>Mỗi mục (route) trong bảng gồm tối thiểu: <b>mạng đích/prefix</b>, <b>next-hop</b> (địa chỉ router kế tiếp) hoặc <b>cổng ra</b>, <b>metric</b>, <b>nguồn học</b> và <b>Administrative Distance</b>.</p>
<h4>Ví dụ bảng định tuyến (kiểu Cisco IOS)</h4>
<pre class="code">R1# show ip route
Codes: C - connected, L - local, S - static, R - RIP, O - OSPF, B - BGP

Gateway of last resort is 10.0.12.2 to network 0.0.0.0

C    192.168.1.0/24 is directly connected, GigabitEthernet0/0
L    192.168.1.1/32 is directly connected, GigabitEthernet0/0
C    10.0.12.0/30   is directly connected, GigabitEthernet0/1
S    192.168.2.0/24 [1/0] via 10.0.12.2
O    192.168.3.0/24 [110/2] via 10.0.12.2, 00:05:12, GigabitEthernet0/1
S*   0.0.0.0/0      [1/0] via 10.0.12.2</pre>
<table><tr><th>Ký hiệu</th><th>Ý nghĩa</th></tr>
<tr><td>C</td><td>Mạng nối trực tiếp vào một cổng đang hoạt động</td></tr>
<tr><td>L</td><td>Địa chỉ cục bộ của chính cổng router (/32)</td></tr>
<tr><td>S / S*</td><td>Tuyến tĩnh / tuyến tĩnh là default route</td></tr>
<tr><td>R, O, B</td><td>Học từ RIP, OSPF, BGP</td></tr>
<tr><td>[110/2]</td><td>[Administrative Distance / Metric]</td></tr></table>
<p>Một route xuất hiện trong bảng theo một trong ba cách: <b>nối trực tiếp</b> (cổng có IP và đang up), <b>cấu hình tĩnh</b>, hoặc <b>học qua giao thức định tuyến động</b>.</p>

<h3>3. Quy trình router chuyển tiếp một gói</h3>
<ol><li>Nhận frame, kiểm tra MAC đích và FCS; gỡ header Ethernet để lấy packet.</li><li>Giảm <b>TTL</b> đi 1. Nếu TTL = 0, hủy gói và gửi ICMP <i>Time Exceeded</i> về nguồn.</li><li>Tra bảng định tuyến bằng IP đích theo nguyên tắc <b>longest prefix match</b>.</li><li>Không có tuyến khớp (và không có default route): hủy gói, gửi ICMP <i>Destination Unreachable</i>.</li><li>Xác định next-hop; nếu chưa biết MAC của next-hop thì dùng ARP.</li><li>Đóng frame mới (MAC nguồn = cổng ra, MAC đích = next-hop hoặc máy đích), tính lại checksum IP/FCS, gửi ra cổng ra.</li></ol>

<h3>4. Longest prefix match và thứ tự ưu tiên</h3>
<p>Khi nhiều route cùng khớp địa chỉ đích, router chọn route có <b>prefix dài nhất</b> (cụ thể nhất) — bất kể metric hay AD.</p>
<table><tr><th>Route trong bảng</th><th>Next-hop</th></tr>
<tr><td>0.0.0.0/0</td><td>ISP</td></tr>
<tr><td>10.0.0.0/8</td><td>R-A</td></tr>
<tr><td>10.1.0.0/16</td><td>R-B</td></tr>
<tr><td>10.1.2.0/24</td><td>R-C</td></tr></table>
<table><tr><th>IP đích</th><th>Các route khớp</th><th>Chọn</th><th>Lý do</th></tr>
<tr><td>10.1.2.55</td><td>/0, /8, /16, /24</td><td>10.1.2.0/24 → R-C</td><td>/24 dài nhất</td></tr>
<tr><td>10.1.9.1</td><td>/0, /8, /16</td><td>10.1.0.0/16 → R-B</td><td>/16 dài nhất khớp</td></tr>
<tr><td>10.200.1.1</td><td>/0, /8</td><td>10.0.0.0/8 → R-A</td><td>/8 dài nhất khớp</td></tr>
<tr><td>8.8.8.8</td><td>/0</td><td>0.0.0.0/0 → ISP</td><td>Chỉ default route khớp</td></tr></table>
<h4>Thứ tự quyết định giữa các route</h4>
<ol><li><b>Longest prefix match</b> — route cụ thể nhất thắng.</li><li>Nếu cùng prefix nhưng học từ các nguồn khác nhau: <b>Administrative Distance</b> thấp hơn thắng.</li><li>Nếu cùng nguồn (cùng giao thức): <b>metric</b> thấp hơn thắng.</li><li>Nếu metric bằng nhau: có thể <b>cân bằng tải (ECMP)</b> trên nhiều đường.</li></ol>
<h4>Administrative Distance (AD) — độ tin cậy của nguồn</h4>
<table><tr><th>Nguồn</th><th>AD (Cisco)</th></tr>
<tr><td>Connected</td><td>0</td></tr>
<tr><td>Static</td><td>1</td></tr>
<tr><td>eBGP</td><td>20</td></tr>
<tr><td>EIGRP (nội bộ)</td><td>90</td></tr>
<tr><td>OSPF</td><td>110</td></tr>
<tr><td>RIP</td><td>120</td></tr>
<tr><td>iBGP</td><td>200</td></tr></table>
<div class="note"><b>Phân biệt:</b> AD dùng để so sánh <i>giữa các giao thức</i>; metric chỉ so sánh <i>trong cùng giao thức</i>, vì mỗi giao thức tính metric theo cách khác nhau.</div>

<h3>5. Định tuyến tĩnh (static routing)</h3>
<p>Quản trị viên khai báo tay "muốn đến mạng X thì gửi qua next-hop Y". Router không tự thay đổi khi sự cố.</p>
<table><tr><th>Ưu điểm</th><th>Nhược điểm</th></tr>
<tr><td>Đơn giản, dễ hiểu; không tốn CPU, băng thông cho giao thức định tuyến; dự đoán được; an toàn (không bị "học" tuyến sai)</td><td>Không mở rộng được khi mạng lớn; không tự thích ứng khi đường đứt; dễ sai sót do nhập tay</td></tr></table>
<h4>Cú pháp</h4>
<pre class="code"># Cisco IOS
R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.12.2          ! qua next-hop
R1(config)# ip route 192.168.2.0 255.255.255.0 GigabitEthernet0/1 ! qua cổng ra (point-to-point)

# Linux
$ sudo ip route add 192.168.2.0/24 via 10.0.12.2
$ ip route show</pre>
<h4>Ví dụ: 3 router nối 3 LAN</h4>
<p>Sơ đồ: <code>LAN1 (192.168.1.0/24) — R1 — (10.0.12.0/30) — R2 — (10.0.23.0/30) — R3 — LAN3 (192.168.3.0/24)</code>, R2 có LAN2 (192.168.2.0/24). R1 có 10.0.12.1, R2 có 10.0.12.2 và 10.0.23.1, R3 có 10.0.23.2.</p>
<pre class="code">R1(config)# ip route 192.168.2.0 255.255.255.0 10.0.12.2
R1(config)# ip route 192.168.3.0 255.255.255.0 10.0.12.2
R1(config)# ip route 10.0.23.0 255.255.255.252 10.0.12.2

R2(config)# ip route 192.168.1.0 255.255.255.0 10.0.12.1
R2(config)# ip route 192.168.3.0 255.255.255.0 10.0.23.2

R3(config)# ip route 192.168.1.0 255.255.255.0 10.0.23.1
R3(config)# ip route 192.168.2.0 255.255.255.0 10.0.23.1
R3(config)# ip route 10.0.12.0 255.255.255.252 10.0.23.1</pre>
<p>Để ping thông hai chiều, <b>mỗi router đều phải biết đường đến mọi mạng</b> — thường quên chiều "về" nên ping chỉ "đi" được mà không "về".</p>
<h4>Default route</h4>
<p><code>0.0.0.0/0</code> khớp mọi đích; dùng ở router biên hoặc <i>stub network</i> (mạng chỉ có một lối ra): <code>ip route 0.0.0.0 0.0.0.0 10.0.12.2</code>.</p>
<h4>Floating static route (tuyến dự phòng)</h4>
<p>Đặt AD cao hơn tuyến chính để nó chỉ được dùng khi tuyến chính biến mất: <code>ip route 0.0.0.0 0.0.0.0 172.16.0.1 200</code> (AD = 200 &gt; OSPF 110) — tuyến chính qua OSPF, nếu mất mới "nổi" lên tuyến tĩnh dự phòng.</p>
<h4>Summary static route</h4>
<p>Một tuyến tĩnh tổng hợp thay cho nhiều tuyến nhỏ, ví dụ <code>ip route 192.168.0.0 255.255.252.0 10.0.12.2</code> thay cho bốn mạng /24 liền kề.</p>

<h3>6. Định tuyến động (dynamic routing)</h3>
<p>Các router chạy giao thức để <b>tự trao đổi thông tin</b> và tự tính đường đi, tự thích nghi khi có thay đổi. Mục tiêu: <b>hội tụ nhanh</b> (convergence — mọi router có cái nhìn thống nhất, chính xác sau thay đổi), không tạo vòng lặp, dùng ít tài nguyên.</p>
<h4>Phân loại</h4>
<table><tr><th>Tiêu chí</th><th>Phân loại</th><th>Ví dụ</th></tr>
<tr><td>Phạm vi</td><td><b>IGP</b> — trong một hệ tự trị (AS)<br><b>EGP</b> — giữa các AS</td><td>RIP, OSPF, EIGRP, IS-IS<br>BGP</td></tr>
<tr><td>Thuật toán</td><td><b>Distance-vector</b><br><b>Link-state</b><br><b>Path-vector</b></td><td>RIP, (EIGRP lai)<br>OSPF, IS-IS<br>BGP</td></tr>
<tr><td>Địa chỉ</td><td>Classful / Classless</td><td>RIPv1 / RIPv2, OSPF, EIGRP</td></tr></table>

<h3>7. Distance-vector và RIP</h3>
<p>Mỗi router chỉ biết <b>"khoảng cách" và "hướng"</b> (vector) đến từng mạng, thông tin lấy từ láng giềng — thường được ví như "định tuyến theo tin đồn" (routing by rumor). Router định kỳ gửi toàn bộ (hoặc phần lớn) bảng định tuyến cho láng giềng, áp dụng thuật toán <b>Bellman-Ford</b>.</p>
<h4>RIP (Routing Information Protocol)</h4>
<table><tr><th>Thuộc tính</th><th>RIP</th></tr>
<tr><td>Metric</td><td>Số hop (số router phải đi qua); tối đa <b>15</b>, 16 = không đến được (unreachable)</td></tr>
<tr><td>Cập nhật</td><td>Gửi cả bảng mỗi <b>30 giây</b>; RIPv1 broadcast, RIPv2 multicast 224.0.0.9</td></tr>
<tr><td>Transport</td><td>UDP cổng 520</td></tr>
<tr><td>AD</td><td>120</td></tr>
<tr><td>Phiên bản</td><td>RIPv1 classful (không gửi mask); RIPv2 classless, hỗ trợ VLSM, xác thực; RIPng cho IPv6</td></tr>
<tr><td>Nhược điểm</td><td>Hội tụ chậm; chỉ tính hop mà bỏ qua băng thông (đường 1 hop 56 kbps được ưu tiên hơn 2 hop gigabit); giới hạn 15 hop</td></tr></table>
<h4>Vấn đề "đếm đến vô cùng" và các biện pháp</h4>
<p>Khi một mạng đứt, các router có thể truyền "tin đồn cũ" cho nhau và tăng dần metric mãi (count to infinity), gây vòng lặp tạm thời. Các cơ chế khắc phục:</p>
<ul><li><b>Split horizon:</b> không gửi lại thông tin về một route qua đúng cổng mà nó được học.</li><li><b>Route poisoning:</b> khi route hỏng, quảng bá ngay với metric 16 (không đến được).</li><li><b>Poison reverse:</b> gửi ngược lại route đã được học nhưng với metric vô cùng.</li><li><b>Hold-down timer:</b> trong thời gian chờ, không chấp nhận thông tin xấu/tốt thất thường về route vừa hỏng.</li><li><b>Triggered update:</b> báo ngay khi có thay đổi, không chờ đến chu kỳ 30 giây.</li></ul>
<h4>Cấu hình RIPv2 cơ bản</h4>
<pre class="code">R1(config)# router rip
R1(config-router)# version 2
R1(config-router)# no auto-summary
R1(config-router)# network 192.168.1.0
R1(config-router)# network 10.0.0.0</pre>

<h3>8. Link-state và OSPF</h3>
<p>Mỗi router tạo ra <b>bản tin trạng thái liên kết (LSA)</b> mô tả các cổng, láng giềng và chi phí của mình, rồi <b>flood</b> (phát tràn) tới mọi router trong vùng. Kết quả: ai cũng có <b>cơ sở dữ liệu trạng thái liên kết (LSDB)</b> giống hệt nhau — tức là bản đồ đầy đủ của mạng. Mỗi router tự chạy <b>thuật toán SPF (Dijkstra)</b> với chính mình làm gốc để tìm cây đường đi ngắn nhất.</p>
<h4>Đặc điểm OSPF (Open Shortest Path First)</h4>
<table><tr><th>Thuộc tính</th><th>OSPF</th></tr>
<tr><td>Loại</td><td>Link-state, IGP, classless, chuẩn mở (RFC 2328 cho OSPFv2; OSPFv3 cho IPv6)</td></tr>
<tr><td>Metric (cost)</td><td>Cost = băng thông tham chiếu / băng thông cổng. Mặc định băng thông tham chiếu 100 Mbps: FastEthernet (100M) = 1, Ethernet 10M = 10, Serial T1 (1,544M) ≈ 64. Gigabit cũng = 1 nếu không chỉnh lại — nên đặt <code>auto-cost reference-bandwidth</code> lớn hơn trong mạng hiện đại</td></tr>
<tr><td>Vận chuyển</td><td>Chạy trực tiếp trên IP, giao thức số 89; multicast 224.0.0.5 (mọi router OSPF) và 224.0.0.6 (DR/BDR)</td></tr>
<tr><td>AD</td><td>110</td></tr>
<tr><td>Cập nhật</td><td>Chỉ gửi khi có thay đổi (triggered), kèm làm tươi LSA định kỳ 30 phút</td></tr>
<tr><td>Hội tụ</td><td>Nhanh</td></tr></table>
<h4>Khu vực (area)</h4>
<p>Để giảm kích thước LSDB và phạm vi flood, mạng lớn được chia thành các <b>area</b>. <b>Area 0 (backbone)</b> là bắt buộc; mọi area khác phải nối với area 0. Router nối nhiều area là <b>ABR</b>; router nối với mạng ngoài (ví dụ nhận route từ giao thức khác) là <b>ASBR</b>.</p>
<h4>Quan hệ láng giềng OSPF</h4>
<ol><li><b>Hello</b>: router gửi Hello (mặc định 10 giây trên mạng broadcast, Dead interval = 40 giây) để tìm láng giềng. Hai bên phải khớp: area ID, hello/dead timer, subnet, loại area, xác thực.</li><li>Các trạng thái: <b>Down → Init → 2-Way → ExStart → Exchange → Loading → Full</b>.</li><li>Trên mạng đa truy cập (Ethernet), bầu chọn <b>DR</b> (Designated Router) và <b>BDR</b> (dự phòng) — các router khác chỉ cần thành lập quan hệ <b>Full</b> với DR/BDR để giảm lưu lượng. Router có <i>priority</i> cao nhất thắng; hòa thì router ID cao nhất thắng.</li><li><b>Router ID</b> (dạng địa chỉ IPv4): ưu tiên cấu hình tay, nếu không thì IP loopback cao nhất, rồi IP cổng vật lý up cao nhất.</li></ol>
<h4>Cấu hình OSPF cơ bản (single-area)</h4>
<pre class="code">R1(config)# router ospf 1
R1(config-router)# router-id 1.1.1.1
R1(config-router)# network 192.168.1.0 0.0.0.255 area 0
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0
R1# show ip ospf neighbor
R1# show ip route ospf</pre>
<p>Lưu ý: tham số sau địa chỉ là <b>wildcard mask</b> (nghịch đảo subnet mask): /24 → 0.0.0.255, /30 → 0.0.0.3.</p>

<h3>9. Thuật toán Dijkstra — ví dụ từng bước</h3>
<p>Mạng 5 router A–E, số trên cạnh là cost: A–B = 4, A–C = 2, B–C = 1, B–D = 5, C–D = 8, C–E = 10, D–E = 2. Tìm đường ngắn nhất từ <b>A</b> tới mọi nút.</p>
<table><tr><th>Bước</th><th>Nút chọn (đã cố định)</th><th>B</th><th>C</th><th>D</th><th>E</th><th>Giải thích</th></tr>
<tr><td>0</td><td>A (0)</td><td>4 (A)</td><td>2 (A)</td><td>∞</td><td>∞</td><td>Khởi tạo bằng láng giềng của A</td></tr>
<tr><td>1</td><td>C (2)</td><td>3 (C)</td><td>2</td><td>10 (C)</td><td>12 (C)</td><td>Qua C: B = 2+1 = 3 &lt; 4 nên cập nhật; D = 2+8; E = 2+10</td></tr>
<tr><td>2</td><td>B (3)</td><td>3</td><td>2</td><td>8 (B)</td><td>12</td><td>Qua B: D = 3+5 = 8 &lt; 10</td></tr>
<tr><td>3</td><td>D (8)</td><td>3</td><td>2</td><td>8</td><td>10 (D)</td><td>Qua D: E = 8+2 = 10 &lt; 12</td></tr>
<tr><td>4</td><td>E (10)</td><td>3</td><td>2</td><td>8</td><td>10</td><td>Hoàn tất</td></tr></table>
<p><b>Kết quả:</b> A→C = 2 (A-C); A→B = 3 (A-C-B); A→D = 8 (A-C-B-D); A→E = 10 (A-C-B-D-E). Lưu ý đường trực tiếp A-B có cost 4 không phải đường ngắn nhất.</p>
<div class="tip">Quy tắc nhớ: mỗi bước chọn nút <b>chưa cố định có khoảng cách nhỏ nhất</b>, rồi thử "nới lỏng" (relax) mọi cạnh đi ra từ nút đó.</div>

<h3>10. EIGRP và BGP</h3>
<h4>EIGRP (Cisco, nay đã công bố một phần thành RFC 7868)</h4>
<ul><li>Thường gọi là "advanced distance-vector" / lai, hội tụ rất nhanh nhờ thuật toán <b>DUAL</b> lưu sẵn <i>successor</i> (đường tốt nhất) và <i>feasible successor</i> (đường dự phòng không vòng lặp).</li><li>Metric tổng hợp: mặc định dựa trên <b>băng thông thấp nhất</b> và <b>tổng độ trễ</b> trên đường; hỗ trợ cân bằng tải không đều. AD nội bộ = 90.</li></ul>
<h4>BGP (Border Gateway Protocol) — "keo dán" của Internet</h4>
<ul><li>Định tuyến giữa các <b>hệ tự trị (AS)</b> — mỗi AS có số hiệu (ASN) và do một tổ chức quản lý (nhà mạng, doanh nghiệp lớn, nhà cung cấp nội dung).</li><li>Loại <b>path-vector</b>: mỗi route kèm danh sách AS đã đi qua (<b>AS-path</b>), vừa để phát hiện vòng lặp vừa để áp chính sách.</li><li>Chạy trên <b>TCP cổng 179</b>; láng giềng được cấu hình tay. <b>eBGP</b> giữa các AS (AD 20), <b>iBGP</b> trong cùng AS (AD 200).</li><li>Quyết định theo <b>chính sách</b> hơn là "đường ngắn nhất": thuộc tính như Local Preference, AS-path, MED… Hiện bảng định tuyến BGP toàn cầu có hơn 900.000 prefix IPv4.</li><li>Sự cố cấu hình BGP có thể gây tác động lớn đến Internet (route leak, prefix hijack).</li></ul>

<h3>11. So sánh các giao thức định tuyến</h3>
<table><tr><th>Giao thức</th><th>Loại</th><th>Metric</th><th>AD</th><th>Hội tụ</th><th>Quy mô phù hợp</th></tr>
<tr><td>Static</td><td>—</td><td>—</td><td>1</td><td>Không tự động</td><td>Rất nhỏ, stub, dự phòng</td></tr>
<tr><td>RIPv2</td><td>Distance-vector</td><td>Hop (≤ 15)</td><td>120</td><td>Chậm</td><td>Nhỏ, học tập</td></tr>
<tr><td>OSPF</td><td>Link-state</td><td>Cost (băng thông)</td><td>110</td><td>Nhanh</td><td>Vừa – lớn (nhiều area)</td></tr>
<tr><td>EIGRP</td><td>Advanced DV</td><td>Băng thông + trễ</td><td>90</td><td>Rất nhanh</td><td>Vừa – lớn (hệ Cisco)</td></tr>
<tr><td>BGP</td><td>Path-vector</td><td>Chính sách, AS-path</td><td>20 / 200</td><td>Chậm, ổn định</td><td>Giữa các AS, Internet</td></tr></table>
<div class="note"><b>Cùng đích, nhiều giao thức:</b> nếu router học 10.5.0.0/16 từ cả RIP (120) lẫn OSPF (110) thì chọn OSPF vì AD thấp hơn, bất chấp metric của chúng không so sánh được.</div>

<h3>12. Redistribution và các khái niệm nâng cao (tham khảo)</h3>
<ul><li><b>Route redistribution:</b> đưa route học từ giao thức này vào giao thức khác (ví dụ static → OSPF); cần cẩn thận để tránh vòng lặp và lan truyền tuyến sai.</li><li><b>Passive interface:</b> cổng hướng ra mạng người dùng nên đặt passive để không gửi Hello/cập nhật định tuyến ra ngoài.</li><li><b>Router-on-a-stick / switch L3:</b> định tuyến giữa các VLAN — mỗi VLAN là một subnet riêng nên cần thiết bị tầng 3 để nối chúng.</li><li><b>ECMP:</b> cân bằng tải trên nhiều đường có cost bằng nhau.</li></ul>

<h3>13. Gỡ lỗi định tuyến</h3>
<table><tr><th>Triệu chứng</th><th>Nguyên nhân thường gặp</th><th>Cách kiểm tra</th></tr>
<tr><td>Ping đi nhưng không về</td><td>Thiếu route chiều ngược (tuyến tĩnh một chiều)</td><td><code>show ip route</code> trên mọi router dọc đường, kiểm tra cả gateway của máy đích</td></tr>
<tr><td>"Destination host unreachable" từ router</td><td>Không có route đến mạng đích</td><td><code>show ip route &lt;đích&gt;</code>; thêm route hoặc default route</td></tr>
<tr><td>Gói bị lặp, TTL exceeded</td><td>Routing loop do hai tuyến tĩnh trỏ ngược nhau</td><td><code>traceroute</code> thấy hai router lặp lại luân phiên</td></tr>
<tr><td>OSPF không lên láng giềng</td><td>Sai area, sai subnet/mask, hello/dead không khớp, ACL chặn protocol 89</td><td><code>show ip ospf neighbor</code>, <code>show ip ospf interface</code></td></tr>
<tr><td>Đi sai đường</td><td>Route dài hơn nhưng AD thấp hơn, hoặc prefix cụ thể hơn đang tồn tại</td><td>So sánh AD, kiểm tra longest prefix match</td></tr></table>
<h4>Lệnh hữu ích</h4>
<pre class="code">ping 192.168.3.10
traceroute 192.168.3.10      (Windows: tracert)
show ip route
show ip route 192.168.3.10   # route nào được chọn cho đích này
show ip protocols
show ip ospf neighbor</pre>
<p><b>Traceroute hoạt động thế nào:</b> gửi gói với TTL = 1 (router đầu tiên trả ICMP Time Exceeded → biết hop 1), rồi TTL = 2, 3… cho đến khi tới đích; nhờ đó liệt kê được từng router trên đường đi.</p>

<div class="summary-box"><h4>Tóm tắt bài học</h4>
<ul><li>Routing xây bảng (control plane); forwarding chuyển từng gói (data plane).</li><li>Chọn route: <b>longest prefix match</b> → AD thấp nhất → metric thấp nhất.</li><li>Mỗi lần qua router, TTL giảm 1; TTL = 0 thì gói bị hủy.</li><li>Static: đơn giản, hợp mạng nhỏ/stub; cần cấu hình cả hai chiều; default route 0.0.0.0/0; floating static làm dự phòng.</li><li>Distance-vector (RIP): trao đổi bảng với láng giềng, hop count ≤ 15, có split horizon, poisoning, hold-down.</li><li>Link-state (OSPF): flood LSA, mọi router có cùng LSDB, chạy Dijkstra; area 0 là backbone; DR/BDR trên mạng đa truy cập.</li><li>BGP: path-vector giữa các AS, chạy trên TCP 179, quyết định theo chính sách.</li><li>Gỡ lỗi: ping, traceroute, show ip route, kiểm tra cả chiều đi và về.</li></ul></div>

<h3>14. Câu hỏi ôn tập</h3>
<details class="qa"><summary>1. Bảng có 192.168.0.0/16 qua R-A và 192.168.10.0/24 qua R-B. Gói đến 192.168.10.5 đi đâu? Gói đến 192.168.20.5?</summary><p>192.168.10.5 khớp cả hai nhưng /24 dài hơn → đi qua <b>R-B</b>. 192.168.20.5 chỉ khớp /16 → đi qua <b>R-A</b>.</p></details>
<details class="qa"><summary>2. Router học 172.20.0.0/16 từ RIP (metric 2) và OSPF (cost 20). Route nào được đưa vào bảng?</summary><p><b>OSPF</b>, vì AD 110 &lt; 120 của RIP. Metric không so sánh được giữa hai giao thức khác nhau.</p></details>
<details class="qa"><summary>3. Tại sao RIP giới hạn tối đa 15 hop?</summary><p>Để giải quyết bài toán "đếm đến vô cùng": hop 16 được coi là vô cực (unreachable), giúp vòng lặp sớm bị chặn; hệ quả là RIP chỉ phù hợp mạng nhỏ.</p></details>
<details class="qa"><summary>4. Trong OSPF, vì sao cần bầu chọn DR/BDR?</summary><p>Trên mạng đa truy cập có n router, nếu tất cả tạo quan hệ Full với nhau cần n(n−1)/2 quan hệ. Với DR/BDR, các router chỉ trao đổi LSA với DR/BDR, giảm mạnh lưu lượng và độ phức tạp.</p></details>
<details class="qa"><summary>5. Viết tuyến tĩnh dự phòng (floating) qua 172.16.0.1 cho mạng đang học default route bằng OSPF.</summary><p><code>ip route 0.0.0.0 0.0.0.0 172.16.0.1 200</code> — AD 200 lớn hơn 110 của OSPF nên chỉ dùng khi tuyến OSPF biến mất.</p></details>
<details class="qa"><summary>6. Chạy Dijkstra từ B trên mạng ở mục 9. Đường tới E là gì?</summary><p>B→D = 5, D→E = 2 nên B→E = 7 qua B-D-E; so với B-C-E = 1 + 10 = 11 thì <b>B-D-E (cost 7)</b> ngắn hơn.</p></details>
`},
{id:'l4',title:'TCP vs UDP — Tầng Giao vận',chapter:'Chương 4',duration:70,summary:'Cổng và socket, cấu trúc header UDP/TCP, bắt tay 3 bước và đóng kết nối, số thứ tự/ACK, truyền lại, kiểm soát lưu lượng, kiểm soát tắc nghẽn, BDP, trạng thái TCP và cách chọn giao thức cho từng ứng dụng.',createdAt:now-20*DAY,content:`
<div class="lesson-intro"><b>Mục tiêu bài học.</b> Bạn sẽ giải thích vai trò của tầng giao vận; đọc được header TCP/UDP; mô tả bắt tay 3 bước và đóng kết nối với số SEQ/ACK cụ thể; hiểu cơ chế tin cậy, kiểm soát lưu lượng và tắc nghẽn của TCP; tính được BDP và giới hạn thông lượng theo cửa sổ; và chọn đúng giao thức cho từng ứng dụng.</div>

<h3>1. Vai trò của tầng giao vận</h3>
<p>Tầng mạng (IP) chỉ đưa gói đến đúng <i>máy</i> theo kiểu "cố gắng hết sức" (best effort) — có thể mất, trùng, sai thứ tự. Tầng giao vận làm hai việc chính:</p>
<ul><li><b>Ghép kênh / tách kênh (multiplexing / demultiplexing):</b> một máy chạy nhiều ứng dụng cùng lúc; nhờ <b>số cổng</b>, dữ liệu đến máy được chuyển đúng tiến trình.</li><li><b>Cung cấp mức độ tin cậy mong muốn:</b> từ "không đảm bảo gì" (UDP) đến "tin cậy, đúng thứ tự, kiểm soát lưu lượng và tắc nghẽn" (TCP).</li></ul>
<p>Tầng giao vận chỉ chạy ở <b>hai máy đầu cuối</b>; router ở giữa không xử lý TCP/UDP (trừ firewall/NAT/load balancer).</p>

<h3>2. Số cổng (port) và socket</h3>
<p>Số cổng là số 16 bit (0–65535).</p>
<table><tr><th>Dải</th><th>Tên</th><th>Mô tả</th></tr>
<tr><td>0 – 1023</td><td>Well-known (hệ thống)</td><td>Dịch vụ chuẩn, cần quyền cao để lắng nghe</td></tr>
<tr><td>1024 – 49151</td><td>Registered</td><td>Ứng dụng đăng ký (MySQL 3306, PostgreSQL 5432, RDP 3389)</td></tr>
<tr><td>49152 – 65535</td><td>Dynamic / ephemeral</td><td>Cổng tạm thời hệ điều hành cấp cho client khi kết nối ra ngoài</td></tr></table>
<table><tr><th>Cổng</th><th>Dịch vụ</th><th>Giao thức vận chuyển</th></tr>
<tr><td>20, 21</td><td>FTP (dữ liệu, điều khiển)</td><td>TCP</td></tr>
<tr><td>22</td><td>SSH</td><td>TCP</td></tr>
<tr><td>23</td><td>Telnet</td><td>TCP</td></tr>
<tr><td>25</td><td>SMTP (gửi mail giữa server)</td><td>TCP</td></tr>
<tr><td>53</td><td>DNS</td><td>UDP (chính) và TCP</td></tr>
<tr><td>67 / 68</td><td>DHCP server / client</td><td>UDP</td></tr>
<tr><td>80</td><td>HTTP</td><td>TCP</td></tr>
<tr><td>110, 143</td><td>POP3, IMAP</td><td>TCP</td></tr>
<tr><td>123</td><td>NTP</td><td>UDP</td></tr>
<tr><td>161</td><td>SNMP</td><td>UDP</td></tr>
<tr><td>443</td><td>HTTPS (HTTP/3 dùng UDP 443)</td><td>TCP (và UDP cho QUIC)</td></tr></table>
<h4>Socket</h4>
<p>Một kết nối TCP được định danh duy nhất bởi bộ <b>5 thông tin (5-tuple)</b>: <code>giao thức, IP nguồn, cổng nguồn, IP đích, cổng đích</code>. Ví dụ hai tab trình duyệt cùng truy cập một web server dùng chung IP và cổng đích 443 nhưng khác <b>cổng nguồn</b> (52114 và 52115) nên là hai kết nối khác nhau. Server không cần cổng khác nhau cho từng client.</p>

<h3>3. UDP — User Datagram Protocol</h3>
<p>UDP là giao thức <b>không kết nối, không bảo đảm</b>: gửi là xong, không bắt tay, không xác nhận, không truyền lại, không sắp xếp. Ưu điểm là đơn giản, overhead thấp và <b>trễ nhỏ</b>.</p>
<h4>Header UDP — chỉ 8 byte</h4>
<table><tr><th>Trường</th><th>Kích thước</th><th>Ý nghĩa</th></tr>
<tr><td>Source Port</td><td>16 bit</td><td>Cổng nguồn (có thể = 0 nếu không cần trả lời)</td></tr>
<tr><td>Destination Port</td><td>16 bit</td><td>Cổng đích</td></tr>
<tr><td>Length</td><td>16 bit</td><td>Tổng độ dài header + dữ liệu</td></tr>
<tr><td>Checksum</td><td>16 bit</td><td>Kiểm tra lỗi (tùy chọn trong IPv4, bắt buộc trong IPv6)</td></tr></table>
<h4>Khi nào dùng UDP?</h4>
<ul><li><b>Truy vấn ngắn, một lượt:</b> DNS, NTP, DHCP — hỏi/đáp trong một gói, bắt tay TCP sẽ lãng phí.</li><li><b>Thời gian thực:</b> VoIP, họp video, game online, phát trực tiếp — gói đến trễ không còn giá trị; mất vài gói còn tốt hơn chờ truyền lại.</li><li><b>Quảng bá/multicast:</b> chỉ UDP mới gửi được đến nhiều máy cùng lúc.</li><li><b>Giao thức tự xử lý độ tin cậy trên nền UDP:</b> <b>QUIC</b> (nền tảng của HTTP/3) tự làm ACK, truyền lại, kiểm soát tắc nghẽn trên UDP.</li></ul>

<h3>4. TCP — Transmission Control Protocol</h3>
<p>TCP cung cấp một <b>dòng byte tin cậy, đúng thứ tự, song công</b> giữa hai tiến trình: dữ liệu không mất, không trùng, không sai thứ tự; có kiểm soát lưu lượng và tắc nghẽn.</p>
<h4>4.1. Header TCP (tối thiểu 20 byte, tối đa 60 byte)</h4>
<table><tr><th>Trường</th><th>Kích thước</th><th>Ý nghĩa</th></tr>
<tr><td>Source / Destination Port</td><td>16 + 16 bit</td><td>Cổng nguồn / đích</td></tr>
<tr><td>Sequence Number</td><td>32 bit</td><td>Số thứ tự của <b>byte đầu tiên</b> trong phần dữ liệu của segment</td></tr>
<tr><td>Acknowledgment Number</td><td>32 bit</td><td>Số thứ tự byte tiếp theo mà bên gửi ACK <b>mong nhận</b> (xác nhận tích lũy)</td></tr>
<tr><td>Data Offset (header length)</td><td>4 bit</td><td>Độ dài header tính theo từ 32 bit (5–15)</td></tr>
<tr><td>Flags</td><td>9 bit</td><td>NS, CWR, ECE, URG, ACK, PSH, RST, SYN, FIN</td></tr>
<tr><td>Window Size</td><td>16 bit</td><td>Kích thước cửa sổ nhận: số byte bên gửi header này còn sẵn sàng nhận</td></tr>
<tr><td>Checksum</td><td>16 bit</td><td>Kiểm tra lỗi header + dữ liệu</td></tr>
<tr><td>Urgent Pointer</td><td>16 bit</td><td>Dùng với cờ URG (hiếm)</td></tr>
<tr><td>Options</td><td>0–40 byte</td><td>MSS, Window Scale, SACK Permitted, Timestamps…</td></tr></table>
<h4>Ý nghĩa các cờ chính</h4>
<table><tr><th>Cờ</th><th>Tác dụng</th></tr>
<tr><td>SYN</td><td>Yêu cầu thiết lập kết nối, đồng bộ số thứ tự khởi đầu (ISN)</td></tr>
<tr><td>ACK</td><td>Trường Acknowledgment Number hợp lệ; gần như mọi segment sau SYN đầu tiên đều bật ACK</td></tr>
<tr><td>FIN</td><td>Bên gửi không còn dữ liệu, xin đóng chiều của mình</td></tr>
<tr><td>RST</td><td>Hủy kết nối đột ngột (ví dụ kết nối vào cổng không có dịch vụ lắng nghe)</td></tr>
<tr><td>PSH</td><td>Yêu cầu chuyển dữ liệu lên ứng dụng ngay, không chờ đầy bộ đệm</td></tr></table>

<h4>4.2. Bắt tay 3 bước (three-way handshake)</h4>
<p>Mục đích: hai bên xác nhận cùng sẵn sàng, trao đổi <b>số thứ tự khởi đầu (ISN)</b> và các tùy chọn (MSS, window scale…). Ví dụ với ISN client = 1000, ISN server = 5000:</p>
<table><tr><th>Bước</th><th>Hướng</th><th>Cờ</th><th>SEQ</th><th>ACK</th><th>Ý nghĩa</th></tr>
<tr><td>1</td><td>Client → Server</td><td>SYN</td><td>1000</td><td>—</td><td>"Tôi muốn kết nối, ISN của tôi là 1000"</td></tr>
<tr><td>2</td><td>Server → Client</td><td>SYN, ACK</td><td>5000</td><td>1001</td><td>"Tôi đồng ý, ISN của tôi là 5000; đã nhận SYN của bạn, mong byte 1001 tiếp theo"</td></tr>
<tr><td>3</td><td>Client → Server</td><td>ACK</td><td>1001</td><td>5001</td><td>"Đã nhận SYN của bạn" — kết nối <b>ESTABLISHED</b></td></tr></table>
<div class="note">Cờ SYN và FIN "tiêu tốn" 1 số thứ tự dù không mang dữ liệu, nên ACK = ISN + 1. Bước 3 có thể kèm luôn dữ liệu đầu tiên.</div>
<p><b>Truyền dữ liệu:</b> client gửi 100 byte với SEQ = 1001 → server trả ACK = 1101 (mong byte 1101 tiếp theo). Server gửi 300 byte với SEQ = 5001 → client trả ACK = 5301.</p>

<h4>4.3. Đóng kết nối (4 bước) và các trạng thái</h4>
<p>TCP đóng từng chiều độc lập (half-close):</p>
<ol><li>A gửi <b>FIN</b> (A hết dữ liệu) — A chuyển sang FIN_WAIT_1.</li><li>B trả <b>ACK</b> — B vào CLOSE_WAIT; A vào FIN_WAIT_2. B vẫn có thể gửi tiếp dữ liệu.</li><li>Khi B xong, B gửi <b>FIN</b> — B vào LAST_ACK.</li><li>A trả <b>ACK</b> — A vào <b>TIME_WAIT</b> (chờ 2×MSL, thường 60–120 giây) rồi mới CLOSED; B đóng ngay.</li></ol>
<p>Hai bước giữa có thể gộp thành một (FIN+ACK) nên trong thực tế đôi khi chỉ thấy 3 gói. <b>TIME_WAIT</b> bảo đảm ACK cuối không bị mất và các gói trễ của kết nối cũ không lẫn sang kết nối mới.</p>
<table><tr><th>Trạng thái</th><th>Ý nghĩa</th></tr>
<tr><td>LISTEN</td><td>Server chờ yêu cầu kết nối</td></tr>
<tr><td>SYN_SENT / SYN_RECEIVED</td><td>Client đã gửi SYN / server đã nhận SYN và trả SYN-ACK</td></tr>
<tr><td>ESTABLISHED</td><td>Kết nối đã thiết lập, đang truyền dữ liệu</td></tr>
<tr><td>FIN_WAIT_1 / FIN_WAIT_2</td><td>Đã gửi FIN / đã được ACK, chờ FIN của đầu kia</td></tr>
<tr><td>CLOSE_WAIT</td><td>Đã nhận FIN, chờ ứng dụng đóng — nhiều CLOSE_WAIT kéo dài thường là lỗi ứng dụng không đóng socket</td></tr>
<tr><td>LAST_ACK, TIME_WAIT, CLOSED</td><td>Các bước cuối của đóng kết nối</td></tr></table>
<p>Xem các kết nối hiện có: <code>netstat -ano</code> (Windows), <code>ss -tan</code> (Linux).</p>

<h3>5. Cơ chế truyền tin cậy</h3>
<ul><li><b>Đánh số thứ tự và ACK tích lũy:</b> ACK = n nghĩa là "đã nhận đủ mọi byte đến n−1".</li><li><b>Bộ đếm thời gian truyền lại (RTO):</b> TCP ước lượng RTT liên tục (trung bình có trọng số) rồi đặt RTO lớn hơn RTT một chút. Nếu hết RTO mà chưa có ACK, segment được gửi lại, RTO tăng gấp đôi (exponential backoff).</li><li><b>Fast retransmit:</b> nhận <b>3 ACK trùng lặp</b> (duplicate ACK) cho cùng một số nghĩa là segment kế tiếp bị mất nhưng các segment sau vẫn đến → gửi lại ngay, không chờ hết RTO.</li><li><b>SACK (Selective ACK):</b> bên nhận báo chính xác các khoảng byte đã nhận, bên gửi chỉ truyền lại phần thiếu.</li><li><b>Sắp xếp lại và loại trùng:</b> dựa trên SEQ, bên nhận đưa dữ liệu lên ứng dụng đúng thứ tự.</li><li><b>Checksum:</b> phát hiện bit lỗi; segment lỗi bị bỏ, coi như mất.</li></ul>
<h4>Ví dụ mất gói</h4>
<p>Client gửi 3 segment: S1 (SEQ 1–1000), S2 (1001–2000), S3 (2001–3000). S2 bị mất. Server nhận S1 → ACK 1001; nhận S3 (trước S2) → vẫn ACK 1001 (duplicate); nhận thêm các segment sau → thêm dup ACK. Sau 3 dup ACK client gửi lại S2; server nhận đủ → ACK 3001 (hoặc xa hơn).</p>

<h3>6. Kiểm soát lưu lượng (flow control)</h3>
<p>Ngăn bên gửi làm <b>tràn bộ đệm của bên nhận</b>. Bên nhận thông báo <b>rwnd</b> (receive window) trong mỗi segment; bên gửi không được có quá rwnd byte "đang bay" chưa ACK. Đây là cơ chế <b>cửa sổ trượt (sliding window)</b>: cửa sổ dịch sang phải khi có ACK mới.</p>
<ul><li>Nếu rwnd = 0, bên gửi dừng và định kỳ thăm dò (zero-window probe).</li><li>Trường Window chỉ có 16 bit (tối đa 65.535 byte) nên TCP dùng tùy chọn <b>Window Scale</b> để mở rộng tới ~1 GB cho đường truyền nhanh.</li></ul>
<h4>Giới hạn thông lượng theo cửa sổ</h4>
<p>Thông lượng tối đa ≈ <b>kích thước cửa sổ / RTT</b>. Ví dụ cửa sổ 65.535 byte, RTT = 40 ms: 65.535 × 8 / 0,04 ≈ <b>13,1 Mbps</b> — dù đường truyền là 1 Gbps. Đây là lý do cần window scaling.</p>
<h4>Bandwidth-Delay Product (BDP)</h4>
<p><b>BDP = băng thông × RTT</b> — lượng dữ liệu "đang nằm trên đường" khi đường truyền được lấp đầy. Để dùng hết băng thông, cửa sổ phải ≥ BDP.</p>
<div class="note"><b>Ví dụ:</b> Liên kết 100 Mbps, RTT 40 ms: BDP = 100.000.000 × 0,04 = 4.000.000 bit = <b>500.000 byte ≈ 488 KiB</b>. Cửa sổ chỉ 64 KiB sẽ chỉ khai thác khoảng 13% đường truyền.</div>

<h3>7. Kiểm soát tắc nghẽn (congestion control)</h3>
<p>Khác với flow control (bảo vệ <i>bên nhận</i>), congestion control bảo vệ <b>mạng</b>. Bên gửi duy trì thêm một cửa sổ <b>cwnd</b> (congestion window); lượng dữ liệu được gửi đi chưa ACK ≤ <b>min(cwnd, rwnd)</b>. Tín hiệu tắc nghẽn: mất gói (timeout hoặc dup ACK) hoặc tăng RTT, hoặc cờ ECN.</p>
<table><tr><th>Giai đoạn</th><th>Hành vi</th></tr>
<tr><td><b>Slow start</b></td><td>Bắt đầu cwnd nhỏ (ví dụ 10 MSS ở các hệ điều hành hiện đại), <b>tăng gấp đôi mỗi RTT</b> (mỗi ACK tăng 1 MSS) cho đến khi chạm <b>ssthresh</b> hoặc mất gói</td></tr>
<tr><td><b>Congestion avoidance</b></td><td>Từ ssthresh, tăng <b>tuyến tính</b> ~1 MSS mỗi RTT (additive increase)</td></tr>
<tr><td><b>Khi mất gói</b></td><td>Timeout: ssthresh = cwnd/2, cwnd về mức nhỏ, quay lại slow start. 3 dup ACK (Reno): ssthresh = cwnd/2, cwnd = ssthresh, tiếp tục tránh nghẽn (<b>fast recovery</b>) — nguyên lý <b>AIMD</b> (tăng cộng, giảm nhân)</td></tr></table>
<p><b>Ví dụ slow start (MSS = 1 đơn vị, cwnd khởi đầu = 1):</b> RTT 1: gửi 1; RTT 2: gửi 2; RTT 3: gửi 4; RTT 4: gửi 8… Nếu ssthresh = 8, sau cwnd = 8 chuyển sang tăng 1 mỗi RTT: 9, 10, 11…</p>
<h4>Các biến thể</h4>
<ul><li><b>Tahoe, Reno, NewReno:</b> thế hệ cổ điển dựa trên mất gói.</li><li><b>CUBIC:</b> mặc định trên Linux (và nhiều hệ điều hành khác), cwnd tăng theo hàm bậc ba — hiệu quả trên đường băng thông cao, trễ lớn.</li><li><b>BBR (Google):</b> mô hình hóa băng thông nút cổ chai và RTT nhỏ nhất thay vì chờ mất gói.</li></ul>

<h3>8. So sánh TCP và UDP</h3>
<table><tr><th>Tiêu chí</th><th>TCP</th><th>UDP</th></tr>
<tr><td>Kiểu kết nối</td><td>Hướng kết nối (3-way handshake)</td><td>Không kết nối</td></tr>
<tr><td>Độ tin cậy</td><td>Có: ACK, truyền lại, đúng thứ tự</td><td>Không</td></tr>
<tr><td>Đơn vị dữ liệu</td><td>Dòng byte (không có ranh giới thông điệp)</td><td>Datagram (giữ nguyên ranh giới từng gói)</td></tr>
<tr><td>Kiểm soát lưu lượng / tắc nghẽn</td><td>Có</td><td>Không (ứng dụng tự xử lý)</td></tr>
<tr><td>Header</td><td>20–60 byte</td><td>8 byte</td></tr>
<tr><td>Tốc độ / trễ</td><td>Chậm hơn, có độ trễ thiết lập và chờ truyền lại</td><td>Nhanh, trễ thấp</td></tr>
<tr><td>Broadcast / multicast</td><td>Không</td><td>Có</td></tr>
<tr><td>Ví dụ</td><td>HTTP/1.1, HTTP/2, HTTPS, SSH, SMTP, FTP</td><td>DNS, DHCP, NTP, VoIP, game, QUIC/HTTP/3</td></tr></table>
<h4>Chọn giao thức cho từng ứng dụng</h4>
<table><tr><th>Ứng dụng</th><th>Lựa chọn</th><th>Lý do</th></tr>
<tr><td>Tải file, chuyển ngân hàng, gửi email</td><td>TCP</td><td>Cần đủ và đúng từng byte</td></tr>
<tr><td>Duyệt web</td><td>TCP (HTTP/1.1, 2) hoặc QUIC/UDP (HTTP/3)</td><td>Cần tin cậy; HTTP/3 giảm trễ bắt tay</td></tr>
<tr><td>Gọi video, VoIP</td><td>UDP (RTP)</td><td>Trễ và jitter quan trọng hơn vài gói mất</td></tr>
<tr><td>Game bắn súng trực tuyến</td><td>UDP</td><td>Trạng thái mới liên tục thay thế trạng thái cũ</td></tr>
<tr><td>Tra cứu DNS thông thường</td><td>UDP</td><td>Một gói hỏi, một gói đáp; chuyển TCP khi gói trả lời quá lớn</td></tr>
<tr><td>Xem phim theo yêu cầu (VOD)</td><td>Thường TCP (HLS/DASH qua HTTP), hoặc QUIC</td><td>Có bộ đệm nên chịu được trễ truyền lại</td></tr></table>

<h3>9. Một số vấn đề thực tế</h3>
<ul><li><b>SYN flood:</b> kẻ tấn công gửi hàng loạt SYN với IP giả, server giữ nhiều kết nối nửa mở (SYN_RECEIVED) đến cạn tài nguyên. Phòng chống: <b>SYN cookies</b>, giới hạn tốc độ, firewall.</li><li><b>Kết nối bị RST khi vào cổng đóng:</b> máy đích trả RST nên client báo ngay "Connection refused"; nếu firewall <i>DROP</i> thì client chờ rồi "timeout" — hai triệu chứng khác nhau giúp phân biệt cổng đóng và bị chặn.</li><li><b>Nagle và delayed ACK:</b> gom dữ liệu nhỏ để giảm số gói, nhưng có thể làm tăng trễ cho ứng dụng tương tác (đặt <code>TCP_NODELAY</code>).</li><li><b>NAT và UDP:</b> vì UDP không có kết nối, NAT dùng bộ đếm thời gian để "nhớ" ánh xạ; ứng dụng thời gian thực dùng keepalive/STUN/ICE.</li><li><b>Phân mảnh và MSS:</b> TCP tự thương lượng MSS để tránh phân mảnh IP; UDP lớn hơn MTU sẽ bị phân mảnh ở tầng IP và nếu mất một mảnh thì mất cả datagram.</li></ul>
<h4>Quan sát bằng công cụ</h4>
<pre class="code"># Kiểm tra cổng TCP có mở không
nc -vz example.com 443
# Liệt kê cổng đang lắng nghe (Linux)
ss -tuln
# Wireshark - lọc nhanh
tcp.flags.syn == 1 &amp;&amp; tcp.flags.ack == 0     # các SYN đầu tiên
tcp.analysis.retransmission                   # gói truyền lại
udp.port == 53                                # truy vấn DNS</pre>

<div class="summary-box"><h4>Tóm tắt bài học</h4>
<ul><li>Tầng giao vận cung cấp truyền thông giữa các <b>tiến trình</b> nhờ số cổng; kết nối được xác định bởi 5-tuple.</li><li>UDP: không kết nối, header 8 byte, nhanh, không đảm bảo — hợp với truy vấn ngắn và thời gian thực.</li><li>TCP: hướng kết nối, tin cậy, đúng thứ tự; handshake SYN → SYN-ACK → ACK; đóng bằng FIN/ACK; có TIME_WAIT.</li><li>Tin cậy nhờ SEQ/ACK, RTO, fast retransmit (3 dup ACK), SACK.</li><li>Flow control dùng rwnd; congestion control dùng cwnd (slow start → congestion avoidance, AIMD).</li><li>Thông lượng tối đa ≈ cửa sổ / RTT; BDP = băng thông × RTT.</li><li>Chọn giao thức theo nhu cầu: cần đúng → TCP; cần nhanh/thời gian thực → UDP (hoặc QUIC).</li></ul></div>

<h3>10. Câu hỏi ôn tập</h3>
<details class="qa"><summary>1. Client có ISN = 2000 gửi SYN. Server có ISN = 7000. Điền SEQ/ACK của hai segment tiếp theo.</summary><p>SYN-ACK từ server: SEQ = 7000, ACK = 2001. ACK từ client: SEQ = 2001, ACK = 7001.</p></details>
<details class="qa"><summary>2. Server nhận segment SEQ = 3001 mang 500 byte dữ liệu đúng thứ tự. ACK trả về bằng bao nhiêu?</summary><p>3001 + 500 = <b>3501</b> — số thứ tự của byte tiếp theo mong nhận.</p></details>
<details class="qa"><summary>3. Cửa sổ 128 KiB (131.072 byte), RTT 100 ms. Thông lượng tối đa?</summary><p>131.072 × 8 / 0,1 = 10.485.760 bit/s ≈ <b>10,5 Mbps</b>.</p></details>
<details class="qa"><summary>4. Vì sao DNS dùng UDP mặc định nhưng đôi khi chuyển sang TCP?</summary><p>Truy vấn/đáp thông thường nhỏ, một lượt nên UDP đỡ tốn bắt tay. Khi đáp vượt giới hạn kích thước (bị cắt – cờ TC) hoặc khi chuyển zone (AXFR) cần độ tin cậy, DNS dùng TCP.</p></details>
<details class="qa"><summary>5. Phân biệt flow control và congestion control.</summary><p>Flow control (rwnd) bảo vệ <b>bên nhận</b> khỏi quá tải bộ đệm; congestion control (cwnd) bảo vệ <b>mạng</b> khỏi bị bên gửi làm tắc nghẽn. Lượng được phép gửi = min(cwnd, rwnd).</p></details>
<details class="qa"><summary>6. Đang ở slow start với cwnd = 4 MSS, ssthresh = 16 MSS, không mất gói. Sau 3 RTT cwnd bằng bao nhiêu?</summary><p>4 → 8 → 16 → đạt ssthresh = 16 sau 2 RTT; RTT thứ 3 chuyển sang tăng tuyến tính nên khoảng <b>17 MSS</b>.</p></details>
`},
{id:'l5',title:'DNS & HTTP — Tầng Ứng dụng',chapter:'Chương 5',duration:80,summary:'Hệ thống tên miền DNS (phân cấp, phân giải, bản ghi, bộ nhớ đệm, bảo mật), giao thức HTTP (request/response, method, mã trạng thái, header, cookie, cache), HTTP/1.1–2–3, HTTPS/TLS và hành trình đầy đủ của một URL.',createdAt:now-15*DAY,content:`
<div class="lesson-intro"><b>Mục tiêu bài học.</b> Bạn sẽ giải thích cách DNS tổ chức và phân giải tên miền; đọc/viết các bản ghi DNS thông dụng; mô tả cấu trúc một HTTP request/response; phân biệt method và mã trạng thái; hiểu cookie, cache, sự khác nhau giữa HTTP/1.1, 2, 3; nắm cơ chế HTTPS/TLS; và kể được toàn bộ quá trình từ lúc gõ URL đến khi trang hiển thị.</div>

<h3>1. Tầng ứng dụng và mô hình client–server</h3>
<p>Tầng ứng dụng chứa các <b>giao thức</b> mà ứng dụng dùng để trao đổi thông điệp. Phần lớn dịch vụ theo mô hình <b>client–server</b>: server luôn chạy, có địa chỉ cố định và lắng nghe ở một cổng; client chủ động gửi yêu cầu. Một số ứng dụng theo mô hình <b>ngang hàng (peer-to-peer)</b> như BitTorrent.</p>
<table><tr><th>Giao thức</th><th>Chức năng</th><th>Cổng</th><th>Vận chuyển</th></tr>
<tr><td>HTTP / HTTPS</td><td>Truy cập web, API</td><td>80 / 443</td><td>TCP (HTTP/3: UDP/QUIC)</td></tr>
<tr><td>DNS</td><td>Phân giải tên miền</td><td>53 (DoT: 853)</td><td>UDP, TCP</td></tr>
<tr><td>SMTP</td><td>Gửi thư giữa các máy chủ mail</td><td>25, 587 (submission)</td><td>TCP</td></tr>
<tr><td>POP3 / IMAP</td><td>Tải / đồng bộ thư về máy</td><td>110 / 143 (SSL: 995 / 993)</td><td>TCP</td></tr>
<tr><td>FTP</td><td>Truyền tệp</td><td>21 (điều khiển), 20 (dữ liệu)</td><td>TCP</td></tr>
<tr><td>SSH</td><td>Đăng nhập từ xa an toàn</td><td>22</td><td>TCP</td></tr>
<tr><td>DHCP</td><td>Cấp địa chỉ IP tự động</td><td>67 / 68</td><td>UDP</td></tr></table>

<h3>2. DNS — Domain Name System</h3>
<p>Con người nhớ tên (<code>www.netwiz.edu.vn</code>), máy móc dùng địa chỉ IP. DNS là <b>cơ sở dữ liệu phân tán, phân cấp</b> ánh xạ giữa hai thứ đó (và nhiều thông tin khác). Nếu không có DNS, mỗi máy phải giữ một tệp hosts khổng lồ — điều không thể mở rộng.</p>
<h4>2.1. Không gian tên phân cấp</h4>
<p>Tên miền đọc từ phải sang trái, từ tổng quát đến cụ thể, mỗi cấp cách nhau bằng dấu chấm. Ví dụ <code>www.netwiz.edu.vn.</code> (dấu chấm cuối là <b>root</b>):</p>
<table><tr><th>Cấp</th><th>Thành phần</th><th>Giải thích</th></tr>
<tr><td>Root</td><td>.</td><td>Gốc của cây DNS</td></tr>
<tr><td>TLD (Top-Level Domain)</td><td>vn</td><td>Tên miền cấp cao nhất: ccTLD (vn, jp), gTLD (com, org, net)</td></tr>
<tr><td>SLD (Second-level)</td><td>edu.vn, netwiz.edu.vn</td><td>Tên miền con của TLD (edu.vn là miền giáo dục)</td></tr>
<tr><td>Subdomain / host</td><td>www</td><td>Tên máy hoặc dịch vụ</td></tr></table>
<p><b>FQDN</b> (Fully Qualified Domain Name) là tên đầy đủ từ host đến root. Mỗi nhãn (label) dài tối đa 63 ký tự, toàn bộ tên tối đa 253 ký tự; không phân biệt hoa thường.</p>
<h4>2.2. Các loại máy chủ DNS</h4>
<table><tr><th>Loại</th><th>Vai trò</th></tr>
<tr><td><b>Recursive resolver</b></td><td>Máy chủ thay mặt client đi hỏi các máy chủ khác cho đến khi có đáp án, và <b>lưu đệm</b>. Do ISP, công ty hoặc dịch vụ công cộng (ví dụ 8.8.8.8, 1.1.1.1) cung cấp</td></tr>
<tr><td><b>Root server</b></td><td>Biết máy chủ nào quản lý từng TLD. Có 13 địa chỉ root (a–m.root-servers.net) nhưng thực tế là hàng trăm máy đặt khắp thế giới nhờ <i>anycast</i></td></tr>
<tr><td><b>TLD server</b></td><td>Biết máy chủ có thẩm quyền của từng tên miền thuộc TLD (ví dụ máy chủ .vn)</td></tr>
<tr><td><b>Authoritative server</b></td><td>Lưu bản ghi chính thức của một tên miền; trả lời với tư cách "nguồn gốc"</td></tr></table>

<h4>2.3. Quá trình phân giải tên miền</h4>
<p>Giả sử máy bạn truy cập <code>www.example.com</code> lần đầu và resolver chưa có dữ liệu đệm:</p>
<ol><li><b>Kiểm tra cục bộ:</b> trình duyệt xem cache của nó; hệ điều hành xem cache DNS và tệp <code>hosts</code>.</li><li><b>Hỏi recursive resolver</b> (địa chỉ được cấp qua DHCP): "www.example.com có IP gì?" (truy vấn đệ quy).</li><li>Resolver hỏi <b>root server</b> → trả lời: "Tôi không biết, hãy hỏi các máy chủ của <i>.com</i>" (referral kèm địa chỉ).</li><li>Resolver hỏi <b>TLD .com</b> → "Hãy hỏi authoritative server của example.com (ns1.example.com…)".</li><li>Resolver hỏi <b>authoritative server</b> → trả bản ghi <code>A 93.184.216.34</code> kèm TTL.</li><li>Resolver <b>lưu đệm</b> kết quả theo TTL và trả về cho client; client lưu đệm rồi bắt đầu kết nối đến IP đó.</li></ol>
<p>Truy vấn từ client đến resolver là <b>đệ quy</b> (resolver phải trả về đáp án cuối cùng hoặc lỗi); truy vấn từ resolver đến các server còn lại là <b>lặp (iterative)</b> (mỗi server trả lời hoặc chỉ sang server khác).</p>
<div class="tip"><b>Nhờ bộ nhớ đệm</b>, phần lớn truy vấn không bao giờ chạm tới root hay TLD — đó là lý do DNS chịu được lượng truy vấn khổng lồ. Mục đệm sống trong <b>TTL</b> giây; kết quả "không tồn tại" (NXDOMAIN) cũng được đệm (negative caching).</div>

<h4>2.4. Các loại bản ghi tài nguyên (Resource Record)</h4>
<table><tr><th>Loại</th><th>Ý nghĩa</th><th>Ví dụ</th></tr>
<tr><td>A</td><td>Tên → địa chỉ IPv4</td><td><code>www  IN A  203.0.113.10</code></td></tr>
<tr><td>AAAA</td><td>Tên → địa chỉ IPv6</td><td><code>www  IN AAAA  2001:db8::10</code></td></tr>
<tr><td>CNAME</td><td>Bí danh trỏ về tên khác (không dùng ở gốc miền)</td><td><code>blog  IN CNAME  www.netwiz.edu.vn.</code></td></tr>
<tr><td>MX</td><td>Máy chủ nhận mail, kèm độ ưu tiên (số nhỏ ưu tiên hơn)</td><td><code>@  IN MX  10  mail.netwiz.edu.vn.</code></td></tr>
<tr><td>NS</td><td>Máy chủ DNS có thẩm quyền của miền</td><td><code>@  IN NS  ns1.netwiz.edu.vn.</code></td></tr>
<tr><td>TXT</td><td>Văn bản tùy ý — dùng cho SPF, DKIM, DMARC, xác minh sở hữu miền</td><td><code>@  IN TXT  "v=spf1 include:_spf.example.com ~all"</code></td></tr>
<tr><td>PTR</td><td>IP → tên (phân giải ngược)</td><td><code>10.113.0.203.in-addr.arpa. PTR www.netwiz.edu.vn.</code></td></tr>
<tr><td>SOA</td><td>Thông tin quản trị của vùng: máy chủ chính, email quản trị, số serial, thời gian làm tươi</td><td>—</td></tr>
<tr><td>SRV, CAA</td><td>Định vị dịch vụ (cổng + host); giới hạn CA được cấp chứng chỉ</td><td>—</td></tr></table>
<h4>Ví dụ một tệp vùng (zone file) rút gọn</h4>
<pre class="code">$TTL 3600
@     IN SOA ns1.netwiz.edu.vn. admin.netwiz.edu.vn. (
            2026112801 ; serial
            7200       ; refresh
            3600       ; retry
            1209600    ; expire
            3600 )     ; negative TTL
@     IN NS    ns1.netwiz.edu.vn.
@     IN MX 10 mail.netwiz.edu.vn.
@     IN A     203.0.113.10
www   IN CNAME @
mail  IN A     203.0.113.20</pre>

<h4>2.5. Thông điệp DNS và các lệnh kiểm tra</h4>
<ul><li>Dạng thông điệp: header 12 byte (ID, cờ, số câu hỏi/đáp án…) + phần Question + Answer + Authority + Additional. Truy vấn và trả lời dùng chung định dạng, khớp nhau bằng <b>ID 16 bit</b>.</li><li>Dùng <b>UDP/53</b> cho truy vấn thông thường; chuyển sang <b>TCP/53</b> khi đáp án quá lớn (cờ TC – truncated) hoặc khi sao chép vùng giữa các server.</li></ul>
<pre class="code">nslookup www.example.com
nslookup -type=MX example.com
dig www.example.com A +short
dig @8.8.8.8 example.com NS
dig +trace www.example.com      # theo dõi đường phân giải từ root xuống
dig -x 8.8.8.8                  # tra ngược</pre>
<h4>2.6. Bảo mật DNS</h4>
<ul><li><b>Cache poisoning / DNS spoofing:</b> kẻ tấn công chèn đáp án giả vào bộ đệm để chuyển hướng người dùng đến trang giả mạo.</li><li><b>DNSSEC:</b> ký số các bản ghi để resolver xác minh tính xác thực và toàn vẹn (không mã hóa nội dung).</li><li><b>DoT (DNS over TLS, cổng 853)</b> và <b>DoH (DNS over HTTPS, cổng 443):</b> mã hóa truy vấn giữa client và resolver, chống nghe lén/thao túng trên đường đi.</li><li><b>DDoS khuếch đại bằng DNS:</b> lợi dụng resolver mở để phóng đại lưu lượng — nên cấu hình resolver chỉ phục vụ mạng nội bộ.</li></ul>
<div class="warn"><b>Sự cố hay gặp:</b> sau khi đổi IP của một website, người dùng vẫn vào IP cũ cho đến khi TTL cũ hết hạn ("DNS propagation"). Nên <b>hạ TTL trước khi chuyển</b> (ví dụ xuống 300 giây) rồi nâng lại sau.</div>

<h3>3. HTTP — HyperText Transfer Protocol</h3>
<p>HTTP là giao thức <b>yêu cầu – phản hồi (request/response)</b> của web, chạy trên TCP (HTTP/3: QUIC). Client gửi request, server trả response. HTTP là giao thức <b>không trạng thái (stateless)</b>: mỗi request độc lập, server không tự nhớ request trước — muốn nhớ phải dùng cookie, token, session.</p>
<h4>3.1. URL</h4>
<pre class="code">https://www.netwiz.edu.vn:443/lessons/list?chapter=5&amp;sort=asc#dns
\\___/   \\_______________/\\_/\\____________/\\_______________________/\\__/
scheme       host        port     path             query              fragment</pre>
<ul><li><b>scheme</b>: giao thức (http, https). <b>host</b>: tên miền (được DNS phân giải). <b>port</b>: mặc định 80/443 nên thường bỏ qua.</li><li><b>path</b>: tài nguyên trên server. <b>query</b>: tham số dạng khóa=giá trị. <b>fragment</b>: vị trí trong trang — <i>chỉ xử lý ở trình duyệt, không gửi lên server</i>.</li></ul>

<h4>3.2. Cấu trúc HTTP request</h4>
<pre class="code">GET /index.html HTTP/1.1                 &larr; dòng yêu cầu: method, đường dẫn, phiên bản
Host: www.netwiz.edu.vn                  &larr; header (bắt buộc ở HTTP/1.1)
User-Agent: Mozilla/5.0 ...
Accept: text/html
Accept-Language: vi-VN,vi;q=0.9
Connection: keep-alive
                                         &larr; dòng trống kết thúc header
(body: rỗng với GET)</pre>
<h4>Cấu trúc HTTP response</h4>
<pre class="code">HTTP/1.1 200 OK                          &larr; dòng trạng thái: phiên bản, mã, lý do
Content-Type: text/html; charset=UTF-8
Content-Length: 5120
Cache-Control: max-age=3600
ETag: "a1b2c3"
Set-Cookie: sid=abc123; HttpOnly; Secure

&lt;!DOCTYPE html&gt;...                       &larr; body</pre>

<h4>3.3. Các phương thức (method)</h4>
<table><tr><th>Method</th><th>Công dụng</th><th>An toàn (safe)</th><th>Idempotent</th></tr>
<tr><td>GET</td><td>Đọc tài nguyên</td><td>Có</td><td>Có</td></tr>
<tr><td>HEAD</td><td>Như GET nhưng chỉ lấy header</td><td>Có</td><td>Có</td></tr>
<tr><td>POST</td><td>Gửi dữ liệu để xử lý/tạo mới</td><td>Không</td><td>Không</td></tr>
<tr><td>PUT</td><td>Thay thế toàn bộ tài nguyên</td><td>Không</td><td>Có</td></tr>
<tr><td>PATCH</td><td>Cập nhật một phần</td><td>Không</td><td>Không bắt buộc</td></tr>
<tr><td>DELETE</td><td>Xóa tài nguyên</td><td>Không</td><td>Có</td></tr>
<tr><td>OPTIONS</td><td>Hỏi các method được hỗ trợ (dùng nhiều trong CORS)</td><td>Có</td><td>Có</td></tr></table>
<p><b>Safe</b>: không làm thay đổi trạng thái server. <b>Idempotent</b>: gọi nhiều lần cho kết quả cuối cùng như gọi một lần (xóa hai lần cùng một tài nguyên vẫn là "đã xóa"; POST hai lần có thể tạo hai bản ghi).</p>

<h4>3.4. Mã trạng thái</h4>
<table><tr><th>Nhóm</th><th>Ý nghĩa</th><th>Mã thường gặp</th></tr>
<tr><td>1xx</td><td>Thông tin</td><td>100 Continue, 101 Switching Protocols (nâng cấp WebSocket)</td></tr>
<tr><td>2xx</td><td>Thành công</td><td>200 OK, 201 Created, 204 No Content</td></tr>
<tr><td>3xx</td><td>Chuyển hướng</td><td>301 Moved Permanently, 302 Found (tạm thời), 304 Not Modified, 307/308 (giữ nguyên method)</td></tr>
<tr><td>4xx</td><td>Lỗi phía client</td><td>400 Bad Request, 401 Unauthorized (chưa xác thực), 403 Forbidden (không có quyền), 404 Not Found, 405 Method Not Allowed, 408 Request Timeout, 429 Too Many Requests</td></tr>
<tr><td>5xx</td><td>Lỗi phía server</td><td>500 Internal Server Error, 502 Bad Gateway, 503 Service Unavailable, 504 Gateway Timeout</td></tr></table>
<div class="note"><b>Phân biệt 401 và 403:</b> 401 = "bạn chưa đăng nhập / thông tin xác thực sai"; 403 = "tôi biết bạn là ai nhưng bạn không được phép". <b>502/504</b> thường gặp khi một proxy/load balancer không nhận được phản hồi hợp lệ từ server phía sau.</div>

<h4>3.5. Các header quan trọng</h4>
<table><tr><th>Header</th><th>Hướng</th><th>Công dụng</th></tr>
<tr><td>Host</td><td>Request</td><td>Tên miền đích — cho phép nhiều website chung một IP (virtual host)</td></tr>
<tr><td>User-Agent</td><td>Request</td><td>Thông tin phần mềm client</td></tr>
<tr><td>Accept / Accept-Language / Accept-Encoding</td><td>Request</td><td>Định dạng, ngôn ngữ, kiểu nén (gzip, br) client chấp nhận</td></tr>
<tr><td>Authorization</td><td>Request</td><td>Thông tin xác thực (Bearer token, Basic…)</td></tr>
<tr><td>Cookie</td><td>Request</td><td>Gửi lại cookie đã lưu</td></tr>
<tr><td>Content-Type / Content-Length</td><td>Cả hai</td><td>Kiểu dữ liệu body (application/json, text/html) và kích thước</td></tr>
<tr><td>Location</td><td>Response</td><td>Địa chỉ chuyển hướng (3xx) hoặc tài nguyên vừa tạo (201)</td></tr>
<tr><td>Set-Cookie</td><td>Response</td><td>Yêu cầu client lưu cookie</td></tr>
<tr><td>Cache-Control, ETag, Last-Modified</td><td>Response</td><td>Điều khiển bộ nhớ đệm</td></tr></table>

<h4>3.6. Cookie và phiên làm việc</h4>
<p>Vì HTTP stateless, website dùng <b>cookie</b> để nhớ người dùng. Server gửi <code>Set-Cookie: sid=abc123</code>; trình duyệt tự đính kèm <code>Cookie: sid=abc123</code> vào các request sau đến cùng miền; server tra <b>session</b> theo <code>sid</code> để biết đó là ai.</p>
<ul><li><code>HttpOnly</code>: JavaScript không đọc được (giảm rủi ro XSS đánh cắp).</li><li><code>Secure</code>: chỉ gửi qua HTTPS.</li><li><code>SameSite=Lax/Strict</code>: hạn chế gửi cookie trong request từ trang khác (giảm CSRF).</li><li><code>Max-Age/Expires</code>: thời hạn; không có thì là cookie phiên (mất khi đóng trình duyệt).</li></ul>

<h4>3.7. Bộ nhớ đệm (caching) và request có điều kiện</h4>
<ol><li>Lần đầu server trả tài nguyên kèm <code>ETag: "v1"</code> và <code>Cache-Control: max-age=3600</code>.</li><li>Trong 3600 giây, trình duyệt dùng bản lưu mà <b>không gửi request</b>.</li><li>Sau đó, trình duyệt hỏi lại với <code>If-None-Match: "v1"</code>.</li><li>Nếu chưa đổi, server trả <b>304 Not Modified</b> (không có body) — tiết kiệm băng thông; nếu đã đổi trả <b>200</b> kèm nội dung mới và ETag mới.</li></ol>

<h3>4. Các phiên bản HTTP</h3>
<table><tr><th>Phiên bản</th><th>Đặc điểm chính</th><th>Hạn chế</th></tr>
<tr><td>HTTP/1.0</td><td>Mỗi request mở một kết nối TCP rồi đóng</td><td>Tốn bắt tay TCP cho mỗi tài nguyên</td></tr>
<tr><td>HTTP/1.1</td><td><b>Kết nối bền vững (keep-alive)</b>, header Host, chunked transfer, cache tốt hơn</td><td>Một kết nối xử lý lần lượt từng request → <b>head-of-line blocking</b>; trình duyệt phải mở nhiều kết nối song song</td></tr>
<tr><td>HTTP/2</td><td><b>Nhị phân</b>, <b>ghép kênh (multiplexing)</b> nhiều luồng trên một kết nối TCP, nén header (HPACK), server push (nay ít dùng)</td><td>Vẫn bị head-of-line blocking ở mức TCP: mất một gói làm chậm mọi luồng</td></tr>
<tr><td>HTTP/3</td><td>Chạy trên <b>QUIC (UDP)</b>: luồng độc lập, TLS 1.3 tích hợp, bắt tay nhanh (1-RTT, 0-RTT khi tái kết nối), chuyển mạng (Wi-Fi ↔ 4G) không đứt kết nối</td><td>Một số mạng chặn/giới hạn UDP; xử lý CPU nhiều hơn</td></tr></table>

<h3>5. HTTPS và TLS</h3>
<p><b>HTTPS = HTTP chạy trên TLS</b> (Transport Layer Security; tiền thân là SSL). TLS mang lại ba bảo đảm:</p>
<ul><li><b>Bảo mật (confidentiality):</b> mã hóa dữ liệu, kẻ nghe lén chỉ thấy dữ liệu vô nghĩa.</li><li><b>Toàn vẹn (integrity):</b> phát hiện dữ liệu bị sửa đổi trên đường.</li><li><b>Xác thực (authentication):</b> chứng minh bạn đang nói chuyện với đúng server nhờ <b>chứng chỉ số</b>.</li></ul>
<h4>5.1. Chứng chỉ số và chuỗi tin cậy</h4>
<p>Chứng chỉ X.509 gắn tên miền với <b>khóa công khai</b> và được một <b>tổ chức cấp chứng chỉ (CA)</b> ký. Trình duyệt tin sẵn một danh sách <b>root CA</b>; nó kiểm tra chuỗi: chứng chỉ của website → CA trung gian → root CA, đồng thời kiểm tra tên miền khớp, thời hạn còn hiệu lực và chưa bị thu hồi.</p>
<h4>5.2. Bắt tay TLS 1.3 (tóm tắt)</h4>
<ol><li><b>ClientHello:</b> client gửi các phiên bản/bộ mã hóa hỗ trợ và <b>khóa chia sẻ</b> (key share) để trao đổi khóa Diffie–Hellman.</li><li><b>ServerHello + chứng chỉ + Finished:</b> server chọn bộ mã hóa, gửi key share, chứng chỉ và bằng chứng sở hữu khóa riêng; từ đây hai bên cùng tính ra <b>khóa phiên</b> đối xứng mà không truyền nó trên đường.</li><li><b>Finished của client:</b> hai bên xác nhận. Dữ liệu ứng dụng được mã hóa bằng khóa đối xứng (nhanh), TLS 1.3 chỉ cần <b>1 RTT</b> bắt tay.</li></ol>
<p>Mã hóa bất đối xứng (khóa công khai) dùng để trao đổi khóa và xác thực, mã hóa đối xứng (AES, ChaCha20) dùng cho dữ liệu vì nhanh hơn rất nhiều. Tính chất <b>forward secrecy</b>: lộ khóa riêng của server sau này cũng không giải mã được các phiên cũ.</p>
<h4>5.3. Cơ chế bổ sung</h4>
<ul><li><b>HSTS:</b> header ép trình duyệt luôn dùng HTTPS cho miền đó.</li><li><b>Cảnh báo chứng chỉ:</b> sai tên miền, hết hạn, CA không tin cậy — không nên bấm bỏ qua trên website nhập thông tin nhạy cảm.</li><li><b>Let's Encrypt:</b> CA miễn phí, tự động cấp/gia hạn chứng chỉ, giúp HTTPS phổ biến.</li></ul>

<h3>6. Từ URL đến trang hiển thị — bức tranh toàn cảnh</h3>
<p>Khi bạn gõ <code>https://www.example.com/</code> và nhấn Enter, một chuỗi sự kiện xuyên suốt mọi tầng xảy ra:</p>
<table><tr><th>#</th><th>Giai đoạn</th><th>Tầng chính</th><th>Chuyện gì xảy ra</th></tr>
<tr><td>1</td><td>Phân tích URL</td><td>7</td><td>Tách scheme = https, host = www.example.com, port 443, path = /</td></tr>
<tr><td>2</td><td>Kiểm tra cache</td><td>7</td><td>Trình duyệt tìm trong cache HTTP, cache DNS, tệp hosts</td></tr>
<tr><td>3</td><td>Phân giải DNS</td><td>7 (UDP 53)</td><td>Hỏi resolver → root → TLD → authoritative → nhận IP, ví dụ 93.184.216.34</td></tr>
<tr><td>4</td><td>Tìm đường tới máy đích</td><td>3 / 2</td><td>IP đích khác mạng → dùng default gateway; ARP lấy MAC của gateway; router chuyển tiếp qua nhiều hop (TTL giảm dần)</td></tr>
<tr><td>5</td><td>Bắt tay TCP</td><td>4</td><td>SYN → SYN-ACK → ACK (1 RTT)</td></tr>
<tr><td>6</td><td>Bắt tay TLS</td><td>6/7</td><td>ClientHello → ServerHello + chứng chỉ → khóa phiên (1 RTT với TLS 1.3)</td></tr>
<tr><td>7</td><td>Gửi HTTP request</td><td>7</td><td><code>GET / HTTP/1.1</code> (mã hóa trong TLS), đóng gói qua TCP/IP/Ethernet</td></tr>
<tr><td>8</td><td>Server xử lý</td><td>7</td><td>Có thể qua load balancer, reverse proxy, ứng dụng, cơ sở dữ liệu; tạo response</td></tr>
<tr><td>9</td><td>Nhận HTTP response</td><td>7</td><td>Mã 200 kèm HTML; có thể nhiều gói TCP, TCP ghép lại đúng thứ tự</td></tr>
<tr><td>10</td><td>Hiển thị trang</td><td>7</td><td>Trình duyệt phân tích HTML, thấy CSS/JS/ảnh → lặp lại các bước (tái sử dụng kết nối nếu cùng server) → dựng cây DOM → render</td></tr></table>
<div class="note"><b>Ước lượng trễ trước byte đầu tiên</b> (kết nối mới, RTT = 50 ms): DNS ≈ 1 RTT (có thể hơn nếu cache trống) + TCP 1 RTT + TLS 1.3 1 RTT + HTTP 1 RTT ≈ 4 RTT ≈ 200 ms. HTTP/3 và tái sử dụng kết nối giúp giảm đáng kể.</div>

<h3>7. Một số dịch vụ ứng dụng khác</h3>
<h4>Thư điện tử</h4>
<ul><li><b>SMTP</b> chuyển thư từ client đến server và giữa các server (đẩy – push); <b>POP3</b> tải thư về rồi thường xóa trên server; <b>IMAP</b> giữ thư trên server, đồng bộ nhiều thiết bị.</li><li>Máy chủ nhận mail tìm bằng bản ghi <b>MX</b>; chống giả mạo bằng <b>SPF, DKIM, DMARC</b> (các bản ghi TXT trong DNS).</li></ul>
<h4>Truyền tệp & điều khiển từ xa</h4>
<ul><li><b>FTP</b> dùng hai kết nối (điều khiển và dữ liệu), truyền không mã hóa; nên thay bằng <b>SFTP</b> (qua SSH) hoặc FTPS.</li><li><b>SSH</b> thay thế Telnet với kênh mã hóa, xác thực bằng mật khẩu hoặc cặp khóa.</li></ul>
<h4>API web</h4>
<p>Ứng dụng hiện đại thường giao tiếp qua <b>REST API</b>: mỗi tài nguyên có một URL (<code>/api/users/42</code>), thao tác bằng method HTTP (GET đọc, POST tạo, PUT/PATCH sửa, DELETE xóa), dữ liệu trao đổi dạng <b>JSON</b>, kết quả báo bằng mã trạng thái.</p>
<pre class="code">POST /api/users HTTP/1.1
Host: api.netwiz.edu.vn
Content-Type: application/json
Authorization: Bearer eyJhbGciOi...

{"name": "Nguyen Van An", "role": "student"}

--&gt; HTTP/1.1 201 Created
    Location: /api/users/42</pre>

<h3>8. Hiểu lầm và lỗi thường gặp</h3>
<ul><li><b>"HTTPS giấu hết mọi thứ":</b> nội dung được mã hóa, nhưng bên thứ ba vẫn thấy IP đích và thường cả tên miền (qua DNS thường hoặc trường SNI).</li><li><b>"Đổi DNS làm tăng tốc mạng":</b> chỉ cải thiện bước phân giải tên, không đổi băng thông.</li><li><b>"Cookie là virus":</b> cookie chỉ là dữ liệu nhỏ; rủi ro đến từ việc bị đánh cắp hoặc dùng theo dõi.</li><li><b>Nhầm 301 và 302:</b> 301 vĩnh viễn (trình duyệt/công cụ tìm kiếm ghi nhớ), 302 tạm thời.</li><li><b>Dùng GET để thay đổi dữ liệu:</b> vi phạm tính an toàn của GET; trình duyệt hoặc bot có thể gọi lại ngoài ý muốn.</li><li><b>Quên CNAME không đặt ở gốc miền (apex):</b> gây xung đột với SOA/NS/MX; dùng A/AAAA hoặc ALIAS/ANAME của nhà cung cấp.</li></ul>

<div class="summary-box"><h4>Tóm tắt bài học</h4>
<ul><li>DNS là hệ thống tên miền phân cấp, phân tán: root → TLD → authoritative; resolver đệ quy phục vụ client và lưu đệm theo TTL.</li><li>Bản ghi chính: A, AAAA, CNAME, MX, NS, TXT, PTR, SOA. DNS chủ yếu dùng UDP 53, chuyển TCP khi đáp lớn hoặc sao chép vùng; có DNSSEC, DoT, DoH.</li><li>HTTP: request/response, stateless; method (GET, POST, PUT, PATCH, DELETE); mã 1xx–5xx; cookie/session giữ trạng thái; cache + ETag + 304 tiết kiệm băng thông.</li><li>HTTP/1.1 keep-alive; HTTP/2 ghép kênh qua TCP; HTTP/3 trên QUIC/UDP.</li><li>HTTPS = HTTP + TLS: mã hóa, toàn vẹn, xác thực bằng chứng chỉ và chuỗi CA; TLS 1.3 bắt tay 1 RTT.</li><li>Một lần truy cập web đi qua DNS → định tuyến → TCP → TLS → HTTP → render — và đụng đến tất cả các tầng.</li></ul></div>

<h3>9. Câu hỏi ôn tập</h3>
<details class="qa"><summary>1. Phân biệt truy vấn đệ quy và truy vấn lặp trong DNS. Ai gửi loại nào?</summary><p>Đệ quy: client yêu cầu resolver trả về đáp án cuối cùng. Lặp: resolver hỏi các server root/TLD/authoritative và mỗi server hoặc trả lời hoặc chỉ sang server khác (referral); resolver tự đi tiếp.</p></details>
<details class="qa"><summary>2. Một miền có MX 10 mail1 và MX 20 mail2. Thư gửi đến máy nào trước?</summary><p>Giá trị nhỏ hơn ưu tiên hơn → <b>mail1</b> (10). Nếu không liên lạc được mới thử mail2.</p></details>
<details class="qa"><summary>3. Vì sao 304 Not Modified không có body?</summary><p>Nó báo bản trong cache của client vẫn còn đúng, nên server không cần gửi lại nội dung — tiết kiệm băng thông.</p></details>
<details class="qa"><summary>4. Lỗi nào đúng khi đăng nhập thành công nhưng truy cập trang quản trị bị từ chối: 401 hay 403?</summary><p><b>403 Forbidden</b> — danh tính đã được xác thực nhưng không đủ quyền. 401 dành cho trường hợp chưa xác thực hoặc xác thực sai.</p></details>
<details class="qa"><summary>5. Tại sao HTTP/2 vẫn còn head-of-line blocking còn HTTP/3 thì không (ở mức vận chuyển)?</summary><p>HTTP/2 ghép nhiều luồng trên <i>một</i> kết nối TCP; TCP giao dữ liệu đúng thứ tự nên mất một gói chặn tất cả luồng. QUIC quản lý luồng riêng biệt trên UDP, mất gói của luồng nào chỉ ảnh hưởng luồng đó.</p></details>
<details class="qa"><summary>6. Liệt kê theo thứ tự các giao thức/hoạt động khi gõ https://example.com lần đầu.</summary><p>DNS (UDP 53) → ARP/định tuyến tới gateway → bắt tay TCP (SYN, SYN-ACK, ACK) → bắt tay TLS → HTTP GET → HTTP 200 + HTML → tải thêm CSS/JS/ảnh → render.</p></details>
`}
  ];
}
function seedData(){
  const now=Date.now();
  return {
    users:[
      {id:'u1',name:'Nguyễn Văn An',email:'an.nv@netwiz.edu.vn',password:'123456',role:'student',status:'active',classId:'c1',createdAt:now-40*DAY},
      {id:'u2',name:'Trần Thị Bình',email:'binh.tt@netwiz.edu.vn',password:'123456',role:'student',status:'active',classId:'c1',createdAt:now-38*DAY},
      {id:'u3',name:'Lê Minh Cường',email:'cuong.lm@netwiz.edu.vn',password:'123456',role:'student',status:'active',classId:'c2',createdAt:now-35*DAY},
      {id:'u4',name:'Phạm Thị Dung',email:'dung.pt@netwiz.edu.vn',password:'123456',role:'teacher',status:'active',createdAt:now-90*DAY},
      {id:'u5',name:'Võ Quốc Em',email:'em.vq@netwiz.edu.vn',password:'123456',role:'teacher',status:'active',createdAt:now-80*DAY},
      {id:'u6',name:'Hoàng Quản Trị',email:'admin@netwiz.edu.vn',password:'123456',role:'admin',status:'active',createdAt:now-120*DAY}
    ],
    classes:[
      {id:'c1',name:'CNTT-K15A',room:'P.302 · Nhà B',teacherId:'u4',createdAt:now-60*DAY},
      {id:'c2',name:'CNTT-K15B',room:'P.205 · Nhà B',teacherId:'u5',createdAt:now-60*DAY}
    ],
    lessons:buildLessons(now),
    assignments:[
      {id:'a1',title:'Bài tập 1: Phân tích mô hình OSI',description:'Cho ví dụ thực tế về dữ liệu đi qua 7 tầng OSI khi bạn gửi một email. Chỉ rõ PDU và thiết bị xử lý ở mỗi tầng.',deadline:now+2*DAY,createdAt:now-10*DAY},
      {id:'a2',title:'Bài tập 2: Chia subnet cho công ty',description:'Công ty có mạng 192.168.10.0/24, cần chia cho 4 phòng ban (mỗi phòng ≤ 50 máy). Trình bày bảng subnet: network, dải host, broadcast.',deadline:now+5*DAY,createdAt:now-8*DAY},
      {id:'a3',title:'Bài tập 3: Cấu hình định tuyến tĩnh',description:'Vẽ sơ đồ 3 router nối 3 mạng LAN và viết các lệnh static route để mọi mạng thông nhau. Giải thích longest prefix match.',deadline:now+8*DAY,createdAt:now-6*DAY},
      {id:'a4',title:'Bài tập 4: So sánh TCP và UDP',description:'Lập bảng so sánh TCP/UDP và chọn giao thức phù hợp cho: xem phim trực tuyến, tải file, gọi video, tra cứu DNS. Giải thích.',deadline:now-1*DAY,createdAt:now-14*DAY},
      {id:'a5',title:'Bài tập 5: Hành trình của một HTTP request',description:'Mô tả đầy đủ các bước từ khi gõ https://example.com đến khi trang hiển thị, có nhắc đến DNS, TCP, TLS, HTTP.',deadline:now+12*DAY,createdAt:now-3*DAY}
    ],
    questions:[
      {id:'q1',text:'Tầng nào của mô hình OSI chịu trách nhiệm định tuyến và gán địa chỉ IP?',options:['Tầng 2 — Data Link','Tầng 3 — Network','Tầng 4 — Transport','Tầng 5 — Session'],correct:1,explain:'Tầng Network (tầng 3) xử lý địa chỉ logic IP và định tuyến giữa các mạng; router hoạt động ở tầng này.',createdAt:now-20*DAY},
      {id:'q2',text:'PDU của tầng Transport trong mô hình OSI gọi là gì?',options:['Frame','Packet','Segment','Bit'],correct:2,explain:'Tầng 4 (Transport) chia dữ liệu thành Segment (TCP) hoặc Datagram (UDP). Packet là của tầng 3, Frame của tầng 2.',createdAt:now-20*DAY},
      {id:'q3',text:'Với mạng 192.168.1.0/26, số host tối đa dùng được là bao nhiêu?',options:['64','62','30','126'],correct:1,explain:'/26 còn 6 bit host: 2^6 − 2 = 62 (trừ địa chỉ network và broadcast).',createdAt:now-19*DAY},
      {id:'q4',text:'Giao thức nào dùng UDP làm giao thức vận chuyển chính?',options:['HTTP','FTP','DNS','SMTP'],correct:2,explain:'DNS dùng UDP cổng 53 cho truy vấn ngắn (chỉ chuyển TCP khi bản ghi lớn hoặc zone transfer). HTTP/FTP/SMTP đều dùng TCP.',createdAt:now-19*DAY},
      {id:'q5',text:'Thứ tự đúng của bắt tay 3 bước TCP là?',options:['ACK → SYN → SYN-ACK','SYN → SYN-ACK → ACK','SYN → ACK → SYN-ACK','SYN-ACK → SYN → ACK'],correct:1,explain:'Client gửi SYN, server đáp SYN-ACK, client xác nhận ACK — kết nối được thiết lập.',createdAt:now-18*DAY},
      {id:'q6',text:'Địa chỉ nào sau đây thuộc dải IP riêng (private) theo RFC 1918?',options:['8.8.8.8','172.32.1.5','192.168.100.7','172.15.0.1'],correct:2,explain:'Dải private: 10.0.0.0/8, 172.16.0.0/12 (172.16–172.31), 192.168.0.0/16. 172.32 và 172.15 nằm ngoài dải.',createdAt:now-18*DAY},
      {id:'q7',text:'Thiết bị Switch lớp 2 chuyển tiếp frame dựa vào địa chỉ nào?',options:['Địa chỉ IP đích','Địa chỉ MAC đích','Số cổng TCP','Tên miền'],correct:1,explain:'Switch L2 tra bảng MAC (CAM table) học được từ địa chỉ MAC nguồn để chuyển frame đến đúng cổng.',createdAt:now-17*DAY},
      {id:'q8',text:'Mã trạng thái HTTP 404 có nghĩa là gì?',options:['Lỗi máy chủ nội bộ','Không tìm thấy tài nguyên','Yêu cầu bị cấm','Chuyển hướng vĩnh viễn'],correct:1,explain:'404 Not Found: server không tìm thấy tài nguyên. 500 là lỗi server, 403 Forbidden, 301 chuyển hướng.',createdAt:now-16*DAY},
      {id:'q9',text:'Giao thức định tuyến nào thuộc loại link-state và dùng thuật toán Dijkstra?',options:['RIP','BGP','OSPF','EIGRP'],correct:2,explain:'OSPF là link-state IGP: mỗi router xây bản đồ toàn mạng rồi chạy Dijkstra tìm đường ngắn nhất. RIP là distance-vector.',createdAt:now-15*DAY},
      {id:'q10',text:'Địa chỉ broadcast của mạng 10.0.0.0/24 là?',options:['10.0.0.0','10.0.0.1','10.0.0.254','10.0.0.255'],correct:3,explain:'Broadcast = toàn bộ bit host đặt 1: với /24, octet cuối là 255 → 10.0.0.255.',createdAt:now-14*DAY}
    ],
    submissions:[
      {id:'s1',userId:'u2',type:'quiz',refId:'quiz',content:'',answers:[1,2,1,2,1,2,1,1,2,0],score:8,status:'graded',feedback:'Tự động chấm: 8/10 câu đúng.',createdAt:now-4*DAY},
      {id:'s2',userId:'u1',type:'assignment',refId:'a4',content:'TCP hướng kết nối, tin cậy, dùng cho web và email; UDP không kết nối, nhanh, dùng cho DNS và streaming. Xem phim trực tuyến: UDP/TCP tùy nền tảng; tải file: TCP; gọi video: UDP; DNS: UDP.',answers:null,score:null,status:'pending',feedback:'',createdAt:now-2*DAY},
      {id:'s3',userId:'u3',type:'assignment',refId:'a4',content:'Em so sánh: TCP có bắt tay 3 bước và truyền lại gói mất, UDP thì không. Chọn: tải file dùng TCP vì cần đủ dữ liệu; gọi video dùng UDP vì cần trễ thấp.',answers:null,score:7.5,status:'graded',feedback:'So sánh tốt, cần phân tích thêm về kiểm soát tắc nghẽn và ví dụ HTTP/3.',createdAt:now-3*DAY},
      {id:'s4',userId:'u2',type:'assignment',refId:'a1',content:'Khi gửi email: SMTP ở tầng 7, TLS mã hóa tầng 6, phiên tầng 5, TCP chia segment tầng 4, IP đóng packet tầng 3, Ethernet đóng frame tầng 2, tín hiệu điện tầng 1.',answers:null,score:null,status:'pending',feedback:'',createdAt:now-1*DAY}
    ],
    progress:[
      {id:'p1',userId:'u1',lessonId:'l1',done:true,createdAt:now-5*DAY},
      {id:'p2',userId:'u1',lessonId:'l2',done:true,createdAt:now-3*DAY}
    ],
    lab:[],
    lessonsVer:LESSONS_VER
  };
}
/* Chuẩn hóa cấu trúc DB để bản dữ liệu cũ/thiếu trường không làm hỏng toàn ứng dụng. */
function normalizeDbShape(db){
  let changed=false;
  const collections=['users','classes','lessons','assignments','questions','submissions','progress','lab'];
  collections.forEach(key=>{
    if(!Array.isArray(db[key])){
      // Chỉ tạo dữ liệu mẫu cho bảng tài khoản/lớp bị thiếu; giữ nguyên mọi bảng hợp lệ.
      if(key==='users'||key==='classes')db[key]=seedData()[key];
      else if(key==='lessons')db[key]=buildLessons(Date.now());
      else db[key]=[];
      changed=true;
    }
  });
  if(!Number.isFinite(Number(db.lessonsVer))){db.lessonsVer=0;changed=true}
  return {db,changed};
}
const mockApi={
  delay:(ms=300)=>new Promise(r=>setTimeout(r,ms)),
  _db(){
    let raw=null,d=null;
    try{raw=localStorage.getItem(DB_KEY)}catch(e){return seedData()}
    if(!raw)return recoverDb(null);
    try{d=JSON.parse(raw)}catch(e){return recoverDb(raw)}
    if(!d||typeof d!=='object'||Array.isArray(d))return recoverDb(raw);
    const normalized=normalizeDbShape(d);
    if(normalized.changed){
      // Nếu bộ nhớ đã đầy, vẫn dùng cấu trúc đã chuẩn hóa trong phiên hiện tại;
      // không coi lỗi ghi là dữ liệu hỏng và không reset dữ liệu người dùng.
      try{this._save(normalized.db)}catch(e){console.warn('Không thể lưu bản vá cấu trúc DB:',e)}
    }
    return normalized.db;
  },
  _save(db){
    try{localStorage.setItem(DB_KEY,JSON.stringify(db))}
    catch(e){
      const full=e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014);
      throw new Error(full?'Bộ nhớ trình duyệt đã đầy nên không thể lưu. Hãy xóa bớt dữ liệu hoặc tệp đính kèm rồi thử lại.':'Không thể lưu dữ liệu: '+((e&&e.message)||e));
    }
  },
  async list(col){await this.delay();return this._db()[col]||[]},
  async get(col,id){await this.delay();return (this._db()[col]||[]).find(x=>x.id===id)||null},
  async create(col,data){await this.delay();const db=this._db();const rec={createdAt:Date.now(),...data,id:data.id||uid()};(db[col]=db[col]||[]).push(rec);this._save(db);return rec},
  async update(col,id,patch){await this.delay();const db=this._db();const i=(db[col]||[]).findIndex(x=>x.id===id);if(i<0)throw new Error('Không tìm thấy bản ghi');db[col][i]={...db[col][i],...patch};this._save(db);return db[col][i]},
  async remove(col,id){await this.delay();const db=this._db();db[col]=(db[col]||[]).filter(x=>x.id!==id);this._save(db);return true},
  async reset(){await this.delay();this._save(seedData());return true}
};
/* Khôi phục khi dữ liệu LocalStorage bị hỏng: giữ bản sao lỗi, nạp lại dữ liệu mẫu */
function recoverDb(rawBad){
  if(rawBad){try{localStorage.setItem(DB_KEY+'_corrupt',rawBad)}catch(e){}window.__dbRecovered=true}
  const seed=seedData();
  try{localStorage.setItem(DB_KEY,JSON.stringify(seed))}catch(e){}
  return seed;
}
function initDb(){
  if(!localStorage.getItem(DB_KEY)){localStorage.setItem(DB_KEY,JSON.stringify(seedData()));return}
  const db=mockApi._db();
  if((db.lessonsVer||0)<LESSONS_VER){
    const fresh=buildLessons(Date.now());
    db.lessons=db.lessons||[];
    fresh.forEach(f=>{
      const i=db.lessons.findIndex(x=>x.id===f.id);
      if(i>=0){f.createdAt=db.lessons[i].createdAt||f.createdAt;db.lessons[i]=f}
      else db.lessons.push(f);
    });
    db.lessonsVer=LESSONS_VER;
    localStorage.setItem(DB_KEY,JSON.stringify(db));
  }
  if(db.users){
    let usersChanged=false;
    db.users.forEach(u=>{
      if(!u.password){u.password='123456';usersChanged=true}
      if(!u.status){u.status='active';usersChanged=true}
    });
    if(usersChanged)localStorage.setItem(DB_KEY,JSON.stringify(db));
  }
  if(!db.classes){
    const teachers=(db.users||[]).filter(u=>u.role==='teacher');
    const now=Date.now();
    db.classes=[
      {id:'c1',name:'CNTT-K15A',room:'P.302 · Nhà B',teacherId:(teachers[0]||{}).id||'',createdAt:now-60*DAY},
      {id:'c2',name:'CNTT-K15B',room:'P.205 · Nhà B',teacherId:(teachers[1]||teachers[0]||{}).id||'',createdAt:now-60*DAY}
    ];
    let i=0;(db.users||[]).forEach(u=>{if(u.role==='student'&&!u.classId)u.classId=db.classes[i++%db.classes.length].id});
    localStorage.setItem(DB_KEY,JSON.stringify(db));
  }
  // Gán lớp mặc định cho tài khoản sinh viên cũ chưa có classId.
  if(db.classes&&db.classes.length&&db.users&&db.users.some(u=>u.role==='student'&&!u.classId)){
    let i=0;
    db.users.forEach(u=>{if(u.role==='student'&&!u.classId)u.classId=db.classes[i++%db.classes.length].id});
    localStorage.setItem(DB_KEY,JSON.stringify(db));
  }
}
function getSession(){
  let session=null;
  try{session=JSON.parse(localStorage.getItem(SESSION_KEY)||sessionStorage.getItem(SESSION_KEY)||'null')}catch(e){session=null}
  if(!session||!session.id)return null;
  // Không giữ phiên của tài khoản đã bị xóa/khóa; luôn lấy vai trò mới nhất từ DB.
  const user=(mockApi._db().users||[]).find(u=>u.id===session.id);
  if(!user||user.status!=='active'||!['student','teacher','admin'].includes(user.role)){
    setSession(null);
    return null;
  }
  const fresh={id:user.id,name:user.name||session.name||'Người dùng',role:user.role,email:user.email||session.email||''};
  if(session.name!==fresh.name||session.role!==fresh.role||session.email!==fresh.email){
    try{(localStorage.getItem(SESSION_KEY)?localStorage:sessionStorage).setItem(SESSION_KEY,JSON.stringify(fresh))}catch(e){}
  }
  return fresh;
}
function setSession(s,remember=true){
  localStorage.removeItem(SESSION_KEY);sessionStorage.removeItem(SESSION_KEY);
  if(s)(remember?localStorage:sessionStorage).setItem(SESSION_KEY,JSON.stringify(s));
}

/* ================= THEME ================= */
function applyTheme(t){
  document.documentElement.setAttribute('data-theme',t);
  localStorage.setItem('netwiz_theme',t);
  const btn=$('#btn-theme');if(btn)btn.innerHTML=icon(t==='dark'?'sun':'moon');
  const lb=$('#login-theme');if(lb)lb.innerHTML=icon(t==='dark'?'sun':'moon')+(t==='dark'?' Chế độ sáng':' Chế độ tối');
}
function toggleTheme(){applyTheme(document.documentElement.getAttribute('data-theme')==='dark'?'light':'dark')}

/* ================= ROUTER & SHELL ================= */
const ROUTES={
  dashboard:{roles:['student'],label:'Tổng quan',icon:'home',title:'Dashboard học tập'},
  lessons:{roles:['student'],label:'Bài học',icon:'book',title:'Bài học lý thuyết'},
  lesson:{roles:['student'],hidden:true,title:'Nội dung bài học'},
  lab:{roles:['student'],label:'Lab tô pô mạng',icon:'network',title:'Lab vẽ tô pô mạng'},
  sim:{roles:['student'],label:'Mô phỏng gói tin',icon:'zap',title:'Mô phỏng luồng gói tin'},
  subnet:{roles:['student'],label:'Subnet Calculator',icon:'calc',title:'Máy tính Subnet / CIDR'},
  quiz:{roles:['student'],label:'Bài tập & Quiz',icon:'quiz',title:'Bài tập & Quiz'},
  assistant:{roles:['student'],label:'Trợ lý AI',icon:'chat',title:'Trợ lý AI Mạng máy tính'},
  tdashboard:{roles:['teacher'],label:'Dashboard lớp',icon:'home',title:'Dashboard lớp học'},
  tclass:{roles:['teacher'],label:'Lớp của tôi',icon:'grad',title:'Lớp học & sinh viên'},
  tlessons:{roles:['teacher'],label:'Quản lý bài giảng',icon:'book',title:'Quản lý bài giảng'},
  tassignments:{roles:['teacher'],label:'Quản lý bài tập',icon:'file',title:'Quản lý bài tập'},
  tquestions:{roles:['teacher'],label:'Ngân hàng câu hỏi',icon:'quiz',title:'Ngân hàng câu hỏi Quiz'},
  tsubs:{roles:['teacher'],label:'Chấm bài nộp',icon:'inbox',title:'Danh sách bài nộp'},
  aoverview:{roles:['admin'],label:'Tổng quan hệ thống',icon:'shield',title:'Tổng quan hệ thống'},
  aclasses:{roles:['admin'],label:'Quản lý lớp học',icon:'grad',title:'Quản lý lớp học'},
  ausers:{roles:['admin'],label:'Quản lý người dùng',icon:'users',title:'Quản lý người dùng & phân quyền'},
  astats:{roles:['admin'],label:'Thống kê & dữ liệu',icon:'chart',title:'Thống kê toàn hệ thống'}
};
const HOME={student:'#/dashboard',teacher:'#/tdashboard',admin:'#/aoverview'};
let renderToken=0;
function parseHash(){
  const h=location.hash.replace(/^#\/?/,'');
  const [name,param]=h.split('/');
  return {name:name||'',param:param||null};
}
function nav(route){location.hash='#/'+route}
function buildSidebar(){
  const s=getSession();if(!s)return;
  const items=Object.entries(ROUTES).filter(([k,r])=>!r.hidden&&r.roles.includes(s.role));
  $('#nav').innerHTML=`<div class="nav-label">${esc(ROLE_LABEL[s.role])}</div>`+
    items.map(([k,r])=>`<a class="nav-item" href="#/${k}" data-route="${k}">${icon(r.icon)}<span>${esc(r.label)}</span></a>`).join('');
  $('#foot-avatar').textContent=initials(s.name);
  $('#foot-name').textContent=s.name;
  const me=(mockApi._db().users||[]).find(u=>u.id===s.id);
  $('#foot-role').textContent=ROLE_LABEL[s.role]+(s.role==='student'&&me?' · '+classNameOf(me.classId):'');
  $('#role-switch').value=s.role;
}
function markActive(name){
  $$('.nav-item').forEach(a=>a.classList.toggle('active',a.dataset.route===name||(name==='lesson'&&a.dataset.route==='lessons')));
}
const loadingHtml=`<div class="skel-wrap" aria-busy="true" aria-label="Đang tải dữ liệu"><div class="skel skel-title"></div><div class="grid grid-4"><div class="skel skel-card"></div><div class="skel skel-card"></div><div class="skel skel-card"></div><div class="skel skel-card"></div></div><div class="grid grid-2"><div class="skel skel-block"></div><div class="skel skel-block"></div></div></div>`;
const emptyHtml=(msg,sub='')=>`<div class="empty">${icon('inbox')}<b>${esc(msg)}</b>${sub?`<span class="small">${esc(sub)}</span>`:''}</div>`;
async function render(){
  const s=getSession();
  if(!s){showLogin();return}
  $('#login-screen').style.display='none';
  $('#app-shell').style.display='block';
  buildSidebar();
  let {name,param}=parseHash();
  if(!ROUTES[name]||!ROUTES[name].roles.includes(s.role)){location.replace(HOME[s.role]);return}
  markActive(name);
  $('#topbar-title').textContent=ROUTES[name].title;
  closeSidebarMobile();
  const view=$('#view');
  const token=++renderToken;
  view.innerHTML=loadingHtml;
  try{
    const html=await VIEWS[name](param,s);
    if(token!==renderToken)return;
    view.innerHTML=html;
    // Isolate the WebGL simulation page from the generic card entrance animation.
    // Transforming a large parent while WebGL/CSS2D layers are composited can
    // produce a dark horizontal seam in Chromium on some GPU/driver combinations.
    view.classList.toggle('has-sim3d',!!view.querySelector('.sim3d-stage'));
    view.classList.remove('page-enter');void view.offsetWidth;view.classList.add('page-enter');
    if(BINDS[name])await BINDS[name](param,s);
    window.scrollTo({top:0});
  }catch(e){
    if(token!==renderToken)return;
    view.innerHTML=`<div class="card"><div class="empty">${icon('alert')}<b>Không tải được dữ liệu</b><span class="small">${esc(e.message||'Lỗi không xác định')}</span><button class="btn btn-primary btn-sm" onclick="render()">${icon('refresh')} Thử lại</button></div></div>`;
  }
}
function closeSidebarMobile(){$('#sidebar').classList.remove('open');$('#sidebar-overlay').classList.remove('show')}

/* ================= LOGIN ================= */
function showLogin(){
  $('#app-shell').style.display='none';
  $('#login-screen').style.display='block';
  const roles=[
    {role:'student',ico:'grad',bg:'var(--blue-bg)',color:'var(--primary)',desc:'Học bài, vẽ tô pô, mô phỏng gói tin, tính subnet và làm quiz.'},
    {role:'teacher',ico:'book',bg:'var(--violet-bg)',color:'var(--violet)',desc:'Quản lý bài giảng, bài tập, câu hỏi và chấm điểm bài nộp.'},
    {role:'admin',ico:'shield',bg:'var(--red-bg)',color:'var(--red)',desc:'Quản lý người dùng, phân quyền và thống kê toàn hệ thống.'}
  ];
  $('#role-cards').innerHTML=roles.map(r=>`
    <div class="role-card" data-role="${r.role}">
      <div class="stat-ico" style="background:${r.bg};color:${r.color}">${icon(r.ico)}</div>
      <div class="grow"><h3>${ROLE_LABEL[r.role]}</h3><p>${r.desc}</p></div>
      <span class="role-go">${icon('arrowR')}</span>
    </div>`).join('');
  $$('#role-cards .role-card').forEach(c=>c.onclick=()=>loginAsRole(c.dataset.role));
  const users=mockApi._db().users;
  $('#acc-chips').innerHTML=users.map(u=>`
    <button class="acc-chip" data-uid="${u.id}"><span class="avatar">${initials(u.name)}</span>${esc(u.name)} <span class="badge ${ROLE_BADGE[u.role]}" style="font-size:10px;padding:2px 8px">${ROLE_LABEL[u.role]}</span>${u.role==='student'?`<span class="badge badge-cyan" style="font-size:10px;padding:2px 8px">${esc(classNameOf(u.classId))}</span>`:''}</button>`).join('');
  $$('#acc-chips .acc-chip').forEach(c=>c.onclick=()=>loginAsUser(c.dataset.uid));
  const last=localStorage.getItem('netwiz_last_email');
  if(last&&!$('#lf-email').value)$('#lf-email').value=last;
  $('#lf-banner').classList.remove('show');
}
function loginBanner(msg){
  const b=$('#lf-banner');
  b.innerHTML=icon('alert')+`<span>${esc(msg)}</span>`;
  b.classList.remove('show');void b.offsetWidth;b.classList.add('show');
}
async function handleLoginSubmit(e){
  e.preventDefault();
  const email=$('#lf-email').value.trim(),pass=$('#lf-pass').value;
  const fe=$('#lf-email-f'),fp=$('#lf-pass-f');
  let ok=true;
  fe.classList.remove('invalid');fp.classList.remove('invalid');
  if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){$('.err',fe).textContent='Vui lòng nhập email hợp lệ.';fe.classList.add('invalid');ok=false}
  if(!pass){$('.err',fp).textContent='Vui lòng nhập mật khẩu.';fp.classList.add('invalid');ok=false}
  if(!ok)return;
  const btn=$('#lf-submit');
  btn.disabled=true;btn.innerHTML='<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> Đang đăng nhập...';
  await mockApi.delay(450);
  const restore=()=>{btn.disabled=false;btn.innerHTML='Đăng nhập '+icon('arrowR')};
  const u=(mockApi._db().users||[]).find(x=>String(x.email||'').toLowerCase()===email.toLowerCase());
  if(!u||u.password!==pass){loginBanner('Email hoặc mật khẩu không đúng. Thử lại hoặc dùng tài khoản demo bên cạnh.');restore();return}
  if(u.status!=='active'){loginBanner('Tài khoản đã bị khóa. Liên hệ Admin để được mở lại.');restore();return}
  localStorage.setItem('netwiz_last_email',u.email);
  setSession({id:u.id,name:u.name,role:u.role,email:u.email},$('#lf-remember').checked);
  $('#lf-pass').value='';
  restore();
  toast(`Xin chào ${u.name}!`,'success');
  location.hash=HOME[u.role];render();
}
function bindLoginForm(){
  $('#login-form').addEventListener('submit',handleLoginSubmit);
  const eye=$('#lf-eye'),pass=$('#lf-pass');
  const drawEye=()=>{eye.innerHTML=icon(pass.type==='password'?'eye':'eyeOff')};
  drawEye();
  eye.onclick=()=>{pass.type=pass.type==='password'?'text':'password';drawEye();pass.focus()};
  $('#lf-forgot').onclick=()=>{
    const users=mockApi._db().users;
    openModal(`
      <div class="modal-head"><h3>Quên mật khẩu?</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
      <div class="modal-body">
        <p class="mb">Đây là bản demo chạy hoàn toàn trong trình duyệt của bạn. Mật khẩu mặc định của mọi tài khoản là <b class="mono">123456</b>. Admin có thể đặt lại mật khẩu trong mục <b>Quản lý người dùng</b>.</p>
        <div class="table-wrap"><table><thead><tr><th>Tài khoản</th><th>Email</th><th>Vai trò</th></tr></thead>
        <tbody>${users.map(u=>`<tr><td><b>${esc(u.name)}</b></td><td class="mono small">${esc(u.email)}</td><td><span class="badge ${ROLE_BADGE[u.role]}">${ROLE_LABEL[u.role]}</span></td></tr>`).join('')}</tbody></table></div>
      </div>
      <div class="modal-foot"><button class="btn btn-primary" data-close>${icon('check')} Đã hiểu</button></div>`,{large:true});
  };
  const register=$('#lf-register');
  if(register)register.onclick=()=>{
    const md=openModal(`<div class="modal-head"><h3>Tạo tài khoản sinh viên</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
      <div class="modal-body"><div class="alert alert-info mb">Tài khoản demo được lưu trong trình duyệt hiện tại. Bạn có thể tham gia lớp sau khi đăng ký bằng mã lớp do giảng viên cung cấp.</div>
      <div class="field"><label>Họ và tên</label><input id="nr-name" maxlength="80" autocomplete="name" placeholder="Nguyễn Văn A"></div>
      <div class="field"><label>Email</label><input id="nr-email" type="email" maxlength="120" autocomplete="email" placeholder="ban@example.com"></div>
      <div class="grid grid-2"><div class="field"><label>Mật khẩu</label><input id="nr-pass" type="password" minlength="6" autocomplete="new-password" placeholder="Ít nhất 6 ký tự"></div><div class="field"><label>Nhập lại mật khẩu</label><input id="nr-confirm" type="password" minlength="6" autocomplete="new-password" placeholder="Nhập lại mật khẩu"></div></div>
      <div class="err" id="nr-error" style="color:var(--red);font-weight:700;font-size:13px"></div></div>
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="nr-submit">${icon('check')} Tạo tài khoản</button></div>`);
    $('#nr-submit',md).onclick=async()=>{
      const btn=$('#nr-submit',md),err=$('#nr-error',md),name=$('#nr-name',md).value.trim(),email=$('#nr-email',md).value.trim().toLowerCase(),pass=$('#nr-pass',md).value,confirm=$('#nr-confirm',md).value;
      err.textContent='';
      if(name.length<2)return err.textContent='Họ tên cần ít nhất 2 ký tự.';
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return err.textContent='Email chưa đúng định dạng.';
      if(pass.length<6)return err.textContent='Mật khẩu cần ít nhất 6 ký tự.';
      if(pass!==confirm)return err.textContent='Hai mật khẩu không khớp.';
      if((mockApi._db().users||[]).some(u=>String(u.email||'').toLowerCase()===email))return err.textContent='Email này đã được sử dụng.';
      btn.disabled=true;
      try{
        const db=mockApi._db();const user={id:uid(),name,email,password:pass,role:'student',status:'active',classId:'',createdAt:Date.now()};db.users.push(user);mockApi._save(db);
        setSession({id:user.id,name:user.name,role:user.role,email:user.email},true);closeModal();toast('Tạo tài khoản thành công. Chào mừng bạn đến NetWiz!','success');location.hash=HOME.student;render();
      }catch(e){btn.disabled=false;err.textContent=e.message||'Không thể tạo tài khoản.'}
    };
  };
}
async function loginAsUser(id){
  const u=await mockApi.get('users',id);
  if(!u){toast('Tài khoản không tồn tại','error');return}
  if(u.status!=='active'){toast('Tài khoản đã bị khóa, liên hệ Admin','error');return}
  localStorage.setItem('netwiz_last_email',u.email);
  setSession({id:u.id,name:u.name,role:u.role,email:u.email});
  toast(`Xin chào ${u.name}!`,'success');
  location.hash=HOME[u.role];render();
}
async function loginAsRole(role){
  const users=await mockApi.list('users');
  const u=users.find(x=>x.role===role&&x.status==='active');
  if(!u){toast('Không có tài khoản khả dụng cho vai trò này','error');return}
  await loginAsUser(u.id);
}
function logout(){setSession(null);location.hash='';render();toast('Đã đăng xuất','info')}
async function resetDemo(){
  await mockApi.reset();
  toast('Đã khôi phục dữ liệu demo ban đầu','success');
  const s=getSession();
  if(s){const u=mockApi._db().users.find(x=>x.id===s.id);if(!u){setSession(null)}}
  render();
}

/* ================= SHARED HELPERS ================= */
function barChart(data,fmt=v=>v){
  const max=Math.max(...data.map(d=>d.value),1);
  return `<div class="chart-bars">${data.map((d,i)=>`
    <div class="chart-col"><div class="chart-bar" style="height:${Math.max(4,d.value/max*100)}%;background:${d.color||'var(--grad)'}"><span class="cv">${fmt(d.value)}</span></div><div class="chart-lbl">${esc(d.label)}</div></div>`).join('')}</div>`;
}
function deadlineBadge(t){
  const d=daysLeft(t);
  if(d<0)return `<span class="badge badge-red">${icon('clock')} Quá hạn ${-d} ngày</span>`;
  if(d<=2)return `<span class="badge badge-amber">${icon('clock')} Còn ${d} ngày</span>`;
  return `<span class="badge badge-green">${icon('clock')} Còn ${d} ngày</span>`;
}
const scoreBadge=s=>s==null?'<span class="badge badge-gray">Chờ chấm</span>':`<span class="badge ${s>=8?'badge-green':s>=5?'badge-blue':'badge-red'}">${s}/10</span>`;
const classOf=id=>(mockApi._db().classes||[]).find(c=>c.id===id)||null;
const classNameOf=id=>{const c=classOf(id);return c?c.name:'Chưa phân lớp'};
const classBadge=id=>{const c=classOf(id);return c?`<span class="badge badge-cyan">${esc(c.name)}</span>`:'<span class="badge badge-gray">Chưa phân lớp</span>'};

/* ================= VIEWS ================= */
const VIEWS={},BINDS={};

/* ---------- STUDENT: dashboard ---------- */
VIEWS.dashboard=async(_,s)=>{
  const [lessons,progress,assignments,subs]=await Promise.all([mockApi.list('lessons'),mockApi.list('progress'),mockApi.list('assignments'),mockApi.list('submissions')]);
  const done=progress.filter(p=>p.userId===s.id&&p.done).length;
  const pct=lessons.length?Math.round(done/lessons.length*100):0;
  const mySubs=subs.filter(x=>x.userId===s.id).sort((a,b)=>b.createdAt-a.createdAt);
  const graded=mySubs.filter(x=>x.score!=null);
  const avg=graded.length?(graded.reduce((a,b)=>a+b.score,0)/graded.length).toFixed(1):'—';
  const upcoming=assignments.filter(a=>a.deadline>Date.now()).sort((a,b)=>a.deadline-b.deadline).slice(0,4);
  const doneIds=new Set(progress.filter(p=>p.userId===s.id&&p.done).map(p=>p.lessonId));
  const nextLesson=lessons.find(l=>!doneIds.has(l.id));
  const me=(mockApi._db().users||[]).find(u=>u.id===s.id)||{};
  return `
  <div class="page-head"><div><h2>Chào ${esc(s.name.split(' ').pop())} 👋</h2><p>Hôm nay bạn muốn chinh phục phần nào của mạng máy tính? <span style="margin-left:4px">${classBadge(me.classId)}</span></p></div>
    <div class="head-actions"><button class="btn btn-primary" onclick="nav('quiz')">${icon('quiz')} Làm quiz ngay</button></div></div>
  <div class="grid grid-4 mb">
    <div class="card stat-card"><div class="stat-ico" style="background:var(--blue-bg);color:var(--primary)">${icon('book')}</div><div><div class="stat-val">${done}/${lessons.length}</div><div class="stat-lbl">Bài đã hoàn thành</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--amber-bg);color:var(--amber)">${icon('clock')}</div><div><div class="stat-val">${assignments.filter(a=>a.deadline>Date.now()).length}</div><div class="stat-lbl">Bài tập sắp hạn</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--green-bg);color:var(--green)">${icon('award')}</div><div><div class="stat-val">${avg}</div><div class="stat-lbl">Điểm trung bình</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--violet-bg);color:var(--violet)">${icon('inbox')}</div><div><div class="stat-val">${mySubs.length}</div><div class="stat-lbl">Bài đã nộp</div></div></div>
  </div>
  <div class="grid grid-2">
    <div class="card">
      <div class="card-title">${icon('chart')} Tiến độ học tập</div>
      <div class="flex mb" style="justify-content:space-between"><b style="font-size:26px">${pct}%</b><span class="small text-muted">${done} / ${lessons.length} chương</span></div>
      <div class="progress"><div style="width:${pct}%"></div></div>
      ${nextLesson?`<div class="divider"></div><p class="small text-muted mb">Tiếp theo: <b style="color:var(--text)">${esc(nextLesson.title)}</b></p><button class="btn btn-soft btn-sm" onclick="nav('lesson/${nextLesson.id}')">${icon('play')} Học tiếp</button>`:`<div class="divider"></div><p class="small" style="color:var(--green);font-weight:700">🎉 Bạn đã hoàn thành tất cả bài học!</p>`}
    </div>
    <div class="card">
      <div class="card-title">${icon('clock')} Bài tập sắp đến hạn</div>
      ${upcoming.length?`<div class="dl-list">${upcoming.map(a=>`<div class="dl-item"><div class="grow"><b>${esc(a.title)}</b><span>Hạn: ${fmtDate(a.deadline)}</span></div>${deadlineBadge(a.deadline)}</div>`).join('')}</div>`:emptyHtml('Không có bài tập sắp hạn')}
    </div>
    <div class="card">
      <div class="card-title">${icon('award')} Điểm gần đây</div>
      ${mySubs.length?`<div class="dl-list">${mySubs.slice(0,4).map(x=>{
        const title=x.type==='quiz'?'Quiz trắc nghiệm':(assignments.find(a=>a.id===x.refId)||{}).title||'Bài tập';
        return `<div class="dl-item"><div class="grow"><b>${esc(title)}</b><span>${fmtDateTime(x.createdAt)}${x.feedback?' · '+esc(x.feedback.slice(0,60))+(x.feedback.length>60?'…':''):''}</span></div>${scoreBadge(x.score)}</div>`}).join('')}</div>`:emptyHtml('Chưa có bài nộp nào','Hãy làm quiz hoặc nộp bài tập đầu tiên!')}
    </div>
    <div class="card">
      <div class="card-title">${icon('zap')} Lối tắt thực hành</div>
      <div class="grid" style="gap:9px">
        <a class="quick-link" href="#/lab">${icon('network')} Vẽ sơ đồ tô pô mạng</a>
        <a class="quick-link" href="#/sim">${icon('zap')} Xem gói tin chạy qua 7 tầng OSI</a>
        <a class="quick-link" href="#/subnet">${icon('calc')} Tính subnet & CIDR</a>
        <a class="quick-link" href="#/assistant">${icon('chat')} Hỏi trợ lý AI về mạng</a>
      </div>
    </div>
  </div>`;
};

/* ---------- STUDENT: lessons list & detail ---------- */
VIEWS.lessons=async(_,s)=>{
  const [lessons,progress]=await Promise.all([mockApi.list('lessons'),mockApi.list('progress')]);
  const doneIds=new Set(progress.filter(p=>p.userId===s.id&&p.done).map(p=>p.lessonId));
  return `
  <div class="page-head"><div><h2>Bài học lý thuyết</h2><p>${lessons.length} chương · ${doneIds.size} đã hoàn thành</p></div></div>
  ${lessons.length?`<div class="grid grid-2">${lessons.map((l,i)=>`
    <div class="card card-hover lesson-card ${doneIds.has(l.id)?'done':''}" onclick="nav('lesson/${l.id}')">
      <div class="lesson-num">${doneIds.has(l.id)?icon('check'):i+1}</div>
      <div class="lesson-body"><h3>${esc(l.title)}</h3><p>${esc(l.summary)}</p>
        <div class="lesson-meta"><span class="badge badge-gray">${esc(l.chapter)}</span><span class="badge badge-cyan">${icon('clock')} ${l.duration} phút</span>${doneIds.has(l.id)?'<span class="badge badge-green">Đã hoàn thành</span>':'<span class="badge badge-blue">Chưa học</span>'}</div>
      </div>
    </div>`).join('')}</div>`:emptyHtml('Chưa có bài học nào','Giảng viên chưa đăng nội dung.')}`;
};
VIEWS.lesson=async(id,s)=>{
  const [l,progress]=await Promise.all([mockApi.get('lessons',id),mockApi.list('progress')]);
  if(!l)return `<div class="card">${emptyHtml('Bài học không tồn tại','Có thể đã bị xóa bởi giảng viên.')}<button class="btn btn-ghost btn-sm" onclick="nav('lessons')">${icon('arrowL')} Về danh sách</button></div>`;
  const p=progress.find(x=>x.userId===s.id&&x.lessonId===id&&x.done);
  return `
  <div class="page-head">
    <div><button class="btn btn-ghost btn-sm mb" onclick="nav('lessons')">${icon('arrowL')} Danh sách bài học</button>
      <h2>${esc(l.title)}</h2><p>${esc(l.chapter)} · ${l.duration} phút đọc</p></div>
    <div class="head-actions"><button class="btn ${p?'btn-green':'btn-primary'}" id="btn-done">${icon('check')} ${p?'Đã hoàn thành — bỏ đánh dấu':'Đánh dấu hoàn thành'}</button></div>
  </div>
  <div class="card"><div class="lesson-content">${safeHtml(l.content)}</div></div>`;
};
BINDS.lesson=async(id,s)=>{
  const content=$('.lesson-content');
  if(content){
    $$('table',content).forEach(t=>{const w=document.createElement('div');w.className='table-wrap';t.parentNode.insertBefore(w,t);w.appendChild(t)});
    const hs=$$('h3',content);
    if(hs.length>2){
      const toc=document.createElement('div');toc.className='lesson-toc';
      toc.innerHTML='<div class="toc-title">Mục lục</div>'+hs.map((h,i)=>`<a data-sec="${i}">${esc(h.textContent)}</a>`).join('');
      const intro=$('.lesson-intro',content);
      if(intro)intro.after(toc);else content.insertBefore(toc,content.firstChild);
      $$('a[data-sec]',toc).forEach(a=>a.onclick=e=>{e.preventDefault();hs[+a.dataset.sec].scrollIntoView({behavior:'smooth',block:'start'})});
    }
  }
  const btn=$('#btn-done');if(!btn)return;
  btn.onclick=async()=>{
    btn.disabled=true;
    const progress=await mockApi.list('progress');
    const p=progress.find(x=>x.userId===s.id&&x.lessonId===id);
    if(p&&p.done){await mockApi.update('progress',p.id,{done:false});toast('Đã bỏ đánh dấu hoàn thành','info')}
    else if(p){await mockApi.update('progress',p.id,{done:true});toast('Tuyệt vời! Đã hoàn thành bài học 🎉','success')}
    else{await mockApi.create('progress',{userId:s.id,lessonId:id,done:true});toast('Tuyệt vời! Đã hoàn thành bài học 🎉','success')}
    render();
  };
};

/* ---------- STUDENT: subnet calculator ---------- */
const ipToInt=ip=>ip.split('.').reduce((a,o)=>(a<<8|+o)>>>0,0);
const intToIp=n=>[24,16,8,0].map(s=>(n>>>s)&255).join('.');
const toBin=n=>[24,16,8,0].map(s=>((n>>>s)&255).toString(2).padStart(8,'0')).join('.');
function validIp(ip){const m=ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);return m&&m.slice(1).every(o=>+o<=255)}
VIEWS.subnet=async()=>`
  <div class="page-head"><div><h2>Máy tính Subnet / CIDR</h2><p>Nhập địa chỉ IP và prefix để xem network, broadcast, dải host và giải thích từng bước.</p></div></div>
  <div class="subnet-layout">
    <div class="card">
      <div class="card-title">${icon('calc')} Thông số đầu vào</div>
      <div class="field" id="f-ip"><label>Địa chỉ IP <span style="color:var(--red)">*</span></label><input id="sn-ip" class="mono" value="192.168.1.10" placeholder="VD: 192.168.1.10"><div class="err"></div></div>
      <div class="field" id="f-pfx"><label>Prefix (CIDR) <span style="color:var(--red)">*</span></label><input id="sn-pfx" type="number" min="0" max="32" value="24"><div class="err"></div></div>
      <div class="field"><label>Hoặc nhập nhanh CIDR</label><input id="sn-cidr" class="mono" placeholder="VD: 10.0.0.5/22 rồi Enter"></div>
      <button class="btn btn-primary btn-block" id="sn-calc">${icon('zap')} Tính toán</button>
      <div class="divider"></div>
      <p class="small text-muted mb">Ví dụ mẫu:</p>
      <div class="chat-chips" style="padding:0">
        <button class="chip" data-ex="192.168.1.10/24">192.168.1.10/24</button>
        <button class="chip" data-ex="172.16.5.4/20">172.16.5.4/20</button>
        <button class="chip" data-ex="10.0.0.130/26">10.0.0.130/26</button>
        <button class="chip" data-ex="192.168.0.1/30">192.168.0.1/30</button>
      </div>
    </div>
    <div id="sn-out"></div>
  </div>`;
BINDS.subnet=async()=>{
  const calc=()=>{
    const ip=$('#sn-ip').value.trim(),pfxRaw=$('#sn-pfx').value.trim();
    let ok=true;
    const fi=$('#f-ip'),fp=$('#f-pfx');
    fi.classList.remove('invalid');fp.classList.remove('invalid');
    if(!validIp(ip)){$('.err',fi).textContent='IP không hợp lệ (4 octet 0–255).';fi.classList.add('invalid');ok=false}
    const pfx=Number(pfxRaw);
    if(pfxRaw===''||isNaN(pfx)||pfx<0||pfx>32||!Number.isInteger(pfx)){$('.err',fp).textContent='Prefix phải là số nguyên 0–32.';fp.classList.add('invalid');ok=false}
    if(!ok){$('#sn-out').innerHTML='';return}
    const ipInt=ipToInt(ip);
    const mask=pfx===0?0:(0xFFFFFFFF<<(32-pfx))>>>0;
    const wildcard=(~mask)>>>0;
    const network=(ipInt&mask)>>>0;
    const broadcast=(network|wildcard)>>>0;
    const total=Math.pow(2,32-pfx);
    let hosts,first,last,hostNote;
    if(pfx===32){hosts=1;first=last=network;hostNote='/32 là địa chỉ đơn (host route), không có khái niệm network/broadcast riêng.'}
    else if(pfx===31){hosts=2;first=network;last=broadcast;hostNote='/31 theo RFC 3021 dùng cho liên kết điểm-điểm: cả 2 địa chỉ đều gán được cho host.'}
    else{hosts=total-2;first=(network+1)>>>0;last=(broadcast-1)>>>0;hostNote='Trừ 2 địa chỉ đặc biệt: network (bit host = 0 hết) và broadcast (bit host = 1 hết).'}
    const o1=ipInt>>>24;
    const cls=o1<128?'A':o1<192?'B':o1<224?'C':o1<240?'D (multicast)':'E (dự phòng)';
    const top12=ipInt>>>20;
    const isPrivate=o1===10||(top12>=2753&&top12<=2767)||((ipInt>>>16)===49320);
    $('#sn-out').innerHTML=`
    <div class="card mb">
      <div class="card-title">${icon('check')} Kết quả cho <span class="mono" style="color:var(--primary)">${esc(ip)}/${pfx}</span></div>
      <div class="subnet-results">
        <div class="subnet-item"><div class="k">Network address</div><div class="v" style="color:var(--primary)">${intToIp(network)}</div></div>
        <div class="subnet-item"><div class="k">Broadcast address</div><div class="v" style="color:var(--pink)">${intToIp(broadcast)}</div></div>
        <div class="subnet-item"><div class="k">Subnet mask</div><div class="v">${intToIp(mask)}</div></div>
        <div class="subnet-item"><div class="k">Wildcard mask</div><div class="v">${intToIp(wildcard)}</div></div>
        <div class="subnet-item"><div class="k">Dải host khả dụng</div><div class="v" style="color:var(--green);font-size:13.5px">${intToIp(first)} → ${intToIp(last)}</div></div>
        <div class="subnet-item"><div class="k">Số host dùng được</div><div class="v" style="color:var(--amber)">${hosts.toLocaleString('vi-VN')}</div></div>
        <div class="subnet-item"><div class="k">Tổng địa chỉ trong khối</div><div class="v">${total.toLocaleString('vi-VN')}</div></div>
        <div class="subnet-item"><div class="k">Loại</div><div class="v" style="font-size:13.5px">Class ${cls} · ${isPrivate?'Private (RFC 1918)':'Public'}</div></div>
      </div>
    </div>
    <div class="card">
      <div class="card-title">${icon('book')} Giải thích từng bước</div>
      <div class="subnet-steps">
        <div class="subnet-step"><div><b>Chuyển IP sang nhị phân</b><br><span class="mono">${toBin(ipInt)}</span><br><span class="small text-muted">Mỗi octet 8 bit, tổng 32 bit.</span></div></div>
        <div class="subnet-step"><div><b>Tạo subnet mask từ /${pfx}</b><br><span class="mono">${toBin(mask)}</span><br><span class="small text-muted">${pfx} bit 1 liên tiếp (phần mạng) + ${32-pfx} bit 0 (phần host) = ${intToIp(mask)}.</span></div></div>
        <div class="subnet-step"><div><b>AND từng bit: IP & Mask → Network</b><br><span class="mono">${toBin(network)}</span><br><span class="small text-muted">Bit host bị "che" về 0 → <b class="mono">${intToIp(network)}</b>.</span></div></div>
        <div class="subnet-step"><div><b>Đặt toàn bộ bit host = 1 → Broadcast</b><br><span class="mono">${toBin(broadcast)}</span><br><span class="small text-muted">Network OR Wildcard → <b class="mono">${intToIp(broadcast)}</b>.</span></div></div>
        <div class="subnet-step"><div><b>Tính số host: 2<sup>${32-pfx}</sup> − ${pfx>=31?0:2} = ${hosts.toLocaleString('vi-VN')}</b><br><span class="small text-muted">${hostNote}</span></div></div>
        <div class="subnet-step"><div><b>Dải host khả dụng</b><br><span class="mono">${intToIp(first)} → ${intToIp(last)}</span><br><span class="small text-muted">${pfx>=31?'Trường hợp đặc biệt /31 hoặc /32.':'Từ network + 1 đến broadcast − 1.'}</span></div></div>
      </div>
    </div>`;
  };
  $('#sn-calc').onclick=calc;
  $('#sn-cidr').addEventListener('keydown',e=>{
    if(e.key!=='Enter')return;
    const m=e.target.value.trim().match(/^(.+)\/(\d+)$/);
    if(m){$('#sn-ip').value=m[1];$('#sn-pfx').value=m[2];calc()}
    else toast('Định dạng CIDR: IP/prefix, ví dụ 10.0.0.5/22','error');
  });
  $$('.chip[data-ex]').forEach(c=>c.onclick=()=>{const [ip,p]=c.dataset.ex.split('/');$('#sn-ip').value=ip;$('#sn-pfx').value=p;calc()});
  calc();
};

/* ---------- STUDENT: topology lab ---------- */
const DEV_TYPES={
  pc:{label:'PC',color:'var(--primary)',hex:'#2563eb'},
  laptop:{label:'Laptop',color:'var(--primary)',hex:'#2563eb'},
  switch:{label:'Switch',color:'var(--cyan)',hex:'#0891b2'},
  router:{label:'Router',color:'var(--violet)',hex:'#7c3aed'},
  server:{label:'Server',color:'var(--green)',hex:'#059669'},
  firewall:{label:'Firewall',color:'var(--red)',hex:'#dc2626'},
  printer:{label:'Printer',color:'var(--amber)',hex:'#d97706'},
  ap:{label:'Access Point',color:'var(--cyan)',hex:'#0891b2'},
  internet:{label:'Internet',color:'var(--primary)',hex:'#2563eb'}
};
function devGlyph(type){
  const c=DEV_TYPES[type].hex;
  const g={
    pc:`<rect x="-14" y="-16" width="28" height="18" rx="3" fill="none" stroke="${c}" stroke-width="2"/><line x1="-6" y1="7" x2="6" y2="7" stroke="${c}" stroke-width="2"/><line x1="0" y1="2" x2="0" y2="7" stroke="${c}" stroke-width="2"/>`,
    switch:`<rect x="-16" y="-9" width="32" height="18" rx="4" fill="none" stroke="${c}" stroke-width="2"/><path d="M-9 -3 h12 m-3 -3 l3 3 -3 3 M9 3 h-12 m3 -3 l-3 3 3 3" fill="none" stroke="${c}" stroke-width="1.8"/>`,
    router:`<circle cx="0" cy="0" r="14" fill="none" stroke="${c}" stroke-width="2"/><path d="M-7 -4 h9 m-3 -3 l3 3 -3 3 M7 4 h-9 m3 -3 l-3 3 3 3" fill="none" stroke="${c}" stroke-width="1.8"/>`,
    server:`<rect x="-11" y="-16" width="22" height="10" rx="2" fill="none" stroke="${c}" stroke-width="2"/><rect x="-11" y="-3" width="22" height="10" rx="2" fill="none" stroke="${c}" stroke-width="2"/><circle cx="-6" cy="-11" r="1.4" fill="${c}"/><circle cx="-6" cy="2" r="1.4" fill="${c}"/>`,
    laptop:`<path d="M-13 -15 Q-13 -18 -10 -18 H10 Q13 -18 13 -15 V1 H-13Z M-18 5 H18 L14 10 H-14Z" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/>`,
    firewall:`<path d="M-15 -15 H15 V15 H-15Z M-15 -5 H15 M-15 5 H15 M-5 -15 V-5 M5 -5 V5 M-5 5 V15" fill="none" stroke="${c}" stroke-width="2"/>`,
    printer:`<rect x="-15" y="-7" width="30" height="19" rx="3" fill="none" stroke="${c}" stroke-width="2"/><path d="M-10 -7 V-15 H10 V-7 M-9 3 H9 V15 H-9Z" fill="none" stroke="${c}" stroke-width="2"/>`,
    ap:`<path d="M-14 2 Q0 -12 14 2 M-9 7 Q0 -2 9 7 M0 11 V13" fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round"/><circle cx="0" cy="-3" r="2" fill="${c}"/>`,
    internet:`<circle cx="0" cy="0" r="15" fill="none" stroke="${c}" stroke-width="2"/><path d="M-14 0 H14 M0 -14 Q-8 0 0 14 Q8 0 0 -14 M-10 -9 Q0 -4 10 -9 M-10 9 Q0 4 10 9" fill="none" stroke="${c}" stroke-width="1.5"/>`
  };
  return g[type];
}
let labState=null;
function labAdj(){const m={};labState.devices.forEach(d=>m[d.id]=[]);labState.links.forEach(l=>{if(m[l.a]&&m[l.b]){m[l.a].push(l.b);m[l.b].push(l.a)}});return m}
function labPath(a,b){
  const adj=labAdj(),q=[[a]],seen=new Set([a]);
  while(q.length){const p=q.shift();const last=p[p.length-1];
    if(last===b)return p;
    for(const n of adj[last]||[])if(!seen.has(n)){seen.add(n);q.push([...p,n])}}
  return null;
}
async function saveLab(){
  const data={devices:labState.devices,links:labState.links};
  const existing=mockApi._db().lab.find(x=>x.id==='topo');
  if(existing)await mockApi.update('lab','topo',data);
  else await mockApi.create('lab',{id:'topo',...data});
}
VIEWS.lab=async()=>{
  const rec=(await mockApi.list('lab')).find(x=>x.id==='topo');
  labState={devices:rec?rec.devices:[],links:rec?rec.links:[],mode:'move',selected:null,wireFrom:null};
  return `
  <div class="page-head"><div><h2>Lab vẽ tô pô mạng</h2><p>Kéo thiết bị từ bảng công cụ vào canvas, nối dây, đặt IP rồi kiểm tra kết nối. Sơ đồ tự động lưu.</p></div></div>
  <div class="lab-toolbar">
    <div class="palette">
      ${Object.entries(DEV_TYPES).map(([t,d])=>`<div class="pal-item" draggable="true" data-type="${t}" title="Kéo vào canvas hoặc bấm để thêm"><svg viewBox="-20 -20 40 40">${devGlyph(t)}</svg>${d.label}</div>`).join('')}
    </div>
    <div class="sep"></div>
    <button class="tool-btn active" data-mode="move">${icon('move')} Di chuyển</button>
    <button class="tool-btn" data-mode="wire">${icon('link')} Nối dây</button>
    <button class="tool-btn" data-mode="delete">${icon('trash')} Xóa</button>
    <div class="sep"></div>
    <button class="btn btn-soft btn-sm" id="lab-sample">${icon('zap')} Mạng mẫu</button>
    <button class="btn btn-danger btn-sm" id="lab-clear">${icon('trash')} Xóa hết</button>
  </div>
  <div class="lab-layout">
    <div id="lab-canvas-wrap"><svg id="lab-svg" viewBox="0 0 900 480"></svg></div>
    <div class="lab-side">
      <div class="card mb" id="lab-editor">
        <div class="card-title">${icon('edit')} Thuộc tính thiết bị</div>
        <p class="small text-muted">Bấm vào một thiết bị (chế độ Di chuyển) để sửa tên và địa chỉ IP.</p>
      </div>
      <div class="card">
        <div class="card-title">${icon('wifi')} Kiểm tra kết nối</div>
        <div class="field"><label>Máy gửi</label><select id="ping-a"></select></div>
        <div class="field"><label>Máy nhận</label><select id="ping-b"></select></div>
        <button class="btn btn-primary btn-block" id="ping-btn">${icon('zap')} Kiểm tra kết nối</button>
        <div class="ping-result" id="ping-result"></div>
      </div>
    </div>
  </div>`;
};
BINDS.lab=async()=>{
  const svg=$('#lab-svg');
  const svgPoint=e=>{const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;const m=svg.getScreenCTM();return m?pt.matrixTransform(m.inverse()):{x:pt.x,y:pt.y}};
  function drawLab(){
    const links=labState.links.map((l,i)=>{
      const a=labState.devices.find(d=>d.id===l.a),b=labState.devices.find(d=>d.id===l.b);
      if(!a||!b)return '';
      return `<line class="lab-link" data-link="${i}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><line class="lab-link-hit" data-linkhit="${i}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
    }).join('');
    const devs=labState.devices.map(d=>`
      <g class="lab-dev ${labState.selected===d.id||labState.wireFrom===d.id?'selected':''}" data-dev="${d.id}" transform="translate(${d.x},${d.y})">
        <rect class="dev-box" x="-42" y="-30" width="84" height="60" rx="13" fill="var(--surface)" stroke="${DEV_TYPES[d.type].hex}" stroke-width="2"/>
        <g transform="translate(0,-2)">${devGlyph(d.type)}</g>
        <text class="dev-label" text-anchor="middle" y="46">${esc(d.name)}</text>
        <text class="dev-ip" text-anchor="middle" y="61">${esc(d.ip||'chưa đặt IP')}</text>
      </g>`).join('');
    const hint=labState.devices.length?'':`<text x="450" y="230" text-anchor="middle" fill="var(--faint)" font-size="15" font-weight="600">Kéo PC / Switch / Router / Server từ thanh công cụ vào đây</text><text x="450" y="255" text-anchor="middle" fill="var(--faint)" font-size="12">(hoặc bấm vào thiết bị trên thanh công cụ để thêm nhanh)</text>`;
    svg.innerHTML=links+devs+hint;
    refreshPingSelects();
  }
  function refreshPingSelects(){
    const opts=labState.devices.map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join('');
    const a=$('#ping-a'),b=$('#ping-b');
    const av=a.value,bv=b.value;
    a.innerHTML=opts;b.innerHTML=opts;
    if(labState.devices.some(d=>d.id===av))a.value=av;
    if(labState.devices.some(d=>d.id===bv))b.value=bv;
    else if(labState.devices.length>1)b.value=labState.devices[1].id;
  }
  function updatePositions(){
    labState.devices.forEach(d=>{const g=$(`[data-dev="${d.id}"]`,svg);if(g)g.setAttribute('transform',`translate(${d.x},${d.y})`)});
    labState.links.forEach((l,i)=>{
      const a=labState.devices.find(d=>d.id===l.a),b=labState.devices.find(d=>d.id===l.b);if(!a||!b)return;
      $$(`[data-link="${i}"],[data-linkhit="${i}"]`,svg).forEach(el=>{el.setAttribute('x1',a.x);el.setAttribute('y1',a.y);el.setAttribute('x2',b.x);el.setAttribute('y2',b.y)});
    });
  }
  function addDevice(type,x,y){
    const count=labState.devices.filter(d=>d.type===type).length+1;
    const defIp={pc:'192.168.1.'+(9+count)+'/24',laptop:'192.168.1.'+(19+count)+'/24',server:'192.168.1.100/24',router:'192.168.1.1/24',switch:'',firewall:'',printer:'192.168.1.50/24',ap:'192.168.1.2/24',internet:''};
    labState.devices.push({id:uid(),type,name:DEV_TYPES[type].label+' '+count,x:Math.round(Math.min(850,Math.max(50,x))),y:Math.round(Math.min(410,Math.max(45,y))),ip:defIp[type]||''});
    drawLab();saveLab();
    toast(`Đã thêm ${DEV_TYPES[type].label} ${count}`,'success');
  }
  function openEditor(d){
    labState.selected=d.id;drawLab();
    $('#lab-editor').innerHTML=`
      <div class="card-title">${icon('edit')} ${esc(DEV_TYPES[d.type].label)}</div>
      <div class="field" id="ed-name-f"><label>Tên thiết bị</label><input id="ed-name" value="${esc(d.name)}"><div class="err"></div></div>
      <div class="field" id="ed-ip-f"><label>Địa chỉ IP/prefix</label><input id="ed-ip" class="mono" value="${esc(d.ip||'')}" placeholder="VD: 192.168.1.10/24"><div class="err"></div><div class="hint" style="margin-top:4px">Switch lớp 2 không cần IP. Để trống nếu không dùng.</div></div>
      <button class="btn btn-primary btn-sm btn-block" id="ed-apply">${icon('check')} Áp dụng</button>`;
    $('#ed-apply').onclick=()=>{
      const name=$('#ed-name').value.trim();
      const ip=$('#ed-ip').value.trim();
      let ok=true;
      const nf=$('#ed-name-f'),iff=$('#ed-ip-f');
      nf.classList.remove('invalid');iff.classList.remove('invalid');
      if(!name){$('.err',nf).textContent='Tên không được trống.';nf.classList.add('invalid');ok=false}
      if(ip){const m=ip.match(/^(.+)\/(\d+)$/);
        if(!m||!validIp(m[1])||+m[2]>32){$('.err',iff).textContent='Định dạng IP/prefix không hợp lệ (VD 192.168.1.10/24).';iff.classList.add('invalid');ok=false}}
      if(!ok)return;
      d.name=name;d.ip=ip;drawLab();saveLab();toast('Đã cập nhật thiết bị','success');
    };
  }
  /* palette: click + drag */
  $$('.pal-item').forEach(p=>{
    p.addEventListener('click',()=>addDevice(p.dataset.type,120+Math.random()*640,90+Math.random()*280));
    p.addEventListener('dragstart',e=>e.dataTransfer.setData('text/plain',p.dataset.type));
  });
  const wrap=$('#lab-canvas-wrap');
  wrap.addEventListener('dragover',e=>e.preventDefault());
  wrap.addEventListener('drop',e=>{
    e.preventDefault();
    const type=e.dataTransfer.getData('text/plain');
    if(!DEV_TYPES[type])return;
    const pt=svgPoint(e);addDevice(type,pt.x,pt.y);
  });
  /* modes */
  $$('.tool-btn[data-mode]').forEach(b=>b.onclick=()=>{
    labState.mode=b.dataset.mode;labState.wireFrom=null;
    $$('.tool-btn[data-mode]').forEach(x=>x.classList.toggle('active',x===b));
    drawLab();
    if(b.dataset.mode==='wire')toast('Bấm lần lượt 2 thiết bị để nối dây','info');
    if(b.dataset.mode==='delete')toast('Bấm thiết bị hoặc dây để xóa','info');
  });
  /* device interaction: drag / click */
  let drag=null;
  svg.addEventListener('pointerdown',e=>{
    const g=e.target.closest('.lab-dev');if(!g)return;
    const d=labState.devices.find(x=>x.id===g.dataset.dev);if(!d)return;
    if(labState.mode==='move'){
      const pt=svgPoint(e);
      drag={d,dx:pt.x-d.x,dy:pt.y-d.y,moved:false};
      try{svg.setPointerCapture(e.pointerId)}catch(err){}
    }
  });
  svg.addEventListener('pointermove',e=>{
    if(!drag)return;
    const pt=svgPoint(e);
    const nx=Math.min(850,Math.max(50,pt.x-drag.dx)),ny=Math.min(410,Math.max(45,pt.y-drag.dy));
    if(Math.abs(nx-drag.d.x)>2||Math.abs(ny-drag.d.y)>2)drag.moved=true;
    drag.d.x=Math.round(nx);drag.d.y=Math.round(ny);
    updatePositions();
  });
  svg.addEventListener('pointerup',e=>{
    if(drag){
      const d=drag.d,moved=drag.moved;drag=null;
      if(moved){saveLab()}
      else openEditor(d);
      return;
    }
    const g=e.target.closest('.lab-dev');
    const lh=e.target.closest('.lab-link-hit');
    if(labState.mode==='wire'&&g){
      const id=g.dataset.dev;
      if(!labState.wireFrom){labState.wireFrom=id;drawLab();toast('Đã chọn đầu dây, bấm thiết bị thứ hai','info')}
      else if(labState.wireFrom===id){labState.wireFrom=null;drawLab()}
      else{
        const exists=labState.links.some(l=>(l.a===labState.wireFrom&&l.b===id)||(l.b===labState.wireFrom&&l.a===id));
        if(exists)toast('Hai thiết bị này đã được nối','error');
        else{labState.links.push({a:labState.wireFrom,b:id});saveLab();toast('Đã nối dây thành công','success')}
        labState.wireFrom=null;drawLab();
      }
    }else if(labState.mode==='delete'){
      if(g){const id=g.dataset.dev;labState.devices=labState.devices.filter(d=>d.id!==id);labState.links=labState.links.filter(l=>l.a!==id&&l.b!==id);if(labState.selected===id)labState.selected=null;drawLab();saveLab();toast('Đã xóa thiết bị','info')}
      else if(lh){labState.links.splice(+lh.dataset.linkhit,1);drawLab();saveLab();toast('Đã xóa dây nối','info')}
    }
  });
  /* sample & clear */
  $('#lab-sample').onclick=()=>{
    labState.devices=[
      {id:'d1',type:'pc',name:'PC 1',x:110,y:110,ip:'192.168.1.10/24'},
      {id:'d2',type:'pc',name:'PC 2',x:110,y:330,ip:'192.168.1.11/24'},
      {id:'d3',type:'switch',name:'Switch 1',x:330,y:220,ip:''},
      {id:'d4',type:'router',name:'Router 1',x:540,y:220,ip:'192.168.1.1/24'},
      {id:'d5',type:'switch',name:'Switch 2',x:720,y:220,ip:''},
      {id:'d6',type:'server',name:'Server 1',x:840,y:110,ip:'10.0.0.20/24'}
    ];
    labState.links=[{a:'d1',b:'d3'},{a:'d2',b:'d3'},{a:'d3',b:'d4'},{a:'d4',b:'d5'},{a:'d5',b:'d6'}];
    labState.selected=null;labState.wireFrom=null;
    drawLab();saveLab();toast('Đã nạp mạng mẫu: 2 PC → Switch → Router → Switch → Server','success');
  };
  $('#lab-clear').onclick=()=>openConfirm('Xóa toàn bộ sơ đồ?','Tất cả thiết bị và dây nối sẽ bị xóa. Thao tác này không hoàn tác được.',async()=>{
    labState.devices=[];labState.links=[];labState.selected=null;drawLab();await saveLab();toast('Đã xóa toàn bộ sơ đồ','info');
  });
  /* ping check */
  $('#ping-btn').onclick=()=>{
    const res=$('#ping-result');
    const aId=$('#ping-a').value,bId=$('#ping-b').value;
    const A=labState.devices.find(d=>d.id===aId),B=labState.devices.find(d=>d.id===bId);
    $$('.lab-link',svg).forEach(l=>l.classList.remove('ok','bad'));
    const show=(cls,msg)=>{res.className='ping-result '+cls;res.innerHTML=msg};
    if(!A||!B){show('bad','Cần ít nhất 2 thiết bị trên canvas để kiểm tra.');return}
    if(A.id===B.id){show('warn','Hãy chọn hai thiết bị khác nhau.');return}
    const path=labPath(A.id,B.id);
    const markPath=cls=>{for(let i=0;i<path.length-1;i++){const idx=labState.links.findIndex(l=>(l.a===path[i]&&l.b===path[i+1])||(l.b===path[i]&&l.a===path[i+1]));if(idx>=0){const el=$(`[data-link="${idx}"]`,svg);if(el)el.classList.add(cls)}}};
    if(!path){markPath('bad');show('bad',`${icon('x')} <b>Không có đường đi vật lý</b> giữa ${esc(A.name)} và ${esc(B.name)}. Hãy nối dây tạo thành đường liên tục.`);return}
    const pathNames=path.map(id=>labState.devices.find(d=>d.id===id).name).join(' → ');
    if(!A.ip||!B.ip){markPath('bad');show('bad',`${icon('alert')} Có đường đi (${esc(pathNames)}) nhưng ${!A.ip?esc(A.name):esc(B.name)} chưa được đặt IP.`);return}
    const [ipA,pA]=A.ip.split('/'),[ipB,pB]=B.ip.split('/');
    const maskA=pA===0?0:(0xFFFFFFFF<<(32-+pA))>>>0;
    const sameNet=+pA===+pB&&((ipToInt(ipA)&maskA)>>>0)===((ipToInt(ipB)&maskA)>>>0);
    const routers=path.slice(1,-1).map(id=>labState.devices.find(d=>d.id===id)).filter(d=>d.type==='router');
    if(sameNet&&routers.length===0){markPath('ok');show('ok',`${icon('check')} <b>Thành công!</b> ${esc(pathNames)}<br>Hai máy cùng subnet ${esc(ipA.split('.').slice(0,3).join('.'))}.0/${pA}, thông nhau qua tầng 2 (switch). ICMP echo request → reply OK.`)}
    else if(sameNet&&routers.length>0){markPath('ok');show('warn',`${icon('alert')} <b>Thông nhưng bất thường:</b> ${esc(pathNames)}<br>Hai máy cùng subnet nhưng đường đi vòng qua router — thực tế nên nối cùng mạng LAN để switch chuyển tiếp trực tiếp.`)}
    else if(!sameNet&&routers.length>0){markPath('ok');show('ok',`${icon('check')} <b>Thành công!</b> ${esc(pathNames)}<br>Khác subnet (${esc(A.ip)} ↔ ${esc(B.ip)}) nhưng có router định tuyến ở giữa. Gói tin đi qua tầng 3, TTL giảm mỗi hop.`)}
    else{markPath('bad');show('bad',`${icon('x')} <b>Thất bại:</b> ${esc(pathNames)}<br>Hai máy khác subnet (${esc(A.ip)} ↔ ${esc(B.ip)}) nhưng không có router trên đường đi. Switch lớp 2 không thể chuyển tiếp giữa hai mạng IP khác nhau.`)}
  };
  drawLab();
};

/* ---------- STUDENT: packet simulation ---------- */
const SIM_NODES=[
  {id:'PCA',type:'pc',name:'PC A',x:95,y:105,ip:'192.168.1.10/24'},
  {id:'PCB',type:'pc',name:'PC B',x:95,y:235,ip:'192.168.1.11/24'},
  {id:'SW1',type:'switch',name:'Switch 1',x:300,y:170,ip:'L2 · bảng MAC'},
  {id:'R1',type:'router',name:'Router 1',x:500,y:170,ip:'.1 ↔ 10.0.0.1'},
  {id:'SW2',type:'switch',name:'Switch 2',x:700,y:170,ip:'L2 · bảng MAC'},
  {id:'SRV',type:'server',name:'Server',x:880,y:170,ip:'10.0.0.20/24'}
];
const SIM_LINKS=[['PCA','SW1'],['PCB','SW1'],['SW1','R1'],['R1','SW2'],['SW2','SRV']];
const OSI_LAYERS=[
  {n:7,name:'Ứng dụng',enc:'Tạo dữ liệu (HTTP GET)',dec:'Đọc dữ liệu ứng dụng'},
  {n:6,name:'Trình diễn',enc:'Mã hóa / định dạng (TLS)',dec:'Giải mã / định dạng'},
  {n:5,name:'Phiên',enc:'Thiết lập phiên hội thoại',dec:'Đóng phiên hội thoại'},
  {n:4,name:'Giao vận',enc:'+ Header TCP → Segment',dec:'Kiểm tra cổng, gỡ TCP'},
  {n:3,name:'Mạng',enc:'+ Header IP → Packet',dec:'Kiểm tra IP đích, gỡ IP'},
  {n:2,name:'Liên kết',enc:'+ Header MAC, FCS → Frame',dec:'Kiểm tra FCS, gỡ MAC'},
  {n:1,name:'Vật lý',enc:'Chuyển thành bit → tín hiệu',dec:'Thu tín hiệu → bit'}
];
let simState=null;
function simPath(a,b){
  const adj={};SIM_NODES.forEach(n=>adj[n.id]=[]);
  SIM_LINKS.forEach(([x,y])=>{adj[x].push(y);adj[y].push(x)});
  const q=[[a]],seen=new Set([a]);
  while(q.length){const p=q.shift();const last=p[p.length-1];
    if(last===b)return p;
    for(const n of adj[last])if(!seen.has(n)){seen.add(n);q.push([...p,n])}}
  return [a,b];
}
function buildSimSteps(sender,receiver){
  const path=simPath(sender,receiver);
  const steps=[];
  OSI_LAYERS.forEach(l=>steps.push({node:sender,layer:l.n,dir:'enc',log:`${SIM_NODES.find(n=>n.id===sender).name} · Tầng ${l.n} (${l.name}): ${l.enc}`}));
  path.slice(1,-1).forEach(id=>{
    const n=SIM_NODES.find(x=>x.id===id);
    if(n.type==='router')steps.push({node:id,layer:3,dir:'mid',log:`${n.name} · Tầng 3: gỡ frame, tra bảng định tuyến, TTL − 1, đóng frame mới sang mạng kế tiếp`});
    else steps.push({node:id,layer:2,dir:'mid',log:`${n.name} · Tầng 2: tra bảng MAC, chuyển tiếp frame tới cổng đích (không đổi header IP)`});
  });
  [...OSI_LAYERS].reverse().forEach(l=>steps.push({node:receiver,layer:l.n,dir:'dec',log:`${SIM_NODES.find(n=>n.id===receiver).name} · Tầng ${l.n} (${l.name}): ${l.dec}`}));
  return steps;
}
VIEWS.sim=async()=>{
  simState={sender:'PCA',receiver:'SRV',steps:buildSimSteps('PCA','SRV'),idx:-1,playing:false,timer:null,raf:null,pending:null,speed:1,px:95,py:105};
  const opts=SIM_NODES.map(n=>`<option value="${n.id}">${n.name} (${n.ip})</option>`).join('');
  return `
  <div class="page-head"><div><h2>Mô phỏng luồng gói tin</h2><p>Gói tin đi từ máy gửi qua từng thiết bị đến máy nhận — xem đóng gói / giải đóng gói qua 7 tầng OSI.</p></div></div>
  <div class="sim-layout">
    <div>
      <div class="card mb" style="padding:16px">
        <div class="field-row">
          <div class="field" style="margin:0"><label>Máy gửi</label><select id="sim-from">${opts}</select></div>
          <div class="field" style="margin:0"><label>Máy nhận</label><select id="sim-to">${opts}</select></div>
        </div>
      </div>
      <div class="card" style="padding:0;overflow:hidden">
        <svg id="sim-svg" viewBox="0 0 960 300"></svg>
        <div class="sim-controls">
          <button class="btn btn-primary btn-sm" id="sim-play">${icon('play')} Play</button>
          <button class="btn btn-ghost btn-sm" id="sim-step">${icon('step')} Step</button>
          <button class="btn btn-ghost btn-sm" id="sim-reset">${icon('refresh')} Reset</button>
          <div class="sep" style="width:1px;height:24px;background:var(--border2)"></div>
          <span class="small" style="font-weight:700">Tốc độ</span>
          <input type="range" id="sim-speed" min="0.5" max="3" step="0.5" value="1">
          <span class="small mono" id="sim-speed-lbl" style="font-weight:700;color:var(--primary)">1.0×</span>
          <span class="grow"></span>
          <span class="small text-muted" id="sim-progress">Bước 0 / ${simState.steps.length}</span>
        </div>
      </div>
      <div class="card mt">
        <div class="card-title">${icon('file')} Nhật ký sự kiện</div>
        <div class="sim-log" id="sim-log"><div>Sẵn sàng. Bấm <b>Play</b> để chạy toàn bộ, hoặc <b>Step</b> để đi từng bước.</div></div>
      </div>
    </div>
    <div class="card">
      <div class="card-title">${icon('book')} Đóng gói / Giải đóng gói OSI</div>
      <div class="table-wrap" style="border-radius:11px">
        <table class="osi-table">
          <thead><tr><th>Tầng</th><th>Bên gửi ↓</th><th>Bên nhận ↑</th></tr></thead>
          <tbody>
          ${OSI_LAYERS.map(l=>`<tr id="osi-row-${l.n}"><td class="osi-layer">${l.n} · ${l.name}</td><td id="osi-enc-${l.n}">${l.enc}</td><td id="osi-dec-${l.n}">${l.dec}</td></tr>`).join('')}
          </tbody>
        </table>
      </div>
      <div class="note mt small" style="background:var(--blue-bg);border-left:4px solid var(--primary);border-radius:10px;padding:11px 13px">
        <b>Chú ý:</b> Switch chỉ xử lý đến <b>tầng 2</b> (MAC), Router xử lý đến <b>tầng 3</b> (IP). Chỉ hai máy đầu cuối đi qua đủ 7 tầng.
      </div>
    </div>
  </div>`;
};
BINDS.sim=async()=>{
  const svg=$('#sim-svg');
  $('#sim-from').value=simState.sender;$('#sim-to').value=simState.receiver;
  function drawSim(){
    const links=SIM_LINKS.map(([a,b])=>{
      const A=SIM_NODES.find(n=>n.id===a),B=SIM_NODES.find(n=>n.id===b);
      return `<line id="sl-${a}-${b}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}" stroke="var(--border2)" stroke-width="2.5"/>`;
    }).join('');
    const nodes=SIM_NODES.map(n=>`
      <g transform="translate(${n.x},${n.y})">
        <rect x="-40" y="-28" width="80" height="56" rx="12" fill="var(--surface)" stroke="${DEV_TYPES[n.type].hex}" stroke-width="2" id="sn-${n.id}"/>
        <g transform="translate(0,-2)">${devGlyph(n.type)}</g>
        <text class="dev-label" text-anchor="middle" y="44">${n.name}</text>
        <text class="dev-ip" text-anchor="middle" y="58">${n.ip}</text>
      </g>`).join('');
    svg.innerHTML=links+nodes+`<circle id="sim-packet" class="packet-dot" r="9" cx="${simState.px}" cy="${simState.py}" fill="var(--amber)" stroke="#fff" stroke-width="2.5"/>`;
  }
  const alive=()=>document.body.contains(svg);
  function stopTimers(){if(simState.timer){clearTimeout(simState.timer);simState.timer=null}if(simState.raf){cancelAnimationFrame(simState.raf);simState.raf=null}}
  function setPlayBtn(){const b=$('#sim-play');if(b)b.innerHTML=simState.playing?icon('pause')+' Pause':icon('play')+' Play'}
  function movePacket(tx,ty,dur,done){
    const pkt=$('#sim-packet',svg);
    simState.pending={tx,ty,done};
    const finish=()=>{simState.pending=null;done&&done()};
    if(document.hidden){simState.px=tx;simState.py=ty;if(pkt){pkt.setAttribute('cx',tx);pkt.setAttribute('cy',ty)}finish();return}
    const sx=simState.px,sy=simState.py,t0=performance.now();
    const tick=t=>{
      if(!alive()){stopTimers();return}
      const k=Math.min(1,(t-t0)/dur);
      const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
      simState.px=sx+(tx-sx)*e;simState.py=sy+(ty-sy)*e;
      if(pkt){pkt.setAttribute('cx',simState.px);pkt.setAttribute('cy',simState.py)}
      if(k<1)simState.raf=requestAnimationFrame(tick);
      else{simState.raf=null;finish()}
    };
    simState.raf=requestAnimationFrame(tick);
  }
  function fastForward(){
    if(simState.raf&&simState.pending){
      cancelAnimationFrame(simState.raf);simState.raf=null;
      const p=simState.pending;
      simState.px=p.tx;simState.py=p.ty;
      const pkt=$('#sim-packet',svg);if(pkt){pkt.setAttribute('cx',p.tx);pkt.setAttribute('cy',p.ty)}
      simState.pending=null;p.done&&p.done();
    }
  }
  function highlight(step){
    $$('.osi-cell-active',svg.ownerDocument).forEach(c=>c.classList.remove('osi-cell-active'));
    OSI_LAYERS.forEach(l=>{
      const enc=$('#osi-enc-'+l.n),dec=$('#osi-dec-'+l.n);
      if(!enc)return;
      if(step.dir==='enc'&&l.n>=step.layer)enc.classList.add('osi-cell-done');
      if(step.dir==='dec'&&l.n<=step.layer)dec.classList.add('osi-cell-done');
      if(l.n===step.layer){
        if(step.dir==='enc')enc.classList.add('osi-cell-active');
        else if(step.dir==='dec')dec.classList.add('osi-cell-active');
        else{enc.classList.add('osi-cell-active');dec.classList.add('osi-cell-active')}
      }
    });
    SIM_NODES.forEach(n=>{const r=$('#sn-'+n.id,svg);if(r)r.setAttribute('stroke',n.id===step.node?'var(--amber)':DEV_TYPES[n.type].hex);if(r)r.setAttribute('stroke-width',n.id===step.node?3.5:2)});
  }
  function log(msg){
    const el=$('#sim-log');if(!el)return;
    const d=document.createElement('div');d.innerHTML=esc(msg);el.appendChild(d);el.scrollTop=el.scrollHeight;
  }
  function runStep(cb){
    if(!alive())return;
    simState.idx++;
    if(simState.idx>=simState.steps.length){
      simState.playing=false;setPlayBtn();
      log('✅ Hoàn tất! Gói tin đã được giải đóng gói đầy đủ tại máy nhận.');
      toast('Mô phỏng hoàn tất — gói tin đến đích!','success');
      return;
    }
    const st=simState.steps[simState.idx];
    const node=SIM_NODES.find(n=>n.id===st.node);
    $('#sim-progress').textContent=`Bước ${simState.idx+1} / ${simState.steps.length}`;
    const proceed=()=>{highlight(st);log(st.log);cb&&cb()};
    if(Math.abs(simState.px-node.x)>2||Math.abs(simState.py-node.y)>2){
      /* highlight traversed link */
      SIM_LINKS.forEach(([a,b])=>{
        const A=SIM_NODES.find(n=>n.id===a),B=SIM_NODES.find(n=>n.id===b);
        const el=$(`#sl-${a}-${b}`,svg);if(!el)return;
        const near=(Math.abs(simState.px-A.x)<3&&Math.abs(simState.py-A.y)<3&&node.id===b)||(Math.abs(simState.px-B.x)<3&&Math.abs(simState.py-B.y)<3&&node.id===a);
        if(near){el.setAttribute('stroke','var(--cyan)');el.setAttribute('stroke-width','3.5')}
      });
      movePacket(node.x,node.y,550/simState.speed,proceed);
    }else proceed();
  }
  function scheduleNext(){
    if(!simState.playing||!alive())return;
    if(simState.idx>=simState.steps.length-1){simState.playing=false;setPlayBtn();return}
    simState.timer=setTimeout(()=>runStep(scheduleNext),620/simState.speed);
  }
  function resetSim(){
    stopTimers();simState.pending=null;
    simState.playing=false;simState.idx=-1;
    const from=SIM_NODES.find(n=>n.id===simState.sender);
    simState.px=from.x;simState.py=from.y;
    drawSim();setPlayBtn();
    $$('.osi-cell-active,.osi-cell-done').forEach(c=>c.classList.remove('osi-cell-active','osi-cell-done'));
    $('#sim-log').innerHTML='<div>Đã reset. Bấm <b>Play</b> để chạy lại từ đầu.</div>';
    $('#sim-progress').textContent=`Bước 0 / ${simState.steps.length}`;
  }
  function rebuild(){
    simState.steps=buildSimSteps(simState.sender,simState.receiver);
    resetSim();
  }
  $('#sim-from').onchange=e=>{
    simState.sender=e.target.value;
    if(simState.sender===simState.receiver){simState.receiver=SIM_NODES.find(n=>n.id!==simState.sender&&['PCA','PCB','SRV'].includes(n.id)).id;$('#sim-to').value=simState.receiver}
    rebuild();
  };
  $('#sim-to').onchange=e=>{
    simState.receiver=e.target.value;
    if(simState.sender===simState.receiver){simState.sender=SIM_NODES.find(n=>n.id!==simState.receiver&&['PCA','PCB','SRV'].includes(n.id)).id;$('#sim-from').value=simState.sender}
    rebuild();
  };
  $('#sim-play').onclick=()=>{
    if(simState.playing){simState.playing=false;fastForward();stopTimers();setPlayBtn();return}
    if(simState.idx>=simState.steps.length-1)resetSim();
    simState.playing=true;setPlayBtn();
    runStep(scheduleNext);
  };
  $('#sim-step').onclick=()=>{
    simState.playing=false;fastForward();stopTimers();setPlayBtn();
    if(simState.idx>=simState.steps.length-1){resetSim();return}
    runStep(null);
  };
  $('#sim-reset').onclick=resetSim;
  $('#sim-speed').oninput=e=>{simState.speed=+e.target.value;$('#sim-speed-lbl').textContent=simState.speed.toFixed(1)+'×'};
  drawSim();
};

/* ---------- STUDENT: quiz & assignments ---------- */
let quizState={tab:'quiz',result:null};
VIEWS.quiz=async(_,s)=>{
  const [questions,assignments,subs]=await Promise.all([mockApi.list('questions'),mockApi.list('assignments'),mockApi.list('submissions')]);
  const mySubs=subs.filter(x=>x.userId===s.id).sort((a,b)=>b.createdAt-a.createdAt);
  const tabs=`<div class="tabs">
    <button class="tab ${quizState.tab==='quiz'?'active':''}" data-tab="quiz">Làm Quiz (${questions.length} câu)</button>
    <button class="tab ${quizState.tab==='assign'?'active':''}" data-tab="assign">Bài tập (${assignments.length})</button>
    <button class="tab ${quizState.tab==='history'?'active':''}" data-tab="history">Kết quả của tôi</button>
  </div>`;
  let body='';
  if(quizState.tab==='quiz'){
    if(quizState.result){
      const r=quizState.result;
      body=`<div class="score-hero"><div class="score">${r.score}/10</div>
        <p style="font-weight:700">${r.correct}/${r.total} câu đúng · ${r.score>=8?'Xuất sắc! 🎉':r.score>=5?'Khá tốt, ôn lại các câu sai nhé!':'Cần ôn lại lý thuyết trước khi thử lại.'}</p>
        <p class="small text-muted">${esc(r.feedback)}</p>
        <button class="btn btn-primary mt" id="quiz-retry">${icon('refresh')} Làm lại</button></div>
        ${questions.map((q,i)=>{
          const picked=r.answers[i];
          return `<div class="q-card"><h4>Câu ${i+1}: ${esc(q.text)}</h4>
            ${q.options.map((o,j)=>`<div class="q-opt ${j===q.correct?'correct':j===picked?'wrong':''}">${j===q.correct?icon('check'):j===picked?icon('x'):'<span style="width:18px"></span>'} ${esc(o)}</div>`).join('')}
            <div class="q-explain">💡 ${esc(q.explain)}</div></div>`;
        }).join('')}`;
    }else if(!questions.length){body=`<div class="card">${emptyHtml('Ngân hàng câu hỏi đang trống','Giảng viên chưa thêm câu hỏi nào.')}</div>`}
    else{
      body=`<form id="quiz-form">${questions.map((q,i)=>`
        <div class="q-card" data-q="${i}"><h4>Câu ${i+1}: ${esc(q.text)}</h4>
          ${q.options.map((o,j)=>`<label class="q-opt"><input type="radio" name="q${i}" value="${j}"><span>${esc(o)}</span></label>`).join('')}
        </div>`).join('')}
        <div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px">
          <span class="small text-muted" id="quiz-count">Đã trả lời 0/${questions.length} câu</span>
          <button type="submit" class="btn btn-primary" id="quiz-submit">${icon('send')} Nộp bài</button>
        </div></form>`;
    }
  }else if(quizState.tab==='assign'){
    body=CW.assignTabHtml(assignments,mySubs,s);
  }else{
    body=`<div class="card" style="padding:0"><div class="table-wrap" style="border:none">${mySubs.length?`<table>
      <thead><tr><th>Bài</th><th>Loại</th><th>Thời gian nộp</th><th>Trạng thái</th><th>Điểm</th><th>Nhận xét</th></tr></thead>
      <tbody>${mySubs.map(x=>{
        const title=x.type==='quiz'?'Quiz trắc nghiệm':(assignments.find(a=>a.id===x.refId)||{}).title||x.refTitle||'(Bài tập đã xóa)';
        return `<tr><td><b>${esc(title)}</b></td><td><span class="badge ${x.type==='quiz'?'badge-cyan':'badge-violet'}">${x.type==='quiz'?'Quiz':'Bài tập'}</span></td><td>${fmtDateTime(x.createdAt)}</td><td>${x.status==='graded'?'<span class="badge badge-green">Đã chấm</span>':'<span class="badge badge-amber">Chờ chấm</span>'}</td><td>${scoreBadge(x.score)}</td><td class="small text-muted" style="max-width:260px">${esc(x.feedback||'—')}</td></tr>`;
      }).join('')}</tbody></table>`:emptyHtml('Chưa có kết quả nào','Làm quiz hoặc nộp bài tập để thấy điểm tại đây.')}</div></div>`;
  }
  return `<div class="page-head"><div><h2>Bài tập & Quiz</h2><p>Làm trắc nghiệm, nộp bài tự luận và xem điểm cùng nhận xét của giảng viên.</p></div></div>${tabs}${body}`;
};
BINDS.quiz=async(_,s)=>{
  $$('.tab[data-tab]').forEach(t=>t.onclick=()=>{quizState.tab=t.dataset.tab;if(t.dataset.tab==='quiz')quizState.result=null;render()});
  const retry=$('#quiz-retry');if(retry)retry.onclick=()=>{quizState.result=null;render()};
  const form=$('#quiz-form');
  if(form){
    const questions=await mockApi.list('questions');
    const updateCount=()=>{
      const n=questions.filter((q,i)=>form.querySelector(`input[name="q${i}"]:checked`)).length;
      $('#quiz-count').textContent=`Đã trả lời ${n}/${questions.length} câu`;
    };
    form.addEventListener('change',e=>{
      const card=e.target.closest('.q-card');
      if(card)$$('.q-opt',card).forEach(o=>o.classList.toggle('picked',$('input',o).checked));
      updateCount();
    });
    form.onsubmit=async e=>{
      e.preventDefault();
      const answers=questions.map((q,i)=>{const c=form.querySelector(`input[name="q${i}"]:checked`);return c?+c.value:null});
      const missing=answers.filter(a=>a==null).length;
      if(missing){toast(`Còn ${missing} câu chưa trả lời — hãy hoàn thành trước khi nộp`,'error');return}
      const btn=$('#quiz-submit');btn.disabled=true;btn.innerHTML='<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> Đang chấm...';
      const correct=questions.reduce((n,q,i)=>n+(answers[i]===q.correct?1:0),0);
      const score=+(correct/questions.length*10).toFixed(1);
      const feedback=`Tự động chấm: ${correct}/${questions.length} câu đúng. ${score>=8?'Nắm rất vững kiến thức!':score>=5?'Xem lại giải thích các câu sai bên dưới.':'Hãy đọc lại các bài học lý thuyết rồi thử lại nhé.'}`;
      await mockApi.create('submissions',{userId:s.id,type:'quiz',refId:'quiz',content:'',answers,score,status:'graded',feedback});
      quizState.result={answers,correct,total:questions.length,score,feedback};
      toast(`Nộp bài thành công — ${score}/10 điểm!`,score>=5?'success':'info');
      render();
    };
  }
  CW.bindAssignTab(s);
};

/* ---------- STUDENT: AI assistant (canned) ---------- */
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const AI_KB=[
  {keys:['osi','7 tang','bay tang','mo hinh phan tang'],answer:`<b>Mô hình OSI gồm 7 tầng</b> (từ thấp lên cao):<ul><li>1. Physical — truyền bit thô</li><li>2. Data Link — frame, địa chỉ MAC (switch)</li><li>3. Network — packet, địa chỉ IP (router)</li><li>4. Transport — segment, TCP/UDP</li><li>5. Session — quản lý phiên</li><li>6. Presentation — mã hóa, định dạng</li><li>7. Application — HTTP, DNS, SMTP...</li></ul>Mẹo nhớ: <b>P</b>lease <b>D</b>o <b>N</b>ot <b>T</b>hrow <b>S</b>ausage <b>P</b>izza <b>A</b>way. Bạn muốn mình giải sâu tầng nào?`},
  {keys:['tcp/ip','tcp ip','4 tang','bon tang'],answer:`<b>Mô hình TCP/IP có 4 tầng</b>: Network Access (≈ OSI 1+2), Internet (≈ OSI 3), Transport (≈ OSI 4), Application (≈ OSI 5+6+7). Đây là mô hình thực tế mà Internet đang chạy, còn OSI là mô hình tham chiếu để học và chuẩn hóa.`},
  {keys:['subnet','cidr','chia mang','mask','prefix','broadcast','network address'],answer:`<b>Subnetting</b> là chia một mạng lớn thành các mạng con. Công thức cần nhớ:<ul><li>Network = IP AND Subnet mask</li><li>Broadcast = network với toàn bộ bit host = 1</li><li>Số host = 2^(32−prefix) − 2</li></ul>Ví dụ <b>192.168.1.0/26</b>: mask 255.255.255.192, 62 host, broadcast 192.168.1.63. Bạn hãy thử ngay mục <b>Subnet Calculator</b> trong menu để xem giải thích từng bước bằng nhị phân!`},
  {keys:['tcp','bat tay','handshake','syn','tin cay'],answer:`<b>TCP</b> là giao thức hướng kết nối, tin cậy: đánh số SEQ, xác nhận ACK, truyền lại gói mất, kiểm soát lưu lượng và tắc nghẽn. Thiết lập kết nối bằng <b>bắt tay 3 bước</b>: SYN → SYN-ACK → ACK. Header 20–60 byte. Dùng cho web (HTTP), email, truyền file — nơi cần đủ và đúng dữ liệu.`},
  {keys:['udp','khong ket noi','voip','game'],answer:`<b>UDP</b> không kết nối, không đảm bảo giao hàng, không sắp xếp thứ tự — bù lại header chỉ 8 byte và trễ rất thấp. Phù hợp: DNS, DHCP, VoIP, game online, streaming thời gian thực. Nguyên tắc: <i>mất vài gói còn hơn chờ truyền lại</i>. HTTP/3 (QUIC) cũng chạy trên UDP!`},
  {keys:['dns','ten mien','phan giai','domain'],answer:`<b>DNS</b> phân giải tên miền thành IP, chạy trên UDP cổng 53. Thứ tự phân giải: cache trình duyệt → recursive resolver → root server → TLD server (.vn, .com) → authoritative server. Bản ghi hay gặp: A (IPv4), AAAA (IPv6), CNAME (bí danh), MX (mail), NS, TXT.`},
  {keys:['http','https','404','status','web','tls','ssl'],answer:`<b>HTTP</b> là giao thức request/response stateless của web (cổng 80; HTTPS 443 = HTTP + TLS mã hóa). Method: GET, POST, PUT, DELETE. Mã trạng thái: 2xx thành công (200), 3xx chuyển hướng (301), 4xx lỗi client (404 Not Found), 5xx lỗi server (500). HTTP/2 multiplex trên TCP, HTTP/3 chạy trên QUIC/UDP.`},
  {keys:['router','switch','hub','thiet bi','mac'],answer:`Phân biệt thiết bị:<ul><li><b>Hub</b> (tầng 1): phát tín hiệu ra mọi cổng, chia sẻ băng thông.</li><li><b>Switch</b> (tầng 2): tra bảng MAC, chuyển frame đúng cổng đích.</li><li><b>Router</b> (tầng 3): tra bảng định tuyến, nối các mạng IP khác nhau, giảm TTL.</li></ul>Switch học địa chỉ MAC nguồn từ frame đi vào để xây bảng CAM.`},
  {keys:['dinh tuyen','routing','ospf','rip','bgp','static'],answer:`<b>Định tuyến</b>: router tra bảng và chọn tuyến theo <b>longest prefix match</b> (prefix dài nhất thắng). Tĩnh: cấu hình tay, hợp mạng nhỏ. Động: RIP (distance-vector, hop count ≤ 15), OSPF (link-state, Dijkstra, hội tụ nhanh), BGP (path-vector, giữa các AS trên Internet). Default route 0.0.0.0/0 dùng khi không khớp tuyến nào.`},
  {keys:['ip','ipv4','dia chi','private','rfc1918','nat'],answer:`<b>IPv4</b> dài 32 bit, 4 octet (VD 192.168.1.10), gồm phần network + host xác định bởi prefix. Dải <b>private (RFC 1918)</b>: 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16 — không định tuyến trên Internet, muốn ra ngoài cần <b>NAT</b>. IPv6 dài 128 bit, viết hex, giải quyết cạn kiệt địa chỉ.`},
  {keys:['arp','icmp','ping','ttl'],answer:`<b>ARP</b> phân giải IP → MAC trong cùng mạng LAN (broadcast "ai có IP này?"). <b>ICMP</b> báo lỗi và chẩn đoán: lệnh <b>ping</b> dùng Echo Request/Reply, <b>traceroute</b> lợi dụng TTL tăng dần. TTL giảm 1 mỗi qua router, về 0 thì gói bị hủy kèm ICMP Time Exceeded.`},
  {keys:['xin chao','hello','hi','chao','ban la ai','giup'],answer:`Chào bạn! 👋 Mình là <b>trợ lý AI NetWiz</b> (demo trả lời soạn sẵn). Mình có thể giải thích về: mô hình OSI/TCP-IP, IP & subnet, TCP/UDP, DNS, HTTP, router/switch, định tuyến, ARP/ICMP. Hãy hỏi mình một câu hoặc bấm các gợi ý bên dưới nhé!`}
];
let chatState={msgs:[{who:'bot',html:AI_KB[AI_KB.length-1].answer}]};
function aiAnswer(text){
  const t=norm(text);
  let best=null,bestScore=0;
  for(const e of AI_KB){const sc=e.keys.reduce((n,k)=>n+(t.includes(k)?k.length:0),0);if(sc>bestScore){bestScore=sc;best=e}}
  if(best)return best.answer;
  return `Mình chưa có câu trả lời soạn sẵn cho câu hỏi này. 😅 Bạn thử hỏi về: <b>OSI, TCP/IP, subnet, TCP, UDP, DNS, HTTP, router/switch, định tuyến, ARP/ICMP</b> — hoặc xem các bài học trong mục <b>Bài học</b> nhé.`;
}
VIEWS.assistant=async()=>`
  <div class="page-head"><div><h2>Trợ lý AI Mạng máy tính</h2><p>Demo trợ lý trả lời bằng kịch bản soạn sẵn — hỏi về OSI, subnet, TCP/UDP, DNS, HTTP...</p></div></div>
  <div class="card chat-wrap" style="padding:0">
    <div class="chat-msgs" id="chat-msgs"></div>
    <div class="chat-chips">
      ${['Mô hình OSI là gì?','TCP khác UDP thế nào?','Cách tính subnet /26?','DNS hoạt động ra sao?','Switch khác Router ở đâu?','HTTP 404 nghĩa là gì?'].map(q=>`<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}
    </div>
    <form class="chat-input" id="chat-form">
      <input id="chat-text" placeholder="Nhập câu hỏi về mạng máy tính..." autocomplete="off">
      <button class="btn btn-primary" type="submit">${icon('send')} Gửi</button>
    </form>
  </div>`;
BINDS.assistant=async()=>{
  const box=$('#chat-msgs');
  const drawMsgs=()=>{
    box.innerHTML=chatState.msgs.map(m=>`
      <div class="msg ${m.who}"><div class="avatar">${m.who==='bot'?'AI':'Bạn'}</div><div class="bubble">${m.who==='bot'?m.html:esc(m.html)}</div></div>`).join('');
    box.scrollTop=box.scrollHeight;
  };
  drawMsgs();
  const ask=text=>{
    if(!text.trim())return;
    chatState.msgs.push({who:'user',html:text});
    drawMsgs();
    const t=document.createElement('div');
    t.className='msg bot';t.innerHTML=`<div class="avatar">AI</div><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div>`;
    box.appendChild(t);box.scrollTop=box.scrollHeight;
    setTimeout(()=>{
      const ans=aiAnswer(text);
      chatState.msgs.push({who:'bot',html:ans});
      if(document.body.contains(box))drawMsgs();
    },700+Math.random()*500);
  };
  $('#chat-form').onsubmit=e=>{e.preventDefault();const inp=$('#chat-text');ask(inp.value);inp.value='';inp.focus()};
  $$('.chip[data-q]').forEach(c=>c.onclick=()=>ask(c.dataset.q));
};

/* ---------- TEACHER: dashboard ---------- */
let tdClass='all';
VIEWS.tdashboard=async()=>{
  const [users,subsAll,assignments,lessons,questions,classes]=await Promise.all([mockApi.list('users'),mockApi.list('submissions'),mockApi.list('assignments'),mockApi.list('lessons'),mockApi.list('questions'),mockApi.list('classes')]);
  const students=users.filter(u=>u.role==='student'&&(tdClass==='all'||u.classId===tdClass));
  const inClass=uid=>{const u=users.find(x=>x.id===uid);return tdClass==='all'||(u&&u.role==='student'&&u.classId===tdClass)};
  const subs=subsAll.filter(x=>inClass(x.userId));
  const graded=subs.filter(x=>x.score!=null);
  const avg=graded.length?(graded.reduce((a,b)=>a+b.score,0)/graded.length).toFixed(1):'—';
  const pending=subs.filter(x=>x.status==='pending').length;
  const buckets=[{label:'0–4',value:0,color:'linear-gradient(180deg,#f87171,#dc2626)'},{label:'4–6',value:0,color:'linear-gradient(180deg,#fbbf24,#d97706)'},{label:'6–8',value:0,color:'linear-gradient(180deg,#38bdf8,#2563eb)'},{label:'8–10',value:0,color:'linear-gradient(180deg,#34d399,#059669)'}];
  graded.forEach(x=>{const s=x.score;buckets[s<4?0:s<6?1:s<8?2:3].value++});
  const perAssign=assignments.map(a=>({label:a.title.replace(/^Bài tập (\d+).*$/,'BT $1'),value:subs.filter(x=>x.type==='assignment'&&x.refId===a.id).length}));
  const recent=[...subs].sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);
  const uname=id=>(users.find(u=>u.id===id)||{}).name||'Ẩn danh';
  return `
  <div class="page-head"><div><h2>Dashboard lớp học</h2><p>Cái nhìn tổng quan về hoạt động học tập của sinh viên${tdClass!=='all'?` lớp ${esc(classNameOf(tdClass))}`:''}.</p></div>
    <div class="head-actions"><select class="role-select" id="td-class-filter">
      <option value="all" ${tdClass==='all'?'selected':''}>Tất cả các lớp</option>
      ${classes.map(c=>`<option value="${c.id}" ${tdClass===c.id?'selected':''}>Lớp ${esc(c.name)}</option>`).join('')}
    </select><button class="btn btn-primary" onclick="nav('tsubs')">${icon('inbox')} Chấm bài (${pending} chờ)</button></div></div>
  <div class="grid grid-4 mb">
    <div class="card stat-card"><div class="stat-ico" style="background:var(--blue-bg);color:var(--primary)">${icon('users')}</div><div><div class="stat-val">${students.length}</div><div class="stat-lbl">Sinh viên</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--cyan-bg);color:var(--cyan)">${icon('inbox')}</div><div><div class="stat-val">${subs.length}</div><div class="stat-lbl">Bài đã nộp</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--green-bg);color:var(--green)">${icon('award')}</div><div><div class="stat-val">${avg}</div><div class="stat-lbl">Điểm trung bình</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--amber-bg);color:var(--amber)">${icon('clock')}</div><div><div class="stat-val">${pending}</div><div class="stat-lbl">Bài chờ chấm</div></div></div>
  </div>
  <div class="grid grid-2 mb">
    <div class="card"><div class="card-title">${icon('chart')} Phổ điểm (${graded.length} bài đã chấm)</div>${graded.length?barChart(buckets):emptyHtml('Chưa có bài nào được chấm')}</div>
    <div class="card"><div class="card-title">${icon('file')} Lượt nộp theo bài tập</div>${perAssign.some(p=>p.value>0)?barChart(perAssign):emptyHtml('Chưa có lượt nộp bài tập')}</div>
  </div>
  <div class="grid grid-2">
    <div class="card"><div class="card-title">${icon('clock')} Bài nộp gần đây</div>
      ${recent.length?`<div class="dl-list">${recent.map(x=>`<div class="dl-item"><div class="avatar">${initials(uname(x.userId))}</div><div class="grow"><b>${esc(uname(x.userId))}</b><span>${x.type==='quiz'?'Quiz trắc nghiệm':esc((assignments.find(a=>a.id===x.refId)||{}).title||'Bài tập')} · ${fmtDateTime(x.createdAt)}</span></div>${scoreBadge(x.score)}</div>`).join('')}</div>`:emptyHtml('Chưa có bài nộp')}
    </div>
    <div class="card"><div class="card-title">${icon('zap')} Thao tác nhanh</div>
      <div class="grid" style="gap:9px">
        <a class="quick-link" href="#/tlessons">${icon('book')} Quản lý ${lessons.length} bài giảng</a>
        <a class="quick-link" href="#/tassignments">${icon('file')} Quản lý ${assignments.length} bài tập</a>
        <a class="quick-link" href="#/tquestions">${icon('quiz')} Ngân hàng ${questions.length} câu hỏi</a>
        <a class="quick-link" href="#/tsubs">${icon('inbox')} Danh sách bài nộp</a>
      </div>
    </div>
  </div>`;
};

BINDS.tdashboard=async()=>{
  const sel=$('#td-class-filter');
  if(sel)sel.onchange=e=>{tdClass=e.target.value;render()};
};

/* ---------- TEACHER: my classes ---------- */
VIEWS.tclass=async(_,s)=>{
  const [classes,users,progress,subs,lessons]=await Promise.all([mockApi.list('classes'),mockApi.list('users'),mockApi.list('progress'),mockApi.list('submissions'),mockApi.list('lessons')]);
  const mine=classes.filter(c=>c.teacherId===s.id);
  const list=mine.length?mine:classes;
  const tname=id=>(users.find(u=>u.id===id)||{}).name||'—';
  if(!list.length)return `<div class="page-head"><div><h2>Lớp học & sinh viên</h2><p>Chưa có lớp học nào trong hệ thống.</p></div></div>`+emptyHtml('Chưa có lớp học','Liên hệ Admin để tạo lớp và phân công giảng viên chủ nhiệm.');
  return `
  <div class="page-head"><div><h2>Lớp học & sinh viên</h2><p>${mine.length?`Bạn đang chủ nhiệm ${mine.length} lớp.`:'Bạn chưa được phân công chủ nhiệm lớp nào — dưới đây là tất cả các lớp trong hệ thống.'}</p></div></div>
  ${list.map(c=>{
    const roster=users.filter(u=>u.role==='student'&&u.classId===c.id);
    const rows=roster.map(u=>{
      const done=progress.filter(p=>p.userId===u.id&&p.done).length;
      const pct=lessons.length?Math.round(done/lessons.length*100):0;
      const my=subs.filter(x=>x.userId===u.id);
      const graded=my.filter(x=>x.score!=null);
      const avg=graded.length?(graded.reduce((a,b)=>a+b.score,0)/graded.length).toFixed(1):null;
      return `<tr><td><div class="flex"><div class="avatar" style="width:30px;height:30px;font-size:11px">${initials(u.name)}</div><b>${esc(u.name)}</b></div></td>
      <td class="mono small">${esc(u.email)}</td>
      <td style="min-width:140px"><div class="flex" style="gap:8px"><div class="progress grow" style="height:7px"><div style="width:${pct}%"></div></div><span class="small">${done}/${lessons.length}</span></div></td>
      <td>${my.length}</td>
      <td>${avg==null?'<span class="badge badge-gray">Chưa có điểm</span>':scoreBadge(Number(avg))}</td>
      <td>${u.status==='active'?'<span class="badge badge-green">Hoạt động</span>':'<span class="badge badge-red">Đã khóa</span>'}</td></tr>`;
    }).join('');
    return `<div class="card mb">
      <div class="card-title flex" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><span>${icon('grad')} Lớp ${esc(c.name)}</span><span class="small text-muted">${c.room?esc(c.room)+' · ':''}GVCN: ${esc(tname(c.teacherId))} · ${roster.length} sinh viên</span></div>
      ${roster.length?`<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Email</th><th>Tiến độ học</th><th>Bài nộp</th><th>Điểm TB</th><th>Trạng thái</th></tr></thead><tbody>${rows}</tbody></table></div>`:emptyHtml('Lớp chưa có sinh viên','Admin có thể phân lớp trong mục Quản lý người dùng.')}
    </div>`;
  }).join('')}`;
};

/* ---------- TEACHER: lessons CRUD ---------- */
const lessonFields=[
  {name:'title',label:'Tiêu đề bài giảng',required:true,placeholder:'VD: Giao thức ARP'},
  {name:'chapter',label:'Chương',required:true,placeholder:'VD: Chương 6'},
  {name:'duration',label:'Thời lượng (phút)',type:'number',required:true,min:5,max:300},
  {name:'summary',label:'Tóm tắt ngắn',type:'textarea',rows:2,required:true},
  {name:'content',label:'Nội dung (hỗ trợ HTML: h3, p, ul, table...)',type:'textarea',rows:8,required:true}
];
VIEWS.tlessons=async()=>{
  const lessons=await mockApi.list('lessons');
  return `
  <div class="page-head"><div><h2>Quản lý bài giảng</h2><p>${lessons.length} bài giảng — thêm, sửa, xóa và xem nội dung.</p></div>
    <div class="head-actions"><button class="btn btn-primary" id="add-lesson">${icon('plus')} Thêm bài giảng</button></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">
  ${lessons.length?`<table><thead><tr><th>Tiêu đề</th><th>Chương</th><th>Thời lượng</th><th>Ngày tạo</th><th style="text-align:right">Thao tác</th></tr></thead>
    <tbody>${lessons.map(l=>`<tr><td><b>${esc(l.title)}</b><div class="small text-muted" style="max-width:340px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(l.summary)}</div></td><td><span class="badge badge-blue">${esc(l.chapter)}</span></td><td>${l.duration} phút</td><td>${fmtDate(l.createdAt)}</td>
    <td><div class="row-actions"><button class="btn btn-ghost btn-sm btn-icon" data-view="${l.id}" title="Xem">${icon('eye')}</button><button class="btn btn-soft btn-sm btn-icon" data-edit="${l.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${l.id}" title="Xóa">${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table>`:emptyHtml('Chưa có bài giảng','Bấm "Thêm bài giảng" để tạo mới.')}
  </div></div>`;
};
BINDS.tlessons=async()=>{
  const lessons=await mockApi.list('lessons');
  $('#add-lesson').onclick=()=>openFormModal({title:'Thêm bài giảng',fields:lessonFields,submitLabel:'Tạo bài giảng',onSubmit:async v=>{await mockApi.create('lessons',{...v,content:safeHtml(v.content)});toast('Đã thêm bài giảng','success');render()}});
  $$('[data-view]').forEach(b=>b.onclick=()=>{
    const l=lessons.find(x=>x.id===b.dataset.view);
    openModal(`<div class="modal-head"><h3>${esc(l.title)}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body"><div class="lesson-content">${safeHtml(l.content)}</div></div>`,{large:true});
  });
  $$('[data-edit]').forEach(b=>b.onclick=()=>{
    const l=lessons.find(x=>x.id===b.dataset.edit);
    openFormModal({title:'Sửa bài giảng',fields:lessonFields,values:l,submitLabel:'Cập nhật',onSubmit:async v=>{await mockApi.update('lessons',l.id,{...v,content:safeHtml(v.content)});toast('Đã cập nhật bài giảng','success');render()}});
  });
  $$('[data-del]').forEach(b=>b.onclick=()=>{
    const l=lessons.find(x=>x.id===b.dataset.del);
    openConfirm('Xóa bài giảng?',`"${l.title}" sẽ bị xóa vĩnh viễn khỏi hệ thống.`,async()=>{await mockApi.remove('lessons',l.id);toast('Đã xóa bài giảng','info');render()});
  });
};

/* ---------- TEACHER: assignments CRUD ---------- */
VIEWS.tassignments=async()=>{
  const [assignments,subs]=await Promise.all([mockApi.list('assignments'),mockApi.list('submissions')]);
  return `
  <div class="page-head"><div><h2>Quản lý bài tập</h2><p>${assignments.length} bài tập đã giao.</p></div>
    <div class="head-actions"><button class="btn btn-primary" id="add-assign">${icon('plus')} Thêm bài tập</button></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">
  ${assignments.length?`<table><thead><tr><th>Bài tập</th><th>Hạn nộp</th><th>Đã nộp</th><th>Trạng thái</th><th style="text-align:right">Thao tác</th></tr></thead>
    <tbody>${assignments.map(a=>`<tr><td><b>${esc(a.title)}</b><div class="small text-muted" style="max-width:320px">${esc(a.description.slice(0,90))}${a.description.length>90?'…':''}</div></td><td>${fmtDate(a.deadline)}</td><td><span class="badge badge-cyan">${subs.filter(x=>x.type==='assignment'&&x.refId===a.id).length} bài</span></td><td>${deadlineBadge(a.deadline)}</td>
    <td><div class="row-actions"><button class="btn btn-soft btn-sm btn-icon" data-edit="${a.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${a.id}" title="Xóa">${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table>`:emptyHtml('Chưa có bài tập')}
  </div></div>`;
};
BINDS.tassignments=async()=>{
  const assignments=await mockApi.list('assignments');
  const fields=[
    {name:'title',label:'Tiêu đề bài tập',required:true},
    {name:'description',label:'Đề bài / yêu cầu',type:'textarea',rows:4,required:true},
    {name:'deadline',label:'Hạn nộp',type:'date',required:true}
  ];
  const toDateStr=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
  const parse=v=>({...v,deadline:new Date(v.deadline+'T23:59:59').getTime()});
  $('#add-assign').onclick=()=>openFormModal({title:'Thêm bài tập',fields,values:{deadline:toDateStr(Date.now()+7*DAY)},submitLabel:'Giao bài',onSubmit:async v=>{await mockApi.create('assignments',parse(v));toast('Đã giao bài tập mới','success');render()}});
  $$('[data-edit]').forEach(b=>b.onclick=()=>{
    const a=assignments.find(x=>x.id===b.dataset.edit);
    openFormModal({title:'Sửa bài tập',fields,values:{...a,deadline:toDateStr(a.deadline)},submitLabel:'Cập nhật',onSubmit:async v=>{await mockApi.update('assignments',a.id,parse(v));toast('Đã cập nhật bài tập','success');render()}});
  });
  $$('[data-del]').forEach(b=>b.onclick=()=>{
    const a=assignments.find(x=>x.id===b.dataset.del);
    openConfirm('Xóa bài tập?',`"${a.title}" và các bài nộp liên quan sẽ bị xóa.`,async()=>{
      await mockApi.remove('assignments',a.id);
      const subs=mockApi._db().submissions.filter(x=>x.type==='assignment'&&x.refId===a.id);
      for(const x of subs)await mockApi.remove('submissions',x.id);
      toast('Đã xóa bài tập và bài nộp liên quan','info');render();
    });
  });
};

/* ---------- TEACHER: questions CRUD ---------- */
VIEWS.tquestions=async()=>{
  const qs=await mockApi.list('questions');
  return `
  <div class="page-head"><div><h2>Ngân hàng câu hỏi Quiz</h2><p>${qs.length} câu trắc nghiệm — sinh viên làm quiz từ ngân hàng này.</p></div>
    <div class="head-actions"><button class="btn btn-primary" id="add-q">${icon('plus')} Thêm câu hỏi</button></div></div>
  ${qs.length?`<div class="grid">${qs.map((q,i)=>`
    <div class="card"><div class="flex" style="justify-content:space-between;align-items:flex-start;gap:12px">
      <div style="flex:1"><b>Câu ${i+1}: ${esc(q.text)}</b>
        <div class="grid grid-2 mt" style="gap:7px">${q.options.map((o,j)=>`<div class="small ${j===q.correct?'':'text-muted'}" style="padding:6px 11px;border-radius:8px;${j===q.correct?'background:var(--green-bg);color:var(--green);font-weight:700':'background:var(--surface2)'}">${j===q.correct?icon('check')+' ':''}${esc(o)}</div>`).join('')}</div>
        <div class="q-explain">💡 ${esc(q.explain)}</div></div>
      <div class="row-actions"><button class="btn btn-soft btn-sm btn-icon" data-edit="${q.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${q.id}" title="Xóa">${icon('trash')}</button></div>
    </div></div>`).join('')}</div>`:`<div class="card">${emptyHtml('Ngân hàng câu hỏi trống')}</div>`}`;
};
BINDS.tquestions=async()=>{
  const qs=await mockApi.list('questions');
  const fields=[
    {name:'text',label:'Nội dung câu hỏi',type:'textarea',rows:2,required:true},
    {name:'opt0',label:'Đáp án A',required:true},{name:'opt1',label:'Đáp án B',required:true},
    {name:'opt2',label:'Đáp án C',required:true},{name:'opt3',label:'Đáp án D',required:true},
    {name:'correct',label:'Đáp án đúng',type:'select',required:true,options:[{value:'0',label:'A'},{value:'1',label:'B'},{value:'2',label:'C'},{value:'3',label:'D'}]},
    {name:'explain',label:'Giải thích đáp án',type:'textarea',rows:2,required:true}
  ];
  const pack=v=>({text:v.text,options:[v.opt0,v.opt1,v.opt2,v.opt3],correct:+v.correct,explain:v.explain});
  const unpack=q=>({text:q.text,opt0:q.options[0],opt1:q.options[1],opt2:q.options[2],opt3:q.options[3],correct:String(q.correct),explain:q.explain});
  $('#add-q').onclick=()=>openFormModal({title:'Thêm câu hỏi',fields,values:{correct:'0'},submitLabel:'Thêm câu hỏi',onSubmit:async v=>{await mockApi.create('questions',pack(v));toast('Đã thêm câu hỏi','success');render()}});
  $$('[data-edit]').forEach(b=>b.onclick=()=>{
    const q=qs.find(x=>x.id===b.dataset.edit);
    openFormModal({title:'Sửa câu hỏi',fields,values:unpack(q),submitLabel:'Cập nhật',onSubmit:async v=>{await mockApi.update('questions',q.id,pack(v));toast('Đã cập nhật câu hỏi','success');render()}});
  });
  $$('[data-del]').forEach(b=>b.onclick=()=>{
    const q=qs.find(x=>x.id===b.dataset.del);
    openConfirm('Xóa câu hỏi?','Câu hỏi sẽ biến mất khỏi ngân hàng quiz.',async()=>{await mockApi.remove('questions',q.id);toast('Đã xóa câu hỏi','info');render()});
  });
};

/* ---------- TEACHER: submissions & grading ---------- */
let subsFilter='all',subsClassFilter='all';
VIEWS.tsubs=async()=>{
  const [subs,users,assignments,classes]=await Promise.all([mockApi.list('submissions'),mockApi.list('users'),mockApi.list('assignments'),mockApi.list('classes')]);
  const sorted=[...subs].sort((a,b)=>b.createdAt-a.createdAt);
  const filtered=sorted.filter(x=>(subsFilter==='all'||x.status===subsFilter)&&(subsClassFilter==='all'||(users.find(u=>u.id===x.userId)||{}).classId===subsClassFilter));
  const uname=id=>(users.find(u=>u.id===id)||{}).name||'Ẩn danh';
  const title=x=>x.type==='quiz'?'Quiz trắc nghiệm':(assignments.find(a=>a.id===x.refId)||{}).title||'(Bài tập đã xóa)';
  return `
  <div class="page-head"><div><h2>Danh sách bài nộp</h2><p>${subs.length} bài nộp · ${subs.filter(x=>x.status==='pending').length} chờ chấm.</p></div>
    <div class="head-actions"><select class="role-select" id="subs-class-filter">
      <option value="all" ${subsClassFilter==='all'?'selected':''}>Mọi lớp</option>
      ${classes.map(c=>`<option value="${c.id}" ${subsClassFilter===c.id?'selected':''}>Lớp ${esc(c.name)}</option>`).join('')}
    </select><select class="role-select" id="subs-filter">
      <option value="all" ${subsFilter==='all'?'selected':''}>Tất cả</option>
      <option value="pending" ${subsFilter==='pending'?'selected':''}>Chờ chấm</option>
      <option value="graded" ${subsFilter==='graded'?'selected':''}>Đã chấm</option>
    </select></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">
  ${filtered.length?`<table><thead><tr><th>Sinh viên</th><th>Lớp</th><th>Bài</th><th>Loại</th><th>Nộp lúc</th><th>Trạng thái</th><th>Điểm</th><th style="text-align:right">Thao tác</th></tr></thead>
    <tbody>${filtered.map(x=>`<tr><td><div class="flex"><div class="avatar" style="width:30px;height:30px;font-size:11px">${initials(uname(x.userId))}</div><b>${esc(uname(x.userId))}</b></div></td>
    <td>${classBadge((users.find(u=>u.id===x.userId)||{}).classId)}</td>
    <td style="max-width:220px">${esc(title(x))}</td>
    <td><span class="badge ${x.type==='quiz'?'badge-cyan':'badge-violet'}">${x.type==='quiz'?'Quiz':'Bài tập'}</span></td>
    <td>${fmtDateTime(x.createdAt)}</td>
    <td>${x.status==='graded'?'<span class="badge badge-green">Đã chấm</span>':'<span class="badge badge-amber">Chờ chấm</span>'}</td>
    <td>${scoreBadge(x.score)}</td>
    <td><div class="row-actions"><button class="btn ${x.status==='pending'?'btn-primary':'btn-ghost'} btn-sm" data-grade="${x.id}">${icon('award')} ${x.status==='pending'?'Chấm':'Sửa điểm'}</button></div></td></tr>`).join('')}</tbody></table>`:emptyHtml('Không có bài nộp nào khớp bộ lọc')}
  </div></div>`;
};
BINDS.tsubs=async()=>{
  $('#subs-filter').onchange=e=>{subsFilter=e.target.value;render()};
  $('#subs-class-filter').onchange=e=>{subsClassFilter=e.target.value;render()};
  const [subs,users,assignments,questions]=await Promise.all([mockApi.list('submissions'),mockApi.list('users'),mockApi.list('assignments'),mockApi.list('questions')]);
  $$('[data-grade]').forEach(b=>b.onclick=()=>{
    const x=subs.find(y=>y.id===b.dataset.grade);
    const student=(users.find(u=>u.id===x.userId)||{}).name||'Ẩn danh';
    const title=x.type==='quiz'?'Quiz trắc nghiệm':(assignments.find(a=>a.id===x.refId)||{}).title||'Bài tập';
    let contentHtml;
    if(x.type==='quiz'){
      contentHtml=`<div class="small text-muted mb">Bài quiz chấm tự động (${x.score}/10). Chi tiết từng câu:</div>`+
        questions.map((q,i)=>{const ok=x.answers&&x.answers[i]===q.correct;return `<div class="small mb" style="padding:8px 11px;border-radius:9px;background:${ok?'var(--green-bg)':'var(--red-bg)'}"><b>${ok?'✓':'✗'} Câu ${i+1}:</b> ${esc(q.text)}<br><span class="text-muted">Chọn: ${x.answers&&x.answers[i]!=null?esc(q.options[x.answers[i]]):'(bỏ trống)'} · Đúng: ${esc(q.options[q.correct])}</span></div>`}).join('');
    }else{
      contentHtml=`<div class="small text-muted mb">Nội dung bài làm:</div><div class="bubble" style="background:var(--surface2);border:1px solid var(--border);border-radius:12px;padding:13px 15px;white-space:pre-wrap">${esc(x.content)}</div>${CW.attachHtml(x)}`;
    }
    const m=openModal(`
      <div class="modal-head"><h3>Chấm bài — ${esc(student)}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
      <div class="modal-body">
        <p class="mb"><b>${esc(title)}</b> <span class="small text-muted">· nộp ${fmtDateTime(x.createdAt)}</span></p>
        ${contentHtml}
        <div class="divider"></div>
        <div class="field" id="gr-score-f"><label>Điểm (0–10) <span style="color:var(--red)">*</span></label><input id="gr-score" type="number" min="0" max="10" step="0.5" value="${x.score??''}"><div class="err"></div></div>
        <div class="field"><label>Nhận xét cho sinh viên</label><textarea id="gr-fb" rows="3" placeholder="Điểm mạnh, điểm cần cải thiện...">${esc(x.feedback||'')}</textarea></div>
      </div>
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="gr-save">${icon('check')} Lưu điểm</button></div>`,{large:true});
    $('#gr-save',m).onclick=async()=>{
      const raw=$('#gr-score',m).value.trim();
      const f=$('#gr-score-f',m);f.classList.remove('invalid');
      const n=Number(raw);
      if(raw===''||isNaN(n)||n<0||n>10){$('.err',f).textContent='Điểm phải từ 0 đến 10.';f.classList.add('invalid');return}
      const btn=$('#gr-save',m);btn.disabled=true;
      await mockApi.update('submissions',x.id,{score:n,feedback:$('#gr-fb',m).value.trim(),status:'graded'});
      closeModal();toast(`Đã chấm ${n}/10 cho ${student}`,'success');render();
    };
  });
};

/* ---------- ADMIN: overview ---------- */
function donutChart(data){
  const total=data.reduce((a,b)=>a+b.value,0)||1;
  const C=2*Math.PI*42;let off=0;
  const segs=data.map(d=>{
    const len=d.value/total*C;
    const s=`<circle cx="60" cy="60" r="42" fill="none" stroke="${d.color}" stroke-width="17" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`;
    off+=len;return s;
  }).join('');
  return `<div class="flex" style="gap:22px;flex-wrap:wrap">
    <svg width="120" height="120" viewBox="0 0 120 120">${segs}<text x="60" y="57" text-anchor="middle" font-size="21" font-weight="800" fill="var(--text)">${total}</text><text x="60" y="74" text-anchor="middle" font-size="9.5" fill="var(--muted)" font-weight="600">NGƯỜI DÙNG</text></svg>
    <div class="donut-legend">${data.map(d=>`<div><span class="dot" style="background:${d.color}"></span><b>${d.value}</b> ${esc(d.label)}</div>`).join('')}</div>
  </div>`;
}
VIEWS.aoverview=async()=>{
  const [users,lessons,assignments,subs,questions]=await Promise.all([mockApi.list('users'),mockApi.list('lessons'),mockApi.list('assignments'),mockApi.list('submissions'),mockApi.list('questions')]);
  const roles=[
    {label:'Sinh viên',value:users.filter(u=>u.role==='student').length,color:'#2563eb'},
    {label:'Giảng viên',value:users.filter(u=>u.role==='teacher').length,color:'#7c3aed'},
    {label:'Admin',value:users.filter(u=>u.role==='admin').length,color:'#dc2626'}
  ];
  const recent=[...subs].sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);
  const uname=id=>(users.find(u=>u.id===id)||{}).name||'Ẩn danh';
  return `
  <div class="page-head"><div><h2>Tổng quan hệ thống</h2><p>NetWiz đang vận hành với dữ liệu demo lưu tại LocalStorage.</p></div>
    <div class="head-actions"><button class="btn btn-primary" onclick="nav('ausers')">${icon('users')} Quản lý người dùng</button></div></div>
  <div class="grid grid-4 mb">
    <div class="card stat-card"><div class="stat-ico" style="background:var(--blue-bg);color:var(--primary)">${icon('users')}</div><div><div class="stat-val">${users.length}</div><div class="stat-lbl">Người dùng</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--cyan-bg);color:var(--cyan)">${icon('book')}</div><div><div class="stat-val">${lessons.length}</div><div class="stat-lbl">Bài giảng</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--violet-bg);color:var(--violet)">${icon('quiz')}</div><div><div class="stat-val">${assignments.length} / ${questions.length}</div><div class="stat-lbl">Bài tập / Câu hỏi</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--green-bg);color:var(--green)">${icon('inbox')}</div><div><div class="stat-val">${subs.length}</div><div class="stat-lbl">Bài nộp</div></div></div>
  </div>
  <div class="grid grid-2">
    <div class="card"><div class="card-title">${icon('users')} Cơ cấu người dùng</div>${donutChart(roles)}</div>
    <div class="card"><div class="card-title">${icon('clock')} Hoạt động gần đây</div>
      ${recent.length?`<div class="dl-list">${recent.map(x=>`<div class="dl-item"><div class="avatar">${initials(uname(x.userId))}</div><div class="grow"><b>${esc(uname(x.userId))} nộp ${x.type==='quiz'?'quiz':'bài tập'}</b><span>${fmtDateTime(x.createdAt)}</span></div>${scoreBadge(x.score)}</div>`).join('')}</div>`:emptyHtml('Chưa có hoạt động')}
    </div>
  </div>`;
};

/* ---------- ADMIN: classes CRUD ---------- */
VIEWS.aclasses=async()=>{
  const [classes,users]=await Promise.all([mockApi.list('classes'),mockApi.list('users')]);
  const tname=id=>(users.find(u=>u.id===id)||{}).name||'—';
  const count=id=>users.filter(u=>u.role==='student'&&u.classId===id).length;
  const students=users.filter(u=>u.role==='student');
  const unassigned=students.filter(u=>!classOf(u.classId)).length;
  return `
  <div class="page-head"><div><h2>Quản lý lớp học</h2><p>${classes.length} lớp · ${students.length} sinh viên${unassigned?` · <b style="color:var(--amber)">${unassigned} chưa phân lớp</b>`:''}.</p></div>
    <div class="head-actions"><button class="btn btn-primary" id="add-class">${icon('plus')} Thêm lớp</button></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">
  ${classes.length?`<table><thead><tr><th>Lớp</th><th>Phòng / ghi chú</th><th>Giảng viên chủ nhiệm</th><th>Sĩ số</th><th>Ngày tạo</th><th style="text-align:right">Thao tác</th></tr></thead>
    <tbody>${classes.map(c=>`<tr><td><span class="badge badge-cyan" style="font-size:12px">${esc(c.name)}</span></td><td class="small">${esc(c.room||'—')}</td><td>${esc(tname(c.teacherId))}</td><td><b>${count(c.id)}</b> sinh viên</td><td>${fmtDate(c.createdAt)}</td>
    <td><div class="row-actions"><button class="btn btn-ghost btn-sm btn-icon" data-roster="${c.id}" title="Danh sách sinh viên">${icon('users')}</button><button class="btn btn-soft btn-sm btn-icon" data-edit="${c.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${c.id}" title="Xóa">${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table>`:emptyHtml('Chưa có lớp học','Bấm "Thêm lớp" để tạo lớp đầu tiên.')}
  </div></div>`;
};
BINDS.aclasses=async()=>{
  const [classes,users]=await Promise.all([mockApi.list('classes'),mockApi.list('users')]);
  const teachers=users.filter(u=>u.role==='teacher');
  const fields=[
    {name:'name',label:'Tên lớp',required:true,placeholder:'VD: CNTT-K15A'},
    {name:'room',label:'Phòng học / ghi chú',placeholder:'VD: P.302 · Nhà B'},
    {name:'teacherId',label:'Giảng viên chủ nhiệm',type:'select',options:[{value:'',label:'— Chưa phân công —'},...teachers.map(t=>({value:t.id,label:t.name}))]}
  ];
  const dupName=(name,exceptId)=>classes.some(c=>norm(c.name)===norm(name)&&c.id!==exceptId);
  $('#add-class').onclick=()=>openFormModal({title:'Thêm lớp học',fields,submitLabel:'Tạo lớp',onSubmit:async v=>{
    if(dupName(v.name))throw new Error('Tên lớp đã tồn tại');
    await mockApi.create('classes',v);toast('Đã tạo lớp '+v.name,'success');render();
  }});
  $$('[data-edit]').forEach(b=>b.onclick=()=>{
    const c=classes.find(x=>x.id===b.dataset.edit);
    openFormModal({title:'Sửa lớp: '+c.name,fields,values:c,submitLabel:'Cập nhật',onSubmit:async v=>{
      if(dupName(v.name,c.id))throw new Error('Tên lớp đã tồn tại');
      await mockApi.update('classes',c.id,v);toast('Đã cập nhật lớp','success');render();
    }});
  });
  $$('[data-roster]').forEach(b=>b.onclick=()=>{
    const c=classes.find(x=>x.id===b.dataset.roster);
    const roster=users.filter(u=>u.role==='student'&&u.classId===c.id);
    openModal(`<div class="modal-head"><h3>Lớp ${esc(c.name)} — ${roster.length} sinh viên</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
    <div class="modal-body">${roster.length?`<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Email</th><th>Trạng thái</th></tr></thead><tbody>${roster.map(u=>`<tr><td><b>${esc(u.name)}</b></td><td class="mono small">${esc(u.email)}</td><td>${u.status==='active'?'<span class="badge badge-green">Hoạt động</span>':'<span class="badge badge-red">Đã khóa</span>'}</td></tr>`).join('')}</tbody></table></div>`:emptyHtml('Lớp chưa có sinh viên','Phân lớp trong mục Quản lý người dùng.')}
    <p class="small text-muted" style="margin-top:10px">Để thêm/bớt sinh viên, vào <b>Quản lý người dùng</b> và sửa trường "Lớp" của từng tài khoản.</p></div>`,{large:true});
  });
  $$('[data-del]').forEach(b=>b.onclick=()=>{
    const c=classes.find(x=>x.id===b.dataset.del);
    const n=users.filter(u=>u.role==='student'&&u.classId===c.id).length;
    openConfirm('Xóa lớp học?',`Lớp "${c.name}" sẽ bị xóa. ${n} sinh viên thuộc lớp sẽ trở về trạng thái "Chưa phân lớp".`,async()=>{
      const db=mockApi._db();db.users.forEach(u=>{if(u.classId===c.id)u.classId=''});mockApi._save(db);
      await mockApi.remove('classes',c.id);toast('Đã xóa lớp','info');render();
    });
  });
};

/* ---------- ADMIN: users CRUD ---------- */
let userSearch='',userRoleFilter='all',userClassFilter='all';
VIEWS.ausers=async(_,s)=>{
  const [users,classes]=await Promise.all([mockApi.list('users'),mockApi.list('classes')]);
  const filtered=users.filter(u=>(userRoleFilter==='all'||u.role===userRoleFilter)&&(userClassFilter==='all'||(u.role==='student'&&(userClassFilter==='none'?!classOf(u.classId):u.classId===userClassFilter)))&&(norm(u.name).includes(norm(userSearch))||u.email.toLowerCase().includes(userSearch.toLowerCase())));
  return `
  <div class="page-head"><div><h2>Quản lý người dùng & phân quyền</h2><p>${users.length} tài khoản trong hệ thống.</p></div>
    <div class="head-actions"><button class="btn btn-primary" id="add-user">${icon('plus')} Thêm người dùng</button></div></div>
  <div class="card mb" style="padding:13px 16px"><div class="flex" style="flex-wrap:wrap">
    <div class="grow" style="min-width:200px;position:relative"><span style="position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--faint);display:flex">${icon('search')}</span><input id="user-search" placeholder="Tìm theo tên hoặc email..." value="${esc(userSearch)}" style="width:100%;padding:9px 12px 9px 36px;border:1.5px solid var(--border2);border-radius:10px;background:var(--surface);outline:none"></div>
    <select class="role-select" id="user-role-filter">
      <option value="all" ${userRoleFilter==='all'?'selected':''}>Mọi vai trò</option>
      <option value="student" ${userRoleFilter==='student'?'selected':''}>Sinh viên</option>
      <option value="teacher" ${userRoleFilter==='teacher'?'selected':''}>Giảng viên</option>
      <option value="admin" ${userRoleFilter==='admin'?'selected':''}>Admin</option>
    </select>
    <select class="role-select" id="user-class-filter">
      <option value="all" ${userClassFilter==='all'?'selected':''}>Mọi lớp</option>
      ${classes.map(c=>`<option value="${c.id}" ${userClassFilter===c.id?'selected':''}>Lớp ${esc(c.name)}</option>`).join('')}
      <option value="none" ${userClassFilter==='none'?'selected':''}>Chưa phân lớp</option>
    </select>
  </div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">
  ${filtered.length?`<table><thead><tr><th>Người dùng</th><th>Email</th><th>Vai trò</th><th>Lớp</th><th>Trạng thái</th><th>Ngày tạo</th><th style="text-align:right">Thao tác</th></tr></thead>
    <tbody>${filtered.map(u=>`<tr><td><div class="flex"><div class="avatar" style="width:30px;height:30px;font-size:11px">${initials(u.name)}</div><b>${esc(u.name)}</b>${u.id===s.id?' <span class="badge badge-blue" style="font-size:10px">Bạn</span>':''}</div></td>
    <td class="mono small">${esc(u.email)}</td>
    <td><span class="badge ${ROLE_BADGE[u.role]}">${ROLE_LABEL[u.role]}</span></td>
    <td>${u.role==='student'?classBadge(u.classId):'<span class="small text-muted">—</span>'}</td>
    <td>${u.status==='active'?'<span class="badge badge-green">Hoạt động</span>':'<span class="badge badge-red">Đã khóa</span>'}</td>
    <td>${fmtDate(u.createdAt)}</td>
    <td><div class="row-actions"><button class="btn btn-soft btn-sm btn-icon" data-edit="${u.id}" title="Sửa / phân quyền">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${u.id}" title="Xóa" ${u.id===s.id?'disabled':''}>${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table>`:emptyHtml('Không tìm thấy người dùng phù hợp')}
  </div></div>`;
};
BINDS.ausers=async(_,s)=>{
  const [users,classes]=await Promise.all([mockApi.list('users'),mockApi.list('classes')]);
  $('#user-search').oninput=e=>{userSearch=e.target.value;const pos=e.target.selectionStart;render().then(()=>{const inp=$('#user-search');if(inp){inp.focus();inp.setSelectionRange(pos,pos)}})};
  $('#user-role-filter').onchange=e=>{userRoleFilter=e.target.value;render()};
  $('#user-class-filter').onchange=e=>{userClassFilter=e.target.value;render()};
  const fields=[
    {name:'name',label:'Họ và tên',required:true},
    {name:'email',label:'Email',type:'email',required:true},
    {name:'password',label:'Mật khẩu đăng nhập',type:'password',required:true,hint:'Mặc định demo: 123456'},
    {name:'role',label:'Vai trò (phân quyền)',type:'select',required:true,options:[{value:'student',label:'Sinh viên'},{value:'teacher',label:'Giảng viên'},{value:'admin',label:'Admin'}]},
    {name:'classId',label:'Lớp (chỉ áp dụng cho sinh viên)',type:'select',options:[{value:'',label:'— Chưa phân lớp —'},...classes.map(c=>({value:c.id,label:c.name}))],hint:'Giảng viên và Admin không thuộc lớp nào.'},
    {name:'status',label:'Trạng thái',type:'select',required:true,options:[{value:'active',label:'Hoạt động'},{value:'locked',label:'Khóa tài khoản'}]}
  ];
  const dupEmail=(email,exceptId)=>users.some(u=>u.email.toLowerCase()===email.toLowerCase()&&u.id!==exceptId);
  $('#add-user').onclick=()=>openFormModal({title:'Thêm người dùng',fields,values:{role:'student',status:'active',password:'123456',classId:''},submitLabel:'Tạo tài khoản',onSubmit:async v=>{
    if(dupEmail(v.email))throw new Error('Email đã tồn tại trong hệ thống');
    if(v.role!=='student')v.classId='';
    await mockApi.create('users',v);toast('Đã tạo tài khoản','success');render();
  }});
  $$('[data-edit]').forEach(b=>b.onclick=()=>{
    const u=users.find(x=>x.id===b.dataset.edit);
    openFormModal({title:'Sửa người dùng: '+u.name,fields,values:u,submitLabel:'Cập nhật',onSubmit:async v=>{
      if(dupEmail(v.email,u.id))throw new Error('Email đã tồn tại trong hệ thống');
      if(u.id===s.id&&(v.role!=='admin'||v.status!=='active'))throw new Error('Không thể tự hạ quyền hoặc khóa chính mình');
      const admins=users.filter(x=>x.role==='admin'&&x.status==='active');
      if(u.role==='admin'&&admins.length===1&&(v.role!=='admin'||v.status!=='active'))throw new Error('Hệ thống phải còn ít nhất 1 Admin hoạt động');
      if(v.role!=='student')v.classId='';
      await mockApi.update('users',u.id,v);
      if(u.id===s.id){const sess=getSession();sess.name=v.name;sess.role=v.role;setSession(sess)}
      toast('Đã cập nhật người dùng','success');render();
    }});
  });
  $$('[data-del]').forEach(b=>b.onclick=()=>{
    const u=users.find(x=>x.id===b.dataset.del);
    if(u.id===s.id){toast('Không thể xóa chính mình','error');return}
    openConfirm('Xóa người dùng?',`Tài khoản "${u.name}" sẽ bị xóa. Các bài nộp của người này vẫn được giữ lại.`,async()=>{
      if(u.role==='admin'&&users.filter(x=>x.role==='admin').length===1){toast('Phải còn ít nhất 1 Admin','error');return}
      await mockApi.remove('users',u.id);toast('Đã xóa người dùng','info');render();
    });
  });
};

/* ---------- ADMIN: stats & data ---------- */
VIEWS.astats=async()=>{
  const [users,subs,assignments,lessons]=await Promise.all([mockApi.list('users'),mockApi.list('submissions'),mockApi.list('assignments'),mockApi.list('lessons')]);
  const graded=subs.filter(x=>x.score!=null);
  const buckets=[{label:'0–4',value:0,color:'linear-gradient(180deg,#f87171,#dc2626)'},{label:'4–6',value:0,color:'linear-gradient(180deg,#fbbf24,#d97706)'},{label:'6–8',value:0,color:'linear-gradient(180deg,#38bdf8,#2563eb)'},{label:'8–10',value:0,color:'linear-gradient(180deg,#34d399,#059669)'}];
  graded.forEach(x=>{const v=x.score;buckets[v<4?0:v<6?1:v<8?2:3].value++});
  const perAssign=assignments.map(a=>({label:a.title.replace(/^Bài tập (\d+).*$/,'BT $1'),value:subs.filter(x=>x.type==='assignment'&&x.refId===a.id).length}));
  const byRole=[{label:'Sinh viên',value:users.filter(u=>u.role==='student').length,color:'#2563eb'},{label:'Giảng viên',value:users.filter(u=>u.role==='teacher').length,color:'#7c3aed'},{label:'Admin',value:users.filter(u=>u.role==='admin').length,color:'#dc2626'}];
  const bytes=(localStorage.getItem(DB_KEY)||'').length;
  const quizCount=subs.filter(x=>x.type==='quiz').length;
  return `
  <div class="page-head"><div><h2>Thống kê toàn hệ thống</h2><p>Số liệu tổng hợp và công cụ quản lý dữ liệu demo.</p></div>
    <div class="head-actions"><button class="btn btn-ghost" id="export-data">${icon('file')} Xuất JSON</button><button class="btn btn-danger" id="reset-data">${icon('refresh')} Reset dữ liệu demo</button></div></div>
  <div class="grid grid-4 mb">
    <div class="card stat-card"><div class="stat-ico" style="background:var(--blue-bg);color:var(--primary)">${icon('db')}</div><div><div class="stat-val">${(bytes/1024).toFixed(1)} KB</div><div class="stat-lbl">Dung lượng LocalStorage</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--cyan-bg);color:var(--cyan)">${icon('quiz')}</div><div><div class="stat-val">${quizCount}</div><div class="stat-lbl">Lượt làm quiz</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--violet-bg);color:var(--violet)">${icon('inbox')}</div><div><div class="stat-val">${subs.length-quizCount}</div><div class="stat-lbl">Bài tập đã nộp</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--green-bg);color:var(--green)">${icon('award')}</div><div><div class="stat-val">${graded.length? (graded.reduce((a,b)=>a+b.score,0)/graded.length).toFixed(1):'—'}</div><div class="stat-lbl">Điểm TB toàn hệ thống</div></div></div>
  </div>
  <div class="grid grid-3">
    <div class="card"><div class="card-title">${icon('chart')} Phổ điểm toàn hệ thống</div>${graded.length?barChart(buckets):emptyHtml('Chưa có điểm')}</div>
    <div class="card"><div class="card-title">${icon('file')} Nộp theo bài tập</div>${perAssign.some(p=>p.value)?barChart(perAssign):emptyHtml('Chưa có lượt nộp')}</div>
    <div class="card"><div class="card-title">${icon('users')} Người dùng theo vai trò</div>${donutChart(byRole)}</div>
  </div>
  <div class="card mt">
    <div class="card-title">${icon('db')} Về lớp dữ liệu mockApi</div>
    <p class="small text-muted">Toàn bộ dữ liệu (người dùng, ${lessons.length} bài giảng, ${assignments.length} bài tập, câu hỏi, bài nộp, tiến độ, sơ đồ lab) được lưu trong LocalStorage khóa <code class="mono">${DB_KEY}</code> thông qua lớp <b>mockApi</b> với các hàm get / list / create / update / delete, giả lập độ trễ mạng 300ms bằng Promise. Mọi thay đổi CRUD giữ nguyên sau khi tải lại trang. Bấm <b>Reset dữ liệu demo</b> để khôi phục dữ liệu mẫu ban đầu.</p>
  </div>`;
};
BINDS.astats=async()=>{
  $('#reset-data').onclick=()=>openConfirm('Reset toàn bộ dữ liệu demo?','Mọi thay đổi (CRUD, bài nộp, sơ đồ lab, tiến độ) sẽ trở về dữ liệu mẫu ban đầu.',async()=>{await resetDemo()},'Reset');
  $('#export-data').onclick=()=>{
    const blob=new Blob([JSON.stringify(mockApi._db(),null,2)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);a.download='netwiz-demo-data.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    toast('Đã xuất dữ liệu ra file JSON','success');
  };
};

/* =====================================================================
   NÂNG CẤP v3 — Gamification, Flashcard, Lịch, Hỏi đáp, Tìm kiếm toàn trang...
   Phần 1: dữ liệu mẫu, tiện ích, thống kê/XP/huy hiệu, hook render, tìm kiếm, chuông thông báo
   ===================================================================== */
const TEACHER_NAME='Phạm Thị Dung';
const LESSON_TAGS={l1:['OSI','TCP/IP','Nền tảng'],l2:['IPv4','Subnet','CIDR','NAT'],l3:['Routing','OSPF','RIP','BGP'],l4:['TCP','UDP','Giao vận'],l5:['DNS','HTTP','TLS']};
const CH_LABEL={l1:'Ch.1 · OSI',l2:'Ch.2 · IP',l3:'Ch.3 · Định tuyến',l4:'Ch.4 · TCP/UDP',l5:'Ch.5 · DNS/HTTP'};
const ANN_LABEL={exam:'Kiểm tra',schedule:'Lịch học',notice:'Thông báo',deadline:'Hạn nộp'};

/* ---- Bộ flashcard: [chương, câu hỏi, đáp án] ---- */
const FLASH=[
['l1','PDU của tầng Transport (TCP / UDP) gọi là gì?','Segment (TCP) / Datagram (UDP).'],
['l1','PDU của tầng Data Link gọi là gì?','Frame (có header MAC và trailer FCS).'],
['l1','Switch L2 chuyển tiếp dựa trên địa chỉ nào?','Địa chỉ MAC (tầng 2). Switch L3 mới định tuyến theo IP.'],
['l1','Qua mỗi router, MAC và IP thay đổi thế nào?','MAC nguồn/đích đổi sau mỗi chặng; IP giữ nguyên (trừ NAT); TTL giảm 1.'],
['l1','Đóng gói (encapsulation) là gì?','Mỗi tầng thêm header (tầng 2 thêm cả trailer) vào dữ liệu của tầng trên khi đi xuống.'],
['l1','Công thức trễ truyền (transmission delay)?','d = L / R — L: kích thước gói (bit), R: tốc độ liên kết (bit/s).'],
['l1','Công thức trễ lan truyền (propagation delay)?','d = D / v — D: chiều dài đường truyền, v ≈ 2×10⁸ m/s trong cáp.'],
['l1','Mô hình TCP/IP 4 tầng gồm những tầng nào?','Application, Transport, Internet, Network Access (Link).'],
['l1','Full mesh có n nút thì cần bao nhiêu liên kết?','n(n−1)/2. Ví dụ 6 nút → 15 liên kết.'],
['l1','Hub, Switch, Router hoạt động ở tầng nào?','Hub: tầng 1 · Switch: tầng 2 · Router: tầng 3.'],
['l2','Số host dùng được trong mạng có h bit host?','2ʰ − 2 (trừ địa chỉ network và broadcast).'],
['l2','Mạng /24 có bao nhiêu host dùng được?','254 (256 − 2).'],
['l2','Ba dải địa chỉ private (RFC 1918)?','10.0.0.0/8 · 172.16.0.0/12 · 192.168.0.0/16.'],
['l2','Địa chỉ 169.254.x.x cho biết điều gì?','APIPA: máy không nhận được IP từ DHCP nên tự gán.'],
['l2','/26 tương ứng subnet mask và block size nào?','255.255.255.192 · block size 64 (62 host).'],
['l2','Bốn bước cấp phát của DHCP?','DORA: Discover → Offer → Request → Acknowledge.'],
['l2','ARP dùng để làm gì?','Phân giải IP → MAC trong cùng LAN (request broadcast, reply unicast).'],
['l2','Khi làm VLSM nên cấp phát theo thứ tự nào?','Từ mạng lớn nhất đến nhỏ nhất, không chồng lấn.'],
['l2','Rút gọn IPv6 2001:0db8:0000:0000:0000:ff00:0042:8329','2001:db8::ff00:42:8329 (bỏ số 0 đầu, dùng :: một lần).'],
['l2','PAT (NAT overload) hoạt động ra sao?','Nhiều máy private dùng chung 1 IP public, phân biệt bằng số cổng nguồn.'],
['l3','Longest prefix match là gì?','Khi nhiều route khớp đích, router chọn route có prefix dài nhất (cụ thể nhất).'],
['l3','Administrative Distance của Static / OSPF / RIP?','1 / 110 / 120 (nhỏ hơn = đáng tin hơn).'],
['l3','Metric của RIP và giới hạn?','Số hop; tối đa 15, hop 16 = không đến được.'],
['l3','Split horizon là gì?','Không quảng bá một route ngược ra đúng cổng mà nó được học — chống vòng lặp.'],
['l3','OSPF thuộc loại giao thức nào?','Link-state: flood LSA, mọi router có cùng LSDB, chạy Dijkstra. Area 0 là backbone.'],
['l3','Default route viết thế nào?','0.0.0.0/0 — khớp mọi đích khi không có route cụ thể hơn.'],
['l3','Floating static route là gì?','Tuyến tĩnh có AD cao hơn, chỉ "nổi" lên khi tuyến chính biến mất.'],
['l3','BGP chạy trên giao thức nào và dùng để làm gì?','TCP cổng 179; path-vector, định tuyến giữa các hệ tự trị (AS).'],
['l3','Vì sao OSPF cần DR/BDR?','Giảm số quan hệ láng giềng và lưu lượng LSA trên mạng đa truy cập.'],
['l4','Bắt tay 3 bước của TCP?','SYN → SYN-ACK → ACK.'],
['l4','Kích thước header UDP và TCP tối thiểu?','UDP 8 byte · TCP 20 byte.'],
['l4','Số cổng của DNS, HTTP, HTTPS, SSH?','53 · 80 · 443 · 22.'],
['l4','ACK = n có nghĩa là gì?','Đã nhận đủ mọi byte đến n−1, đang mong byte số n.'],
['l4','Khi nào TCP fast retransmit?','Sau khi nhận 3 duplicate ACK, gửi lại segment bị mất mà không chờ RTO.'],
['l4','Flow control khác congestion control thế nào?','rwnd bảo vệ bên nhận; cwnd bảo vệ mạng. Lượng gửi ≤ min(cwnd, rwnd).'],
['l4','Slow start hoạt động ra sao?','cwnd tăng gấp đôi mỗi RTT cho đến ssthresh, sau đó tăng tuyến tính.'],
['l4','Bandwidth-Delay Product (BDP)?','BDP = băng thông × RTT — lượng dữ liệu "đang bay" khi đường đầy.'],
['l4','TIME_WAIT dùng để làm gì?','Chờ 2×MSL để ACK cuối không mất và gói cũ không lẫn sang kết nối mới.'],
['l5','Thứ tự các server khi phân giải DNS?','Resolver → Root → TLD → Authoritative.'],
['l5','Bản ghi MX, CNAME, PTR là gì?','MX: máy chủ mail · CNAME: bí danh · PTR: tra ngược IP → tên.'],
['l5','Phân biệt HTTP 401 và 403?','401: chưa xác thực/sai thông tin · 403: đã biết bạn nhưng không đủ quyền.'],
['l5','Phân biệt HTTP 301 và 302?','301: chuyển hướng vĩnh viễn · 302: tạm thời.'],
['l5','HTTP là "stateless" nghĩa là gì?','Mỗi request độc lập; muốn nhớ người dùng phải dùng cookie/session/token.'],
['l5','HTTP/3 chạy trên giao thức nào?','QUIC trên UDP (cổng 443), tích hợp TLS 1.3, không bị head-of-line blocking mức TCP.'],
['l5','TLS đem lại những bảo đảm nào?','Bí mật (mã hóa), toàn vẹn, xác thực (chứng chỉ số).'],
['l5','Mã 304 Not Modified nghĩa là gì?','Bản trong cache vẫn đúng, server không gửi lại body.']
].map((c,i)=>({id:'f'+(i+1),ch:c[0],q:c[1],a:c[2]}));

const FAQ=[
['Điểm XP và cấp độ được tính thế nào?','Hoàn thành bài học +50 XP · điểm quiz ×10 · điểm bài tập đã chấm ×8 · mỗi flashcard đã thuộc +5 · mỗi ghi chú +10 · mỗi bình luận +5 · thưởng chuỗi ngày học (tối đa 14 ngày) · +2 XP mỗi 10 phút học.'],
['Chuỗi ngày học (streak) là gì?','Số ngày liên tiếp bạn mở NetWiz và học. Bỏ lỡ một ngày thì chuỗi quay về 0, nên chỉ cần vào học 5 phút mỗi ngày.'],
['Phân biệt hub, switch và router nhanh nhất?','Hub (tầng 1) phát mọi tín hiệu ra mọi cổng. Switch (tầng 2) chuyển frame theo MAC. Router (tầng 3) chuyển packet theo IP giữa các mạng.'],
['Tính số host của một mạng như thế nào?','Lấy 32 trừ độ dài prefix để ra số bit host h, rồi tính 2ʰ − 2. Ví dụ /27 → h = 5 → 30 host. Có thể kiểm tra lại bằng công cụ Subnet Calculator.'],
['Tại sao ping được 8.8.8.8 mà không vào được website?','Kết nối IP đã ổn, nhiều khả năng lỗi nằm ở DNS (phân giải tên miền). Thử nslookup tên-miền hoặc đổi DNS server.'],
['Dữ liệu học tập của tôi lưu ở đâu?','Trên chính trình duyệt này (LocalStorage). Xóa dữ liệu trình duyệt hoặc bấm "Reset dữ liệu demo" sẽ làm mất tiến độ.'],
['Có phím tắt nào không?','Ctrl/⌘ + K hoặc phím / để tìm kiếm toàn trang. Trong Flashcard: Space lật thẻ, ← → chuyển thẻ, 1 = chưa thuộc, 2 = đã thuộc.'],
['Tôi muốn hỏi giảng viên một vấn đề riêng?','Dùng thẻ "Hẹn gặp giảng viên" bên cạnh để đăng ký khung giờ, hoặc đặt câu hỏi công khai ở phần Hỏi đáp dưới mỗi bài học.']
];

/* ---- Dữ liệu mẫu cho các bộ sưu tập mới ---- */
const day0=t=>{const d=new Date(t);d.setHours(0,0,0,0);return d.getTime()};
function upgradeSeed(now){
  return {
    announcements:[
      {id:'an1',title:'Kiểm tra giữa kỳ Chương 1–3',type:'exam',date:day0(now+6*DAY),body:'Nội dung: OSI/TCP-IP, IP & Subnetting, Định tuyến. Hình thức: trắc nghiệm + 1 bài tính subnet/VLSM. Hãy ôn bằng flashcard và các câu hỏi cuối bài.',author:TEACHER_NAME,createdAt:now-1*DAY},
      {id:'an2',title:'Bài giảng 5 chương đã được mở rộng',type:'notice',date:null,body:'Mỗi bài có thêm ví dụ giải từng bước, bảng tổng hợp, tóm tắt và câu hỏi ôn tập. Bạn có thể ghi chú ngay dưới bài học.',author:TEACHER_NAME,createdAt:now-3*3600e3},
      {id:'an3',title:'Buổi thực hành Lab tô pô mạng',type:'schedule',date:day0(now+3*DAY),body:'Mang theo laptop. Nội dung: dựng mạng 3 router, cấu hình định tuyến tĩnh và kiểm tra bằng ping/traceroute.',author:TEACHER_NAME,createdAt:now-2*DAY}
    ],
    comments:[
      {id:'cm1',lessonId:'l2',userId:'u2',userName:'Trần Thị Bình',role:'student',text:'Em chưa hiểu vì sao /26 có 62 host chứ không phải 64 ạ?',createdAt:now-5*3600e3},
      {id:'cm2',lessonId:'l2',parentId:'cm1',userId:'u4',userName:TEACHER_NAME,role:'teacher',text:'Trong 64 địa chỉ của khối /26 có 1 địa chỉ network (bit host toàn 0) và 1 địa chỉ broadcast (bit host toàn 1) không gán được cho máy, nên 64 − 2 = 62 host.',createdAt:now-4*3600e3}
    ],
    resources:[
      {id:'rs1',type:'book',title:'Computer Networking: A Top-Down Approach',desc:'Giáo trình kinh điển của Kurose & Ross; trang sách có slide và bài tập.',url:'https://gaia.cs.umass.edu/kurose_ross/'},
      {id:'rs2',type:'tool',title:'Wireshark',desc:'Bắt và phân tích gói tin thật để quan sát handshake TCP, truy vấn DNS, HTTP.',url:'https://www.wireshark.org/'},
      {id:'rs3',type:'tool',title:'Cisco Packet Tracer',desc:'Phần mềm mô phỏng mạng của Cisco Networking Academy để luyện cấu hình router/switch.',url:'https://www.netacad.com/cisco-packet-tracer'},
      {id:'rs4',type:'link',title:'RFC Editor',desc:'Tra cứu tài liệu chuẩn RFC (IP, TCP, HTTP, DNS...).',url:'https://www.rfc-editor.org/'},
      {id:'rs5',type:'link',title:'MDN Web Docs — HTTP',desc:'Tài liệu HTTP rõ ràng: method, header, cache, CORS, mã trạng thái.',url:'https://developer.mozilla.org/en-US/docs/Web/HTTP'},
      {id:'rs6',type:'book',title:"Beej's Guide to Network Programming",desc:'Hướng dẫn lập trình socket TCP/UDP bằng C, miễn phí.',url:'https://beej.us/guide/bgnet/'},
      {id:'rs7',type:'exam',title:'Đề thi các năm trước',desc:'Giảng viên sẽ cập nhật tệp đề thi tại đây.',url:''},
      {id:'rs8',type:'project',title:'Đồ án mẫu: Thiết kế mạng doanh nghiệp nhỏ',desc:'Giảng viên sẽ cập nhật đồ án mẫu tại đây.',url:''}
    ],
    officehours:[],
    ustate:{}
  };
}
const _seedData=seedData;
seedData=function(){const d=_seedData();Object.assign(d,upgradeSeed(Date.now()));return d};
const _initDb=initDb;
initDb=function(){
  _initDb();
  const db=mockApi._db();let ch=false;const sd=upgradeSeed(Date.now());
  for(const k in sd){if(!db[k]){db[k]=sd[k];ch=true}}
  if(ch)mockApi._save(db);
};

/* ---- Tiện ích ---- */
/* normS() đã có sẵn ở phần trợ lý AI (bỏ dấu tiếng Việt) — dùng lại, bọc String() cho an toàn */
const normS=s=>norm(String(s||''));
const dayKey=(t=Date.now())=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const isoDay=t=>t?dayKey(t):'';
const fromIso=v=>{const [y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d).getTime()};
const reduceMotion=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function ago(t){const m=Math.floor((Date.now()-t)/60000);if(m<1)return 'vừa xong';if(m<60)return m+' phút trước';const h=Math.floor(m/60);if(h<24)return h+' giờ trước';const d=Math.floor(h/24);return d<30?d+' ngày trước':fmtDate(t)}
function fmtDur(sec){const m=Math.round(sec/60);if(m<60)return m+' phút';return Math.floor(m/60)+' giờ '+(m%60)+' phút'}
/* Trạng thái riêng của từng người dùng (flashcard, ghi chú, chuỗi ngày, huy hiệu...) */
function ustate(uid){const db=mockApi._db();return (db.ustate&&db.ustate[uid])||{}}
function setU(uid,fn){const db=mockApi._db();db.ustate=db.ustate||{};const u=db.ustate[uid]||{};u.flash=u.flash||{};u.notes=u.notes||{};u.days=u.days||{};u.reads=u.reads||{};u.badges=u.badges||[];u.reminders=u.reminders||{};u.readAnn=u.readAnn||{};fn(u);db.ustate[uid]=u;mockApi._save(db);return u}
function touchDay(uid){const k=dayKey();const u=ustate(uid);if(u.days&&u.days[k]!==undefined)return;setU(uid,u=>{u.days[k]=u.days[k]||0})}
function calcStreak(days){days=days||{};let t=Date.now();if(days[dayKey(t)]===undefined)t-=DAY;let n=0;while(days[dayKey(t)]!==undefined){n++;t-=DAY}return n}

/* ---- XP, cấp độ, huy hiệu ---- */
function computeStats(db,uid){
  const u=(db.ustate&&db.ustate[uid])||{};
  const done=(db.progress||[]).filter(p=>p.userId===uid&&p.done).length;
  const subs=(db.submissions||[]).filter(x=>x.userId===uid&&x.score!=null);
  const quizzes=subs.filter(x=>x.type==='quiz'),assigns=subs.filter(x=>x.type==='assignment');
  const bestQuiz=quizzes.reduce((m,x)=>Math.max(m,x.score),0);
  const mastered=Object.values(u.flash||{}).filter(b=>b>=2).length;
  const notes=Object.values(u.notes||{}).filter(t=>t&&t.trim()).length;
  const comments=(db.comments||[]).filter(c=>c.userId===uid).length;
  const streak=calcStreak(u.days);
  const studySec=Object.values(u.days||{}).reduce((a,b)=>a+b,0);
  const xp=done*50+quizzes.reduce((a,x)=>a+x.score*10,0)+assigns.reduce((a,x)=>a+x.score*8,0)+mastered*5+notes*10+comments*5+Math.min(streak,14)*10+Math.floor(studySec/600)*2;
  const level=Math.floor(Math.sqrt(xp/60))+1;
  const base=60*(level-1)**2,next=60*level**2;
  return {done,quizCount:quizzes.length,bestQuiz,mastered,notes,comments,streak,studySec,xp:Math.round(xp),level,pct:Math.min(100,Math.round((xp-base)/(next-base)*100)),next,toNext:Math.max(0,Math.ceil(next-xp))};
}
const BADGES=[
  {id:'first',em:'🚀',name:'Khởi động',desc:'Hoàn thành bài học đầu tiên',ok:(s)=>s.done>=1},
  {id:'allles',em:'📚',name:'Mọt sách',desc:'Hoàn thành tất cả bài học',ok:(s,db)=>s.done>=(db.lessons||[]).length&&s.done>0},
  {id:'st3',em:'🔥',name:'Lửa nhỏ',desc:'Chuỗi học 3 ngày',ok:s=>s.streak>=3},
  {id:'st7',em:'🌋',name:'Bền bỉ',desc:'Chuỗi học 7 ngày',ok:s=>s.streak>=7},
  {id:'fc20',em:'🧠',name:'Trí nhớ tốt',desc:'Thuộc 20 flashcard',ok:s=>s.mastered>=20},
  {id:'q9',em:'🎯',name:'Xạ thủ',desc:'Đạt từ 9 điểm trở lên trong một quiz',ok:s=>s.bestQuiz>=9},
  {id:'note3',em:'✍️',name:'Người ghi chú',desc:'Viết ghi chú cho 3 bài học',ok:s=>s.notes>=3},
  {id:'cmt1',em:'💬',name:'Hay hỏi',desc:'Đặt câu hỏi hoặc bình luận đầu tiên',ok:s=>s.comments>=1},
  {id:'time',em:'⏱️',name:'Kiên trì',desc:'Tổng thời gian học đạt 60 phút',ok:s=>s.studySec>=3600},
  {id:'lv5',em:'👑',name:'Cấp 5',desc:'Đạt cấp độ 5',ok:s=>s.level>=5}
];
function checkBadges(uid){
  const db=mockApi._db(),s=computeStats(db,uid),u=(db.ustate&&db.ustate[uid])||{};
  const had=new Set(u.badges||[]);
  const fresh=BADGES.filter(b=>!had.has(b.id)&&b.ok(s,db));
  if(!fresh.length)return;
  setU(uid,u=>{fresh.forEach(b=>u.badges.push(b.id))});
  if(fresh.length<=2)fresh.forEach(b=>toast(`Huy hiệu mới: ${b.em} ${b.name}`,'success'));
  else toast(`Bạn vừa mở khóa ${fresh.length} huy hiệu mới! 🏅`,'success');
  confetti();
}
function confetti(){
  if(reduceMotion())return;
  const cols=['#2563eb','#0891b2','#7c3aed','#059669','#d97706','#db2777'];
  for(let i=0;i<46;i++){
    const e=document.createElement('i');e.className='confetti';
    e.style.left=Math.random()*100+'vw';e.style.background=cols[i%cols.length];
    e.style.setProperty('--dx',(Math.random()*160-80)+'px');e.style.setProperty('--rot',(Math.random()*720-360)+'deg');
    e.style.animationDuration=(1.3+Math.random()*1.1)+'s';e.style.animationDelay=Math.random()*.25+'s';
    document.body.appendChild(e);setTimeout(()=>e.remove(),2900);
  }
}
/* Số đếm động */
function animateNumbers(root){
  if(!root)return;
  $$('.stat-val,[data-count]',root).forEach(el=>{
    if(el.dataset.cnt)return;el.dataset.cnt='1';
    const m=el.textContent.trim().match(/^(\d+(?:\.\d+)?)(.*)$/);if(!m||reduceMotion())return;
    const target=parseFloat(m[1]),dec=(m[1].split('.')[1]||'').length,suf=m[2];const t0=performance.now(),dur=750;
    const step=t=>{const p=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=(target*e).toFixed(dec)+suf;if(p<1)requestAnimationFrame(step);else el.textContent=m[1]+suf};
    requestAnimationFrame(step);
  });
}
/* Hiệu ứng xuất hiện khi cuộn */
function revealCards(){
  if(reduceMotion())return;
  // Do not translate cards that contain a live WebGL canvas or sit beside it
  // in the packet-simulation grid. Keep the 3D scene on a stable compositor layer.
  const hasSim3D=$('#view.has-sim3d')!==null;
  const els=$$('#view .card, #view .stat-card, #view .hero').filter(e=>!e.closest('.modal')&&!(hasSim3D&&e.closest('.sim3d-layout')));
  if(!('IntersectionObserver' in window)){return}
  const io=new IntersectionObserver((ents)=>{ents.forEach(en=>{if(en.isIntersecting){const el=en.target;io.unobserve(el);el.classList.add('in');setTimeout(()=>el.classList.remove('rv','in'),650)}})},{threshold:.06});
  els.forEach((e,i)=>{e.classList.add('rv');e.style.transitionDelay=Math.min(i,8)*35+'ms';io.observe(e)});
  setTimeout(()=>els.forEach(e=>{e.classList.remove('rv','in');e.style.transitionDelay=''}),1800);
}

/* ---- Đăng ký route mới & biểu tượng ---- */
Object.assign(ICONS,{
  cards:'<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 6V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2"/>',
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  folder:'<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  bell:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  note:'<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4z"/>'
});
Object.assign(ROUTES,{
  flash:{roles:['student'],label:'Flashcard ôn tập',icon:'cards',title:'Flashcard ôn tập'},
  progress:{roles:['student'],label:'Thành tích & Thống kê',icon:'trophy',title:'Thành tích & thống kê cá nhân'},
  calendar:{roles:['student'],label:'Lịch & Thông báo',icon:'calendar',title:'Lịch học & bảng tin lớp'},
  resources:{roles:['student'],label:'Tài nguyên & Hỏi đáp',icon:'folder',title:'Tài nguyên, hỏi đáp & hẹn gặp giảng viên'},
  tnews:{roles:['teacher'],label:'Thông báo & Hỏi đáp',icon:'bell',title:'Thông báo lớp, hỏi đáp & lịch hẹn'}
});

/* ---- Thông báo (chuông) ---- */
function calEvents(db,uid){
  const ev=[];
  CW.visible(db,uid).forEach(a=>ev.push({id:'as-'+a.id,ts:a.deadline,title:a.title,kind:'deadline',sub:'Hạn nộp bài tập',done:(db.submissions||[]).some(x=>x.userId===uid&&x.type==='assignment'&&x.refId===a.id)}));
  (db.announcements||[]).filter(a=>a.date).forEach(a=>ev.push({id:'an-'+a.id,ts:a.date,title:a.title,kind:a.type||'notice',sub:ANN_LABEL[a.type]||'Thông báo',body:a.body}));
  return ev.sort((x,y)=>x.ts-y.ts);
}
function getNotifs(uid){
  const db=mockApi._db(),u=ustate(uid),now=Date.now(),out=[];
  CW.visible(db,uid).forEach(a=>{
    const sent=(db.submissions||[]).some(x=>x.userId===uid&&x.type==='assignment'&&x.refId===a.id);
    if(!sent&&a.deadline>now&&a.deadline-now<=2*DAY)out.push({id:'dl-'+a.id,icon:'clock',tone:'amber',title:a.title,sub:'Sắp hết hạn · '+fmtDateTime(a.deadline),go:'quiz'});
  });
  calEvents(db,uid).forEach(e=>{
    if(!(u.reminders&&u.reminders[e.id])||e.ts<=now||e.ts-now>DAY)return;
    if(e.id.startsWith('as-')&&out.some(o=>o.id==='dl-'+e.id.slice(3)))return;
    out.push({id:'rm-'+e.id,icon:'bell',tone:'violet',title:e.title,sub:'Nhắc lịch · '+fmtDateTime(e.ts),go:'calendar'});
  });
  (db.announcements||[]).filter(a=>now-a.createdAt<14*DAY&&!(u.readAnn||{})[a.id]).forEach(a=>out.push({id:'ann-'+a.id,icon:'bell',tone:'blue',title:a.title,sub:'Thông báo mới · '+ago(a.createdAt),go:'calendar',ann:a.id}));
  return out;
}
function updateBell(){
  const s=getSession();const wrap=$('#bell-wrap');if(!wrap)return;
  if(!s||s.role!=='student'){wrap.style.display='none';return}
  wrap.style.display='';
  const n=getNotifs(s.id).length,d=$('#bell-dot');d.textContent=n>9?'9+':n;d.classList.toggle('show',n>0);
}
function openBell(){
  const s=getSession();if(!s)return;
  const list=getNotifs(s.id);
  const m=openModal(`<div class="modal-head"><h3>${icon('bell')} Thông báo</h3><button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div>
  <div class="modal-body">${list.length?list.map((n,i)=>`<div class="notif" data-i="${i}" tabindex="0"><div class="stat-ico" style="background:var(--${n.tone}-bg);color:var(--${n.tone})">${icon(n.icon)}</div><div class="grow"><b>${esc(n.title)}</b><div class="small text-muted">${esc(n.sub)}</div></div></div>`).join(''):emptyHtml('Không có thông báo mới','Bạn đã xem hết rồi!')}</div>
  <div class="modal-foot"><button class="btn btn-ghost" data-close>Đóng</button>${list.some(n=>n.ann)?'<button class="btn btn-primary" id="bell-readall">'+icon('check')+' Đã đọc tất cả</button>':''}</div>`);
  const mark=ids=>setU(s.id,u=>{ids.forEach(id=>u.readAnn[id]=true)});
  $$('.notif',m).forEach(el=>{const go=()=>{const n=list[+el.dataset.i];if(n.ann)mark([n.ann]);closeModal();nav(n.go)};el.onclick=go;el.onkeydown=e=>{if(e.key==='Enter')go()}});
  const ra=$('#bell-readall',m);if(ra)ra.onclick=()=>{mark(list.filter(n=>n.ann).map(n=>n.ann));closeModal();updateBell();toast('Đã đánh dấu đã đọc','success')};
}

/* ---- Tìm kiếm toàn trang (Ctrl/⌘ + K) ---- */
function searchIndex(role){
  const db=mockApi._db(),items=[];
  Object.entries(ROUTES).filter(([k,r])=>!r.hidden&&r.roles.includes(role)).forEach(([k,r])=>items.push({kind:'Trang',title:r.label,sub:r.title,text:r.label+' '+r.title,go:()=>nav(k)}));
  (db.lessons||[]).forEach(l=>{
    if(role==='student'){
      items.push({kind:'Bài học',title:l.title,sub:l.chapter+' · '+l.summary.slice(0,90),text:l.title+' '+l.summary+' '+(LESSON_TAGS[l.id]||[]).join(' '),go:()=>nav('lesson/'+l.id)});
      (l.content.match(/<h3>[\s\S]*?<\/h3>/g)||[]).forEach((h,i)=>{const t=h.replace(/<[^>]+>/g,'').trim();items.push({kind:'Mục',title:t,sub:l.title,text:t+' '+l.title,go:()=>{sessionStorage.setItem('nwScroll',i);nav('lesson/'+l.id)}})});
    }else items.push({kind:'Bài giảng',title:l.title,sub:l.chapter,text:l.title+' '+l.summary,go:()=>nav('tlessons')});
  });
  if(role==='student'){
    FLASH.forEach(c=>items.push({kind:'Flashcard',title:c.q,sub:c.a,text:c.q+' '+c.a,go:()=>{sessionStorage.setItem('nwCard',c.id);nav('flash')}}));
    FAQ.forEach(f=>items.push({kind:'Hỏi đáp',title:f[0],sub:f[1].slice(0,100),text:f[0]+' '+f[1],go:()=>{sessionStorage.setItem('nwTab','faq');nav('resources')}}));
    (db.resources||[]).forEach(r=>items.push({kind:'Tài nguyên',title:r.title,sub:r.desc,text:r.title+' '+r.desc,go:()=>{sessionStorage.setItem('nwTab','res');nav('resources')}}));
    (db.announcements||[]).forEach(a=>items.push({kind:'Thông báo',title:a.title,sub:a.body.slice(0,90),text:a.title+' '+a.body,go:()=>nav('calendar')}));
    const u=ustate(getSession().id);
    Object.entries(u.notes||{}).forEach(([lid,t])=>{if(t&&t.trim()){const l=(db.lessons||[]).find(x=>x.id===lid);items.push({kind:'Ghi chú',title:t.trim().slice(0,70),sub:'Trong: '+(l?l.title:lid),text:t,go:()=>nav('lesson/'+lid)})}});
  }
  items.forEach(i=>{i.n=normS(i.text);i.nt=normS(i.title)});
  return items;
}
let cmdState={items:[],sel:0,list:[]};
function openSearch(){
  const s=getSession();if(!s)return;
  let el=$('#cmdk');
  if(!el){el=document.createElement('div');el.id='cmdk';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Tìm kiếm');
    el.innerHTML=`<div class="bk"></div><div class="box"><span class="si">${icon('search')}</span><input id="cmdk-in" placeholder="Tìm bài học, mục, flashcard, tài nguyên..." autocomplete="off" aria-label="Từ khóa tìm kiếm"><div class="res" id="cmdk-res" role="listbox"></div><div class="foot"><span><kbd>↑</kbd> <kbd>↓</kbd> chọn</span><span><kbd>Enter</kbd> mở</span><span><kbd>Esc</kbd> đóng</span></div></div>`;
    document.body.appendChild(el);
    $('.bk',el).onclick=closeSearch;
    $('#cmdk-in').oninput=()=>drawSearch();
    $('#cmdk-in').onkeydown=e=>{
      if(e.key==='Escape')closeSearch();
      else if(e.key==='ArrowDown'){e.preventDefault();cmdState.sel=Math.min(cmdState.list.length-1,cmdState.sel+1);paintSel()}
      else if(e.key==='ArrowUp'){e.preventDefault();cmdState.sel=Math.max(0,cmdState.sel-1);paintSel()}
      else if(e.key==='Enter'){e.preventDefault();pickSearch(cmdState.sel)}
    };
  }
  cmdState.items=searchIndex(s.role);cmdState.sel=0;
  el.classList.add('open');const inp=$('#cmdk-in');inp.value='';drawSearch();setTimeout(()=>inp.focus(),30);
}
function closeSearch(){const el=$('#cmdk');if(el)el.classList.remove('open')}
function drawSearch(){
  const q=normS($('#cmdk-in').value.trim()),toks=q.split(/\s+/).filter(Boolean);
  let list;
  if(!toks.length)list=cmdState.items.filter(i=>i.kind==='Trang').slice(0,8);
  else{
    list=cmdState.items.map(i=>{if(!toks.every(t=>i.n.includes(t)))return null;let sc=1;if(i.nt.startsWith(toks[0]))sc=4;else if(toks.every(t=>i.nt.includes(t)))sc=3;else if(i.kind==='Mục')sc=2;return {i,sc}}).filter(Boolean).sort((a,b)=>b.sc-a.sc).slice(0,9).map(x=>x.i);
  }
  cmdState.list=list;cmdState.sel=0;
  $('#cmdk-res').innerHTML=list.length?list.map((i,k)=>`<div class="cmd-item ${k===0?'on':''}" role="option" data-k="${k}"><span class="cmd-kind">${esc(i.kind)}</span><div style="min-width:0"><b>${esc(i.title.length>90?i.title.slice(0,90)+'…':i.title)}</b><small>${esc(i.sub||'')}</small></div></div>`).join(''):`<div class="empty" style="padding:30px">${icon('search')}<b>Không tìm thấy "${esc($('#cmdk-in').value)}"</b><span class="small">Thử từ khóa khác, ví dụ: subnet, tcp, dns</span></div>`;
  $$('#cmdk-res .cmd-item').forEach(e=>{e.onclick=()=>pickSearch(+e.dataset.k);e.onmousemove=()=>{cmdState.sel=+e.dataset.k;paintSel()}});
}
function paintSel(){$$('#cmdk-res .cmd-item').forEach((e,k)=>{e.classList.toggle('on',k===cmdState.sel);if(k===cmdState.sel)e.scrollIntoView({block:'nearest'})})}
function pickSearch(k){const it=cmdState.list[k];if(!it)return;closeSearch();it.go()}
document.addEventListener('keydown',e=>{
  const typing=/^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName||''))||e.target.isContentEditable;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(getSession())openSearch()}
  else if(e.key==='/'&&!typing&&getSession()){e.preventDefault();openSearch()}
});

/* =====================================================================
   NÂNG CẤP v3 — Phần 2: các màn hình sinh viên (dashboard, bài học, flashcard, thành tích, lịch, tài nguyên)
   ===================================================================== */

/* ---------- DASHBOARD: hero + gamification + bảng tin ---------- */
const _dashView=VIEWS.dashboard;
VIEWS.dashboard=async(p,s)=>{
  let html=await _dashView(p,s);
  const db=mockApi._db(),st=computeStats(db,s.id),u=ustate(s.id);
  const doneIds=new Set((db.progress||[]).filter(x=>x.userId===s.id&&x.done).map(x=>x.lessonId));
  const next=(db.lessons||[]).find(l=>!doneIds.has(l.id));
  const first=esc(s.name.split(' ').pop());
  const myClass=classOf((db.users.find(x=>x.id===s.id)||{}).classId);
  const hero=`<section class="hero" aria-label="Chào mừng">
    <div>
      <h2>Chào ${first} 👋 Sẵn sàng chinh phục mạng máy tính?</h2>
      <p>${next?`Bài tiếp theo của bạn: <b>${esc(next.title)}</b>.`:'Bạn đã hoàn thành mọi bài học — hãy ôn lại bằng flashcard và quiz!'}</p>
      <div class="hero-meta">
        <span class="hero-pill">${icon('grad')} ${myClass?'Lớp '+esc(myClass.name):'Chưa phân lớp'}</span>
        <span class="hero-pill">${icon('flame')} Chuỗi <b data-count>${st.streak}</b> ngày</span>
        <span class="hero-pill">${icon('award')} <b data-count>${st.xp}</b> XP</span>
        <span class="hero-pill">${icon('clock')} ${fmtDur(st.studySec)} đã học</span>
      </div>
      <div class="hero-xp"><small>Cấp ${st.level} → ${st.level+1} · còn ${st.toNext} XP</small><div class="bar"><div style="width:${st.pct}%"></div></div></div>
      <div class="flex" style="gap:10px;flex-wrap:wrap">
        ${next?`<button class="btn btn-white" onclick="nav('lesson/${next.id}')">${icon('play')} Học tiếp</button>`:''}
        <button class="btn btn-glass" onclick="nav('flash')">${icon('cards')} Ôn flashcard</button>
        <button class="btn btn-glass" onclick="nav('quiz')">${icon('quiz')} Làm quiz</button>
      </div>
    </div>
    <svg class="art" viewBox="0 0 260 190" aria-hidden="true">
      <g stroke="rgba(255,255,255,.55)" stroke-width="2" fill="none"><path d="M50 50 L130 95 L210 45"/><path d="M130 95 L70 150"/><path d="M130 95 L195 150"/></g>
      <circle r="4" fill="#fff"><animateMotion dur="3.2s" repeatCount="indefinite" path="M50 50 L130 95 L210 45"/></circle>
      <circle r="4" fill="#fde68a"><animateMotion dur="2.6s" repeatCount="indefinite" path="M70 150 L130 95 L195 150"/></circle>
      <g fill="#fff"><circle class="pulse-node" cx="50" cy="50" r="11"/><circle class="pulse-node" cx="130" cy="95" r="15" style="animation-delay:.4s"/><circle class="pulse-node" cx="210" cy="45" r="11" style="animation-delay:.8s"/><circle class="pulse-node" cx="70" cy="150" r="10" style="animation-delay:1.2s"/><circle class="pulse-node" cx="195" cy="150" r="10" style="animation-delay:1.6s"/></g>
    </svg></section>`;
  const a=html.indexOf('<div class="page-head">'),b=html.indexOf('<div class="grid grid-4 mb">');
  if(a>=0&&b>a)html=html.slice(0,a)+hero+html.slice(b);
  const anns=[...(db.announcements||[])].sort((x,y)=>y.createdAt-x.createdAt).slice(0,3);
  const got=BADGES.filter(bd=>(u.badges||[]).includes(bd.id));
  const extra=`<div class="grid grid-2 mt">
    <div class="card"><div class="card-title">${icon('bell')} Bảng tin lớp <a href="#/calendar" class="small" style="margin-left:auto">Xem lịch →</a></div>
      ${anns.length?anns.map(x=>`<div class="feed-item"><span class="badge ${x.type==='exam'?'badge-amber':x.type==='schedule'?'badge-cyan':'badge-violet'}">${ANN_LABEL[x.type]||'Thông báo'}</span><h4>${esc(x.title)}</h4><p>${esc(x.body.slice(0,110))}${x.body.length>110?'…':''}</p></div>`).join(''):emptyHtml('Chưa có thông báo')}
    </div>
    <div class="card"><div class="card-title">${icon('trophy')} Huy hiệu của bạn <a href="#/progress" class="small" style="margin-left:auto">Tất cả →</a></div>
      ${got.length?`<div class="badge-grid">${got.slice(-4).map(bd=>`<div class="ach got"><span class="em">${bd.em}</span><b>${bd.name}</b><small>${bd.desc}</small></div>`).join('')}</div>`:`<div class="empty" style="padding:26px"><span style="font-size:34px">🏅</span><b>Chưa có huy hiệu</b><span class="small">Hoàn thành bài học đầu tiên để nhận huy hiệu "Khởi động"!</span></div>`}
    </div></div>`;
  return html+extra;
};

/* ---------- THƯ VIỆN BÀI HỌC: lộ trình + tìm kiếm + lọc ---------- */
VIEWS.lessons=async(_,s)=>{
  const [lessons,progress]=await Promise.all([mockApi.list('lessons'),mockApi.list('progress')]);
  const u=ustate(s.id),reads=u.reads||{};
  const doneIds=new Set(progress.filter(p=>p.userId===s.id&&p.done).map(p=>p.lessonId));
  const cur=lessons.findIndex(l=>!doneIds.has(l.id));
  const pct=lessons.length?Math.round(doneIds.size/lessons.length*100):0;
  const chapters=[...new Set(lessons.map(l=>l.chapter))];
  const tags=[...new Set(lessons.flatMap(l=>LESSON_TAGS[l.id]||[]))];
  const status=l=>doneIds.has(l.id)?'done':(reads[l.id]>0?'doing':'todo');
  return `
  <div class="page-head"><div><h2>Thư viện bài học</h2><p>${lessons.length} chương · ${doneIds.size} đã hoàn thành</p></div></div>
  <div class="card roadmap"><div class="card-title">${icon('network')} Lộ trình học <span class="badge badge-green" style="margin-left:auto">${pct}% hoàn thành</span></div>
    <div class="progress"><div style="width:${pct}%"></div></div>
    <div class="rm-track" role="list">${lessons.map((l,i)=>`<div class="rm-step ${doneIds.has(l.id)?'done':i===cur?'cur':''}" role="listitem" tabindex="0" data-go="${l.id}"><div class="rm-dot">${doneIds.has(l.id)?icon('check'):i+1}</div><b>${esc(l.title)}</b><small>${l.duration} phút</small></div>`).join('')}</div>
  </div>
  <div class="filter-bar">
    <div class="search-box">${icon('search')}<input id="ls-q" type="search" placeholder="Tìm bài học, chủ đề, thẻ..." aria-label="Tìm bài học"></div>
    <select class="role-select" id="ls-ch" aria-label="Lọc theo chương"><option value="">Mọi chương</option>${chapters.map(c=>`<option>${esc(c)}</option>`).join('')}</select>
    <div class="chips" id="ls-st"><button class="chip on" data-v="">Tất cả</button><button class="chip" data-v="todo">Chưa học</button><button class="chip" data-v="doing">Đang học</button><button class="chip" data-v="done">Hoàn thành</button></div>
  </div>
  ${tags.length?`<div class="chips mb" id="ls-tags" aria-label="Lọc theo thẻ">${tags.map(t=>`<button class="chip" data-t="${esc(t)}">#${esc(t)}</button>`).join('')}</div>`:''}
  ${lessons.length?`<div class="grid grid-2" id="ls-grid">${lessons.map((l,i)=>{const st=status(l),rp=doneIds.has(l.id)?100:Math.round(reads[l.id]||0);return `
    <div class="card card-hover lesson-card ${st==='done'?'done':''}" tabindex="0" role="link" data-id="${l.id}" data-st="${st}" data-ch="${esc(l.chapter)}" data-tags="${esc((LESSON_TAGS[l.id]||[]).join('|'))}" data-n="${esc(normS(l.title+' '+l.summary+' '+l.chapter+' '+(LESSON_TAGS[l.id]||[]).join(' ')))}">
      <div class="lesson-num">${st==='done'?icon('check'):i+1}</div>
      <div class="lesson-body" style="min-width:0"><h3>${esc(l.title)}</h3><p>${esc(l.summary)}</p>
        <div class="lesson-meta"><span class="badge badge-gray">${esc(l.chapter)}</span><span class="badge badge-cyan">${icon('clock')} ${l.duration} phút</span>${st==='done'?'<span class="badge badge-green">Đã hoàn thành</span>':st==='doing'?'<span class="badge badge-amber">Đang học · '+rp+'%</span>':'<span class="badge badge-blue">Chưa học</span>'}</div>
        ${(LESSON_TAGS[l.id]||[]).length?`<div class="tagline">${LESSON_TAGS[l.id].map(t=>`<span class="tag">#${esc(t)}</span>`).join('')}</div>`:''}
        <div class="mini-progress" aria-label="Tiến độ đọc ${rp}%"><div style="width:${rp}%"></div></div>
      </div></div>`}).join('')}</div>
    <div id="ls-empty" style="display:none" class="card">${emptyHtml('Không có bài học phù hợp','Hãy thử bỏ bớt bộ lọc hoặc đổi từ khóa.')}</div>`:emptyHtml('Chưa có bài học nào','Giảng viên chưa đăng nội dung.')}`;
};
BINDS.lessons=async()=>{
  $$('.rm-step').forEach(e=>{e.onclick=()=>nav('lesson/'+e.dataset.go);e.onkeydown=ev=>{if(ev.key==='Enter')nav('lesson/'+e.dataset.go)}});
  $$('#ls-grid .lesson-card').forEach(e=>{e.onclick=()=>nav('lesson/'+e.dataset.id);e.onkeydown=ev=>{if(ev.key==='Enter')nav('lesson/'+e.dataset.id)}});
  const f={q:'',ch:'',st:'',tag:''};
  const apply=()=>{
    let n=0;
    $$('#ls-grid .lesson-card').forEach(c=>{
      const ok=(!f.q||c.dataset.n.includes(normS(f.q)))&&(!f.ch||c.dataset.ch===f.ch)&&(!f.st||c.dataset.st===f.st)&&(!f.tag||c.dataset.tags.split('|').includes(f.tag));
      c.style.display=ok?'':'none';if(ok)n++;
    });
    const em=$('#ls-empty');if(em)em.style.display=n?'none':'';
  };
  const q=$('#ls-q');if(!q)return;
  q.oninput=()=>{f.q=q.value.trim();apply()};
  $('#ls-ch').onchange=e=>{f.ch=e.target.value;apply()};
  $$('#ls-st .chip').forEach(b=>b.onclick=()=>{$$('#ls-st .chip').forEach(x=>x.classList.remove('on'));b.classList.add('on');f.st=b.dataset.v;apply()});
  $$('#ls-tags .chip').forEach(b=>b.onclick=()=>{const on=b.classList.toggle('on');$$('#ls-tags .chip').forEach(x=>{if(x!==b)x.classList.remove('on')});f.tag=on?b.dataset.t:'';apply()});
};

/* ---------- TRANG BÀI HỌC: media, ghi chú, hỏi đáp, điều hướng ---------- */
const _lessonView=VIEWS.lesson;
VIEWS.lesson=async(id,s)=>{
  let html=await _lessonView(id,s);
  if(!html.includes('lesson-content'))return html;
  const db=mockApi._db(),lessons=db.lessons||[],i=lessons.findIndex(l=>l.id===id),l=lessons[i];
  const note=(ustate(s.id).notes||{})[id]||'';
  const prev=lessons[i-1],next=lessons[i+1];
  const media=(l.media||[]).map(m=>{
    const yt=m.type==='youtube'&&(m.url.match(/(?:v=|youtu\.be\/|embed\/)([\w-]{11})/)||[])[1];
    if(yt)return `<div><b class="small">${esc(m.title||'Video')}</b><iframe loading="lazy" title="${esc(m.title||'Video bài giảng')}" src="https://www.youtube-nocookie.com/embed/${yt}" allowfullscreen></iframe></div>`;
    if(/^https?:/.test(m.url))return `<div><b class="small">${esc(m.title||'Tài liệu')}</b><iframe loading="lazy" title="${esc(m.title||'Tài liệu')}" src="${esc(m.url)}"></iframe></div>`;
    return '';
  }).join('');
  html+=`
  ${media?`<div class="card mt"><div class="card-title">${icon('file')} Tài liệu đính kèm</div><div class="media-grid">${media}</div></div>`:''}
  <div class="lesson-nav">${prev?`<button class="btn btn-ghost" onclick="nav('lesson/${prev.id}')">${icon('arrowL')} ${esc(prev.title)}</button>`:'<span></span>'}${next?`<button class="btn btn-primary" onclick="nav('lesson/${next.id}')">${esc(next.title)} ${icon('arrowR')}</button>`:''}</div>
  <div class="card mt" id="notes-card"><div class="card-title">${icon('note')} Ghi chú của tôi <span class="small text-muted" id="note-status" style="margin-left:auto;font-weight:600">Tự động lưu</span></div>
    <textarea class="note-ta" id="note-ta" placeholder="Ghi lại ý chính, công thức, thắc mắc của bạn về bài này..." aria-label="Ghi chú bài học">${esc(note)}</textarea></div>
  <div class="card mt" id="cmt-card"><div class="card-title">${icon('chat')} Hỏi đáp & thảo luận <span class="badge badge-gray" id="cmt-count" style="margin-left:auto"></span></div>
    <div class="cmt-form"><textarea id="cmt-ta" rows="2" placeholder="Đặt câu hỏi hoặc chia sẻ hiểu biết của bạn về bài học này..." aria-label="Nội dung bình luận"></textarea><button class="btn btn-primary" id="cmt-send">${icon('send')} Gửi</button></div>
    <div id="cmt-list"></div></div>`;
  return html;
};
function cmtHtml(c,all,s,reply){
  const mine=c.userId===s.id,replies=all.filter(r=>r.parentId===c.id).sort((a,b)=>a.createdAt-b.createdAt);
  return `<div class="cmt" data-id="${c.id}"><div class="avatar">${initials(c.userName)}</div><div class="cmt-body">
    <div class="cmt-head"><b>${esc(c.userName)}</b>${c.role==='teacher'?'<span class="badge badge-violet" style="font-size:10px;padding:2px 8px">Giảng viên</span>':''}<span class="small text-muted">${ago(c.createdAt)}</span></div>
    <div class="cmt-text">${esc(c.text)}</div>
    <div class="cmt-actions">${reply?'':`<button data-act="reply">Trả lời</button>`}${mine?`<button data-act="del">Xóa</button>`:''}</div>
    ${replies.length?`<div class="cmt-replies">${replies.map(r=>cmtHtml(r,all,s,true)).join('')}</div>`:''}
  </div></div>`;
}
async function drawComments(id,s){
  const all=(mockApi._db().comments||[]).filter(c=>c.lessonId===id);
  const top=all.filter(c=>!c.parentId).sort((a,b)=>b.createdAt-a.createdAt);
  const box=$('#cmt-list');if(!box)return;
  $('#cmt-count').textContent=all.length+' bình luận';
  box.innerHTML=top.length?top.map(c=>cmtHtml(c,all,s,false)).join(''):`<div class="empty" style="padding:24px">${icon('chat')}<b>Chưa có thảo luận nào</b><span class="small">Hãy là người đầu tiên đặt câu hỏi!</span></div>`;
  $$('[data-act="reply"]',box).forEach(b=>b.onclick=()=>{
    const pid=b.closest('.cmt').dataset.id;
    openFormModal({title:'Trả lời bình luận',fields:[{name:'text',label:'Nội dung trả lời',type:'textarea',required:true,rows:3}],submitLabel:'Gửi trả lời',onSubmit:async v=>{
      await mockApi.create('comments',{lessonId:id,parentId:pid,userId:s.id,userName:s.name,role:s.role,text:v.text});drawComments(id,s);checkBadges(s.id);updateBell()}});
  });
  $$('[data-act="del"]',box).forEach(b=>b.onclick=()=>{
    const cid=b.closest('.cmt').dataset.id;
    openConfirm('Xóa bình luận?','Bình luận và các trả lời của nó sẽ bị xóa.',async()=>{
      const rep=(mockApi._db().comments||[]).filter(r=>r.parentId===cid);
      for(const r of rep)await mockApi.remove('comments',r.id);
      await mockApi.remove('comments',cid);drawComments(id,s);
    });
  });
}
const _lessonBind=BINDS.lesson;
BINDS.lesson=async(id,s)=>{
  await _lessonBind(id,s);
  const content=$('.lesson-content');if(!content)return;
  // 1) Tiến độ đọc + lưu phần trăm đã đọc
  let bar=$('#read-bar');if(bar)bar.remove();
  bar=document.createElement('div');bar.id='read-bar';bar.innerHTML='<div></div>';bar.setAttribute('aria-hidden','true');document.body.appendChild(bar);
  if(window._readH)window.removeEventListener('scroll',window._readH);
  let saved=0,timer=null;
  window._readH=()=>{
    const r=content.getBoundingClientRect(),total=r.height-window.innerHeight*.6;
    const p=Math.max(0,Math.min(100,(-r.top+window.innerHeight*.4)/Math.max(1,total)*100));
    $('#read-bar>div').style.width=p+'%';
    if(p>saved+4&&!timer){timer=setTimeout(()=>{timer=null;const cur=(ustate(s.id).reads||{})[id]||0;if(p>cur)setU(s.id,u=>{u.reads[id]=Math.round(p)});saved=p},1200)}
  };
  window.addEventListener('scroll',window._readH,{passive:true});window._readH();
  // 2) Ghi chú tự động lưu
  const ta=$('#note-ta'),stEl=$('#note-status');let nt=null;
  if(ta)ta.oninput=()=>{stEl.textContent='Đang lưu...';clearTimeout(nt);nt=setTimeout(()=>{setU(s.id,u=>{u.notes[id]=ta.value});stEl.textContent='Đã lưu ✓';checkBadges(s.id)},600)};
  // 3) Hỏi đáp
  drawComments(id,s);
  const send=$('#cmt-send');
  if(send)send.onclick=async()=>{
    const t=$('#cmt-ta').value.trim();if(!t){toast('Hãy nhập nội dung bình luận','error');return}
    send.disabled=true;await mockApi.create('comments',{lessonId:id,userId:s.id,userName:s.name,role:s.role,text:t});
    $('#cmt-ta').value='';send.disabled=false;drawComments(id,s);toast('Đã đăng bình luận (+5 XP)','success');checkBadges(s.id);
  };
  // 4) Cuộn tới mục được chọn từ ô tìm kiếm
  const sc=sessionStorage.getItem('nwScroll');
  if(sc!==null){sessionStorage.removeItem('nwScroll');const h=$$('h3',content)[+sc];if(h)setTimeout(()=>h.scrollIntoView({behavior:'smooth',block:'start'}),160)}
  // 5) Hiệu ứng khi đánh dấu hoàn thành
  const btn=$('#btn-done');
  if(btn){const will=btn.textContent.includes('Đánh dấu hoàn thành');btn.addEventListener('click',()=>{if(will){confetti();toast('+50 XP ⚡','success')}})}
};

/* ---------- FLASHCARD ---------- */
VIEWS.flash=async()=>`<div class="page-head"><div><h2>Flashcard ôn tập</h2><p>${FLASH.length} thẻ từ khóa, công thức và thuật ngữ · lặp lại ngắt quãng: thẻ chưa thuộc sẽ xuất hiện trước</p></div></div><div class="fc-wrap" id="fc-root"></div>`;
BINDS.flash=async(_,s)=>{
  const root=$('#fc-root');let filter='all',deck=[],idx=0,flipped=false,ses={ok:0,again:0};
  const build=()=>{
    const fl=ustate(s.id).flash||{};
    let cards=FLASH.filter(c=>filter==='all'||(filter==='weak'?(fl[c.id]||0)<2:c.ch===filter));
    deck=[...cards].sort((a,b)=>(fl[a.id]||0)-(fl[b.id]||0)||Math.random()-.5);
    const want=sessionStorage.getItem('nwCard');
    if(want){sessionStorage.removeItem('nwCard');const k=deck.findIndex(c=>c.id===want);if(k>0)deck.unshift(...deck.splice(k,1))}
    idx=0;flipped=false;ses={ok:0,again:0};
  };
  const draw=()=>{
    const fl=ustate(s.id).flash||{};
    const mastered=FLASH.filter(c=>(fl[c.id]||0)>=2).length,learning=FLASH.filter(c=>(fl[c.id]||0)===1).length,fresh=FLASH.filter(c=>fl[c.id]===undefined).length;
    const chips=[['all','Tất cả'],['weak','Chưa thuộc'],...Object.keys(CH_LABEL).map(k=>[k,CH_LABEL[k]])];
    const c=deck[idx];
    root.innerHTML=`
    <div class="fc-stats"><div><b>${FLASH.length}</b><span>Tổng thẻ</span></div><div><b style="color:var(--green)">${mastered}</b><span>Đã thuộc</span></div><div><b style="color:var(--amber)">${learning}</b><span>Đang học</span></div><div><b style="color:var(--muted)">${fresh}</b><span>Chưa học</span></div></div>
    <div class="progress mb" aria-label="Đã thuộc ${mastered}/${FLASH.length}"><div style="width:${Math.round(mastered/FLASH.length*100)}%"></div></div>
    <div class="chips mb" id="fc-chips">${chips.map(([v,t])=>`<button class="chip ${filter===v?'on':''}" data-v="${v}">${t}</button>`).join('')}</div>
    ${!deck.length?`<div class="card fc-done"><div class="big">🎉</div><h3>Không có thẻ nào ở bộ lọc này</h3><p class="text-muted">Bạn đã thuộc hết thẻ trong nhóm này!</p></div>`
    :idx>=deck.length?`<div class="card fc-done"><div class="big">🏁</div><h3>Hoàn thành lượt ôn!</h3><p class="text-muted mb">Đã thuộc ${ses.ok} · Cần ôn lại ${ses.again} / ${deck.length} thẻ</p><div class="flex" style="justify-content:center;gap:10px;flex-wrap:wrap"><button class="btn btn-primary" id="fc-again">${icon('refresh')} Ôn lại thẻ chưa thuộc</button><button class="btn btn-ghost" onclick="nav('quiz')">${icon('quiz')} Làm quiz</button></div></div>`
    :`<div class="small text-muted mb" style="text-align:center">Thẻ ${idx+1} / ${deck.length}</div>
    <div class="fc-stage"><div class="fc-card ${flipped?'flipped':''}" id="fc-card" role="button" tabindex="0" aria-label="Lật thẻ">
      <div class="fc-face fc-front"><span class="badge badge-blue fc-tag">${CH_LABEL[c.ch]}</span><div class="fc-box" title="Mức nhớ">${[1,2,3].map(n=>`<i class="${(fl[c.id]||0)>=n?'on':''}"></i>`).join('')}</div><div class="fc-q">${esc(c.q)}</div><span class="fc-hint">Bấm hoặc nhấn Space để xem đáp án</span></div>
      <div class="fc-face fc-back"><span class="badge badge-green fc-tag">Đáp án</span><div class="fc-a">${esc(c.a)}</div></div></div></div>
    <div class="fc-actions"><button class="btn btn-danger" id="fc-no">${icon('x')} Chưa thuộc <kbd>1</kbd></button><button class="btn btn-ghost btn-icon" id="fc-prev" aria-label="Thẻ trước">${icon('arrowL')}</button><button class="btn btn-ghost btn-icon" id="fc-next" aria-label="Thẻ sau">${icon('arrowR')}</button><button class="btn btn-green" id="fc-yes">${icon('check')} Đã thuộc <kbd>2</kbd></button></div>`}`;
    $$('#fc-chips .chip').forEach(b=>b.onclick=()=>{filter=b.dataset.v;build();draw()});
    const card=$('#fc-card');if(card){card.onclick=flip;card.onkeydown=e=>{if(e.key==='Enter')flip()}}
    const on=(id,fn)=>{const e=$(id);if(e)e.onclick=fn};
    on('#fc-yes',()=>mark(true));on('#fc-no',()=>mark(false));
    on('#fc-prev',()=>{if(idx>0){idx--;flipped=false;draw()}});on('#fc-next',()=>{if(idx<deck.length){idx++;flipped=false;draw()}});
    on('#fc-again',()=>{filter='weak';build();draw()});
  };
  const flip=()=>{const c=$('#fc-card');if(!c)return;flipped=!flipped;c.classList.toggle('flipped',flipped)};
  const mark=ok=>{
    const c=deck[idx];if(!c)return;
    setU(s.id,u=>{const b=u.flash[c.id]||0;u.flash[c.id]=ok?Math.min(3,b+1):0});
    ok?ses.ok++:ses.again++;idx++;flipped=false;draw();checkBadges(s.id);
    if(idx>=deck.length&&ses.ok>=ses.again&&ses.ok>0)confetti();
  };
  if(window._fcKey)document.removeEventListener('keydown',window._fcKey);
  window._fcKey=e=>{
    if(parseHash().name!=='flash'||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||$('#modal-root.open')||$('#cmdk.open'))return;
    if(e.key===' '){e.preventDefault();flip()}
    else if(e.key==='ArrowRight'){if(idx<deck.length){idx++;flipped=false;draw()}}
    else if(e.key==='ArrowLeft'){if(idx>0){idx--;flipped=false;draw()}}
    else if(e.key==='1')mark(false);else if(e.key==='2')mark(true);
  };
  document.addEventListener('keydown',window._fcKey);
  build();draw();
};

/* ---------- THÀNH TÍCH & THỐNG KÊ CÁ NHÂN ---------- */
VIEWS.progress=async(_,s)=>{
  const db=mockApi._db(),st=computeStats(db,s.id),u=ustate(s.id);
  const lessons=db.lessons||[],doneIds=new Set((db.progress||[]).filter(p=>p.userId===s.id&&p.done).map(p=>p.lessonId));
  const names=['CN','T2','T3','T4','T5','T6','T7'];
  const days=[...Array(7)].map((_,k)=>{const t=Date.now()-(6-k)*DAY;return {l:names[new Date(t).getDay()],m:Math.round(((u.days||{})[dayKey(t)]||0)/60)}});
  const mx=Math.max(10,...days.map(d=>d.m));
  const sc=(db.submissions||[]).filter(x=>x.userId===s.id&&x.score!=null).sort((a,b)=>a.createdAt-b.createdAt).slice(-10);
  const pts=sc.map((x,i)=>[sc.length>1?20+i*(260/(sc.length-1)):150,100-x.score*8.5]);
  const students=(db.users||[]).filter(x=>x.role==='student'&&x.status==='active');
  const board=students.map(x=>{const stx=computeStats(db,x.id),ux=(db.ustate&&db.ustate[x.id])||{};return {id:x.id,name:x.name,xp:stx.xp,level:stx.level,anon:!!ux.anon}}).sort((a,b)=>b.xp-a.xp);
  const rankOf=board.findIndex(b=>b.id===s.id)+1;
  const lbName=(b,i)=>b.id===s.id?esc(b.name)+' (bạn)':(b.anon?'Ẩn danh #'+(i+1):esc(b.name));
  return `
  <div class="page-head"><div><h2>Thành tích & thống kê</h2><p>Theo dõi tiến độ, huy hiệu và thứ hạng của bạn trong lớp</p></div></div>
  <div class="grid grid-4 mb">
    <div class="card stat-card"><div class="lv-ring" style="--p:${st.pct}"><div><div><b>${st.level}</b><br><small>Cấp</small></div></div></div><div><div class="stat-val">${st.xp}</div><div class="stat-lbl">XP · còn ${st.toNext} lên cấp</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--amber-bg);color:var(--amber)">${icon('flame')}</div><div><div class="stat-val">${st.streak}</div><div class="stat-lbl">Ngày liên tiếp</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--cyan-bg);color:var(--cyan)">${icon('clock')}</div><div><div class="stat-val" data-skip style="font-size:20px">${fmtDur(st.studySec)}</div><div class="stat-lbl">Tổng thời gian học</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--violet-bg);color:var(--violet)">${icon('cards')}</div><div><div class="stat-val">${st.mastered}/${FLASH.length}</div><div class="stat-lbl">Flashcard đã thuộc</div></div></div>
  </div>
  <div class="grid grid-2 mb">
    <div class="card"><div class="card-title">${icon('chart')} Thời gian học 7 ngày qua (phút)</div>
      <div class="bars" role="img" aria-label="Biểu đồ thời gian học 7 ngày">${days.map(d=>`<div><em>${d.m}</em><div class="bar" style="height:${Math.max(3,d.m/mx*100)}%"></div><span>${d.l}</span></div>`).join('')}</div></div>
    <div class="card"><div class="card-title">${icon('award')} Điểm quiz & bài tập gần đây</div>
      ${pts.length>=2?`<svg viewBox="0 0 300 120" style="width:100%;height:150px" role="img" aria-label="Biểu đồ điểm"><g stroke="var(--border)" stroke-width="1">${[0,2.5,5,7.5,10].map(v=>`<line x1="14" x2="296" y1="${100-v*8.5}" y2="${100-v*8.5}"/>`).join('')}</g><polyline fill="none" stroke="var(--primary)" stroke-width="3" stroke-linejoin="round" points="${pts.map(p=>p.join(',')).join(' ')}"/>${pts.map((p,i)=>`<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="var(--surface)" stroke="var(--primary)" stroke-width="2.5"><title>${sc[i].score}/10</title></circle>`).join('')}<text x="2" y="14" font-size="9" fill="var(--faint)">10</text><text x="2" y="102" font-size="9" fill="var(--faint)">0</text></svg>`:emptyHtml('Chưa đủ dữ liệu','Làm thêm quiz hoặc nộp bài để xem xu hướng điểm.')}</div>
  </div>
  <div class="grid grid-2 mb">
    <div class="card"><div class="card-title">${icon('book')} Tiến độ theo chương</div>
      ${lessons.map(l=>{const done=doneIds.has(l.id),r=done?100:Math.round((u.reads||{})[l.id]||0);return `<div style="margin-bottom:13px"><div class="flex" style="justify-content:space-between"><b class="small">${esc(l.title)}</b><span class="small text-muted">${done?'Hoàn thành':r+'%'}</span></div><div class="progress" style="height:7px;margin-top:5px"><div style="width:${r}%"></div></div></div>`}).join('')||emptyHtml('Chưa có bài học')}</div>
    <div class="card"><div class="card-title">${icon('trophy')} Bảng xếp hạng lớp <span class="badge badge-blue" style="margin-left:auto">Hạng ${rankOf||'—'}/${board.length}</span></div>
      ${board.slice(0,6).map((b,i)=>`<div class="lb-row ${b.id===s.id?'me':''}"><span class="lb-rank">${['🥇','🥈','🥉'][i]||i+1}</span><div class="avatar" style="width:30px;height:30px;font-size:11px">${b.id===s.id||!b.anon?initials(b.name):'?'}</div><div class="grow"><b class="small">${lbName(b,i)}</b></div><span class="small text-muted">Cấp ${b.level}</span><b>${b.xp} XP</b></div>`).join('')}
      <label class="check mt" style="display:flex;gap:8px;font-size:13px"><input type="checkbox" id="lb-anon" ${u.anon?'checked':''}> Ẩn tên tôi khỏi bảng xếp hạng</label></div>
  </div>
  <div class="card"><div class="card-title">${icon('award')} Huy hiệu <span class="badge badge-amber" style="margin-left:auto">${(u.badges||[]).length}/${BADGES.length}</span></div>
    <div class="badge-grid">${BADGES.map(b=>{const g=(u.badges||[]).includes(b.id);return `<div class="ach ${g?'got':'locked'}" title="${g?'Đã đạt':'Chưa đạt'}"><span class="em">${g?b.em:'🔒'}</span><b>${b.name}</b><small>${b.desc}</small></div>`}).join('')}</div></div>`;
};
BINDS.progress=async(_,s)=>{
  const c=$('#lb-anon');if(c)c.onchange=()=>{setU(s.id,u=>{u.anon=c.checked});toast(c.checked?'Tên của bạn đã được ẩn':'Tên của bạn hiển thị lại','info');render()};
};

/* ---------- LỊCH & BẢNG TIN ---------- */
VIEWS.calendar=async()=>`<div class="page-head"><div><h2>Lịch học & bảng tin lớp</h2><p>Hạn nộp bài, lịch kiểm tra, thay đổi lịch học — bật nhắc nhở để không bỏ lỡ</p></div></div><div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)" id="cal-layout"><div id="cal-main"></div><div id="cal-side"></div></div>`;
BINDS.calendar=async(_,s)=>{
  let cur=new Date();cur.setDate(1);let sel=dayKey();
  const draw=()=>{
    const db=mockApi._db(),u=ustate(s.id),ev=calEvents(db,s.id),by={};
    ev.forEach(e=>{(by[dayKey(e.ts)]=by[dayKey(e.ts)]||[]).push(e)});
    const y=cur.getFullYear(),m=cur.getMonth(),first=new Date(y,m,1),lead=(first.getDay()+6)%7,dim=new Date(y,m+1,0).getDate();
    const cells=[];for(let i=0;i<lead;i++){cells.push({t:new Date(y,m,1-lead+i),out:true})}
    for(let d=1;d<=dim;d++)cells.push({t:new Date(y,m,d)});
    while(cells.length%7)cells.push({t:new Date(y,m+1,cells.length-lead-dim+1),out:true});
    const title=cur.toLocaleDateString('vi-VN',{month:'long',year:'numeric'});
    const dayEv=by[sel]||[];
    $('#cal-main').innerHTML=`<div class="card"><div class="cal-head"><h3>${title}</h3><div class="flex" style="gap:6px"><button class="btn btn-ghost btn-icon" id="cal-prev" aria-label="Tháng trước">${icon('arrowL')}</button><button class="btn btn-ghost btn-sm" id="cal-today">Hôm nay</button><button class="btn btn-ghost btn-icon" id="cal-next" aria-label="Tháng sau">${icon('arrowR')}</button></div></div>
      <div class="cal-grid">${['T2','T3','T4','T5','T6','T7','CN'].map(d=>`<div class="cal-dow">${d}</div>`).join('')}${cells.map(c=>{const k=dayKey(c.t.getTime()),es=by[k]||[];return `<button class="cal-day ${c.out?'out':''} ${k===dayKey()?'today':''} ${k===sel?'sel':''} ${es.length?'has':''}" data-k="${k}" aria-label="${c.t.getDate()} tháng ${c.t.getMonth()+1}${es.length?', '+es.length+' sự kiện':''}"><b>${c.t.getDate()}</b>${es.slice(0,2).map(e=>`<span class="cal-ev ev-${e.kind} ${e.done?'ev-done':''}">${esc(e.title)}</span>`).join('')}${es.length>2?`<span class="small text-muted">+${es.length-2}</span>`:''}</button>`}).join('')}</div>
      <div class="flex mt" style="gap:12px;flex-wrap:wrap;font-size:12px"><span class="cal-ev ev-deadline">Hạn nộp</span><span class="cal-ev ev-exam">Kiểm tra</span><span class="cal-ev ev-schedule">Lịch học</span><span class="cal-ev ev-notice">Thông báo</span></div>
      <div class="divider"></div><h4 style="margin-bottom:8px">Ngày ${sel.split('-').reverse().join('/')}</h4>
      ${dayEv.length?dayEv.map(e=>`<div class="dl-item"><div class="grow"><b>${esc(e.title)}</b><span>${e.sub} · ${fmtDateTime(e.ts)}${e.done?' · đã nộp':''}</span></div><button class="btn ${u.reminders&&u.reminders[e.id]?'btn-green':'btn-soft'} btn-sm" data-rm="${e.id}">${icon('bell')} ${u.reminders&&u.reminders[e.id]?'Đã bật nhắc':'Nhắc tôi'}</button></div>`).join(''):'<p class="small text-muted">Không có sự kiện trong ngày này.</p>'}</div>`;
    const now=Date.now(),up=ev.filter(e=>e.ts>=now-3600e3&&!e.done).slice(0,5);
    const anns=[...(db.announcements||[])].sort((a,b)=>b.createdAt-a.createdAt);
    $('#cal-side').innerHTML=`<div class="card mb"><div class="card-title">${icon('clock')} Sắp tới</div>${up.length?`<div class="dl-list">${up.map(e=>`<div class="dl-item"><div class="grow"><b>${esc(e.title)}</b><span>${e.sub} · ${fmtDateTime(e.ts)}</span></div>${e.kind==='deadline'?deadlineBadge(e.ts):`<span class="badge badge-gray">${Math.max(0,Math.ceil((e.ts-now)/DAY))} ngày</span>`}</div>`).join('')}</div>`:emptyHtml('Không có sự kiện sắp tới')}</div>
      <div class="card"><div class="card-title">${icon('bell')} Bảng tin lớp</div>${anns.length?anns.map(a=>`<div class="feed-item"><span class="badge ${a.type==='exam'?'badge-amber':a.type==='schedule'?'badge-cyan':'badge-violet'}">${ANN_LABEL[a.type]||'Thông báo'}</span> <span class="small text-muted">· ${esc(a.author||'Giảng viên')} · ${ago(a.createdAt)}</span><h4>${esc(a.title)}</h4><p>${esc(a.body)}</p></div>`).join(''):emptyHtml('Chưa có thông báo')}</div>`;
    $('#cal-prev').onclick=()=>{cur=new Date(y,m-1,1);draw()};$('#cal-next').onclick=()=>{cur=new Date(y,m+1,1);draw()};
    $('#cal-today').onclick=()=>{cur=new Date();cur.setDate(1);sel=dayKey();draw()};
    $$('.cal-day').forEach(b=>b.onclick=()=>{sel=b.dataset.k;draw()});
    $$('[data-rm]').forEach(b=>b.onclick=()=>{setU(s.id,u=>{u.reminders[b.dataset.rm]=!u.reminders[b.dataset.rm]});toast(ustate(s.id).reminders[b.dataset.rm]?'Đã bật nhắc lịch':'Đã tắt nhắc lịch','info');draw();updateBell()});
  };
  setU(s.id,u=>{(mockApi._db().announcements||[]).forEach(a=>u.readAnn[a.id]=true)});
  draw();updateBell();
};

/* ---------- TÀI NGUYÊN, HỎI ĐÁP, HẸN GẶP GIẢNG VIÊN ---------- */
const RES_ICON={book:'book',tool:'zap',link:'link',exam:'file',project:'network'};
const RES_LABEL={book:'Sách',tool:'Công cụ',link:'Liên kết',exam:'Đề thi',project:'Đồ án mẫu'};
const OFFICE_SLOTS=['Thứ Ba · 14:00–16:00','Thứ Năm · 09:00–11:00'];
VIEWS.resources=async()=>`<div class="page-head"><div><h2>Tài nguyên, hỏi đáp & hẹn gặp</h2><p>Sách, công cụ, câu hỏi thường gặp và đặt lịch gặp giảng viên (office hours)</p></div></div>
  <div class="tab-bar" role="tablist" id="rs-tabs"><button role="tab" data-t="res">Tài nguyên</button><button role="tab" data-t="faq">Hỏi đáp (FAQ)</button><button role="tab" data-t="book">Hẹn gặp giảng viên</button></div><div id="rs-body"></div>`;
BINDS.resources=async(_,s)=>{
  let tab=sessionStorage.getItem('nwTab')||'res';sessionStorage.removeItem('nwTab');let rq='',rt='';
  const draw=()=>{
    $$('#rs-tabs button').forEach(b=>{b.classList.toggle('on',b.dataset.t===tab);b.setAttribute('aria-selected',b.dataset.t===tab)});
    const db=mockApi._db(),body=$('#rs-body');
    if(tab==='res'){
      const list=(db.resources||[]).filter(r=>(!rt||r.type===rt)&&(!rq||normS(r.title+' '+r.desc).includes(normS(rq))));
      body.innerHTML=`<div class="filter-bar"><div class="search-box">${icon('search')}<input id="rs-q" type="search" placeholder="Tìm tài nguyên..." value="${esc(rq)}" aria-label="Tìm tài nguyên"></div><div class="chips" id="rs-t"><button class="chip ${!rt?'on':''}" data-v="">Tất cả</button>${Object.keys(RES_LABEL).map(k=>`<button class="chip ${rt===k?'on':''}" data-v="${k}">${RES_LABEL[k]}</button>`).join('')}</div></div>
      ${list.length?`<div class="grid grid-3">${list.map(r=>`<div class="card card-hover res-card"><div class="flex" style="justify-content:space-between"><span class="badge badge-blue">${icon(RES_ICON[r.type]||'file')} ${RES_LABEL[r.type]||'Khác'}</span></div><h4>${esc(r.title)}</h4><p>${esc(r.desc)}</p>${r.url?`<a class="btn btn-soft btn-sm" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">${icon('link')} Mở liên kết</a>`:'<span class="badge badge-gray">Sắp cập nhật</span>'}</div>`).join('')}</div>`:`<div class="card">${emptyHtml('Không tìm thấy tài nguyên')}</div>`}`;
      const q=$('#rs-q');q.oninput=()=>{rq=q.value;const pos=q.selectionStart;draw();const n=$('#rs-q');n.focus();n.setSelectionRange(pos,pos)};
      $$('#rs-t .chip').forEach(b=>b.onclick=()=>{rt=b.dataset.v;draw()});
    }else if(tab==='faq'){
      body.innerHTML=`<div class="faq">${FAQ.map(f=>`<details><summary>${esc(f[0])}</summary><div>${esc(f[1])}</div></details>`).join('')}</div>`;
    }else{
      const mine=(db.officehours||[]).filter(x=>x.userId===s.id).sort((a,b)=>b.createdAt-a.createdAt);
      body.innerHTML=`<div class="grid grid-2"><div class="card"><div class="card-title">${icon('calendar')} Đặt lịch gặp giảng viên</div>
        <form id="bk-form" novalidate>
          <div class="field"><label>Ngày mong muốn</label><input type="date" name="date" min="${dayKey()}" required><div class="err"></div></div>
          <div class="field"><label>Khung giờ</label><select name="slot">${OFFICE_SLOTS.map(x=>`<option>${x}</option>`).join('')}</select></div>
          <div class="field"><label>Chủ đề</label><select name="topic"><option>Bài giảng / lý thuyết</option><option>Bài tập / quiz</option><option>Đồ án</option><option>Khác</option></select></div>
          <div class="field"><label>Nội dung cần trao đổi</label><textarea name="msg" rows="3" placeholder="Mô tả ngắn câu hỏi của bạn..."></textarea></div>
          <button class="btn btn-primary btn-block" type="submit">${icon('send')} Gửi đăng ký</button></form></div>
        <div class="card"><div class="card-title">${icon('inbox')} Lịch hẹn của tôi</div>${mine.length?mine.map(x=>`<div class="dl-item"><div class="grow"><b>${esc(x.topic)}</b><span>${x.date.split('-').reverse().join('/')} · ${esc(x.slot)}</span></div><span class="badge ${x.status==='confirmed'?'badge-green':x.status==='declined'?'badge-red':'badge-amber'}">${x.status==='confirmed'?'Đã xác nhận':x.status==='declined'?'Từ chối':'Chờ xác nhận'}</span>${x.status==='pending'?`<button class="btn btn-danger btn-sm" data-cancel="${x.id}" aria-label="Hủy lịch hẹn">${icon('x')}</button>`:''}</div>`).join(''):emptyHtml('Chưa có lịch hẹn','Đăng ký khung giờ ở bên trái.')}</div></div>`;
      $('#bk-form').onsubmit=async e=>{
        e.preventDefault();const f=e.target,date=f.date.value;
        if(!date){f.date.closest('.field').classList.add('invalid');f.date.nextElementSibling.textContent='Vui lòng chọn ngày.';return}
        await mockApi.create('officehours',{userId:s.id,userName:s.name,date,slot:f.slot.value,topic:f.topic.value,msg:f.msg.value.trim(),status:'pending'});
        toast('Đã gửi đăng ký — chờ giảng viên xác nhận','success');draw();
      };
      $$('[data-cancel]').forEach(b=>b.onclick=()=>openConfirm('Hủy lịch hẹn?','Đăng ký này sẽ bị xóa.',async()=>{await mockApi.remove('officehours',b.dataset.cancel);draw()},'Hủy lịch'));
    }
  };
  $$('#rs-tabs button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;draw()});
  draw();
};

/* =====================================================================
   NÂNG CẤP v3 — Phần 3: giảng viên (thông báo, hỏi đáp, lịch hẹn, tài nguyên) + hook toàn cục
   ===================================================================== */
VIEWS.tnews=async()=>{
  const db=mockApi._db();
  const anns=NT.sentBy(db,getSession()).sort((a,b)=>b.createdAt-a.createdAt);
  const books=[...(db.officehours||[])].sort((a,b)=>b.createdAt-a.createdAt);
  const cm=db.comments||[];
  const tops=cm.filter(c=>!c.parentId).sort((a,b)=>b.createdAt-a.createdAt);
  const unanswered=tops.filter(c=>!cm.some(r=>r.parentId===c.id&&r.role==='teacher')&&c.role==='student').length;
  const ls=Object.fromEntries((db.lessons||[]).map(l=>[l.id,l.title]));
  const res=db.resources||[];
  return `
  <div class="page-head"><div><h2>Thông báo, hỏi đáp & lịch hẹn</h2><p>${unanswered} câu hỏi chưa trả lời · ${books.filter(b=>b.status==='pending').length} lịch hẹn chờ xác nhận</p></div>
    <div class="head-actions"><button class="btn btn-primary" id="an-add">${icon('plus')} Đăng thông báo</button></div></div>
  <div class="card mb"><div class="card-title">${icon('bell')} Thông báo lớp (${anns.length})</div>
    ${anns.length?`<div class="table-wrap"><table class="table"><thead><tr><th>Tiêu đề</th><th>Loại</th><th>Ngày diễn ra</th><th>Đăng</th><th></th></tr></thead><tbody>${anns.map(a=>`<tr><td><b>${esc(a.title)}</b><div class="small text-muted" style="max-width:360px">${esc(a.body.slice(0,90))}${a.body.length>90?'…':''}</div></td><td><span class="badge badge-violet">${ANN_LABEL[a.type]||'Thông báo'}</span></td><td>${a.date?fmtDate(a.date):'—'}</td><td>${ago(a.createdAt)}</td><td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" title="Sửa thông báo" aria-label="Sửa thông báo" data-ae="${a.id}">${icon('edit')}</button> <button class="btn btn-danger btn-sm" title="Xóa thông báo" aria-label="Xóa thông báo" data-ad="${a.id}">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div>`:emptyHtml('Chưa có thông báo')}</div>
  <div class="grid grid-2 mb">
    <div class="card"><div class="card-title">${icon('chat')} Hỏi đáp bài giảng ${unanswered?`<span class="badge badge-red" style="margin-left:auto">${unanswered} chưa trả lời</span>`:''}</div>
      ${tops.length?tops.slice(0,8).map(c=>{const reps=cm.filter(r=>r.parentId===c.id);return `<div class="cmt"><div class="avatar">${initials(c.userName)}</div><div class="cmt-body"><div class="cmt-head"><b>${esc(c.userName)}</b><span class="badge badge-gray" style="font-size:10px">${esc(ls[c.lessonId]||c.lessonId)}</span><span class="small text-muted">${ago(c.createdAt)}</span></div><div class="cmt-text">${esc(c.text)}</div>
        ${reps.map(r=>`<div class="cmt-replies"><div class="cmt-head"><b>${esc(r.userName)}</b>${r.role==='teacher'?'<span class="badge badge-violet" style="font-size:10px">Giảng viên</span>':''}<span class="small text-muted">${ago(r.createdAt)}</span></div><div class="cmt-text">${esc(r.text)}</div></div>`).join('')}
        <div class="cmt-actions"><button data-reply="${c.id}" data-l="${c.lessonId}">Trả lời</button><button data-cdel="${c.id}">Xóa</button></div></div></div>`}).join(''):emptyHtml('Chưa có câu hỏi nào')}</div>
    <div class="card"><div class="card-title">${icon('calendar')} Lịch hẹn office hours (${books.length})</div>
      ${books.length?books.map(b=>`<div class="dl-item" style="flex-wrap:wrap"><div class="grow"><b>${esc(b.userName)} · ${esc(b.topic)}</b><span>${b.date.split('-').reverse().join('/')} · ${esc(b.slot)}${b.msg?' — '+esc(b.msg):''}</span></div>${b.status==='pending'?`<button class="btn btn-green btn-sm" data-bk="${b.id}" data-s="confirmed">${icon('check')} Xác nhận</button><button class="btn btn-danger btn-sm" data-bk="${b.id}" data-s="declined">${icon('x')}</button>`:`<span class="badge ${b.status==='confirmed'?'badge-green':'badge-red'}">${b.status==='confirmed'?'Đã xác nhận':'Từ chối'}</span>`}</div>`).join(''):emptyHtml('Chưa có đăng ký nào','Sinh viên đặt lịch ở mục Tài nguyên & Hỏi đáp.')}</div>
  </div>
  <div class="card"><div class="card-title">${icon('folder')} Tài nguyên cho sinh viên (${res.length}) <button class="btn btn-soft btn-sm" id="rs-add" style="margin-left:auto">${icon('plus')} Thêm</button></div>
    ${res.length?`<div class="table-wrap"><table class="table"><thead><tr><th>Tên</th><th>Loại</th><th>Liên kết</th><th></th></tr></thead><tbody>${res.map(r=>`<tr><td><b>${esc(r.title)}</b><div class="small text-muted">${esc(r.desc)}</div></td><td><span class="badge badge-blue">${RES_LABEL[r.type]||'Khác'}</span></td><td class="small">${r.url?esc(r.url.slice(0,40))+(r.url.length>40?'…':''):'<span class="text-muted">Chưa có</span>'}</td><td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" title="Sửa tài nguyên" aria-label="Sửa tài nguyên" data-re="${r.id}">${icon('edit')}</button> <button class="btn btn-danger btn-sm" title="Xóa tài nguyên" aria-label="Xóa tài nguyên" data-rd="${r.id}">${icon('trash')}</button></td></tr>`).join('')}</tbody></table></div>`:emptyHtml('Chưa có tài nguyên')}</div>`;
};
BINDS.tnews=async(_,s)=>{
  const annForm=a=>NT.openForm(s,a);
  const resForm=(r)=>openFormModal({title:r?'Sửa tài nguyên':'Thêm tài nguyên',values:r||{type:'link'},submitLabel:r?'Lưu':'Thêm',
    fields:[{name:'title',label:'Tên tài nguyên',required:true},{name:'type',label:'Loại',type:'select',options:Object.entries(RES_LABEL).map(([value,label])=>({value,label}))},{name:'url',label:'Liên kết (https://...)',placeholder:'Để trống nếu chưa có tệp'},{name:'desc',label:'Mô tả',type:'textarea',rows:3,required:true}],
    onSubmit:async v=>{if(v.url&&!/^https?:\/\//i.test(v.url))throw new Error('Liên kết phải bắt đầu bằng http:// hoặc https://');
      if(r)await mockApi.update('resources',r.id,v);else await mockApi.create('resources',v);toast('Đã lưu tài nguyên','success');render()}});
  const db=()=>mockApi._db();
  $('#an-add').onclick=()=>annForm(null);
  $('#rs-add').onclick=()=>resForm(null);
  $$('[data-ae]').forEach(b=>b.onclick=()=>annForm((db().announcements||[]).find(x=>x.id===b.dataset.ae)));
  $$('[data-ad]').forEach(b=>b.onclick=()=>openConfirm('Xóa thông báo?','Thông báo sẽ biến mất khỏi bảng tin của sinh viên.',async()=>{await NT.remove(b.dataset.ad);toast('Đã xóa','success');render()}));
  $$('[data-re]').forEach(b=>b.onclick=()=>resForm((db().resources||[]).find(x=>x.id===b.dataset.re)));
  $$('[data-rd]').forEach(b=>b.onclick=()=>openConfirm('Xóa tài nguyên?','Tài nguyên sẽ bị gỡ khỏi trang của sinh viên.',async()=>{await mockApi.remove('resources',b.dataset.rd);toast('Đã xóa','success');render()}));
  $$('[data-bk]').forEach(b=>b.onclick=async()=>{await mockApi.update('officehours',b.dataset.bk,{status:b.dataset.s});toast(b.dataset.s==='confirmed'?'Đã xác nhận lịch hẹn':'Đã từ chối lịch hẹn','success');render()});
  $$('[data-reply]').forEach(b=>b.onclick=()=>openFormModal({title:'Trả lời câu hỏi',fields:[{name:'text',label:'Nội dung trả lời',type:'textarea',required:true,rows:4}],submitLabel:'Gửi trả lời',
    onSubmit:async v=>{await mockApi.create('comments',{lessonId:b.dataset.l,parentId:b.dataset.reply,userId:s.id,userName:s.name,role:'teacher',text:v.text});toast('Đã trả lời','success');render()}}));
  $$('[data-cdel]').forEach(b=>b.onclick=()=>openConfirm('Xóa câu hỏi?','Câu hỏi và các trả lời sẽ bị xóa.',async()=>{
    for(const r of (db().comments||[]).filter(r=>r.parentId===b.dataset.cdel))await mockApi.remove('comments',r.id);
    await mockApi.remove('comments',b.dataset.cdel);toast('Đã xóa','success');render()}));
};

/* ---------- Hook toàn cục ---------- */
const ROUTE_TITLES=()=>{const n=parseHash().name;return (ROUTES[n]&&ROUTES[n].title)||'NetWiz'};
function ensureTopbar(){
  if($('#btn-search'))return;
  const sw=$('#role-switch');if(!sw)return;
  const sb=document.createElement('button');sb.id='btn-search';sb.className='btn btn-ghost btn-sm search-btn';sb.setAttribute('aria-label','Tìm kiếm toàn trang');
  sb.innerHTML=`${icon('search')}<span class="hide-sm">Tìm kiếm</span><kbd class="hide-sm">Ctrl K</kbd>`;sb.onclick=openSearch;
  const bw=document.createElement('div');bw.id='bell-wrap';bw.className='bell-wrap';
  bw.innerHTML=`<button class="btn btn-ghost btn-icon" id="btn-bell" aria-label="Thông báo">${icon('bell')}</button><span class="bell-dot" id="bell-dot"></span>`;
  sw.before(sb,bw);$('#btn-bell').onclick=()=>openBell();
  ['btn-theme','btn-logout','btn-logout-sm','hamburger'].forEach(id=>{const e=$('#'+id);if(e&&!e.getAttribute('aria-label'))e.setAttribute('aria-label',e.title||e.textContent.trim()||'Nút')});
  const nav=$('#nav');if(nav)nav.setAttribute('aria-label','Điều hướng chính');
}
function postRender(){
  const s=getSession();if(!s)return;
  ensureTopbar();
  document.title=ROUTE_TITLES()+' · NetWiz';
  if(parseHash().name!=='lesson'){const b=$('#read-bar');if(b)b.remove();if(window._readH){window.removeEventListener('scroll',window._readH);window._readH=null}}
  if(s.role==='student'){touchDay(s.id);checkBadges(s.id)}
  animateNumbers($('#view'));revealCards();updateBell();
  $$('.nav-item').forEach(a=>a.classList.contains('active')?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
}
const _render=render;
render=async function(){await _render();try{postRender()}catch(e){console.error(e)}};
const _showLogin=showLogin;
showLogin=function(){
  _showLogin();
  try{
    const hero=$('.login-hero');if(hero&&!$('.hero-stats',hero)){
      const db=mockApi._db();
      const stats=[[(db.lessons||[]).length,'Chương học'],[FLASH.length,'Flashcard'],[(db.questions||[]).length,'Câu hỏi quiz'],[(db.users||[]).filter(u=>u.role==='student').length,'Sinh viên']];
      const el=document.createElement('div');el.className='hero-stats';
      el.innerHTML=stats.map(x=>`<div class="hero-stat"><b data-count>${x[0]}</b><span>${x[1]}</span></div>`).join('');
      hero.appendChild(el);animateNumbers(el);
    }
    const bell=$('#bell-wrap');if(bell)bell.style.display='none';
  }catch(e){console.error(e)}
};
/* Đếm thời gian học: cộng 15 giây mỗi lần khi tab đang mở */
setInterval(()=>{
  const s=getSession();if(!s||s.role!=='student'||document.visibilityState!=='visible')return;
  const k=dayKey();setU(s.id,u=>{u.days[k]=(u.days[k]||0)+15});
},15000);


/* ================= INIT ================= */
function init(){
  initDb();
  if(window.__dbRecovered)setTimeout(()=>toast('Dữ liệu cục bộ bị hỏng nên đã khôi phục dữ liệu mẫu (bản sao lỗi vẫn được giữ lại).','error'),400);
  applyTheme(localStorage.getItem('netwiz_theme')||'light');
  bindLoginForm();
  $('#btn-theme').onclick=toggleTheme;
  $('#login-theme').onclick=toggleTheme;
  $('#btn-logout').onclick=logout;
  $('#btn-logout-sm').onclick=logout;
  $('#login-reset').onclick=()=>openConfirm('Reset dữ liệu demo?','Khôi phục toàn bộ dữ liệu mẫu ban đầu.',async()=>{await mockApi.reset();toast('Đã khôi phục dữ liệu demo','success');showLogin()},'Reset');
  $('#btn-reset-side').onclick=()=>openConfirm('Reset dữ liệu demo?','Mọi thay đổi sẽ trở về dữ liệu mẫu ban đầu.',async()=>{await resetDemo()},'Reset');
  $('#role-switch').onchange=e=>loginAsRole(e.target.value);
  $('#hamburger').onclick=()=>{$('#sidebar').classList.toggle('open');$('#sidebar-overlay').classList.toggle('show')};
  $('#sidebar-overlay').onclick=closeSidebarMobile;
  window.addEventListener('hashchange',render);
  render();
}
let _lastRejMsg='',_lastRejAt=0;
window.addEventListener('unhandledrejection',e=>{
  const m=(e.reason&&e.reason.message)||'Có lỗi xảy ra';
  e.preventDefault();console.error(e.reason);
  if(m===_lastRejMsg&&Date.now()-_lastRejAt<3000)return;
  _lastRejMsg=m;_lastRejAt=Date.now();
  try{toast(m,'error')}catch(_){}
});
document.addEventListener('DOMContentLoaded',init);
