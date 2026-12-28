'use strict';
/* =====================================================================
   NetWiz Next Generation — Hẹn giảng viên + thông báo (giai đoạn 6)
   Nạp sau nextgen-core.js (hợp đồng NG ở đầu file đó). Chỉ sửa file
   này + css/appointments.css; không chạm code cũ.

   Dữ liệu: db.appointments[] theo schema NG {id,studentId,teacherId,
   date('YYYY-MM-DD' giờ VN),time('HH:MM'),topic,status,proposedDate,
   proposedTime,note,createdAt,updatedAt} + trường cộng thêm remindedAt
   (dấu đã nhắc lịch sắp đến, chống thông báo trùng) và cancelledBy.
   Trạng thái: pending (Chờ xác nhận) · proposed (Giảng viên đề xuất
   giờ khác) · confirmed (Đã xác nhận) · rejected (Đã từ chối) ·
   completed (Đã hoàn thành) · cancelled (Đã hủy).

   Quan hệ office-hours cũ: KHÔNG xóa/gộp. db.officehours cũ không có
   teacherId (khung giờ trực cố định OFFICE_SLOTS, UI #/resources và
   duyệt #/tnews) nên không thể gán chính xác cho một giảng viên để
   hợp nhất mà không bịa dữ liệu. Trang mới đặt lịch riêng với giảng
   viên cụ thể, hiển thị rõ giờ trực cố định cũ + liên kết tới luồng
   cũ + số đăng ký cũ liên quan. Thông báo dùng một hệ duy nhất
   NG.notify (chuông core).

   Hồ sơ giảng viên: họ tên/email/lớp phụ trách lấy thật từ DB.
   DB không có SĐT/chuyên môn nên hai trường này là hằng số demo theo
   id giảng viên ở AP.DEMO, đánh dấu "(demo)" trên UI, SĐT dạng
   0900 000 00x (không phải liên hệ thật). Giảng viên mới không có
   trong AP.DEMO thì hiện "chưa cập nhật" — không ghi đè users cũ.

   Quyền kiểm tra ở tầng hàm (AP.create/AP.act đọc getSession()):
   sinh viên không duyệt, giảng viên chỉ xử lý lịch gửi mình, sinh
   viên chỉ hủy/đáp đề xuất của chính mình. Lưu ý trung thực: đây là
   phân quyền phía trình duyệt của bản demo localStorage, không phải
   bảo mật máy chủ.
   ===================================================================== */
const AP={};
if(!ICONS.phone)ICONS.phone='<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>';

/* Dữ liệu hồ sơ demo — DB thật không có phone/specialty (xem đầu file). */
AP.DEMO={
  u4:{specialty:'Mạng máy tính, subnetting và định tuyến',phone:'0900 000 001'},
  u5:{specialty:'Giao thức TCP/UDP, DNS và HTTP',phone:'0900 000 002'}
};
AP.STATUS={
  pending:{label:'Chờ xác nhận',badge:'badge-amber'},
  proposed:{label:'Đề xuất giờ khác',badge:'badge-violet'},
  confirmed:{label:'Đã xác nhận',badge:'badge-green'},
  rejected:{label:'Đã từ chối',badge:'badge-red'},
  completed:{label:'Đã hoàn thành',badge:'badge-blue'},
  cancelled:{label:'Đã hủy',badge:'badge-gray'}
};
AP.OPEN_HOUR=7;AP.CLOSE_HOUR=19;AP.MAX_DAYS=90;AP.REMIND_MS=24*3600e3;
AP.TIMES=[];for(let h=AP.OPEN_HOUR;h<AP.CLOSE_HOUR;h++)for(const m of [0,30])AP.TIMES.push(String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'));

/* ---------------- Ngày giờ Asia/Ho_Chi_Minh (UTC+7, không DST) ---------------- */
AP.epoch=function(date,time){
  const d=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date||'')),t=/^(\d{2}):(\d{2})$/.exec(String(time||''));
  if(!d||!t)return NaN;
  const ms=Date.UTC(+d[1],+d[2]-1,+d[3],+t[1]-7,+t[2]);
  /* Chặn ngày không tồn tại kiểu 2026-02-31 (Date.UTC tự tràn tháng). */
  return NG.dayKey(ms)===date?ms:NaN;
};
AP.fmtWhen=function(date,time){
  const ms=AP.epoch(date,time);
  if(isNaN(ms))return '—';
  const wd=NG._dtf({weekday:'long'}).format(new Date(ms));
  return wd.charAt(0).toUpperCase()+wd.slice(1)+', '+NG.fmtDate(ms)+' · '+time;
};
AP.validateWhen=function(date,time){
  if(!date)throw new Error('Vui lòng chọn ngày hẹn.');
  if(!time)throw new Error('Vui lòng chọn giờ hẹn.');
  const ms=AP.epoch(date,time);
  if(isNaN(ms))throw new Error('Ngày hoặc giờ hẹn không hợp lệ.');
  const h=+String(time).slice(0,2),mi=+String(time).slice(3,5);
  if(h<AP.OPEN_HOUR||h>=AP.CLOSE_HOUR||mi>59)
    throw new Error('Giờ hẹn phải trong khung 07:00–18:30 (giờ làm việc).');
  if(ms<=Date.now())throw new Error('Thời gian hẹn đã qua — hãy chọn thời gian trong tương lai.');
  if(ms>Date.now()+AP.MAX_DAYS*86400e3)throw new Error('Chỉ đặt lịch tối đa '+AP.MAX_DAYS+' ngày tới.');
  return ms;
};

