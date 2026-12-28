'use strict';
/* NetWiz v5 — Giai đoạn 2: giao diện thi trắc nghiệm & quiz phòng */
const axTimers=[];
function axClear(){while(axTimers.length)clearInterval(axTimers.pop())}
window.addEventListener('hashchange',axClear);
const axEvery=(fn,ms)=>{const t=setInterval(fn,ms);axTimers.push(t);return t};
const mmss=sec=>{sec=Math.max(0,Math.floor(sec));return String(Math.floor(sec/60)).padStart(2,'0')+':'+String(sec%60).padStart(2,'0')};
const typeBadge=t=>`<span class="badge ${t==='multi'?'badge-violet':t==='tf'?'badge-cyan':'badge-blue'}">${QTYPE[t]}</span>`;
function examState(e,now=Date.now()){
  if(e.status!=='published')return {k:'draft',label:'Nháp',badge:'badge-gray'};
  if(now<e.openAt)return {k:'soon',label:'Chưa mở',badge:'badge-amber'};
  if(now>=e.closeAt)return {k:'closed',label:'Đã đóng',badge:'badge-blue'};
  return {k:'open',label:'Đang mở',badge:'badge-green'};
}
const exBadge=e=>{const s=examState(e);return `<span class="badge ${s.badge}">${s.label}</span>`};
const scoreTxt=x=>x==null?'—':(Math.round(x*100)/100).toString();
const roomBadge=st=>st==='lobby'?'<span class="badge badge-amber">Chờ bắt đầu</span>':st==='running'?'<span class="badge badge-green">Đang diễn ra</span>':'<span class="badge badge-blue">Đã kết thúc</span>';
function optHtml(it,sel,name,locked){
  const multi=it.type==='multi';
  return `<div class="ax-opts">${it.options.map((o,j)=>`<label class="ax-opt ${sel.includes(j)?'on':''}"><input type="${multi?'checkbox':'radio'}" name="${name}" value="${j}" ${sel.includes(j)?'checked':''} ${locked?'disabled':''}><span class="ax-key">${AX_LETTERS[j]}</span><span>${esc(o)}</span></label>`).join('')}</div>`;
}
function reviewItemsHtml(exam,answers,{showCorrect=true}={}){
  return exam.items.map((it,i)=>{
    const a=answers[it.qid]||[],cor=qCorrect(it);const ok=a.length&&sameSet(a,cor);
    return `<div class="card mb ax-rev ${ok?'ok':'bad'}"><div class="flex" style="justify-content:space-between;align-items:flex-start;gap:10px"><b>Câu ${i+1}. ${esc(it.text)}</b><span class="flex" style="gap:6px;flex-shrink:0">${typeBadge(it.type)}<span class="badge ${ok?'badge-green':a.length?'badge-red':'badge-gray'}">${ok?'Đúng':a.length?'Sai':'Bỏ trống'}</span></span></div>
    <div class="ax-opts mt">${it.options.map((o,j)=>{const mine=a.includes(j),right=cor.includes(j);return `<div class="ax-opt ro ${showCorrect&&right?'right':''} ${mine&&!right?'wrong':''}"><span class="ax-key">${AX_LETTERS[j]}</span><span>${esc(o)}</span>${mine?'<span class="badge badge-gray" style="margin-left:auto">Bạn chọn</span>':''}${showCorrect&&right?'<span class="badge badge-green" style="margin-left:auto">Đáp án đúng</span>':''}</div>`}).join('')}</div>
    ${it.explain&&showCorrect?`<div class="q-explain">💡 ${esc(it.explain)}</div>`:''}</div>`;
  }).join('');
}

