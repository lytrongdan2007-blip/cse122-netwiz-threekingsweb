'use strict';
/* =====================================================================
   NetWiz Next Generation — Giai đoạn 7: PHÂN TÍCH TIẾN BỘ (AN)
   Tiến bộ của lớp (sáng trắng xanh, giảng viên/admin) + Hành trình học
   tập cá nhân (sinh viên). Đọc dữ liệu thật có mốc thời gian sẵn có
   trong DB, cộng thêm LỚP DỮ LIỆU DEMO riêng (xem mục dưới) khi đang
   bật; không đổi điểm chính thức. Hợp đồng NG ở đầu js/nextgen-core.js.

   LỚP DỮ LIỆU DEMO (trình diễn, có nhãn rõ — yêu cầu của Lê 2026-12-23)
   - db.anDemoEvents[]: sự kiện mẫu {id,demo:true,source:'analytics-demo',
     studentId,classId,kind:'assignment'|'exam'|'check'|'attendance'|
     'lesson',t,score?,label,lessonId?,status?,sessionId?,profile}.
     CHỈ analytics đọc lớp này (cộng hiển thị vào bảng/biểu đồ/chi tiết
     kèm nhãn "Dữ liệu demo"). TUYỆT ĐỐI không ghi bản ghi giả vào
     submissions/examAttempts/lessonChecks/progress/attendance thật,
     nên điểm chính thức, XP, xếp hạng, mở khóa bài học không đổi.
   - db.anDemo{version,source,initializedAt,knownStudentIds[],
     students:{uid:'on'|'off'},profiles:{uid:'up'|'stable'|'care'}}:
     trạng thái theo từng sinh viên. Lần đầu giảng viên/admin mở Tiến
     bộ lớp (hoặc thẻ dashboard GV) mà DB chưa từng có trạng thái demo
     thì tự seed cho sinh viên đang hoạt động thuộc phạm vi lớp đang
     xem (knownStudentIds chụp toàn bộ SV lúc khởi tạo để lớp khác mở
     sau vẫn được seed; SV thêm mới sau đó chỉ có demo khi GV bấm nút
     tạo). GV/admin xóa demo của phạm vi đang xem → students[uid]='off'
     và xóa sạch sự kiện của họ: không tự tạo lại sau reload. Bấm
     "Tạo dữ liệu tiến độ demo" = thay toàn bộ bộ demo cũ của phạm vi
     đang xem bằng bộ mới (id xác định, không nhân đôi). Xóa/tạo chỉ
     tác động phạm vi lớp người dùng có quyền.
   - Lịch sử mẫu: sự kiện chấm điểm thang 10 trải ~5 tuần (phần lớn
     trong 30 ngày gần nhất, 2 mốc nền ngoài 30 ngày để bộ lọc
     7/30/Tất cả cho số liệu khác nhau), điểm danh + bài học hoàn
     thành đi kèm; xu hướng phân bổ xác định theo thứ tự sinh viên
     (seed cố định: tiến bộ/ổn định/cần quan tâm lặp lại) và được lưu
     trong profiles nên tạo lại vẫn giữ xu hướng. Sự kiện thật vẫn
     tính chung và phân biệt được: mốc demo có nhãn Demo trong chi
     tiết, tooltip biểu đồ ghi "gồm dữ liệu demo".

   NGUỒN DỮ LIỆU (mọi số trên UI đều truy được về đây)
   - Sự kiện chấm điểm (thang 10), dùng cho Điểm TB / sparkline / xu hướng:
       · submissions  type='assignment', status='graded', score != null
                      thời điểm = gradedAt || createdAt
       · examAttempts status='submitted', score != null, t = submittedAt
       · lessonChecks (module bài học) t = createdAt,
                      điểm quy thang 10 = score/total*10 (total>0)
     CỐ Ý LOẠI quiz tự luyện (submissions type='quiz'): làm lại không giới
     hạn nên không phản ánh tiến bộ và dễ "farm" điểm. Trò chơi cũng
     không vào xu hướng lớp (chỉ hiện tổng điểm ở trang cá nhân).
   - Điểm danh: attendance (buổi đã đóng, theo date) + attendanceRecords,
     tỉ lệ theo đúng AT.studentStats cũ (có mặt+muộn)/(tổng−có phép).
   - Bài học hoàn thành: progress done (createdAt), đếm bài phân biệt.
   - Cá nhân thêm: gamePlays, badgesEarned + ustate.badges, ustate.days
     (chuỗi ngày theo calcStreak cũ).
   Các collection NextGen có thể rỗng/chưa có → mọi chỗ đọc đều phòng thủ.

   CÔNG THỨC XU HƯỚNG (hiện nguyên văn trên UI, mục "Cách tính")
   Trong kỳ đã chọn (7 ngày / 30 ngày / tất cả, tính lùi từ hiện tại):
   - Điểm TB        = trung bình mọi sự kiện chấm điểm trong kỳ.
   - Điểm quá trình = trung bình riêng bài tập đã chấm trong kỳ.
   - Mỗi điểm trên sparkline = trung bình các sự kiện chấm điểm của MỘT
     ngày (múi giờ Asia/Ho_Chi_Minh); trục tung cố định 0–10, không
     phóng đại. Ngày không có sự kiện thì không có điểm.
   - Thay đổi (Δ): xếp sự kiện theo thời gian, nửa đầu = floor(n/2) sự
     kiện đầu, nửa sau = phần còn lại; Δ = TB(nửa sau) − TB(nửa đầu).
   - Phân loại: Δ ≥ +0,5 → Đang tiến bộ (xanh); −0,5 < Δ < +0,5 → Ổn định
     (vàng); Δ ≤ −0,5 → Cần quan tâm (đỏ).
   - Chưa đủ dữ liệu khi < 3 sự kiện chấm điểm trong kỳ HOẶC các sự kiện
     chỉ nằm trong 1 ngày: không tính Δ, không vẽ đường xu hướng bịa
     (chỉ chấm các mốc thật nếu có).
   - Điểm TB lớp = trung bình Điểm TB của các sinh viên CÓ ít nhất 1 sự
     kiện chấm điểm trong kỳ (mỗi sinh viên trọng số bằng nhau).
   Ngôn ngữ hỗ trợ ("Cần quan tâm/hỗ trợ"), không phán xét năng lực.

   QUYỀN (chặn ở tầng hàm, không chỉ ẩn nút)
   - Giảng viên: chỉ lớp classes.teacherId === mình.
   - Admin: từng lớp hoặc tất cả. Sinh viên: chỉ dữ liệu của chính mình
     + số tổng hợp của lớp (không tên/điểm của người khác).
   Hệ thống KHÔNG có mã sinh viên (users chỉ có id/email) nên cột định
   danh hiện id thật, không tự sinh mã; nếu sau này có users.studentCode
   thì cột tự dùng trường đó.
   ===================================================================== */
const AN={MIN_EVENTS:3,MIN_DAYS:2,THRESHOLD:0.5};
Object.assign(ICONS,{
  anUp:'<polyline points="3 17 9 11 13 15 21 7"/><polyline points="14 7 21 7 21 14"/>',
  anDown:'<polyline points="3 7 9 13 13 9 21 17"/><polyline points="14 17 21 17 21 10"/>',
  anSwap:'<polyline points="17 3 21 7 17 11"/><line x1="21" y1="7" x2="9" y2="7"/><polyline points="7 21 3 17 7 13"/><line x1="3" y1="17" x2="15" y2="17"/>',
  anHelp:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>'
});
AN.TREND={
  up:{label:'Đang tiến bộ',icon:'anUp'},
  stable:{label:'Ổn định',icon:'anSwap'},
  care:{label:'Cần quan tâm',icon:'anDown'},
  insufficient:{label:'Chưa đủ dữ liệu',icon:'anHelp'}
};
AN.KIND={assignment:'Bài tập',exam:'Kiểm tra',check:'Kiểm tra bài học'};

/* ---------------- Số / ngày ---------------- */
AN.r2=v=>v==null||!isFinite(v)?null:Math.round(v*100)/100;
AN.num=v=>v==null||!isFinite(v)?'—':String(AN.r2(v));
AN.deltaText=v=>v==null?'—':(v>0?'+':v<0?'−':'')+String(Math.abs(AN.r2(v)));
AN.mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
AN.todayText=function(t){
  t=t==null?Date.now():t;
  const w=new Intl.DateTimeFormat('vi-VN',{timeZone:NG.TZ,weekday:'long'}).format(new Date(t));
  return w.charAt(0).toUpperCase()+w.slice(1)+', '+NG.fmtDate(t);
};
AN.periodStart=function(period,now){
  now=now==null?Date.now():now;
  return period==='7'?now-7*DAY:period==='30'?now-30*DAY:0;
};
AN.periodLabel=p=>p==='7'?'7 ngày gần nhất':p==='30'?'30 ngày gần nhất':'Toàn bộ thời gian';
AN.inPeriod=(t,period,now)=>isFinite(t)&&t>0&&t>=AN.periodStart(period,now)&&t<=(now==null?Date.now():now);

/* ---------------- Sự kiện chấm điểm thật ---------------- */
AN.events=function(db,uid){
  const out=[];
  const lessonTitle=id=>((db.lessons||[]).find(l=>l.id===id)||{}).title||'Bài học';
  (db.submissions||[]).forEach(x=>{
    if(x.userId!==uid||x.type!=='assignment'||x.status!=='graded'||x.score==null||!isFinite(x.score))return;
    const t=x.gradedAt||x.createdAt;
    if(!t)return;
    out.push({t,score:+x.score,kind:'assignment',
      label:x.refTitle||((db.assignments||[]).find(a=>a.id===x.refId)||{}).title||'Bài tập'});
  });
  (db.examAttempts||[]).forEach(x=>{
    if(x.userId!==uid||x.status!=='submitted'||x.score==null||!isFinite(x.score)||!x.submittedAt)return;
    out.push({t:x.submittedAt,score:+x.score,kind:'exam',
      label:((db.exams||[]).find(e=>e.id===x.examId)||{}).title||'Bài kiểm tra'});
  });
  (db.lessonChecks||[]).forEach(x=>{
    if(x.studentId!==uid||x.score==null||!isFinite(x.score)||!x.createdAt)return;
    const score=x.total>0?+x.score/+x.total*10:+x.score;
    out.push({t:x.createdAt,score,kind:'check',label:'Kiểm tra: '+lessonTitle(x.lessonId)});
  });
  return out.filter(e=>isFinite(e.t)&&e.t>0&&isFinite(e.score)).sort((a,b)=>a.t-b.t);
};

