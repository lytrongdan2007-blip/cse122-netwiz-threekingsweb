'use strict';
/* =====================================================================
   NetWiz v4 — Quản lý lớp học & bài tập (Giai đoạn 1–2)
   Nạp sau script.js, trước sự kiện DOMContentLoaded nên có thể ghi đè
   seedData / initDb / mockApi / VIEWS / BINDS / ROUTES an toàn.
   ===================================================================== */
const CW={};
const CODE_ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_FILE=300*1024, MAX_FILES=3, MAX_LINKS=5;
const sess=()=>getSession();
const dbRead=()=>mockApi._db();
const byId=(arr,id)=>(arr||[]).find(x=>x.id===id)||null;
const myClassesOf=(db,uid)=>(db.classes||[]).filter(c=>c.teacherId===uid);
const normName=s=>norm(String(s||'').trim().replace(/\s+/g,' '));
const toLocalInput=t=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`};
const fmtBytes=n=>n<1024?n+' B':Math.round(n/1024)+' KB';
const safeDataUrl=d=>/^data:[\w.+\-\/]*;base64,[A-Za-z0-9+\/=]+$/.test(d||'')?d:'#';
const fail=msg=>{throw new Error(msg)};

/* ---------------- Dữ liệu: di trú + dữ liệu mẫu ---------------- */
function genCode(db){
  const used=new Set((db.classes||[]).map(c=>c.code));
  for(let n=0;n<500;n++){
    let c='';for(let i=0;i<6;i++)c+=CODE_ALPHABET[Math.floor(Math.random()*CODE_ALPHABET.length)];
    if(!used.has(c))return c;
  }
  return 'L'+Date.now().toString(36).slice(-5).toUpperCase();
}
function migrateClasswork(db){
  let ch=false;
  (db.classes||[]).forEach(c=>{
    if(!c.code){c.code=genCode(db);ch=true}
    if(c.joinOpen===undefined){c.joinOpen=true;ch=true}
    if(c.description===undefined){c.description='';ch=true}
  });
  if(!Array.isArray(db.activity)){db.activity=[];ch=true}
  return ch;
}
const _seedBase=seedData;
seedData=function(){
  const d=_seedBase();const now=Date.now();
  migrateClasswork(d);
  // Bài tập mẫu theo lớp (các bài cũ giữ nguyên là bài chung cho mọi lớp)
  const c1=d.classes.find(c=>c.id==='c1'),c2=d.classes.find(c=>c.id==='c2');
  if(c2&&!d.assignments.some(a=>a.id==='a6'))d.assignments.push({id:'a6',title:'Bài tập 6 (riêng lớp K15B): Phân tích gói tin ARP',description:'Mô tả quá trình ARP request/reply khi máy A (192.168.1.10) muốn gửi dữ liệu cho máy B (192.168.1.20) cùng mạng. Nêu rõ địa chỉ MAC nguồn, đích và loại frame ở mỗi bước.',deadline:now+6*DAY,createdAt:now-1*DAY,classId:'c2',teacherId:c2.teacherId,allowResubmit:true,allowLate:false,links:[],files:[]});
  if(c1&&!d.assignments.some(a=>a.id==='a7'))d.assignments.push({id:'a7',title:'Bài tập 7 (riêng lớp K15A): Thiết kế địa chỉ cho chi nhánh',description:'Chi nhánh có 3 VLAN (60, 25, 10 máy). Hãy chia mạng 10.10.0.0/24 bằng VLSM và lập bảng network, dải host, broadcast. Nộp một lần duy nhất.',deadline:now+9*DAY,createdAt:now-1*DAY,classId:'c1',teacherId:c1.teacherId,allowResubmit:false,allowLate:false,links:[{title:'Tra cứu VLSM',url:'https://www.cloudflare.com/learning/network-layer/what-is-a-subnet/'}],files:[]});
  return d;
};
const _initBase=initDb;
initDb=function(){
  _initBase();
  const db=mockApi._db();
  if(migrateClasswork(db))mockApi._save(db);
};

/* ---------------- Nhật ký thao tác ---------------- */
CW.log=function(action,detail,classId){
  try{
    const s=sess();const db=dbRead();
    db.activity=db.activity||[];
    db.activity.push({id:uid(),ts:Date.now(),userId:s?s.id:'',userName:s?s.name:'Hệ thống',role:s?s.role:'',action,detail:detail||'',classId:classId||''});
    if(db.activity.length>300)db.activity=db.activity.slice(-300);
    mockApi._save(db);
  }catch(e){console.warn('Không ghi được nhật ký',e)}
};

/* ---------------- Phạm vi dữ liệu & phân quyền ---------------- */
CW.visible=function(db,uid){
  const u=byId(db.users,uid);
  const all=db.assignments||[];
  if(!u||u.role!=='student')return all;
  return all.filter(a=>!a.classId||a.classId===u.classId);
};
function teacherOwnsClass(db,tid,cid){const c=byId(db.classes,cid);return !!c&&c.teacherId===tid}
function teacherOwnsStudent(db,tid,stu){return !!stu&&teacherOwnsClass(db,tid,stu.classId)}
function canManageAssignment(db,s,a){
  if(s.role==='admin')return true;
  if(s.role!=='teacher'||!a)return false;
  return !a.teacherId||a.teacherId===s.id;
}
function scopeList(col,arr){
  const s=sess();if(!s||s.role==='admin')return arr;
  const db=dbRead();
  if(col==='assignments'){
    if(s.role==='student')return CW.visible(db,s.id).filter(a=>arr.some(x=>x.id===a.id));
    if(s.role==='teacher')return arr.filter(a=>!a.teacherId||a.teacherId===s.id);
  }
  if(col==='submissions'){
    if(s.role==='student')return arr.filter(x=>x.userId===s.id);
    if(s.role==='teacher')return arr.filter(x=>{
      const u=byId(db.users,x.userId);
      return teacherOwnsStudent(db,s.id,u)||(x.classId&&teacherOwnsClass(db,s.id,x.classId));
    });
  }
  return arr;
}
function guard(op,col,rec,data){
  const watched=col==='classes'||col==='assignments'||col==='submissions'||(col==='users'&&data&&Object.prototype.hasOwnProperty.call(data,'classId'));
  if(!watched)return;
  const s=sess();
  if(!s)fail('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');
  const db=dbRead();
  if(col==='classes'){
    if(s.role==='admin')return;
    if(s.role!=='teacher')fail('Bạn không có quyền quản lý lớp học.');
    if(op!=='create'&&(!rec||rec.teacherId!==s.id))fail('Chỉ giảng viên chủ nhiệm hoặc Admin mới được sửa lớp này.');
    return;
  }
  if(col==='assignments'){
    if(s.role==='admin')return;
    if(s.role!=='teacher')fail('Chỉ giảng viên hoặc Admin mới được quản lý bài tập.');
    if(op==='create'){if(data.classId&&!teacherOwnsClass(db,s.id,data.classId))fail('Bạn chỉ được giao bài cho lớp mình chủ nhiệm.');return}
    if(!canManageAssignment(db,s,rec))fail('Bạn không có quyền sửa bài tập của giảng viên khác.');
    if(op==='update'&&data.classId&&data.classId!==rec.classId&&!teacherOwnsClass(db,s.id,data.classId))fail('Bạn chỉ được giao bài cho lớp mình chủ nhiệm.');
    return;
  }
  if(col==='submissions'){
    if(s.role==='admin')return;
    if(s.role==='student'){
      if(op==='create'){if(data.userId!==s.id)fail('Không thể nộp bài thay người khác.');if(data.type==='assignment'&&(data.score!=null||data.status==='graded'))fail('Sinh viên không được tự chấm điểm.');return}
      if(!rec||rec.userId!==s.id)fail('Bạn không có quyền sửa bài nộp này.');
      if(rec.type==='assignment'&&data&&(data.score!=null||data.status==='graded'))fail('Sinh viên không được tự chấm điểm.');
      if(op==='remove')fail('Sinh viên không được xóa bài nộp.');
      return;
    }
    if(s.role==='teacher'){
      if(op==='create')fail('Giảng viên không nộp bài thay sinh viên.');
      const stu=rec&&byId(db.users,rec.userId);
      if(!rec||!(teacherOwnsStudent(db,s.id,stu)||(rec.classId&&teacherOwnsClass(db,s.id,rec.classId))))fail('Bài nộp này không thuộc lớp bạn phụ trách.');
    }
    return;
  }
  if(col==='users'){
    if(s.role==='admin')return;
    if(s.role==='teacher'){
      const stu=rec;
      if(!stu||stu.role!=='student')fail('Chỉ được thay đổi lớp của sinh viên.');
      const to=data.classId||'';
      const fromOk=!stu.classId||teacherOwnsClass(db,s.id,stu.classId);
      const toOk=!to||teacherOwnsClass(db,s.id,to);
      if(!fromOk||!toOk)fail('Bạn chỉ được thêm hoặc bớt sinh viên của lớp mình chủ nhiệm.');
      return;
    }
    if(!rec||rec.id!==s.id)fail('Bạn không có quyền đổi lớp của người khác.');
  }
}
(function installApiLayer(){
  const _list=mockApi.list.bind(mockApi),_get=mockApi.get.bind(mockApi),_create=mockApi.create.bind(mockApi),_update=mockApi.update.bind(mockApi),_remove=mockApi.remove.bind(mockApi);
  mockApi.list=async col=>scopeList(col,await _list(col));
  mockApi.get=async(col,id)=>{const r=await _get(col,id);return r&&scopeList(col,[r]).length?r:null};
  mockApi.create=async(col,data)=>{
    guard('create',col,null,data);
    if(col==='classes'){
      const s=sess();const db=dbRead();
      data={...data,code:data.code||genCode(db),joinOpen:data.joinOpen!==false,description:data.description||''};
      if(s&&s.role==='teacher')data={...data,teacherId:s.id};
    }
    return _create(col,data);
  };
  mockApi.update=async(col,id,patch)=>{
    const rec=byId(dbRead()[col],id);
    guard('update',col,rec,patch);
    const grading=col==='submissions'&&rec&&rec.type==='assignment'&&patch.status==='graded';
    if(grading){const s=sess();patch={...patch,gradedBy:s.id,gradedByName:s.name,gradedAt:Date.now()}}
    const out=await _update(col,id,patch);
    if(grading)CW.log('Chấm bài',`${(byId(dbRead().users,rec.userId)||{}).name||'Sinh viên'} — ${rec.refTitle||'bài tập'}: ${patch.score}/10`,rec.classId);
    return out;
  };
  mockApi.remove=async(col,id)=>{
    const rec=byId(dbRead()[col],id);
    guard('remove',col,rec,null);
    return _remove(col,id);
  };
})();

/* ---------------- Nghiệp vụ lớp học ---------------- */
function needRole(...roles){
  const s=sess();
  if(!s)fail('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');
  if(!roles.includes(s.role))fail('Bạn không có quyền thực hiện thao tác này.');
  return s;
}
function loadClassFor(db,s,id){
  const c=byId(db.classes,id);
  if(!c)fail('Lớp học không tồn tại hoặc đã bị xóa.');
  if(s.role==='teacher'&&c.teacherId!==s.id)fail('Bạn không phải giảng viên chủ nhiệm của lớp này.');
  return c;
}
function validateClassFields(db,v,exceptId){
  const name=String(v.name||'').trim().replace(/\s+/g,' ');
  if(name.length<3)fail('Tên lớp cần ít nhất 3 ký tự.');
  if(name.length>40)fail('Tên lớp tối đa 40 ký tự.');
  if((db.classes||[]).some(c=>c.id!==exceptId&&normName(c.name)===normName(name)))fail('Tên lớp đã tồn tại.');
  return {name,room:String(v.room||'').trim().slice(0,60),description:String(v.description||'').trim().slice(0,300)};
}
CW.createClass=async function(v){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const f=validateClassFields(db,v);
  let teacherId=s.id;
  if(s.role==='admin'){teacherId=v.teacherId||'';if(teacherId&&!(db.users.find(u=>u.id===teacherId&&u.role==='teacher')))fail('Giảng viên được chọn không hợp lệ.')}
  const rec={id:uid(),...f,teacherId,code:genCode(db),joinOpen:true,createdAt:Date.now()};
  db.classes.push(rec);mockApi._save(db);
  CW.log('Tạo lớp',`Lớp ${rec.name} (mã ${rec.code})`,rec.id);
  return rec;
};
CW.updateClass=async function(id,v){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const c=loadClassFor(db,s,id);const f=validateClassFields(db,v,id);
  Object.assign(c,f);
  if(s.role==='admin'&&v.teacherId!==undefined){
    if(v.teacherId&&!db.users.find(u=>u.id===v.teacherId&&u.role==='teacher'))fail('Giảng viên được chọn không hợp lệ.');
    c.teacherId=v.teacherId;
  }
  mockApi._save(db);CW.log('Sửa lớp',`Lớp ${c.name}`,c.id);return c;
};
CW.deleteClass=async function(id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const c=loadClassFor(db,s,id);
  const n=(db.assignments||[]).filter(a=>a.classId===id).length;
  if(n)fail(`Lớp còn ${n} bài tập. Hãy xóa hoặc chuyển các bài tập này trước khi xóa lớp.`);
  let moved=0;db.users.forEach(u=>{if(u.classId===id){u.classId='';moved++}});
  db.classes=db.classes.filter(x=>x.id!==id);mockApi._save(db);
  CW.log('Xóa lớp',`Lớp ${c.name}, ${moved} sinh viên trở về chưa phân lớp`,id);
};
CW.regenCode=async function(id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const c=loadClassFor(db,s,id);
  c.code=genCode(db);mockApi._save(db);CW.log('Đổi mã lớp',`Lớp ${c.name}`,c.id);return c.code;
};
CW.setJoinOpen=async function(id,open){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const c=loadClassFor(db,s,id);
  c.joinOpen=!!open;mockApi._save(db);CW.log(open?'Mở tham gia lớp':'Đóng tham gia lớp',`Lớp ${c.name}`,c.id);
};
CW.joinByCode=async function(raw){
  const s=needRole('student');await mockApi.delay();
  const code=String(raw||'').trim().toUpperCase().replace(/\s+/g,'');
  if(!/^[A-Z0-9]{6}$/.test(code))fail('Mã lớp gồm 6 ký tự chữ và số.');
  const db=dbRead();const u=byId(db.users,s.id);
  if(!u||u.status!=='active')fail('Tài khoản không khả dụng.');
  if(u.classId&&byId(db.classes,u.classId))fail('Bạn đang thuộc một lớp. Hãy rời lớp hiện tại trước khi tham gia lớp khác.');
  const c=(db.classes||[]).find(x=>x.code===code);
  if(!c)fail('Không tìm thấy lớp với mã này. Hãy kiểm tra lại với giảng viên.');
  if(c.joinOpen===false)fail('Lớp này đang đóng đăng ký tham gia.');
  u.classId=c.id;mockApi._save(db);
  CW.log('Tham gia lớp',`${u.name} vào lớp ${c.name}`,c.id);
  return c;
};
CW.leaveClass=async function(){
  const s=needRole('student');await mockApi.delay();
  const db=dbRead();const u=byId(db.users,s.id);
  if(!u||!u.classId)fail('Bạn chưa thuộc lớp nào.');
  const c=byId(db.classes,u.classId);
  u.classId='';mockApi._save(db);
  CW.log('Rời lớp',`${u.name} rời lớp ${c?c.name:''}`,c?c.id:'');
};
CW.addStudents=async function(classId,ids){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const c=loadClassFor(db,s,classId);
  let n=0;
  for(const id of ids){
    const u=byId(db.users,id);
    if(!u||u.role!=='student')continue;
    if(u.classId===classId)continue;
    if(s.role==='teacher'&&u.classId&&!teacherOwnsClass(db,s.id,u.classId))fail(`${u.name} đang thuộc lớp của giảng viên khác.`);
    u.classId=classId;n++;
  }
  mockApi._save(db);
  if(n)CW.log('Thêm sinh viên vào lớp',`${n} sinh viên vào lớp ${c.name}`,c.id);
  return n;
};
CW.removeStudent=async function(classId,uidv){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const c=loadClassFor(db,s,classId);
  const u=byId(db.users,uidv);
  if(!u||u.classId!==classId)fail('Sinh viên không thuộc lớp này.');
  u.classId='';mockApi._save(db);CW.log('Xóa sinh viên khỏi lớp',`${u.name} khỏi lớp ${c.name}`,c.id);
};

/* ---------------- Nghiệp vụ bài tập ---------------- */
function parseLinks(text){
  const out=[];
  for(const line of String(text||'').split('\n').map(x=>x.trim()).filter(Boolean)){
    const parts=line.split('|').map(x=>x.trim());
    const url=parts.length>1?parts[1]:parts[0];
    const title=parts.length>1?parts[0]:url;
    let ok=false;try{const u=new URL(url);ok=u.protocol==='http:'||u.protocol==='https:'}catch(e){}
    if(!ok)fail(`Liên kết không hợp lệ: "${line}". Dùng dạng "Tên | https://..." hoặc chỉ dán địa chỉ http(s).`);
    out.push({title:title.slice(0,80),url});
  }
  if(out.length>MAX_LINKS)fail(`Tối đa ${MAX_LINKS} liên kết cho mỗi bài tập.`);
  return out;
}
function checkFiles(files){
  if(files.length>MAX_FILES)fail(`Tối đa ${MAX_FILES} tệp đính kèm.`);
  for(const f of files)if(f.size>MAX_FILE)fail(`Tệp "${f.name}" nặng ${fmtBytes(f.size)}, vượt giới hạn ${fmtBytes(MAX_FILE)}.`);
}
CW.saveAssignment=async function(v,id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();
  const title=String(v.title||'').trim(),description=String(v.description||'').trim();
  if(title.length<3)fail('Tiêu đề cần ít nhất 3 ký tự.');
  if(title.length>120)fail('Tiêu đề tối đa 120 ký tự.');
  if(description.length<10)fail('Đề bài cần ít nhất 10 ký tự.');
  const deadline=Number(v.deadline);
  if(!deadline||isNaN(deadline))fail('Vui lòng chọn hạn nộp hợp lệ.');
  const existing=id?byId(db.assignments,id):null;
  if(id&&!existing)fail('Bài tập không tồn tại hoặc đã bị xóa.');
  if(!existing&&deadline<Date.now()-60000)fail('Hạn nộp phải ở tương lai.');
  if(existing&&!canManageAssignment(db,s,existing))fail('Bạn không có quyền sửa bài tập này.');
  const classId=v.classId||'';
  if(!classId&&s.role==='teacher')fail('Hãy chọn lớp nhận bài tập.');
  if(classId){const c=byId(db.classes,classId);if(!c)fail('Lớp được chọn không tồn tại.');if(s.role==='teacher'&&c.teacherId!==s.id)fail('Bạn chỉ được giao bài cho lớp mình chủ nhiệm.')}
  const links=parseLinks(v.linksText);
  const files=v.files||[];checkFiles(files);
  const rec={title,description,deadline,classId,allowResubmit:!!v.allowResubmit,allowLate:!!v.allowLate,links,files};
  if(existing){
    Object.assign(existing,rec);mockApi._save(db);
    CW.log('Sửa bài tập',title,classId);return existing;
  }
  const c=byId(db.classes,classId);
  const a={id:uid(),...rec,teacherId:s.role==='teacher'?s.id:(c?c.teacherId:''),createdAt:Date.now()};
  db.assignments.push(a);mockApi._save(db);
  CW.log('Giao bài tập',`${title}${c?' → lớp '+c.name:''}`,classId);return a;
};
CW.deleteAssignment=async function(id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const a=byId(db.assignments,id);
  if(!a)fail('Bài tập không tồn tại hoặc đã bị xóa.');
  if(!canManageAssignment(db,s,a))fail('Bạn không có quyền xóa bài tập này.');
  const n=db.submissions.filter(x=>x.type==='assignment'&&x.refId===id).length;
  db.assignments=db.assignments.filter(x=>x.id!==id);
  db.submissions=db.submissions.filter(x=>!(x.type==='assignment'&&x.refId===id));
  mockApi._save(db);CW.log('Xóa bài tập',`${a.title} (kèm ${n} bài nộp)`,a.classId);
  return n;
};
CW.submit=async function(assignId,{content,files}){
  const s=needRole('student');await mockApi.delay();
  const db=dbRead();const u=byId(db.users,s.id);
  if(!u||u.status!=='active')fail('Tài khoản không khả dụng.');
  const a=byId(db.assignments,assignId);
  if(!a)fail('Bài tập không tồn tại hoặc đã bị xóa.');
  if(a.classId&&a.classId!==u.classId)fail('Bài tập này không dành cho lớp của bạn.');
  const text=String(content||'').trim();files=files||[];checkFiles(files);
  if(text.length<10&&!files.length)fail('Bài làm cần ít nhất 10 ký tự hoặc một tệp đính kèm.');
  if(text.length>20000)fail('Nội dung bài làm quá dài (tối đa 20.000 ký tự).');
  const now=Date.now(),late=now>a.deadline;
  if(late&&a.allowLate===false)fail('Đã quá hạn nộp và giảng viên không nhận bài muộn.');
  const ex=db.submissions.find(x=>x.userId===s.id&&x.type==='assignment'&&x.refId===assignId);
  if(ex&&a.allowResubmit===false)fail('Giảng viên không cho phép nộp lại bài tập này.');
  if(ex){
    const prev=(ex.prev||[]).slice();
    if(ex.status==='graded')prev.push({at:ex.createdAt,score:ex.score,feedback:ex.feedback});
    Object.assign(ex,{content:text,files,status:'pending',score:null,feedback:'',late,classId:u.classId||'',refTitle:a.title,attempts:(ex.attempts||1)+1,prev,createdAt:now,gradedBy:null,gradedAt:null});
  }else{
    db.submissions.push({id:uid(),userId:s.id,type:'assignment',refId:assignId,refTitle:a.title,classId:u.classId||'',content:text,files,answers:null,score:null,feedback:'',status:'pending',late,attempts:1,prev:[],createdAt:now});
  }
  mockApi._save(db);
  CW.log(ex?'Nộp lại bài':'Nộp bài',`${u.name} — ${a.title}${late?' (muộn)':''}`,u.classId);
  return {late,resubmit:!!ex};
};

/* ---------------- Tiện ích giao diện ---------------- */
function readFiles(input){
  const list=[...(input&&input.files||[])];
  checkFiles(list);
  return Promise.all(list.map(f=>new Promise((res,rej)=>{
    const r=new FileReader();
    r.onload=()=>res({name:f.name.replace(/[^\w.\-() ]+/g,'_').slice(0,80),size:f.size,type:f.type||'application/octet-stream',data:r.result});
    r.onerror=()=>rej(new Error(`Không đọc được tệp "${f.name}".`));
    r.readAsDataURL(f);
  })));
}
CW.filesHtml=function(files){
  if(!files||!files.length)return '';
  return `<div class="cw-files">${files.map(f=>`<a class="cw-file" download="${esc(f.name)}" href="${safeDataUrl(f.data)}">${icon('file')}<span>${esc(f.name)}</span><small>${fmtBytes(f.size)}</small></a>`).join('')}</div>`;
};
CW.linksHtml=function(links){
  if(!links||!links.length)return '';
  return `<div class="cw-files">${links.map(l=>`<a class="cw-file" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${icon('link')}<span>${esc(l.title||l.url)}</span></a>`).join('')}</div>`;
};
CW.attachHtml=function(x){
  const bits=[];
  if(x.late)bits.push('<span class="badge badge-red">Nộp muộn</span>');
  if((x.attempts||1)>1)bits.push(`<span class="badge badge-amber">Lần nộp thứ ${x.attempts}</span>`);
  return (bits.length?`<div class="mt" style="display:flex;gap:8px;flex-wrap:wrap">${bits.join('')}</div>`:'')+(x.files&&x.files.length?`<div class="small text-muted mt">Tệp đính kèm:</div>${CW.filesHtml(x.files)}`:'');
};
function downloadCsv(name,rows){
  const q=v=>{const s=String(v??'');return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  const blob=new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
async function copyText(t){
  try{await navigator.clipboard.writeText(t);toast('Đã sao chép mã lớp '+t,'success')}
  catch(e){toast('Mã lớp: '+t+' (hãy sao chép thủ công)','info')}
}
const codePill=c=>`<span class="cw-code" title="Mã tham gia lớp">${esc(c.code||'—')}</span>`;
const eligibleStudents=(db,a,me)=>{
  const stu=(db.users||[]).filter(u=>u.role==='student'&&u.status==='active');
  if(a.classId)return stu.filter(u=>u.classId===a.classId);
  if(me.role==='admin')return stu;
  const mine=new Set(myClassesOf(db,me.id).map(c=>c.id));
  return stu.filter(u=>mine.has(u.classId));
};
function submissionStatus(sub){return !sub?'none':sub.status==='graded'?'graded':'pending'}

/* ---------------- Danh sách thành viên (giảng viên / admin) ---------------- */
function openRosterModal(classId){
  const s=sess();const db=dbRead();const c=byId(db.classes,classId);
  if(!c)return toast('Lớp không tồn tại','error');
  const roster=db.users.filter(u=>u.role==='student'&&u.classId===classId);
  const mineIds=new Set(myClassesOf(db,s.id).map(x=>x.id));
  const candidates=db.users.filter(u=>u.role==='student'&&u.classId!==classId&&u.status==='active'&&(s.role==='admin'||!u.classId||mineIds.has(u.classId)));
  const m=openModal(`<div class="modal-head"><h3>Lớp ${esc(c.name)} — ${roster.length} sinh viên</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
  <div class="modal-body">
    <div class="card-title" style="margin-bottom:8px">${icon('users')} Thành viên</div>
    ${roster.length?`<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Email</th><th>Trạng thái</th><th style="text-align:right">Thao tác</th></tr></thead><tbody>${roster.map(u=>`<tr><td><b>${esc(u.name)}</b></td><td class="mono small">${esc(u.email)}</td><td>${u.status==='active'?'<span class="badge badge-green">Hoạt động</span>':'<span class="badge badge-red">Đã khóa</span>'}</td><td><div class="row-actions"><button class="btn btn-danger btn-sm" data-rm="${u.id}">Xóa khỏi lớp</button></div></td></tr>`).join('')}</tbody></table></div>`:emptyHtml('Lớp chưa có sinh viên','Thêm sinh viên bên dưới hoặc chia sẻ mã lớp '+(c.code||'')+' để họ tự tham gia.')}
    <div class="divider"></div>
    <div class="card-title" style="margin-bottom:8px">${icon('plus')} Thêm sinh viên</div>
    ${candidates.length?`<input id="rs-q" placeholder="Tìm theo tên hoặc email..." style="margin-bottom:10px">
      <div class="cw-pick" id="rs-list">${candidates.map(u=>`<label class="check cw-pick-row" data-text="${esc(normName(u.name+' '+u.email))}"><input type="checkbox" value="${u.id}"><span><b>${esc(u.name)}</b> <span class="small text-muted">${esc(u.email)}${u.classId?' · đang ở lớp '+esc((byId(db.classes,u.classId)||{}).name||''):' · chưa phân lớp'}</span></span></label>`).join('')}</div>`:'<p class="small text-muted">Không còn sinh viên nào có thể thêm vào lớp này.</p>'}
  </div>
  <div class="modal-foot"><button class="btn btn-ghost" data-close>Đóng</button>${candidates.length?`<button class="btn btn-primary" id="rs-add">${icon('plus')} Thêm đã chọn</button>`:''}</div>`,{large:true});
  $$('[data-rm]',m).forEach(b=>b.onclick=async()=>{
    b.disabled=true;
    try{await CW.removeStudent(classId,b.dataset.rm);toast('Đã xóa sinh viên khỏi lớp','info');closeModal();await render();openRosterModal(classId)}
    catch(e){toast(e.message,'error');b.disabled=false}
  });
  const q=$('#rs-q',m);
  if(q)q.oninput=()=>{const t=normName(q.value);$$('.cw-pick-row',m).forEach(r=>r.style.display=r.dataset.text.includes(t)?'':'none')};
  const add=$('#rs-add',m);
  if(add)add.onclick=async()=>{
    const ids=$$('#rs-list input:checked',m).map(i=>i.value);
    if(!ids.length)return toast('Hãy chọn ít nhất một sinh viên','error');
    add.disabled=true;
    try{const n=await CW.addStudents(classId,ids);toast(`Đã thêm ${n} sinh viên vào lớp`,'success');closeModal();await render();openRosterModal(classId)}
    catch(e){toast(e.message,'error');add.disabled=false}
  };
}
function classFormFields(isAdmin,teachers){
  const f=[
    {name:'name',label:'Tên lớp',required:true,placeholder:'VD: CNTT-K15A'},
    {name:'room',label:'Phòng học / ghi chú',placeholder:'VD: P.302 · Nhà B'},
    {name:'description',label:'Mô tả ngắn',type:'textarea',rows:2,placeholder:'VD: Lớp học phần Mạng máy tính, học kỳ 1'}
  ];
  if(isAdmin)f.push({name:'teacherId',label:'Giảng viên chủ nhiệm',type:'select',options:[{value:'',label:'— Chưa phân công —'},...teachers.map(t=>({value:t.id,label:t.name}))]});
  return f;
}

/* ---------------- GIẢNG VIÊN: Lớp của tôi ---------------- */
VIEWS.tclass=async(_,s)=>{
  const [classes,users,progress,subs,lessons,assignments]=await Promise.all([mockApi.list('classes'),mockApi.list('users'),mockApi.list('progress'),mockApi.list('submissions'),mockApi.list('lessons'),mockApi.list('assignments')]);
  const mine=classes.filter(c=>c.teacherId===s.id);
  const head=`<div class="page-head"><div><h2>Lớp học & sinh viên</h2><p>${mine.length?`Bạn đang chủ nhiệm ${mine.length} lớp. Sinh viên có thể tự tham gia bằng mã lớp.`:'Bạn chưa chủ nhiệm lớp nào.'}</p></div>
    <div class="head-actions"><button class="btn btn-primary" id="add-class">${icon('plus')} Tạo lớp mới</button></div></div>`;
  if(!mine.length)return head+emptyHtml('Chưa có lớp học','Bấm "Tạo lớp mới" để tạo lớp và nhận mã tham gia cho sinh viên.');
  return head+mine.map(c=>{
    const roster=users.filter(u=>u.role==='student'&&u.classId===c.id);
    const nAssign=assignments.filter(a=>a.classId===c.id).length;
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
      <td>${u.status==='active'?'<span class="badge badge-green">Hoạt động</span>':'<span class="badge badge-red">Đã khóa</span>'}</td>
      <td><div class="row-actions"><button class="btn btn-ghost btn-sm" data-rm="${c.id}|${u.id}" title="Xóa khỏi lớp">${icon('x')}</button></div></td></tr>`;
    }).join('');
    return `<div class="card mb">
      <div class="card-title flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><span>${icon('grad')} Lớp ${esc(c.name)}</span>
        <span class="small text-muted">${c.room?esc(c.room)+' · ':''}${roster.length} sinh viên · ${nAssign} bài tập</span></div>
      ${c.description?`<p class="small text-muted mb">${esc(c.description)}</p>`:''}
      <div class="cw-toolbar">
        <div class="cw-codebox"><span class="small text-muted">Mã tham gia</span>${codePill(c)}
          <button class="btn btn-ghost btn-sm" data-copy="${esc(c.code)}">${icon('link')} Sao chép</button>
          <button class="btn btn-ghost btn-sm" data-regen="${c.id}">${icon('refresh')} Đổi mã</button></div>
        <label class="check cw-switch"><input type="checkbox" data-join="${c.id}" ${c.joinOpen!==false?'checked':''}> Cho phép sinh viên tự tham gia</label>
        <div class="row-actions" style="margin-left:auto"><button class="btn btn-primary btn-sm" data-roster="${c.id}">${icon('users')} Quản lý thành viên</button>
          <button class="btn btn-soft btn-sm btn-icon" data-edit="${c.id}" title="Sửa lớp">${icon('edit')}</button>
          <button class="btn btn-danger btn-sm btn-icon" data-del="${c.id}" title="Xóa lớp">${icon('trash')}</button></div>
      </div>
      ${roster.length?`<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Email</th><th>Tiến độ học</th><th>Bài nộp</th><th>Điểm TB</th><th>Trạng thái</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:emptyHtml('Lớp chưa có sinh viên','Chia sẻ mã '+c.code+' hoặc thêm sinh viên trong "Quản lý thành viên".')}
    </div>`;
  }).join('');
};
function bindClassActions(s,classes){
  const fields=classFormFields(s.role==='admin',(dbRead().users||[]).filter(u=>u.role==='teacher'));
  const addBtn=$('#add-class');
  if(addBtn)addBtn.onclick=()=>openFormModal({title:'Tạo lớp học',fields,submitLabel:'Tạo lớp',onSubmit:async v=>{const c=await CW.createClass(v);toast(`Đã tạo lớp ${c.name}. Mã tham gia: ${c.code}`,'success');render()}});
  $$('[data-copy]').forEach(b=>b.onclick=()=>copyText(b.dataset.copy));
  $$('[data-regen]').forEach(b=>b.onclick=()=>openConfirm('Đổi mã lớp?','Mã cũ sẽ không còn dùng được. Sinh viên đã trong lớp không bị ảnh hưởng.',async()=>{const c=await CW.regenCode(b.dataset.regen);toast('Mã lớp mới: '+c,'success');render()},'Đổi mã'));
  $$('[data-join]').forEach(i=>i.onchange=async()=>{try{await CW.setJoinOpen(i.dataset.join,i.checked);toast(i.checked?'Đã mở đăng ký tham gia lớp':'Đã đóng đăng ký tham gia lớp','info');render()}catch(e){toast(e.message,'error');i.checked=!i.checked}});
  $$('[data-roster]').forEach(b=>b.onclick=()=>openRosterModal(b.dataset.roster));
  $$('[data-edit]').forEach(b=>b.onclick=()=>{
    const c=byId(classes,b.dataset.edit);
    openFormModal({title:'Sửa lớp: '+c.name,fields,values:c,submitLabel:'Cập nhật',onSubmit:async v=>{await CW.updateClass(c.id,v);toast('Đã cập nhật lớp','success');render()}});
  });
  $$('[data-del]').forEach(b=>b.onclick=()=>{
    const c=byId(classes,b.dataset.del);
    const n=dbRead().users.filter(u=>u.role==='student'&&u.classId===c.id).length;
    openConfirm('Xóa lớp học?',`Lớp "${c.name}" sẽ bị xóa. ${n} sinh viên thuộc lớp sẽ trở về trạng thái "Chưa phân lớp".`,async()=>{await CW.deleteClass(c.id);toast('Đã xóa lớp','info');render()});
  });
  $$('[data-rm]').forEach(b=>{
    if(!b.dataset.rm.includes('|'))return;
    const [cid,uidv]=b.dataset.rm.split('|');
    b.onclick=()=>{const u=byId(dbRead().users,uidv);openConfirm('Xóa khỏi lớp?',`${u?u.name:'Sinh viên'} sẽ trở về trạng thái "Chưa phân lớp". Bài đã nộp vẫn được giữ.`,async()=>{await CW.removeStudent(cid,uidv);toast('Đã xóa sinh viên khỏi lớp','info');render()},'Xóa khỏi lớp')};
  });
}
BINDS.tclass=async(_,s)=>bindClassActions(s,dbRead().classes||[]);

/* ---------------- ADMIN: Quản lý lớp học ---------------- */
VIEWS.aclasses=async()=>{
  const [classes,users,assignments]=await Promise.all([mockApi.list('classes'),mockApi.list('users'),mockApi.list('assignments')]);
  const tname=id=>(users.find(u=>u.id===id)||{}).name||'—';
  const count=id=>users.filter(u=>u.role==='student'&&u.classId===id).length;
  const students=users.filter(u=>u.role==='student');
  const unassigned=students.filter(u=>!classOf(u.classId)).length;
  return `
  <div class="page-head"><div><h2>Quản lý lớp học</h2><p>${classes.length} lớp · ${students.length} sinh viên${unassigned?` · <b style="color:var(--amber)">${unassigned} chưa phân lớp</b>`:''}.</p></div>
    <div class="head-actions"><button class="btn btn-primary" id="add-class">${icon('plus')} Thêm lớp</button></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">
  ${classes.length?`<table><thead><tr><th>Lớp</th><th>Mã tham gia</th><th>Phòng / ghi chú</th><th>Giảng viên chủ nhiệm</th><th>Sĩ số</th><th>Bài tập</th><th style="text-align:right">Thao tác</th></tr></thead>
    <tbody>${classes.map(c=>`<tr><td><span class="badge badge-cyan" style="font-size:12px">${esc(c.name)}</span>${c.joinOpen===false?' <span class="badge badge-gray">Đóng đăng ký</span>':''}</td><td>${codePill(c)}</td><td class="small">${esc(c.room||'—')}</td><td>${esc(tname(c.teacherId))}</td><td><b>${count(c.id)}</b> sinh viên</td><td>${assignments.filter(a=>a.classId===c.id).length}</td>
    <td><div class="row-actions"><button class="btn btn-ghost btn-sm btn-icon" data-copy="${esc(c.code)}" title="Sao chép mã lớp">${icon('link')}</button><button class="btn btn-ghost btn-sm btn-icon" data-roster="${c.id}" title="Thành viên lớp">${icon('users')}</button><button class="btn btn-soft btn-sm btn-icon" data-edit="${c.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${c.id}" title="Xóa">${icon('trash')}</button></div></td></tr>`).join('')}</tbody></table>`:emptyHtml('Chưa có lớp học','Bấm "Thêm lớp" để tạo lớp đầu tiên.')}
  </div></div>`;
};
BINDS.aclasses=async(_,s)=>bindClassActions(s,dbRead().classes||[]);

/* ---------------- SINH VIÊN: Lớp của tôi ---------------- */
VIEWS.myclass=async(_,s)=>{
  const [users,classes,assignments,subs]=await Promise.all([mockApi.list('users'),mockApi.list('classes'),mockApi.list('assignments'),mockApi.list('submissions')]);
  const me=byId(users,s.id);const c=me&&byId(classes,me.classId);
  const head=`<div class="page-head"><div><h2>Lớp của tôi</h2><p>Thông tin lớp, bạn học và hoạt động gần đây.</p></div></div>`;
  if(!c)return head+`<div class="card cw-join">
    <div class="empty" style="padding:20px">${icon('grad')}<b>Bạn chưa tham gia lớp nào</b><span class="small">Nhập mã lớp 6 ký tự do giảng viên cung cấp để xem bài tập và hoạt động của lớp.</span></div>
    <form id="join-form" class="cw-joinform" novalidate><input id="join-code" maxlength="6" autocomplete="off" placeholder="VD: K7M2PQ" aria-label="Mã lớp" style="text-transform:uppercase;letter-spacing:.2em;text-align:center;font-weight:700"><button class="btn btn-primary" type="submit" id="join-btn">${icon('check')} Tham gia lớp</button></form>
    <p class="small text-muted" style="text-align:center;margin-top:10px">Chưa có mã? Hỏi giảng viên hoặc nhờ Admin xếp lớp. Hiện bạn vẫn thấy các bài tập chung.</p></div>`;
  const teacher=byId(users,c.teacherId);
  const roster=users.filter(u=>u.role==='student'&&u.classId===c.id);
  const open=assignments.filter(a=>a.classId===c.id&&a.deadline>Date.now()).sort((a,b)=>a.deadline-b.deadline).slice(0,5);
  const feed=(dbRead().activity||[]).filter(l=>l.classId===c.id&&['Giao bài tập','Sửa bài tập','Tham gia lớp','Mở tham gia lớp'].includes(l.action)).slice(-6).reverse();
  return head+`<div class="grid grid-2 mb">
    <div class="card"><div class="card-title">${icon('grad')} Lớp ${esc(c.name)}</div>
      ${c.description?`<p class="small text-muted mb">${esc(c.description)}</p>`:''}
      <div class="dl-list">
        <div class="dl-item"><div class="grow"><b>Giảng viên chủ nhiệm</b><span>${esc(teacher?teacher.name:'Chưa phân công')}${teacher?' · '+esc(teacher.email):''}</span></div></div>
        <div class="dl-item"><div class="grow"><b>Phòng học</b><span>${esc(c.room||'Chưa cập nhật')}</span></div></div>
        <div class="dl-item"><div class="grow"><b>Sĩ số</b><span>${roster.length} sinh viên</span></div></div>
      </div>
      <button class="btn btn-ghost btn-sm mt" id="leave-class">${icon('logout')} Rời lớp</button></div>
    <div class="card"><div class="card-title">${icon('clock')} Bài tập đang mở của lớp mình</div>
      ${open.length?`<div class="dl-list">${open.map(a=>{const sub=subs.find(x=>x.userId===s.id&&x.type==='assignment'&&x.refId===a.id);return `<div class="dl-item"><div class="grow"><b>${esc(a.title)}</b><span>Hạn ${fmtDateTime(a.deadline)}</span></div>${sub?'<span class="badge badge-green">Đã nộp</span>':deadlineBadge(a.deadline)}</div>`}).join('')}</div><a class="btn btn-soft btn-sm mt" href="#/quiz" onclick="quizState.tab='assign'">${icon('file')} Đến bài tập</a>`:emptyHtml('Không có bài tập đang mở')}</div></div>
  <div class="grid grid-2">
    <div class="card"><div class="card-title">${icon('users')} Bạn học (${roster.length})</div>
      <div class="cw-members">${roster.map(u=>`<div class="cw-member ${u.id===s.id?'me':''}"><div class="avatar" style="width:32px;height:32px;font-size:11px">${initials(u.name)}</div><span>${esc(u.name)}${u.id===s.id?' <small>(bạn)</small>':''}</span></div>`).join('')}</div></div>
    <div class="card"><div class="card-title">${icon('zap')} Hoạt động lớp</div>
      ${feed.length?`<div class="dl-list">${feed.map(l=>`<div class="dl-item"><div class="grow"><b>${esc(l.action)}</b><span>${esc(l.detail)} · ${ago(l.ts)}</span></div></div>`).join('')}</div>`:emptyHtml('Chưa có hoạt động nào')}</div></div>`;
};
BINDS.myclass=async(_,s)=>{
  const f=$('#join-form');
  if(f)f.onsubmit=async e=>{
    e.preventDefault();const b=$('#join-btn');b.disabled=true;
    try{const c=await CW.joinByCode($('#join-code').value);toast(`Đã tham gia lớp ${c.name}`,'success');render()}
    catch(err){toast(err.message,'error');b.disabled=false}
  };
  const lv=$('#leave-class');
  if(lv)lv.onclick=()=>openConfirm('Rời lớp?','Bạn sẽ không còn thấy bài tập riêng của lớp này. Bài đã nộp vẫn được giữ lại. Bạn có thể tham gia lại bằng mã lớp.',async()=>{await CW.leaveClass();toast('Đã rời lớp','info');render()},'Rời lớp');
};

/* ---------------- GIẢNG VIÊN: Quản lý bài tập ---------------- */
function openAssignmentForm(me,assignments,editing){
  const db=dbRead();
  const classes=me.role==='admin'?db.classes:myClassesOf(db,me.id);
  if(!classes.length)return toast('Bạn cần có lớp học trước khi giao bài. Hãy tạo lớp ở mục Lớp của tôi.','error');
  const a=editing||{classId:classes[0].id,allowResubmit:true,allowLate:false,deadline:Date.now()+7*DAY,links:[],files:[]};
  const keep=new Set((a.files||[]).map((_,i)=>i));
  const m=openModal(`<div class="modal-head"><h3>${editing?'Sửa bài tập':'Giao bài tập mới'}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
  <div class="modal-body"><form id="as-form" novalidate>
    <div class="field" data-f="title"><label>Tiêu đề <span style="color:var(--red)">*</span></label><input name="title" value="${esc(a.title||'')}" maxlength="120"><div class="err"></div></div>
    <div class="field" data-f="description"><label>Đề bài / yêu cầu <span style="color:var(--red)">*</span></label><textarea name="description" rows="5">${esc(a.description||'')}</textarea><div class="err"></div></div>
    <div class="grid grid-2">
      <div class="field" data-f="classId"><label>Giao cho lớp <span style="color:var(--red)">*</span></label><select name="classId">${me.role==='admin'?`<option value="" ${!a.classId?'selected':''}>Tất cả lớp</option>`:''}${classes.map(c=>`<option value="${c.id}" ${a.classId===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select><div class="err"></div></div>
      <div class="field" data-f="deadline"><label>Hạn nộp <span style="color:var(--red)">*</span></label><input type="datetime-local" name="deadline" value="${toLocalInput(a.deadline)}"><div class="err"></div></div>
    </div>
    <div class="flex" style="gap:22px;flex-wrap:wrap;margin-bottom:12px">
      <label class="check"><input type="checkbox" name="allowResubmit" ${a.allowResubmit!==false?'checked':''}> Cho phép nộp lại</label>
      <label class="check"><input type="checkbox" name="allowLate" ${a.allowLate!==false&&editing?'checked':(!editing&&a.allowLate?'checked':'')}> Nhận bài nộp muộn</label>
    </div>
    <div class="field" data-f="linksText"><label>Liên kết tham khảo (mỗi dòng một liên kết)</label><textarea name="linksText" rows="2" placeholder="Tên tài liệu | https://...">${esc((a.links||[]).map(l=>l.title+' | '+l.url).join('\n'))}</textarea><div class="err"></div></div>
    <div class="field" data-f="files"><label>Tệp đính kèm (tối đa ${MAX_FILES} tệp, mỗi tệp ≤ ${fmtBytes(MAX_FILE)})</label>
      ${(a.files||[]).length?`<div class="cw-files" id="as-oldfiles">${a.files.map((f,i)=>`<label class="cw-file"><input type="checkbox" data-keep="${i}" checked>${icon('file')}<span>${esc(f.name)}</span><small>${fmtBytes(f.size)}</small></label>`).join('')}</div><div class="hint">Bỏ chọn để gỡ tệp cũ.</div>`:''}
      <input type="file" name="files" multiple><div class="err"></div></div>
  </form></div>
  <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="as-save">${icon('check')} ${editing?'Cập nhật':'Giao bài'}</button></div>`,{large:true});
  const form=$('#as-form',m);
  const setErr=(k,msg)=>{const w=$(`[data-f="${k}"]`,m);w.classList.toggle('invalid',!!msg);$('.err',w).textContent=msg||''};
  $('#as-save',m).onclick=async()=>{
    ['title','description','deadline','linksText','files','classId'].forEach(k=>setErr(k,''));
    const el=n=>form.elements[n];
    const title=el('title').value.trim(),description=el('description').value.trim();
    let bad=false;
    if(title.length<3){setErr('title','Tiêu đề cần ít nhất 3 ký tự.');bad=true}
    if(description.length<10){setErr('description','Đề bài cần ít nhất 10 ký tự.');bad=true}
    const dl=new Date(el('deadline').value).getTime();
    if(!dl||isNaN(dl)){setErr('deadline','Vui lòng chọn hạn nộp.');bad=true}
    else if(!editing&&dl<Date.now()){setErr('deadline','Hạn nộp phải ở tương lai.');bad=true}
    if(bad)return;
    const btn=$('#as-save',m);btn.disabled=true;
    try{
      const newFiles=await readFiles(el('files'));
      const kept=(a.files||[]).filter((_,i)=>{const cb=$(`[data-keep="${i}"]`,m);return !cb||cb.checked});
      const payload={title,description,classId:el('classId').value,deadline:dl,allowResubmit:el('allowResubmit').checked,allowLate:el('allowLate').checked,linksText:el('linksText').value,files:[...kept,...newFiles]};
      await CW.saveAssignment(payload,editing&&editing.id);
      closeModal();toast(editing?'Đã cập nhật bài tập':'Đã giao bài tập mới','success');render();
    }catch(e){
      btn.disabled=false;
      const msg=e.message||'Có lỗi xảy ra';
      if(/tệp|Tệp/.test(msg))setErr('files',msg);else if(/liên kết/i.test(msg))setErr('linksText',msg);else toast(msg,'error');
    }
  };
}
function exportAssignmentCsv(db,a,me){
  const stu=eligibleStudents(db,a,me);
  const rows=[['Họ tên','Email','Lớp','Trạng thái','Nộp lúc','Nộp muộn','Số lần nộp','Điểm','Nhận xét']];
  stu.forEach(u=>{
    const sub=db.submissions.find(x=>x.userId===u.id&&x.type==='assignment'&&x.refId===a.id);
    const st=!sub?'Chưa nộp':sub.status==='graded'?'Đã chấm':'Chờ chấm';
    rows.push([u.name,u.email,(byId(db.classes,u.classId)||{}).name||'',st,sub?fmtDateTime(sub.createdAt):'',sub&&sub.late?'Có':'',sub?(sub.attempts||1):0,sub&&sub.score!=null?sub.score:'',sub?sub.feedback||'':'']);
  });
  downloadCsv(`diem-${norm(a.title).replace(/[^a-z0-9]+/g,'-').slice(0,40)}.csv`,rows);
}
VIEWS.tassignments=async(_,s)=>{
  const [assignments,subs,users,classes]=await Promise.all([mockApi.list('assignments'),mockApi.list('submissions'),mockApi.list('users'),mockApi.list('classes')]);
  const db={users,classes,submissions:subs,assignments};
  const sorted=[...assignments].sort((a,b)=>b.createdAt-a.createdAt);
  return `
  <div class="page-head"><div><h2>Quản lý bài tập</h2><p>${assignments.length} bài tập · giao theo lớp, theo dõi bài nộp và chấm điểm.</p></div>
    <div class="head-actions"><button class="btn btn-ghost" id="export-all">${icon('file')} Xuất bảng điểm CSV</button><button class="btn btn-primary" id="add-assign">${icon('plus')} Thêm bài tập</button></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">
  ${sorted.length?`<table><thead><tr><th>Bài tập</th><th>Lớp</th><th>Hạn nộp</th><th>Đã nộp</th><th>Chờ chấm</th><th>Trạng thái</th><th style="text-align:right">Thao tác</th></tr></thead>
    <tbody>${sorted.map(a=>{
      const el=eligibleStudents(db,a,s);const ids=new Set(el.map(u=>u.id));
      const mySubs=subs.filter(x=>x.type==='assignment'&&x.refId===a.id&&ids.has(x.userId));
      const pend=mySubs.filter(x=>x.status==='pending').length;
      const pct=el.length?Math.round(mySubs.length/el.length*100):0;
      const att=(a.files||[]).length+(a.links||[]).length;
      return `<tr><td><b>${esc(a.title)}</b><div class="small text-muted" style="max-width:320px">${esc(a.description.slice(0,90))}${a.description.length>90?'…':''}</div>
        <div class="small text-muted">${a.allowResubmit===false?'Không nộp lại':'Cho nộp lại'} · ${a.allowLate===false?'Không nhận bài muộn':'Nhận bài muộn'}${att?` · ${att} đính kèm`:''}</div></td>
      <td>${a.classId?classBadge(a.classId):'<span class="badge badge-gray">Tất cả lớp</span>'}</td><td>${fmtDateTime(a.deadline)}</td>
      <td style="min-width:130px"><div class="flex" style="gap:8px"><div class="progress grow" style="height:7px"><div style="width:${pct}%"></div></div><span class="small"><b>${mySubs.length}</b>/${el.length}</span></div></td>
      <td>${pend?`<span class="badge badge-amber">${pend}</span>`:'<span class="badge badge-gray">0</span>'}</td><td>${deadlineBadge(a.deadline)}</td>
      <td><div class="row-actions"><button class="btn btn-ghost btn-sm" data-missing="${a.id}" title="Sinh viên chưa nộp">${icon('inbox')}</button><button class="btn btn-ghost btn-sm" data-csv="${a.id}" title="Xuất CSV">${icon('file')}</button><button class="btn btn-soft btn-sm btn-icon" data-edit="${a.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${a.id}" title="Xóa">${icon('trash')}</button></div></td></tr>`}).join('')}</tbody></table>`:emptyHtml('Chưa có bài tập','Bấm "Thêm bài tập" để giao bài cho một lớp.')}
  </div></div>`;
};
BINDS.tassignments=async(_,s)=>{
  const db=dbRead();
  const mine=scopeList('assignments',db.assignments||[]);
  $('#add-assign').onclick=()=>openAssignmentForm(s,mine,null);
  $('#export-all').onclick=()=>{
    const rows=[['Bài tập','Lớp','Họ tên','Email','Trạng thái','Nộp lúc','Nộp muộn','Điểm']];
    mine.forEach(a=>eligibleStudents(db,a,s).forEach(u=>{
      const sub=db.submissions.find(x=>x.userId===u.id&&x.type==='assignment'&&x.refId===a.id);
      rows.push([a.title,(byId(db.classes,a.classId)||{}).name||'Tất cả lớp',u.name,u.email,!sub?'Chưa nộp':sub.status==='graded'?'Đã chấm':'Chờ chấm',sub?fmtDateTime(sub.createdAt):'',sub&&sub.late?'Có':'',sub&&sub.score!=null?sub.score:'']);
    }));
    if(rows.length===1)return toast('Chưa có dữ liệu để xuất','error');
    downloadCsv('bang-diem-bai-tap.csv',rows);toast('Đã xuất bảng điểm','success');
  };
  $$('[data-edit]').forEach(b=>b.onclick=()=>openAssignmentForm(s,mine,byId(mine,b.dataset.edit)));
  $$('[data-csv]').forEach(b=>b.onclick=()=>{exportAssignmentCsv(db,byId(mine,b.dataset.csv),s);toast('Đã xuất CSV','success')});
  $$('[data-missing]').forEach(b=>b.onclick=()=>{
    const a=byId(mine,b.dataset.missing);
    const miss=eligibleStudents(db,a,s).filter(u=>!db.submissions.some(x=>x.userId===u.id&&x.type==='assignment'&&x.refId===a.id));
    openModal(`<div class="modal-head"><h3>Chưa nộp: ${esc(a.title)}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
    <div class="modal-body">${miss.length?`<p class="small text-muted mb">${miss.length} sinh viên chưa nộp bài.</p><div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Email</th><th>Lớp</th></tr></thead><tbody>${miss.map(u=>`<tr><td><b>${esc(u.name)}</b></td><td class="mono small">${esc(u.email)}</td><td>${classBadge(u.classId)}</td></tr>`).join('')}</tbody></table></div>`:emptyHtml('Tất cả sinh viên đã nộp bài')}</div>
    <div class="modal-foot"><button class="btn btn-primary" data-close>Đóng</button></div>`,{large:true});
  });
  $$('[data-del]').forEach(b=>b.onclick=()=>{
    const a=byId(mine,b.dataset.del);
    const n=db.submissions.filter(x=>x.type==='assignment'&&x.refId===a.id).length;
    openConfirm('Xóa bài tập?',`"${a.title}" và ${n} bài nộp liên quan sẽ bị xóa vĩnh viễn.`,async()=>{await CW.deleteAssignment(a.id);toast('Đã xóa bài tập và bài nộp liên quan','info');render()});
  });
};