/* =====================  SINH VIÊN  ===================== */
let axStuTab='exams';
VIEWS.exams=async(param,s)=>{
  const [exams,attempts,users,classes]=await Promise.all([mockApi.list('exams'),mockApi.list('examAttempts'),mockApi.list('users'),mockApi.list('classes')]);
  const me=byId(users,s.id);const cls=me&&byId(classes,me.classId);
  const head=(t,sub)=>`<div class="page-head"><div><h2>${t}</h2><p>${sub||''}</p></div></div>`;
  if(param&&param.startsWith('room.'))return `<div id="room-live"><div class="card"><div class="spinner"></div></div></div>`;
  if(param&&param.startsWith('review.')){
    try{
      const r=await AX.review(param.slice(7));
      return `<div class="page-head"><div><a class="small" href="#/exams/${r.exam.id}">← Quay lại bài kiểm tra</a><h2 style="margin-top:4px">Xem lại: ${esc(r.exam.title)}</h2><p>Lần ${r.attempt.attemptNo} · điểm ${scoreTxt(r.attempt.score)} (${r.attempt.correct}/${r.attempt.total} câu đúng)</p></div></div>`+reviewItemsHtml(r.exam,r.attempt.answers);
    }catch(e){return head('Xem lại bài làm')+`<div class="card">${emptyHtml(e.message,'Bạn có thể xem lại khi giảng viên cho phép.')}</div><div style="text-align:center"><a class="btn btn-primary" href="#/exams">Quay lại</a></div>`}
  }
  if(!cls)return head('Bài kiểm tra','Làm bài kiểm tra do giảng viên giao và tham gia quiz phòng.')+`<div class="card">${emptyHtml('Bạn chưa tham gia lớp nào','Bài kiểm tra được giao theo lớp. Vào "Lớp của tôi" để nhập mã lớp.')}<div style="text-align:center"><a class="btn btn-primary" href="#/myclass">Tham gia lớp</a></div></div>`;
  const mineOf=id=>attempts.filter(a=>a.examId===id).sort((a,b)=>a.attemptNo-b.attemptNo);
  if(param){
    const e=byId(exams,param);
    if(!e)return head('Bài kiểm tra')+`<div class="card">${emptyHtml('Bài kiểm tra không tồn tại','Có thể bài đã bị thu hồi hoặc không dành cho lớp của bạn.')}</div><div style="text-align:center"><a class="btn btn-primary" href="#/exams">Quay lại</a></div>`;
    const my=mineOf(e.id),run=my.find(a=>a.status==='in_progress'&&Date.now()<=a.deadlineAt+5000);
    if(run)return `<div id="ax-take"></div>`;
    const st=examState(e),vis=AX.vis(e),done=my.filter(a=>a.status==='submitted');
    const can=st.k==='open'&&my.length<e.maxAttempts;
    return `<div class="page-head"><div><a class="small" href="#/exams">← Danh sách bài kiểm tra</a><h2 style="margin-top:4px">${esc(e.title)}</h2><p>${exBadge(e)} · Lớp ${esc(cls.name)}</p></div></div>
    <div class="card mb"><div class="grid grid-2"><div class="dl-list">
      <div class="dl-item"><div class="grow"><b>Thời gian làm bài</b><span>${e.durationMin} phút</span></div></div>
      <div class="dl-item"><div class="grow"><b>Số câu hỏi</b><span>${e.items.length} câu</span></div></div>
      <div class="dl-item"><div class="grow"><b>Số lần được làm</b><span>${my.length}/${e.maxAttempts} lần đã dùng${e.maxAttempts>1?' · tính điểm cao nhất':''}</span></div></div></div>
      <div class="dl-list"><div class="dl-item"><div class="grow"><b>Mở bài</b><span>${fmtDateTime(e.openAt)}</span></div></div>
      <div class="dl-item"><div class="grow"><b>Đóng bài</b><span>${fmtDateTime(e.closeAt)}</span></div></div>
      <div class="dl-item"><div class="grow"><b>Xem điểm</b><span>${e.showScore==='immediately'?'Ngay sau khi nộp':e.showScore==='after_close'?'Sau khi đóng bài':'Giảng viên không công bố'}</span></div></div></div></div>
      ${e.description?`<p class="mt small text-muted">${esc(e.description)}</p>`:''}
      <div class="mt" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">${can?`<button class="btn btn-primary" id="ax-start">${icon('play')} ${my.length?'Làm lại':'Bắt đầu làm bài'}</button><span class="small text-muted">Đồng hồ bắt đầu chạy ngay khi bạn bấm. Hết giờ bài sẽ tự nộp.</span>`:`<span class="small text-muted">${st.k==='soon'?'Bài chưa mở.':st.k==='closed'?'Bài đã đóng.':my.length>=e.maxAttempts?'Bạn đã hết số lần làm bài.':''}</span>`}</div></div>
    <div class="card" style="padding:0"><div class="card-title" style="padding:16px 18px 0">${icon('clock')} Các lần làm bài</div><div class="table-wrap" style="border:none">${done.length?`<table><thead><tr><th>Lần</th><th>Nộp lúc</th><th>Kết quả</th><th>Điểm</th><th></th></tr></thead><tbody>${done.map(a=>`<tr><td>${a.attemptNo}</td><td>${fmtDateTime(a.submittedAt)}${a.autoSubmitted?' <span class="badge badge-amber">Tự nộp</span>':''}</td><td>${a.score==null?'<span class="text-muted small">Chờ công bố</span>':`${a.correct}/${a.total} câu đúng`}</td><td><b>${scoreTxt(a.score)}</b></td><td>${vis.answers?`<a class="btn btn-soft btn-sm" href="#/exams/review.${a.id}">Xem đáp án</a>`:'<span class="small text-muted">Chưa cho xem đáp án</span>'}</td></tr>`).join('')}</tbody></table>`:emptyHtml('Chưa có lần làm bài nào')}</div></div>`;
  }
  // danh sách
  const list=[...exams].sort((a,b)=>b.openAt-a.openAt);
  const stats=AX.studentStats(exams,attempts,s.id);
  const tabs=`<div class="tabs"><button class="tab ${axStuTab==='exams'?'active':''}" data-tab="exams">Bài kiểm tra (${list.length})</button><button class="tab ${axStuTab==='rooms'?'active':''}" data-tab="rooms">Quiz phòng</button></div>`;
  const hd=head('Bài kiểm tra & Quiz phòng','Làm bài kiểm tra do giảng viên giao hoặc vào phòng quiz bằng mã.');
  if(axStuTab==='rooms')return hd+tabs+`<div class="card" style="max-width:520px"><div class="card-title">${icon('zap')} Tham gia phòng quiz</div><p class="small text-muted mb">Nhập mã 6 ký tự do giảng viên cung cấp. Phòng chỉ hoạt động trong cùng trình duyệt với giảng viên (bản demo, không đồng bộ giữa các thiết bị).</p>
    <form id="room-join" class="cw-joinform" style="margin:0" novalidate><input id="room-code" maxlength="6" autocomplete="off" placeholder="VD: K7M2QX" aria-label="Mã phòng" style="text-transform:uppercase;text-align:center;letter-spacing:.25em;font-weight:700"><button class="btn btn-primary" type="submit" id="room-btn">${icon('arrowR')} Vào phòng</button></form></div>`;
  return hd+tabs+`<div class="grid grid-3 mb"><div class="card stat-card"><div><div class="stat-val">${list.filter(e=>examState(e).k==='open').length}</div><div class="small text-muted">Đang mở</div></div></div><div class="card stat-card"><div><div class="stat-val">${stats.done}/${list.length}</div><div class="small text-muted">Đã làm</div></div></div><div class="card stat-card"><div><div class="stat-val">${stats.avg==null?'—':stats.avg}</div><div class="small text-muted">Điểm trung bình</div></div></div></div>
  ${list.length?`<div class="grid grid-2">${list.map(e=>{const my=mineOf(e.id),st=examState(e),run=my.find(a=>a.status==='in_progress'&&Date.now()<=a.deadlineAt+5000);const done=my.filter(a=>a.status==='submitted');const best=done.filter(a=>a.score!=null).reduce((m,a)=>m==null||a.score>m?a.score:m,null);
    return `<div class="card"><div class="flex" style="justify-content:space-between;align-items:flex-start"><b>${esc(e.title)}</b>${exBadge(e)}</div>
    <p class="small text-muted mt">${e.items.length} câu · ${e.durationMin} phút · ${my.length}/${e.maxAttempts} lần</p><p class="small text-muted">Hạn: ${fmtDateTime(e.closeAt)}</p>
    ${done.length?`<p class="mt">Điểm cao nhất: <b>${best==null?'chờ công bố':scoreTxt(best)}</b></p>`:''}
    <div class="mt"><a class="btn ${run||(st.k==='open'&&my.length<e.maxAttempts)?'btn-primary':'btn-soft'} btn-sm" href="#/exams/${e.id}">${run?'Tiếp tục làm bài':st.k==='open'&&my.length<e.maxAttempts?(my.length?'Làm lại':'Vào làm bài'):'Xem chi tiết'}</a></div></div>`}).join('')}</div>`:`<div class="card">${emptyHtml('Chưa có bài kiểm tra nào','Khi giảng viên giao đề cho lớp của bạn, bài sẽ xuất hiện ở đây.')}</div>`}`;
};
function renderTake(root,exam,att){
  let idx=0;const ans={...att.answers};const flags=new Set(att.flags||[]);
  const order=att.order.map(id=>exam.items.find(i=>i.qid===id)).filter(Boolean);
  let submitting=false;
  root.innerHTML=`<div class="ax-bar card"><div class="flex" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><div><b>${esc(exam.title)}</b><div class="small text-muted" id="ax-count"></div></div><div class="ax-timer" id="ax-timer" role="timer" aria-live="off">--:--</div></div><div class="progress mt" style="height:8px"><div id="ax-prog" style="width:0"></div></div></div>
  <div class="grid ax-layout"><div class="card" id="ax-q"></div><div class="card ax-side"><div class="card-title">Danh sách câu</div><div class="ax-nav" id="ax-nav"></div><p class="small text-muted mt">Ô vàng: đã đánh dấu xem lại. Ô xanh: đã trả lời.</p><button class="btn btn-primary mt" id="ax-submit" style="width:100%">${icon('send')} Nộp bài</button></div></div>`;
  const persist=()=>{try{AX.saveAnswersSync(att.id,ans,[...flags])}catch(e){toast(e.message,'error')}};
  const answered=()=>order.filter(i=>(ans[i.qid]||[]).length).length;
  const paint=()=>{
    const it=order[idx];
    $('#ax-count').textContent=`Câu ${idx+1}/${order.length} · đã trả lời ${answered()}`;
    $('#ax-prog').style.width=Math.round(answered()/order.length*100)+'%';
    $('#ax-q').innerHTML=`<div class="flex" style="justify-content:space-between;align-items:flex-start;gap:10px"><h3 style="margin:0">Câu ${idx+1}. ${esc(it.text)}</h3>${typeBadge(it.type)}</div>${it.type==='multi'?'<p class="small text-muted mt">Chọn tất cả đáp án đúng.</p>':''}${optHtml(it,ans[it.qid]||[],'ax-a')}
    <div class="flex mt" style="justify-content:space-between;flex-wrap:wrap;gap:8px"><button class="btn btn-ghost btn-sm" id="ax-prev" ${idx===0?'disabled':''}>← Câu trước</button><button class="btn ${flags.has(it.qid)?'btn-soft':'btn-ghost'} btn-sm" id="ax-flag">${icon('alert')} ${flags.has(it.qid)?'Bỏ đánh dấu':'Đánh dấu xem lại'}</button><button class="btn btn-primary btn-sm" id="ax-next" ${idx===order.length-1?'disabled':''}>Câu sau →</button></div>`;
    $('#ax-nav').innerHTML=order.map((q,i)=>`<button class="ax-n ${i===idx?'cur':''} ${flags.has(q.qid)?'flag':(ans[q.qid]||[]).length?'done':''}" data-i="${i}" aria-label="Câu ${i+1}">${i+1}</button>`).join('');
    $$('#ax-nav .ax-n').forEach(b=>b.onclick=()=>{idx=+b.dataset.i;paint()});
    $$('#ax-q input').forEach(inp=>inp.onchange=()=>{
      const sel=$$('#ax-q input:checked').map(x=>+x.value);
      if(sel.length)ans[it.qid]=sel;else delete ans[it.qid];
      persist();paint();
    });
    $('#ax-prev').onclick=()=>{idx--;paint()};$('#ax-next').onclick=()=>{idx++;paint()};
    $('#ax-flag').onclick=()=>{flags.has(it.qid)?flags.delete(it.qid):flags.add(it.qid);persist();paint()};
  };
  const finish=async(auto)=>{
    if(submitting)return;submitting=true;axClear();
    try{await AX.submitAttempt(att.id,ans,[...flags]);toast(auto?'Hết giờ — bài đã được tự động nộp':'Đã nộp bài','success');render()}
    catch(e){submitting=false;toast(e.message,'error');render()}
  };
  $('#ax-submit').onclick=()=>{
    const left=order.length-answered();
    openConfirm('Nộp bài?',left?`Bạn còn ${left} câu chưa trả lời. Sau khi nộp sẽ không sửa được.`:'Sau khi nộp bạn không thể sửa bài.',()=>finish(false),'Nộp bài');
  };
  const tick=()=>{
    const left=(att.deadlineAt-Date.now())/1000;const t=$('#ax-timer');if(!t)return;
    t.textContent=mmss(left);t.classList.toggle('low',left<=60);
    if(left<=0)finish(true);
  };
  paint();tick();axEvery(tick,1000);
}
BINDS.exams=async(param,s)=>{
  axClear();
  if(param&&param.startsWith('room.'))return bindRoomStudent(param.slice(5),s);
  const root=$('#ax-take');
  if(root){
    const db=dbRead();const e=db.exams.find(x=>x.id===param);
    const att=db.examAttempts.find(a=>a.examId===param&&a.userId===s.id&&a.status==='in_progress');
    if(e&&att)renderTake(root,{...e},att);return;
  }
  const st=$('#ax-start');
  if(st)st.onclick=async()=>{st.disabled=true;try{await AX.startAttempt(param);render()}catch(e){toast(e.message,'error');st.disabled=false;render()}};
  $$('.tab').forEach(t=>t.onclick=()=>{axStuTab=t.dataset.tab;render()});
  const f=$('#room-join');
  if(f)f.onsubmit=async e=>{
    e.preventDefault();const b=$('#room-btn');b.disabled=true;
    try{const id=await AX.joinRoom($('#room-code').value);nav('exams/room.'+id)}catch(err){toast(err.message,'error');b.disabled=false}
  };
};
/* Phòng quiz — sinh viên */
function bindRoomStudent(roomId,s){
  const root=$('#room-live');let sig='';
  const draw=()=>{
    let st;try{st=AX.roomState(roomId)}catch(e){st=null}
    if(!st){root.innerHTML=`<div class="card">${emptyHtml('Không tìm thấy phòng','Bạn chưa tham gia phòng này hoặc phòng đã bị xóa.')}</div><div style="text-align:center"><a class="btn btn-primary" href="#/exams">Quay lại</a></div>`;axClear();return}
    const key=JSON.stringify([st.room.status,st.clock.phase,st.clock.idx,st.countdown>0,st.myAnswer,st.players.length,st.board.map(b=>[b.userId,b.score])]);
    if(key!==sig){sig=key;root.innerHTML=roomStudentHtml(st,s);bindRoomButtons(st,roomId)}
    const l=$('#rm-left');if(l)l.textContent=st.countdown>0?st.countdown:st.clock.left;
    const bar=$('#rm-bar');if(bar&&st.clock.phase==='running'){bar.style.width=Math.max(0,(st.clock.left-1)/st.room.secPerQuestion*100)+'%'}
  };
  draw();axEvery(draw,300);
}
function bindRoomButtons(st,roomId){
  $$('#room-live [data-pick]').forEach(b=>b.onclick=()=>{try{AX.roomAnswerSync(roomId,st.current.idx,+b.dataset.pick)}catch(e){toast(e.message,'error')}});
  const lv=$('#rm-leave');if(lv)lv.onclick=async()=>{try{await AX.leaveRoom(roomId);nav('exams')}catch(e){toast(e.message,'error')}};
}
function boardHtml(board,meId,limit){
  const rows=limit?board.slice(0,limit):board;
  return `<div class="table-wrap"><table><thead><tr><th>Hạng</th><th>Sinh viên</th><th>Điểm</th><th>Câu đúng</th><th>Thời gian</th></tr></thead><tbody>${rows.map(b=>`<tr ${b.userId===meId?'style="background:var(--primary-bg,rgba(37,99,235,.08))"':''}><td><b>${b.rank===1?'🥇':b.rank===2?'🥈':b.rank===3?'🥉':b.rank}</b></td><td>${esc(b.name)}${b.userId===meId?' <span class="badge badge-blue">Bạn</span>':''}</td><td><b>${b.score}</b></td><td>${b.correct}</td><td class="small">${(b.totalMs/1000).toFixed(1)}s</td></tr>`).join('')}</tbody></table></div>`;
}
function roomStudentHtml(st,s){
  const r=st.room;const back=`<a class="small" href="#/exams">← Thoát</a>`;
  if(r.status==='lobby')return `<div class="page-head"><div>${back}<h2 style="margin-top:4px">${esc(r.title)}</h2><p>Mã phòng <b class="mono">${esc(r.code)}</b> · ${r.total} câu · ${r.secPerQuestion}s mỗi câu</p></div></div><div class="card" style="text-align:center"><div class="spinner" style="margin:0 auto 10px"></div><b>Đang chờ giảng viên bắt đầu…</b><p class="small text-muted mt">${st.players.length} người đã vào phòng: ${st.players.map(p=>esc(p.name)).join(', ')}</p><button class="btn btn-ghost btn-sm mt" id="rm-leave">Rời phòng</button></div>`;
  if(st.countdown>0)return `<div class="card" style="text-align:center;padding:50px"><div class="small text-muted">Chuẩn bị…</div><div class="at-code" id="rm-left">${st.countdown}</div></div>`;
  if(st.clock.phase==='running'&&st.current){
    const c=st.current;
    return `<div class="page-head"><div>${back}<h2 style="margin-top:4px">${esc(r.title)}</h2><p>Câu ${c.idx+1}/${r.total} · Điểm của bạn: <b>${st.me.score}</b></p></div><div class="ax-timer" id="rm-t">⏱ <span id="rm-left">${st.clock.left}</span>s</div></div>
    <div class="progress mb" style="height:8px"><div id="rm-bar" style="width:100%;transition:width .3s linear"></div></div>
    <div class="card"><h3 style="margin-top:0">${esc(c.text)}</h3><div class="ax-opts mt">${c.options.map((o,j)=>`<button class="ax-opt ${st.myAnswer?(st.myAnswer.choice===j?'on':'ro'):''}" data-pick="${j}" ${st.myAnswer?'disabled':''}><span class="ax-key">${AX_LETTERS[j]}</span><span>${esc(o)}</span></button>`).join('')}</div>
    ${st.myAnswer?'<p class="mt small text-muted">Đã ghi nhận câu trả lời. Kết quả hiện khi hết giờ câu này.</p>':'<p class="mt small text-muted">Chọn nhanh để được nhiều điểm hơn.</p>'}</div>`;
  }
  const pastHtml=st.past.length?`<div class="card mt"><div class="card-title">Đáp án các câu đã qua</div>${st.past.map(p=>`<div class="dl-item"><div class="grow"><b>Câu ${p.idx+1}. ${esc(p.text)}</b><span>Đáp án đúng: ${AX_LETTERS[p.correct]}. ${esc(p.options[p.correct])}${p.mine==null?' · bạn không trả lời':p.ok?' · bạn đúng (+'+p.pts+')':' · bạn chọn '+AX_LETTERS[p.mine]}</span></div><span class="badge ${p.ok?'badge-green':'badge-red'}">${p.ok?'Đúng':p.mine==null?'Bỏ qua':'Sai'}</span></div>`).join('')}</div>`:'';
  return `<div class="page-head"><div>${back}<h2 style="margin-top:4px">${esc(r.title)}</h2><p>${r.status==='ended'||st.clock.phase==='ended'?'Phòng đã kết thúc':'Đang diễn ra'} · Điểm của bạn: <b>${st.me.score}</b> · ${st.me.correct}/${r.total} câu đúng</p></div></div><div class="card"><div class="card-title">${icon('trophy')} Bảng xếp hạng</div>${boardHtml(st.board,s.id)}</div>${pastHtml}`;
}