/* ---------------- Lớp dữ liệu demo (xem đầu file) ----------------
   AN.events ở trên vẫn CHỈ trả sự kiện thật; sự kiện demo lấy riêng ở
   đây và chỉ được gộp khi dựng hàng sinh viên của analytics. */
AN.DEMO_SOURCE='analytics-demo';
AN.DEMO_PATTERN=['up','stable','care','up','stable','up','care','stable'];
AN.demoEvents=function(db,uid){
  return (Array.isArray(db.anDemoEvents)?db.anDemoEvents:[])
    .filter(e=>e&&(e.demo===true||e.source===AN.DEMO_SOURCE)&&(!uid||e.studentId===uid)
      &&isFinite(e.t)&&e.t>0)
    .slice().sort((a,b)=>a.t-b.t);
};
AN.demoInfo=function(db,students){
  const ids=new Set((students||[]).map(u=>u.id));
  const ev=AN.demoEvents(db).filter(e=>ids.has(e.studentId));
  return {active:ev.length>0,count:ev.length,
    students:new Set(ev.map(e=>e.studentId)).size};
};
AN._hash=function(str){
  let h=2166136261;str=String(str||'');
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}
  return h>>>0;
};
AN._activeStudents=db=>(db.users||[])
  .filter(u=>u.role==='student'&&u.status==='active')
  .slice().sort((a,b)=>((a.createdAt||0)-(b.createdAt||0))||String(a.id).localeCompare(String(b.id)));
/* Điểm mẫu xác định theo hồ sơ xu hướng + lệch cố định theo sinh viên
   (dịch cả đường điểm nên Δ không đổi). Đường cong dốc hơn ở cuối kỳ
   để xu hướng giữ đúng cả ở bộ lọc 7 ngày khi cộng sự kiện thật. */
AN._demoScore=function(profile,f,u,i){
  const off=((AN._hash(u.id)%5)-2)*0.1;
  let v;
  if(profile==='up')v=4.4+4.8*Math.pow(f,1.4);
  else if(profile==='care')v=9.0-4.8*Math.pow(f,1.7);
  else v=7.6+[0.2,-0.1,0.1,-0.2,0.15,0,-0.15,0.2,-0.1,0.1,0,-0.2,0.15,-0.05,0.1,0,-0.1][i%17];
  return Math.max(0,Math.min(10,Math.round((v+off)*10)/10));
};
AN._buildDemoEvents=function(db,u,profile,now){
  const lessons=(db.lessons||[]).slice();
  const lessonTitle=i=>lessons.length?lessons[i%lessons.length].title:'Bài học mạng máy tính';
  const topics=['Mô hình OSI & TCP/IP','Địa chỉ IP & Subnetting','Định tuyến tĩnh',
    'TCP vs UDP','DNS & HTTP','Chia subnet VLSM','Phân tích gói tin'];
  const base={demo:true,source:AN.DEMO_SOURCE,studentId:u.id,classId:u.classId||null,profile};
  const at=(days,tag)=>now-Math.round(days*DAY)-(AN._hash(u.id+tag)%150)*60000;
  const out=[];
  /* Sự kiện chấm điểm: 2 mốc nền ngoài 30 ngày + lịch sử dày trong
     30 ngày, đủ mốc trong 7 ngày để mọi bộ lọc đều có xu hướng. */
  const gradedDays=[34,31,28,25,22,19,16,13,10,8,6,5,4,3,2,1,0.15];
  const kinds=['assignment','check','exam','assignment','check','assignment','exam',
    'check','assignment','exam','check','assignment','exam','check','assignment','exam','check'];
  gradedDays.forEach((days,i)=>{
    const kind=kinds[i],f=i/(gradedDays.length-1);
    const label=kind==='assignment'?'Bài tập: '+topics[i%topics.length]+' (demo)'
      :kind==='exam'?'Kiểm tra: '+topics[(i+2)%topics.length]+' (demo)'
      :'Kiểm tra: '+lessonTitle(i)+' (demo)';
    out.push({...base,id:'an-demo-'+u.id+'-g'+i,kind,t:at(days,'g'+i),
      score:AN._demoScore(profile,f,u,i),label});
  });
  /* Điểm danh mẫu: buổi riêng của lớp demo, trạng thái theo hồ sơ */
  const attDays=[33,26,19,12,5,1];
  const attStatus={up:['present','present','late','present','present','present'],
    stable:['present','late','present','absent','present','late'],
    care:['present','absent','late','absent','absent','late']}[profile];
  attDays.forEach((days,i)=>{
    out.push({...base,id:'an-demo-'+u.id+'-a'+i,kind:'attendance',t:at(days,'a'+i),
      status:attStatus[i],sessionId:'an-demo-att-'+(u.classId||'x')+'-'+days,
      label:'Buổi học: '+topics[i%topics.length]+' (demo)'});
  });
  /* Bài học hoàn thành mẫu (chỉ hiển thị analytics, không mở khóa) */
  const lessonPlan={up:[27,20,13,6,2],stable:[26,18,10,3],care:[27,15,4]}[profile];
  lessonPlan.forEach((days,i)=>{
    if(i>=lessons.length)return;
    out.push({...base,id:'an-demo-'+u.id+'-l'+i,kind:'lesson',t:at(days,'l'+i),
      lessonId:lessons[i].id,label:'Hoàn thành: '+lessons[i].title+' (demo)'});
  });
  return out.sort((a,b)=>a.t-b.t);
};
/* Khởi tạo trạng thái demo lần đầu; trả true nếu DB đã thay đổi */
AN._demoMeta=function(db,now){
  if(!Array.isArray(db.anDemoEvents))db.anDemoEvents=[];
  let meta=db.anDemo;
  if(meta&&typeof meta==='object'&&!Array.isArray(meta)){
    if(!Array.isArray(meta.knownStudentIds))meta.knownStudentIds=[];
    if(!meta.students||typeof meta.students!=='object')meta.students={};
    if(!meta.profiles||typeof meta.profiles!=='object')meta.profiles={};
    return {meta,changed:false};
  }
  meta={version:1,source:AN.DEMO_SOURCE,initializedAt:now,generatedAt:null,
    knownStudentIds:AN._activeStudents(db).map(u=>u.id),students:{},profiles:{}};
  /* Sự kiện demo có sẵn mà thiếu trạng thái (DB cũ/sửa tay): nhận diện
     là đang bật, không seed chồng lên. */
  AN.demoEvents(db).forEach(e=>{
    meta.students[e.studentId]='on';
    if(e.profile&&!meta.profiles[e.studentId])meta.profiles[e.studentId]=e.profile;
    if(!meta.knownStudentIds.includes(e.studentId))meta.knownStudentIds.push(e.studentId);
  });
  db.anDemo=meta;
  return {meta,changed:true};
};
AN._demoProfile=function(db,u,meta){
  if(meta.profiles[u.id])return meta.profiles[u.id];
  let idx=meta.knownStudentIds.indexOf(u.id);
  if(idx<0)idx=AN._activeStudents(db).findIndex(x=>x.id===u.id);
  if(idx<0)idx=meta.knownStudentIds.length;
  const p=AN.DEMO_PATTERN[idx%AN.DEMO_PATTERN.length];
  meta.profiles[u.id]=p;
  return p;
};
AN._replaceDemoFor=function(db,u,meta,now){
  const profile=AN._demoProfile(db,u,meta);
  db.anDemoEvents=db.anDemoEvents.filter(e=>!(e.studentId===u.id
    &&(e.demo===true||e.source===AN.DEMO_SOURCE)));
  db.anDemoEvents.push(...AN._buildDemoEvents(db,u,profile,now));
  meta.students[u.id]='on';
  if(!meta.knownStudentIds.includes(u.id))meta.knownStudentIds.push(u.id);
};
/* Tự seed lần đầu cho SV thuộc phạm vi đang xem mà chưa từng có trạng
   thái demo. SV đã bị xóa demo ('off') không bao giờ tự tạo lại. */
