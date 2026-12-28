'use strict';
/* =====================================================================
   NetWiz v5 — Giai đoạn 3: Thông báo & Lịch học
   Nạp sau exams-ui.js.
   Thông báo:
     - Thủ công, lưu trong `announcements` (mở rộng classId/audience/authorId):
       giảng viên gửi cho lớp mình, admin gửi toàn hệ thống / theo vai trò / theo lớp.
     - Tự sinh từ dữ liệu thật (bài tập mới, hạn nộp, điểm, đề thi, điểm danh,
       lịch sắp diễn ra) — không lưu bản sao nên không thể lệch với dữ liệu gốc.
     - Trạng thái đã đọc lưu theo người dùng trong ustate[uid].nread.
   Lịch: gộp bài tập, đề thi, điểm danh, thông báo có ngày và sự kiện do
   giảng viên/admin tạo (`events`). Mọi dữ liệu nằm ở LocalStorage — bản demo.
   ===================================================================== */
const NT={},EV={},CAL={};
Object.assign(ANN_LABEL,{urgent:'Khẩn'});
const NT_CAT={
  system:{label:'Hệ thống',badge:'badge-violet',icon:'shield',tone:'violet'},
  class:{label:'Lớp học',badge:'badge-blue',icon:'grad',tone:'blue'},
  assignment:{label:'Bài tập',badge:'badge-amber',icon:'file',tone:'amber'},
  exam:{label:'Kiểm tra',badge:'badge-red',icon:'quiz',tone:'red'},
  grade:{label:'Điểm số',badge:'badge-green',icon:'award',tone:'green'},
  attendance:{label:'Điểm danh',badge:'badge-cyan',icon:'check',tone:'cyan'},
  schedule:{label:'Lịch',badge:'badge-gray',icon:'calendar',tone:'blue'}
};
const EV_KIND={schedule:'Lịch học',lab:'Thực hành',exam:'Kiểm tra',other:'Khác'};
const KIND_LABEL={deadline:'Hạn nộp',exam:'Kiểm tra',schedule:'Lịch học',lab:'Thực hành',attend:'Điểm danh',notice:'Thông báo',other:'Khác',urgent:'Khẩn'};
const kindCss=k=>({urgent:'notice',other:'notice'}[k]||k);
const ntRole=u=>u&&u.role;
const ntUser=s=>byId(dbRead().users,s.id);

/* ---------------- Phạm vi hiển thị ---------------- */
function annVisible(db,u,a){
  if(!u)return false;
  if(u.role==='admin'||a.authorId===u.id)return true;
  if(a.classId){
    if(u.role==='student')return u.classId===a.classId;
    const c=byId(db.classes,a.classId);return u.role==='teacher'&&!!c&&c.teacherId===u.id;
  }
  const aud=a.audience||'all';return aud==='all'||aud===u.role;
}
NT.recipients=function(db,a){
  if(a.classId)return db.users.filter(x=>x.role==='student'&&x.status==='active'&&x.classId===a.classId);
  const aud=a.audience||'all';
  return db.users.filter(x=>x.status==='active'&&x.role!=='admin'&&(aud==='all'||x.role===aud));
};
NT.sentBy=(db,s)=>(db.announcements||[]).filter(a=>s.role==='admin'||a.authorId===s.id||(!a.authorId&&s.role==='teacher'&&(byId(db.classes,a.classId)||{}).teacherId===s.id));
const eventVisible=(db,u,e)=>{
  if(!u)return false;if(u.role==='admin')return true;
  if(!e.classId)return true;
  if(u.role==='student')return u.classId===e.classId;
  const c=byId(db.classes,e.classId);return !!c&&c.teacherId===u.id;
};

/* ---------------- Gửi / sửa / xóa thông báo ---------------- */
function parseTarget(db,s,target){
  const t=String(target||'');
  if(t.startsWith('class:')){
    const c=byId(db.classes,t.slice(6));
    if(!c)fail('Lớp được chọn không tồn tại.');
    if(s.role==='teacher'&&c.teacherId!==s.id)fail('Bạn chỉ được gửi thông báo cho lớp mình chủ nhiệm.');
    return {classId:c.id,audience:'student'};
  }
  if(s.role!=='admin')fail('Chỉ Admin mới gửi được thông báo toàn hệ thống.');
  if(!['all','student','teacher'].includes(t))fail('Đối tượng nhận không hợp lệ.');
  return {classId:'',audience:t};
}
function ntValidate(db,s,v){
  const title=String(v.title||'').trim(),body=String(v.body||'').trim();
  if(title.length<3)fail('Tiêu đề cần ít nhất 3 ký tự.');
  if(title.length>120)fail('Tiêu đề tối đa 120 ký tự.');
  if(body.length<3)fail('Nội dung cần ít nhất 3 ký tự.');
  if(body.length>1000)fail('Nội dung tối đa 1000 ký tự.');
  if(!['notice','exam','schedule','urgent'].includes(v.type))fail('Loại thông báo không hợp lệ.');
  const date=v.date?Number(v.date):null;
  if(v.date&&(isNaN(date)||date<=0))fail('Ngày diễn ra không hợp lệ.');
  return {title,body,type:v.type,date,...parseTarget(db,s,v.target)};
}
NT.save=async function(v,id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const f=ntValidate(db,s,v);
  if(id){
    const a=byId(db.announcements,id);if(!a)fail('Thông báo không tồn tại.');
    if(s.role!=='admin'&&a.authorId!==s.id)fail('Bạn chỉ được sửa thông báo do mình gửi.');
    Object.assign(a,f,{updatedAt:Date.now()});mockApi._save(db);CW.log('Sửa thông báo',f.title,f.classId);return a;
  }
  const a={id:uid(),...f,author:s.name,authorId:s.id,createdAt:Date.now()};
  db.announcements.push(a);mockApi._save(db);CW.log('Gửi thông báo',`${f.title} → ${f.classId?'lớp '+(byId(db.classes,f.classId)||{}).name:'hệ thống ('+f.audience+')'}`,f.classId);return a;
};
NT.remove=async function(id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const a=byId(db.announcements,id);if(!a)fail('Thông báo không tồn tại.');
  const owner=a.authorId?a.authorId===s.id:(byId(db.classes,a.classId)||{}).teacherId===s.id;
  if(s.role!=='admin'&&!owner)fail('Bạn chỉ được xóa thông báo do mình gửi.');
  db.announcements=db.announcements.filter(x=>x.id!==id);mockApi._save(db);CW.log('Xóa thông báo',a.title,a.classId);
};
NT.markRead=function(ids){
  const s=sess();if(!s)return;
  setU(s.id,u=>{u.nread=u.nread||{};ids.forEach(i=>{u.nread[i]=Date.now()})});
};
const ntIsRead=(u,id)=>!!((u.nread||{})[id]||(id.startsWith('ann-')&&(u.readAnn||{})[id.slice(4)]));
NT.readStats=function(db,a){
  const rec=NT.recipients(db,a);
  const n=rec.filter(r=>{const u=(db.ustate||{})[r.id]||{};return ntIsRead(u,'ann-'+a.id)}).length;
  return {total:rec.length,read:n};
};

