'use strict';
/* =====================================================================
   NetWiz v5 — Hệ thống điểm danh (Giai đoạn 1)
   Nạp sau classwork.js. Dữ liệu: attendance (buổi), attendanceRecords
   (bản ghi từng sinh viên), attendanceLog (lịch sử chỉnh sửa).
   Lưu ý: toàn bộ chạy trên LocalStorage của một trình duyệt. Mã điểm
   danh nằm trong dữ liệu cục bộ nên đây là bản demo, không phải bảo mật
   phía máy chủ; dùng nhiều thiết bị cùng lúc cần backend.
   ===================================================================== */
const AT={};
const AT_STATUS={
  present:{label:'Có mặt',badge:'badge-green'},
  late:{label:'Đi muộn',badge:'badge-amber'},
  absent:{label:'Vắng mặt',badge:'badge-red'},
  excused:{label:'Có phép',badge:'badge-violet'}
};
const AT_SESSION={scheduled:{label:'Chưa mở',badge:'badge-gray'},open:{label:'Đang mở',badge:'badge-green'},closed:{label:'Đã đóng',badge:'badge-blue'}};
const AT_COLLECTIONS=['attendance','attendanceRecords','attendanceLog'];
const AT_LOW_RATE=80;
const atBadge=st=>st&&AT_STATUS[st]?`<span class="badge ${AT_STATUS[st].badge}">${AT_STATUS[st].label}</span>`:'<span class="badge badge-gray">Chưa điểm danh</span>';
const atSessBadge=st=>`<span class="badge ${AT_SESSION[st].badge}">${AT_SESSION[st].label}</span>`;
const atFmtDay=t=>new Date(t).toLocaleDateString('vi-VN',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'});
const atMembers=(db,classId)=>(db.users||[]).filter(u=>u.role==='student'&&u.status==='active'&&u.classId===classId);
const atGenCode=()=>String(Math.floor(Math.random()*1e6)).padStart(6,'0');

/* ---------------- Dữ liệu mẫu + di trú ---------------- */
function atSeed(db,now){
  db.attendance=[];db.attendanceRecords=[];db.attendanceLog=[];
  const patterns=[['present','late','present'],['present','absent','excused'],['late','present','present'],['present','present','absent']];
  (db.classes||[]).slice(0,2).forEach((c,ci)=>{
    const members=atMembers(db,c.id);
    [21,14,7].forEach((days,si)=>{
      const date=now-days*DAY;
      const sid='at-'+c.id+'-'+si;
      db.attendance.push({id:sid,classId:c.id,teacherId:c.teacherId,title:['Tổng quan mạng và mô hình OSI','Địa chỉ IPv4 và chia subnet','Giao thức TCP và UDP'][si],date,lateAfterMin:10,codeTtlSec:120,status:'closed',code:'',codeExpiresAt:0,openedAt:date,closedAt:date+90*60000,createdAt:date-DAY});
      members.forEach((u,ui)=>{
        const st=patterns[(ui+ci)%patterns.length][si];
        const rec={id:'ar-'+sid+'-'+u.id,sessionId:sid,classId:c.id,userId:u.id,status:st,checkedAt:st==='absent'||st==='excused'?0:date+(st==='late'?(15+ui)*60000:(2+ui)*60000),method:st==='absent'?'auto':st==='late'||st==='present'?'code':'manual',note:'',updatedBy:'',updatedAt:0};
        if(st==='excused'){rec.note='Có giấy xin phép';rec.updatedBy=c.teacherId;rec.updatedAt=date+DAY;
          db.attendanceLog.push({id:'al-'+rec.id,recordId:rec.id,sessionId:sid,classId:c.id,userId:u.id,at:rec.updatedAt,by:c.teacherId,byName:(byId(db.users,c.teacherId)||{}).name||'Giảng viên',from:'absent',to:'excused',reason:'Sinh viên nộp giấy xin phép ốm'});}
        db.attendanceRecords.push(rec);
      });
    });
    db.attendance.push({id:'at-'+c.id+'-next',classId:c.id,teacherId:c.teacherId,title:'Định tuyến tĩnh và động',date:now+2*DAY,lateAfterMin:10,codeTtlSec:120,status:'scheduled',code:'',codeExpiresAt:0,openedAt:0,closedAt:0,createdAt:now});
  });
}
const _atSeedBase=seedData;
seedData=function(){const d=_atSeedBase();atSeed(d,Date.now());return d};
const _atInitBase=initDb;
initDb=function(){
  _atInitBase();
  const db=mockApi._db();
  if(!Array.isArray(db.attendance)){atSeed(db,Date.now());mockApi._save(db)}
  else{let ch=false;['attendanceRecords','attendanceLog'].forEach(k=>{if(!Array.isArray(db[k])){db[k]=[];ch=true}});if(ch)mockApi._save(db)}
};

/* ---------------- Phạm vi dữ liệu và phân quyền ---------------- */
function atStrip(x){const {code,codeExpiresAt,...rest}=x;return rest}
(function installAttendanceLayer(){
  const _list=mockApi.list,_get=mockApi.get,_create=mockApi.create,_update=mockApi.update,_remove=mockApi.remove;
  const scope=(col,arr)=>{
    if(!AT_COLLECTIONS.includes(col))return arr;
    const s=sess();if(!s)return [];
    const db=dbRead();
    if(s.role==='admin')return arr;
    if(s.role==='student'){
      const me=byId(db.users,s.id);
      if(col==='attendance')return arr.filter(x=>me&&x.classId===me.classId).map(atStrip);
      if(col==='attendanceRecords')return arr.filter(x=>x.userId===s.id);
      return [];
    }
    if(s.role==='teacher'){
      const mine=new Set((db.classes||[]).filter(c=>c.teacherId===s.id).map(c=>c.id));
      return arr.filter(x=>mine.has(x.classId));
    }
    return [];
  };
  mockApi.list=async col=>scope(col,await _list.call(mockApi,col));
  mockApi.get=async(col,id)=>{const r=await _get.call(mockApi,col,id);return r&&scope(col,[r]).length?scope(col,[r])[0]:null};
  const block=col=>{if(AT_COLLECTIONS.includes(col))fail('Dữ liệu điểm danh chỉ được thay đổi qua chức năng Điểm danh.')};
  mockApi.create=async(col,d)=>{block(col);return _create.call(mockApi,col,d)};
  mockApi.update=async(col,id,p)=>{block(col);return _update.call(mockApi,col,id,p)};
  mockApi.remove=async(col,id)=>{block(col);return _remove.call(mockApi,col,id)};
})();

/* ---------------- Nghiệp vụ ---------------- */
function atTeacherSession(db,s,id){
  const a=byId(db.attendance,id);
  if(!a)fail('Buổi điểm danh không tồn tại hoặc đã bị xóa.');
  if(s.role!=='teacher'||a.teacherId!==s.id)fail('Bạn không phụ trách lớp của buổi điểm danh này.');
  return a;
}
function atValidate(db,s,v,exceptId){
  const title=String(v.title||'').trim();
  if(title.length<3)fail('Nội dung buổi học cần ít nhất 3 ký tự.');
  if(title.length>120)fail('Nội dung buổi học tối đa 120 ký tự.');
  const date=Number(v.date);if(!date||isNaN(date))fail('Vui lòng chọn ngày giờ hợp lệ.');
  const late=Number(v.lateAfterMin);if(isNaN(late)||late<0||late>120)fail('Thời gian tính đi muộn phải từ 0 đến 120 phút.');
  const ttl=Number(v.codeTtlSec);if(isNaN(ttl)||ttl<30||ttl>600)fail('Hạn của mã điểm danh phải từ 30 đến 600 giây.');
  const c=byId(db.classes,v.classId);
  if(!c||c.teacherId!==s.id)fail('Bạn chỉ được tạo buổi điểm danh cho lớp mình chủ nhiệm.');
  const day=new Date(date).toDateString();
  if(db.attendance.some(a=>a.id!==exceptId&&a.classId===c.id&&a.title.trim().toLowerCase()===title.toLowerCase()&&new Date(a.date).toDateString()===day))fail('Lớp này đã có buổi điểm danh cùng nội dung trong ngày đó.');
  return {classId:c.id,title,date,lateAfterMin:late,codeTtlSec:ttl};
}
AT.createSession=async function(v){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const f=atValidate(db,s,v);
  const rec={id:uid(),...f,teacherId:s.id,status:'scheduled',code:'',codeExpiresAt:0,openedAt:0,closedAt:0,createdAt:Date.now()};
  db.attendance.push(rec);mockApi._save(db);
  CW.log('Tạo buổi điểm danh',`${f.title} — lớp ${byId(db.classes,f.classId).name}`,f.classId);return rec;
};
AT.updateSession=async function(id,v){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const a=atTeacherSession(db,s,id);
  const f=atValidate(db,s,{...v,classId:a.classId},id);
  Object.assign(a,{title:f.title,date:f.date,lateAfterMin:f.lateAfterMin,codeTtlSec:f.codeTtlSec});
  mockApi._save(db);CW.log('Sửa buổi điểm danh',a.title,a.classId);return a;
};
AT.deleteSession=async function(id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const a=atTeacherSession(db,s,id);
  const n=db.attendanceRecords.filter(r=>r.sessionId===id).length;
  db.attendance=db.attendance.filter(x=>x.id!==id);
  db.attendanceRecords=db.attendanceRecords.filter(r=>r.sessionId!==id);
  db.attendanceLog=db.attendanceLog.filter(l=>l.sessionId!==id);
  mockApi._save(db);CW.log('Xóa buổi điểm danh',`${a.title} (kèm ${n} bản ghi)`,a.classId);return n;
};
AT.openSession=async function(id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const a=atTeacherSession(db,s,id);
  if(a.status==='open')fail('Buổi điểm danh đang mở.');
  if(db.attendance.some(x=>x.classId===a.classId&&x.status==='open'&&x.id!==id))fail('Lớp này đang có một buổi điểm danh khác đang mở. Hãy đóng buổi đó trước.');
  const reopen=a.status==='closed';
  if(reopen)db.attendanceRecords=db.attendanceRecords.filter(r=>!(r.sessionId===id&&r.method==='auto'));
  a.status='open';a.openedAt=Date.now();a.closedAt=0;a.code=atGenCode();a.codeExpiresAt=Date.now()+a.codeTtlSec*1000;
  mockApi._save(db);CW.log(reopen?'Mở lại điểm danh':'Mở điểm danh',a.title,a.classId);return a;
};
AT.rotateCode=async function(id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const a=atTeacherSession(db,s,id);
  if(a.status!=='open')fail('Chỉ đổi được mã khi buổi điểm danh đang mở.');
  a.code=atGenCode();a.codeExpiresAt=Date.now()+a.codeTtlSec*1000;mockApi._save(db);return a;
};
AT.closeSession=async function(id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const a=atTeacherSession(db,s,id);
  if(a.status!=='open')fail('Buổi điểm danh chưa mở hoặc đã đóng.');
  let absent=0;
  atMembers(db,a.classId).forEach(u=>{
    if(!db.attendanceRecords.some(r=>r.sessionId===id&&r.userId===u.id)){
      db.attendanceRecords.push({id:uid(),sessionId:id,classId:a.classId,userId:u.id,status:'absent',checkedAt:0,method:'auto',note:'',updatedBy:'',updatedAt:0});absent++;
    }
  });
  a.status='closed';a.closedAt=Date.now();a.code='';a.codeExpiresAt=0;
  mockApi._save(db);CW.log('Đóng điểm danh',`${a.title} — ${absent} sinh viên vắng`,a.classId);return {absent};
};
AT.checkIn=async function(sessionId,rawCode){
  const s=needRole('student');await mockApi.delay();
  const db=dbRead();const u=byId(db.users,s.id);
  if(!u||u.status!=='active')fail('Tài khoản không khả dụng.');
  const a=byId(db.attendance,sessionId);
  if(!a)fail('Buổi điểm danh không tồn tại.');
  if(!u.classId||u.classId!==a.classId)fail('Bạn không thuộc lớp của buổi điểm danh này.');
  if(a.status!=='open')fail(a.status==='closed'?'Buổi điểm danh đã đóng.':'Giảng viên chưa mở buổi điểm danh.');
  const code=String(rawCode||'').replace(/\s+/g,'');
  if(!/^\d{6}$/.test(code))fail('Mã điểm danh gồm 6 chữ số.');
  if(Date.now()>a.codeExpiresAt)fail('Mã điểm danh đã hết hạn. Hãy xem mã mới trên màn hình của giảng viên.');
  if(code!==a.code)fail('Mã điểm danh không đúng.');
  if(db.attendanceRecords.some(r=>r.sessionId===sessionId&&r.userId===s.id))fail('Bạn đã điểm danh buổi này rồi.');
  const now=Date.now();
  const lateStart=a.openedAt+(a.lateAfterMin||0)*60000;
  const status=lateStart&&now>lateStart?'late':'present';
  db.attendanceRecords.push({id:uid(),sessionId,classId:a.classId,userId:s.id,status,checkedAt:now,method:'code',note:'',updatedBy:'',updatedAt:0});
  mockApi._save(db);return {status,session:atStrip(a)};
};
AT.setStatus=async function(sessionId,userId,status,reason){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const a=atTeacherSession(db,s,sessionId);
  if(!AT_STATUS[status])fail('Trạng thái điểm danh không hợp lệ.');
  const stu=byId(db.users,userId);
  const rec=db.attendanceRecords.find(r=>r.sessionId===sessionId&&r.userId===userId);
  if(!stu||stu.role!=='student'||(!rec&&stu.classId!==a.classId))fail('Sinh viên không thuộc lớp của buổi điểm danh này.');
  const why=String(reason||'').trim();
  const changing=!!rec&&rec.status!==status;
  if(rec&&rec.status===status)fail('Trạng thái không thay đổi.');
  if((changing||a.status==='closed')&&why.length<3)fail('Hãy nhập lý do điều chỉnh (ít nhất 3 ký tự).');
  const now=Date.now();
  if(rec){
    db.attendanceLog.push({id:uid(),recordId:rec.id,sessionId,classId:a.classId,userId,at:now,by:s.id,byName:s.name,from:rec.status,to:status,reason:why});
    Object.assign(rec,{status,method:'manual',note:why||rec.note,updatedBy:s.id,updatedAt:now});
    if(status==='present'||status==='late'){if(!rec.checkedAt)rec.checkedAt=now}
  }else{
    const r={id:uid(),sessionId,classId:a.classId,userId,status,checkedAt:status==='present'||status==='late'?now:0,method:'manual',note:why,updatedBy:s.id,updatedAt:now};
    db.attendanceRecords.push(r);
    db.attendanceLog.push({id:uid(),recordId:r.id,sessionId,classId:a.classId,userId,at:now,by:s.id,byName:s.name,from:'',to:status,reason:why||'Điểm danh thủ công'});
  }
  mockApi._save(db);
  CW.log('Sửa điểm danh',`${stu.name}: ${AT_STATUS[status].label} — ${a.title}`,a.classId);
};

/* ---------------- Thống kê ---------------- */
AT.studentStats=function(sessions,records,userId){
  const closed=new Set(sessions.filter(x=>x.status==='closed').map(x=>x.id));
  const t={present:0,late:0,absent:0,excused:0};
  records.filter(r=>r.userId===userId&&closed.has(r.sessionId)).forEach(r=>{t[r.status]++});
  const total=t.present+t.late+t.absent+t.excused;
  const denom=total-t.excused;
  return {...t,total,rate:denom>0?Math.round((t.present+t.late)/denom*100):null};
};
const rateBar=r=>r==null?'<span class="badge badge-gray">Chưa có dữ liệu</span>':`<div class="flex" style="gap:8px;min-width:130px"><div class="progress grow" style="height:7px"><div style="width:${r}%;${r<AT_LOW_RATE?'background:var(--red)':''}"></div></div><b class="small" style="${r<AT_LOW_RATE?'color:var(--red)':''}">${r}%</b></div>`;
function sessionCounts(records,sid){
  const r=records.filter(x=>x.sessionId===sid);
  return {present:r.filter(x=>x.status==='present').length,late:r.filter(x=>x.status==='late').length,absent:r.filter(x=>x.status==='absent').length,excused:r.filter(x=>x.status==='excused').length,total:r.length};
}
const methodLabel=m=>m==='code'?'Mã điểm danh':m==='manual'?'Giảng viên chỉnh':m==='auto'?'Tự động khi đóng':'—';
const timeOf=t=>t?new Date(t).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):'—';