AN.ensureDemo=function(db,students,now){
  now=now==null?Date.now():now;
  if(db.anDemo&&db.anDemo.state==='off'&&!db.anDemo.students)return false;
  const {meta}=AN._demoMeta(db,now);
  let changed=false;
  (students||[]).forEach(u=>{
    if(meta.students[u.id]!==undefined)return;
    if(!meta.knownStudentIds.includes(u.id))return; /* SV mới: chờ GV bấm tạo */
    AN._replaceDemoFor(db,u,meta,now);changed=true;
  });
  if(changed)meta.generatedAt=now;
  return changed;
};
/* Phạm vi lớp cho tạo/xóa demo: đúng quyền như xem bảng lớp */
AN._demoScope=function(s,db,classId){
  if(!s||(s.role!=='teacher'&&s.role!=='admin'))
    return {error:'forbidden',message:'Chỉ giảng viên và quản trị viên mới quản lý được dữ liệu demo.'};
  const allowed=AN.allowedClasses(s,db);
  if(!allowed.length)return {error:'noclass',message:'Bạn chưa phụ trách lớp nào.'};
  let chosen;
  if(!classId||classId==='all')chosen=allowed;
  else{
    chosen=allowed.filter(c=>c.id===classId);
    if(!chosen.length)return {error:'forbidden',message:'Bạn không phụ trách lớp này nên không quản lý được dữ liệu demo của lớp.'};
  }
  const cids=new Set(chosen.map(c=>c.id));
  const students=AN._activeStudents(db).filter(u=>cids.has(u.classId));
  return {chosen,students};
};
AN.generateDemo=function(s,classId,now){
  now=now==null?Date.now():now;
  const db=NG.db();
  const scope=AN._demoScope(s,db,classId);
  if(scope.error)return scope;
  if(db.anDemo&&db.anDemo.state==='off'&&!db.anDemo.students)delete db.anDemo;
  const {meta}=AN._demoMeta(db,now);
  scope.students.forEach(u=>AN._replaceDemoFor(db,u,meta,now));
  meta.generatedAt=now;
  NG.save(db);
  const info=AN.demoInfo(db,scope.students);
  return {ok:true,students:scope.students.length,count:info.count,classes:scope.chosen};
};
AN.deleteDemo=function(s,classId,now){
  now=now==null?Date.now():now;
  const db=NG.db();
  const scope=AN._demoScope(s,db,classId);
  if(scope.error)return scope;
  const {meta}=AN._demoMeta(db,now);
  const ids=new Set(scope.students.map(u=>u.id));
  const before=db.anDemoEvents.length;
  db.anDemoEvents=db.anDemoEvents.filter(e=>!ids.has(e.studentId)
    ||!(e.demo===true||e.source===AN.DEMO_SOURCE));
  scope.students.forEach(u=>{
    meta.students[u.id]='off';
    if(!meta.knownStudentIds.includes(u.id))meta.knownStudentIds.push(u.id);
  });
  NG.save(db);
  return {ok:true,students:scope.students.length,removed:before-db.anDemoEvents.length,
    classes:scope.chosen};
};

/* ---------------- Công thức xu hướng (xem đầu file) ---------------- */
AN.analyze=function(events){
  const byDay=new Map();
  events.forEach(e=>{
    const k=NG.dayKey(e.t);
    if(!byDay.has(k))byDay.set(k,{key:k,t:e.t,scores:[],demo:0});
    const d=byDay.get(k);d.scores.push(e.score);d.t=Math.min(d.t,e.t);
    if(e.demo)d.demo++;
  });
  const points=[...byDay.values()].sort((a,b)=>a.t-b.t)
    .map(d=>({key:d.key,t:d.t,v:AN.mean(d.scores),n:d.scores.length,demo:d.demo}));
  const base={n:events.length,days:points.length,points,
    avg:AN.mean(events.map(e=>e.score)),delta:null,firstAvg:null,lastAvg:null,
    trend:'insufficient'};
  if(events.length<AN.MIN_EVENTS||points.length<AN.MIN_DAYS)return base;
  const cut=Math.floor(events.length/2);
  base.firstAvg=AN.mean(events.slice(0,cut).map(e=>e.score));
  base.lastAvg=AN.mean(events.slice(cut).map(e=>e.score));
  base.delta=base.lastAvg-base.firstAvg;
  base.trend=base.delta>=AN.THRESHOLD?'up':base.delta<=-AN.THRESHOLD?'care':'stable';
  return base;
};

/* ---------------- Một sinh viên trong một kỳ ---------------- */
AN.studentRow=function(db,u,period,now){
  now=now==null?Date.now():now;
  /* Sự kiện thật + sự kiện demo (đánh dấu demo:true) gộp chỉ để hiển
     thị analytics; nguồn thật trong DB không bị chạm tới. */
  const demoAll=AN.demoEvents(db,u.id);
  const demoGraded=demoAll
    .filter(e=>(e.kind==='assignment'||e.kind==='exam'||e.kind==='check')
      &&e.score!=null&&isFinite(e.score))
    .map(e=>({t:e.t,score:+e.score,kind:e.kind,label:e.label||'Sự kiện demo',
      demo:true,source:AN.DEMO_SOURCE}));
  const all=[...AN.events(db,u.id),...demoGraded].sort((x,y)=>x.t-y.t);
  const events=all.filter(e=>AN.inPeriod(e.t,period,now));
  const demoInPeriod=demoAll.filter(e=>AN.inPeriod(e.t,period,now));
  const a=AN.analyze(events);
  const sessions=(db.attendance||[]).filter(x=>x.classId===u.classId&&x.status==='closed'&&AN.inPeriod(x.date,period,now));
  const attReal=typeof AT!=='undefined'&&AT.studentStats
    ?AT.studentStats(sessions,db.attendanceRecords||[],u.id)
    :{rate:null,total:0,present:0,late:0,absent:0,excused:0};
  const demoAtt=demoInPeriod.filter(e=>e.kind==='attendance');
  const att={...attReal};
  demoAtt.forEach(e=>{if(att[e.status]!=null){att[e.status]++;att.total++}});
  const attDenom=att.total-att.excused;
  att.rate=attDenom>0?Math.round((att.present+att.late)/attDenom*100):null;
  const doneIds=new Set((db.progress||[])
    .filter(p=>p.userId===u.id&&p.done&&AN.inPeriod(p.createdAt,period,now)).map(p=>p.lessonId));
  demoInPeriod.filter(e=>e.kind==='lesson'&&e.lessonId)
    .forEach(e=>doneIds.add(e.lessonId));
  return {u,code:u.studentCode||u.id,events,allEvents:all,...a,
    processAvg:AN.mean(events.filter(e=>e.kind==='assignment').map(e=>e.score)),
    tests:events.filter(e=>e.kind!=='assignment').length,
    assignments:events.filter(e=>e.kind==='assignment').length,
    att,attSessions:sessions.length+new Set(demoAtt.map(e=>e.sessionId||e.id)).size,
    lessonsDone:doneIds.size,lessonsTotal:(db.lessons||[]).length,
    demoCount:demoInPeriod.length,demoTotal:demoAll.length,
    hasDemo:demoInPeriod.length>0};
};

/* ---------------- Quyền + phạm vi lớp ---------------- */
AN.allowedClasses=function(s,db){
  if(!s)return [];
  if(s.role==='admin')return (db.classes||[]).slice();
  if(s.role==='teacher')return (db.classes||[]).filter(c=>c.teacherId===s.id);
  return [];
};
AN.canSeeStudent=function(s,db,uid){
  if(!s||!uid)return false;
  if(s.role==='student')return s.id===uid;
  if(s.role==='admin')return (db.users||[]).some(u=>u.id===uid&&u.role==='student');
  if(s.role==='teacher'){
    const u=(db.users||[]).find(x=>x.id===uid);
    return !!u&&u.role==='student'&&AN.allowedClasses(s,db).some(c=>c.id===u.classId);
  }
  return false;
};
/* Bản ghi học tập mới nhất thật của một nhóm sinh viên (không phải "bây giờ") */
AN.lastUpdate=function(db,students,now){
  now=now==null?Date.now():now;
  const ids=new Set(students.map(u=>u.id));let last=null;
  const see=t=>{if(isFinite(t)&&t>0&&t<=now&&(last==null||t>last))last=t};
  (db.submissions||[]).forEach(x=>{if(ids.has(x.userId)){see(x.createdAt);see(x.gradedAt)}});
  (db.examAttempts||[]).forEach(x=>{if(ids.has(x.userId)&&x.status==='submitted')see(x.submittedAt)});
  (db.lessonChecks||[]).forEach(x=>{if(ids.has(x.studentId))see(x.createdAt)});
  (db.progress||[]).forEach(x=>{if(ids.has(x.userId))see(x.createdAt)});
  (db.attendanceRecords||[]).forEach(x=>{if(ids.has(x.userId)){see(x.checkedAt);see(x.updatedAt)}});
  AN.demoEvents(db).forEach(x=>{if(ids.has(x.studentId))see(x.t)});
  return last;
};
AN.classData=function(s,classId,period,db,now){
  /* Chỉ tự seed demo khi đọc DB sống (không truyền db): hàm thuần với
     db truyền vào (kiểm thử/tính toán) không ghi gì cả. */
  const liveDb=!db;
  db=db||NG.db();now=now==null?Date.now():now;period=period||'30';
  if(!s||(s.role!=='teacher'&&s.role!=='admin'))
    return {error:'forbidden',classes:[],rows:[],message:'Trang tiến bộ lớp chỉ dành cho giảng viên và quản trị viên.'};
  const allowed=AN.allowedClasses(s,db);
  if(!allowed.length)return {error:'noclass',classes:[],rows:[],message:'Bạn chưa phụ trách lớp nào.'};
  let chosen;
  if(!classId||classId==='all')chosen=allowed;
  else{
    chosen=allowed.filter(c=>c.id===classId);
    if(!chosen.length)return {error:'forbidden',classes:allowed,rows:[],
      message:'Bạn không phụ trách lớp này nên không xem được dữ liệu của lớp.'};
  }
  const cids=new Set(chosen.map(c=>c.id));
  const students=(db.users||[]).filter(u=>u.role==='student'&&u.status==='active'&&cids.has(u.classId));
  if(liveDb){
    try{if(AN.ensureDemo(db,students,now))NG.save(db)}
    catch(e){console.warn('AN demo seed',e)}
  }
  const rows=students.map(u=>AN.studentRow(db,u,period,now));
  const count=k=>rows.filter(r=>r.trend===k).length;
  const withAvg=rows.filter(r=>r.avg!=null);
  return {db,classes:allowed,chosen,classId:(!classId||classId==='all')?'all':classId,
    period,rows,last:AN.lastUpdate(db,students,now),demo:AN.demoInfo(db,students),
    stats:{total:rows.length,up:count('up'),stable:count('stable'),care:count('care'),
      insufficient:count('insufficient'),withData:withAvg.length,
      classAvg:AN.mean(withAvg.map(r=>r.avg))}};
};
AN.detail=function(s,uid,db,now){
  db=db||NG.db();now=now==null?Date.now():now;
  if(!AN.canSeeStudent(s,db,uid))
    return {error:'forbidden',message:'Bạn không có quyền xem dữ liệu học tập của sinh viên này.'};
  const u=(db.users||[]).find(x=>x.id===uid);
  const row=AN.studentRow(db,u,'all',now);
  const demoAll=AN.demoEvents(db,uid);
  const sessions=[...(db.attendance||[]).filter(x=>x.classId===u.classId&&x.status==='closed')
    .map(x=>({s:x,rec:(db.attendanceRecords||[]).find(r=>r.sessionId===x.id&&r.userId===uid)||null,demo:false})),
    ...demoAll.filter(e=>e.kind==='attendance')
      .map(e=>({s:{date:e.t,title:e.label||'Buổi học (demo)'},rec:{status:e.status},demo:true}))]
    .sort((a,b)=>b.s.date-a.s.date);
  const lessons=(db.lessons||[]).map(l=>({l,
    done:(db.progress||[]).find(p=>p.userId===uid&&p.lessonId===l.id&&p.done)||null,
    demoDone:demoAll.filter(e=>e.kind==='lesson'&&e.lessonId===l.id).slice(-1)[0]||null,
    checks:(db.lessonChecks||[]).filter(c=>c.studentId===uid&&c.lessonId===l.id)}));
  return {db,u,row,sessions,lessons,demo:AN.demoInfo(db,[u]),
    cls:(db.classes||[]).find(c=>c.id===u.classId)||null};
};
AN.personal=function(s,db,now){
  db=db||NG.db();now=now==null?Date.now():now;
  if(!s||s.role!=='student')return {error:'forbidden',message:'Trang này dành cho sinh viên.'};
  const u=(db.users||[]).find(x=>x.id===s.id)||{id:s.id,name:s.name,email:s.email,classId:null};
  const row=AN.studentRow(db,u,'all',now);
  const plays=(db.gamePlays||[]).filter(g=>g.studentId===s.id);
  const st=(db.ustate||{})[s.id]||{};
  const badgeIds=new Set([...(st.badges||[]),
    ...(db.badgesEarned||[]).filter(b=>b.studentId===s.id).map(b=>b.badgeId)]);
  /* Tổng hợp lớp: chỉ con số gộp, không kèm tên/id/điểm của ai khác */
  let agg=null;
  if(u.classId){
    const mates=(db.users||[]).filter(x=>x.role==='student'&&x.status==='active'&&x.classId===u.classId);
    const rows=mates.map(x=>AN.studentRow(db,x,'all',now));
    const withAvg=rows.filter(r=>r.avg!=null);
    const atts=rows.filter(r=>r.att.rate!=null);
    agg={students:mates.length,withData:withAvg.length,
      classAvg:AN.mean(withAvg.map(r=>r.avg)),
      attAvg:atts.length?Math.round(AN.mean(atts.map(r=>r.att.rate))):null,
      up:rows.filter(r=>r.trend==='up').length,
      stable:rows.filter(r=>r.trend==='stable').length,
      care:rows.filter(r=>r.trend==='care').length,
      insufficient:rows.filter(r=>r.trend==='insufficient').length,
      demo:AN.demoInfo(db,mates)};
  }
  return {db,u,row,agg,demo:AN.demoInfo(db,[u]),
    cls:(db.classes||[]).find(c=>c.id===u.classId)||null,
    games:{plays:plays.length,points:plays.reduce((a,g)=>a+(+g.score||0),0)},
    badges:badgeIds.size,
    streak:typeof calcStreak==='function'?calcStreak(st.days||{}):0,
    studyDays:Object.keys(st.days||{}).length,
    last:AN.lastUpdate(db,[u],now)};
};

