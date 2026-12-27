'use strict';
/* =====================================================================
   NetWiz — Khu thống kê Dashboard giảng viên (teacher-stats.js)
   Nạp CUỐI index.html nên bọc ngoài cùng VIEWS/BINDS.tdashboard.

   Phạm vi số liệu (ghi rõ trên UI, đối chiếu được với DB):
   - Chỉ lớp giảng viên phụ trách (classes.teacherId === session.id).
   - Chỉ BÀI TẬP giao cho lớp đang chọn: bài riêng của lớp
     (assignments.classId = lớp) + bài chung không gắn lớp
     (assignments.classId rỗng — sinh viên lớp nào cũng thấy, xem
     CW.visible trong classwork.js). KHÔNG gồm quiz tự luyện, kiểm tra
     bài học, bài kiểm tra hay điểm trò chơi.
   - Bài nộp tính theo sinh viên HIỆN thuộc lớp và ngày nộp createdAt.
   - Lọc thời gian (giờ Asia/Ho_Chi_Minh, theo ngày nộp):
       Tuần   = 7 ngày gần nhất (hôm nay + 6 ngày trước)
       Tháng  = 30 ngày gần nhất
       Học kỳ = từ mốc bắt đầu học kỳ của lớp demo; lớp thật chưa có
                trường mốc học kỳ nên tính từ ngày tạo lớp (ghi rõ UI)
       Toàn bộ = mọi bài nộp còn lưu
   - Sĩ số là sĩ số hiện tại của lớp (không theo thời gian); thẻ ghi
     kèm số sinh viên đã nộp trong phạm vi thời gian đang lọc.

   Dữ liệu DEMO (Lê cho phép tạo số liệu mẫu để trình diễn):
   - Toàn bộ bản ghi demo (lớp/sinh viên/bài tập/bài nộp, đều gắn
     demo:true, source:'teacher-stats-demo') nằm RIÊNG trong
     db.tsDemo.byTeacher[teacherId] — không ghi vào users/classes/
     assignments/submissions thật nên không lọt sang Lớp của tôi,
     Chấm bài, Tiến bộ của lớp hay bất kỳ trang thật nào, và không
     đụng điểm chính thức. Khu thống kê là nơi duy nhất đọc nó.
   - Độc lập hoàn toàn với dữ liệu tiến độ demo của bảng Tiến bộ lớp
     (db.anDemoEvents, analytics.js): hai bộ không đọc lẫn nhau.
   - Mặc định: lần đầu vào Dashboard, nếu dữ liệu thật của giảng viên
     trống/ít (<5 bài nộp bài tập) thì tự tạo demo và mở ở chế độ Demo
     CÓ NHÃN; dữ liệu thật đủ thì mở ở chế độ Thật. Giảng viên chuyển
     Thật/Demo bằng công tắc; xóa demo xong không tự bật lại (lưu
     trạng thái 'off' + lựa chọn chế độ theo giảng viên).
   - Seed cố định: tạo lại thay thế bộ cũ, không nhân đôi.
   ===================================================================== */
