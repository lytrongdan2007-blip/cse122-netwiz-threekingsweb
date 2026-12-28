'use strict';
/* =====================================================================
   NetWiz v5 — Giai đoạn 2: Thi trắc nghiệm & Quiz phòng (logic + dữ liệu)
   Nạp sau attendance.js. Giao diện nằm ở exams-ui.js.
   Dữ liệu:
     questions (ngân hàng, mở rộng type/topic/createdBy)
     exams, examAttempts           — đề thi giao cho lớp
     rooms, roomPlayers            — quiz phòng (đồng bộ theo đồng hồ máy,
                                     chỉ hoạt động trong cùng một trình duyệt)
   Mọi ghi dữ liệu đi qua AX.*; API thô bị chặn. Đáp án đúng của đề thi
   chỉ nằm trong db (LocalStorage) — đây là bản demo, không phải bảo mật
   phía máy chủ.
   ===================================================================== */
const AX={};
const AX_COLLECTIONS=['exams','examAttempts','rooms','roomPlayers'];
const QTYPE={single:'Một đáp án',multi:'Nhiều đáp án',tf:'Đúng / Sai'};
const AX_LETTERS='ABCDEF';
const qType=q=>q&&q.type&&QTYPE[q.type]?q.type:'single';
const qCorrect=q=>qType(q)==='multi'?[...(q.correct||[])].sort():[q.correct];
const sameSet=(a,b)=>a.length===b.length&&[...a].sort().every((v,i)=>v===[...b].sort()[i]);
const axGenCode=()=>{const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<6;i++)s+=c[Math.floor(Math.random()*c.length)];return s};
const round2=n=>Math.round(n*100)/100;

/* ---------------- Câu hỏi: kiểm tra và lưu ---------------- */
function axValidateQuestion(v){
  const type=QTYPE[v.type]?v.type:'single';
  const text=String(v.text||'').trim();
  if(text.length<5)fail('Nội dung câu hỏi cần ít nhất 5 ký tự.');
  if(text.length>500)fail('Nội dung câu hỏi tối đa 500 ký tự.');
  let options=type==='tf'?['Đúng','Sai']:(v.options||[]).map(o=>String(o||'').trim());
  if(type!=='tf'){
    // giữ nguyên vị trí để chỉ số đáp án đúng không lệch; chỉ cắt đuôi rỗng
    while(options.length&&!options[options.length-1])options.pop();
    if(options.length<2)fail('Cần ít nhất 2 đáp án.');
    if(options.length>6)fail('Tối đa 6 đáp án.');
    if(options.some(o=>!o))fail('Các đáp án phải điền liên tục, không được bỏ trống ở giữa.');
    if(options.some(o=>o.length>200))fail('Mỗi đáp án tối đa 200 ký tự.');
    if(new Set(options.map(o=>o.toLowerCase())).size!==options.length)fail('Các đáp án không được trùng nhau.');
  }
  let correct;
  if(type==='multi'){
    correct=[...new Set((v.correct||[]).map(Number))].filter(i=>i>=0&&i<options.length).sort();
    if(correct.length<2)fail('Câu nhiều đáp án cần chọn ít nhất 2 đáp án đúng.');
    if(correct.length>=options.length)fail('Không thể chọn tất cả đáp án là đúng.');
  }else{
    correct=Number(Array.isArray(v.correct)?v.correct[0]:v.correct);
    if(!Number.isInteger(correct)||correct<0||correct>=options.length)fail('Hãy chọn đáp án đúng.');
  }
  const explain=String(v.explain||'').trim();
  if(explain.length>600)fail('Giải thích tối đa 600 ký tự.');
  return {type,text,options,correct,explain,topic:String(v.topic||'').trim().slice(0,40)};
}
AX.saveQuestion=async function(v,id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const f=axValidateQuestion(v);
  if(db.questions.some(q=>q.id!==id&&normName(q.text)===normName(f.text)))fail('Ngân hàng đã có câu hỏi với nội dung này.');
  if(id){
    const q=byId(db.questions,id);if(!q)fail('Câu hỏi không tồn tại.');
    if(q.createdBy&&q.createdBy!==s.id&&s.role!=='admin')fail('Bạn chỉ được sửa câu hỏi do mình tạo.');
    Object.assign(q,f,{updatedAt:Date.now()});mockApi._save(db);CW.log('Sửa câu hỏi',f.text.slice(0,60),'');return q;
  }
  const q={id:uid(),...f,createdBy:s.id,createdAt:Date.now()};
  db.questions.push(q);mockApi._save(db);CW.log('Thêm câu hỏi',f.text.slice(0,60),'');return q;
};
AX.deleteQuestion=async function(id){
  const s=needRole('teacher','admin');await mockApi.delay();
  const db=dbRead();const q=byId(db.questions,id);if(!q)fail('Câu hỏi không tồn tại.');
  if(q.createdBy&&q.createdBy!==s.id&&s.role!=='admin')fail('Bạn chỉ được xóa câu hỏi do mình tạo.');
  db.questions=db.questions.filter(x=>x.id!==id);mockApi._save(db);CW.log('Xóa câu hỏi',q.text.slice(0,60),'');
};
const axUsage=(db,qid)=>(db.exams||[]).filter(e=>(e.items||[]).some(i=>i.qid===qid)).length;