/* =====================================================================
   GIAO DIỆN — sáng trắng xanh trong .an-shell (quy định màu 2026-12-23).
   Biểu đồ SVG tự vẽ: màu theo class, toạ độ là thuộc tính SVG.
   ===================================================================== */
/* Đường mượt Catmull-Rom → Bézier; chỉ làm mượt nét nối, điểm dữ liệu
   vẫn đúng vị trí thật và được chấm rõ. */
AN.smoothPath=function(pts){
  if(pts.length<2)return '';
  let d=`M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for(let i=0;i<pts.length-1;i++){
    const p0=pts[Math.max(0,i-1)],p1=pts[i],p2=pts[i+1],p3=pts[Math.min(pts.length-1,i+2)];
    const c1x=p1.x+(p2.x-p0.x)/6,c1y=p1.y+(p2.y-p0.y)/6;
    const c2x=p2.x-(p3.x-p1.x)/6,c2y=p2.y-(p3.y-p1.y)/6;
    d+=` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
};
AN.clamp10=v=>Math.max(0,Math.min(10,v));
AN.sparkline=function(row,w,h){
  w=w||104;h=h||40;
  const pts=row.points||[];
  if(!pts.length)return `<span class="an-nodata">Chưa có điểm</span>`;
  const pad=5,t0=pts[0].t,t1=pts[pts.length-1].t,span=Math.max(1,t1-t0);
  const xy=pts.map(p=>({x:pts.length===1?w/2:pad+(p.t-t0)/span*(w-pad*2),
    y:h-pad-AN.clamp10(p.v)/10*(h-pad*2),p}));
  const line=row.trend!=='insufficient'&&xy.length>1
    ?`<path class="an-line an-fill-${row.trend}" d="${AN.smoothPath(xy)} L ${xy[xy.length-1].x.toFixed(1)} ${h-2} L ${xy[0].x.toFixed(1)} ${h-2} Z"/><path class="an-stroke an-stroke-${row.trend}" d="${AN.smoothPath(xy)}"/>`:'';
  const dots=xy.map(o=>`<circle class="an-dot an-dot-${row.trend}" cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" r="3"><title>${esc(NG.fmtDate(o.p.t))} · Điểm TB ngày: ${AN.num(o.p.v)}/10 (${o.p.n} sự kiện chấm điểm${o.p.demo?' · gồm dữ liệu demo':''})</title></circle>`).join('');
  return `<svg class="an-spark" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Biểu đồ tiến bộ ${pts.length} mốc ngày, trục điểm 0 đến 10"><line class="an-grid" x1="0" y1="${(h-pad-0.5*(h-pad*2)).toFixed(1)}" x2="${w}" y2="${(h-pad-0.5*(h-pad*2)).toFixed(1)}"/>${line}${dots}</svg>`;
};
/* Biểu đồ lớn có trục thật: tung 0–10, hoành là ngày của các mốc thật */
AN.bigChart=function(row,opts){
  opts=opts||{};
  const w=680,h=240,L=42,R=18,T=16,B=38,pts=row.points||[];
  if(!pts.length)return `<div class="an-empty">${icon('activity')}<p>Chưa có sự kiện chấm điểm nào trong kỳ này, nên chưa vẽ được biểu đồ. Điểm sẽ xuất hiện khi có bài tập được chấm, bài kiểm tra hoặc kiểm tra bài học.</p></div>`;
  const t0=pts[0].t,t1=pts[pts.length-1].t,span=Math.max(1,t1-t0);
  const X=t=>pts.length===1?(L+w-R)/2:L+(t-t0)/span*(w-L-R);
  const Y=v=>h-B-AN.clamp10(v)/10*(h-T-B);
  const xy=pts.map(p=>({x:X(p.t),y:Y(p.v),p}));
  const grid=[0,2,4,6,8,10].map(v=>`<line class="an-grid" x1="${L}" y1="${Y(v).toFixed(1)}" x2="${w-R}" y2="${Y(v).toFixed(1)}"/><text class="an-axis" x="${L-8}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${v}</text>`).join('');
  /* Nhãn ngày: tối đa 6 mốc thật, không bịa mốc trung gian */
  const step=Math.max(1,Math.ceil(pts.length/6));
  const labels=xy.filter((_,i)=>i%step===0||i===xy.length-1)
    .map(o=>`<text class="an-axis" x="${o.x.toFixed(1)}" y="${h-14}" text-anchor="middle">${esc(NG.fmtDate(o.p.t).slice(0,5))}</text>`).join('');
  const line=row.trend!=='insufficient'&&xy.length>1
    ?`<path class="an-line an-fill-${row.trend}" d="${AN.smoothPath(xy)} L ${xy[xy.length-1].x.toFixed(1)} ${h-B} L ${xy[0].x.toFixed(1)} ${h-B} Z"/><path class="an-stroke an-stroke-lg an-stroke-${row.trend}" d="${AN.smoothPath(xy)}"/>`:'';
  const avgLine=row.avg!=null?`<line class="an-avgline" x1="${L}" y1="${Y(row.avg).toFixed(1)}" x2="${w-R}" y2="${Y(row.avg).toFixed(1)}"/><text class="an-avgtext" x="${w-R}" y="${(Y(row.avg)-6).toFixed(1)}" text-anchor="end">TB ${AN.num(row.avg)}</text>`:'';
  const dots=xy.map(o=>`<circle class="an-dot an-dot-lg an-dot-${row.trend}" cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" r="4.5"><title>${esc(NG.fmtDate(o.p.t))} · Điểm TB ngày: ${AN.num(o.p.v)}/10 (${o.p.n} sự kiện${o.p.demo?' · gồm dữ liệu demo':''})</title></circle><text class="an-pointval" x="${o.x.toFixed(1)}" y="${(o.y-10).toFixed(1)}" text-anchor="middle">${AN.num(o.p.v)}</text>`).join('');
  return `<svg class="an-chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(opts.label||'Biểu đồ điểm theo ngày')}, trục tung 0 đến 10, ${pts.length} mốc ngày">${grid}${avgLine}${line}${dots}${labels}<text class="an-axis" x="${L}" y="${h-1}">Ngày (chỉ các ngày có sự kiện chấm điểm)</text></svg>`+
    (row.trend==='insufficient'?`<p class="an-note">Chưa đủ dữ liệu để kết luận xu hướng (cần tối thiểu ${AN.MIN_EVENTS} sự kiện chấm điểm ở ít nhất ${AN.MIN_DAYS} ngày khác nhau) — biểu đồ chỉ chấm các mốc thật, không nối đường suy diễn.</p>`:'');
};
AN.badge=k=>`<span class="an-badge an-badge-${k}">${icon(AN.TREND[k].icon)}${AN.TREND[k].label}</span>`;
AN.demoChip=(small)=>`<span class="an-demo-chip${small?' an-demo-chip-sm':''}">${small?'Demo':icon('zap')+'Dữ liệu demo'}</span>`;
/* Băng nhãn demo đầu khu Tiến bộ của lớp (GV/admin: kèm nút tạo/xóa
   theo phạm vi lớp đang xem) */