/* =====================  GIẢNG VIÊN: ngân hàng câu hỏi  ===================== */
let qf={q:'',type:'all',topic:'all'};
VIEWS.tquestions=async(_,s)=>{
  const [qs,exams]=await Promise.all([mockApi.list('questions'),mockApi.list('exams')]);
  const topics=[...new Set(qs.map(q=>q.topic).filter(Boolean))].sort();
  const f=qs.filter(q=>(qf.type==='all'||qType(q)===qf.type)&&(qf.topic==='all'||q.topic===qf.topic)&&(!qf.q||normName(q.text).includes(normName(qf.q))));
  const used=id=>exams.filter(e=>e.items.some(i=>i.qid===id)).length;
  return `<div class="page-head"><div><h2>Ngân hàng câu hỏi</h2><p>${qs.length} câu — dùng cho đề thi, quiz phòng và Quiz tự luyện của sinh viên (câu nhiều đáp án chỉ dùng cho đề thi).</p></div><div class="head-actions"><button class="btn btn-primary" id="add-q">${icon('plus')} Thêm câu hỏi</button></div></div>
  <div class="card mb" style="padding:12px 16px"><div class="flex" style="flex-wrap:wrap"><input id="qf-q" class="grow" style="min-width:180px" placeholder="Tìm câu hỏi…" aria-label="Tìm câu hỏi" value="${esc(qf.q)}"><select class="role-select" id="qf-type" aria-label="Loại câu"><option value="all">Mọi loại</option>${Object.entries(QTYPE).map(([k,v])=>`<option value="${k}" ${qf.type===k?'selected':''}>${v}</option>`).join('')}</select><select class="role-select" id="qf-topic" aria-label="Chủ đề"><option value="all">Mọi chủ đề</option>${topics.map(t=>`<option ${qf.topic===t?'selected':''}>${esc(t)}</option>`).join('')}</select></div></div>
  ${f.length?`<div class="grid">${f.map((q,i)=>{const cor=qCorrect(q);const mine=!q.createdBy||q.createdBy===s.id||s.role==='admin';return `<div class="card"><div class="flex" style="justify-content:space-between;align-items:flex-start;gap:12px"><div style="flex:1"><div class="flex" style="gap:6px;flex-wrap:wrap;margin-bottom:6px">${typeBadge(qType(q))}${q.topic?`<span class="badge badge-gray">${esc(q.topic)}</span>`:''}${used(q.id)?`<span class="badge badge-cyan">Dùng trong ${used(q.id)} đề</span>`:''}</div><b>${esc(q.text)}</b>
    <div class="grid grid-2 mt" style="gap:7px">${q.options.map((o,j)=>`<div class="small" style="padding:6px 11px;border-radius:8px;${cor.includes(j)?'background:var(--green-bg);color:var(--green);font-weight:700':'background:var(--surface2);color:var(--muted,inherit)'}">${cor.includes(j)?'✓ ':''}${AX_LETTERS[j]}. ${esc(o)}</div>`).join('')}</div>${q.explain?`<div class="q-explain">💡 ${esc(q.explain)}</div>`:''}</div>
    <div class="row-actions">${mine?`<button class="btn btn-soft btn-sm btn-icon" data-edit="${q.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${q.id}" title="Xóa">${icon('trash')}</button>`:'<span class="small text-muted">Của GV khác</span>'}</div></div></div>`}).join('')}</div>`:`<div class="card">${emptyHtml(qs.length?'Không có câu hỏi khớp bộ lọc':'Ngân hàng câu hỏi trống','Bấm "Thêm câu hỏi" để bắt đầu.')}</div>`}`;
};
function questionForm(q){
  const v=q?{type:qType(q),text:q.text,options:q.options,correct:qType(q)==='multi'?q.correct:[q.correct],explain:q.explain||'',topic:q.topic||''}:{type:'single',text:'',options:['','','',''],correct:[0],explain:'',topic:''};
  const m=openModal(`<div class="modal-head"><h3>${q?'Sửa câu hỏi':'Thêm câu hỏi'}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body"><div id="qf-form">
    <div class="field"><label>Loại câu hỏi</label><select id="qm-type">${Object.entries(QTYPE).map(([k,l])=>`<option value="${k}" ${v.type===k?'selected':''}>${l}</option>`).join('')}</select></div>
    <div class="field"><label>Nội dung <span style="color:var(--red)">*</span></label><textarea id="qm-text" rows="2" maxlength="500">${esc(v.text)}</textarea></div>
    <div class="field"><label>Chủ đề</label><input id="qm-topic" maxlength="40" value="${esc(v.topic)}" placeholder="VD: Subnetting, TCP/UDP…"></div>
    <div id="qm-opts"></div>
    <div class="field"><label>Giải thích đáp án</label><textarea id="qm-explain" rows="2" maxlength="600">${esc(v.explain)}</textarea></div>
    <div class="err" id="qm-err" style="color:var(--red);font-weight:600;font-size:13px"></div></div></div>
    <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="qm-save">${icon('check')} Lưu</button></div>`,{large:true});
  let cur={...v,options:[...v.options]};
  while(cur.options.length<4)cur.options.push('');
  const paintOpts=()=>{
    const t=$('#qm-type',m).value;
    const n=t==='tf'?2:Math.max(cur.options.length,4);
    $('#qm-opts',m).innerHTML=`<label class="small text-muted">Đáp án ${t==='multi'?'(tích các đáp án đúng)':'(chọn đáp án đúng)'} <span style="color:var(--red)">*</span></label>`+Array.from({length:t==='tf'?2:6},(_,j)=>{
      const val=t==='tf'?['Đúng','Sai'][j]:(cur.options[j]||'');
      return `<div class="flex mb" style="gap:8px"><input type="${t==='multi'?'checkbox':'radio'}" name="qm-c" value="${j}" ${cur.correct.includes(j)?'checked':''} aria-label="Đáp án ${AX_LETTERS[j]} đúng"><span class="ax-key">${AX_LETTERS[j]}</span><input class="grow qm-o" data-j="${j}" value="${esc(val)}" ${t==='tf'?'readonly':''} maxlength="200" placeholder="${j<2?'Bắt buộc':'Tùy chọn'}"></div>`}).join('');
  };
  const sync=()=>{$$('.qm-o',m).forEach(i=>{cur.options[+i.dataset.j]=i.value});cur.correct=$$('[name=qm-c]:checked',m).map(x=>+x.value)};
  $('#qm-type',m).onchange=()=>{sync();const t=$('#qm-type',m).value;if(t!=='multi')cur.correct=cur.correct.slice(0,1);if(!cur.correct.length)cur.correct=[0];paintOpts()};
  paintOpts();
  $('#qm-save',m).onclick=async()=>{
    sync();const btn=$('#qm-save',m);btn.disabled=true;$('#qm-err',m).textContent='';
    try{
      const t=$('#qm-type',m).value;
      await AX.saveQuestion({type:t,text:$('#qm-text',m).value,topic:$('#qm-topic',m).value,explain:$('#qm-explain',m).value,options:t==='tf'?[]:cur.options.slice(0,6),correct:t==='multi'?cur.correct:cur.correct[0]},q&&q.id);
      closeModal();toast(q?'Đã cập nhật câu hỏi':'Đã thêm câu hỏi','success');render();
    }catch(e){btn.disabled=false;$('#qm-err',m).textContent=e.message}
  };
}
BINDS.tquestions=async(_,s)=>{
  const qs=dbRead().questions;
  $('#add-q').onclick=()=>questionForm(null);
  $$('[data-edit]').forEach(b=>b.onclick=()=>questionForm(byId(qs,b.dataset.edit)));
  $$('[data-del]').forEach(b=>b.onclick=()=>{const q=byId(qs,b.dataset.del);openConfirm('Xóa câu hỏi?','Đề thi và phòng đã tạo vẫn giữ bản sao câu hỏi này.',async()=>{await AX.deleteQuestion(q.id);toast('Đã xóa câu hỏi','info');render()})});
  const q=$('#qf-q');let t;q.oninput=()=>{clearTimeout(t);t=setTimeout(()=>{qf.q=q.value;render()},350)};
  $('#qf-type').onchange=e=>{qf.type=e.target.value;render()};$('#qf-topic').onchange=e=>{qf.topic=e.target.value;render()};
};