/* ---------------- Sự kiện lịch ---------------- */
function evValidate(db,s,v){
  const title=String(v.title||'').trim();
  if(title.length<3)fail('Tên sự kiện cần ít nhất 3 ký tự.');
  if(title.length>100)fail('Tên sự kiện tối đa 100 ký tự.');
  if(!EV_KIND[v.kind])fail('Loại sự kiện không hợp lệ.');
  const start=Number(v.start);if(!start||isNaN(start))fail('Hãy chọn thời gian bắt đầu.');
  const dur=Number(v.durationMin);if(!Number.isInteger(dur)||dur<0||dur>600)fail('Thời lượng phải từ 0 đến 600 phút.');
  const location=String(v.location||'').trim();if(location.length>80)fail('Địa điểm tối đa 80 ký tự.');
  const description=String(v.description||'').trim();if(description.length>400)fail('Mô tả tối đa 400 ký tự.');
  let classId='';
  if(v.classId){
    const c=byId(db.classes,v.classId);if(!c)fail('Lớp được chọn không tồn tại.');
    if(s.role==='teacher'&&c.teacherId!==s.id)fail('Bạn chỉ được tạo sự kiện cho lớp mình chủ nhiệm.');
    classId=c.id;
  }else if(s.role!=='admin')fail('Giảng viên cần chọn một lớp của mình cho sự kiện.');
  return {title,kind:v.kind,start,durationMin:dur,location,description,classId};
}
EV.save=async function(v,id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const f=evValidate(db,s,v);
  if(id){
    const e=byId(db.events,id);if(!e)fail('Sự kiện không tồn tại.');
    if(s.role!=='admin'&&e.createdBy!==s.id)fail('Bạn chỉ được sửa sự kiện do mình tạo.');
    Object.assign(e,f,{updatedAt:Date.now()});mockApi._save(db);CW.log('Sửa sự kiện lịch',f.title,f.classId);return e;
  }
  const e={id:uid(),...f,createdBy:s.id,createdAt:Date.now()};
  db.events.push(e);mockApi._save(db);CW.log('Tạo sự kiện lịch',f.title,f.classId);return e;
};
EV.remove=async function(id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const e=byId(db.events,id);if(!e)fail('Sự kiện không tồn tại.');
  if(s.role!=='admin'&&e.createdBy!==s.id)fail('Bạn chỉ được xóa sự kiện do mình tạo.');
  db.events=db.events.filter(x=>x.id!==id);mockApi._save(db);CW.log('Xóa sự kiện lịch',e.title,e.classId);
};

/* ---------------- Gộp sự kiện lịch (dữ liệu thật) ---------------- */
CAL.events=function(db,u){
  const ev=[];if(!u)return ev;
  const myClasses=u.role==='admin'?db.classes.map(c=>c.id):u.role==='teacher'?db.classes.filter(c=>c.teacherId===u.id).map(c=>c.id):[u.classId].filter(Boolean);
  const inClass=cid=>u.role==='admin'||myClasses.includes(cid);
  const cname=id=>(byId(db.classes,id)||{}).name||'';
  // Hạn nộp bài tập
  const assigns=u.role==='student'?CW.visible(db,u.id):db.assignments.filter(a=>u.role==='admin'||a.teacherId===u.id||inClass(a.classId));
  assigns.forEach(a=>ev.push({id:'as-'+a.id,ts:a.deadline,title:a.title,kind:'deadline',sub:'Hạn nộp bài tập',classId:a.classId||'',link:u.role==='student'?'quiz':'tassignments',done:u.role==='student'&&(db.submissions||[]).some(x=>x.userId===u.id&&x.type==='assignment'&&x.refId===a.id)}));
  // Đề thi
  (db.exams||[]).filter(e=>e.status==='published'&&inClass(e.classId)).forEach(e=>{
    const link=u.role==='student'?'exams/'+e.id:u.role==='teacher'?'texams/'+e.id:'aexams';
    const done=u.role==='student'&&(db.examAttempts||[]).some(a=>a.examId===e.id&&a.userId===u.id&&a.status==='submitted');
    ev.push({id:'exo-'+e.id,ts:e.openAt,title:e.title,kind:'exam',sub:`Mở bài kiểm tra · ${e.durationMin} phút`,classId:e.classId,link,done});
    ev.push({id:'exc-'+e.id,ts:e.closeAt,title:e.title,kind:'exam',sub:'Đóng bài kiểm tra',classId:e.classId,link,done});
  });
  // Điểm danh
  (db.attendance||[]).filter(a=>inClass(a.classId)).forEach(a=>{
    const rec=u.role==='student'?(db.attendanceRecords||[]).find(r=>r.sessionId===a.id&&r.userId===u.id):null;
    ev.push({id:'at-'+a.id,ts:a.date,title:a.title,kind:'attend',sub:'Buổi học có điểm danh'+(rec?' · '+AT_STATUS[rec.status].label:''),classId:a.classId,link:u.role==='student'?'attend':u.role==='teacher'?'tattend/'+a.id:'aattend',done:!!rec&&u.role==='student'});
  });
  // Sự kiện do GV/Admin tạo
  (db.events||[]).filter(e=>eventVisible(db,u,e)).forEach(e=>ev.push({id:'ev-'+e.id,ts:e.start,end:e.durationMin?e.start+e.durationMin*60000:0,title:e.title,kind:e.kind,sub:EV_KIND[e.kind]+(e.location?' · '+e.location:''),body:e.description,classId:e.classId,stored:true,editable:u.role==='admin'||e.createdBy===u.id,raw:e}));
  // Thông báo có ngày diễn ra
  (db.announcements||[]).filter(a=>a.date&&annVisible(db,u,a)).forEach(a=>ev.push({id:'an-'+a.id,ts:a.date,title:a.title,kind:a.type==='urgent'?'urgent':(a.type||'notice'),sub:ANN_LABEL[a.type]||'Thông báo',body:a.body,classId:a.classId||'',link:'notices'}));
  ev.forEach(e=>{e.className=e.classId?cname(e.classId):'Toàn hệ thống'});
  return ev.sort((x,y)=>x.ts-y.ts);
};
calEvents=function(db,uid){return CAL.events(db,byId(db.users,uid))};