AN.demoBannerHtml=function(d){
  const demo=d.demo||{active:false,count:0,students:0};
  if(demo.active)return `<div class="an-demo-banner" data-an-demo-banner>
    <div class="an-demo-main">${AN.demoChip()}
      <p><b>Dữ liệu mẫu phục vụ trình diễn</b> — xóa được, không phải điểm thật.
      Đang cộng ${demo.count} sự kiện demo của ${demo.students} sinh viên vào bảng này;
      điểm chính thức, XP và xếp hạng không đổi.</p></div>
    <div class="an-demo-actions">
      <button type="button" class="an-btn an-btn-blue" data-an="demo-create">${icon('refresh')} Tạo dữ liệu tiến độ demo</button>
      <button type="button" class="an-btn an-btn-outline-danger" data-an="demo-delete">${icon('trash')} Xóa dữ liệu demo</button>
    </div></div>`;
  return `<div class="an-demo-banner an-demo-banner-off" data-an-demo-banner>
    <div class="an-demo-main"><span class="an-demo-chip an-demo-chip-off">${icon('zap')}Chưa có dữ liệu demo</span>
      <p>Bảng đang chỉ tính dữ liệu học tập thật. Tạo dữ liệu tiến độ demo để trình diễn
      xu hướng đầy đủ — có nhãn rõ, xóa sạch được, không phải điểm thật.</p></div>
    <div class="an-demo-actions">
      <button type="button" class="an-btn an-btn-blue" data-an="demo-create">${icon('zap')} Tạo dữ liệu tiến độ demo</button>
    </div></div>`;
};
AN.globe=function(){
  return `<svg class="an-globe" viewBox="0 0 220 120" aria-hidden="true">
    <circle class="an-globe-c" cx="110" cy="60" r="42"/>
    <ellipse class="an-globe-c" cx="110" cy="60" rx="42" ry="15"/>
    <ellipse class="an-globe-c" cx="110" cy="60" rx="42" ry="30"/>
    <ellipse class="an-globe-c" cx="110" cy="60" rx="15" ry="42"/>
    <ellipse class="an-globe-c" cx="110" cy="60" rx="30" ry="42"/>
    <line class="an-globe-c" x1="68" y1="60" x2="152" y2="60"/>
    <path class="an-globe-link" d="M18 92 L74 76 M26 26 L80 38 M196 30 L142 40 M204 94 L146 78 M110 18 L110 6"/>
    <circle class="an-globe-n" cx="18" cy="92" r="5"/><circle class="an-globe-n" cx="26" cy="26" r="5"/>
    <circle class="an-globe-n" cx="196" cy="30" r="5"/><circle class="an-globe-n" cx="204" cy="94" r="5"/>
    <circle class="an-globe-o" cx="110" cy="6" r="4"/><circle class="an-globe-o" cx="110" cy="60" r="3.5"/>
  </svg>`;
};
AN.headerHtml=function(title,desc,last){
  return `<header class="an-head">${AN.globe()}
    <div class="an-head-main"><h2>${esc(title)}</h2><p>${esc(desc)}</p></div>
    <div class="an-head-meta">
      <div class="an-today">${icon('calendar')}<span data-an-today>${esc(AN.todayText())}</span></div>
      <div class="an-last" data-an-last>${icon('clock')}<span>${last?'Cập nhật lần cuối: '+esc(NG.fmtTime(last))+' · '+esc(NG.fmtDate(last)):'Chưa có dữ liệu học tập nào'}</span></div>
    </div></header>`;
};
AN.formulaHtml=function(){
  return `<details class="an-formula"><summary>${icon('anHelp')} Cách tính — công thức, nguồn dữ liệu và giới hạn</summary>
  <div class="an-formula-body">
    <p><b>Sự kiện chấm điểm</b> (thang 10, có mốc thời gian thật): bài tập đã chấm (thời điểm chấm), bài kiểm tra đã nộp, và kiểm tra cuối bài học (điểm quy về thang 10). Quiz tự luyện làm lại không giới hạn và điểm trò chơi <b>không</b> tính vào xu hướng.</p>
    <p><b>Điểm TB</b> = trung bình mọi sự kiện chấm điểm trong kỳ. <b>Điểm quá trình</b> = trung bình riêng bài tập đã chấm. <b>Mỗi mốc trên biểu đồ</b> = điểm trung bình của một ngày có sự kiện (giờ Việt Nam), trục tung cố định 0–10; ngày không có điểm thì không có mốc.</p>
    <p><b>Thay đổi Δ</b>: xếp các sự kiện theo thời gian, nửa đầu là ⌊n/2⌋ sự kiện đầu, nửa sau là phần còn lại; Δ = TB nửa sau − TB nửa đầu. <b>Δ ≥ +0,5</b>: Đang tiến bộ · <b>−0,5 &lt; Δ &lt; +0,5</b>: Ổn định · <b>Δ ≤ −0,5</b>: Cần quan tâm.</p>
    <p><b>Chưa đủ dữ liệu</b> khi có dưới ${AN.MIN_EVENTS} sự kiện chấm điểm trong kỳ, hoặc tất cả chỉ nằm trong 1 ngày — khi đó không tính Δ và không vẽ đường suy diễn. <b>Điểm TB lớp</b> là trung bình Điểm TB của các sinh viên có ít nhất 1 sự kiện trong kỳ, mỗi sinh viên trọng số bằng nhau.</p>
    <p>Điểm danh tính trên các buổi đã đóng trong kỳ: (có mặt + đi muộn) / (tổng − có phép). Bài học HT và bài kiểm tra cũng đếm trong kỳ đã chọn. Đây là số liệu hỗ trợ theo dõi, <b>không thay đổi điểm chính thức</b> và không dùng để phán xét năng lực. Hệ thống chưa có mã sinh viên nên cột định danh là ID tài khoản thật.</p>
    <p><b>Dữ liệu demo:</b> khi nhãn “Dữ liệu demo” đang hiện, bảng cộng thêm lịch sử mẫu (điểm, điểm danh, bài học) lưu riêng trong lớp dữ liệu demo để trình diễn — không phải điểm thật, không vào điểm chính thức/XP/xếp hạng/mở khóa bài học, và giảng viên/admin xóa sạch được bằng nút “Xóa dữ liệu demo”. Mốc demo trong chi tiết có nhãn Demo; sự kiện thật vẫn tính chung như trên.</p>
  </div></details>`;
};
AN.cardsHtml=function(d){
  const st=d.stats;
  const card=(cls,ic,val,label,desc)=>`<div class="an-card an-card-${cls}"><span class="an-card-ic">${icon(ic)}</span><div class="an-card-main"><div class="an-card-val">${val}</div><div class="an-card-label">${label}</div><div class="an-card-desc">${desc}</div></div></div>`;
  return `<div class="an-cards">
    ${card('total','users',st.total,'Tổng sinh viên',esc(d.chosen.map(c=>c.name).join(' · ')||'—'))}
    ${card('up','anUp',st.up,'Đang tiến bộ','Δ ≥ +0,5 điểm')}
    ${card('stable','anSwap',st.stable,'Ổn định','−0,5 &lt; Δ &lt; +0,5')}
    ${card('care','anDown',st.care,'Cần quan tâm','Δ ≤ −0,5 · nên hỗ trợ thêm')}
    ${card('avg','chart',AN.num(st.classAvg),'Điểm TB lớp',(st.withData?st.withData+'/'+st.total+' SV có điểm · '+st.insufficient+' chưa đủ dữ liệu':'Chưa có điểm trong kỳ')+(d.demo&&d.demo.active?' · gồm dữ liệu demo':''))}
  </div>`;
};