/* ---------------- Tra cứu ---------------- */
AP.user=(db,id)=>(db.users||[]).find(u=>u.id===id)||null;
AP.name=(db,id)=>{const u=AP.user(db,id);return u?u.name:'(tài khoản đã bị xóa)'};
AP.teachers=db=>(db.users||[]).filter(u=>u.role==='teacher');
AP.classesOf=(db,tid)=>(db.classes||[]).filter(c=>c.teacherId===tid);
AP.myTeacherId=function(db,s){
  const me=AP.user(db,s.id);if(!me||!me.classId)return null;
  const c=(db.classes||[]).find(x=>x.id===me.classId);return c?c.teacherId:null;
};
AP.bookable=t=>!!t&&t.role==='teacher'&&t.status==='active';
AP.conflict=(db,teacherId,date,time,exceptId)=>db.appointments.some(a=>
  a.id!==exceptId&&a.teacherId===teacherId&&a.status==='confirmed'&&a.date===date&&a.time===time);
AP.short=(t,n)=>{t=String(t||'').trim();return t.length>(n||80)?t.slice(0,n||80)+'…':t};
AP.sorted=list=>[...list].sort((a,b)=>{
  const rank={pending:0,proposed:0,confirmed:1,completed:2,rejected:3,cancelled:3};
  return (rank[a.status]??9)-(rank[b.status]??9)||AP.epoch(a.date,a.time)-AP.epoch(b.date,b.time);
});