/* ---------------- Đề thi ---------------- */
const snapItem=q=>({qid:q.id,type:qType(q),text:q.text,options:[...q.options],correct:q.correct,explain:q.explain||''});
function axValidateExam(db,s,v,existing){
  const title=String(v.title||'').trim();
  if(title.length<3)fail('Tên đề thi cần ít nhất 3 ký tự.');
  if(title.length>120)fail('Tên đề thi tối đa 120 ký tự.');
  const c=byId(db.classes,existing?existing.classId:v.classId);
  if(!c||c.teacherId!==s.id)fail('Bạn chỉ được giao đề cho lớp mình chủ nhiệm.');
  const dur=Number(v.durationMin);if(!Number.isInteger(dur)||dur<1||dur>180)fail('Thời gian làm bài phải từ 1 đến 180 phút.');
  const att=Number(v.maxAttempts);if(!Number.isInteger(att)||att<1||att>10)fail('Số lần làm bài phải từ 1 đến 10.');
  const openAt=Number(v.openAt),closeAt=Number(v.closeAt);
  if(!openAt||!closeAt||isNaN(openAt)||isNaN(closeAt))fail('Hãy chọn thời gian mở và đóng bài.');
  if(closeAt<=openAt)fail('Thời gian đóng phải sau thời gian mở.');
  if(closeAt-openAt<dur*60000)fail('Khoảng mở bài ngắn hơn thời gian làm bài.');
  if(!['immediately','after_close','hidden'].includes(v.showScore))fail('Thiết lập hiển thị điểm không hợp lệ.');
  if(!['after_submit','after_close','never'].includes(v.showAnswers))fail('Thiết lập hiển thị đáp án không hợp lệ.');
  const ids=[...new Set(v.questionIds||[])];
  let items=existing?existing.items:[];
  const hasAttempts=existing&&(db.examAttempts||[]).some(a=>a.examId===existing.id);
  if(!hasAttempts||!existing){
    if(ids.length>100)fail('Một đề tối đa 100 câu.');
    items=ids.map(id=>{const q=byId(db.questions,id);if(!q)fail('Có câu hỏi không còn trong ngân hàng.');return snapItem(q)});
  }
  const status=v.status==='published'?'published':'draft';
  if(status==='published'&&!items.length)fail('Đề cần ít nhất 1 câu hỏi trước khi công bố.');
  return {title,classId:c.id,description:String(v.description||'').trim().slice(0,400),durationMin:dur,maxAttempts:att,openAt,closeAt,showScore:v.showScore,showAnswers:v.showAnswers,shuffle:!!v.shuffle,status,items};
}
AX.saveExam=async function(v,id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();let e=id?byId(db.exams,id):null;
  if(id&&(!e||e.teacherId!==s.id))fail('Bạn không quản lý đề thi này.');
  const f=axValidateExam(db,s,v,e);
  if(db.exams.some(x=>x.id!==id&&x.classId===f.classId&&normName(x.title)===normName(f.title)))fail('Lớp này đã có đề thi cùng tên.');
  if(e){Object.assign(e,f,{updatedAt:Date.now()})}
  else{e={id:uid(),...f,teacherId:s.id,createdAt:Date.now()};db.exams.push(e)}
  mockApi._save(db);CW.log(id?'Sửa đề thi':'Tạo đề thi',`${f.title} (${f.status==='published'?'đã giao':'nháp'})`,f.classId);return e;
};
AX.deleteExam=async function(id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const e=byId(db.exams,id);
  if(!e||e.teacherId!==s.id)fail('Bạn không quản lý đề thi này.');
  const n=db.examAttempts.filter(a=>a.examId===id).length;
  db.exams=db.exams.filter(x=>x.id!==id);db.examAttempts=db.examAttempts.filter(a=>a.examId!==id);
  mockApi._save(db);CW.log('Xóa đề thi',`${e.title} (kèm ${n} bài làm)`,e.classId);return n;
};