/* ---------------- Dòng thông báo (feed) ---------------- */
NT.feed=function(db,uid){
  const u=byId(db.users,uid);if(!u)return [];
  const st=(db.ustate||{})[uid]||{};const now=Date.now();const out=[];
  const add=(id,cat,title,sub,ts,link,extra={})=>out.push({id,cat,title,sub,ts,link,read:ntIsRead(st,id),...NT_CAT[cat],catLabel:NT_CAT[cat].label,...extra});
  // Thông báo thủ công
  (db.announcements||[]).filter(a=>a.authorId!==uid&&annVisible(db,u,a)&&now-a.createdAt<30*DAY).forEach(a=>{
    const cat=a.classId?'class':'system';
    add('ann-'+a.id,cat,a.title,`${a.classId?'Lớp '+((byId(db.classes,a.classId)||{}).name||''):'Toàn hệ thống'} · ${a.author||'—'} · ${ago(a.createdAt)}`,a.createdAt,'notices',{body:a.body,type:a.type,ann:a.id});
  });
  if(u.role==='student'){
    CW.visible(db,uid).forEach(a=>{
      const sent=(db.submissions||[]).some(x=>x.userId===uid&&x.type==='assignment'&&x.refId===a.id);
      if(a.classId&&now-(a.createdAt||0)<14*DAY)add('asn-'+a.id,'assignment','Bài tập mới: '+a.title,'Hạn nộp '+fmtDateTime(a.deadline),a.createdAt||now,'quiz');
      if(!sent&&a.deadline>now&&a.deadline-now<=2*DAY)add('dl-'+a.id,'assignment','Sắp hết hạn: '+a.title,'Hạn nộp '+fmtDateTime(a.deadline),a.deadline-2*DAY,'quiz',{tone:'amber'});
    });
    (db.submissions||[]).filter(x=>x.userId===uid&&x.type==='assignment'&&x.status==='graded'&&x.score!=null).forEach(x=>{
      const t=x.gradedAt||x.createdAt;if(now-t>30*DAY)return;
      const a=byId(db.assignments,x.refId);
      add('gr-'+x.id+'-'+t,'grade','Đã chấm điểm: '+(a?a.title:'bài tập'),`Điểm ${x.score}/10${x.gradedByName?' · '+x.gradedByName:''}`,t,'quiz');
    });
    (db.exams||[]).filter(e=>e.status==='published'&&e.classId===u.classId&&now<e.closeAt).forEach(e=>{
      const mine=(db.examAttempts||[]).filter(a=>a.examId===e.id&&a.userId===uid);
      if(mine.length>=e.maxAttempts&&!mine.some(a=>a.status==='in_progress'))return;
      if(now-e.createdAt<14*DAY||e.openAt-now<7*DAY)add('ex-'+e.id,'exam','Bài kiểm tra: '+e.title,(now<e.openAt?'Mở lúc '+fmtDateTime(e.openAt):'Đóng lúc '+fmtDateTime(e.closeAt))+` · ${e.durationMin} phút`,now<e.openAt?e.createdAt:e.openAt,'exams/'+e.id);
    });
    (db.examAttempts||[]).filter(a=>a.userId===uid&&a.status==='submitted'&&a.score!=null&&now-a.submittedAt<14*DAY).forEach(a=>{
      const e=byId(db.exams,a.examId);if(!e||!AX.vis(e).score)return;
      add('exr-'+a.id,'grade','Kết quả: '+e.title,`Điểm ${a.score} (${a.correct}/${a.total} câu đúng)`,a.submittedAt,'exams/'+e.id);
    });
    (db.attendance||[]).filter(a=>a.classId===u.classId&&a.status==='open'&&!(db.attendanceRecords||[]).some(r=>r.sessionId===a.id&&r.userId===uid))
      .forEach(a=>add('atn-'+a.id+'-'+a.openedAt,'attendance','Đang mở điểm danh: '+a.title,'Nhập mã do giảng viên cung cấp',a.openedAt,'attend'));
    (db.rooms||[]).filter(r=>r.status==='lobby'&&(!r.classId||r.classId===u.classId)&&now-r.createdAt<6*3600e3&&false).forEach(()=>{});
  }
  if(u.role==='teacher'){
    const mine=db.assignments.filter(a=>a.teacherId===uid);
    mine.forEach(a=>{
      const pend=(db.submissions||[]).filter(x=>x.type==='assignment'&&x.refId===a.id&&x.status==='pending');
      if(pend.length)add('pend-'+a.id+'-'+pend.length,'assignment','Cần chấm: '+a.title,`${pend.length} bài nộp đang chờ chấm`,Math.max(...pend.map(x=>x.createdAt||0)),'tsubs');
    });
    (db.exams||[]).filter(e=>e.teacherId===uid&&e.status==='published'&&e.closeAt<now&&now-e.closeAt<7*DAY).forEach(e=>{
      const n=db.examAttempts.filter(a=>a.examId===e.id&&a.status==='submitted').length;
      add('exe-'+e.id,'exam','Đề đã đóng: '+e.title,`${n} bài nộp — xem thống kê kết quả`,e.closeAt,'texams/'+e.id);
    });
  }
  // Lịch sắp diễn ra trong 24 giờ (sự kiện lớp / kiểm tra / buổi học) hoặc đã bật nhắc
  CAL.events(db,u).forEach(e=>{
    if(e.ts<=now||e.ts-now>DAY||e.kind==='deadline')return;
    const remind=!!(st.reminders&&st.reminders[e.id]);
    if(e.kind==='notice'||e.kind==='urgent')return;
    if(u.role!=='student'&&!['schedule','lab','exam','other'].includes(e.kind))return;
    if(e.id.startsWith('an-'))return;
    add('soon-'+e.id,'schedule',(remind?'Nhắc lịch: ':'Sắp diễn ra: ')+e.title,`${e.sub} · ${fmtDateTime(e.ts)}`,e.ts-DAY,'calendar'.replace('calendar',u.role==='student'?'calendar':u.role==='teacher'?'tcalendar':'acalendar'));
  });
  if(u.role==='student')CAL.events(db,u).forEach(e=>{if(e.kind==='deadline'&&st.reminders&&st.reminders[e.id]&&e.ts>now&&e.ts-now<=DAY&&!out.some(o=>o.id==='dl-'+e.id.slice(3)))add('soon-'+e.id,'schedule','Nhắc lịch: '+e.title,`${e.sub} · ${fmtDateTime(e.ts)}`,e.ts-DAY,'calendar')});
  return out.sort((a,b)=>b.ts-a.ts);
};
NT.unread=(db,uid)=>NT.feed(db,uid).filter(n=>!n.read);

