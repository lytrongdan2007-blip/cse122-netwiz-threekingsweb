'use strict';
/* NetWiz v5 GĐ6 — Biểu đồ phân tích trên Dashboard theo vai trò.
   Chỉ dùng dữ liệu có thật trong hệ thống; thiếu dữ liệu thì hiển thị trạng thái trống.
   Biểu đồ vẽ bằng HTML/CSS nhẹ (không thêm thư viện), màu lấy từ biến theme nên dùng được ở Dark Mode. */
const UI6={};
UI6.pctTxt=n=>n==null?'—':n+'%';
UI6.donut=function(segs,{center='',sub='',label=''}={}){
  const tot=segs.reduce((a,s)=>a+s.v,0);
  if(!tot)return `<div class="ch-empty">${icon('chart')}<span>Chưa có dữ liệu</span></div>`;
  let acc=0;const stops=segs.filter(s=>s.v>0).map(s=>{const a=acc/tot*100;acc+=s.v;return `${s.c} ${a}% ${acc/tot*100}%`}).join(',');
  const desc=segs.map(s=>`${s.l}: ${s.v}`).join(', ');
  return `<div class="ch-donut-wrap"><div class="ch-donut" role="img" aria-label="${esc(label+'. '+desc)}" style="background:conic-gradient(${stops})"><div class="ch-donut-in"><b>${esc(center)}</b><small>${esc(sub)}</small></div></div>
  <ul class="ch-legend">${segs.map(s=>`<li><i style="background:${s.c}"></i><span>${esc(s.l)}</span><b>${s.v}</b></li>`).join('')}</ul></div>`;
};
UI6.hbars=function(rows,{max=100,unit='%',label=''}={}){
  if(!rows.length)return `<div class="ch-empty">${icon('chart')}<span>Chưa có dữ liệu</span></div>`;
  return `<div class="ch-hbars" role="list" aria-label="${esc(label)}">${rows.map(r=>`<div class="ch-hrow" role="listitem"><span class="ch-hl" title="${esc(r.l)}">${esc(r.l)}</span><div class="ch-hbar"><span style="width:${r.v==null?0:Math.max(2,Math.min(100,r.v/max*100))}%;background:${r.c||'var(--grad)'}"></span></div><b>${r.v==null?'—':(Math.round(r.v*10)/10)+unit}</b></div>`).join('')}</div>`;
};
UI6.vbars=function(rows,{label='',h=120}={}){
  const mx=Math.max(1,...rows.map(r=>r.v));
  if(!rows.some(r=>r.v>0))return `<div class="ch-empty">${icon('chart')}<span>Chưa có hoạt động nào trong giai đoạn này</span></div>`;
  return `<div class="ch-vbars" role="img" aria-label="${esc(label+'. '+rows.map(r=>r.l+': '+r.v).join(', '))}" style="height:${h+34}px">${rows.map(r=>`<div class="ch-vcol"><b>${r.v}</b><div class="ch-vbar"><span style="height:${r.v/mx*h}px;background:${r.c||'var(--grad)'}"></span></div><small>${esc(r.l)}</small></div>`).join('')}</div>`;
};
UI6.card=(title,body,sub='',cls='')=>`<div class="card ch-card ${cls}"><div class="ch-title"><b>${esc(title)}</b>${sub?`<span class="small muted">${esc(sub)}</span>`:''}</div>${body}</div>`;
UI6.section=(title,cards)=>`<div class="ui6-section"><h3 class="ui6-h">${icon('chart')} ${esc(title)}</h3><div class="grid grid-3 ch-grid">${cards.join('')}</div></div>`;
const U6C={blue:'#2563eb',green:'#16a34a',amber:'#f59e0b',red:'#dc2626',violet:'#7c3aed',gray:'#94a3b8',cyan:'#0891b2'};