/* ---------------- Bảng lớp ---------------- */
AN._cls={period:'30',classId:'all',q:'',trend:'all',score:'all',sort:'name'};
AN.filterRows=function(rows,f){
  const q=(f.q||'').trim().toLowerCase();
  const normQ=typeof norm==='function'?norm(q):q;
  let out=rows.filter(r=>{
    if(f.trend!=='all'&&r.trend!==f.trend)return false;
    if(f.score!=='all'){
      if(f.score==='none')return r.avg==null;
      if(r.avg==null)return false;
      if(f.score==='8'&&r.avg<8)return false;
      if(f.score==='65'&&(r.avg<6.5||r.avg>=8))return false;
      if(f.score==='5'&&(r.avg<5||r.avg>=6.5))return false;
      if(f.score==='lt5'&&r.avg>=5)return false;
    }
    if(normQ){
      const hay=typeof norm==='function'?norm(r.u.name+' '+r.code+' '+(r.u.email||'')):(r.u.name+' '+r.code).toLowerCase();
      if(!hay.includes(normQ))return false;
    }
    return true;
  });
  const byName=(a,b)=>a.u.name.localeCompare(b.u.name,'vi');
  if(f.sort==='score-desc')out.sort((a,b)=>(b.avg==null?-1:b.avg)-(a.avg==null?-1:a.avg)||byName(a,b));
  else if(f.sort==='score-asc')out.sort((a,b)=>(a.avg==null?99:a.avg)-(b.avg==null?99:b.avg)||byName(a,b));
  else if(f.sort==='delta-desc')out.sort((a,b)=>(b.delta==null?-99:b.delta)-(a.delta==null?-99:a.delta)||byName(a,b));
  else out.sort(byName);
  return out;
};
AN.tableHtml=function(d,f){
  const rows=AN.filterRows(d.rows,f);
  if(!d.rows.length)return `<div class="an-empty">${icon('users')}<p>Lớp chưa có sinh viên đang hoạt động. Thêm sinh viên trong mục Lớp của tôi, số liệu sẽ xuất hiện khi có hoạt động học tập thật.</p></div>`;
  if(!rows.length)return `<div class="an-empty">${icon('search')}<p>Không có sinh viên nào khớp bộ lọc hiện tại (${d.rows.length} sinh viên trong phạm vi). Thử nới lỏng tìm kiếm, xu hướng hoặc khoảng điểm.</p></div>`;
  const multi=d.chosen.length>1;
  const clsName=id=>((d.db.classes||[]).find(c=>c.id===id)||{}).name||'';
  return `<div class="an-table-wrap" tabindex="0" aria-label="Bảng phân tích tiến bộ, cuộn được"><table class="an-table">
    <thead><tr><th>Định danh</th><th>Họ tên</th><th class="an-r">Điểm quá trình</th><th class="an-r">Thay đổi</th>
    <th class="an-r">Điểm danh</th><th class="an-r">Bài học HT</th><th class="an-r">Bài kiểm tra</th>
    <th>Tiến bộ</th><th class="an-r"><button type="button" class="an-thbtn" data-an="sort-score" title="Sắp xếp theo điểm trung bình">Điểm TB ${f.sort==='score-desc'?'↓':f.sort==='score-asc'?'↑':'↕'}</button></th><th>Xu hướng</th></tr></thead>
    <tbody>${rows.map(r=>`<tr class="an-row" data-an-student="${esc(r.u.id)}" tabindex="0" title="Xem chi tiết ${esc(r.u.name)}">
      <td class="an-code">${esc(r.code)}</td>
      <td class="an-name" title="${esc(r.u.email||'')}"><b>${esc(r.u.name)}</b><span class="an-sub">${r.hasDemo?AN.demoChip(true)+' ':''}${esc(r.u.email||'')}${multi?' · '+esc(clsName(r.u.classId)):''}</span></td>
      <td class="an-r">${AN.num(r.processAvg)}</td>
      <td class="an-r an-delta an-delta-${r.trend}">${r.delta==null?'—':(r.delta>0?'▲ ':r.delta<0?'▼ ':'→ ')+AN.deltaText(r.delta)}</td>
      <td class="an-r">${r.att.rate==null?'<span class="an-nodata">Chưa có bản ghi</span>':r.att.rate+'%'}<span class="an-sub">${r.attSessions?r.attSessions+' buổi':''}</span></td>
      <td class="an-r">${r.lessonsDone}<span class="an-sub">/${r.lessonsTotal} bài</span></td>
      <td class="an-r">${r.tests}<span class="an-sub">${r.n} sự kiện</span></td>
      <td>${AN.sparkline(r)}</td>
      <td class="an-r an-avg">${AN.num(r.avg)}</td>
      <td>${AN.badge(r.trend)}</td></tr>`).join('')}</tbody></table></div>
  <p class="an-note">Hiển thị ${rows.length}/${d.rows.length} sinh viên · ${esc(AN.periodLabel(d.period))} · bấm một hàng để xem chi tiết. Di chuột lên từng mốc của biểu đồ để thấy ngày và điểm của mốc (mốc demo có ghi rõ).</p>`;
};
AN.classPageHtml=function(s){
  const f=AN._cls;
  /* Tích hợp: bộ lọc còn trong bộ nhớ khi đổi tài khoản trong cùng trình
     duyệt (vd admin lọc lớp c2 rồi chuyển sang GV lớp c1). GV một lớp
     không có ô chọn lớp nên phải tự đặt lại, nếu không trang kẹt ở
     thông báo không có quyền mà không có đường thoát trên giao diện.
     AN.classData vẫn chặn quyền ở tầng hàm như cũ. */
  if(f.classId&&f.classId!=='all'&&!AN.allowedClasses(s,NG.db()).some(c=>c.id===f.classId))
    f.classId='all';
  const d=AN.classData(s,f.classId,f.period);
  if(d.error==='noclass')return `<section class="an-shell">${AN.headerHtml('Tiến bộ của lớp','Theo dõi và phân tích hiệu quả học tập của toàn lớp',null)}
    <div class="an-empty">${icon('users')}<p>Bạn chưa phụ trách lớp nào. Tạo lớp trong mục “Lớp của tôi”; khi sinh viên có bài được chấm, kiểm tra và điểm danh, phân tích sẽ hiện tại đây.</p></div></section>`;
  if(d.error)return `<section class="an-shell">${AN.headerHtml('Tiến bộ của lớp','Theo dõi và phân tích hiệu quả học tập của toàn lớp',null)}
    <div class="an-empty">${icon('alert')}<p>${esc(d.message)}</p></div></section>`;
  const allLabel=s.role==='admin'?'Tất cả các lớp':'Tất cả lớp tôi phụ trách';
  const sel=(name,label,opts,val)=>`<label class="an-field"><span>${label}</span><select data-an="${name}">${opts.map(o=>`<option value="${esc(o[0])}" ${String(val)===String(o[0])?'selected':''}>${esc(o[1])}</option>`).join('')}</select></label>`;
  return `<section class="an-shell" id="an-class-root">
    ${AN.headerHtml('Tiến bộ của lớp','Theo dõi và phân tích hiệu quả học tập của toàn lớp'+(d.demo.active?' — gồm dữ liệu demo có nhãn rõ để trình diễn':' — từ dữ liệu học tập thật'),d.last)}
    ${AN.demoBannerHtml(d)}
    <div data-an-cards>${AN.cardsHtml(d)}</div>
    <div class="an-panel">
      <div class="an-toolbar">
        <h3>${icon('chart')} Bảng phân tích tiến bộ lớp</h3>
        <div class="an-tools">
          ${d.classes.length>1?sel('cls-class','Lớp',[['all',allLabel],...d.classes.map(c=>[c.id,c.name])],f.classId):''}
          ${sel('cls-period','Thời gian',[['7','7 ngày gần nhất'],['30','30 ngày gần nhất'],['all','Tất cả']],f.period)}
          ${sel('cls-trend','Xu hướng',[['all','Tất cả xu hướng'],['up','Đang tiến bộ'],['stable','Ổn định'],['care','Cần quan tâm'],['insufficient','Chưa đủ dữ liệu']],f.trend)}
          ${sel('cls-score','Điểm TB',[['all','Mọi mức điểm'],['8','Từ 8,0'],['65','6,5 – dưới 8,0'],['5','5,0 – dưới 6,5'],['lt5','Dưới 5,0'],['none','Chưa có điểm']],f.score)}
          ${sel('cls-sort','Sắp xếp',[['name','Họ tên A–Z'],['score-desc','Điểm TB cao → thấp'],['score-asc','Điểm TB thấp → cao'],['delta-desc','Thay đổi Δ lớn → nhỏ']],f.sort)}
          <label class="an-field an-search"><span>Tìm kiếm</span><span class="an-searchbox">${icon('search')}<input type="search" data-an="cls-q" placeholder="Tìm sinh viên…" value="${esc(f.q)}" aria-label="Tìm sinh viên theo tên, định danh hoặc email"></span></label>
        </div>
      </div>
      <div data-an-results>${AN.tableHtml(d,f)}</div>
    </div>
    ${AN.formulaHtml()}
    <p class="an-foot">${icon('zap')} ${d.demo.active
      ?'Bảng đang cộng dữ liệu demo (có nhãn Demo) với hoạt động học tập thật trên trình duyệt này. Xóa dữ liệu demo để chỉ xem số liệu thật.'
      :'Dữ liệu được tính trực tiếp từ hoạt động học tập thật của lớp trên trình duyệt này — hiện không có dữ liệu demo.'}</p>
  </section>`;
};