/* ---------------- Thao tác (quyền ở tầng hàm) ---------------- */
AP.create=function({teacherId,date,time,topic}){
  const s=getSession();
  if(!s||s.role!=='student')throw new Error('Chỉ sinh viên mới đặt lịch hẹn giảng viên.');
  topic=String(topic||'').trim();
  if(!teacherId)throw new Error('Vui lòng chọn giảng viên.');
  AP.validateWhen(date,time);
  if(topic.length<5)throw new Error('Hãy mô tả nội dung trao đổi (ít nhất 5 ký tự).');
  return NG.mutate(db=>{
    const t=AP.user(db,teacherId);
    if(!AP.bookable(t))throw new Error('Giảng viên này hiện không nhận lịch hẹn.');
    if(AP.conflict(db,teacherId,date,time))
      throw new Error('Giảng viên đã có lịch được xác nhận đúng giờ này — hãy chọn giờ khác.');
    if(db.appointments.some(a=>a.studentId===s.id&&a.teacherId===teacherId&&a.date===date&&a.time===time&&['pending','proposed','confirmed'].includes(a.status)))
      throw new Error('Bạn đã có một lịch hẹn với giảng viên này đúng giờ đó.');
    const rec={id:uid(),studentId:s.id,teacherId,date,time,topic:topic.slice(0,600),
      status:'pending',proposedDate:null,proposedTime:null,note:'',
      remindedAt:null,cancelledBy:null,createdAt:Date.now(),updatedAt:Date.now()};
    db.appointments.push(rec);
    NG.notify(teacherId,'appointment','Yêu cầu hẹn mới từ '+s.name,
      AP.fmtWhen(date,time)+' — '+AP.short(topic),'tappointments',db);
    return rec;
  });
};
/* action: confirm|reject|propose|acceptProposal|declineProposal|cancel|complete */
AP.act=function(id,action,opts={}){
  const s=getSession();
  if(!s)throw new Error('Bạn cần đăng nhập.');
  return NG.mutate(db=>{
    const a=db.appointments.find(x=>x.id===id);
    if(!a)throw new Error('Không tìm thấy lịch hẹn này (có thể đã bị thay đổi).');
    const mine=s.role==='student'&&a.studentId===s.id;
    const forMe=s.role==='teacher'&&a.teacherId===s.id;
    const stName=AP.name(db,a.studentId),teName=AP.name(db,a.teacherId);
    const when=AP.fmtWhen(a.date,a.time);
    const note=String(opts.note||'').trim().slice(0,400);
    const need=(cond,msg)=>{if(!cond)throw new Error(msg)};
    if(action==='confirm'||action==='reject'||action==='propose'||action==='complete')
      need(forMe,'Chỉ giảng viên được hẹn mới xử lý được lịch này.');
    if(action==='acceptProposal'||action==='declineProposal')
      need(mine,'Chỉ sinh viên đặt lịch mới trả lời đề xuất này được.');
    switch(action){
      case 'confirm':
        need(a.status==='pending','Chỉ xác nhận được lịch đang chờ.');
        need(!AP.conflict(db,a.teacherId,a.date,a.time,a.id),'Bạn đã có lịch được xác nhận đúng giờ này.');
        a.status='confirmed';if(note)a.note=note;
        NG.notify(a.studentId,'appointment','Lịch hẹn đã được xác nhận',
          when+' với '+teName+' — '+AP.short(a.topic),'appointments',db);break;
      case 'reject':
        need(['pending','proposed'].includes(a.status),'Chỉ từ chối được lịch đang chờ xử lý.');
        a.status='rejected';a.note=note;
        NG.notify(a.studentId,'appointment','Yêu cầu hẹn bị từ chối',
          when+' với '+teName+(note?' — Lý do: '+AP.short(note):''),'appointments',db);break;
      case 'propose':{
        need(['pending','proposed'].includes(a.status),'Chỉ đề xuất giờ khác cho lịch đang chờ xử lý.');
        AP.validateWhen(opts.date,opts.time);
        need(!(opts.date===a.date&&opts.time===a.time),'Giờ đề xuất đang trùng giờ sinh viên đã chọn.');
        need(!AP.conflict(db,a.teacherId,opts.date,opts.time,a.id),'Bạn đã có lịch được xác nhận đúng giờ đề xuất này.');
        a.status='proposed';a.proposedDate=opts.date;a.proposedTime=opts.time;a.note=note;
        NG.notify(a.studentId,'appointment',teName+' đề xuất giờ hẹn khác',
          'Giờ mới: '+AP.fmtWhen(opts.date,opts.time)+' (thay cho '+when+')'+(note?' — '+AP.short(note):''),
          'appointments',db);break;}
      case 'acceptProposal':
        need(a.status==='proposed'&&a.proposedDate,'Lịch này không có đề xuất giờ nào đang chờ.');
        need(!AP.conflict(db,a.teacherId,a.proposedDate,a.proposedTime,a.id),
          'Giờ đề xuất vừa có lịch khác được xác nhận — hãy liên hệ giảng viên hoặc đặt lịch mới.');
        a.date=a.proposedDate;a.time=a.proposedTime;a.proposedDate=null;a.proposedTime=null;
        a.status='confirmed';a.remindedAt=null;
        NG.notify(a.teacherId,'appointment',stName+' đồng ý giờ hẹn đề xuất',
          AP.fmtWhen(a.date,a.time)+' — '+AP.short(a.topic),'tappointments',db);break;
      case 'declineProposal':
        need(a.status==='proposed','Lịch này không có đề xuất giờ nào đang chờ.');
        /* Giữ nguyên yêu cầu gốc ở trạng thái chờ để giảng viên xem lại. */
        a.status='pending';a.proposedDate=null;a.proposedTime=null;
        a.note='Sinh viên chưa đồng ý giờ đề xuất'+(note?': '+note:'');
        NG.notify(a.teacherId,'appointment',stName+' chưa đồng ý giờ đề xuất',
          'Yêu cầu gốc vẫn đang chờ: '+when+' — '+AP.short(a.topic),'tappointments',db);break;
      case 'cancel':
        if(mine){
          need(['pending','proposed','confirmed'].includes(a.status),'Lịch này không còn hủy được.');
          need(a.status!=='confirmed'||AP.epoch(a.date,a.time)>Date.now(),
            'Lịch đã xác nhận và đã qua giờ thì không hủy được nữa.');
        }else if(forMe){
          need(a.status==='confirmed','Giảng viên hủy lịch đã xác nhận; lịch đang chờ hãy dùng Từ chối.');
        }else throw new Error('Bạn không có quyền hủy lịch hẹn này.');
        a.status='cancelled';a.cancelledBy=s.role;if(note)a.note=note;
        if(mine)NG.notify(a.teacherId,'appointment',stName+' đã hủy lịch hẹn',
          when+' — '+AP.short(a.topic),'tappointments',db);
        else NG.notify(a.studentId,'appointment','Lịch hẹn đã bị giảng viên hủy',
          when+' với '+teName+(note?' — '+AP.short(note):''),'appointments',db);
        break;
      case 'complete':
        need(a.status==='confirmed','Chỉ đánh dấu hoàn thành lịch đã xác nhận.');
        a.status='completed';if(note)a.note=note;
        NG.notify(a.studentId,'appointment','Buổi hẹn đã hoàn thành',
          when+' với '+teName+' — '+AP.short(a.topic),'appointments',db);break;
      default:throw new Error('Thao tác lịch hẹn không hợp lệ.');
    }
    a.updatedAt=Date.now();
    return a;
  });
};
/* Nhắc lịch sắp đến (đã xác nhận, trong 24 giờ tới). Chạy khi tải trang/
   đổi trang; remindedAt chống trùng. Nhắc cả hai phía một lần. */