(function(){
const NWTS={};
window.NWTS=NWTS;
const DAY=86400000;
const TZ='Asia/Ho_Chi_Minh';
const PERIODS=[['all','Toàn bộ'],['week','Tuần'],['month','Tháng'],['semester','Học kỳ']];
NWTS.PERIODS=PERIODS;
NWTS.DEMO_SOURCE='teacher-stats-demo';
const isDemoRec=x=>!!x&&(x.demo===true||x.source===NWTS.DEMO_SOURCE);

/* ---------------- Ngày giờ Asia/Ho_Chi_Minh ---------------- */
const dtf=opts=>new Intl.DateTimeFormat('vi-VN',{timeZone:TZ,...opts});
NWTS.fmtDate=t=>t==null||t===''?'—':dtf({day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(t));
NWTS.fmtDateTime=t=>t==null||t===''?'—':dtf({hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(t))+' · '+NWTS.fmtDate(t);
function vnParts(t){
  const p={};
  new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'})
    .formatToParts(new Date(t)).forEach(x=>{p[x.type]=+x.value});
  return p;
}
/* 00:00 giờ VN của ngày chứa t (VN = UTC+7, không DST) */
function vnDayStart(t){
  const p=vnParts(t);
  return Date.UTC(p.year,p.month-1,p.day)-7*3600000;
}
NWTS.vnDayStart=vnDayStart;
/* Cửa sổ thời gian [from,to) theo ngày nộp */
NWTS.windowFor=function(period,cls,mode,now){
  now=now||Date.now();
  const today=vnDayStart(now),to=today+DAY;
  if(period==='week')return{from:today-6*DAY,to};
  if(period==='month')return{from:today-29*DAY,to};
  if(period==='semester'){
    if(mode==='demo'&&cls&&cls.semesterStart)return{from:cls.semesterStart,to};
    if(cls&&cls.createdAt)return{from:cls.createdAt,to};
    return{from:-Infinity,to};
  }
  return{from:-Infinity,to:Infinity};
};
NWTS.periodLabel=p=>(PERIODS.find(x=>x[0]===p)||PERIODS[0])[1];
function periodDefText(period,cls,mode,win){
  const range=win&&isFinite(win.from)?` (${NWTS.fmtDate(win.from)} – ${NWTS.fmtDate(Date.now())})`:'';
  if(period==='week')return 'Tuần = 7 ngày gần nhất'+range;
  if(period==='month')return 'Tháng = 30 ngày gần nhất'+range;
  if(period==='semester'){
    if(mode==='demo')return 'Học kỳ = từ mốc bắt đầu học kỳ của lớp'+range;
    return 'Học kỳ = từ ngày tạo lớp'+range+' (hệ thống chưa lưu mốc học kỳ riêng cho lớp thật)';
  }
  return 'Toàn bộ = mọi bài nộp còn lưu trong hệ thống';
}
const fmtNum=v=>v==null||!isFinite(v)?'—':String(Math.round(v*10)/10).replace('.',',');
NWTS.fmtNum=fmtNum;

/* ---------------- Lựa chọn của giảng viên (localStorage theo GV) ---------------- */
const prefKey=uid=>'netwiz_ts_pref_'+uid;
function loadPref(uid){
  try{const p=JSON.parse(localStorage.getItem(prefKey(uid)));return p&&typeof p==='object'?p:null}
  catch(e){return null}
}
function savePref(uid,pref){
  try{localStorage.setItem(prefKey(uid),JSON.stringify(pref))}catch(e){/* hết quota: bỏ qua, vẫn xem được */}
}
NWTS.loadPref=loadPref;

/* ---------------- Dữ liệu demo: sinh / xóa ---------------- */
function hashStr(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){
  return function(){
    seed|=0;seed=seed+0x6D2B79F5|0;
    let t=Math.imul(seed^seed>>>15,1|seed);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return((t^t>>>14)>>>0)/4294967296;
  };
}
const DEMO_CLASSES=[
  {name:'CNTT-K17A',code:'k17a',subject:'Mạng máy tính',group:'Nhóm 01',room:'P.302 · Nhà B',size:42,mean:7.4,
   titles:['Bài tập 1: Phân tích mô hình OSI và quá trình đóng gói dữ liệu',
     'Bài tập 2: Chia subnet VLSM cho mạng doanh nghiệp nhiều phòng ban',
     'Bài tập 3: Cấu hình định tuyến tĩnh giữa ba mạng LAN',
     'Bài tập 4: So sánh TCP và UDP qua tình huống truyền dữ liệu thực tế',
     'Bài tập 5: Phân tích quá trình phân giải DNS và bắt tay ba bước TCP',
     'Bài tập 6: Thiết kế sơ đồ mạng LAN cho văn phòng hai tầng',
     'Bài tập 7: Kiểm tra kết nối và xử lý sự cố mất gói trong mạng nội bộ']},
  {name:'CNTT-K17B',code:'k17b',subject:'Mạng máy tính',group:'Nhóm 02',room:'P.205 · Nhà B',size:38,mean:6.9,
   titles:['Bài tập 1: Mô tả hành trình của gói tin qua các tầng OSI',
     'Bài tập 2: Tính địa chỉ mạng, broadcast và dải host khả dụng',
     'Bài tập 3: So sánh định tuyến tĩnh và định tuyến động RIP/OSPF',
     'Bài tập 4: Phân tích cơ chế truyền tin cậy và kiểm soát tắc nghẽn của TCP',
     'Bài tập 5: Mô phỏng quá trình truy vấn DNS đệ quy và lặp',
     'Bài tập 6: Quy hoạch địa chỉ IP cho hệ thống ba chi nhánh',
     'Bài tập 7: Đọc gói tin bằng Wireshark và nhận diện bất thường']},
  {name:'ATTT-K16A',code:'k16a',subject:'An toàn mạng',group:'Nhóm 01',room:'P.401 · Nhà C',size:32,mean:7.8,
   titles:['Bài tập 1: Nhận diện các mối đe dọa bảo mật trong mạng doanh nghiệp',
     'Bài tập 2: Cấu hình tường lửa lọc gói tin theo địa chỉ và cổng',
     'Bài tập 3: Phân tích nhật ký truy cập và phát hiện đăng nhập bất thường',
     'Bài tập 4: Thiết kế chính sách mật khẩu và xác thực hai lớp',
     'Bài tập 5: Mô phỏng tấn công giả mạo ARP trong mạng LAN',
     'Bài tập 6: Lập kế hoạch sao lưu và khôi phục dữ liệu cho máy chủ']}
];
const HO=['Nguyễn','Trần','Lê','Phạm','Hoàng','Huỳnh','Vũ','Đặng','Bùi','Đỗ','Hồ','Ngô','Dương','Lý'];
const DEM=['Văn','Thị','Minh','Thu','Quốc','Thanh','Đức','Phương','Hữu','Khánh','Tuấn','Ngọc'];
const TEN=['An','Bình','Chi','Dũng','Hà','Hải','Hương','Khanh','Linh','Long','Mai','Nam','Ngọc','Phúc','Quân','Sơn','Thảo','Trang','Tuấn','Vy','Yến','Đạt','Hiếu','Khoa','Lan','Mạnh','Nhi','Phong','Quyên','Thịnh'];
function semesterLabel(start){
  const p=vnParts(start);
  if(p.month>=8)return 'Học kỳ 1 · '+p.year+'–'+(p.year+1);
  if(p.month>=2)return 'Học kỳ 2 · '+(p.year-1)+'–'+p.year;
  return 'Học kỳ 1 · '+(p.year-1)+'–'+p.year;
}
/* Sinh bộ demo cố định (seed theo giảng viên) với mốc ngày tính từ hôm
   nay để lọc Tuần/Tháng/Học kỳ có ý nghĩa. Chỉ ghi db.tsDemo. */
NWTS.buildDemo=function(s,now){
  now=now||Date.now();
  const rand=rng(hashStr('teacher-stats-demo:'+s.id));
  const today=vnDayStart(now);
  const semesterStart=today-91*DAY;
  const semLabel=semesterLabel(semesterStart);
  const classes=[],students=[],assignments=[],submissions=[];
  const deadlineOff=[-98,-77,-56,-35,-14,-3,7];
  DEMO_CLASSES.forEach((spec,ci)=>{
    const cid='tsd-'+s.id+'-c'+(ci+1);
    classes.push({id:cid,name:spec.name,subject:spec.subject,group:spec.group,
      semester:semLabel,semesterStart,room:spec.room,teacherId:s.id,
      code:'DEMO0'+(ci+1),description:'Lớp mẫu trình diễn của khu thống kê Dashboard (dữ liệu demo).',
      joinOpen:false,createdAt:semesterStart,demo:true,source:NWTS.DEMO_SOURCE});
    const roster=[];
    for(let i=0;i<spec.size;i++){
      const name=HO[(i*5+ci*3)%HO.length]+' '+DEM[(i*7+ci)%DEM.length]+' '+TEN[(i*11+ci*7)%TEN.length];
      const stu={id:'tsd-'+s.id+'-c'+(ci+1)+'-s'+(i+1),name,
        email:spec.code+'.sv'+String(i+1).padStart(2,'0')+'@demo.netwiz.edu.vn',
        role:'student',status:'active',classId:cid,
        createdAt:semesterStart+Math.floor(rand()*10)*DAY,
        demo:true,source:NWTS.DEMO_SOURCE};
      students.push(stu);
      roster.push({stu,ability:(rand()+rand()-1)*1.3,diligence:rand()});
    }
    spec.titles.forEach((title,ai)=>{
      const off=deadlineOff[ai];
      const deadline=today+off*DAY+17*3600000;
      const aid='tsd-'+s.id+'-c'+(ci+1)+'-a'+(ai+1);
      assignments.push({id:aid,title,
        description:'Đề bài mẫu trình diễn (dữ liệu demo) — '+spec.subject+', lớp '+spec.name+'.',
        deadline,createdAt:deadline-10*DAY,classId:cid,teacherId:s.id,
        allowResubmit:true,allowLate:true,links:[],files:[],
        demo:true,source:NWTS.DEMO_SOURCE});
      const pSubmit=off>0?0.38:off>=-7?0.70:off>=-21?0.83:off>=-42?0.86:off>=-63?0.89:off>=-84?0.91:0.93;
      const pGraded=off>0?0.30:off>=-7?0.55:off>=-21?0.88:off>=-42?0.92:0.97;
      roster.forEach((r,si)=>{
        if(rand()>Math.min(0.99,pSubmit+(r.diligence-0.5)*0.18))return;
        let createdAt;
        if(off>0)createdAt=now-Math.floor(rand()*5*DAY)-3600000;
        else{
          createdAt=deadline-Math.floor(rand()*4*DAY)-Math.floor(rand()*10)*3600000;
          if(rand()<0.12)createdAt=deadline+Math.floor(rand()*2*DAY)+3600000; /* nộp muộn */
        }
        if(createdAt>now-1800000)createdAt=now-1800000-Math.floor(rand()*3600000);
        const graded=rand()<pGraded;
        let score=null,gradedAt=null,feedback='';
        if(graded){
          const raw=spec.mean+r.ability+(rand()+rand()-1)*1.7;
          score=Math.max(2,Math.min(10,Math.round(raw*2)/2));
          gradedAt=Math.min(now-600000,createdAt+(1+Math.floor(rand()*3))*DAY);
          if(gradedAt<createdAt)gradedAt=createdAt+3600000;
          feedback=score>=8?'Bài làm tốt, trình bày rõ ràng (nhận xét demo).'
            :score>=6?'Đạt yêu cầu, cần bổ sung ví dụ minh họa (nhận xét demo).'
            :'Cần xem lại phần lý thuyết nền trước khi làm lại (nhận xét demo).';
        }
        submissions.push({id:'tsd-'+s.id+'-c'+(ci+1)+'-sub'+(ai+1)+'-'+(si+1),
          userId:r.stu.id,type:'assignment',refId:aid,refTitle:title,classId:cid,
          content:'Nội dung bài làm mẫu trình diễn (dữ liệu demo).',answers:null,
          score,status:graded?'graded':'pending',feedback,createdAt,gradedAt,
          gradedBy:graded?s.id:null,late:createdAt>deadline,
          attempts:rand()<0.15?2:1,demo:true,source:NWTS.DEMO_SOURCE});
      });
    });
  });
  return{state:'on',generatedAt:now,teacherId:s.id,classes,students,assignments,submissions};
};
function datasetOf(db,uid){
  const d=db&&db.tsDemo&&db.tsDemo.byTeacher?db.tsDemo.byTeacher[uid]:null;
  return d&&d.state==='on'&&Array.isArray(d.classes)?d:null;
}
NWTS.datasetOf=datasetOf;
NWTS.generateDemo=function(s){
  const db=dbRead();
  const ds=NWTS.buildDemo(s,Date.now());
  db.tsDemo=db.tsDemo&&typeof db.tsDemo==='object'?db.tsDemo:{};
  db.tsDemo.byTeacher=db.tsDemo.byTeacher&&typeof db.tsDemo.byTeacher==='object'?db.tsDemo.byTeacher:{};
  db.tsDemo.byTeacher[s.id]=ds; /* thay thế bộ cũ: tạo lại không nhân đôi */
  mockApi._save(db);
  const pref=loadPref(s.id)||{};
  pref.mode='demo';savePref(s.id,pref);
  return ds;
};
NWTS.deleteDemo=function(s){
  const db=dbRead();
  db.tsDemo=db.tsDemo&&typeof db.tsDemo==='object'?db.tsDemo:{};
  db.tsDemo.byTeacher=db.tsDemo.byTeacher&&typeof db.tsDemo.byTeacher==='object'?db.tsDemo.byTeacher:{};
  db.tsDemo.byTeacher[s.id]={state:'off',deletedAt:Date.now()}; /* mộ bia: không tự bật lại */
  mockApi._save(db);
  const pref=loadPref(s.id)||{};
  pref.mode='real';savePref(s.id,pref);
};

/* ---------------- Phạm vi dữ liệu thật ---------------- */
function realClasses(db,s){
  return (db.classes||[]).filter(c=>c.teacherId===s.id&&!isDemoRec(c));
}
function realData(db,s,cls){
  const roster=(db.users||[]).filter(u=>u.role==='student'&&u.classId===cls.id&&!isDemoRec(u));
  const rosterIds=new Set(roster.map(u=>u.id));
  const assignments=(db.assignments||[])
    .filter(a=>!isDemoRec(a)&&(!a.classId||a.classId===cls.id))
    .sort((a,b)=>(a.deadline||0)-(b.deadline||0));
  const aIds=new Set(assignments.map(a=>a.id));
  const submissions=(db.submissions||[]).filter(x=>
    !isDemoRec(x)&&x.type==='assignment'&&aIds.has(x.refId)&&rosterIds.has(x.userId));
  return{roster,assignments,submissions};
}
function demoData(ds,cls){
  const roster=(ds.students||[]).filter(u=>u.classId===cls.id);
  const assignments=(ds.assignments||[]).filter(a=>a.classId===cls.id)
    .sort((a,b)=>(a.deadline||0)-(b.deadline||0));
  const aIds=new Set(assignments.map(a=>a.id));
  const rosterIds=new Set(roster.map(u=>u.id));
  const submissions=(ds.submissions||[]).filter(x=>aIds.has(x.refId)&&rosterIds.has(x.userId));
  return{roster,assignments,submissions};
}
/* Dữ liệu thật có "ít" không (để mặc định mở demo trình diễn)? */
function realIsSparse(db,s){
  const mine=realClasses(db,s);
  if(!mine.length)return true;
  const rosterIds=new Set((db.users||[])
    .filter(u=>u.role==='student'&&mine.some(c=>c.id===u.classId)).map(u=>u.id));
  const aIds=new Set((db.assignments||[])
    .filter(a=>!isDemoRec(a)&&(!a.classId||mine.some(c=>c.id===a.classId))).map(a=>a.id));
  const n=(db.submissions||[]).filter(x=>!isDemoRec(x)&&x.type==='assignment'
    &&aIds.has(x.refId)&&rosterIds.has(x.userId)).length;
  return n<5;
}
NWTS.realIsSparse=realIsSparse;

/* ---------------- Trạng thái hiện tại ---------------- */
NWTS.resolve=function(s){
  let db=dbRead();
  let pref=loadPref(s.id);
  let ds=datasetOf(db,s.id);
  let mode;
  if(pref&&(pref.mode==='demo'||pref.mode==='real')){
    mode=pref.mode==='demo'&&ds?'demo':'real'; /* demo đã bị xóa nơi khác → về thật, không tự tạo lại */
  }else if(ds){
    mode='demo';
  }else if(db.tsDemo&&db.tsDemo.byTeacher&&db.tsDemo.byTeacher[s.id]
      &&db.tsDemo.byTeacher[s.id].state==='off'){
    mode='real';
  }else if(realIsSparse(db,s)){
    ds=NWTS.generateDemo(s); /* lần đầu + dữ liệu thật trống/ít → demo có nhãn */
    db=dbRead();pref=loadPref(s.id);mode='demo';
  }else{
    mode='real';
  }
  if(!pref){pref={mode};savePref(s.id,pref)}
  else if(pref.mode!==mode){pref.mode=mode;savePref(s.id,pref)}
  const period=PERIODS.some(p=>p[0]===pref.period)?pref.period:'all';
  const classes=mode==='demo'?(ds?ds.classes:[]):realClasses(db,s);
  const savedId=pref.classId&&pref.classId[mode];
  const cls=classes.find(c=>c.id===savedId)||classes[0]||null;
  return{mode,period,classes,cls,db,dataset:ds,pref};
};
function persistChoice(s,state,patch){
  const pref=loadPref(s.id)||{};
  Object.assign(pref,patch);
  pref.classId=Object.assign({},pref.classId);
  if(state.cls)pref.classId[state.mode]=state.cls.id;
  savePref(s.id,pref);
}

/* ---------------- Tính số liệu (một nguồn duy nhất cho thẻ + biểu đồ) ---------------- */
NWTS.compute=function(state,now){
  now=now||Date.now();
  const cls=state.cls;
  if(!cls)return null;
  const data=state.mode==='demo'?demoData(state.dataset,cls):realData(state.db,state.session,cls);
  const win=NWTS.windowFor(state.period,cls,state.mode,now);
  const subs=data.submissions.filter(x=>x.createdAt>=win.from&&x.createdAt<win.to);
  const graded=subs.filter(x=>x.status==='graded'&&x.score!=null);
  const pending=subs.filter(x=>x.status!=='graded'||x.score==null);
  const avg=graded.length?graded.reduce((a,x)=>a+x.score,0)/graded.length:null;
  const buckets=[{label:'0–4',n:0},{label:'4–6',n:0},{label:'6–8',n:0},{label:'8–10',n:0}];
  graded.forEach(x=>{buckets[x.score<4?0:x.score<6?1:x.score<8?2:3].n++});
  const perAssign=data.assignments.map(a=>{
    const mine=subs.filter(x=>x.refId===a.id);
    const g=mine.filter(x=>x.status==='graded'&&x.score!=null).length;
    return{a,graded:g,pending:mine.length-g,submitted:mine.length,
      notYet:Math.max(0,data.roster.length-mine.length)};
  });
  return{cls,mode:state.mode,period:state.period,win,
    roster:data.roster,assignments:data.assignments,
    subsAll:data.submissions,subs,graded,pending,avg,buckets,perAssign,
    activeStudents:new Set(subs.map(x=>x.userId)).size};
};

/* ---------------- Hiển thị khu thống kê ---------------- */
function classMeta(c){
  const bits=[];
  if(c.subject)bits.push(c.subject);
  if(c.group)bits.push(c.group);
  if(c.semester)bits.push(c.semester);
  if(c.room)bits.push(c.room);
  return bits.join(' · ');
}
function classOptionLabel(c){
  const meta=classMeta(c);
  return 'Lớp '+c.name+(meta?' — '+meta:'');
}
function demoChip(){return '<span class="ts-demo-chip">'+icon('zap')+'Dữ liệu demo</span>'}
function scopeText(state,calc){
  const c=calc.cls;
  const meta=classMeta(c);
  const base=state.mode==='demo'
    ?'Bài tập của lớp demo đang chọn'
    :'Bài tập giao cho lớp (bài riêng của lớp + bài chung toàn trường)';
  return 'Lớp '+c.name+(meta?' · '+meta:'')+' · '+base
    +' · không gồm quiz tự luyện · theo ngày nộp, giờ Asia/Ho_Chi_Minh · '
    +periodDefText(state.period,c,state.mode,calc.win)+'.';
}
function cardHtml(kind,iconName,value,label,sub,attrs){
  return '<button type="button" class="ts-card" data-ts-detail="'+kind+'" '+attrs
    +' title="Bấm để xem chi tiết">'
    +'<span class="ts-card-ico ts-ico-'+kind+'">'+icon(iconName)+'</span>'
    +'<span class="ts-card-main"><span class="ts-card-val">'+esc(value)+'</span>'
    +'<span class="ts-card-lbl">'+esc(label)+'</span>'
    +'<span class="ts-card-sub">'+esc(sub)+'</span></span>'
    +'<span class="ts-card-go">'+icon('arrowR')+'</span></button>';
}
function distChartHtml(state,calc){
  const total=calc.graded.length;
  const head='<div class="ts-chart-head"><h4>'+icon('chart')+' Phổ điểm — Lớp '+esc(calc.cls.name)+'</h4>'
    +'<span class="ts-chart-sub">'+total+' bài đã chấm · '+esc(NWTS.periodLabel(state.period).toLowerCase())
    +' · khoảng [0,4) [4,6) [6,8) [8,10]</span></div>';
  if(!total){
    return head+'<div class="ts-empty">'+icon('chart')
      +'<b>Chưa có bài đã chấm trong phạm vi này</b>'
      +'<span>'+(calc.subs.length
        ?'Có '+calc.subs.length+' bài đã nộp trong phạm vi nhưng chưa bài nào được chấm. Chấm bài xong phổ điểm sẽ hiện tại đây.'
        :'Chưa có bài nộp nào trong phạm vi thời gian đang lọc. Thử mở rộng khoảng thời gian hoặc chờ sinh viên nộp bài.')
      +'</span></div>';
  }
  const max=Math.max(...calc.buckets.map(b=>b.n),1);
  const W=520,H=210,base=168,top=34,colW=92,gap=(W-colW*4)/5;
  const bars=calc.buckets.map((b,i)=>{
    const h=Math.max(3,(base-top)*b.n/max);
    const x=gap+i*(colW+gap),y=base-h;
    const pct=Math.round(b.n/total*100);
    return '<g class="ts-dist-col" data-ts-bucket="'+esc(b.label)+'" data-ts-count="'+b.n+'">'
      +'<rect class="ts-dist-bar ts-dist-'+i+'" x="'+x+'" y="'+y+'" width="'+colW+'" height="'+h+'" rx="8"></rect>'
      +'<text class="ts-dist-val" x="'+(x+colW/2)+'" y="'+(y-8)+'" text-anchor="middle">'+b.n+' bài · '+pct+'%</text>'
      +'<text class="ts-dist-lbl" x="'+(x+colW/2)+'" y="'+(base+22)+'" text-anchor="middle">'+esc(b.label)+' điểm</text></g>';
  }).join('');
  return head
    +'<svg class="ts-dist-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'
    +esc('Phổ điểm lớp '+calc.cls.name+': '+calc.buckets.map(b=>b.label+' điểm có '+b.n+' bài').join(', '))+'">'
    +'<line class="ts-axis" x1="8" y1="'+base+'" x2="'+(W-8)+'" y2="'+base+'"></line>'+bars+'</svg>'
    +'<p class="ts-chart-note">Chỉ tính bài tập đã chấm trong phạm vi đang lọc. Bấm thẻ Điểm trung bình để xem danh sách bài đã chấm'
    +(state.mode==='real'?' hoặc mở <a href="#/analytics">Tiến bộ của lớp</a> để xem xu hướng.':'.')
    +'</p>';
}
function submitChartHtml(state,calc){
  const head='<div class="ts-chart-head"><h4>'+icon('file')+' Lượt nộp theo bài tập — Lớp '+esc(calc.cls.name)+'</h4>'
    +'<span class="ts-chart-sub">'+calc.assignments.length+' bài tập · sĩ số '+calc.roster.length
    +' · '+esc(NWTS.periodLabel(state.period).toLowerCase())+'</span></div>';
  if(!calc.assignments.length){
    return head+'<div class="ts-empty">'+icon('file')
      +'<b>Lớp chưa có bài tập nào</b><span>'
      +(state.mode==='demo'
        ?'Lớp demo này chưa có bài tập mẫu.'
        :'Giao bài tập cho lớp tại mục Quản lý bài tập để theo dõi lượt nộp tại đây.')
      +'</span>'
      +(state.mode==='real'?'<a class="btn btn-soft btn-sm" href="#/tassignments">'+icon('plus')+' Giao bài tập</a>':'')
      +'</div>';
  }
  if(!calc.roster.length){
    return head+'<div class="ts-empty">'+icon('users')
      +'<b>Lớp chưa có sinh viên</b><span>Thêm sinh viên vào lớp hoặc chia sẻ mã lớp để sinh viên tự tham gia, sau đó lượt nộp sẽ hiện tại đây.</span>'
      +(state.mode==='real'?'<a class="btn btn-soft btn-sm" href="#/tclass">'+icon('users')+' Xem lớp học</a>':'')
      +'</div>';
  }
  const H=168;
  const cols=calc.perAssign.map(p=>{
    const total=Math.max(1,calc.roster.length);
    const gh=H*p.graded/total,ph=H*p.pending/total,nh=H-gh-ph;
    const yG=H-gh,yP=yG-ph;
    const common=state.mode==='real'&&!p.a.classId;
    return '<button type="button" class="ts-col" data-ts-assign="'+esc(p.a.id)+'"'
      +' data-graded="'+p.graded+'" data-pending="'+p.pending+'" data-submitted="'+p.submitted+'"'
      +' title="'+esc(p.a.title+' — đã chấm '+p.graded+', chờ chấm '+p.pending
        +', chưa nộp trong phạm vi '+p.notYet+'/'+calc.roster.length+'. Bấm để xem chi tiết bài tập.')+'">'
      +'<span class="ts-col-val">'+p.submitted+'<small>/'+calc.roster.length+'</small></span>'
      +'<svg class="ts-col-svg" viewBox="0 0 56 '+H+'" preserveAspectRatio="none" aria-hidden="true">'
      +'<rect class="ts-seg-none" x="4" y="0" width="48" height="'+Math.max(0,nh)+'" rx="6"></rect>'
      +(ph>0?'<rect class="ts-seg-pending" x="4" y="'+yP+'" width="48" height="'+ph+'"></rect>':'')
      +(gh>0?'<rect class="ts-seg-graded" x="4" y="'+yG+'" width="48" height="'+gh+'" rx="6"></rect>':'')
      +'</svg>'
      +'<span class="ts-col-title">'+esc(p.a.title)+(common?' <em class="ts-common">(bài chung)</em>':'')+'</span>'
      +'<span class="ts-col-meta">Hạn '+esc(NWTS.fmtDate(p.a.deadline))+'</span>'
      +'</button>';
  }).join('');
  return head
    +'<div class="ts-cols" role="group" aria-label="Lượt nộp từng bài tập, bấm một cột để xem chi tiết">'+cols+'</div>'
    +'<div class="ts-legend">'
    +'<span><i class="ts-dot ts-dot-graded"></i>Đã chấm</span>'
    +'<span><i class="ts-dot ts-dot-pending"></i>Chờ chấm</span>'
    +'<span><i class="ts-dot ts-dot-none"></i>Chưa nộp trong phạm vi đang lọc</span>'
    +'<span class="ts-legend-note">Chiều cao cột = sĩ số lớp · bấm cột để xem chi tiết bài tập</span></div>';
}
NWTS.sectionHtml=function(state,calc){
  const demo=state.mode==='demo';
  const toolbar='<div class="ts-toolbar">'
    +'<div class="ts-title"><h3>'+icon('chart')+' Thống kê lớp học</h3>'
    +(demo?demoChip():'<span class="ts-real-chip">'+icon('check')+'Số liệu thật</span>')
    +'</div>'
    +'<div class="ts-controls">'
    +'<div class="ts-seg" role="group" aria-label="Chế độ dữ liệu">'
    +'<button type="button" data-ts-mode="real" class="'+(!demo?'active':'')+'" aria-pressed="'+(!demo)+'">Dữ liệu thật</button>'
    +'<button type="button" data-ts-mode="demo" class="'+(demo?'active':'')+'" aria-pressed="'+demo+'">Dữ liệu demo</button>'
    +'</div>'
    +(state.classes.length
      ?'<label class="ts-field"><span>Lớp</span><select id="ts-class-select" aria-label="Chọn lớp để xem thống kê">'
        +state.classes.map(c=>'<option value="'+esc(c.id)+'"'+(state.cls&&c.id===state.cls.id?' selected':'')+'>'
          +esc(classOptionLabel(c))+'</option>').join('')
        +'</select></label>'
      :'')
    +'<div class="ts-seg" role="group" aria-label="Lọc thời gian">'
    +PERIODS.map(p=>'<button type="button" data-ts-period="'+p[0]+'" class="'
      +(state.period===p[0]?'active':'')+'" aria-pressed="'+(state.period===p[0])+'">'+p[1]+'</button>').join('')
    +'</div></div></div>';
  let body='';
  if(demo){
    body+='<div class="ts-demo-banner"><div class="ts-demo-banner-main">'+demoChip()
      +'<p>Đang xem <b>số liệu mẫu trình diễn</b> của khu thống kê (sinh viên, bài tập và bài nộp demo lưu riêng, '
      +'tạo ngày '+esc(NWTS.fmtDate(state.dataset.generatedAt))+'). Số liệu này <b>không phải điểm thật</b>, '
      +'không vào điểm chính thức và không hiện ở các trang thật khác. Chuyển sang “Dữ liệu thật” để xem số liệu của lớp bạn.</p></div>'
      +'<div class="ts-demo-actions">'
      +'<button type="button" class="btn btn-ghost btn-sm" data-ts-demo-regen>'+icon('refresh')+' Tạo lại dữ liệu demo</button>'
      +'<button type="button" class="btn btn-ghost btn-sm ts-danger" data-ts-demo-delete>'+icon('trash')+' Xóa dữ liệu demo</button>'
      +'</div></div>';
  }
  if(!state.classes.length){
    body+='<div class="ts-empty ts-empty-lg">'+icon('grad')
      +'<b>Bạn chưa phụ trách lớp nào</b>'
      +'<span>Thống kê chỉ tính các lớp bạn chủ nhiệm để không trộn số liệu giữa các lớp. '
      +'Hãy tạo lớp mới hoặc chờ Admin phân công lớp cho bạn.</span>'
      +'<span class="ts-empty-actions"><a class="btn btn-primary btn-sm" href="#/tclass">'+icon('plus')+' Tạo / xem lớp học</a>'
      +(demo?'':'<button type="button" class="btn btn-soft btn-sm" data-ts-mode="demo">'+icon('zap')+' Xem thử dữ liệu demo</button>')
      +'</span></div>';
    return '<section class="ts-wrap" id="ts-root" data-ts-mode="'+state.mode+'" aria-label="Thống kê lớp học">'
      +toolbar+body+'</section>';
  }
  const periodTxt=NWTS.periodLabel(state.period).toLowerCase();
  const expected=calc.roster.length*calc.assignments.length;
  body+='<p class="ts-scope">'+esc(scopeText(state,calc))+'</p>'
    +'<div class="ts-cards">'
    +cardHtml('students','users',String(calc.roster.length),'Sinh viên của lớp',
      'Sĩ số hiện tại · '+calc.activeStudents+' SV đã nộp bài ('+periodTxt+')',
      'data-ts-card="students" data-value="'+calc.roster.length+'"')
    +cardHtml('submitted','inbox',String(calc.subs.length),'Bài đã nộp',
      'Trong phạm vi '+periodTxt+(expected?' · trên '+expected+' lượt kỳ vọng ('+calc.roster.length+' SV × '+calc.assignments.length+' bài)':''),
      'data-ts-card="submitted" data-value="'+calc.subs.length+'"')
    +cardHtml('avg','award',calc.avg==null?'—':fmtNum(calc.avg),'Điểm trung bình',
      calc.graded.length?('Từ '+calc.graded.length+' bài đã chấm ('+periodTxt+'), thang 10')
        :'Chưa có bài đã chấm trong phạm vi '+periodTxt,
      'data-ts-card="avg" data-value="'+(calc.avg==null?'':Math.round(calc.avg*100)/100)+'"')
    +cardHtml('pending','clock',String(calc.pending.length),'Bài chờ chấm',
      'Nộp trong phạm vi '+periodTxt+', chưa được chấm',
      'data-ts-card="pending" data-value="'+calc.pending.length+'"')
    +'</div>'
    +'<div class="ts-charts">'
    +'<div class="ts-chart-card" data-ts-chart="dist">'+distChartHtml(state,calc)+'</div>'
    +'<div class="ts-chart-card" data-ts-chart="submit">'+submitChartHtml(state,calc)+'</div>'
    +'</div>';
  return '<section class="ts-wrap" id="ts-root" data-ts-mode="'+state.mode+'" data-ts-class="'+esc(calc.cls.id)
    +'" data-ts-period-value="'+state.period+'" aria-label="Thống kê lớp học">'+toolbar+body+'</section>';
};

/* ---------------- Chi tiết khi bấm thẻ / cột ---------------- */
function studentName(calc,uid){
  const u=calc.roster.find(x=>x.id===uid);
  return u?u.name:'Ẩn danh';
}
function assignTitle(calc,refId){
  const a=calc.assignments.find(x=>x.id===refId);
  return a?a.title:'(Bài tập đã xóa)';
}
function subsTableHtml(calc,list){
  if(!list.length)return '<div class="ts-empty">'+icon('inbox')+'<b>Không có bài nộp nào trong phạm vi này</b></div>';
  const rows=[...list].sort((a,b)=>b.createdAt-a.createdAt).map(x=>
    '<tr><td><b>'+esc(studentName(calc,x.userId))+'</b></td>'
    +'<td>'+esc(assignTitle(calc,x.refId))+'</td>'
    +'<td>'+esc(NWTS.fmtDateTime(x.createdAt))+(x.late?' <span class="badge badge-red">Nộp muộn</span>':'')+'</td>'
    +'<td>'+(x.status==='graded'&&x.score!=null
      ?'<span class="badge badge-green">Đã chấm · '+fmtNum(x.score)+'/10</span>'
      :'<span class="badge badge-amber">Chờ chấm</span>')+'</td></tr>').join('');
  return '<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Bài tập</th><th>Nộp lúc</th><th>Trạng thái</th></tr></thead>'
    +'<tbody>'+rows+'</tbody></table></div>';
}
function openDemoDetail(state,calc,kind,assignId){
  const c=calc.cls;
  let title='',body='';
  const scope='<p class="small text-muted mb">Lớp '+esc(c.name)
    +(classMeta(c)?' · '+esc(classMeta(c)):'')
    +' · phạm vi '+esc(NWTS.periodLabel(state.period).toLowerCase())
    +' · '+esc(periodDefText(state.period,c,state.mode,calc.win))+'.</p>';
  if(kind==='students'){
    title='Sinh viên lớp '+c.name+' ('+calc.roster.length+')';
    body=scope+(calc.roster.length
      ?'<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Email demo</th><th>Bài đã nộp (phạm vi)</th><th>Điểm TB đã chấm</th></tr></thead><tbody>'
        +calc.roster.map(u=>{
          const mine=calc.subs.filter(x=>x.userId===u.id);
          const g=mine.filter(x=>x.status==='graded'&&x.score!=null);
          const avg=g.length?g.reduce((a,x)=>a+x.score,0)/g.length:null;
          return '<tr><td><b>'+esc(u.name)+'</b></td><td class="mono small">'+esc(u.email)+'</td>'
            +'<td>'+mine.length+'/'+calc.assignments.length+'</td>'
            +'<td>'+(avg==null?'Chưa có điểm':fmtNum(avg)+'/10')+'</td></tr>';
        }).join('')+'</tbody></table></div>'
      :'<div class="ts-empty">'+icon('users')+'<b>Lớp demo chưa có sinh viên</b></div>');
  }else if(kind==='assign'){
    const p=calc.perAssign.find(x=>x.a.id===assignId);
    if(!p)return;
    title=p.a.title;
    const subByUser=new Map(calc.subs.filter(x=>x.refId===p.a.id).map(x=>[x.userId,x]));
    body='<p class="small text-muted mb">Lớp '+esc(c.name)+' · hạn nộp '+esc(NWTS.fmtDateTime(p.a.deadline))
      +' · đã nộp '+p.submitted+'/'+calc.roster.length+' trong phạm vi '+esc(NWTS.periodLabel(state.period).toLowerCase())
      +' (đã chấm '+p.graded+', chờ chấm '+p.pending+').</p>'
      +'<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Trạng thái</th><th>Nộp lúc</th><th>Điểm</th></tr></thead><tbody>'
      +calc.roster.map(u=>{
        const x=subByUser.get(u.id);
        if(!x)return '<tr><td><b>'+esc(u.name)+'</b></td><td><span class="badge badge-gray">Chưa nộp trong phạm vi</span></td><td>—</td><td>—</td></tr>';
        const graded=x.status==='graded'&&x.score!=null;
        return '<tr><td><b>'+esc(u.name)+'</b></td>'
          +'<td>'+(graded?'<span class="badge badge-green">Đã chấm</span>':'<span class="badge badge-amber">Chờ chấm</span>')
          +(x.late?' <span class="badge badge-red">Nộp muộn</span>':'')+'</td>'
          +'<td>'+esc(NWTS.fmtDateTime(x.createdAt))+'</td>'
          +'<td>'+(graded?fmtNum(x.score)+'/10':'—')+'</td></tr>';
      }).join('')+'</tbody></table></div>';
  }else{
    const list=kind==='pending'?calc.pending:kind==='avg'?calc.graded:calc.subs;
    title=(kind==='pending'?'Bài chờ chấm':kind==='avg'?'Bài đã chấm (dữ liệu điểm)':'Bài đã nộp')
      +' — Lớp '+c.name+' ('+list.length+')';
    body=scope+subsTableHtml(calc,list);
  }
  openModal('<div class="modal-head"><h3>'+esc(title)+'</h3>'
    +'<span class="ts-modal-chip">'+demoChip()+'</span>'
    +'<button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">'+icon('x')+'</button></div>'
    +'<div class="modal-body ts-modal-body">'+body
    +'<p class="small text-muted mt">Đây là dữ liệu mẫu trình diễn của khu thống kê, không phải bài nộp thật và không dùng để chấm điểm chính thức.</p></div>'
    +'<div class="modal-foot"><button class="btn btn-primary" data-close>'+icon('check')+' Đóng</button></div>',
    {large:true});
}
function goRealDetail(state,calc,kind,assignId){
  if(kind==='students'){
    try{sessionStorage.setItem('nwTsHighlightClass',calc.cls.id)}catch(e){}
    nav('tclass');return;
  }
  if(kind==='assign'){
    try{sessionStorage.setItem('nwTsHighlightAssign',assignId)}catch(e){}
    nav('tassignments');return;
  }
  /* Trang Chấm bài có sẵn bộ lọc lớp + trạng thái (biến toàn cục của
     script.js) — đặt sẵn để mở đúng ngữ cảnh lớp đang xem. */
  subsClassFilter=calc.cls.id;
  subsFilter=kind==='pending'?'pending':kind==='avg'?'graded':'all';
  try{sessionStorage.setItem('nwTsSubsScope',JSON.stringify(
    {classId:calc.cls.id,className:calc.cls.name,kind}))}catch(e){}
  nav('tsubs');
}

/* ---------------- Gắn vào Dashboard ---------------- */
function bindSection(root,s,state,calc){
  root.querySelectorAll('[data-ts-mode]').forEach(b=>{
    b.onclick=()=>{
      const target=b.getAttribute('data-ts-mode');
      if(target===state.mode)return;
      if(target==='demo'){
        if(!datasetOf(dbRead(),s.id))NWTS.generateDemo(s); /* bấm rõ ràng mới tạo */
        else{const pref=loadPref(s.id)||{};pref.mode='demo';savePref(s.id,pref)}
        toast('Đang xem dữ liệu demo của khu thống kê (có nhãn Dữ liệu demo)','info');
      }else{
        const pref=loadPref(s.id)||{};pref.mode='real';savePref(s.id,pref);
        toast('Đang xem số liệu thật của lớp bạn phụ trách','success');
      }
      render();
    };
  });
  const sel=root.querySelector('#ts-class-select');
  if(sel)sel.onchange=()=>{
    if(state.cls&&sel.value===state.cls.id)return;
    const pref=loadPref(s.id)||{};
    pref.classId=Object.assign({},pref.classId,{[state.mode]:sel.value});
    savePref(s.id,pref);
    render();
  };
  root.querySelectorAll('[data-ts-period]').forEach(b=>{
    b.onclick=()=>{
      if(b.getAttribute('data-ts-period')===state.period)return;
      const pref=loadPref(s.id)||{};
      pref.period=b.getAttribute('data-ts-period');
      savePref(s.id,pref);
      render();
    };
  });
  const regen=root.querySelector('[data-ts-demo-regen]');
  if(regen)regen.onclick=()=>{
    NWTS.generateDemo(s);
    toast('Đã tạo lại dữ liệu demo với mốc thời gian tính từ hôm nay','success');
    render();
  };
  const del=root.querySelector('[data-ts-demo-delete]');
  if(del)del.onclick=()=>{
    openConfirm('Xóa dữ liệu demo của khu thống kê?',
      'Toàn bộ lớp, sinh viên, bài tập và bài nộp mẫu trình diễn sẽ bị xóa và khu thống kê quay về số liệu thật. '
      +'Dữ liệu thật (lớp, bài nộp, điểm chính thức) không bị ảnh hưởng. Demo sẽ không tự bật lại; '
      +'bạn vẫn có thể tạo lại bất cứ lúc nào bằng công tắc “Dữ liệu demo”.',
      ()=>{NWTS.deleteDemo(s);toast('Đã xóa dữ liệu demo, đang xem số liệu thật','success');render()},
      'Xóa dữ liệu demo');
  };
  if(!calc)return;
  root.querySelectorAll('[data-ts-detail]').forEach(b=>{
    b.onclick=()=>{
      const kind=b.getAttribute('data-ts-detail');
      if(state.mode==='demo')openDemoDetail(state,calc,kind);
      else goRealDetail(state,calc,kind);
    };
  });
  root.querySelectorAll('[data-ts-assign]').forEach(b=>{
    b.onclick=()=>{
      const id=b.getAttribute('data-ts-assign');
      if(state.mode==='demo')openDemoDetail(state,calc,'assign',id);
      else goRealDetail(state,calc,'assign',id);
    };
  });
}
NWTS.transform=function(s){
  const view=document.querySelector('#view');
  if(!view||view.querySelector('#ts-root'))return;
  const state=NWTS.resolve(s);
  state.session=s;
  const calc=state.cls?NWTS.compute(state):null;
  NWTS._cur={state,calc};
  persistChoice(s,state,{mode:state.mode,period:state.period});

  /* Bỏ bộ chọn lớp cũ (mọi lớp, kể cả lớp GV khác) — thay bằng bộ chọn
     trong khu thống kê, chỉ gồm lớp GV phụ trách / lớp demo. */
  const oldSel=view.querySelector('#td-class-filter');
  if(oldSel)oldSel.remove();

  /* Chèn khu thống kê đúng vị trí 4 thẻ + 2 biểu đồ cũ, giữ nguyên
     Bài nộp gần đây / Thao tác nhanh / Tiến bộ của lớp phía dưới. */
  const statGrid=view.querySelector(':scope > .grid.grid-4');
  const chartGrid=[...view.querySelectorAll(':scope > .grid.grid-2')]
    .find(el=>el.textContent.includes('Phổ điểm'));
  const tpl=document.createElement('template');
  tpl.innerHTML=NWTS.sectionHtml(state,calc).trim();
  const section=tpl.content.firstElementChild;
  if(statGrid){statGrid.replaceWith(section)}
  else{
    const head=view.querySelector('.page-head');
    const hl=view.querySelector('.nt-hl');
    (hl||head).after(section);
  }
  if(chartGrid)chartGrid.remove();
  bindSection(section,s,state,calc);

  /* Đồng bộ tiêu đề phụ + nút Chấm bài ở đầu trang theo lớp/phạm vi
     đang xem để không còn số liệu "lớp nào" gây khó hiểu. */
  const sub=view.querySelector('.page-head p');
  if(sub&&calc){
    sub.textContent='Thống kê lớp '+calc.cls.name
      +(classMeta(calc.cls)?' · '+classMeta(calc.cls):'')
      +' · '+NWTS.periodLabel(state.period)
      +(state.mode==='demo'?' · Dữ liệu demo (số liệu mẫu trình diễn)':' · Số liệu thật')+'.';
  }
  const gradeBtn=view.querySelector('.page-head .head-actions button');
  if(gradeBtn&&calc){
    gradeBtn.removeAttribute('onclick');
    gradeBtn.innerHTML=icon('inbox')+(state.mode==='demo'
      ?' Bài chờ chấm demo ('+calc.pending.length+')'
      :' Chấm bài ('+calc.pending.length+' chờ)');
    gradeBtn.onclick=()=>{
      if(state.mode==='demo')openDemoDetail(state,calc,'pending');
      else goRealDetail(state,calc,'pending');
    };
  }
  /* Bài nộp gần đây / thao tác nhanh vẫn là dữ liệu thật: ghi rõ khi
     đang xem demo để không trộn với khu thống kê mẫu ở trên. */
  if(state.mode==='demo'){
    const recentTitle=[...view.querySelectorAll('.card-title')]
      .find(el=>el.textContent.includes('Bài nộp gần đây'));
    if(recentTitle&&!recentTitle.querySelector('.ts-recent-note')){
      const note=document.createElement('span');
      note.className='ts-recent-note';
      note.textContent='dữ liệu thật — không thuộc khu thống kê demo ở trên';
      recentTitle.appendChild(note);
    }
  }
};
(function install(){
  if(typeof VIEWS==='undefined'||typeof BINDS==='undefined')return;
  const baseView=VIEWS.tdashboard,baseBind=BINDS.tdashboard;
  if(typeof baseView!=='function')return;
  VIEWS.tdashboard=async(p,s)=>{
    /* Đồng bộ biến lọc cũ để "Bài nộp gần đây" của trang gốc cũng chỉ
       hiện lớp thật đang chọn (demo: mọi lớp thật của GV). */
    try{
      const state=NWTS.resolve(s);
      tdClass=state.mode==='real'&&state.cls?state.cls.id:'all';
    }catch(e){console.warn('teacher-stats',e)}
    return baseView(p,s);
  };
  BINDS.tdashboard=async(p,s)=>{
    if(typeof baseBind==='function')await baseBind(p,s);
    try{NWTS.transform(s)}catch(e){console.warn('teacher-stats',e)}
  };
  /* Trang Chấm bài không có bộ lọc loại bài: khi đi từ khu thống kê
     (chỉ tính bài tập) thì ẩn dòng quiz tự luyện + ghi rõ phạm vi để
     số dòng khớp thẻ vừa bấm. Đổi bộ lọc trên trang đó sẽ hiện lại
     đầy đủ như cũ. */
  if(typeof BINDS.tsubs==='function'){
    const baseTsubs=BINDS.tsubs;
    BINDS.tsubs=async(p,s)=>{
      await baseTsubs(p,s);
      let scope=null;
      try{scope=JSON.parse(sessionStorage.getItem('nwTsSubsScope'));
        if(scope)sessionStorage.removeItem('nwTsSubsScope')}catch(e){}
      if(!scope)return;
      const db=dbRead();
      const cls=(db.classes||[]).find(c=>c.id===scope.classId);
      if(!cls)return;
      const data=realData(db,s,cls);
      const allowed=new Set(data.submissions.filter(x=>
        scope.kind==='pending'?!(x.status==='graded'&&x.score!=null)
        :scope.kind==='avg'?(x.status==='graded'&&x.score!=null)
        :true).map(x=>x.id));
      let hidden=0;
      document.querySelectorAll('#view tbody tr').forEach(row=>{
        const btn=row.querySelector('[data-grade]');
        if(btn&&!allowed.has(btn.getAttribute('data-grade'))){row.remove();hidden++}
      });
      const head=document.querySelector('#view .page-head');
      if(head&&!document.querySelector('.ts-subs-note')){
        const note=document.createElement('div');
        note.className='card ts-subs-note';
        note.innerHTML=icon('chart')+'<span>Đang xem <b>bài tập của lớp '
          +esc(scope.className)+'</b> từ khu thống kê Dashboard'
          +(hidden?' — đã ẩn '+hidden+' bài ngoài phạm vi thống kê (quiz tự luyện/bản ghi demo)':'')
          +'. Bộ lọc lớp/trạng thái đã đặt sẵn; đổi bộ lọc sẽ hiện lại toàn bộ bài nộp.</span>';
        head.after(note);
      }
    };
  }
  /* Mang ngữ cảnh sang trang đích: làm nổi bật đúng lớp/bài tập vừa
     bấm (trang đích không có param riêng cho việc này). */
  [['tclass','nwTsHighlightClass','[data-roster="','class'],
   ['tassignments','nwTsHighlightAssign','[data-edit="','assign']].forEach(([route,key,selPrefix])=>{
    const base=BINDS[route];
    if(typeof base!=='function')return;
    BINDS[route]=async(p,s)=>{
      await base(p,s);
      let id=null;
      try{id=sessionStorage.getItem(key);if(id)sessionStorage.removeItem(key)}catch(e){}
      if(!id)return;
      const btn=document.querySelector(selPrefix+CSS.escape(id)+'"]');
      const row=btn&&(btn.closest('tr')||btn.closest('.card'));
      if(row){
        row.classList.add('ts-highlight');
        row.scrollIntoView({block:'center',behavior:'smooth'});
        setTimeout(()=>row.classList.remove('ts-highlight'),2600);
      }
    };
  });
})();
})();