/* ---------------- Làm bài ---------------- */
function axGrade(exam,answers){
  let correct=0;
  exam.items.forEach(it=>{
    const a=(answers&&answers[it.qid])||[];
    if(a.length&&sameSet(a,qCorrect(it)))correct++;
  });
  const total=exam.items.length;
  return {correct,total,score:total?round2(correct/total*10):0};
}
function axSweep(db){
  const now=Date.now();let ch=false;
  (db.examAttempts||[]).forEach(a=>{
    if(a.status==='in_progress'&&now>a.deadlineAt+5000){
      const ex=byId(db.exams,a.examId);
      if(ex){Object.assign(a,axGrade(ex,a.answers),{status:'submitted',submittedAt:a.deadlineAt,autoSubmitted:true});ch=true}
    }
  });
  if(ch)mockApi._save(db);
}
AX.sweep=()=>{try{axSweep(dbRead())}catch(e){console.warn(e)}};
function axStudentExam(db,s,id){
  const e=byId(db.exams,id);const u=byId(db.users,s.id);
  if(!e||e.status!=='published')fail('Bài kiểm tra không tồn tại hoặc chưa được giao.');
  if(!u||u.status!=='active'||!u.classId||u.classId!==e.classId)fail('Bài kiểm tra này không dành cho lớp của bạn.');
  return e;
}
AX.startAttempt=async function(examId){
  const s=needRole('student');await mockApi.delay();
  const db=dbRead();axSweep(db);const e=axStudentExam(db,s,examId);const now=Date.now();
  const mine=db.examAttempts.filter(a=>a.examId===examId&&a.userId===s.id);
  const running=mine.find(a=>a.status==='in_progress');
  if(running)return running;
  if(now<e.openAt)fail('Bài kiểm tra chưa mở.');
  if(now>=e.closeAt)fail('Bài kiểm tra đã đóng.');
  if(mine.length>=e.maxAttempts)fail('Bạn đã hết số lần làm bài.');
  let order=e.items.map(i=>i.qid);
  if(e.shuffle)for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  const a={id:uid(),examId,classId:e.classId,userId:s.id,attemptNo:mine.length+1,startedAt:now,deadlineAt:Math.min(now+e.durationMin*60000,e.closeAt),order,answers:{},flags:[],status:'in_progress',submittedAt:0,score:null,correct:null,total:e.items.length,autoSubmitted:false};
  db.examAttempts.push(a);mockApi._save(db);return a;
};
function axCleanAnswers(e,answers){
  const out={};
  e.items.forEach(it=>{
    const raw=answers&&answers[it.qid];if(!Array.isArray(raw))return;
    const v=[...new Set(raw.map(Number))].filter(i=>Number.isInteger(i)&&i>=0&&i<it.options.length);
    if(it.type!=='multi'&&v.length>1)v.length=1;
    if(v.length)out[it.qid]=v.sort();
  });
  return out;
}
AX.saveAnswersSync=function(attemptId,answers,flags){
  const s=needRole('student');const db=dbRead();
  const a=byId(db.examAttempts,attemptId);
  if(!a||a.userId!==s.id)fail('Bài làm không tồn tại.');
  if(a.status!=='in_progress')fail('Bài làm đã được nộp.');
  if(Date.now()>a.deadlineAt+5000)fail('Đã hết thời gian làm bài.');
  const e=byId(db.exams,a.examId);
  a.answers=axCleanAnswers(e,answers);
  a.flags=(flags||[]).filter(q=>e.items.some(i=>i.qid===q));
  mockApi._save(db);return a;
};
AX.submitAttempt=async function(attemptId,answers,flags){
  const s=needRole('student');await mockApi.delay();
  const db=dbRead();const a=byId(db.examAttempts,attemptId);
  if(!a||a.userId!==s.id)fail('Bài làm không tồn tại.');
  if(a.status!=='in_progress')fail('Bài làm đã được nộp trước đó.');
  const e=byId(db.exams,a.examId);const now=Date.now();
  const late=now>a.deadlineAt+5000;
  if(!late){a.answers=axCleanAnswers(e,answers);a.flags=(flags||[]).filter(q=>e.items.some(i=>i.qid===q))}
  Object.assign(a,axGrade(e,a.answers),{status:'submitted',submittedAt:late?a.deadlineAt:Math.min(now,a.deadlineAt),autoSubmitted:late||now>a.deadlineAt});
  mockApi._save(db);return a;
};
/* Điểm / đáp án mà sinh viên được phép xem */
function axVis(e,now=Date.now()){
  const closed=now>=e.closeAt;
  return {score:e.showScore==='immediately'||(e.showScore==='after_close'&&closed),answers:e.showAnswers==='after_submit'||(e.showAnswers==='after_close'&&closed)};
}
AX.vis=axVis;
AX.review=async function(attemptId){
  const s=needRole('student');await mockApi.delay();
  const db=dbRead();const a=byId(db.examAttempts,attemptId);
  if(!a||a.userId!==s.id)fail('Bài làm không tồn tại.');
  if(a.status!=='submitted')fail('Bài làm chưa được nộp.');
  const e=byId(db.exams,a.examId);const v=axVis(e);
  if(!v.answers)fail('Giảng viên chưa cho phép xem đáp án.');
  return {exam:e,attempt:a};
};
AX.studentStats=(exams,attempts,uid_)=>{
  const mine=attempts.filter(a=>a.userId===uid_&&a.status==='submitted'&&a.score!=null);
  const best={};mine.forEach(a=>{if(best[a.examId]==null||a.score>best[a.examId])best[a.examId]=a.score});
  const vals=Object.values(best);
  return {done:vals.length,avg:vals.length?round2(vals.reduce((x,y)=>x+y,0)/vals.length):null};
};
/* Thống kê một đề (cho giảng viên/admin) */
AX.examStats=function(db,exam){
  const attempts=db.examAttempts.filter(a=>a.examId===exam.id&&a.status==='submitted');
  const members=(db.users||[]).filter(u=>u.role==='student'&&u.classId===exam.classId&&u.status==='active');
  const best={};attempts.forEach(a=>{if(!best[a.userId]||a.score>best[a.userId].score)best[a.userId]=a});
  const scores=Object.values(best).map(a=>a.score);
  const dist=[0,0,0,0,0];scores.forEach(x=>dist[Math.min(4,Math.floor(x/2))]++);
  const perQ=exam.items.map(it=>{
    let n=0,ok=0;Object.values(best).forEach(a=>{n++;const ans=a.answers[it.qid]||[];if(ans.length&&sameSet(ans,qCorrect(it)))ok++});
    return {item:it,n,ok,rate:n?Math.round(ok/n*100):null};
  });
  return {attempts,members,best,count:scores.length,avg:scores.length?round2(scores.reduce((x,y)=>x+y,0)/scores.length):null,max:scores.length?Math.max(...scores):null,min:scores.length?Math.min(...scores):null,dist,perQ,notDone:members.filter(m=>!best[m.id])};
};