AP.checkReminders=function(){
  const s=getSession();if(!s)return 0;
  let n=0;
  /* Tích hợp: hàm này chạy mỗi lần đổi hash, nên chỉ ghi DB khi thật sự
     có lịch đến hạn nhắc — không stringify/ghi lại toàn bộ DB mỗi lần
     điều hướng (tránh tranh ghi thừa với các module khác). */
  try{
    const now0=Date.now();
    const due=(NG.db().appointments||[]).some(a=>{
      if(a.status!=='confirmed'||a.remindedAt)return false;
      if(a.studentId!==s.id&&a.teacherId!==s.id)return false;
      const ms=AP.epoch(a.date,a.time);
      return !isNaN(ms)&&ms>now0&&ms-now0<=AP.REMIND_MS;
    });
    if(!due)return 0;
    NG.mutate(db=>{
    const now=Date.now();
    db.appointments.forEach(a=>{
      if(a.status!=='confirmed'||a.remindedAt)return;
      if(a.studentId!==s.id&&a.teacherId!==s.id)return;
      const ms=AP.epoch(a.date,a.time);
      if(isNaN(ms)||ms<=now||ms-now>AP.REMIND_MS)return;
      a.remindedAt=now;n++;
      NG.notify(a.studentId,'appointment','Lịch hẹn sắp đến',
        AP.fmtWhen(a.date,a.time)+' với '+AP.name(db,a.teacherId)+' — '+AP.short(a.topic),'appointments',db);
      NG.notify(a.teacherId,'appointment','Lịch hẹn sắp đến',
        AP.fmtWhen(a.date,a.time)+' với '+AP.name(db,a.studentId)+' — '+AP.short(a.topic),'tappointments',db);
    });
  })}catch(e){return 0}
  if(n&&typeof updateBell==='function')updateBell();
  return n;
};
window.addEventListener('hashchange',()=>AP.checkReminders());

/* ---------------- Hiển thị dùng chung ---------------- */
AP.badge=a=>{const st=AP.STATUS[a.status]||AP.STATUS.pending;
  return `<span class="badge ${st.badge}" data-ap-status="${esc(a.status)}">${st.label}</span>`};