UI6.student=function(db,s){
  const lessons=db.lessons||[],reads=((db.ustate||{})[s.id]||{}).reads||{};
  const doneIds=new Set((db.progress||[]).filter(p=>p.userId===s.id&&p.done).map(p=>p.lessonId));
  const done=lessons.filter(l=>doneIds.has(l.id)).length;
  const lessonCard=UI6.card('Tiến độ bài học',
    UI6.donut([{l:'Đã hoàn thành',v:done,c:U6C.green},{l:'Chưa hoàn thành',v:Math.max(0,lessons.length-done),c:U6C.gray}],{center:lessons.length?Math.round(done/lessons.length*100)+'%':'—',sub:done+'/'+lessons.length+' bài',label:'Tiến độ hoàn thành bài học'})+
    (lessons.length?UI6.hbars(lessons.map(l=>({l:l.title,v:doneIds.has(l.id)?100:Math.min(100,reads[l.id]||0)})).slice(0,6),{label:'Mức đã đọc theo bài'}):''),'Theo dữ liệu hoàn thành và mức đọc');
  const as=CW.visible(db,s.id),now=Date.now();
  const subs=(db.submissions||[]).filter(x=>x.userId===s.id&&x.type==='assignment');
  let graded=0,sub=0,late=0,todo=0;
  as.forEach(a=>{const x=subs.find(z=>z.refId===a.id);if(x)(x.status==='graded'&&x.score!=null)?graded++:sub++;else if(a.deadline<now)late++;else todo++});
  const exams=(db.exams||[]).filter(e=>e.classId===s.classId&&e.status==='published');
  let exDone=0,exOpen=0,exMiss=0;
  exams.forEach(e=>{const a=(db.examAttempts||[]).some(t=>t.examId===e.id&&t.userId===s.id&&t.status==='submitted');if(a)exDone++;else if(e.closeAt&&e.closeAt<now)exMiss++;else exOpen++});
  const statusCard=UI6.card('Bài tập & bài kiểm tra',
    `<div class="ch-sub">Bài tập</div>`+UI6.donut([{l:'Đã chấm',v:graded,c:U6C.green},{l:'Đã nộp, chờ chấm',v:sub,c:U6C.blue},{l:'Cần làm',v:todo,c:U6C.amber},{l:'Quá hạn chưa nộp',v:late,c:U6C.red}],{center:as.length,sub:'bài tập',label:'Trạng thái bài tập'})+
    `<div class="ch-sub">Bài kiểm tra</div>`+UI6.donut([{l:'Đã làm',v:exDone,c:U6C.green},{l:'Đang mở',v:exOpen,c:U6C.blue},{l:'Bỏ lỡ',v:exMiss,c:U6C.red}],{center:exams.length,sub:'đề',label:'Trạng thái bài kiểm tra'}),'Theo lớp của bạn');
  const sc=[];
  (db.submissions||[]).filter(x=>x.userId===s.id&&x.score!=null).forEach(x=>{
    const t=x.type==='quiz'?'Quiz':'BT';const nm=x.type==='assignment'?((db.assignments||[]).find(a=>a.id===x.refId)||{}).title:((db.quizzes||[]).find(q=>q.id===x.refId)||{}).title;
    sc.push({l:t+': '+(nm||'—'),v:x.score,t:x.createdAt||0})});
  (db.exams||[]).filter(e=>e.classId===s.classId).forEach(e=>{const a=(db.examAttempts||[]).filter(t=>t.examId===e.id&&t.userId===s.id&&t.status==='submitted');if(a.length)sc.push({l:'Kiểm tra: '+e.title,v:Math.max(...a.map(t=>t.score)),t:Math.max(...a.map(t=>t.submittedAt||0))})});
  sc.sort((a,b)=>b.t-a.t);
  const col=v=>v>=8?U6C.green:v>=5?U6C.blue:U6C.red;
  const resCard=UI6.card('Kết quả học tập gần đây',UI6.hbars(sc.slice(0,6).map(x=>({l:x.l,v:x.v,c:col(x.v)})),{max:10,unit:'',label:'Điểm gần đây'})+(sc.length?`<p class="small muted ch-note">Thang điểm 10. Hiển thị ${Math.min(6,sc.length)}/${sc.length} kết quả mới nhất.</p>`:'<p class="small muted ch-note">Làm bài tập, quiz hoặc bài kiểm tra để xem điểm tại đây.</p>'),'Điểm đã được chấm');
  return UI6.section('Phân tích học tập của bạn',[lessonCard,statusCard,resCard]);
};
UI6.teacher=function(db,s){
  const cls=(db.classes||[]).filter(c=>c.teacherId===s.id);
  if(!cls.length)return UI6.section('Phân tích lớp học',[UI6.card('Chưa có lớp học',`<div class="ch-empty">${icon('users')}<span>Bạn chưa phụ trách lớp nào. Tạo lớp trong mục “Lớp của tôi”.</span></div>`)]);
  const reps=cls.map(c=>({c,rows:classReport(db,c.id)}));
  const all=reps.flatMap(r=>r.rows);
  const attRows=reps.map(r=>{const v=r.rows.map(x=>x.att.rate).filter(x=>x!=null);return {l:r.c.name,v:v.length?Math.round(v.reduce((a,b)=>a+b,0)/v.length):null,c:null}});
  attRows.forEach(r=>{r.c=r.v==null?null:r.v<AT_LOW_RATE?U6C.red:U6C.green});
  const lowAtt=all.filter(x=>x.att.rate!=null&&x.att.rate<AT_LOW_RATE).length;
  const attCard=UI6.card('Chuyên cần theo lớp',UI6.hbars(attRows,{label:'Tỉ lệ chuyên cần trung bình mỗi lớp'})+`<p class="small muted ch-note">${all.length?`${lowAtt} sinh viên dưới ngưỡng ${AT_LOW_RATE}%.`:'Chưa có sinh viên trong các lớp.'} Chỉ tính các buổi đã đóng.</p>`,'Từ dữ liệu điểm danh');
  let sub=0,tot=0;all.forEach(x=>{sub+=x.submitted;tot+=x.assigns});
  const subCard=UI6.card('Tình hình nộp bài',UI6.donut([{l:'Đã nộp',v:sub,c:U6C.green},{l:'Chưa nộp',v:Math.max(0,tot-sub),c:U6C.amber}],{center:tot?Math.round(sub/tot*100)+'%':'—',sub:'đã nộp',label:'Tỉ lệ nộp bài tập'})+UI6.hbars(reps.map(r=>{const a=r.rows.reduce((x,y)=>x+y.assigns,0),b=r.rows.reduce((x,y)=>x+y.submitted,0);return {l:r.c.name,v:a?Math.round(b/a*100):null}}),{label:'Tỉ lệ nộp bài theo lớp'}),'Số bài nộp / số bài được giao');
  const dist=[0,0,0,0,0],lab=['0–2','2–4','4–6','6–8','8–10'];let n=0;
  all.forEach(x=>{const v=[x.asAvg,x.exAvg].filter(y=>y!=null);if(!v.length)return;n++;const m=v.reduce((a,b)=>a+b,0)/v.length;dist[Math.min(4,Math.floor(m/2))]++});
  const scoreCard=UI6.card('Phân bố điểm trung bình',UI6.vbars(dist.map((v,i)=>({l:lab[i],v,c:i<2?U6C.red:i<3?U6C.amber:U6C.green})),{label:'Số sinh viên theo khoảng điểm',h:100})+`<p class="small muted ch-note">${n?`Trung bình của điểm bài tập và kiểm tra, ${n} sinh viên có điểm.`:'Chưa có điểm đã chấm.'}</p>`,'Bài tập + kiểm tra');
  return UI6.section('Phân tích lớp học',[attCard,subCard,scoreCard]);
};
UI6.admin=function(db){
  const us=db.users||[],cnt=r=>us.filter(u=>u.role===r).length;
  const roleCard=UI6.card('Người dùng theo vai trò',UI6.donut([{l:'Sinh viên',v:cnt('student'),c:U6C.blue},{l:'Giảng viên',v:cnt('teacher'),c:U6C.violet},{l:'Admin',v:cnt('admin'),c:U6C.red}],{center:us.length,sub:'tài khoản',label:'Người dùng theo vai trò'})+`<p class="small muted ch-note">${us.filter(u=>u.status!=='active').length} tài khoản không hoạt động.</p>`,'Toàn hệ thống');
  const cl=db.classes||[];
  const clsCard=UI6.card('Sinh viên theo lớp',UI6.hbars(cl.map(c=>({l:c.name,v:us.filter(u=>u.role==='student'&&u.classId===c.id).length})),{max:Math.max(1,...cl.map(c=>us.filter(u=>u.role==='student'&&u.classId===c.id).length)),unit:'',label:'Số sinh viên mỗi lớp'})+`<p class="small muted ch-note">${cl.length} lớp · ${cnt('teacher')} giảng viên · ${(db.lessons||[]).length} bài học.</p>`,'Quy mô lớp');
  const days=[];for(let i=6;i>=0;i--){const d=new Date();d.setHours(0,0,0,0);d.setDate(d.getDate()-i);days.push({t:+d,l:String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0'),v:0})}
  (db.activity||[]).forEach(a=>{const d=days.find(x=>a.ts>=x.t&&a.ts<x.t+86400000);if(d)d.v++});
  const act=UI6.card('Hoạt động hệ thống 7 ngày',UI6.vbars(days,{label:'Số thao tác ghi nhận mỗi ngày',h:100})+'<p class="small muted ch-note">Chỉ tính các thao tác được hệ thống ghi nhật ký (lớp, bài tập, điểm danh, thi...).</p>','Nhật ký hoạt động');
  return UI6.section('Phân tích hệ thống',[roleCard,clsCard,act]);
};
['dashboard','tdashboard','aoverview'].forEach(name=>{
  const base=VIEWS[name];if(!base)return;
  VIEWS[name]=async(p,s)=>{
    const html=await base(p,s);
    try{
      const db=dbRead();
      const extra=name==='dashboard'?UI6.student(db,s):name==='tdashboard'?UI6.teacher(db,s):UI6.admin(db);
      return html+extra;
    }catch(e){console.warn('UI6',e);return html}
  };
});