/* ---------------- SINH VIÊN: tab Bài tập trong "Bài tập & Quiz" ---------------- */
CW.assignTabHtml=function(assignments,mySubs,s){
  const me=byId(dbRead().users,s.id);const hasClass=!!(me&&me.classId&&classOf(me.classId));
  const info=sub=>sub;
  const now=Date.now();
  const rank=a=>{const sub=mySubs.find(x=>x.type==='assignment'&&x.refId===a.id);return sub?(a.deadline+1e15):(a.deadline<now?a.deadline+5e14:a.deadline)};
  const list=[...assignments].sort((a,b)=>rank(a)-rank(b));
  const banner=hasClass?'':`<div class="card mb" style="border-left:4px solid var(--amber)"><b>Bạn chưa tham gia lớp nào.</b> <span class="small text-muted">Hiện chỉ hiển thị bài tập chung. Nhập mã lớp để nhận bài tập của lớp.</span> <a class="btn btn-soft btn-sm" href="#/myclass" style="margin-left:8px">${icon('grad')} Tham gia lớp</a></div>`;
  if(!list.length)return banner+`<div class="card">${emptyHtml('Chưa có bài tập nào','Bài tập của lớp sẽ xuất hiện ở đây khi giảng viên giao.')}</div>`;
  return banner+`<div class="grid grid-2">${list.map(a=>{
    const sub=mySubs.find(x=>x.type==='assignment'&&x.refId===a.id);
    const past=now>a.deadline;
    const locked=(sub&&a.allowResubmit===false)||(past&&a.allowLate===false);
    const label=locked?(sub&&a.allowResubmit===false?'Không thể nộp lại':'Đã quá hạn'):(sub?'Nộp lại / sửa bài':(past?'Nộp muộn':'Nộp bài'));
    return `<div class="card"><div class="flex mb" style="justify-content:space-between;align-items:flex-start"><b style="font-size:15px">${esc(a.title)}</b>${deadlineBadge(a.deadline)}</div>
      <div class="mb">${a.classId?classBadge(a.classId):'<span class="badge badge-gray">Bài tập chung</span>'}</div>
      <p class="small text-muted mb" style="white-space:pre-wrap">${esc(a.description)}</p>
      ${CW.linksHtml(a.links)}${CW.filesHtml(a.files)}
      <p class="small mb mt">Hạn nộp: <b>${fmtDateTime(a.deadline)}</b> · ${a.allowResubmit===false?'nộp một lần':'được nộp lại'} · ${a.allowLate===false?'không nhận bài muộn':'nhận bài muộn'}</p>
      ${sub?`<div class="dl-item mb"><div class="grow"><b>${sub.status==='graded'?'Đã chấm':'Đã nộp — chờ chấm'}${sub.late?' · nộp muộn':''}</b><span>${fmtDateTime(sub.createdAt)}${(sub.attempts||1)>1?' · lần '+sub.attempts:''}</span></div>${scoreBadge(sub.score)}</div>
        ${sub.feedback?`<div class="q-explain mb">💬 Nhận xét: ${esc(sub.feedback)}</div>`:''}${CW.filesHtml(sub.files)}`:''}
      <button class="btn ${sub?'btn-ghost':'btn-primary'} btn-sm" data-submit-assign="${a.id}" ${locked?'disabled':''}>${icon('send')} ${label}</button>
    </div>`;
  }).join('')}</div>`;
};
CW.bindAssignTab=function(s){
  $$('[data-submit-assign]').forEach(b=>b.onclick=async()=>{
    const a=await mockApi.get('assignments',b.dataset.submitAssign);
    if(!a){toast('Bài tập không tồn tại hoặc không dành cho bạn','error');return}
    const subs=await mockApi.list('submissions');
    const ex=subs.find(x=>x.userId===s.id&&x.type==='assignment'&&x.refId===a.id);
    const late=Date.now()>a.deadline;
    const m=openModal(`<div class="modal-head"><h3>${ex?'Nộp lại':'Nộp bài'}: ${esc(a.title)}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div>
    <div class="modal-body">
      ${late?`<div class="q-explain mb" style="background:var(--red-bg)">Đã quá hạn — bài nộp sẽ được đánh dấu <b>nộp muộn</b>.</div>`:''}
      ${ex&&ex.status==='graded'?`<div class="q-explain mb">Bài hiện đã chấm ${ex.score}/10. Nộp lại sẽ đưa bài về trạng thái chờ chấm.</div>`:''}
      <div class="field" id="sb-f"><label>Nội dung bài làm</label><textarea id="sb-content" rows="8" placeholder="Nhập câu trả lời của bạn...">${esc(ex?ex.content:'')}</textarea><div class="err"></div></div>
      <div class="field" id="sb-ff"><label>Tệp đính kèm (tối đa ${MAX_FILES} tệp, mỗi tệp ≤ ${fmtBytes(MAX_FILE)})</label>
        ${ex&&(ex.files||[]).length?`<div class="cw-files">${ex.files.map((f,i)=>`<label class="cw-file"><input type="checkbox" data-keep="${i}" checked>${icon('file')}<span>${esc(f.name)}</span><small>${fmtBytes(f.size)}</small></label>`).join('')}</div><div class="hint">Bỏ chọn để gỡ tệp đã nộp.</div>`:''}
        <input type="file" id="sb-files" multiple><div class="err"></div></div>
    </div>
    <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="sb-send">${icon('send')} Nộp bài</button></div>`,{large:true});
    $('#sb-send',m).onclick=async()=>{
      const btn=$('#sb-send',m);const f=$('#sb-f',m),ff=$('#sb-ff',m);
      f.classList.remove('invalid');ff.classList.remove('invalid');
      btn.disabled=true;
      try{
        const nf=await readFiles($('#sb-files',m));
        const kept=ex?(ex.files||[]).filter((_,i)=>{const cb=$(`[data-keep="${i}"]`,m);return !cb||cb.checked}):[];
        const r=await CW.submit(a.id,{content:$('#sb-content',m).value,files:[...kept,...nf]});
        closeModal();toast(r.late?'Đã nộp bài (đánh dấu nộp muộn), chờ giảng viên chấm':'Đã nộp bài, chờ giảng viên chấm','success');render();
      }catch(e){
        btn.disabled=false;
        const msg=e.message||'Có lỗi xảy ra';
        const w=/tệp/i.test(msg)?ff:/ký tự|dài/.test(msg)?f:null;
        if(w){w.classList.add('invalid');$('.err',w).textContent=msg}else toast(msg,'error');
      }
    };
  });
};