/* ---------------- Thông báo trên chuông ---------------- */
const _atGetNotifs=getNotifs;
getNotifs=function(uid){
  const out=_atGetNotifs(uid);
  try{
    const db=dbRead();const u=byId(db.users,uid);
    if(u&&u.role==='student'&&u.classId){
      (db.attendance||[]).filter(a=>a.classId===u.classId&&a.status==='open'&&!(db.attendanceRecords||[]).some(r=>r.sessionId===a.id&&r.userId===uid))
        .forEach(a=>out.unshift({id:'att-'+a.id,icon:'check',tone:'green',title:'Đang mở điểm danh: '+a.title,sub:'Nhập mã do giảng viên cung cấp',go:'attend'}));
    }
  }catch(e){console.warn(e)}
  return out;
};

/* ---------------- SINH VIÊN ---------------- */
let atStudentTimer=null;
function atClearTimers(){clearInterval(atStudentTimer);clearInterval(window._atTeacherTimer);atStudentTimer=null;window._atTeacherTimer=null}
window.addEventListener('hashchange',atClearTimers);
VIEWS.attend=async(param,s)=>{
  const [sessions,records,users,classes]=await Promise.all([mockApi.list('attendance'),mockApi.list('attendanceRecords'),mockApi.list('users'),mockApi.list('classes')]);
  const me=byId(users,s.id);const c=me&&byId(classes,me.classId);
  const head=`<div class="page-head"><div><h2>Điểm danh</h2><p>Điểm danh khi giảng viên mở buổi học và theo dõi chuyên cần của bạn.</p></div></div>`;
  if(!c)return head+`<div class="card">${emptyHtml('Bạn chưa tham gia lớp nào','Hãy vào "Lớp của tôi" và nhập mã lớp để xem các buổi điểm danh.')}<div style="text-align:center"><a class="btn btn-primary" href="#/myclass">${icon('grad')} Tham gia lớp</a></div></div>`;
  const st=AT.studentStats(sessions,records,s.id);
  const mine=sid=>records.find(r=>r.sessionId===sid&&r.userId===s.id);
  const open=sessions.find(x=>x.status==='open');
  const upcoming=sessions.filter(x=>x.status==='scheduled').sort((a,b)=>a.date-b.date);
  const hist=sessions.filter(x=>x.status!=='scheduled').sort((a,b)=>b.date-a.date);
  const prefill=(param||'').split('.')[1]||'';
  let openCard='';
  if(open){
    const rec=mine(open.id);
    openCard=`<div class="card mb" style="border-left:4px solid var(--green)"><div class="card-title">${icon('check')} Đang mở điểm danh: ${esc(open.title)}</div>
      <p class="small text-muted mb">${atFmtDay(open.date)} · lớp ${esc(c.name)} · đi muộn sau ${open.lateAfterMin} phút</p>
      ${rec?`<div class="dl-item"><div class="grow"><b>Bạn đã điểm danh</b><span>${timeOf(rec.checkedAt)}</span></div>${atBadge(rec.status)}</div>`
      :`<form id="att-form" class="cw-joinform" style="margin:0" novalidate><input id="att-code" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="Nhập mã 6 số" aria-label="Mã điểm danh" value="${esc(prefill)}" style="text-align:center;letter-spacing:.3em;font-weight:700"><button class="btn btn-primary" type="submit" id="att-btn">${icon('check')} Điểm danh</button></form>
      <p class="small text-muted mt">Mã hiển thị trên màn hình của giảng viên và đổi sau mỗi ${Math.round(open.codeTtlSec/60*10)/10} phút.</p>`}</div>`;
  }
  return head+`<div class="grid grid-4 mb">
    ${[['present','Có mặt','check','var(--green-bg)','var(--green)'],['late','Đi muộn','clock','var(--amber-bg)','var(--amber)'],['absent','Vắng mặt','x','var(--red-bg)','var(--red)'],['excused','Có phép','shield','var(--violet-bg)','var(--violet)']].map(([k,l,ic,bg,col])=>`<div class="card stat-card"><div class="stat-ico" style="background:${bg};color:${col}">${icon(ic)}</div><div><div class="stat-val">${st[k]}</div><div class="small text-muted">${l}</div></div></div>`).join('')}</div>
  <div class="card mb"><div class="card-title">${icon('chart')} Tỷ lệ chuyên cần</div>${st.total?rateBar(st.rate):'<p class="small text-muted">Chưa có buổi nào kết thúc.</p>'}
    <p class="small text-muted mt">Tính trên ${st.total} buổi đã đóng (đi muộn vẫn tính là có mặt, buổi có phép không tính vào mẫu số).${st.rate!=null&&st.rate<AT_LOW_RATE?` <b style="color:var(--red)">Chuyên cần của bạn đang dưới ${AT_LOW_RATE}%.</b>`:''}</p></div>
  ${openCard}
  ${upcoming.length?`<div class="card mb"><div class="card-title">${icon('calendar')} Buổi sắp tới</div><div class="dl-list">${upcoming.map(a=>`<div class="dl-item"><div class="grow"><b>${esc(a.title)}</b><span>${atFmtDay(a.date)} ${timeOf(a.date)}</span></div>${atSessBadge(a.status)}</div>`).join('')}</div></div>`:''}
  <div class="card" style="padding:0"><div class="card-title" style="padding:16px 18px 0">${icon('clock')} Lịch sử điểm danh</div>
  <div class="table-wrap" style="border:none">${hist.length?`<table><thead><tr><th>Ngày</th><th>Nội dung</th><th>Buổi</th><th>Trạng thái</th><th>Giờ điểm danh</th><th>Ghi chú</th></tr></thead><tbody>${hist.map(a=>{const r=mine(a.id);return `<tr><td>${atFmtDay(a.date)}</td><td><b>${esc(a.title)}</b></td><td>${atSessBadge(a.status)}</td><td>${atBadge(r&&r.status)}</td><td>${r&&r.checkedAt?timeOf(r.checkedAt):'—'}</td><td class="small">${esc(r&&r.note||'')}${r&&r.method==='manual'?' <span class="text-muted">(giảng viên chỉnh)</span>':''}</td></tr>`}).join('')}</tbody></table>`:emptyHtml('Chưa có buổi điểm danh nào','Lịch sử sẽ xuất hiện khi giảng viên mở buổi đầu tiên.')}</div></div>`;
};
BINDS.attend=async(param,s)=>{
  const f=$('#att-form');
  const me0=dbRead().users.find(u=>u.id===s.id);
  const sessions=dbRead().attendance.filter(a=>me0&&a.classId===me0.classId);
  const open=sessions.find(x=>x.status==='open');
  const submit=async()=>{
    const b=$('#att-btn');b.disabled=true;
    try{const r=await AT.checkIn(open.id,$('#att-code').value);toast(r.status==='late'?'Điểm danh thành công (đi muộn)':'Điểm danh thành công — có mặt','success');render()}
    catch(e){toast(e.message,'error');b.disabled=false}
  };
  if(f){
    f.onsubmit=e=>{e.preventDefault();submit()};
    const codeIn=$('#att-code');if(codeIn.value&&(param||'').includes('.'))codeIn.focus();
  }
  // Tự cập nhật khi giảng viên mở/đóng buổi ở tab khác (cùng trình duyệt)
  let sig=JSON.stringify(sessions.map(x=>[x.id,x.status]));
  atStudentTimer=setInterval(()=>{
    if(parseHash().name!=='attend'||$('#modal-root.open')||document.activeElement===$('#att-code'))return;
    const d2=dbRead(),u2=d2.users.find(u=>u.id===s.id);const now=JSON.stringify(d2.attendance.filter(a=>u2&&a.classId===u2.classId).map(x=>[x.id,x.status]));
    if(now!==sig){sig=now;render()}
  },4000);
};