/* ---------------- Quiz phòng ---------------- */
const ROOM_MAX_Q=30;
function roomClock(r,now=Date.now()){
  const T=r.secPerQuestion*1000,n=r.items.length;
  if(r.status==='lobby')return {phase:'lobby',idx:-1,left:0};
  if(r.status==='ended')return {phase:'ended',idx:n,left:0};
  const el=now-r.startedAt;
  if(el>=n*T)return {phase:'ended',idx:n,left:0};
  const idx=Math.floor(el/T);return {phase:'running',idx,left:Math.ceil(((idx+1)*T-el)/1000),elapsedInQ:el-idx*T};
}
function roomSweep(db){
  let ch=false;
  (db.rooms||[]).forEach(r=>{if(r.status==='running'&&roomClock(r).phase==='ended'){r.status='ended';r.endedAt=r.startedAt+r.items.length*r.secPerQuestion*1000;ch=true}});
  if(ch)mockApi._save(db);
}
AX.roomClock=roomClock;
AX.createRoom=async function(v){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();
  const title=String(v.title||'').trim();
  if(title.length<3)fail('Tên phòng cần ít nhất 3 ký tự.');
  if(title.length>80)fail('Tên phòng tối đa 80 ký tự.');
  const sec=Number(v.secPerQuestion);if(!Number.isInteger(sec)||sec<5||sec>120)fail('Thời gian mỗi câu phải từ 5 đến 120 giây.');
  const ids=[...new Set(v.questionIds||[])];
  if(ids.length<1)fail('Hãy chọn ít nhất 1 câu hỏi.');
  if(ids.length>ROOM_MAX_Q)fail('Một phòng tối đa '+ROOM_MAX_Q+' câu.');
  const items=ids.map(id=>{const q=byId(db.questions,id);if(!q)fail('Có câu hỏi không còn trong ngân hàng.');if(qType(q)==='multi')fail('Quiz phòng chỉ hỗ trợ câu một đáp án và đúng/sai.');return snapItem(q)});
  let classId='';if(v.classId){const c=byId(db.classes,v.classId);if(!c||c.teacherId!==s.id)fail('Bạn chỉ được mở phòng cho lớp mình chủ nhiệm.');classId=c.id}
  let code;do{code=axGenCode()}while(db.rooms.some(r=>r.code===code&&r.status!=='ended'));
  const r={id:uid(),code,title,teacherId:s.id,classId,items,secPerQuestion:sec,status:'lobby',startedAt:0,endedAt:0,createdAt:Date.now()};
  db.rooms.push(r);mockApi._save(db);CW.log('Tạo phòng quiz',`${title} — mã ${code}`,classId);return r;
};
function ownRoom(db,s,id){const r=byId(db.rooms,id);if(!r||r.teacherId!==s.id)fail('Bạn không quản lý phòng này.');return r}
AX.startRoom=async function(id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();roomSweep(db);const r=ownRoom(db,s,id);
  if(r.status!=='lobby')fail('Phòng đã bắt đầu hoặc đã kết thúc.');
  if(!db.roomPlayers.some(p=>p.roomId===id))fail('Chưa có sinh viên nào tham gia phòng.');
  r.status='running';r.startedAt=Date.now()+3000; // 3 giây đếm ngược
  mockApi._save(db);CW.log('Bắt đầu quiz phòng',r.title,r.classId);return r;
};
AX.endRoom=async function(id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();roomSweep(db);const r=ownRoom(db,s,id);
  if(r.status==='ended')fail('Phòng đã kết thúc.');
  r.status='ended';r.endedAt=Date.now();mockApi._save(db);CW.log('Kết thúc quiz phòng',r.title,r.classId);return r;
};
AX.deleteRoom=async function(id){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const r=ownRoom(db,s,id);
  db.rooms=db.rooms.filter(x=>x.id!==id);db.roomPlayers=db.roomPlayers.filter(p=>p.roomId!==id);
  mockApi._save(db);CW.log('Xóa phòng quiz',r.title,r.classId);
};
AX.joinRoom=async function(rawCode){
  const s=needRole('student');await mockApi.delay();
  const db=dbRead();roomSweep(db);
  const code=String(rawCode||'').trim().toUpperCase();
  if(!/^[A-Z2-9]{6}$/.test(code))fail('Mã phòng gồm 6 ký tự chữ và số.');
  const r=db.rooms.find(x=>x.code===code&&x.status!=='ended');
  if(!r)fail('Không tìm thấy phòng với mã này, hoặc phòng đã kết thúc.');
  const u=byId(db.users,s.id);
  if(r.classId&&(!u||u.classId!==r.classId))fail('Phòng này chỉ dành cho một lớp khác.');
  let p=db.roomPlayers.find(x=>x.roomId===r.id&&x.userId===s.id);
  if(!p){p={id:uid(),roomId:r.id,userId:s.id,name:s.name,joinedAt:Date.now(),answers:{},score:0,correct:0,totalMs:0};db.roomPlayers.push(p);mockApi._save(db)}
  return r.id;
};
AX.leaveRoom=async function(roomId){
  const s=needRole('student');await mockApi.delay();
  const db=dbRead();const r=byId(db.rooms,roomId);
  if(!r||r.status!=='lobby')fail('Chỉ rời được phòng khi phòng chưa bắt đầu.');
  db.roomPlayers=db.roomPlayers.filter(p=>!(p.roomId===roomId&&p.userId===s.id));mockApi._save(db);
};
AX.roomAnswerSync=function(roomId,qi,choice){
  const s=needRole('student');const db=dbRead();roomSweep(db);
  const r=byId(db.rooms,roomId);if(!r)fail('Phòng không tồn tại.');
  const p=db.roomPlayers.find(x=>x.roomId===roomId&&x.userId===s.id);
  if(!p)fail('Bạn chưa tham gia phòng này.');
  const now=Date.now();const ck=roomClock(r,now);
  if(ck.phase!=='running'||now<r.startedAt)fail('Phòng không ở trạng thái đang thi.');
  if(Number(qi)!==ck.idx)fail('Câu hỏi này đã hết giờ.');
  if(p.answers[ck.idx])fail('Bạn đã trả lời câu này rồi.');
  const it=r.items[ck.idx];const c=Number(choice);
  if(!Number.isInteger(c)||c<0||c>=it.options.length)fail('Lựa chọn không hợp lệ.');
  const ok=c===it.correct;const T=r.secPerQuestion*1000;
  const pts=ok?Math.round(500+500*(1-ck.elapsedInQ/T)):0;
  p.answers[ck.idx]={choice:c,ok,ms:ck.elapsedInQ,pts};
  p.score+=pts;p.correct+=ok?1:0;p.totalMs+=ck.elapsedInQ;
  mockApi._save(db);return {ok:null,pts:null}; // không tiết lộ đúng/sai khi câu còn mở
};
/* Trạng thái phòng cho sinh viên: chỉ lộ đáp án đúng của các câu đã qua */
AX.roomState=function(roomId){
  const s=needRole('student');const db=dbRead();roomSweep(db);
  const r=byId(db.rooms,roomId);if(!r)return null;
  const me=db.roomPlayers.find(x=>x.roomId===roomId&&x.userId===s.id);
  if(!me)return null;
  const ck=roomClock(r);
  const players=db.roomPlayers.filter(p=>p.roomId===roomId);
  const board=roomBoard(players).map(p=>({userId:p.userId,name:p.name,score:p.score,correct:p.correct,totalMs:p.totalMs,rank:p.rank}));
  const cur=ck.phase==='running'&&Date.now()>=r.startedAt?r.items[ck.idx]:null;
  return {room:{id:r.id,code:r.code,title:r.title,status:r.status,startedAt:r.startedAt,secPerQuestion:r.secPerQuestion,total:r.items.length},clock:ck,
    countdown:r.status==='running'&&Date.now()<r.startedAt?Math.ceil((r.startedAt-Date.now())/1000):0,
    current:cur?{idx:ck.idx,text:cur.text,options:cur.options,type:cur.type}:null,
    myAnswer:cur?(me.answers[ck.idx]?{choice:me.answers[ck.idx].choice}:null):null,
    past:r.items.map((it,i)=>i<(ck.phase==='ended'?r.items.length:Math.max(0,ck.idx))?{idx:i,text:it.text,options:it.options,correct:it.correct,explain:it.explain,mine:me.answers[i]?me.answers[i].choice:null,ok:me.answers[i]?me.answers[i].ok:false,pts:me.answers[i]?me.answers[i].pts:0}:null).filter(Boolean),
    players:players.map(p=>({name:p.name})),board,me:{score:me.score,correct:me.correct,totalMs:me.totalMs}};
};
function roomBoard(players){
  const arr=[...players].sort((a,b)=>b.score-a.score||b.correct-a.correct||a.totalMs-b.totalMs||a.joinedAt-b.joinedAt);
  arr.forEach((p,i)=>{p.rank=i>0&&arr[i-1].score===p.score&&arr[i-1].correct===p.correct&&arr[i-1].totalMs===p.totalMs?arr[i-1].rank:i+1});
  return arr;
}
AX.roomBoard=roomBoard;