/* ---------------- Chi tiết một sinh viên ---------------- */
AN.suggestions=function(d){
  const r=d.row,out=[];
  if(d.demo&&d.demo.active)
    out.push('Lưu ý: các số liệu trên đang gồm dữ liệu demo trình diễn (không phải điểm thật), gợi ý dưới đây chỉ minh họa cách đọc bảng.');
  if(r.trend==='insufficient')
    out.push(`Chưa đủ dữ liệu để kết luận xu hướng: hiện có ${r.n} sự kiện chấm điểm ở ${r.days} ngày (cần tối thiểu ${AN.MIN_EVENTS} sự kiện ở ${AN.MIN_DAYS} ngày khác nhau). Nên chờ thêm bài được chấm hoặc bài kiểm tra trước khi nhận xét.`);
  if(r.trend==='care')
    out.push(`Điểm trung bình nửa sau (${AN.num(r.lastAvg)}) thấp hơn nửa đầu (${AN.num(r.firstAvg)}) là ${AN.num(Math.abs(r.delta))} điểm. Có thể trao đổi để tìm phần kiến thức đang vướng, gợi ý ôn lại bài liên quan hoặc hẹn giờ hỗ trợ.`);
  if(r.trend==='up')
    out.push(`Điểm trung bình nửa sau (${AN.num(r.lastAvg)}) cao hơn nửa đầu (${AN.num(r.firstAvg)}) là ${AN.num(r.delta)} điểm — đáng ghi nhận và khuyến khích duy trì nhịp học hiện tại.`);
  if(r.trend==='stable')
    out.push(`Điểm hai nửa kỳ chênh nhau ${AN.num(Math.abs(r.delta))} điểm (dưới ngưỡng 0,5) — nhịp học đang ổn định.`);
  if(r.att.rate!=null&&r.att.rate<80)
    out.push(`Chuyên cần ${r.att.rate}% trên ${r.attSessions} buổi đã đóng (dưới mốc 80% của hệ thống): nên hỏi thăm lý do vắng và hỗ trợ bổ sung nội dung đã lỡ.`);
  if(r.lessonsDone<r.lessonsTotal)
    out.push(`Đã hoàn thành ${r.lessonsDone}/${r.lessonsTotal} bài học; còn ${r.lessonsTotal-r.lessonsDone} bài chưa đánh dấu hoàn thành.`);
  if(!r.tests)out.push('Chưa có bài kiểm tra hay kiểm tra bài học nào được ghi nhận.');
  if(!out.length)out.push('Chưa có dấu hiệu nào cần hỗ trợ thêm từ dữ liệu hiện có.');
  return out;
};
AN.openDetail=function(uid){
  const s=getSession();
  const d=AN.detail(s,uid);
  if(d.error){toast(d.message,'error');return null}
  const r=d.row;
  const ev=[...r.events].reverse();
  const html=`<div class="an-modal">
    <div class="an-modal-head"><div><h3>${esc(d.u.name)}</h3>
      <p>${esc(r.code)} · ${esc(d.u.email||'')}${d.cls?' · Lớp '+esc(d.cls.name):''}</p></div>
      ${AN.badge(r.trend)}<button class="an-x" data-close aria-label="Đóng">${icon('x')}</button></div>
    <div class="an-modal-body">
      <div class="an-mini-cards">
        <div><b>${AN.num(r.avg)}</b><span>Điểm TB (toàn bộ)</span></div>
        <div><b>${AN.deltaText(r.delta)}</b><span>Thay đổi Δ</span></div>
        <div><b>${r.att.rate==null?'—':r.att.rate+'%'}</b><span>Điểm danh · ${r.attSessions} buổi</span></div>
        <div><b>${r.lessonsDone}/${r.lessonsTotal}</b><span>Bài học hoàn thành</span></div>
        <div><b>${r.tests}</b><span>Bài kiểm tra</span></div>
      </div>
      ${d.demo&&d.demo.active?`<div class="an-demo-banner an-demo-banner-sm">${AN.demoChip()}<p>Dữ liệu mẫu phục vụ trình diễn — xóa được, không phải điểm thật. Các mốc demo bên dưới có nhãn Demo; sự kiện thật không có nhãn này.</p></div>`:''}
      <h4>${icon('activity')} Điểm theo ngày</h4>
      ${AN.bigChart(r,{label:'Biểu đồ điểm theo ngày của '+d.u.name})}
      <h4>${icon('zap')} Gợi ý hỗ trợ (suy từ dữ liệu trên)</h4>
      <ul class="an-tips">${AN.suggestions(d).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      <h4>${icon('file')} Lịch sử chấm điểm (${ev.length})</h4>
      ${ev.length?`<div class="an-scroll"><table class="an-table an-table-sm"><thead><tr><th>Ngày</th><th>Loại</th><th>Nội dung</th><th class="an-r">Điểm</th></tr></thead>
        <tbody>${ev.map(e=>`<tr><td>${esc(NG.fmtDate(e.t))}</td><td>${AN.KIND[e.kind]}${e.demo?' '+AN.demoChip(true):''}</td><td>${esc(e.label)}</td><td class="an-r an-avg">${AN.num(e.score)}</td></tr>`).join('')}</tbody></table></div>`
        :'<p class="an-note">Chưa có bài tập được chấm, bài kiểm tra hay kiểm tra bài học nào.</p>'}
      <h4>${icon('calendar')} Lịch sử điểm danh (${d.sessions.length} buổi${d.demo&&d.demo.active?', gồm buổi demo':' đã đóng'})</h4>
      ${d.sessions.length?`<div class="an-scroll"><table class="an-table an-table-sm"><thead><tr><th>Ngày</th><th>Buổi</th><th>Trạng thái</th></tr></thead>
        <tbody>${d.sessions.map(x=>`<tr><td>${esc(NG.fmtDate(x.s.date))}</td><td>${esc(x.s.title||'Buổi học')}${x.demo?' '+AN.demoChip(true):''}</td><td>${x.rec?esc((typeof AT_STATUS!=='undefined'&&AT_STATUS[x.rec.status]||{}).label||x.rec.status):'Không có bản ghi'}</td></tr>`).join('')}</tbody></table></div>`
        :'<p class="an-note">Chưa có buổi điểm danh đã đóng nào của lớp.</p>'}
      <h4>${icon('book')} Tiến độ bài học</h4>
      <ul class="an-lessons">${d.lessons.map(x=>`<li><span class="${x.done||x.demoDone?'an-done':'an-todo'}">${icon(x.done||x.demoDone?'check':'clock')}</span><div><b>${esc(x.l.title)}</b><span>${x.done?'Hoàn thành '+esc(NG.fmtDate(x.done.createdAt)):x.demoDone?'Hoàn thành (demo) '+esc(NG.fmtDate(x.demoDone.t)):'Chưa đánh dấu hoàn thành'}${x.done&&x.demoDone?' · có mốc demo '+esc(NG.fmtDate(x.demoDone.t)):''}${x.checks.length?' · '+x.checks.length+' lần kiểm tra bài học, gần nhất '+AN.num(x.checks[x.checks.length-1].total>0?x.checks[x.checks.length-1].score/x.checks[x.checks.length-1].total*10:x.checks[x.checks.length-1].score)+'/10':''}</span></div></li>`).join('')}</ul>
    </div></div>`;
  return openModal(html,{large:true});
};

/* ---------------- Tiến bộ cá nhân (sinh viên) ---------------- */
AN._my={period:'all'};
AN.myChartHtml=function(s){
  const db=NG.db();
  const u=(db.users||[]).find(x=>x.id===s.id)||{id:s.id,classId:null};
  const r=AN.studentRow(db,u,AN._my.period);
  return `<div class="an-my-trend">${AN.badge(r.trend)}<span>${esc(AN.periodLabel(AN._my.period))} · ${r.n} sự kiện chấm điểm · ${r.days} mốc ngày${r.delta!=null?' · Δ '+AN.deltaText(r.delta):''}</span></div>`
    +AN.bigChart(r,{label:'Biểu đồ tiến bộ cá nhân'});
};
AN.personalHtml=function(s){
  const d=AN.personal(s);
  if(d.error)return `<section class="an-shell">${AN.headerHtml('Hành trình học tập','Theo dõi điểm, bài học và thành tích của bạn',null)}<div class="an-empty">${icon('alert')}<p>${esc(d.message)}</p></div></section>`;
  const r=d.row,a=d.agg;
  const card=(cls,ic,val,label,desc)=>`<div class="an-card an-card-${cls}"><span class="an-card-ic">${icon(ic)}</span><div class="an-card-main"><div class="an-card-val">${val}</div><div class="an-card-label">${label}</div><div class="an-card-desc">${desc}</div></div></div>`;
  const compare=a&&a.classAvg!=null&&r.avg!=null
    ?(r.avg>=a.classAvg?`Bạn đang cao hơn mức trung bình lớp ${AN.num(r.avg-a.classAvg)} điểm.`:`Mức trung bình lớp cao hơn bạn ${AN.num(a.classAvg-r.avg)} điểm — một mục tiêu gần để hướng tới, không phải thước đo năng lực.`)
    :'Chưa đủ điểm để so với mức trung bình lớp.';
  return `<section class="an-shell" id="an-my-root">
    ${AN.headerHtml('Hành trình học tập','Tiến trình học tập của '+(d.u.name||'bạn')+(d.cls?' · Lớp '+d.cls.name:''),d.last)}
    ${(d.demo&&d.demo.active)||(a&&a.demo&&a.demo.active)?`<div class="an-demo-banner an-demo-banner-sm" data-an-demo-banner>${AN.demoChip()}<p>Dữ liệu mẫu phục vụ trình diễn — xóa được, không phải điểm thật.${d.demo&&d.demo.active?' Biểu đồ và số liệu của bạn đang gồm sự kiện demo có nhãn rõ.':''}${a&&a.demo&&a.demo.active?' Số tổng hợp lớp cũng đang gồm dữ liệu demo.':''} Điểm chính thức, XP và xếp hạng không đổi.</p></div>`:''}
    <div class="an-cards an-cards-3">
      ${card('total','book',r.lessonsDone+'/'+r.lessonsTotal,'Bài học hoàn thành','Đánh dấu hoàn thành trong bài học')}
      ${card('avg','file',r.tests,'Bài kiểm tra','Kiểm tra lớp + kiểm tra bài học')}
      ${card('up','chart',AN.num(r.avg),'Điểm trung bình',r.n+' sự kiện chấm điểm, thang 10'+(d.demo&&d.demo.active?' · gồm dữ liệu demo':''))}
      ${card('stable','trophy',d.games.points,'Tổng điểm trò chơi',d.games.plays?d.games.plays+' lượt chơi đã ghi nhận':'Chưa có lượt chơi nào')}
      ${card('care','award',d.badges,'Huy hiệu','Huy hiệu thành tích + trò chơi/bài học')}
      ${card('total','flame',d.streak,'Chuỗi ngày học',d.studyDays+' ngày có hoạt động học')}
    </div>
    <div class="an-panel">
      <div class="an-toolbar"><h3>${icon('activity')} Biểu đồ tiến bộ của bạn</h3>
        <div class="an-tools"><label class="an-field"><span>Thời gian</span><select data-an="my-period">
          ${[['7','7 ngày gần nhất'],['30','30 ngày gần nhất'],['all','Tất cả']].map(o=>`<option value="${o[0]}" ${AN._my.period===o[0]?'selected':''}>${o[1]}</option>`).join('')}
        </select></label></div></div>
      <div data-an-my-chart>${AN.myChartHtml(s)}</div>
    </div>
    <div class="an-panel">
      <h3 class="an-panel-title">${icon('users')} Tổng quan lớp (số liệu tổng hợp)</h3>
      ${a?`<div class="an-mini-cards">
          <div><b>${a.students}</b><span>Sinh viên trong lớp</span></div>
          <div><b>${AN.num(a.classAvg)}</b><span>Điểm TB lớp (${a.withData} SV có điểm)</span></div>
          <div><b>${a.attAvg==null?'—':a.attAvg+'%'}</b><span>Chuyên cần TB lớp</span></div>
          <div><b>${a.up} · ${a.stable} · ${a.care}</b><span>Tiến bộ · Ổn định · Cần quan tâm</span></div>
        </div><p class="an-note">${esc(compare)} Phần này chỉ hiện con số tổng hợp của cả lớp, không hiện điểm hay tên của bất kỳ bạn học nào.</p>`
        :'<p class="an-note">Bạn chưa thuộc lớp nào nên chưa có số liệu tổng hợp lớp. Tham gia lớp trong mục Lớp của tôi.</p>'}
    </div>
    ${AN.formulaHtml()}
  </section>`;
};