AP.teacherCard=function(db,t,{mine=false,selected=false,selectable=false}={}){
  const demo=AP.DEMO[t.id],cls=AP.classesOf(db,t.id),open=AP.bookable(t);
  return `<article class="card ap-teacher ${selected?'ap-selected':''}" data-ap-teacher-card="${esc(t.id)}">
    <div class="ap-teacher-head"><span class="avatar ap-avatar">${esc(initials(t.name))}</span>
      <div class="grow"><h3>${esc(t.name)}</h3>
      <p class="ap-spec">${demo?esc(demo.specialty)+' <span class="ap-demo">(demo)</span>':'Chuyên môn: chưa cập nhật'}</p></div>
      <span class="badge ${open?'badge-green':'badge-gray'}">${open?'Có thể đặt lịch':'Tạm không nhận lịch'}</span></div>
    ${mine?'<p class="ap-mine">'+icon('grad')+' Giảng viên lớp của bạn</p>':''}
    <ul class="ap-contact">
      <li>${icon('mail')}<a href="mailto:${esc(t.email)}">${esc(t.email)}</a></li>
      <li>${icon('phone')}<span>${demo?esc(demo.phone)+' <span class="ap-demo">(demo)</span>':'Số điện thoại: chưa cập nhật'}</span></li>
      <li>${icon('book')}<span>Mạng máy tính${cls.length?' · '+cls.map(c=>esc(c.name)+(c.room?' ('+esc(c.room)+')':'')).join(', '):' · chưa phụ trách lớp nào'}</span></li>
    </ul>
    ${selectable?`<button type="button" class="btn ${selected?'btn-primary':'btn-soft'} btn-sm" data-ap-pick="${esc(t.id)}" ${open?'':'disabled'} aria-pressed="${selected}">${selected?icon('check')+' Đang chọn':'Chọn giảng viên này'}</button>`:''}
  </article>`;
};
AP.officeNote=function(db,s){
  const slots=(typeof OFFICE_SLOTS!=='undefined'?OFFICE_SLOTS:[]).join(' · ');
  if(s.role==='student'){
    const mine=(db.officehours||[]).filter(x=>x.userId===s.id);
    return `<section class="card ap-office">${icon('clock')}<div class="grow">
      <b>Giờ trực cố định (office hours) vẫn giữ nguyên</b>
      <p>Trang này đặt lịch riêng với một giảng viên cụ thể. Khung trực chung ${esc(slots)} đăng ký ở Tài nguyên &amp; Hỏi đáp${mine.length?' — bạn đang có '+mine.length+' đăng ký giờ trực ở đó':''}.</p></div>
      <a class="btn btn-soft btn-sm" href="#/resources">Giờ trực cố định</a></section>`;
  }
  if(s.role==='teacher'){
    const n=(db.officehours||[]).filter(x=>x.status==='pending').length;
    return `<section class="card ap-office">${icon('clock')}<div class="grow">
      <b>Giờ trực cố định (office hours) vẫn giữ nguyên</b>
      <p>Trang này là lịch hẹn riêng sinh viên gửi cho bạn. Khung trực chung ${esc(slots)} duyệt ở Thông báo, hỏi đáp &amp; lịch hẹn${n?' — đang có '+n+' đăng ký chờ ở đó':''}.</p></div>
      <a class="btn btn-soft btn-sm" href="#/tnews">Giờ trực cố định</a></section>`;
  }
  return '';
};
AP.item=function(db,a,s){
  const other=s.role==='teacher'?AP.user(db,a.studentId):AP.user(db,a.teacherId);
  const otherName=other?other.name:'(tài khoản đã bị xóa)';
  const cls=other&&other.classId?(db.classes||[]).find(c=>c.id===other.classId):null;
  const past=AP.epoch(a.date,a.time)<=Date.now();
  const btn=(act,label,kind)=>`<button type="button" class="btn ${kind} btn-sm" data-ap-act="${act}" data-ap-id="${esc(a.id)}">${label}</button>`;
  let actions='';
  if(s.role==='student'){
    if(a.status==='proposed')actions=btn('acceptProposal',icon('check')+' Đồng ý giờ mới','btn-green')+btn('declineProposal','Chưa đồng ý','btn-soft');
    if(['pending','proposed'].includes(a.status)||(a.status==='confirmed'&&!past))
      actions+=btn('cancel','Hủy lịch','btn-danger');
  }else if(s.role==='teacher'){
    if(a.status==='pending')actions=btn('confirm',icon('check')+' Xác nhận','btn-green')+btn('propose','Đề xuất giờ khác','btn-soft')+btn('reject','Từ chối','btn-danger');
    else if(a.status==='proposed')actions=btn('propose','Đổi giờ đề xuất','btn-soft')+btn('reject','Từ chối','btn-danger');
    else if(a.status==='confirmed')actions=btn('complete',icon('check')+' Đánh dấu hoàn thành','btn-green')+btn('cancel','Hủy lịch','btn-danger');
  }
  return `<article class="ap-item" data-ap-item="${esc(a.id)}">
    <div class="ap-item-head"><span class="avatar">${esc(initials(otherName))}</span>
      <div class="grow"><b>${esc(otherName)}</b>${cls?' <span class="badge badge-cyan">'+esc(cls.name)+'</span>':''}
      <p class="ap-when">${icon('calendar')} ${esc(AP.fmtWhen(a.date,a.time))}${past&&['pending','proposed'].includes(a.status)?' <span class="ap-demo">(đã qua giờ yêu cầu)</span>':''}</p></div>
      ${AP.badge(a)}</div>
    <p class="ap-topic">${esc(a.topic)}</p>
    ${a.status==='proposed'&&a.proposedDate?`<p class="ap-proposed">${icon('clock')} <span>Giảng viên đề xuất: <b>${esc(AP.fmtWhen(a.proposedDate,a.proposedTime))}</b>${s.role==='student'?' — bạn đồng ý thì lịch được xác nhận ở giờ này.':' — đang chờ sinh viên trả lời.'}</span></p>`:''}
    ${a.note?`<p class="ap-note">Ghi chú: ${esc(a.note)}</p>`:''}
    ${other&&other.email?`<p class="ap-note">${icon('mail')} <a href="mailto:${esc(other.email)}">${esc(other.email)}</a></p>`:''}
    ${actions?`<div class="ap-actions">${actions}</div>`:''}
  </article>`;
};
AP.stats=function(list){
  const c=st=>list.filter(a=>a.status===st).length;
  const cells=[['Chờ xử lý',c('pending')+c('proposed')],['Đã xác nhận',c('confirmed')],
    ['Đã hoàn thành',c('completed')],['Từ chối / đã hủy',c('rejected')+c('cancelled')]];
  return `<div class="ap-stats">${cells.map(x=>`<div class="ap-stat"><b>${x[1]}</b><span>${x[0]}</span></div>`).join('')}</div>`;
};