/* =====================  GIẢNG VIÊN: đề thi & phòng  ===================== */
let axTeachTab='exams';
function questionPicker(db,selected,{noMulti=false,max=100}={}){
  const qs=db.questions.filter(q=>!noMulti||qType(q)!=='multi');
  return `<div class="field"><label>Chọn câu hỏi từ ngân hàng (<span id="pk-n">${selected.length}</span> đã chọn)</label><input id="pk-search" placeholder="Lọc câu hỏi…" aria-label="Lọc câu hỏi"><div class="ax-picker" id="pk-list">${qs.map(q=>`<label class="ax-pick" data-t="${esc(normName(q.text))}"><input type="checkbox" value="${q.id}" ${selected.includes(q.id)?'checked':''}><span>${esc(q.text)}</span>${typeBadge(qType(q))}</label>`).join('')||'<div class="small text-muted" style="padding:10px">Ngân hàng trống.</div>'}</div></div>`;
}
function bindPicker(m,max){
  const upd=()=>{$('#pk-n',m).textContent=$$('#pk-list input:checked',m).length};
  $$('#pk-list input',m).forEach(i=>i.onchange=()=>{if($$('#pk-list input:checked',m).length>max){i.checked=false;toast('Tối đa '+max+' câu.','error')}upd()});
  $('#pk-search',m).oninput=e=>{const q=normName(e.target.value);$$('#pk-list .ax-pick',m).forEach(l=>l.style.display=!q||l.dataset.t.includes(q)?'':'none')};
}
function examForm(db,s,e){
  const mine=db.classes.filter(c=>c.teacherId===s.id);
  const now=Date.now();
  const v=e||{classId:mine[0].id,title:'',description:'',durationMin:15,maxAttempts:1,openAt:now,closeAt:now+7*DAY,showScore:'immediately',showAnswers:'after_close',shuffle:true,status:'draft',items:[]};
  const locked=e&&db.examAttempts.some(a=>a.examId===e.id);
  const m=openModal(`<div class="modal-head"><h3>${e?'Sửa đề thi':'Tạo đề thi'}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body">
   <div class="field"><label>Tên đề thi <span style="color:var(--red)">*</span></label><input id="ex-title" maxlength="120" value="${esc(v.title)}"></div>
   <div class="grid grid-2"><div class="field"><label>Lớp</label><select id="ex-class" ${e?'disabled':''}>${mine.map(c=>`<option value="${c.id}" ${v.classId===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></div>
   <div class="field"><label>Trạng thái</label><select id="ex-status"><option value="draft" ${v.status==='draft'?'selected':''}>Nháp (SV chưa thấy)</option><option value="published" ${v.status==='published'?'selected':''}>Giao cho lớp</option></select></div></div>
   <div class="field"><label>Mô tả</label><textarea id="ex-desc" rows="2" maxlength="400">${esc(v.description)}</textarea></div>
   <div class="grid grid-2"><div class="field"><label>Thời gian làm bài (phút)</label><input type="number" id="ex-dur" min="1" max="180" value="${v.durationMin}"></div><div class="field"><label>Số lần được làm</label><input type="number" id="ex-att" min="1" max="10" value="${v.maxAttempts}"></div>
   <div class="field"><label>Mở bài lúc</label><input type="datetime-local" id="ex-open" value="${toLocalInput(v.openAt)}"></div><div class="field"><label>Đóng bài lúc</label><input type="datetime-local" id="ex-close" value="${toLocalInput(v.closeAt)}"></div>
   <div class="field"><label>Hiển thị điểm cho SV</label><select id="ex-ss"><option value="immediately" ${v.showScore==='immediately'?'selected':''}>Ngay sau khi nộp</option><option value="after_close" ${v.showScore==='after_close'?'selected':''}>Sau khi đóng bài</option><option value="hidden" ${v.showScore==='hidden'?'selected':''}>Không công bố</option></select></div>
   <div class="field"><label>Hiển thị đáp án & lời giải</label><select id="ex-sa"><option value="after_submit" ${v.showAnswers==='after_submit'?'selected':''}>Ngay sau khi nộp</option><option value="after_close" ${v.showAnswers==='after_close'?'selected':''}>Sau khi đóng bài</option><option value="never" ${v.showAnswers==='never'?'selected':''}>Không cho xem</option></select></div></div>
   <label class="check"><input type="checkbox" id="ex-shuf" ${v.shuffle?'checked':''}> Xáo trộn thứ tự câu hỏi mỗi lần làm</label>
   ${locked?'<p class="small text-muted mt">Đề đã có bài làm nên không thể đổi danh sách câu hỏi.</p>':questionPicker(db,(v.items||[]).map(i=>i.qid))}
   <div class="err" id="ex-err" style="color:var(--red);font-weight:600;font-size:13px;margin-top:8px"></div></div>
   <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="ex-save">${icon('check')} ${e?'Cập nhật':'Tạo đề'}</button></div>`,{large:true});
  if(!locked)bindPicker(m,100);
  $('#ex-save',m).onclick=async()=>{
    const btn=$('#ex-save',m);btn.disabled=true;$('#ex-err',m).textContent='';
    try{
      await AX.saveExam({title:$('#ex-title',m).value,classId:$('#ex-class',m).value,description:$('#ex-desc',m).value,durationMin:$('#ex-dur',m).value,maxAttempts:$('#ex-att',m).value,openAt:new Date($('#ex-open',m).value).getTime(),closeAt:new Date($('#ex-close',m).value).getTime(),showScore:$('#ex-ss',m).value,showAnswers:$('#ex-sa',m).value,shuffle:$('#ex-shuf',m).checked,status:$('#ex-status',m).value,questionIds:locked?[]:$$('#pk-list input:checked',m).map(x=>x.value)},e&&e.id);
      closeModal();toast(e?'Đã cập nhật đề thi':'Đã tạo đề thi','success');render();
    }catch(err){btn.disabled=false;$('#ex-err',m).textContent=err.message}
  };
}
function roomForm(db,s){
  const mine=db.classes.filter(c=>c.teacherId===s.id);
  const m=openModal(`<div class="modal-head"><h3>Tạo phòng quiz</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body">
   <div class="field"><label>Tên phòng <span style="color:var(--red)">*</span></label><input id="rm-title" maxlength="80" placeholder="VD: Ôn tập TCP/UDP"></div>
   <div class="grid grid-2"><div class="field"><label>Dành cho</label><select id="rm-class"><option value="">Mọi sinh viên có mã phòng</option>${mine.map(c=>`<option value="${c.id}">Chỉ lớp ${esc(c.name)}</option>`).join('')}</select></div><div class="field"><label>Giây cho mỗi câu</label><input type="number" id="rm-sec" min="5" max="120" value="20"></div></div>
   ${questionPicker(db,[],{noMulti:true})}<div class="err" id="rm-err" style="color:var(--red);font-weight:600;font-size:13px"></div></div>
   <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button><button class="btn btn-primary" id="rm-save">${icon('check')} Tạo phòng</button></div>`,{large:true});
  bindPicker(m,ROOM_MAX_Q);
  $('#rm-save',m).onclick=async()=>{
    const btn=$('#rm-save',m);btn.disabled=true;$('#rm-err',m).textContent='';
    try{const r=await AX.createRoom({title:$('#rm-title',m).value,classId:$('#rm-class',m).value,secPerQuestion:$('#rm-sec',m).value,questionIds:$$('#pk-list input:checked',m).map(x=>x.value)});closeModal();toast('Đã tạo phòng. Mã: '+r.code,'success');nav('texams/room.'+r.id)}
    catch(e){btn.disabled=false;$('#rm-err',m).textContent=e.message}
  };
}
function examResultsHtml(db,e,{canView=true}={}){
  const st=AX.examStats(db,e);
  const users=db.users;
  const attemptsBy=id=>st.attempts.filter(a=>a.userId===id).sort((a,b)=>a.attemptNo-b.attemptNo);
  return `<div class="grid grid-4 mb"><div class="card stat-card"><div><div class="stat-val">${st.count}/${st.members.length}</div><div class="small text-muted">Đã nộp / sĩ số</div></div></div><div class="card stat-card"><div><div class="stat-val">${st.avg==null?'—':st.avg}</div><div class="small text-muted">Điểm trung bình</div></div></div><div class="card stat-card"><div><div class="stat-val">${st.max==null?'—':st.max}</div><div class="small text-muted">Cao nhất</div></div></div><div class="card stat-card"><div><div class="stat-val">${st.min==null?'—':st.min}</div><div class="small text-muted">Thấp nhất</div></div></div></div>
  <div class="grid grid-2 mb"><div class="card"><div class="card-title">${icon('chart')} Phân bố điểm</div>${['0–2','2–4','4–6','6–8','8–10'].map((l,i)=>`<div class="flex mb" style="gap:8px"><span class="small" style="width:44px">${l}</span><div class="progress grow" style="height:10px"><div style="width:${st.count?Math.round(st.dist[i]/st.count*100):0}%"></div></div><b class="small" style="width:24px;text-align:right">${st.dist[i]}</b></div>`).join('')}</div>
  <div class="card"><div class="card-title">${icon('alert')} Câu khó nhất (tỷ lệ đúng thấp)</div>${st.count?[...st.perQ].sort((a,b)=>a.rate-b.rate).slice(0,4).map(p=>`<div class="dl-item"><div class="grow"><b class="small">${esc(p.item.text.slice(0,70))}</b></div>${rateBar(p.rate)}</div>`).join(''):'<p class="small text-muted">Chưa có bài nộp.</p>'}</div></div>
  <div class="card" style="padding:0"><div class="card-title" style="padding:16px 18px 0">${icon('users')} Kết quả từng sinh viên</div><div class="table-wrap" style="border:none">${st.members.length?`<table><thead><tr><th>Sinh viên</th><th>Số lần</th><th>Điểm cao nhất</th><th>Nộp lần cuối</th><th></th></tr></thead><tbody>${st.members.map(u=>{const at=attemptsBy(u.id),b=st.best[u.id];return `<tr><td><b>${esc(u.name)}</b></td><td>${at.length}/${e.maxAttempts}</td><td>${b?`<b>${scoreTxt(b.score)}</b> <span class="small text-muted">(${b.correct}/${b.total})</span>`:'<span class="badge badge-gray">Chưa làm</span>'}</td><td class="small">${at.length?fmtDateTime(at[at.length-1].submittedAt):'—'}${at.some(a=>a.autoSubmitted)?' <span class="badge badge-amber">Có bài tự nộp</span>':''}</td><td>${canView&&at.length?at.map(a=>`<button class="btn btn-soft btn-sm" data-att="${a.id}">Lần ${a.attemptNo}</button>`).join(' '):''}</td></tr>`}).join('')}</tbody></table>`:emptyHtml('Lớp chưa có sinh viên')}</div></div>`;
}
function attemptModal(db,a){
  const e=byId(db.exams,a.examId),u=byId(db.users,a.userId)||{};
  openModal(`<div class="modal-head"><h3>${esc(u.name||'Sinh viên')} · lần ${a.attemptNo}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body"><p class="small text-muted mb">Điểm ${scoreTxt(a.score)} (${a.correct}/${a.total}) · nộp ${fmtDateTime(a.submittedAt)}${a.autoSubmitted?' · tự động nộp khi hết giờ':''}</p>${reviewItemsHtml(e,a.answers)}</div><div class="modal-foot"><button class="btn btn-primary" data-close>Đóng</button></div>`,{large:true});
}
function examCsv(db,e){
  const st=AX.examStats(db,e);
  const rows=[['Họ tên','Email','Số lần làm','Điểm cao nhất','Số câu đúng','Tổng câu','Nộp lần cuối']];
  st.members.forEach(u=>{const at=st.attempts.filter(a=>a.userId===u.id).sort((a,b)=>a.attemptNo-b.attemptNo),b=st.best[u.id];rows.push([u.name,u.email,at.length,b?b.score:'',b?b.correct:'',b?b.total:e.items.length,at.length?fmtDateTime(at[at.length-1].submittedAt):''])});
  downloadCsv('ket-qua-'+norm(e.title).replace(/[^a-z0-9]+/g,'-').slice(0,40)+'.csv',rows);
}
VIEWS.texams=async(param,s)=>{
  const [exams,attempts,rooms,players,classes]=await Promise.all([mockApi.list('exams'),mockApi.list('examAttempts'),mockApi.list('rooms'),mockApi.list('roomPlayers'),mockApi.list('classes')]);
  const db={...dbRead()};
  if(param&&param.startsWith('room.')){
    const r=byId(rooms,param.slice(5));
    if(!r)return `<div class="page-head"><div><h2>Quiz phòng</h2></div></div>${emptyHtml('Phòng không tồn tại')}<div style="text-align:center"><a class="btn btn-primary" href="#/texams">Quay lại</a></div>`;
    return `<div class="page-head"><div><a class="small" href="#/texams">← Đề thi & Quiz phòng</a><h2 style="margin-top:4px">${esc(r.title)}</h2><p>${r.classId?'Lớp '+esc((byId(classes,r.classId)||{}).name||''):'Mọi sinh viên có mã'} · ${r.items.length} câu · ${r.secPerQuestion}s mỗi câu</p></div><div class="head-actions" id="rm-actions"></div></div><div id="room-live"></div>`;
  }
  if(param){
    const e=byId(exams,param);
    if(!e)return `<div class="page-head"><div><h2>Đề thi</h2></div></div>${emptyHtml('Đề thi không tồn tại')}<div style="text-align:center"><a class="btn btn-primary" href="#/texams">Quay lại</a></div>`;
    return `<div class="page-head"><div><a class="small" href="#/texams">← Đề thi & Quiz phòng</a><h2 style="margin-top:4px">${esc(e.title)}</h2><p>${exBadge(e)} · Lớp ${esc((byId(classes,e.classId)||{}).name||'')} · ${e.items.length} câu · ${e.durationMin} phút · tối đa ${e.maxAttempts} lần · ${fmtDateTime(e.openAt)} → ${fmtDateTime(e.closeAt)}</p></div><div class="head-actions"><button class="btn btn-ghost" id="ex-csv">${icon('file')} Xuất CSV</button></div></div>${examResultsHtml(db,e)}`;
  }
  const hd=`<div class="page-head"><div><h2>Đề thi & Quiz phòng</h2><p>Giao đề kiểm tra cho lớp, xem kết quả và mở phòng quiz trực tiếp.</p></div><div class="head-actions">${axTeachTab==='exams'?`<button class="btn btn-primary" id="ex-add">${icon('plus')} Tạo đề thi</button>`:`<button class="btn btn-primary" id="rm-add">${icon('plus')} Tạo phòng quiz</button>`}<a class="btn btn-ghost" href="#/tquestions">${icon('quiz')} Ngân hàng câu hỏi</a></div></div>
  <div class="tabs"><button class="tab ${axTeachTab==='exams'?'active':''}" data-tab="exams">Đề thi (${exams.length})</button><button class="tab ${axTeachTab==='rooms'?'active':''}" data-tab="rooms">Quiz phòng (${rooms.length})</button></div>`;
  if(axTeachTab==='rooms')return hd+(rooms.length?`<div class="grid grid-2">${[...rooms].sort((a,b)=>b.createdAt-a.createdAt).map(r=>`<div class="card"><div class="flex" style="justify-content:space-between;align-items:flex-start"><b>${esc(r.title)}</b>${roomBadge(r.status)}</div><div class="at-code" style="font-size:34px">${esc(r.code)}</div><p class="small text-muted">${r.items.length} câu · ${r.secPerQuestion}s/câu · ${players.filter(p=>p.roomId===r.id).length} người tham gia</p><div class="row-actions mt"><a class="btn btn-primary btn-sm" href="#/texams/room.${r.id}">${r.status==='ended'?'Xem kết quả':'Mở phòng'}</a><button class="btn btn-danger btn-sm btn-icon" data-delroom="${r.id}" title="Xóa">${icon('trash')}</button></div></div>`).join('')}</div>`:`<div class="card">${emptyHtml('Chưa có phòng quiz','Tạo phòng, đưa mã cho sinh viên rồi bấm Bắt đầu.')}</div>`);
  return hd+(exams.length?`<div class="card" style="padding:0"><div class="table-wrap" style="border:none"><table><thead><tr><th>Đề thi</th><th>Lớp</th><th>Trạng thái</th><th>Câu</th><th>Thời gian</th><th>Đã nộp</th><th>TB</th><th style="text-align:right">Thao tác</th></tr></thead><tbody>${[...exams].sort((a,b)=>b.createdAt-a.createdAt).map(e=>{const st=AX.examStats(db,e);return `<tr><td><b>${esc(e.title)}</b><div class="small text-muted">${fmtDateTime(e.openAt)} → ${fmtDateTime(e.closeAt)}</div></td><td>${classBadge(e.classId)}</td><td>${exBadge(e)}</td><td>${e.items.length}</td><td>${e.durationMin}′ × ${e.maxAttempts}</td><td>${st.count}/${st.members.length}</td><td>${st.avg==null?'—':st.avg}</td><td><div class="row-actions"><a class="btn btn-primary btn-sm" href="#/texams/${e.id}">Kết quả</a><button class="btn btn-ghost btn-sm" data-pub="${e.id}">${e.status==='published'?'Thu hồi':'Giao đề'}</button><button class="btn btn-soft btn-sm btn-icon" data-edit="${e.id}" title="Sửa">${icon('edit')}</button><button class="btn btn-danger btn-sm btn-icon" data-del="${e.id}" title="Xóa">${icon('trash')}</button></div></td></tr>`}).join('')}</tbody></table></div></div>`:`<div class="card">${emptyHtml('Chưa có đề thi','Bấm "Tạo đề thi", chọn câu hỏi từ ngân hàng và giao cho lớp.')}</div>`);
};
function roomTeacherHtml(db,r){
  const players=db.roomPlayers.filter(p=>p.roomId===r.id);
  const ck=roomClock(r);const board=roomBoard(players);
  const code=`<div class="card mb at-codecard"><div class="small text-muted">Mã phòng — đưa cho sinh viên</div><div class="at-code">${esc(r.code)}</div><div class="small">${roomBadge(r.status)} · ${players.length} người trong phòng${r.classId?'':' · mọi sinh viên có mã'}</div></div>`;
  if(r.status==='lobby')return code+`<div class="card"><div class="card-title">${icon('users')} Người tham gia (${players.length})</div>${players.length?`<div class="flex" style="flex-wrap:wrap;gap:8px">${players.map(p=>`<span class="badge badge-blue">${esc(p.name)}</span>`).join('')}</div>`:'<p class="small text-muted">Chưa có ai vào phòng. Phòng chỉ nhận sinh viên đăng nhập ở cùng trình duyệt (bản demo).</p>'}</div>`;
  const cur=ck.phase==='running'&&Date.now()>=r.startedAt?r.items[ck.idx]:null;
  const answered=cur?players.filter(p=>p.answers[ck.idx]).length:0;
  const perQ=r.items.map((it,i)=>{const n=players.filter(p=>p.answers[i]).length,ok=players.filter(p=>p.answers[i]&&p.answers[i].ok).length;return {it,n,ok}});
  return code+(r.status==='running'?`<div class="card mb">${Date.now()<r.startedAt?`<b>Sắp bắt đầu… ${Math.ceil((r.startedAt-Date.now())/1000)}s</b>`:cur?`<div class="flex" style="justify-content:space-between"><b>Câu ${ck.idx+1}/${r.items.length}: ${esc(cur.text)}</b><span class="ax-timer">⏱ ${ck.left}s</span></div><p class="small text-muted mt">${answered}/${players.length} sinh viên đã trả lời</p>`:'<b>Đang kết thúc…</b>'}</div>`:'')+
   `<div class="card mb"><div class="card-title">${icon('trophy')} Bảng xếp hạng</div>${board.length?boardHtml(board,'',0):'<p class="small text-muted">Chưa có người chơi.</p>'}</div>`+
   (r.status==='ended'?`<div class="card" style="padding:0"><div class="card-title" style="padding:16px 18px 0">Thống kê từng câu</div><div class="table-wrap" style="border:none"><table><thead><tr><th>Câu</th><th>Đã trả lời</th><th>Đúng</th><th>Tỷ lệ đúng</th></tr></thead><tbody>${perQ.map((p,i)=>`<tr><td><b>${i+1}.</b> ${esc(p.it.text.slice(0,80))}</td><td>${p.n}/${players.length}</td><td>${p.ok}</td><td>${rateBar(p.n?Math.round(p.ok/p.n*100):null)}</td></tr>`).join('')}</tbody></table></div></div>`:'');
}
BINDS.texams=async(param,s)=>{
  axClear();
  const db=dbRead();
  if(param&&param.startsWith('room.')){
    const id=param.slice(5);
    const draw=()=>{
      const d=dbRead();roomSweep(d);const r=byId(d.rooms,id);if(!r)return;
      const box=$('#room-live');if(!box)return;
      const html=roomTeacherHtml(d,r);const key=r.status+html.length+Date.now()%1000*0;
      if(box.dataset.h!==html){box.innerHTML=html;box.dataset.h=html}
      const a=$('#rm-actions');const ak=r.status;
      if(a&&a.dataset.k!==ak){a.dataset.k=ak;a.innerHTML=r.status==='lobby'?`<button class="btn btn-primary" id="rm-start">${icon('play')} Bắt đầu</button>`:r.status==='running'?`<button class="btn btn-danger" id="rm-end">${icon('x')} Kết thúc ngay</button>`:`<button class="btn btn-ghost" id="rm-csv">${icon('file')} Xuất CSV</button>`;
        const act=async fn=>{try{await fn();draw()}catch(e){toast(e.message,'error')}};
        const st=$('#rm-start');if(st)st.onclick=()=>act(()=>AX.startRoom(id));
        const en=$('#rm-end');if(en)en.onclick=()=>openConfirm('Kết thúc phòng?','Quiz sẽ dừng ngay với kết quả hiện tại.',()=>act(()=>AX.endRoom(id)),'Kết thúc');
        const cs=$('#rm-csv');if(cs)cs.onclick=()=>{const rows=[['Hạng','Sinh viên','Điểm','Câu đúng','Tổng thời gian (s)']];roomBoard(d.roomPlayers.filter(p=>p.roomId===id)).forEach(p=>rows.push([p.rank,p.name,p.score,p.correct,(p.totalMs/1000).toFixed(1)]));downloadCsv('quiz-phong-'+r.code+'.csv',rows);toast('Đã xuất CSV','success')};
      }
    };
    draw();axEvery(draw,500);return;
  }
  if(param){
    const e=byId(db.exams,param);if(!e)return;
    $('#ex-csv').onclick=()=>{examCsv(db,e);toast('Đã xuất CSV','success')};
    $$('[data-att]').forEach(b=>b.onclick=()=>attemptModal(db,byId(db.examAttempts,b.dataset.att)));return;
  }
  $$('.tab').forEach(t=>t.onclick=()=>{axTeachTab=t.dataset.tab;render()});
  const mine=db.classes.filter(c=>c.teacherId===s.id);
  const need=()=>{if(!mine.length){toast('Bạn cần có lớp học trước.','error');return false}return true};
  const add=$('#ex-add');if(add)add.onclick=()=>{if(need())examForm(db,s,null)};
  const ra=$('#rm-add');if(ra)ra.onclick=()=>roomForm(db,s);
  $$('[data-edit]').forEach(b=>b.onclick=()=>examForm(db,s,byId(db.exams,b.dataset.edit)));
  $$('[data-del]').forEach(b=>b.onclick=()=>{const e=byId(db.exams,b.dataset.del);openConfirm('Xóa đề thi?',`"${e.title}" và toàn bộ bài làm của sinh viên sẽ bị xóa vĩnh viễn.`,async()=>{await AX.deleteExam(e.id);toast('Đã xóa đề thi','info');render()})});
  $$('[data-pub]').forEach(b=>b.onclick=async()=>{const e=byId(db.exams,b.dataset.pub);try{await AX.setExamStatus(e.id,e.status!=='published');toast(e.status==='published'?'Đã thu hồi đề':'Đã giao đề cho lớp','success');render()}catch(err){toast(err.message,'error')}});
  $$('[data-delroom]').forEach(b=>b.onclick=()=>{const r=byId(db.rooms,b.dataset.delroom);openConfirm('Xóa phòng quiz?',`"${r.title}" cùng kết quả sẽ bị xóa.`,async()=>{await AX.deleteRoom(r.id);toast('Đã xóa phòng','info');render()})});
};

/* =====================  ADMIN (chỉ xem)  ===================== */
let axAdm={classId:'all',teacherId:'all'};
VIEWS.aexams=async()=>{
  const [exams,attempts,rooms,players,users,classes]=await Promise.all([mockApi.list('exams'),mockApi.list('examAttempts'),mockApi.list('rooms'),mockApi.list('roomPlayers'),mockApi.list('users'),mockApi.list('classes')]);
  const db={...dbRead()};
  const f=exams.filter(e=>(axAdm.classId==='all'||e.classId===axAdm.classId)&&(axAdm.teacherId==='all'||e.teacherId===axAdm.teacherId));
  const fr=rooms.filter(r=>(axAdm.teacherId==='all'||r.teacherId===axAdm.teacherId)&&(axAdm.classId==='all'||r.classId===axAdm.classId));
  const subm=attempts.filter(a=>a.status==='submitted'&&f.some(e=>e.id===a.examId));
  const avg=subm.length?round2(subm.reduce((x,a)=>x+a.score,0)/subm.length):null;
  const tname=id=>(byId(users,id)||{}).name||'—';
  return `<div class="page-head"><div><h2>Thi & Quiz toàn hệ thống</h2><p>Chỉ xem và thống kê. Đề thi do giảng viên phụ trách quản lý.</p></div></div>
  <div class="grid grid-4 mb"><div class="card stat-card"><div><div class="stat-val">${f.length}</div><div class="small text-muted">Đề thi</div></div></div><div class="card stat-card"><div><div class="stat-val">${subm.length}</div><div class="small text-muted">Bài đã nộp</div></div></div><div class="card stat-card"><div><div class="stat-val">${avg==null?'—':avg}</div><div class="small text-muted">Điểm trung bình</div></div></div><div class="card stat-card"><div><div class="stat-val">${fr.length}</div><div class="small text-muted">Phòng quiz</div></div></div></div>
  <div class="card mb" style="padding:12px 16px"><div class="flex" style="flex-wrap:wrap"><select class="role-select" id="ax-class" aria-label="Lớp"><option value="all">Mọi lớp</option>${classes.map(c=>`<option value="${c.id}" ${axAdm.classId===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select><select class="role-select" id="ax-teacher" aria-label="Giảng viên"><option value="all">Mọi giảng viên</option>${users.filter(u=>u.role==='teacher').map(t=>`<option value="${t.id}" ${axAdm.teacherId===t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select></div></div>
  <div class="card mb" style="padding:0"><div class="card-title" style="padding:16px 18px 0">Đề thi</div><div class="table-wrap" style="border:none">${f.length?`<table><thead><tr><th>Đề thi</th><th>Lớp</th><th>Giảng viên</th><th>Trạng thái</th><th>Đã nộp</th><th>TB</th><th></th></tr></thead><tbody>${f.map(e=>{const st=AX.examStats(db,e);return `<tr><td><b>${esc(e.title)}</b></td><td>${classBadge(e.classId)}</td><td>${esc(tname(e.teacherId))}</td><td>${exBadge(e)}</td><td>${st.count}/${st.members.length}</td><td>${st.avg==null?'—':st.avg}</td><td><button class="btn btn-ghost btn-sm" data-xv="${e.id}">Xem</button></td></tr>`}).join('')}</tbody></table>`:emptyHtml('Không có đề thi khớp bộ lọc')}</div></div>
  <div class="card" style="padding:0"><div class="card-title" style="padding:16px 18px 0">Phòng quiz</div><div class="table-wrap" style="border:none">${fr.length?`<table><thead><tr><th>Phòng</th><th>Mã</th><th>Giảng viên</th><th>Trạng thái</th><th>Người chơi</th><th>Người đứng đầu</th></tr></thead><tbody>${fr.map(r=>{const ps=roomBoard(players.filter(p=>p.roomId===r.id));return `<tr><td><b>${esc(r.title)}</b></td><td class="mono">${esc(r.code)}</td><td>${esc(tname(r.teacherId))}</td><td>${roomBadge(r.status)}</td><td>${ps.length}</td><td>${ps[0]?esc(ps[0].name)+' ('+ps[0].score+')':'—'}</td></tr>`}).join('')}</tbody></table>`:emptyHtml('Không có phòng quiz')}</div></div>`;
};
BINDS.aexams=async()=>{
  $('#ax-class').onchange=e=>{axAdm.classId=e.target.value;render()};$('#ax-teacher').onchange=e=>{axAdm.teacherId=e.target.value;render()};
  $$('[data-xv]').forEach(b=>b.onclick=()=>{
    const db=dbRead();const e=byId(db.exams,b.dataset.xv);
    const m=openModal(`<div class="modal-head"><h3>${esc(e.title)}</h3><button class="btn btn-ghost btn-icon" data-close>${icon('x')}</button></div><div class="modal-body">${examResultsHtml(db,e,{canView:false})}</div><div class="modal-foot"><button class="btn btn-ghost" id="xv-csv">${icon('file')} Xuất CSV</button><button class="btn btn-primary" data-close>Đóng</button></div>`,{large:true});
    $('#xv-csv',m).onclick=()=>examCsv(db,e);
  });
};

/* ---------------- Route & sidebar ---------------- */
ROUTES.exams={roles:['student'],label:'Bài kiểm tra',icon:'quiz',title:'Bài kiểm tra & Quiz phòng'};
ROUTES.texams={roles:['teacher'],label:'Đề thi & Quiz phòng',icon:'award',title:'Đề thi & Quiz phòng'};
ROUTES.aexams={roles:['admin'],label:'Thi & Quiz',icon:'award',title:'Thi & Quiz toàn hệ thống'};
ROUTES.tquestions.title='Ngân hàng câu hỏi';
(function placeRoutes(){
  const keys=Object.keys(ROUTES);
  const move=(k,after)=>{keys.splice(keys.indexOf(k),1);keys.splice(keys.indexOf(after)+1,0,k)};
  move('exams','attend');move('texams','tattend');move('aexams','aattend');
  const copy={...ROUTES};keys.forEach(k=>delete ROUTES[k]);keys.forEach(k=>{ROUTES[k]=copy[k]});
})();