/* ---------------- Dữ liệu mẫu + di trú ---------------- */
function axSeed(db,now){
  db.exams=[];db.examAttempts=[];db.rooms=[];db.roomPlayers=[];
  (db.questions||[]).forEach(q=>{if(!q.type)q.type='single'});
  const qs=db.questions.filter(q=>qType(q)==='single').slice(0,6);
  const cl=(db.classes||[]).slice(0,2);
  cl.forEach((c,ci)=>{
    const items=qs.slice(ci*0,5).map(snapItem);
    const e={id:'ex-'+c.id+'-1',title:'Kiểm tra giữa kỳ: Nền tảng mạng',classId:c.id,teacherId:c.teacherId,description:'Bài kiểm tra trắc nghiệm về mô hình OSI, địa chỉ IP và giao thức vận chuyển.',durationMin:15,maxAttempts:2,openAt:now-3*DAY,closeAt:now+10*DAY,showScore:'immediately',showAnswers:'after_close',shuffle:true,status:'published',items,createdAt:now-4*DAY};
    db.exams.push(e);
    db.exams.push({id:'ex-'+c.id+'-2',title:'Kiểm tra cuối kỳ (nháp)',classId:c.id,teacherId:c.teacherId,description:'',durationMin:45,maxAttempts:1,openAt:now+14*DAY,closeAt:now+15*DAY,showScore:'after_close',showAnswers:'never',shuffle:false,status:'draft',items:qs.map(snapItem),createdAt:now-DAY});
    const stu=(db.users||[]).filter(u=>u.role==='student'&&u.classId===c.id);
    stu.slice(0,2).forEach((u,ui)=>{
      const answers={};items.forEach((it,i)=>{answers[it.qid]=[(i+ui)%4===0?(it.correct+1)%it.options.length:it.correct]});
      const t=now-2*DAY+ui*3600e3;
      db.examAttempts.push({id:'ea-'+e.id+'-'+u.id,examId:e.id,classId:c.id,userId:u.id,attemptNo:1,startedAt:t,deadlineAt:t+15*60000,order:items.map(i=>i.qid),answers,flags:[],status:'submitted',submittedAt:t+(8+ui)*60000,autoSubmitted:false,...axGrade(e,answers)});
    });
  });
  const c1=cl[0];
  if(c1){
    const items=qs.slice(0,4).map(snapItem);
    const t=now-5*DAY;
    const r={id:'rm-demo',code:'NETW42',title:'Ôn tập nhanh OSI & IP',teacherId:c1.teacherId,classId:c1.id,items,secPerQuestion:15,status:'ended',startedAt:t,endedAt:t+60000,createdAt:t-60000};
    db.rooms.push(r);
    (db.users||[]).filter(u=>u.role==='student'&&u.classId===c1.id).slice(0,3).forEach((u,ui)=>{
      const p={id:'rp-'+u.id,roomId:r.id,userId:u.id,name:u.name,joinedAt:t-30000,answers:{},score:0,correct:0,totalMs:0};
      items.forEach((it,i)=>{const ok=!((i+ui)%3===2);const ms=(2+ui*2+i)*1000;const pts=ok?Math.round(500+500*(1-ms/15000)):0;
        p.answers[i]={choice:ok?it.correct:(it.correct+1)%it.options.length,ok,ms,pts};p.score+=pts;p.correct+=ok?1:0;p.totalMs+=ms});
      db.roomPlayers.push(p);
    });
  }
}
const _axSeedBase=seedData;
seedData=function(){const d=_axSeedBase();axSeed(d,Date.now());return d};
const _axInitBase=initDb;
initDb=function(){
  _axInitBase();
  const db=mockApi._db();let ch=false;
  if(!Array.isArray(db.exams)){axSeed(db,Date.now());ch=true}
  else['examAttempts','rooms','roomPlayers'].forEach(k=>{if(!Array.isArray(db[k])){db[k]=[];ch=true}});
  if(ch)mockApi._save(db);
};