/* ---------------- Trang theo vai trò ---------------- */
AP.studentHtml=function(db,s,sel){
  const teachers=AP.teachers(db),myTid=AP.myTeacherId(db,s);
  const mine=AP.sorted(db.appointments.filter(a=>a.studentId===s.id));
  const open=teachers.filter(AP.bookable);
  return `<div class="page-head"><div><h2>Hẹn giảng viên</h2>
    <p>Xem liên hệ, chọn ngày giờ và gửi yêu cầu trao đổi. Mọi thay đổi đều báo qua chuông thông báo.</p></div></div>
  ${AP.officeNote(db,s)}
  <section aria-label="Giảng viên"><h3 class="ap-h3">Giảng viên môn Mạng máy tính</h3>
  ${teachers.length?`<div class="ap-teachers">${teachers.map(t=>AP.teacherCard(db,t,{mine:t.id===myTid,selected:t.id===sel,selectable:true})).join('')}</div>`
    :`<div class="card">${emptyHtml('Chưa có giảng viên nào','Quản trị viên chưa tạo tài khoản giảng viên.')}</div>`}</section>
  <div class="ap-cols">
    <section class="card"><div class="card-title">${icon('calendar')} Đặt lịch hẹn mới</div>
    ${open.length?`<form id="ap-form" novalidate>
      <div class="field" data-ap-field="teacherId"><label for="ap-teacher">Giảng viên</label>
        <select id="ap-teacher" name="teacherId">${open.map(t=>`<option value="${esc(t.id)}" ${t.id===sel?'selected':''}>${esc(t.name)}${t.id===myTid?' (lớp của bạn)':''}</option>`).join('')}</select>
        <div class="err"></div></div>
      <div class="field-row">
        <div class="field" data-ap-field="date"><label for="ap-date">Ngày hẹn</label>
          <input id="ap-date" name="date" type="date" min="${NG.todayKey()}" required><div class="err"></div></div>
        <div class="field" data-ap-field="time"><label for="ap-time">Giờ bắt đầu (giờ Việt Nam)</label>
          <select id="ap-time" name="time">${AP.TIMES.map(t=>`<option ${t==='14:00'?'selected':''}>${t}</option>`).join('')}</select><div class="err"></div></div>
      </div>
      <p class="ap-hint" id="ap-booked" aria-live="polite"></p>
      <div class="field" data-ap-field="topic"><label for="ap-topic">Nội dung trao đổi</label>
        <textarea id="ap-topic" name="topic" rows="4" maxlength="600" placeholder="Ví dụ: Em chưa hiểu cách chia subnet /26 ở bài 2, mong thầy/cô giải thích thêm…"></textarea><div class="err"></div></div>
      <p class="ap-form-err" id="ap-form-err" role="alert" hidden></p>
      <button class="btn btn-primary btn-block" type="submit" id="ap-submit">${icon('send')} Gửi yêu cầu hẹn</button>
      <p class="ap-hint">Khung nhận lịch 07:00–18:30, tối đa ${AP.MAX_DAYS} ngày tới. Giảng viên có thể xác nhận, từ chối hoặc đề xuất giờ khác.</p>
    </form>`:emptyHtml('Chưa có giảng viên nhận lịch','Hãy quay lại sau hoặc dùng giờ trực cố định.')}
    </section>
    <section class="card"><div class="card-title">${icon('inbox')} Lịch hẹn của tôi (${mine.length})</div>
      ${mine.length?AP.stats(mine)+`<div class="ap-list">${mine.map(a=>AP.item(db,a,s)).join('')}</div>`
        :emptyHtml('Bạn chưa có lịch hẹn nào','Chọn giảng viên và gửi yêu cầu ở biểu mẫu bên cạnh.')}
    </section>
  </div>`;
};
AP.teacherHtml=function(db,s){
  const mine=AP.sorted(db.appointments.filter(a=>a.teacherId===s.id));
  const me=AP.user(db,s.id);
  return `<div class="page-head"><div><h2>Lịch hẹn</h2>
    <p>Yêu cầu hẹn riêng sinh viên gửi cho bạn — xác nhận, đề xuất giờ khác, từ chối, hủy hoặc đánh dấu hoàn thành.</p></div></div>
  ${AP.officeNote(db,s)}
  ${me?`<div class="ap-teachers ap-teachers-one">${AP.teacherCard(db,me,{})}</div>`:''}
  <section class="card"><div class="card-title">${icon('calendar')} Lịch hẹn của tôi (${mine.length})</div>
    ${mine.length?AP.stats(mine)+`<div class="ap-list">${mine.map(a=>AP.item(db,a,s)).join('')}</div>`
      :emptyHtml('Chưa có sinh viên nào đặt lịch','Yêu cầu mới sẽ hiện ở đây và có thông báo qua chuông.')}
  </section>`;
};
AP.adminHtml=function(db){
  const all=AP.sorted(db.appointments);
  return `<div class="page-head"><div><h2>Lịch hẹn giảng viên</h2>
    <p>Tổng quan chỉ đọc toàn hệ thống. Giờ trực cố định cũ: ${(db.officehours||[]).length} đăng ký (không có giảng viên cụ thể nên không gộp vào bảng này).</p></div></div>
  <section class="card"><div class="card-title">${icon('calendar')} Mọi lịch hẹn (${all.length})</div>
  ${all.length?AP.stats(all)+`<div class="table-wrap"><table class="table ap-table"><thead><tr>
    <th>Sinh viên</th><th>Giảng viên</th><th>Thời gian</th><th>Nội dung</th><th>Trạng thái</th></tr></thead>
    <tbody>${all.map(a=>`<tr data-ap-item="${esc(a.id)}"><td><b>${esc(AP.name(db,a.studentId))}</b></td>
      <td>${esc(AP.name(db,a.teacherId))}</td><td>${esc(AP.fmtWhen(a.date,a.time))}${a.status==='proposed'&&a.proposedDate?'<div class="ap-note">Đề xuất: '+esc(AP.fmtWhen(a.proposedDate,a.proposedTime))+'</div>':''}</td>
      <td>${esc(AP.short(a.topic,110))}</td><td>${AP.badge(a)}</td></tr>`).join('')}</tbody></table></div>`
    :emptyHtml('Chưa có lịch hẹn nào','Lịch sinh viên đặt với giảng viên sẽ hiện ở đây.')}
  </section>`;
};
AP.html=function(s,sel){
  const db=NG.db();
  if(s.role==='student')return AP.studentHtml(db,s,sel);
  if(s.role==='teacher')return AP.teacherHtml(db,s);
  return AP.adminHtml(db);
};
AP.defaultTeacher=function(s){
  const db=NG.db(),open=AP.teachers(db).filter(AP.bookable),my=AP.myTeacherId(db,s);
  return (open.find(t=>t.id===my)||open[0]||{}).id||null;
};