/* ---------------- ADMIN: Nhật ký thao tác ---------------- */
let logRole='all',logQ='';
VIEWS.alog=async()=>{
  const all=[...(dbRead().activity||[])].reverse();
  const q=normName(logQ);
  const rows=all.filter(l=>(logRole==='all'||l.role===logRole)&&(!q||normName(l.userName+' '+l.action+' '+l.detail).includes(q))).slice(0,200);
  const classes=dbRead().classes||[];
  return `<div class="page-head"><div><h2>Nhật ký thao tác</h2><p>${all.length} thao tác quan trọng được ghi lại (tối đa 300 gần nhất).</p></div>
    <div class="head-actions"><input id="log-q" placeholder="Tìm trong nhật ký..." value="${esc(logQ)}" style="min-width:200px"><select class="role-select" id="log-role">
      <option value="all" ${logRole==='all'?'selected':''}>Mọi vai trò</option><option value="student" ${logRole==='student'?'selected':''}>Sinh viên</option><option value="teacher" ${logRole==='teacher'?'selected':''}>Giảng viên</option><option value="admin" ${logRole==='admin'?'selected':''}>Admin</option></select></div></div>
  <div class="card" style="padding:0"><div class="table-wrap" style="border:none">${rows.length?`<table><thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Chi tiết</th><th>Lớp</th></tr></thead><tbody>${rows.map(l=>`<tr><td class="small">${fmtDateTime(l.ts)}</td><td><b>${esc(l.userName||'—')}</b> ${l.role?`<span class="badge ${ROLE_BADGE[l.role]||'badge-gray'}">${ROLE_LABEL[l.role]||l.role}</span>`:''}</td><td>${esc(l.action)}</td><td class="small">${esc(l.detail)}</td><td>${l.classId?esc((byId(classes,l.classId)||{}).name||'—'):'—'}</td></tr>`).join('')}</tbody></table>`:emptyHtml('Chưa có thao tác nào khớp bộ lọc')}</div></div>`;
};
BINDS.alog=async()=>{
  $('#log-role').onchange=e=>{logRole=e.target.value;render()};
  const q=$('#log-q');let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{logQ=q.value;render().then?0:0},350)};
};

/* ---------------- Đăng ký route & sidebar ---------------- */
ROUTES.myclass={roles:['student'],label:'Lớp của tôi',icon:'grad',title:'Lớp của tôi'};
ROUTES.alog={roles:['admin'],label:'Nhật ký thao tác',icon:'shield',title:'Nhật ký thao tác'};
(function reorderRoutes(){
  const keys=Object.keys(ROUTES);
  keys.splice(keys.indexOf('myclass'),1);
  keys.splice(keys.indexOf('quiz')+1,0,'myclass');
  const copy={...ROUTES};keys.forEach(k=>delete ROUTES[k]);keys.forEach(k=>{ROUTES[k]=copy[k]});
})();