/* ---------------- Phạm vi dữ liệu + phân quyền ---------------- */
(function installExamLayer(){
  const _list=mockApi.list,_get=mockApi.get,_create=mockApi.create,_update=mockApi.update,_remove=mockApi.remove;
  const stripExam=e=>({...e,items:e.items.map(i=>({qid:i.qid,type:i.type,text:i.text,options:i.options}))});
  const scope=(col,arr)=>{
    const s=sess();
    if(col==='questions'){
      if(s&&s.role==='student')return arr.filter(q=>qType(q)!=='multi'&&(qType(q)!=='tf'||true));
      return arr;
    }
    if(!AX_COLLECTIONS.includes(col))return arr;
    if(!s)return [];
    const db=dbRead();
    if(s.role==='admin')return arr;
    if(s.role==='teacher')return arr.filter(x=>x.teacherId===s.id||(col==='examAttempts'&&byId(db.exams,x.examId)&&byId(db.exams,x.examId).teacherId===s.id)||(col==='roomPlayers'&&byId(db.rooms,x.roomId)&&byId(db.rooms,x.roomId).teacherId===s.id));
    if(s.role==='student'){
      const me=byId(db.users,s.id);
      if(col==='exams')return arr.filter(e=>e.status==='published'&&me&&e.classId===me.classId).map(stripExam);
      if(col==='examAttempts')return arr.filter(a=>a.userId===s.id).map(a=>{
        const e=byId(db.exams,a.examId);const v=e?axVis(e):{score:false};
        return a.status==='submitted'&&!v.score?{...a,score:null,correct:null}:a;
      });
      return []; // rooms/roomPlayers: sinh viên đi qua AX.roomState
    }
    return [];
  };
  mockApi.list=async col=>{if(col==='examAttempts'||col==='exams')AX.sweep();return scope(col,await _list.call(mockApi,col))};
  mockApi.get=async(col,id)=>{const r=await _get.call(mockApi,col,id);if(!r)return null;const o=scope(col,[r]);return o.length?o[0]:null};
  const block=(col,op)=>{
    if(AX_COLLECTIONS.includes(col))fail('Dữ liệu bài kiểm tra chỉ được thay đổi qua chức năng Bài kiểm tra.');
    if(col==='questions'){const s=sess();if(!s||!['teacher','admin'].includes(s.role))fail('Bạn không có quyền thay đổi ngân hàng câu hỏi.')}
  };
  mockApi.create=async(col,d)=>{block(col);return _create.call(mockApi,col,d)};
  mockApi.update=async(col,id,p)=>{block(col);return _update.call(mockApi,col,id,p)};
  mockApi.remove=async(col,id)=>{block(col);return _remove.call(mockApi,col,id)};
})();