/* ---------------- GIẢNG VIÊN ---------------- */
let atTab='sessions',atClassFilter='all';
function atSessionForm(s,classes,editing){
  const a=editing||{classId:classes[0].id,date:Date.now(),lateAfterMin:10,codeTtlSec:120};
  const m=openModal(`<div class="modal-head"><h3>${editing?'Sửa buổi điểm danh':'Tạo buổi điểm danh'}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
  <div class="modal-body"><form id="at-form" novalidate>
    <div class="field" data-f="classId"><label>Lớp <span style="color:var(--red)">*</span></label><select name="classId" ${editing?'disabled':''}>${classes.map(c=>`<option value="${c.id}" ${a.classId===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select><div class="err"></div></div>
    <div class="field" data-f="title"><label>Nội dung buổi học <span style="color:var(--red)">*</span></label><input name="title" maxlength="120" value="${esc(a.title||'')}" placeholder="VD: Giao thức TCP và UDP"><div class="err"></div></div>
    <div class="field" data-f="date"><label>Ngày giờ bắt đầu <span style="color:var(--red)">*</span></label><input type="datetime-local" name="date" value="${toLocalInput(a.date)}"><div class="err"></div></div>
    <div class="grid grid-2">
      <div class="field" data-f="lateAfterMin"><label>Tính đi muộn sau (phút)</label><input type="number" name="lateAfterMin" min="0" max="120" value="${a.lateAfterMin}"><div class="err"></div></div>
      <div class="field" data-f="codeTtlSec"><label>Hạn của mỗi mã (giây)</label><input type="number" name="codeTtlSec" min="30" max="600" value="${a.codeTtlSec}"><div class="err"></div></div>
    </div></form></div>
  <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="at-save">${icon('check')} ${editing?'Cập nhật':'Tạo buổi'}</button></div>`);
  $('#at-save',m).onclick=async()=>{
    const el=n=>$('#at-form',m).elements[n];
    $$('.field',m).forEach(f=>{f.classList.remove('invalid');$('.err',f).textContent=''});
    const btn=$('#at-save',m);btn.disabled=true;
    try{
      const v={classId:el('classId').value,title:el('title').value,date:new Date(el('date').value).getTime(),lateAfterMin:el('lateAfterMin').value,codeTtlSec:el('codeTtlSec').value};
      if(editing)await AT.updateSession(editing.id,v);else await AT.createSession(v);
      closeModal();toast(editing?'Đã cập nhật buổi điểm danh':'Đã tạo buổi điểm danh','success');render();
    }catch(e){
      btn.disabled=false;
      const key=/Nội dung|cùng nội dung/.test(e.message)?'title':/ngày giờ/i.test(e.message)?'date':/muộn/.test(e.message)?'lateAfterMin':/Hạn của mã/.test(e.message)?'codeTtlSec':null;
      if(key){const w=$(`[data-f="${key}"]`,m);w.classList.add('invalid');$('.err',w).textContent=e.message}else toast(e.message,'error');
    }
  };
}
function atSummaryRows(db,classId){
  const sessions=db.attendance.filter(x=>x.classId===classId);
  return atMembers(db,classId).map(u=>({u,...AT.studentStats(sessions,db.attendanceRecords,u.id)}));
}
VIEWS.tattend=async(param,s)=>{
  const [sessions,records,users,classes,logs]=await Promise.all([mockApi.list('attendance'),mockApi.list('attendanceRecords'),mockApi.list('users'),mockApi.list('classes'),mockApi.list('attendanceLog')]);
  const mine=classes.filter(c=>c.teacherId===s.id);
  if(param){
    const a=byId(sessions,param);
    if(!a)return `<div class="page-head"><div><h2>Điểm danh</h2></div></div>`+emptyHtml('Buổi điểm danh không tồn tại','Có thể buổi này đã bị xóa.')+`<div style="text-align:center"><a class="btn btn-primary" href="#/tattend">Quay lại danh sách</a></div>`;
    const c=byId(classes,a.classId);
    const members=atMembers({users},a.classId);
    const extra=records.filter(r=>r.sessionId===a.id&&!members.some(m=>m.id===r.userId)).map(r=>byId(users,r.userId)).filter(Boolean);
    const rows=[...members,...extra];
    const cnt=sessionCounts(records,a.id);
    const notYet=rows.filter(u=>!records.some(r=>r.sessionId===a.id&&r.userId===u.id)).length;
    const myLogs=logs.filter(l=>l.sessionId===a.id).sort((x,y)=>y.at-x.at);
    return `<div class="page-head"><div><a class="small" href="#/tattend">← Danh sách buổi điểm danh</a><h2 style="margin-top:4px">${esc(a.title)}</h2><p>Lớp ${esc(c?c.name:'—')} · ${atFmtDay(a.date)} ${timeOf(a.date)} · ${atSessBadge(a.status)}</p></div>
      <div class="head-actions"><button class="btn btn-ghost" id="at-csv">${icon('file')} Xuất CSV</button>
      ${a.status==='open'?`<button class="btn btn-danger" id="at-close">${icon('x')} Đóng điểm danh</button>`:`<button class="btn btn-primary" id="at-open">${icon('play')} ${a.status==='closed'?'Mở lại':'Mở điểm danh'}</button>`}</div></div>
    ${a.status==='open'?`<div class="card mb at-codecard"><div class="at-code-wrap"><div><div class="small text-muted">Mã điểm danh hiện tại</div><div class="at-code" id="at-code">${esc(a.code)}</div><div class="small" id="at-countdown"></div>
      <div class="flex mt" style="gap:8px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" id="at-rotate">${icon('refresh')} Đổi mã ngay</button><button class="btn btn-ghost btn-sm" id="at-fullscreen">${icon('eye')} Chiếu lớn</button></div>
      <p class="small text-muted mt">Mã tự đổi mỗi ${Math.round(a.codeTtlSec/60*10)/10} phút khi trang này đang mở. Mã cũ không dùng được nữa.</p></div>
      <div class="at-qr" id="at-qr" aria-label="Mã QR điểm danh"></div></div></div>`:''}
    <div class="grid grid-4 mb">${[['present','Có mặt',cnt.present],['late','Đi muộn',cnt.late],['absent','Vắng mặt',cnt.absent],['excused','Có phép',cnt.excused]].map(([k,l,n])=>`<div class="card stat-card"><div class="stat-val">${n}</div><div>${atBadge(k)}</div></div>`).join('')}</div>
    ${a.status==='open'?`<p class="small text-muted mb">${notYet} sinh viên chưa điểm danh.</p>`:''}
    <div class="card" style="padding:0"><div class="table-wrap" style="border:none">${rows.length?`<table><thead><tr><th>Sinh viên</th><th>Trạng thái</th><th>Giờ</th><th>Hình thức</th><th>Ghi chú</th><th style="text-align:right">Chỉnh sửa</th></tr></thead><tbody>${rows.map(u=>{const r=records.find(x=>x.sessionId===a.id&&x.userId===u.id);return `<tr><td><div class="flex"><div class="avatar" style="width:30px;height:30px;font-size:11px">${initials(u.name)}</div><div><b>${esc(u.name)}</b><div class="small text-muted mono">${esc(u.email)}</div></div></div></td><td>${atBadge(r&&r.status)}</td><td>${r&&r.checkedAt?timeOf(r.checkedAt):'—'}</td><td class="small">${r?methodLabel(r.method):'—'}</td><td class="small">${esc(r&&r.note||'')}</td><td><div class="row-actions"><button class="btn btn-soft btn-sm" data-mark="${u.id}">${icon('edit')} Chỉnh</button></div></td></tr>`}).join('')}</tbody></table>`:emptyHtml('Lớp chưa có sinh viên','Thêm sinh viên vào lớp trong mục Lớp của tôi.')}</div></div>
    ${myLogs.length?`<div class="card mt"><div class="card-title">${icon('clock')} Lịch sử chỉnh sửa</div><div class="dl-list">${myLogs.map(l=>`<div class="dl-item"><div class="grow"><b>${esc((byId(users,l.userId)||{}).name||'Sinh viên')}: ${l.from?AT_STATUS[l.from].label+' → ':''}${AT_STATUS[l.to].label}</b><span>${esc(l.byName)} · ${fmtDateTime(l.at)} · ${esc(l.reason)}</span></div></div>`).join('')}</div></div>`:''}`;
  }
  // Danh sách
  const list=sessions.filter(a=>atClassFilter==='all'||a.classId===atClassFilter).sort((x,y)=>y.date-x.date);
  const tabs=`<div class="tabs"><button class="tab ${atTab==='sessions'?'active':''}" data-tab="sessions">Buổi học (${list.length})</button><button class="tab ${atTab==='stats'?'active':''}" data-tab="stats">Chuyên cần theo sinh viên</button></div>`;
  const head=`<div class="page-head"><div><h2>Điểm danh</h2><p>Tạo buổi, mở mã điểm danh, theo dõi và chỉnh sửa trạng thái.</p></div>
    <div class="head-actions">${mine.length?`<select class="role-select" id="at-class"><option value="all">Mọi lớp của tôi</option>${mine.map(c=>`<option value="${c.id}" ${atClassFilter===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>`:''}<button class="btn btn-primary" id="at-add">${icon('plus')} Tạo buổi điểm danh</button></div></div>`;
  if(!mine.length)return head+emptyHtml('Bạn chưa chủ nhiệm lớp nào','Hãy tạo lớp trong mục "Lớp của tôi" trước khi điểm danh.');
  if(atTab==='stats'){
    const cid=atClassFilter==='all'?mine[0].id:atClassFilter;
    const db={users,attendance:sessions,attendanceRecords:records};
    const sum=atSummaryRows(db,cid);
    return head+tabs+`<div class="card" style="padding:0"><div class="card-title" style="padding:16px 18px 0;justify-content:space-between;display:flex;flex-wrap:wrap;gap:8px"><span>${icon('users')} Lớp ${esc(byId(classes,cid).name)} · ${sessions.filter(x=>x.classId===cid&&x.status==='closed').length} buổi đã đóng</span><button class="btn btn-ghost btn-sm" id="at-stats-csv" data-cls="${cid}">${icon('file')} Xuất CSV</button></div>
    <div class="table-wrap" style="border:none">${sum.length?`<table><thead><tr><th>Sinh viên</th><th>Có mặt</th><th>Đi muộn</th><th>Vắng</th><th>Có phép</th><th>Chuyên cần</th></tr></thead><tbody>${sum.map(r=>`<tr><td><b>${esc(r.u.name)}</b></td><td>${r.present}</td><td>${r.late}</td><td>${r.absent}</td><td>${r.excused}</td><td>${rateBar(r.rate)}${r.rate!=null&&r.rate<AT_LOW_RATE?'<div class="small" style="color:var(--red)">Cần nhắc nhở</div>':''}</td></tr>`).join('')}</tbody></table>`:emptyHtml('Lớp chưa có sinh viên')}</div></div>`;
  }
  return head+tabs+`<div class="card" style="padding:0"><div class="table-wrap" style="border:none">${list.length?`<table><thead><tr><th>Ngày</th><th>Nội dung</th><th>Lớp</th><th>Trạng thái</th><th>Có mặt</th><th>Muộn</th><th>Vắng</th><th style="text-align:right">Thao tác</th></tr></thead><tbody>${list.map(a=>{const n=sessionCounts(records,a.id);return `<tr><td>${atFmtDay(a.date)}<div class="small text-muted">${timeOf(a.date)}</div></td><td><b>${esc(a.title)}</b></td><td>${classBadge(a.classId)}</td><td>${atSessBadge(a.status)}</td><td>${n.present}</td><td>${n.late}</td><td>${n.absent}</td>
      <td><div class="row-actions">${a.status==='open'?`<button class="btn btn-danger btn-sm" data-close="${a.id}">Đóng</button>`:`<button class="btn btn-primary btn-sm" data-open="${a.id}">${a.status==='closed'?'Mở lại':'Mở'}</button>`}<a class="btn btn-ghost btn-sm" href="#/tattend/${a.id}">Chi tiết</a><button class="btn btn-soft btn-sm btn-icon" data-edit="${a.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${a.id}" title="Xóa">${icon('trash')}</button></div></td></tr>`}).join('')}</tbody></table>`:emptyHtml('Chưa có buổi điểm danh','Bấm "Tạo buổi điểm danh" để bắt đầu.')}</div></div>`;
};
function atCsvSession(db,a){
  const rows=[['Họ tên','Email','Trạng thái','Giờ điểm danh','Hình thức','Ghi chú']];
  atMembers(db,a.classId).forEach(u=>{const r=db.attendanceRecords.find(x=>x.sessionId===a.id&&x.userId===u.id);rows.push([u.name,u.email,r?AT_STATUS[r.status].label:'Chưa điểm danh',r&&r.checkedAt?fmtDateTime(r.checkedAt):'',r?methodLabel(r.method):'',r?r.note:''])});
  downloadCsv('diem-danh-'+norm(a.title).replace(/[^a-z0-9]+/g,'-').slice(0,40)+'.csv',rows);
}
function drawQr(a){
  const box=$('#at-qr');if(!box||typeof qrcode==='undefined')return;
  const url=location.href.split('#')[0]+'#/attend/'+a.id+'.'+a.code;
  const q=qrcode(0,'M');q.addData(url);q.make();box.innerHTML=q.createSvgTag({cellSize:5,margin:2,scalable:true});
}
BINDS.tattend=async(param,s)=>{
  atClearTimers();
  const act=async(fn,okMsg)=>{try{await fn();if(okMsg)toast(okMsg,'success');render()}catch(e){toast(e.message,'error')}};
  if(param){
    const db=dbRead();const a=byId(db.attendance,param);if(!a)return;
    const o=$('#at-open'),c=$('#at-close');
    if(o)o.onclick=()=>act(()=>AT.openSession(a.id),'Đã mở điểm danh. Hãy chiếu mã cho sinh viên.');
    if(c)c.onclick=()=>openConfirm('Đóng điểm danh?','Sinh viên chưa điểm danh sẽ được ghi nhận là vắng mặt. Bạn vẫn có thể chỉnh sửa sau.',()=>act(async()=>{const r=await AT.closeSession(a.id);toast(`Đã đóng. ${r.absent} sinh viên vắng mặt.`,'info')}),'Đóng điểm danh');
    $('#at-csv').onclick=()=>{atCsvSession(db,a);toast('Đã xuất CSV','success')};
    $$('[data-mark]').forEach(b=>b.onclick=()=>{
      const u=byId(db.users,b.dataset.mark);const r=db.attendanceRecords.find(x=>x.sessionId===a.id&&x.userId===u.id);
      const m=openModal(`<div class="modal-head"><h3>Chỉnh điểm danh: ${esc(u.name)}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
      <div class="modal-body"><p class="small text-muted mb">Hiện tại: ${atBadge(r&&r.status)}</p>
        <div class="field"><label>Trạng thái mới</label><select id="mk-status">${Object.entries(AT_STATUS).filter(([k])=>!r||k!==r.status).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('')}</select></div>
        <div class="field" id="mk-f"><label>Lý do điều chỉnh${r||a.status==='closed'?' <span style="color:var(--red)">*</span>':''}</label><textarea id="mk-reason" rows="3" placeholder="VD: Sinh viên có giấy xin phép / điểm danh nhầm lớp"></textarea><div class="err"></div></div></div>
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="mk-save">${icon('check')} Lưu</button></div>`);
      $('#mk-save',m).onclick=async()=>{
        const btn=$('#mk-save',m);btn.disabled=true;
        try{await AT.setStatus(a.id,u.id,$('#mk-status',m).value,$('#mk-reason',m).value);closeModal();toast('Đã cập nhật điểm danh','success');render()}
        catch(e){btn.disabled=false;const f=$('#mk-f',m);f.classList.add('invalid');$('.err',f).textContent=e.message}
      };
    });
    if(a.status==='open'){
      drawQr(a);
      const tick=()=>{
        const cur=byId(dbRead().attendance,a.id);if(!cur||cur.status!=='open'){atClearTimers();return}
        const left=Math.ceil((cur.codeExpiresAt-Date.now())/1000);
        const cd=$('#at-countdown');
        if(left<=0){mockApi.rotateCode?AT.rotateCode(cur.id).then(n=>{const el=$('#at-code');if(el)el.textContent=n.code;drawQr(n)}).catch(()=>{}):0;return}
        if(cd)cd.textContent=`Mã hết hạn sau ${left} giây`;
        const el=$('#at-code');if(el&&el.textContent!==cur.code){el.textContent=cur.code;drawQr(cur)}
      };
      tick();window._atTeacherTimer=setInterval(tick,1000);
      $('#at-rotate').onclick=()=>act(()=>AT.rotateCode(a.id),'Đã đổi mã mới');
      $('#at-fullscreen').onclick=()=>{const el=$('.at-codecard');el.classList.toggle('at-big')};
    }
    // Cập nhật danh sách khi sinh viên điểm danh ở tab khác
    let sig=JSON.stringify(db.attendanceRecords.filter(r=>r.sessionId===a.id).map(r=>[r.userId,r.status]));
    window.__atPoll=setInterval(()=>{
      if(parseHash().name!=='tattend'||parseHash().param!==a.id){clearInterval(window.__atPoll);return}
      if($('#modal-root.open'))return;
      const now=JSON.stringify(dbRead().attendanceRecords.filter(r=>r.sessionId===a.id).map(r=>[r.userId,r.status]));
      if(now!==sig){sig=now;render()}
    },3000);
    return;
  }
  const cls=$('#at-class');if(cls)cls.onchange=e=>{atClassFilter=e.target.value;render()};
  $$('.tab').forEach(t=>t.onclick=()=>{atTab=t.dataset.tab;render()});
  const mine=dbRead().classes.filter(c=>c.teacherId===s.id);
  $('#at-add').onclick=()=>{if(!mine.length)return toast('Bạn cần có lớp học trước khi điểm danh.','error');atSessionForm(s,mine,null)};
  const sessions=dbRead().attendance.filter(a=>a.teacherId===s.id);
  $$('[data-open]').forEach(b=>b.onclick=()=>act(()=>AT.openSession(b.dataset.open),'Đã mở điểm danh').then(()=>{}));
  $$('[data-close]').forEach(b=>b.onclick=()=>openConfirm('Đóng điểm danh?','Sinh viên chưa điểm danh sẽ được ghi nhận là vắng mặt.',()=>act(async()=>{const r=await AT.closeSession(b.dataset.close);toast(`Đã đóng. ${r.absent} sinh viên vắng mặt.`,'info')}),'Đóng điểm danh'));
  $$('[data-edit]').forEach(b=>b.onclick=()=>atSessionForm(s,mine,byId(sessions,b.dataset.edit)));
  $$('[data-del]').forEach(b=>b.onclick=()=>{const a=byId(sessions,b.dataset.del);openConfirm('Xóa buổi điểm danh?',`"${a.title}" và toàn bộ bản ghi, lịch sử chỉnh sửa của buổi này sẽ bị xóa vĩnh viễn.`,()=>act(()=>AT.deleteSession(a.id),'Đã xóa buổi điểm danh'))});
  const sc=$('#at-stats-csv');
  if(sc)sc.onclick=()=>{
    const db=dbRead();const cid=sc.dataset.cls;
    const rows=[['Họ tên','Email','Có mặt','Đi muộn','Vắng','Có phép','Chuyên cần (%)']];
    atSummaryRows(db,cid).forEach(r=>rows.push([r.u.name,r.u.email,r.present,r.late,r.absent,r.excused,r.rate==null?'':r.rate]));
    downloadCsv('chuyen-can-'+norm(byId(db.classes,cid).name).replace(/[^a-z0-9]+/g,'-')+'.csv',rows);toast('Đã xuất CSV','success');
  };
};

/* ---------------- ADMIN ---------------- */
let atAdm={classId:'all',teacherId:'all',from:'',to:'',q:'',tab:'sessions'};
VIEWS.aattend=async()=>{
  const [sessions,records,users,classes,logs]=await Promise.all([mockApi.list('attendance'),mockApi.list('attendanceRecords'),mockApi.list('users'),mockApi.list('classes'),mockApi.list('attendanceLog')]);
  const from=atAdm.from?new Date(atAdm.from+'T00:00:00').getTime():0,to=atAdm.to?new Date(atAdm.to+'T23:59:59').getTime():Infinity;
  const q=normName(atAdm.q);
  const fs=sessions.filter(a=>(atAdm.classId==='all'||a.classId===atAdm.classId)&&(atAdm.teacherId==='all'||a.teacherId===atAdm.teacherId)&&a.date>=from&&a.date<=to).sort((x,y)=>y.date-x.date);
  const ids=new Set(fs.map(a=>a.id));
  const recs=records.filter(r=>ids.has(r.sessionId));
  const closedRecs=recs.filter(r=>fs.find(a=>a.id===r.sessionId).status==='closed');
  const att=closedRecs.filter(r=>r.status==='present'||r.status==='late').length,den=closedRecs.filter(r=>r.status!=='excused').length;
  const teachers=users.filter(u=>u.role==='teacher');
  const stuRows=users.filter(u=>u.role==='student'&&(atAdm.classId==='all'||u.classId===atAdm.classId)&&(!q||normName(u.name+' '+u.email).includes(q))).map(u=>({u,...AT.studentStats(fs,records,u.id)})).filter(r=>r.total>0);
  const filters=`<div class="card mb" style="padding:13px 16px"><div class="flex" style="flex-wrap:wrap;gap:10px">
    <select class="role-select" id="ad-class"><option value="all">Mọi lớp</option>${classes.map(c=>`<option value="${c.id}" ${atAdm.classId===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
    <select class="role-select" id="ad-teacher"><option value="all">Mọi giảng viên</option>${teachers.map(t=>`<option value="${t.id}" ${atAdm.teacherId===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>
    <label class="small text-muted">Từ <input type="date" id="ad-from" value="${atAdm.from}"></label><label class="small text-muted">Đến <input type="date" id="ad-to" value="${atAdm.to}"></label>
    <input id="ad-q" class="grow" style="min-width:180px" placeholder="Tìm sinh viên..." value="${esc(atAdm.q)}"></div></div>`;
  return `<div class="page-head"><div><h2>Điểm danh toàn hệ thống</h2><p>Chỉ xem và thống kê; việc chỉnh sửa điểm danh do giảng viên phụ trách thực hiện.</p></div><div class="head-actions"><button class="btn btn-ghost" id="ad-csv">${icon('file')} Xuất CSV</button></div></div>
  <div class="grid grid-4 mb">
    <div class="card stat-card"><div><div class="stat-val">${fs.length}</div><div class="small text-muted">Buổi điểm danh</div></div></div>
    <div class="card stat-card"><div><div class="stat-val">${fs.filter(a=>a.status==='open').length}</div><div class="small text-muted">Đang mở</div></div></div>
    <div class="card stat-card"><div><div class="stat-val">${recs.length}</div><div class="small text-muted">Bản ghi</div></div></div>
    <div class="card stat-card"><div><div class="stat-val">${den?Math.round(att/den*100)+'%':'—'}</div><div class="small text-muted">Chuyên cần trung bình</div></div></div></div>
  ${filters}
  <div class="tabs"><button class="tab ${atAdm.tab==='sessions'?'active':''}" data-tab="sessions">Buổi điểm danh</button><button class="tab ${atAdm.tab==='students'?'active':''}" data-tab="students">Theo sinh viên</button></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">${atAdm.tab==='sessions'?(fs.length?`<table><thead><tr><th>Ngày</th><th>Nội dung</th><th>Lớp</th><th>Giảng viên</th><th>Trạng thái</th><th>Có mặt</th><th>Muộn</th><th>Vắng</th><th></th></tr></thead><tbody>${fs.map(a=>{const n=sessionCounts(records,a.id);return `<tr><td>${atFmtDay(a.date)}</td><td><b>${esc(a.title)}</b></td><td>${classBadge(a.classId)}</td><td>${esc((byId(users,a.teacherId)||{}).name||'—')}</td><td>${atSessBadge(a.status)}</td><td>${n.present}</td><td>${n.late}</td><td>${n.absent}</td><td><button class="btn btn-ghost btn-sm" data-view="${a.id}">Xem</button></td></tr>`}).join('')}</tbody></table>`:emptyHtml('Không có buổi điểm danh nào khớp bộ lọc')):(stuRows.length?`<table><thead><tr><th>Sinh viên</th><th>Lớp</th><th>Có mặt</th><th>Muộn</th><th>Vắng</th><th>Có phép</th><th>Chuyên cần</th></tr></thead><tbody>${stuRows.map(r=>`<tr><td><b>${esc(r.u.name)}</b></td><td>${classBadge(r.u.classId)}</td><td>${r.present}</td><td>${r.late}</td><td>${r.absent}</td><td>${r.excused}</td><td>${rateBar(r.rate)}</td></tr>`).join('')}</tbody></table>`:emptyHtml('Không có dữ liệu sinh viên khớp bộ lọc'))}</div></div>`;
};
BINDS.aattend=async()=>{
  const bind=(id,key,ev='onchange')=>{const el=$(id);el[ev]=()=>{atAdm[key]=el.value;render()}};
  bind('#ad-class','classId');bind('#ad-teacher','teacherId');bind('#ad-from','from');bind('#ad-to','to');
  const q=$('#ad-q');let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{atAdm.q=q.value;render()},350)};
  $$('.tab').forEach(b=>b.onclick=()=>{atAdm.tab=b.dataset.tab;render()});
  const {attendance:sessions,attendanceRecords:records,users,classes,attendanceLog:logs}=dbRead();
  $$('[data-view]').forEach(b=>b.onclick=()=>{
    const a=byId(sessions,b.dataset.view);const rec=records.filter(r=>r.sessionId===a.id);const lg=logs.filter(l=>l.sessionId===a.id).sort((x,y)=>y.at-x.at);
    openModal(`<div class="modal-head"><h3>${esc(a.title)} · ${esc((byId(classes,a.classId)||{}).name||'')}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
    <div class="modal-body"><p class="small text-muted mb">${atFmtDay(a.date)} ${timeOf(a.date)} · ${atSessBadge(a.status)} · GV: ${esc((byId(users,a.teacherId)||{}).name||'—')}</p>
    ${rec.length?`<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Trạng thái</th><th>Giờ</th><th>Hình thức</th><th>Ghi chú</th></tr></thead><tbody>${rec.map(r=>`<tr><td><b>${esc((byId(users,r.userId)||{}).name||'—')}</b></td><td>${atBadge(r.status)}</td><td>${r.checkedAt?timeOf(r.checkedAt):'—'}</td><td class="small">${methodLabel(r.method)}</td><td class="small">${esc(r.note||'')}</td></tr>`).join('')}</tbody></table></div>`:emptyHtml('Chưa có bản ghi')}
    ${lg.length?`<div class="card-title mt">${icon('clock')} Lịch sử chỉnh sửa</div><div class="dl-list">${lg.map(l=>`<div class="dl-item"><div class="grow"><b>${esc((byId(users,l.userId)||{}).name||'')}: ${l.from?AT_STATUS[l.from].label+' → ':''}${AT_STATUS[l.to].label}</b><span>${esc(l.byName)} · ${fmtDateTime(l.at)} · ${esc(l.reason)}</span></div></div>`).join('')}</div>`:''}</div>
    <div class="modal-foot"><button class="btn btn-primary" data-close>Đóng</button></div>`,{large:true});
  });
  $('#ad-csv').onclick=()=>{
    const rows=[['Ngày','Nội dung','Lớp','Giảng viên','Sinh viên','Email','Trạng thái','Giờ điểm danh','Hình thức','Ghi chú']];
    const from=atAdm.from?new Date(atAdm.from+'T00:00:00').getTime():0,to=atAdm.to?new Date(atAdm.to+'T23:59:59').getTime():Infinity;
    sessions.filter(a=>(atAdm.classId==='all'||a.classId===atAdm.classId)&&(atAdm.teacherId==='all'||a.teacherId===atAdm.teacherId)&&a.date>=from&&a.date<=to).forEach(a=>records.filter(r=>r.sessionId===a.id).forEach(r=>{const u=byId(users,r.userId)||{};rows.push([atFmtDay(a.date),a.title,(byId(classes,a.classId)||{}).name||'',(byId(users,a.teacherId)||{}).name||'',u.name||'',u.email||'',AT_STATUS[r.status].label,r.checkedAt?fmtDateTime(r.checkedAt):'',methodLabel(r.method),r.note||'']);}));
    if(rows.length===1)return toast('Không có dữ liệu để xuất','error');
    downloadCsv('diem-danh-he-thong.csv',rows);toast('Đã xuất CSV','success');
  };
};

/* ---------------- Route & sidebar ---------------- */
ROUTES.attend={roles:['student'],label:'Điểm danh',icon:'check',title:'Điểm danh'};
ROUTES.tattend={roles:['teacher'],label:'Điểm danh',icon:'check',title:'Điểm danh'};
ROUTES.aattend={roles:['admin'],label:'Điểm danh',icon:'check',title:'Điểm danh toàn hệ thống'};
(function placeRoutes(){
  const keys=Object.keys(ROUTES);
  const move=(k,after)=>{keys.splice(keys.indexOf(k),1);keys.splice(keys.indexOf(after)+1,0,k)};
  move('attend','myclass');move('tattend','tclass');move('aattend','aclasses');
  const copy={...ROUTES};keys.forEach(k=>delete ROUTES[k]);keys.forEach(k=>{ROUTES[k]=copy[k]});
})();