/* ---------------- Gắn sự kiện ---------------- */
AP.bind=function(s){
  AP.checkReminders();
  let sel=s.role==='student'?AP.defaultTeacher(s):null;
  const root=$('#ap-root');if(!root)return;
  const draw=()=>{root.innerHTML=AP.html(s,sel);wire();if(typeof updateBell==='function')updateBell()};
  const run=(id,action,opts,msg)=>{try{AP.act(id,action,opts);toast(msg,'success');draw()}
    catch(e){toast((e&&e.message)||'Có lỗi xảy ra','error')}};

  function proposeModal(a){
    const m=openModal(`<div class="modal-head"><h3>Đề xuất giờ hẹn khác</h3>
      <button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div>
      <div class="modal-body"><p class="ap-hint">Sinh viên đã chọn <b>${esc(AP.fmtWhen(a.date,a.time))}</b>. Giờ mới chỉ thành lịch xác nhận khi sinh viên đồng ý.</p>
      <form id="ap-propose-form" novalidate>
        <div class="field-row">
          <div class="field"><label for="ap-p-date">Ngày mới</label><input id="ap-p-date" type="date" min="${NG.todayKey()}" value="${esc(a.proposedDate||a.date)}"></div>
          <div class="field"><label for="ap-p-time">Giờ mới</label><select id="ap-p-time">${AP.TIMES.map(t=>`<option ${t===(a.proposedTime||a.time)?'selected':''}>${t}</option>`).join('')}</select></div>
        </div>
        <div class="field"><label for="ap-p-note">Ghi chú cho sinh viên (không bắt buộc)</label>
          <textarea id="ap-p-note" rows="3" maxlength="400" placeholder="Ví dụ: Giờ cũ tôi bận họp khoa, em chuyển sang giờ này nhé."></textarea></div>
        <p class="ap-form-err" id="ap-p-err" role="alert" hidden></p>
      </form></div>
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy bỏ</button>
      <button class="btn btn-primary" id="ap-p-send">${icon('send')} Gửi đề xuất</button></div>`);
    $('#ap-p-send',m).onclick=()=>{
      try{
        AP.act(a.id,'propose',{date:$('#ap-p-date',m).value,time:$('#ap-p-time',m).value,note:$('#ap-p-note',m).value});
        closeModal();toast('Đã gửi giờ đề xuất — chờ sinh viên trả lời','success');draw();
      }catch(e){const el=$('#ap-p-err',m);el.hidden=false;el.textContent=e.message}
    };
  }
  function noteModal(a,action,title,label,msg,yes){
    const m=openModal(`<div class="modal-head"><h3>${esc(title)}</h3>
      <button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div>
      <div class="modal-body"><p>${esc(msg)}</p>
      <div class="field"><label for="ap-n-note">${esc(label)}</label>
      <textarea id="ap-n-note" rows="3" maxlength="400"></textarea></div>
      <p class="ap-form-err" id="ap-n-err" role="alert" hidden></p></div>
      <div class="modal-foot"><button class="btn btn-ghost" data-close>Quay lại</button>
      <button class="btn btn-danger" id="ap-n-send">${esc(yes)}</button></div>`);
    $('#ap-n-send',m).onclick=()=>{
      try{AP.act(a.id,action,{note:$('#ap-n-note',m).value});closeModal();
        toast(action==='reject'?'Đã từ chối yêu cầu hẹn':'Đã hủy lịch hẹn','success');draw()}
      catch(e){const el=$('#ap-n-err',m);el.hidden=false;el.textContent=e.message}
    };
  }
  function wire(){
    const form=$('#ap-form',root);
    const syncBooked=()=>{
      const el=$('#ap-booked',root);if(!el||!form)return;
      const db=NG.db(),date=$('#ap-date',root).value,tid=$('#ap-teacher',root).value;
      if(!date){el.textContent='';return}
      const taken=db.appointments.filter(a=>a.teacherId===tid&&a.date===date&&a.status==='confirmed')
        .map(a=>a.time).sort();
      el.textContent=taken.length?'Ngày này giảng viên đã có lịch xác nhận lúc: '+taken.join(', ')+'.'
        :'Ngày này giảng viên chưa có lịch nào được xác nhận.';
    };
    $$('[data-ap-pick]',root).forEach(b=>b.onclick=()=>{
      sel=b.dataset.apPick;
      const keep=form?{date:$('#ap-date',root).value,time:$('#ap-time',root).value,topic:$('#ap-topic',root).value}:null;
      draw();
      if(keep&&$('#ap-form',root)){$('#ap-date',root).value=keep.date;$('#ap-time',root).value=keep.time;
        $('#ap-topic',root).value=keep.topic;syncBooked()}
    });
    if(form){
      $('#ap-teacher',root).onchange=e=>{sel=e.target.value;
        $$('[data-ap-teacher-card]',root).forEach(c=>c.classList.toggle('ap-selected',c.dataset.apTeacherCard===sel));
        syncBooked()};
      $('#ap-date',root).onchange=syncBooked;
      form.onsubmit=e=>{
        e.preventDefault();
        $$('.field',form).forEach(f=>f.classList.remove('invalid'));
        const errBox=$('#ap-form-err',root);errBox.hidden=true;
        const v={teacherId:$('#ap-teacher',root).value,date:$('#ap-date',root).value,
          time:$('#ap-time',root).value,topic:$('#ap-topic',root).value};
        /* Lỗi từng trường trước, lỗi nghiệp vụ (trùng lịch…) ở hộp chung. */
        let bad=false;
        const mark=(k,msg)=>{const f=$(`[data-ap-field="${k}"]`,form);if(!f)return;
          f.classList.add('invalid');$('.err',f).textContent=msg;bad=true};
        if(!v.date)mark('date','Vui lòng chọn ngày hẹn.');
        else{try{AP.validateWhen(v.date,v.time)}catch(x){mark('date',x.message)}}
        if(String(v.topic).trim().length<5)mark('topic','Hãy mô tả nội dung trao đổi (ít nhất 5 ký tự).');
        if(bad)return;
        const btn=$('#ap-submit',root);btn.disabled=true;
        try{AP.create(v);toast('Đã gửi yêu cầu hẹn — chờ giảng viên xác nhận','success');draw()}
        catch(x){btn.disabled=false;errBox.hidden=false;errBox.textContent=x.message}
      };
    }
    $$('[data-ap-act]',root).forEach(b=>b.onclick=()=>{
      const db=NG.db(),a=db.appointments.find(x=>x.id===b.dataset.apId);
      if(!a){toast('Lịch hẹn này không còn tồn tại','error');draw();return}
      const act=b.dataset.apAct,when=AP.fmtWhen(a.date,a.time);
      if(act==='confirm')run(a.id,'confirm',{},'Đã xác nhận lịch hẹn '+when);
      else if(act==='acceptProposal')run(a.id,'acceptProposal',{},'Đã đồng ý — lịch được xác nhận ở giờ mới');
      else if(act==='declineProposal')openConfirm('Chưa đồng ý giờ đề xuất?',
        'Yêu cầu gốc '+when+' sẽ quay lại trạng thái chờ giảng viên xem lại.',
        ()=>run(a.id,'declineProposal',{},'Đã báo giảng viên là bạn chưa đồng ý giờ đề xuất'),'Chưa đồng ý');
      else if(act==='propose')proposeModal(a);
      else if(act==='reject')noteModal(a,'reject','Từ chối yêu cầu hẹn','Lý do gửi sinh viên (không bắt buộc)',
        'Yêu cầu '+when+' sẽ bị từ chối và sinh viên nhận thông báo.','Từ chối yêu cầu');
      else if(act==='cancel')noteModal(a,'cancel','Hủy lịch hẹn','Lý do (không bắt buộc)',
        'Lịch '+when+' sẽ bị hủy và phía còn lại nhận thông báo.','Hủy lịch');
      else if(act==='complete')openConfirm('Đánh dấu đã hoàn thành?',
        'Buổi hẹn '+when+' sẽ chuyển sang Đã hoàn thành và sinh viên nhận thông báo.',
        ()=>run(a.id,'complete',{},'Đã đánh dấu buổi hẹn hoàn thành'),'Hoàn thành');
    });
  }
  wire();
};

AP.view=async(_,s)=>{
  AP.checkReminders();
  /* Router cũ đã hiện skeleton (loading) và bắt lỗi view thành thẻ lỗi
     có nút Thử lại; ở đây chỉ dựng nội dung thật từ DB cục bộ. */
  return `<div id="ap-root">${AP.html(s,s.role==='student'?AP.defaultTeacher(s):null)}</div>`;
};
NG.registerRoute('appointments',{roles:['student'],label:'Hẹn giảng viên',icon:'calendar',
  title:'Hẹn giảng viên',after:'calendar',view:AP.view,bind:async(_,s)=>AP.bind(s)});
NG.registerRoute('tappointments',{roles:['teacher'],label:'Lịch hẹn',icon:'calendar',
  title:'Lịch hẹn',after:'tcalendar',view:AP.view,bind:async(_,s)=>AP.bind(s)});
NG.registerRoute('aappointments',{roles:['admin'],label:'Lịch hẹn',icon:'calendar',
  title:'Lịch hẹn giảng viên',after:'acalendar',view:AP.view,bind:async(_,s)=>AP.bind(s)});