/* Không cho xóa lớp khi còn dữ liệu điểm danh / đề thi / phòng quiz (tránh dữ liệu mồ côi) */
(function(){
  const _del=CW.deleteClass;
  CW.deleteClass=async function(id){
    const db=dbRead();
    const a=(db.attendance||[]).filter(x=>x.classId===id).length,e=(db.exams||[]).filter(x=>x.classId===id).length,r=(db.rooms||[]).filter(x=>x.classId===id).length;
    if(a||e||r)fail(`Lớp còn ${a} buổi điểm danh, ${e} đề thi, ${r} phòng quiz. Hãy xóa các mục này trước khi xóa lớp.`);
    return _del.call(CW,id);
  };
})();

AX.setExamStatus=async function(id,publish){
  const s=needRole('teacher');await mockApi.delay();
  const db=dbRead();const e=byId(db.exams,id);
  if(!e||e.teacherId!==s.id)fail('Bạn không quản lý đề thi này.');
  if(publish&&!e.items.length)fail('Đề cần ít nhất 1 câu hỏi trước khi công bố.');
  if(!publish&&db.examAttempts.some(a=>a.examId===id))fail('Đề đã có bài làm nên không thể chuyển về nháp.');
  e.status=publish?'published':'draft';mockApi._save(db);CW.log(publish?'Giao đề thi':'Thu hồi đề thi',e.title,e.classId);return e;
};