/* Chuông cho mọi vai trò */
updateBell=function(){
  const s=getSession();const wrap=$('#bell-wrap');if(!wrap)return;
  if(!s){wrap.style.display='none';return}
  wrap.style.display='';
  const n=NT.unread(dbRead(),s.id).length,d=$('#bell-dot');d.textContent=n>9?'9+':n;d.classList.toggle('show',n>0);
};
function ntItemHtml(n,i,{body=false}={}){
  return `<div class="notif ${n.read?'':'unread'}" data-i="${i}" tabindex="0" role="button"><div class="stat-ico" style="background:var(--${n.tone}-bg);color:var(--${n.tone})">${icon(n.icon)}</div><div class="grow"><div class="flex" style="gap:6px;flex-wrap:wrap"><b>${esc(n.title)}</b>${n.type==='urgent'?'<span class="badge badge-red">Khẩn</span>':''}</div><div class="small text-muted">${esc(n.sub)}</div>${body&&n.body?`<p class="small" style="margin-top:6px">${esc(n.body)}</p>`:''}</div><span class="badge ${n.badge}">${esc(n.catLabel)}</span>${n.read?'':'<span class="nt-dot" aria-label="Chưa đọc"></span>'}</div>`;
}
openBell=function(){
  const s=getSession();if(!s)return;
  const list=NT.feed(dbRead(),s.id).sort((a,b)=>(a.read-b.read)||(b.ts-a.ts)).slice(0,12);
  const m=openModal(`<div class="modal-head"><h3>${icon('bell')} Thông báo</h3><button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div>
  <div class="modal-body">${list.length?list.map((n,i)=>ntItemHtml(n,i)).join(''):emptyHtml('Chưa có thông báo','Khi có thông báo mới, chúng sẽ hiện ở đây.')}</div>
  <div class="modal-foot"><a class="btn btn-ghost" href="#/notices" data-close>Xem tất cả</a>${list.some(n=>!n.read)?'<button class="btn btn-primary" id="bell-readall">'+icon('check')+' Đánh dấu đã đọc</button>':''}</div>`);
  $$('.notif',m).forEach(el=>{const go=()=>{const n=list[+el.dataset.i];NT.markRead([n.id]);closeModal();updateBell();nav(n.link)};el.onclick=go;el.onkeydown=e=>{if(e.key==='Enter')go()}});
  const ra=$('#bell-readall',m);if(ra)ra.onclick=()=>{NT.markRead(list.map(n=>n.id));closeModal();updateBell();toast('Đã đánh dấu đã đọc','success')};
};
getNotifs=function(uid){return NT.unread(dbRead(),uid).map(n=>({id:n.id,icon:n.icon,tone:n.tone,title:n.title,sub:n.sub,go:n.link}))};