/* ---------------- Thẻ tổng quan trên dashboard giảng viên ---------------- */
AN._dash={period:'30',open:false};
AN.dashHtml=function(s){
  const d=AN.classData(s,'all',AN._dash.period);
  if(d.error)return '';
  const st=d.stats;
  const expanded=AN._dash.open?`<div class="an-dash-body">
      ${d.rows.length?`<div class="an-table-wrap an-table-wrap-sm" tabindex="0"><table class="an-table">
        <thead><tr><th>Họ tên</th><th>Tiến bộ</th><th class="an-r">Điểm TB</th><th class="an-r">Thay đổi</th><th>Xu hướng</th></tr></thead>
        <tbody>${AN.filterRows(d.rows,{q:'',trend:'all',score:'all',sort:'name'}).map(r=>`<tr class="an-row" data-an-student="${esc(r.u.id)}" tabindex="0"><td class="an-name" title="${esc(r.u.email||'')}"><b>${esc(r.u.name)}</b><span class="an-sub">${r.hasDemo?AN.demoChip(true)+' ':''}${esc(r.code)}</span></td><td>${AN.sparkline(r)}</td><td class="an-r an-avg">${AN.num(r.avg)}</td><td class="an-r an-delta an-delta-${r.trend}">${AN.deltaText(r.delta)}</td><td>${AN.badge(r.trend)}</td></tr>`).join('')}</tbody></table></div>`
      :'<p class="an-note">Lớp chưa có sinh viên đang hoạt động.</p>'}
      <p class="an-note">${esc(AN.periodLabel(AN._dash.period))} · ${st.insufficient} sinh viên chưa đủ dữ liệu xu hướng (cần ≥ ${AN.MIN_EVENTS} sự kiện chấm điểm ở ≥ ${AN.MIN_DAYS} ngày).${d.demo&&d.demo.active?' Đang gồm dữ liệu demo có nhãn rõ.':''} <a class="an-link" href="#/analytics">Mở trang phân tích đầy đủ ${icon('arrowR')}</a></p>
    </div>`:'';
  return `<section class="an-shell an-dash" id="an-dash-root">
    <div class="an-dash-head">
      <div><h3>${icon('chart')} TIẾN BỘ CỦA LỚP</h3>
      <p>${esc(d.chosen.map(c=>c.name).join(' · '))}${d.demo&&d.demo.active?' · '+AN.demoChip(true)+' Dữ liệu mẫu trình diễn, không phải điểm thật':''} · <span data-an-today>${esc(AN.todayText())}</span>${d.last?' · Cập nhật lần cuối: '+esc(NG.fmtTime(d.last))+' · '+esc(NG.fmtDate(d.last)):' · Chưa có dữ liệu học tập'}</p></div>
      <div class="an-tools">
        <label class="an-field"><span>Thời gian</span><select data-an="dash-period">
          ${[['7','7 ngày gần nhất'],['30','30 ngày gần nhất'],['all','Tất cả']].map(o=>`<option value="${o[0]}" ${AN._dash.period===o[0]?'selected':''}>${o[1]}</option>`).join('')}
        </select></label>
        <button type="button" class="an-btn" data-an="dash-toggle" aria-expanded="${AN._dash.open}">${AN._dash.open?'Thu gọn':'Xem tiến độ'}</button>
      </div>
    </div>
    ${AN.cardsHtml(d)}
    ${expanded}
  </section>`;
};
/* Bọc dashboard GV: chỉ THÊM CUỐI sau notify/ui6, lỗi ở đây không được
   làm hỏng dashboard cũ. */
(function(){
  const base=VIEWS.tdashboard;
  if(typeof base!=='function')return;
  VIEWS.tdashboard=async(p,s)=>{
    const html=await base(p,s);
    try{return html+AN.dashHtml(s)}
    catch(e){console.warn('AN dashboard',e);return html}
  };
})();

/* ---------------- Sự kiện (một listener ủy quyền duy nhất) ---------------- */
AN._refreshClass=function(parts){
  const root=$('#an-class-root');if(!root)return;
  const s=getSession(),d=AN.classData(s,AN._cls.classId,AN._cls.period);
  if(d.error){root.outerHTML=AN.classPageHtml(s);return}
  if(parts!=='results'){
    const b=$('[data-an-demo-banner]',root);if(b)b.outerHTML=AN.demoBannerHtml(d);
    const c=$('[data-an-cards]',root);if(c)c.innerHTML=AN.cardsHtml(d);
    const l=$('[data-an-last] span',root);
    if(l)l.textContent=d.last?'Cập nhật lần cuối: '+NG.fmtTime(d.last)+' · '+NG.fmtDate(d.last):'Chưa có dữ liệu học tập nào';
  }
  const r=$('[data-an-results]',root);if(r)r.innerHTML=AN.tableHtml(d,AN._cls);
};
AN._refreshDash=function(){
  const root=$('#an-dash-root');if(!root)return;
  try{root.outerHTML=AN.dashHtml(getSession())}catch(e){console.warn('AN dashboard',e)}
};
document.addEventListener('change',e=>{
  const el=e.target.closest&&e.target.closest('[data-an]');if(!el)return;
  const k=el.getAttribute('data-an');
  if(k==='cls-period'){AN._cls.period=el.value;AN._refreshClass()}
  else if(k==='cls-class'){AN._cls.classId=el.value;AN._refreshClass()}
  else if(k==='cls-trend'){AN._cls.trend=el.value;AN._refreshClass('results')}
  else if(k==='cls-score'){AN._cls.score=el.value;AN._refreshClass('results')}
  else if(k==='cls-sort'){AN._cls.sort=el.value;AN._refreshClass('results')}
  else if(k==='dash-period'){AN._dash.period=el.value;AN._refreshDash()}
  else if(k==='my-period'){
    AN._my.period=el.value;
    const c=$('[data-an-my-chart]');if(c)c.innerHTML=AN.myChartHtml(getSession());
  }
});
document.addEventListener('input',e=>{
  const el=e.target.closest&&e.target.closest('[data-an="cls-q"]');if(!el)return;
  AN._cls.q=el.value;AN._refreshClass('results');   /* chỉ bảng vẽ lại → không mất con trỏ */
});
AN._refreshClassPage=function(){
  const root=$('#an-class-root');if(!root)return;
  root.outerHTML=AN.classPageHtml(getSession());
};
AN._demoScopeText=function(s){
  if(AN._cls.classId&&AN._cls.classId!=='all'){
    const c=(NG.db().classes||[]).find(x=>x.id===AN._cls.classId);
    return 'lớp '+(c?c.name:AN._cls.classId);
  }
  return s&&s.role==='admin'?'tất cả các lớp':'tất cả lớp bạn phụ trách';
};
document.addEventListener('click',e=>{
  const dc=e.target.closest&&e.target.closest('[data-an="demo-create"]');
  if(dc){
    try{
      const r=AN.generateDemo(getSession(),AN._cls.classId);
      if(r.error){toast(r.message,'error');return}
      toast('Đã tạo dữ liệu tiến độ demo cho '+r.students+' sinh viên ('+r.count
        +' sự kiện mẫu, có nhãn Demo). Điểm thật không đổi.','success');
      AN._refreshClassPage();
    }catch(err){toast((err&&err.message)||'Không tạo được dữ liệu demo.','error')}
    return;
  }
  const dd=e.target.closest&&e.target.closest('[data-an="demo-delete"]');
  if(dd){
    const s=getSession();
    openConfirm('Xóa dữ liệu demo?',
      'Toàn bộ sự kiện demo của '+AN._demoScopeText(s)
      +' sẽ bị xóa sạch khỏi bảng Tiến bộ của lớp và không tự tạo lại. '
      +'Dữ liệu học tập thật, điểm chính thức, XP và xếp hạng không bị ảnh hưởng.',
      ()=>{
        const r=AN.deleteDemo(s,AN._cls.classId);
        if(r.error){toast(r.message,'error');return}
        toast('Đã xóa '+r.removed+' sự kiện demo. Bảng chỉ còn dữ liệu học tập thật.','success');
        AN._refreshClassPage();
      },'Xóa dữ liệu demo');
    return;
  }
  const t=e.target.closest&&e.target.closest('[data-an="dash-toggle"]');
  if(t){AN._dash.open=!AN._dash.open;AN._refreshDash();return}
  const sb=e.target.closest&&e.target.closest('[data-an="sort-score"]');
  if(sb){
    AN._cls.sort=AN._cls.sort==='score-desc'?'score-asc':'score-desc';
    const sel=$('[data-an="cls-sort"]');if(sel)sel.value=AN._cls.sort;
    AN._refreshClass('results');return;
  }
  const row=e.target.closest&&e.target.closest('[data-an-student]');
  if(row)AN.openDetail(row.getAttribute('data-an-student'));
});
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const row=e.target.closest&&e.target.closest('[data-an-student]');
  if(row&&e.target===row){e.preventDefault();AN.openDetail(row.getAttribute('data-an-student'))}
});
/* Ngày hiện tại tự cập nhật (qua nửa đêm giờ VN cũng đúng), không ghi cứng */
setInterval(()=>{$$('[data-an-today]').forEach(el=>{el.textContent=AN.todayText()})},30000);

/* ---------------- Route ---------------- */
NG.registerRoute('analytics',{
  roles:['teacher','admin'],label:'Tiến bộ lớp',icon:'activity',
  title:'Tiến bộ của lớp',after:'tprogress',
  view:async(p,s)=>AN.classPageHtml(s)
});
NG.registerRoute('myprogress',{
  roles:['student'],label:'Hành trình học tập',icon:'activity',
  title:'Hành trình học tập',after:'progress',
  view:async(p,s)=>AN.personalHtml(s)
});