/* ---------------- Trung tâm thông báo ---------------- */
let ntState={cat:'all',unread:false,tab:'inbox'};
NT.openForm=function(s,a){
  const db=dbRead();
  const classes=s.role==='admin'?db.classes:db.classes.filter(c=>c.teacherId===s.id);
  if(!classes.length&&s.role!=='admin'){toast('Bạn cần có lớp học trước khi gửi thông báo.','error');return}
  const cur=a?(a.classId?'class:'+a.classId:(a.audience||'all')):(classes[0]?'class:'+classes[0].id:'all');
  const targets=[...(s.role==='admin'?[['all','Toàn hệ thống (sinh viên và giảng viên)'],['student','Toàn hệ thống: chỉ sinh viên'],['teacher','Toàn hệ thống: chỉ giảng viên']]:[]),...classes.map(c=>['class:'+c.id,'Lớp '+c.name])];
  const m=openModal(`<div class="modal-head"><h3>${a?'Sửa thông báo':'Gửi thông báo'}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body">
   <div class="field"><label>Gửi đến</label><select id="nt-target">${targets.map(([v,l])=>`<option value="${esc(v)}" ${v===cur?'selected':''}>${esc(l)}</option>`).join('')}</select></div>
   <div class="grid grid-2"><div class="field"><label>Loại</label><select id="nt-type">${['notice','exam','schedule','urgent'].map(k=>`<option value="${k}" ${(a?a.type:'notice')===k?'selected':''}>${ANN_LABEL[k]}</option>`).join('')}</select></div>
   <div class="field"><label>Ngày diễn ra (tùy chọn)</label><input type="date" id="nt-date" value="${a&&a.date?isoDay(a.date):''}"></div></div>
   <div class="field"><label>Tiêu đề <span style="color:var(--red)">*</span></label><input id="nt-title" maxlength="120" value="${esc(a?a.title:'')}"></div>
   <div class="field"><label>Nội dung <span style="color:var(--red)">*</span></label><textarea id="nt-body" rows="4" maxlength="1000">${esc(a?a.body:'')}</textarea></div>
   <p class="small text-muted">Có ngày diễn ra thì sự kiện sẽ hiện trên lịch của người nhận.</p>
   <div class="err" id="nt-err" style="color:var(--red);font-weight:600;font-size:13px"></div></div>
   <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="nt-save">${icon('send')} ${a?'Lưu':'Gửi'}</button></div>`);
  $('#nt-save',m).onclick=async()=>{
    const btn=$('#nt-save',m);btn.disabled=true;$('#nt-err',m).textContent='';
    try{
      const d=$('#nt-date',m).value;
      await NT.save({target:$('#nt-target',m).value,type:$('#nt-type',m).value,date:d?fromIso(d):null,title:$('#nt-title',m).value,body:$('#nt-body',m).value},a&&a.id);
      closeModal();toast(a?'Đã cập nhật thông báo':'Đã gửi thông báo','success');render();
    }catch(e){btn.disabled=false;$('#nt-err',m).textContent=e.message}
  };
};
VIEWS.notices=async(_,s)=>{
  await mockApi.delay(120);
  const db=dbRead();const feed=NT.feed(db,s.id);
  const canSend=s.role!=='student';
  const unread=feed.filter(n=>!n.read).length;
  const cats=['all',...Object.keys(NT_CAT)];
  const shown=feed.filter(n=>(ntState.cat==='all'||n.cat===ntState.cat)&&(!ntState.unread||!n.read));
  const head=`<div class="page-head"><div><h2>Thông báo</h2><p>${unread?`${unread} thông báo chưa đọc`:'Bạn đã đọc hết thông báo'}</p></div><div class="head-actions">${canSend?`<button class="btn btn-primary" id="nt-new">${icon('send')} Gửi thông báo</button>`:''}<button class="btn btn-ghost" id="nt-readall" ${unread?'':'disabled'}>${icon('check')} Đánh dấu đã đọc tất cả</button></div></div>`;
  const tabs=canSend?`<div class="tabs"><button class="tab ${ntState.tab==='inbox'?'active':''}" data-tab="inbox">Hộp thư (${feed.length})</button><button class="tab ${ntState.tab==='sent'?'active':''}" data-tab="sent">Đã gửi (${NT.sentBy(db,s).length})</button></div>`:'';
  if(canSend&&ntState.tab==='sent'){
    const sent=NT.sentBy(db,s).sort((a,b)=>b.createdAt-a.createdAt);
    return head+tabs+(sent.length?`<div class="card" style="padding:0"><div class="table-wrap" style="border:none"><table><thead><tr><th>Thông báo</th><th>Gửi đến</th><th>Loại</th><th>Đã đọc</th><th>Gửi lúc</th><th></th></tr></thead><tbody>${sent.map(a=>{const rs=NT.readStats(db,a);return `<tr><td><b>${esc(a.title)}</b><div class="small text-muted" style="max-width:340px">${esc(a.body.slice(0,90))}${a.body.length>90?'…':''}</div>${a.date?`<div class="small">📅 ${fmtDate(a.date)}</div>`:''}</td><td>${a.classId?classBadge(a.classId):`<span class="badge badge-violet">Hệ thống · ${({all:'tất cả',student:'sinh viên',teacher:'giảng viên'})[a.audience||'all']}</span>`}</td><td><span class="badge ${a.type==='urgent'?'badge-red':'badge-gray'}">${ANN_LABEL[a.type]||'Thông báo'}</span></td><td>${rs.total?rateBar(Math.round(rs.read/rs.total*100)):'—'}<div class="small text-muted">${rs.read}/${rs.total}</div></td><td class="small">${fmtDateTime(a.createdAt)}</td><td style="white-space:nowrap"><button class="btn btn-soft btn-sm btn-icon" data-ae="${a.id}" title="Sửa">${icon('edit')}</button> <button class="btn btn-danger btn-sm btn-icon" data-ad="${a.id}" title="Xóa">${icon('trash')}</button></td></tr>`}).join('')}</tbody></table></div></div>`:`<div class="card">${emptyHtml('Bạn chưa gửi thông báo nào','Bấm "Gửi thông báo" để thông báo cho lớp.')}</div>`);
  }
  return head+tabs+`<div class="chips mb">${cats.map(c=>`<button class="chip ${ntState.cat===c?'on':''}" data-cat="${c}">${c==='all'?'Tất cả':NT_CAT[c].label}</button>`).join('')}<label class="check" style="margin-left:auto"><input type="checkbox" id="nt-unread" ${ntState.unread?'checked':''}> Chỉ chưa đọc</label></div>
  <div class="card">${shown.length?shown.map((n,i)=>ntItemHtml(n,i,{body:true})).join(''):emptyHtml(feed.length?'Không có thông báo khớp bộ lọc':'Chưa có thông báo','Thông báo từ giảng viên, hệ thống và các hoạt động học tập sẽ hiện ở đây.')}</div>`;
};
BINDS.notices=async(_,s)=>{
  const feed=NT.feed(dbRead(),s.id);
  const shown=feed.filter(n=>(ntState.cat==='all'||n.cat===ntState.cat)&&(!ntState.unread||!n.read));
  $$('.chip').forEach(c=>c.onclick=()=>{ntState.cat=c.dataset.cat;render()});
  const un=$('#nt-unread');if(un)un.onchange=()=>{ntState.unread=un.checked;render()};
  $$('.tab').forEach(t=>t.onclick=()=>{ntState.tab=t.dataset.tab;render()});
  $('#nt-readall').onclick=()=>{NT.markRead(feed.filter(n=>!n.read).map(n=>n.id));toast('Đã đánh dấu đã đọc','success');render()};
  const nn=$('#nt-new');if(nn)nn.onclick=()=>NT.openForm(s,null);
  $$('.notif').forEach(el=>{const go=()=>{const n=shown[+el.dataset.i];NT.markRead([n.id]);if(n.link==='notices'){render()}else nav(n.link)};el.onclick=go;el.onkeydown=e=>{if(e.key==='Enter')go()}});
  const sent=NT.sentBy(dbRead(),s);
  $$('[data-ae]').forEach(b=>b.onclick=()=>NT.openForm(s,byId(sent,b.dataset.ae)));
  $$('[data-ad]').forEach(b=>b.onclick=()=>openConfirm('Xóa thông báo?','Thông báo sẽ biến mất khỏi hộp thư của người nhận.',async()=>{await NT.remove(b.dataset.ad);toast('Đã xóa thông báo','info');render()}));
};
/* Khu vực thông báo nổi bật trên dashboard */
NT.highlight=function(s){
  const db=dbRead();const list=NT.feed(db,s.id).filter(n=>!n.read).slice(0,3);
  if(!list.length)return '';
  return `<div class="card mb nt-hl"><div class="card-title">${icon('bell')} Thông báo mới <a class="small" href="#/notices" style="margin-left:auto">Xem tất cả →</a></div>${list.map(n=>`<a class="notif" href="#/${n.link}" style="text-decoration:none;color:inherit"><div class="stat-ico" style="background:var(--${n.tone}-bg);color:var(--${n.tone})">${icon(n.icon)}</div><div class="grow"><b>${esc(n.title)}</b><div class="small text-muted">${esc(n.sub)}</div></div><span class="badge ${n.badge}">${esc(n.catLabel)}</span></a>`).join('')}</div>`;
};
function insertAfterHead(html,card){
  const i=html.indexOf('class="page-head"');if(i<0)return card+html;
  let start=html.lastIndexOf('<div',i),depth=0,re=/<\/?div\b/g,m;re.lastIndex=start;
  while((m=re.exec(html))){depth+=m[0]==='<div'?1:-1;if(depth===0){const end=html.indexOf('>',m.index)+1;return html.slice(0,end)+card+html.slice(end)}}
  return card+html;
}
['dashboard','tdashboard','aoverview'].forEach(name=>{
  const base=VIEWS[name];if(!base)return;
  VIEWS[name]=async(p,s)=>insertAfterHead(await base(p,s),NT.highlight(s));
});
/* Tìm kiếm toàn trang: chỉ gợi ý thông báo mà người dùng được xem */
const _ntSearch=searchIndex;
searchIndex=function(role){
  const items=_ntSearch(role).filter(i=>i.kind!=='Thông báo');
  const s=getSession();if(!s)return items;
  const db=dbRead(),u=byId(db.users,s.id);
  (db.announcements||[]).filter(a=>annVisible(db,u,a)).forEach(a=>{const t=a.title+' '+a.body;items.push({kind:'Thông báo',title:a.title,sub:a.body.slice(0,90),text:t,go:()=>nav('notices'),n:normS(t),nt:normS(a.title)})});
  return items;
};

/* ---------------- Lịch (tháng / tuần / ngày) ---------------- */
let calState={mode:'month',cur:new Date(),sel:dayKey(),cls:'all'};
const startOfWeek=d=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-((x.getDay()+6)%7));return x};
const evTime=e=>new Date(e.ts).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
function calShell(s,{title,sub,create}){
  return `<div class="page-head"><div><h2>${title}</h2><p>${sub}</p></div><div class="head-actions">${create?`<button class="btn btn-primary" id="ev-add">${icon('plus')} Thêm sự kiện</button>`:''}</div></div><div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)" id="cal-layout"><div id="cal-main"></div><div id="cal-side"></div></div>`;
}
function eventForm(s,db,e){
  const classes=s.role==='admin'?db.classes:db.classes.filter(c=>c.teacherId===s.id);
  const v=e||{kind:'schedule',classId:classes[0]?classes[0].id:'',start:new Date().setMinutes(0,0,0)+3600e3,durationMin:60,location:'',description:'',title:''};
  const m=openModal(`<div class="modal-head"><h3>${e?'Sửa sự kiện':'Thêm sự kiện lịch'}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body">
   <div class="field"><label>Tên sự kiện <span style="color:var(--red)">*</span></label><input id="ev-title" maxlength="100" value="${esc(v.title)}"></div>
   <div class="grid grid-2"><div class="field"><label>Loại</label><select id="ev-kind">${Object.entries(EV_KIND).map(([k,l])=>`<option value="${k}" ${v.kind===k?'selected':''}>${l}</option>`).join('')}</select></div>
   <div class="field"><label>Áp dụng cho</label><select id="ev-class">${s.role==='admin'?`<option value="" ${!v.classId?'selected':''}>Toàn hệ thống</option>`:''}${classes.map(c=>`<option value="${c.id}" ${v.classId===c.id?'selected':''}>Lớp ${esc(c.name)}</option>`).join('')}</select></div>
   <div class="field"><label>Bắt đầu</label><input type="datetime-local" id="ev-start" value="${toLocalInput(v.start)}"></div><div class="field"><label>Thời lượng (phút)</label><input type="number" id="ev-dur" min="0" max="600" value="${v.durationMin}"></div></div>
   <div class="field"><label>Địa điểm</label><input id="ev-loc" maxlength="80" value="${esc(v.location)}" placeholder="VD: P.302 · Nhà B"></div>
   <div class="field"><label>Mô tả</label><textarea id="ev-desc" rows="3" maxlength="400">${esc(v.description)}</textarea></div>
   <div class="err" id="ev-err" style="color:var(--red);font-weight:600;font-size:13px"></div></div>
   <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="ev-save">${icon('check')} Lưu</button></div>`);
  $('#ev-save',m).onclick=async()=>{
    const btn=$('#ev-save',m);btn.disabled=true;$('#ev-err',m).textContent='';
    try{await EV.save({title:$('#ev-title',m).value,kind:$('#ev-kind',m).value,classId:$('#ev-class',m).value,start:new Date($('#ev-start',m).value).getTime(),durationMin:$('#ev-dur',m).value,location:$('#ev-loc',m).value,description:$('#ev-desc',m).value},e&&e.id);closeModal();toast(e?'Đã cập nhật sự kiện':'Đã thêm sự kiện','success');render()}
    catch(err){btn.disabled=false;$('#ev-err',m).textContent=err.message}
  };
}
function calDraw(s,{create}){
  const db=dbRead(),u=byId(db.users,s.id),st=(db.ustate||{})[s.id]||{};
  let ev=CAL.events(db,u);
  const classes=u.role==='admin'?db.classes:u.role==='teacher'?db.classes.filter(c=>c.teacherId===u.id):[];
  if(calState.cls!=='all')ev=ev.filter(e=>e.classId===calState.cls||(!e.classId&&calState.cls==='sys'));
  const by={};ev.forEach(e=>{(by[dayKey(e.ts)]=by[dayKey(e.ts)]||[]).push(e)});
  const cur=calState.cur,y=cur.getFullYear(),m=cur.getMonth();
  let title,body;
  const chip=e=>`<span class="cal-ev ev-${kindCss(e.kind)} ${e.done?'ev-done':''}">${esc(e.title)}</span>`;
  if(calState.mode==='month'){
    const first=new Date(y,m,1),lead=(first.getDay()+6)%7,dim=new Date(y,m+1,0).getDate();
    const cells=[];for(let i=0;i<lead;i++)cells.push({t:new Date(y,m,1-lead+i),out:true});
    for(let d=1;d<=dim;d++)cells.push({t:new Date(y,m,d)});
    while(cells.length%7)cells.push({t:new Date(y,m+1,cells.length-lead-dim+1),out:true});
    title=cur.toLocaleDateString('vi-VN',{month:'long',year:'numeric'});
    body=`<div class="cal-grid">${['T2','T3','T4','T5','T6','T7','CN'].map(d=>`<div class="cal-dow">${d}</div>`).join('')}${cells.map(c=>{const k=dayKey(c.t.getTime()),es=by[k]||[];return `<button class="cal-day ${c.out?'out':''} ${k===dayKey()?'today':''} ${k===calState.sel?'sel':''} ${es.length?'has':''}" data-k="${k}" aria-label="${c.t.getDate()} tháng ${c.t.getMonth()+1}${es.length?', '+es.length+' sự kiện':''}"><b>${c.t.getDate()}</b>${es.slice(0,2).map(chip).join('')}${es.length>2?`<span class="small text-muted">+${es.length-2}</span>`:''}</button>`}).join('')}</div>`;
  }else if(calState.mode==='week'){
    const w0=startOfWeek(cur);const days=Array.from({length:7},(_,i)=>new Date(w0.getFullYear(),w0.getMonth(),w0.getDate()+i));
    title=`Tuần ${days[0].toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit'})} – ${days[6].toLocaleDateString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric'})}`;
    body=`<div class="cal-week">${days.map((d,i)=>{const k=dayKey(d.getTime()),es=by[k]||[];return `<div class="cal-wday ${k===dayKey()?'today':''} ${k===calState.sel?'sel':''}" data-k="${k}" tabindex="0" role="button"><div class="cal-wh"><span>${['T2','T3','T4','T5','T6','T7','CN'][i]}</span><b>${d.getDate()}</b></div>${es.length?es.map(e=>`<div class="cal-ev ev-${kindCss(e.kind)} ${e.done?'ev-done':''}" style="white-space:normal">${evTime(e)} ${esc(e.title)}</div>`).join(''):'<span class="small text-muted">—</span>'}</div>`}).join('')}</div>`;
  }else{
    const d=new Date(calState.sel+'T00:00:00');title=d.toLocaleDateString('vi-VN',{weekday:'long',day:'2-digit',month:'2-digit',year:'numeric'});body='';
  }
  const dayEv=by[calState.sel]||[];
  const evRow=e=>`<div class="dl-item" style="flex-wrap:wrap"><div class="grow"><div class="flex" style="gap:6px;flex-wrap:wrap"><span class="cal-ev ev-${kindCss(e.kind)}">${KIND_LABEL[e.kind]||'Khác'}</span><b>${esc(e.title)}</b>${e.done?'<span class="badge badge-green">Hoàn thành</span>':''}</div><span>${evTime(e)}${e.end?' – '+new Date(e.end).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'}):''} · ${esc(e.sub)}${u.role!=='student'?' · '+esc(e.className):''}</span>${e.body?`<span>${esc(e.body)}</span>`:''}</div>
    <div class="row-actions">${u.role==='student'?`<button class="btn ${st.reminders&&st.reminders[e.id]?'btn-green':'btn-soft'} btn-sm" data-rm="${e.id}">${icon('bell')} ${st.reminders&&st.reminders[e.id]?'Đã bật nhắc':'Nhắc tôi'}</button>`:''}${e.link?`<a class="btn btn-ghost btn-sm" href="#/${e.link}">Mở</a>`:''}${e.editable?`<button class="btn btn-soft btn-sm btn-icon" data-eedit="${e.raw.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-edel="${e.raw.id}" title="Xóa">${icon('trash')}</button>`:''}</div></div>`;
  $('#cal-main').innerHTML=`<div class="card"><div class="cal-head"><h3 style="text-transform:capitalize">${title}</h3><div class="flex" style="gap:6px;flex-wrap:wrap">
    <div class="tabs" style="margin:0">${[['month','Tháng'],['week','Tuần'],['day','Ngày']].map(([k,l])=>`<button class="tab ${calState.mode===k?'active':''}" data-mode="${k}">${l}</button>`).join('')}</div>
    <button class="btn btn-ghost btn-icon" id="cal-prev" aria-label="Trước">${icon('arrowL')}</button><button class="btn btn-ghost btn-sm" id="cal-today">Hôm nay</button><button class="btn btn-ghost btn-icon" id="cal-next" aria-label="Sau">${icon('arrowR')}</button></div></div>
    ${classes.length?`<div class="mb"><select class="role-select" id="cal-cls" aria-label="Lọc theo lớp"><option value="all">Mọi lớp</option>${classes.map(c=>`<option value="${c.id}" ${calState.cls===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}${u.role==='admin'?`<option value="sys" ${calState.cls==='sys'?'selected':''}>Toàn hệ thống</option>`:''}</select></div>`:''}
    ${body}
    <div class="flex mt" style="gap:8px;flex-wrap:wrap;font-size:12px">${['deadline','exam','schedule','lab','attend','notice'].map(k=>`<span class="cal-ev ev-${k}">${KIND_LABEL[k]}</span>`).join('')}</div>
    <div class="divider"></div><h4 style="margin-bottom:8px">Ngày ${calState.sel.split('-').reverse().join('/')}</h4>${dayEv.length?dayEv.map(evRow).join(''):'<p class="small text-muted">Không có sự kiện trong ngày này.</p>'}</div>`;
  const now=Date.now(),up=ev.filter(e=>e.ts>=now-3600e3&&!e.done).slice(0,6);
  const anns=(db.announcements||[]).filter(a=>annVisible(db,u,a)).sort((a,b)=>b.createdAt-a.createdAt).slice(0,5);
  $('#cal-side').innerHTML=`<div class="card mb"><div class="card-title">${icon('clock')} Sắp tới</div>${up.length?`<div class="dl-list">${up.map(e=>`<div class="dl-item"><div class="grow"><b>${esc(e.title)}</b><span>${esc(e.sub)} · ${fmtDateTime(e.ts)}</span></div>${e.kind==='deadline'?deadlineBadge(e.ts):`<span class="badge badge-gray">${Math.max(0,Math.ceil((e.ts-now)/DAY))} ngày</span>`}</div>`).join('')}</div>`:emptyHtml('Không có sự kiện sắp tới')}</div>
    <div class="card"><div class="card-title">${icon('bell')} Bảng tin <a class="small" href="#/notices" style="margin-left:auto">Tất cả →</a></div>${anns.length?anns.map(a=>`<div class="feed-item"><span class="badge ${a.type==='exam'?'badge-amber':a.type==='urgent'?'badge-red':a.type==='schedule'?'badge-cyan':'badge-violet'}">${ANN_LABEL[a.type]||'Thông báo'}</span> <span class="small text-muted">· ${esc(a.author||'—')} · ${ago(a.createdAt)}</span><h4>${esc(a.title)}</h4><p>${esc(a.body)}</p></div>`).join(''):emptyHtml('Chưa có thông báo')}</div>`;
  // sự kiện
  const move=dir=>{const c=new Date(calState.cur);if(calState.mode==='month')c.setMonth(c.getMonth()+dir,1);else if(calState.mode==='week')c.setDate(c.getDate()+7*dir);else{const d=new Date(calState.sel+'T00:00:00');d.setDate(d.getDate()+dir);calState.sel=dayKey(d.getTime());c.setTime(d.getTime())}calState.cur=c;calDraw(s,{create})};
  $('#cal-prev').onclick=()=>move(-1);$('#cal-next').onclick=()=>move(1);
  $('#cal-today').onclick=()=>{calState.cur=new Date();calState.sel=dayKey();calDraw(s,{create})};
  $$('[data-mode]').forEach(b=>b.onclick=()=>{calState.mode=b.dataset.mode;if(calState.mode==='day')calState.cur=new Date(calState.sel+'T00:00:00');calDraw(s,{create})});
  $$('.cal-day,.cal-wday').forEach(b=>{const go=()=>{calState.sel=b.dataset.k;calDraw(s,{create})};b.onclick=go;b.onkeydown=e=>{if(e.key==='Enter')go()}});
  const cs=$('#cal-cls');if(cs)cs.onchange=()=>{calState.cls=cs.value;calDraw(s,{create})};
  $$('[data-rm]').forEach(b=>b.onclick=()=>{setU(s.id,x=>{x.reminders[b.dataset.rm]=!x.reminders[b.dataset.rm]});toast(((dbRead().ustate||{})[s.id].reminders[b.dataset.rm])?'Đã bật nhắc lịch':'Đã tắt nhắc lịch','info');calDraw(s,{create});updateBell()});
  $$('[data-eedit]').forEach(b=>b.onclick=()=>eventForm(s,db,byId(db.events,b.dataset.eedit)));
  $$('[data-edel]').forEach(b=>b.onclick=()=>openConfirm('Xóa sự kiện?','Sự kiện sẽ biến mất khỏi lịch của người nhận.',async()=>{await EV.remove(b.dataset.edel);toast('Đã xóa sự kiện','info');calDraw(s,{create})}));
}
VIEWS.calendar=async(_,s)=>{await mockApi.delay(120);return calShell(s,{title:'Lịch học & bảng tin lớp',sub:'Hạn nộp bài, kiểm tra, điểm danh và sự kiện của lớp — bật nhắc nhở để không bỏ lỡ.'})};
BINDS.calendar=async(_,s)=>{calDraw(s,{create:false});updateBell()};
VIEWS.tcalendar=async(_,s)=>{await mockApi.delay(120);return calShell(s,{title:'Lịch lớp',sub:'Bài tập, kiểm tra, điểm danh của các lớp bạn phụ trách và sự kiện do bạn tạo.',create:true})};
BINDS.tcalendar=async(_,s)=>{calDraw(s,{create:true});$('#ev-add').onclick=()=>{const db=dbRead();if(!db.classes.some(c=>c.teacherId===s.id))return toast('Bạn cần có lớp học trước khi tạo sự kiện.','error');eventForm(s,db,null)}};
VIEWS.acalendar=async(_,s)=>{await mockApi.delay(120);return calShell(s,{title:'Lịch hệ thống',sub:'Toàn bộ lịch của các lớp và sự kiện toàn hệ thống. Có thể lọc theo lớp.',create:true})};
BINDS.acalendar=async(_,s)=>{calDraw(s,{create:true});$('#ev-add').onclick=()=>eventForm(s,dbRead(),null)};

/* ---------------- Dữ liệu mẫu, di trú, phân quyền ---------------- */
function ntSeed(db,now){
  db.events=db.events||[];
  (db.announcements||[]).forEach(a=>{
    if(a.classId===undefined){
      const c=db.classes[0];a.classId=c?c.id:'';a.audience='student';a.authorId=c?c.teacherId:'';
    }
  });
  const c1=db.classes[0],c2=db.classes[1];
  if(c1)db.events.push({id:'evs-1',classId:c1.id,title:'Thực hành cấu hình router',kind:'lab',start:day0(now+4*DAY)+8*3600e3,durationMin:120,location:c1.room||'',description:'Mang theo laptop đã cài Packet Tracer.',createdBy:c1.teacherId,createdAt:now-DAY});
  if(c2)db.events.push({id:'evs-2',classId:c2.id,title:'Buổi học bù: Định tuyến động',kind:'schedule',start:day0(now+5*DAY)+13*3600e3,durationMin:90,location:c2.room||'',description:'',createdBy:c2.teacherId,createdAt:now-DAY});
  const admin=(db.users||[]).find(u=>u.role==='admin');
  db.events.push({id:'evs-3',classId:'',title:'Hội thảo An toàn thông tin mạng',kind:'other',start:day0(now+9*DAY)+14*3600e3,durationMin:120,location:'Hội trường A',description:'Dành cho toàn bộ sinh viên và giảng viên.',createdBy:admin?admin.id:'',createdAt:now-2*DAY});
  db.announcements.push({id:'an-sys1',title:'Bảo trì hệ thống cuối tuần',type:'notice',date:null,body:'Hệ thống có thể gián đoạn ngắn vào tối Chủ nhật. Hãy nộp bài sớm trước hạn.',classId:'',audience:'all',author:admin?admin.name:'Quản trị viên',authorId:admin?admin.id:'',createdAt:now-6*3600e3});
}
const _ntSeedBase=seedData;
seedData=function(){const d=_ntSeedBase();ntSeed(d,Date.now());return d};
const _ntInitBase=initDb;
initDb=function(){
  _ntInitBase();
  const db=mockApi._db();let ch=false;
  if(!Array.isArray(db.events)){ntSeed(db,Date.now());ch=true}
  (db.announcements||[]).forEach(a=>{if(a.classId===undefined){a.classId='';a.audience='all';ch=true}});
  if(ch)mockApi._save(db);
};
(function installNoticeLayer(){
  const _list=mockApi.list,_get=mockApi.get,_create=mockApi.create,_update=mockApi.update,_remove=mockApi.remove;
  const scope=(col,arr)=>{
    if(col!=='announcements'&&col!=='events')return arr;
    const s=sess();if(!s)return [];const db=dbRead();const u=byId(db.users,s.id);
    return arr.filter(x=>col==='events'?eventVisible(db,u,x):annVisible(db,u,x));
  };
  const block=col=>{if(col==='announcements'||col==='events')fail('Thông báo và lịch chỉ được thay đổi qua chức năng Thông báo / Lịch.')};
  mockApi.list=async col=>scope(col,await _list.call(mockApi,col));
  mockApi.get=async(col,id)=>{const r=await _get.call(mockApi,col,id);if(!r)return null;const o=scope(col,[r]);return o.length?o[0]:null};
  mockApi.create=async(col,d)=>{block(col);return _create.call(mockApi,col,d)};
  mockApi.update=async(col,id,p)=>{block(col);return _update.call(mockApi,col,id,p)};
  mockApi.remove=async(col,id)=>{block(col);return _remove.call(mockApi,col,id)};
})();

/* Không cho xóa lớp khi còn sự kiện/thông báo riêng của lớp */
(function(){
  const _del=CW.deleteClass;
  CW.deleteClass=async function(id){
    const db=dbRead();
    const n=(db.events||[]).filter(x=>x.classId===id).length,m=(db.announcements||[]).filter(x=>x.classId===id).length;
    if(n||m)fail(`Lớp còn ${n} sự kiện lịch và ${m} thông báo. Hãy xóa các mục này trước khi xóa lớp.`);
    return _del.call(CW,id);
  };
})();

/* ---------------- Route & sidebar ---------------- */
ROUTES.notices={roles:['student','teacher','admin'],label:'Trung tâm thông báo',icon:'bell',title:'Thông báo'};
ROUTES.tcalendar={roles:['teacher'],label:'Lịch lớp',icon:'calendar',title:'Lịch lớp'};
ROUTES.acalendar={roles:['admin'],label:'Lịch hệ thống',icon:'calendar',title:'Lịch hệ thống'};
ROUTES.calendar.label='Lịch học';ROUTES.calendar.title='Lịch học & bảng tin lớp';
(function placeRoutes(){
  const keys=Object.keys(ROUTES);
  const move=(k,after)=>{keys.splice(keys.indexOf(k),1);keys.splice(keys.indexOf(after)+1,0,k)};
  move('tcalendar','texams');move('acalendar','aexams');move('notices','acalendar');
  const copy={...ROUTES};keys.forEach(k=>delete ROUTES[k]);keys.forEach(k=>{ROUTES[k]=copy[k]});
})();
