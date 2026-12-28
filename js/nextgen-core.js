'use strict';
/* =====================================================================
   NetWiz Next Generation — hạ tầng dùng chung (giai đoạn 1-2)
   Nạp SAU auth3d.js (vẫn trước DOMContentLoaded nên trước init() của
   script.js): lúc này ROUTES/VIEWS/BINDS/NT đã ở trạng thái cuối của
   các module cũ, bọc hàm mới không bị module cũ ghi đè ngược.

   HỢP ĐỒNG CHO MODULE NEXTGEN SAU (lesson-check/games/appointments/
   analytics — các file đó nạp sau file này, gọi ở cấp cao nhất):

   1) Đăng ký trang + mục sidebar (sidebar tự dựng lại từ ROUTES ở mỗi
      lần render, lọc theo roles — không cần sửa buildSidebar):
        NG.registerRoute('games',{
          roles:['student'], label:'Trò chơi', icon:'trophy',
          title:'Trò chơi ôn tập', after:'progress',   // vị trí sidebar
          view:async(param,s)=>`...html...`,
          bind:async(param,s)=>{...}                    // tùy chọn
        });
      - `after`: tên route cũ để chèn ngay sau; bỏ trống/không tồn tại
        thì mục nằm cuối sidebar. `hidden:true` = có route, không có
        mục sidebar. Router chỉ có 1 param: #/ten/param (dùng tiền tố
        kiểu 'room.xxx' như exams-ui nếu cần nhiều nhánh).
      - icon phải là khóa có sẵn trong ICONS (xem INVENTORY) hoặc module
        tự Object.assign(ICONS,{...}) trước khi đăng ký.

   2) Dữ liệu (một DB localStorage netwiz_db_v1 như cũ, migration cộng
      thêm ở dưới — KHÔNG ghi đè dữ liệu cũ):
        const db=NG.db();            // = mockApi._db() + đảm bảo schema NG
        db.gamePlays.push({...}); NG.save(db);       // = mockApi._save(db)
        NG.mutate(db=>{...});        // đọc-sửa-lưu trong một lần
        NG.config();                 // db.ngConfig hiện tại
      Schema: ngConfig{lessonPassScore:7,lessonQuizTotal:10,
      demoSkipEnabled:true}, lessonChecks[], lessonSkips[], gamePlays[],
      badgesEarned[], appointments[], ngNotifications[] (chi tiết trường
      trong NETWIZ_NEXTGEN_INVENTORY.md). Mọi bản ghi tự tạo id bằng
      uid() và createdAt=Date.now() (epoch ms như toàn bộ DB cũ).

   3) Thông báo — MỘT hệ duy nhất: NG.notify ghi db.ngNotifications,
      file này bọc NT.feed/NT.markRead nên thông báo NG hiện trong
      chuông, Trung tâm thông báo (#/notices) và thẻ dashboard như
      thông báo cũ, badge chưa đọc và "đánh dấu đã đọc" dùng chung.
        NG.notify(userId,'appointment','Lịch hẹn được xác nhận',
                  'Thứ Ba 14:00 với cô Dung','appointments');
      - type: 'appointment'|'badge'|'game'|'lesson'|'system' (khác →
        system). link: tên route (có thể kèm '/param'), mặc định
        'notices'. Trả về bản ghi đã lưu, hoặc null nếu thiếu userId/title.
      - Đang giữ một db chưa lưu (trong NG.mutate) thì truyền db đó làm
        tham số thứ 6 để ghi cùng một lần lưu, tránh mất dữ liệu:
        NG.mutate(db=>{...;NG.notify(uid2,'badge',t,b,'progress',db)});

   4) Ngày giờ Asia/Ho_Chi_Minh: NG.fmtDate(t) '21/12/2026',
      NG.fmtTime(t) '14:30', NG.fmtDateTime(t), NG.todayKey() '2026-12-21'
      (theo múi giờ VN, khác dayKey() cũ theo múi giờ máy).
      esc/toast/openModal/closeModal/openConfirm/emptyHtml/uid/icon:
      tái dùng global cũ, không tạo bản sao.
   ===================================================================== */
const NG={TZ:'Asia/Ho_Chi_Minh'};

/* ---------------- Schema dùng chung + migration cộng thêm ---------------- */
NG.COLLECTIONS=['lessonChecks','lessonSkips','gamePlays','badgesEarned','appointments','ngNotifications'];
NG.ensure=function(db){
  if(!db||typeof db!=='object')return false;
  let changed=false;
  if(!db.ngConfig||typeof db.ngConfig!=='object'||Array.isArray(db.ngConfig)){
    db.ngConfig={lessonPassScore:7,lessonQuizTotal:10,demoSkipEnabled:true};changed=true;
  }else{
    const d={lessonPassScore:7,lessonQuizTotal:10,demoSkipEnabled:true};
    for(const k in d)if(db.ngConfig[k]===undefined){db.ngConfig[k]=d[k];changed=true}
  }
  NG.COLLECTIONS.forEach(k=>{if(!Array.isArray(db[k])){db[k]=[];changed=true}});
  return changed;
};
NG.db=function(){
  const db=mockApi._db();
  if(NG.ensure(db))mockApi._save(db);
  return db;
};
NG.save=function(db){mockApi._save(db);return db};
NG.mutate=function(fn){const db=NG.db();const r=fn(db);NG.save(db);return r===undefined?db:r};
NG.config=function(db){return (db||NG.db()).ngConfig};
(function(){
  const _ngSeed=seedData;
  seedData=function(){const d=_ngSeed();NG.ensure(d);return d};
  const _ngInit=initDb;
  initDb=function(){_ngInit();const db=mockApi._db();if(NG.ensure(db))mockApi._save(db)};
})();

/* ---------------- Ngày giờ (Asia/Ho_Chi_Minh, vi-VN) ---------------- */
NG._dtf=(opts)=>new Intl.DateTimeFormat('vi-VN',{timeZone:NG.TZ,...opts});
NG.fmtDate=t=>t==null||t===''?'—':NG._dtf({day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(t));
NG.fmtTime=t=>t==null||t===''?'—':NG._dtf({hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(t));
NG.fmtDateTime=t=>t==null||t===''?'—':NG.fmtTime(t)+' · '+NG.fmtDate(t);
NG.dayKey=function(t){
  const p={};NG._dtf({year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date(t==null?Date.now():t))
    .forEach(x=>{p[x.type]=x.value});
  return p.year+'-'+p.month+'-'+p.day;
};
NG.todayKey=()=>NG.dayKey(Date.now());

/* ---------------- Đăng ký route + mục sidebar ---------------- */
NG.registerRoute=function(name,def){
  if(!name||!def||!Array.isArray(def.roles)||typeof def.view!=='function')
    throw new Error('NG.registerRoute: cần name, roles[] và view()');
  ROUTES[name]={roles:def.roles,label:def.label||def.title||name,icon:def.icon||'file',
    title:def.title||def.label||name,...(def.hidden?{hidden:true}:{})};
  VIEWS[name]=def.view;
  if(typeof def.bind==='function')BINDS[name]=def.bind;
  if(def.after&&ROUTES[def.after]&&def.after!==name){
    const keys=Object.keys(ROUTES);
    keys.splice(keys.indexOf(name),1);
    keys.splice(keys.indexOf(def.after)+1,0,name);
    const copy={...ROUTES};keys.forEach(k=>delete ROUTES[k]);keys.forEach(k=>{ROUTES[k]=copy[k]});
  }
  return ROUTES[name];
};

/* ---------------- Thông báo NG trong chuông hiện có ---------------- */
/* cat phải là khóa NT_CAT cũ để bộ lọc #/notices hoạt động; nhãn/icon
   hiển thị thì riêng theo type. */
NG.NOTIF_TYPES={
  appointment:{cat:'schedule',label:'Lịch hẹn',icon:'calendar'},
  badge:{cat:'grade',label:'Huy hiệu',icon:'award'},
  game:{cat:'grade',label:'Trò chơi',icon:'trophy'},
  lesson:{cat:'grade',label:'Bài học',icon:'check'},
  system:{cat:'system',label:'Hệ thống',icon:'bell'}
};
NG.notify=function(userId,type,title,body,link,db){
  if(!userId||!String(title||'').trim())return null;
  const own=!db; if(own)db=NG.db(); else NG.ensure(db);
  const rec={id:uid(),userId,type:NG.NOTIF_TYPES[type]?type:'system',
    title:String(title).trim(),body:String(body||''),link:link||'notices',
    read:false,createdAt:Date.now()};
  db.ngNotifications.push(rec);
  if(own){
    NG.save(db);
    const s=getSession();
    if(s&&s.id===userId&&typeof updateBell==='function')updateBell();
  }
  return rec;
};
(function(){
  if(typeof NT==='undefined'||typeof NT.feed!=='function')return;
  const _ngFeed=NT.feed;
  NT.feed=function(db,uid2){
    const out=_ngFeed(db,uid2);
    const st=(db.ustate||{})[uid2]||{};
    (db.ngNotifications||[]).filter(n=>n.userId===uid2).forEach(n=>{
      const t=NG.NOTIF_TYPES[n.type]||NG.NOTIF_TYPES.system;
      const cat=(typeof NT_CAT!=='undefined'&&NT_CAT[t.cat])||{};
      out.push({id:'ng-'+n.id,cat:t.cat,title:n.title,
        sub:(n.body?n.body+' · ':'')+ago(n.createdAt),ts:n.createdAt,
        link:n.link||'notices',
        read:!!n.read||!!(st.nread||{})['ng-'+n.id],
        badge:cat.badge||'badge-gray',tone:cat.tone||'blue',
        icon:t.icon,catLabel:t.label,ng:n.id});
    });
    return out.sort((a,b)=>b.ts-a.ts);
  };
  const _ngMark=NT.markRead;
  NT.markRead=function(ids){
    _ngMark(ids); /* ustate.nread như cũ (đã lưu DB) */
    const ng=(ids||[]).filter(i=>String(i).startsWith('ng-')).map(i=>String(i).slice(3));
    if(!ng.length)return;
    const db=NG.db();let ch=false;
    db.ngNotifications.forEach(n=>{if(ng.includes(n.id)&&!n.read){n.read=true;ch=true}});
    if(ch)NG.save(db);
  };
})();

/* ---------------- Sidebar: nhóm mở/thu + thu gọn icon ----------------
   buildSidebar gốc (script.js) dựng danh sách phẳng từ ROUTES; wrapper
   ở cuối mục này gom các mục thật đó thành nhóm logic theo vai trò
   (NG.SIDEBAR_GROUPS), không thêm/bớt mục nào: route không nằm trong
   bảng nhóm rơi vào nhóm "Khác" ở cuối thay vì biến mất — nhờ vậy
   route mới (ví dụ lab/sim mở thêm cho giảng viên/admin) tự có chỗ.
   Thứ tự tương đối trong nhóm = thứ tự ROUTES gốc. Nhóm chứa trang
   hiện tại luôn tự mở (lesson/lesson-check tính là thuộc "Bài học");
   trạng thái đóng/mở do người dùng bấm được nhớ riêng theo vai trò
   trong localStorage, mặc định mở nhóm đầu + nhóm trang hiện tại.
   Chế độ thu gọn icon (≥901px, netwiz_ng_sidebar) bỏ qua đóng/mở
   nhóm: mọi icon vẫn hiện kèm tooltip (CSS trong nextgen.css).
   Mobile ≤900px giữ nguyên off-canvas + hamburger cũ. */
NG.SIDEBAR_GROUPS={
  student:[
    {id:'hoc-tap',label:'Học tập',
     routes:['dashboard','lessons','materials','subnet','quiz','exams','assistant','flash']},
    {id:'thuc-hanh',label:'Thực hành & Mô phỏng',
     routes:['lab','models3d','tmodels3d','sim']},
    {id:'lop-lich',label:'Lớp & Lịch',
     routes:['myclass','attend','notices','calendar','appointments','resources']},
    /* Bảng xếp hạng đã gộp vào từng trò chơi + tab Tổng hợp trong
       trang games (games.js) nên không còn mục độc lập cho sinh viên;
       huy hiệu trò chơi nằm cùng nhóm này. */
    {id:'tro-choi',label:'Trò chơi kiến thức',
     routes:['games','badges']},
    {id:'hanh-trinh',label:'Hành trình học tập',ordered:true,
     routes:['myprogress','progress']}
  ],
  teacher:[
    {id:'lop-lich',label:'Lớp & Lịch',
     routes:['tdashboard','tclass','tattend','texams','tcalendar','tappointments']},
    {id:'giang-day',label:'Giảng dạy',
     routes:['tlessons','tassignments','tquestions','tsubs','tmaterials']},
    {id:'thuc-hanh',label:'Thực hành & Mô phỏng',
     routes:['lab','models3d','tmodels3d','sim']},
    {id:'ket-qua',label:'Kết quả & Thành tích',
     routes:['tprogress','analytics','games','badges']},
    {id:'thong-bao',label:'Thông báo & Hỏi đáp',
     routes:['notices','tnews','resources','assistant']}
  ],
  admin:[
    {id:'tong-quan',label:'Tổng quan & Lớp học',
     routes:['aoverview','aclasses','aattend','aexams']},
    {id:'lich-thong-bao',label:'Lịch & Thông báo',
     routes:['acalendar','aappointments','notices']},
    {id:'hoc-lieu-ket-qua',label:'Tài liệu & Kết quả',
     routes:['tmaterials','materials','tprogress','analytics','leaderboard','badges','games']},
    {id:'thuc-hanh',label:'Thực hành & Mô phỏng',
     routes:['lab','models3d','tmodels3d','sim']},
    {id:'he-thong',label:'Hệ thống',
     routes:['ausers','astats','alog']}
  ]
};
/* Trang ẩn vẫn thuộc một mục sidebar để nhóm của nó tự mở + sáng mục. */
NG.SIDEBAR_ALIAS={lesson:'lessons','lesson-check':'lessons',leaderboard:'games'};
NG.GROUPS_KEY='netwiz_ng_sidebar_groups';
NG.sidebarGroupOf=function(role,route){
  const groups=NG.SIDEBAR_GROUPS[role]||[];
  const g=groups.find(x=>x.routes.includes(route));
  return g?g.id:'khac';
};
NG._groupState=function(role){
  try{
    const all=JSON.parse(localStorage.getItem(NG.GROUPS_KEY)||'{}');
    return (all&&typeof all==='object'&&all[role]&&typeof all[role]==='object')?all[role]:{};
  }catch(e){return {}}
};
NG._saveGroupState=function(role,groupId,open){
  try{
    const all=JSON.parse(localStorage.getItem(NG.GROUPS_KEY)||'{}');
    const safe=(all&&typeof all==='object'&&!Array.isArray(all))?all:{};
    if(!safe[role]||typeof safe[role]!=='object')safe[role]={};
    safe[role][groupId]=!!open;
    localStorage.setItem(NG.GROUPS_KEY,JSON.stringify(safe));
  }catch(e){}
};
NG.SIDE_KEY='netwiz_ng_sidebar';
NG.sideCollapsed=function(){try{return localStorage.getItem(NG.SIDE_KEY)==='collapsed'}catch(e){return false}};
NG.setSide=function(collapsed){
  document.body.classList.toggle('ng-collapsed',!!collapsed);
  try{localStorage.setItem(NG.SIDE_KEY,collapsed?'collapsed':'expanded')}catch(e){}
  const b=$('#ng-side-toggle');
  if(b){
    b.setAttribute('aria-expanded',collapsed?'false':'true');
    b.setAttribute('aria-label',collapsed?'Mở rộng thanh bên':'Thu gọn thanh bên');
    b.title=collapsed?'Mở rộng thanh bên':'Thu gọn thanh bên';
  }
};
if(NG.sideCollapsed())document.body.classList.add('ng-collapsed');
(function(){
  /* Tooltip/nhãn truy cập cho từng mục — cần khi sidebar chỉ còn icon.
     Dùng title gốc của trình duyệt: .nav có overflow-y:auto nên tooltip
     CSS tự chế sẽ bị cắt ngang. Sau đó gom mục thành nhóm mở/thu bằng
     cách di chuyển chính các thẻ <a> gốc vào từng nhóm (giữ nguyên
     href/icon/nhãn, markActive vẫn truy vấn .nav-item như cũ). */
  const _ngSidebar=buildSidebar;
  buildSidebar=function(){
    _ngSidebar();
    const nav=$('#nav'),s=getSession();
    if(!nav||!s)return;
    /* Bảng xếp hạng độc lập chỉ còn ở sidebar admin (quản lý/xóa lượt);
       sinh viên/giảng viên xem trong trang Trò chơi kiến thức và route
       cũ #/leaderboard tự chuyển hướng tới đó (games.js). */
    if(s.role!=='admin'){
      const lb=nav.querySelector('.nav-item[data-route="leaderboard"]');
      if(lb)lb.remove();
    }
    const items=$$('.nav-item',nav);
    items.forEach(a=>{
      const r=ROUTES[a.dataset.route];
      const label=(r&&(r.label||r.title))||a.textContent.trim();
      a.title=label;a.setAttribute('aria-label',label);
    });
    if(!items.length)return;
    const defs=[...(NG.SIDEBAR_GROUPS[s.role]||[]),{id:'khac',label:'Khác',routes:[]}];
    const buckets=new Map(defs.map(d=>[d.id,[]]));
    items.forEach(a=>buckets.get(NG.sidebarGroupOf(s.role,a.dataset.route)).push(a));
    const shown=defs.filter(d=>buckets.get(d.id).length);
    const current=NG.SIDEBAR_ALIAS[parseHash().name]||parseHash().name;
    const currentGroup=NG.sidebarGroupOf(s.role,current);
    const saved=NG._groupState(s.role);
    const label=nav.querySelector('.nav-label');
    shown.forEach((d,gi)=>{
      const wrap=document.createElement('div');
      wrap.className='ng-nav-group';wrap.dataset.group=d.id;
      /* Nhóm trang hiện tại luôn mở; còn lại theo trạng thái đã nhớ,
         chưa từng bấm thì chỉ nhóm đầu mở để sidebar gọn ngay từ đầu. */
      const open=d.id===currentGroup
        ||(saved[d.id]!==undefined?!!saved[d.id]:gi===0);
      const head=document.createElement('button');
      head.type='button';head.className='ng-nav-group-head'+(d.id===currentGroup?' is-current':'');
      head.setAttribute('aria-expanded',open?'true':'false');
      head.setAttribute('aria-controls','ng-nav-group-'+d.id);
      head.innerHTML=`<span class="ng-nav-group-name">${esc(d.label)}</span>`
        +`<span class="ng-nav-group-count" aria-hidden="true">${buckets.get(d.id).length}</span>`
        +'<svg class="ic ng-nav-group-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>';
      head.setAttribute('aria-label',`Nhóm ${d.label}, ${buckets.get(d.id).length} mục`);
      head.title=d.label;
      const box=document.createElement('div');
      box.className='ng-nav-group-items';box.id='ng-nav-group-'+d.id;
      box.setAttribute('role','group');box.setAttribute('aria-label',d.label);
      if(!open)box.hidden=true;
      const bucket=buckets.get(d.id);
      if(d.ordered)bucket.sort((a,b)=>d.routes.indexOf(a.dataset.route)-d.routes.indexOf(b.dataset.route));
      bucket.forEach(a=>box.appendChild(a));
      head.onclick=()=>{
        const next=box.hidden;
        box.hidden=!next;
        head.setAttribute('aria-expanded',next?'true':'false');
        NG._saveGroupState(s.role,d.id,next);
      };
      wrap.append(head,box);
      nav.appendChild(wrap);
    });
    if(label)nav.prepend(label);
  };
  /* Trang kiểm tra ẩn cũng sáng mục "Bài học" như trang bài học. */
  const _ngMarkActive=markActive;
  markActive=function(name){
    _ngMarkActive(name);
    if(name==='lesson-check'){
      const a=$('.nav-item[data-route="lessons"]');
      if(a)a.classList.add('active');
    }
  };
})();

/* ---------------- Minh họa mạng ở màn hình đăng nhập ----------------
   auth3d.js đã có quả cầu 3D ở nền; đây là dải SVG nhẹ (thiết bị +
   đường truyền + gói tin chạy) dưới phần giới thiệu, tắt chuyển động
   khi prefers-reduced-motion. Không video, không thư viện thêm. */
NG.loginArt=function(){
  const hero=$('.login-hero');
  if(!hero||$('.ng-net',hero))return;
  const still=typeof reduceMotion==='function'&&reduceMotion();
  const packet=(path,dur,begin,cls)=>still?'':`<circle class="ng-net-packet ${cls}" r="3.2"><animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="${path}"/></circle>`;
  const node=(x,y,label,ico)=>`<g class="ng-net-node"><circle cx="${x}" cy="${y}" r="17"/><g transform="translate(${x-9} ${y-9}) scale(.75)">${ico}</g><text x="${x}" y="${y+32}">${label}</text></g>`;
  const el=document.createElement('div');
  el.className='ng-net';el.setAttribute('aria-hidden','true');
  el.innerHTML=`<svg viewBox="0 0 560 128" role="presentation" focusable="false">
    <path class="ng-net-link" d="M77 54 H143"/>
    <path class="ng-net-link" d="M177 54 H243"/>
    <path class="ng-net-link" d="M277 46 C330 34 370 28 423 24"/>
    <path class="ng-net-link" d="M277 64 C330 76 370 84 423 88"/>
    <path class="ng-net-link" d="M457 24 C485 32 495 42 503 50"/>
    <path class="ng-net-link" d="M457 88 C485 80 495 68 503 60"/>
    ${packet('M77 54 H243 C300 48 360 30 423 24',5,0,'')}
    ${packet('M423 88 C360 84 300 68 243 60 L77 58',6,1.6,'ng-net-packet-b')}
    ${packet('M177 54 H243',3.4,.8,'ng-net-packet-b')}
    ${node(60,54,'PC',ICONS.monitor||'')}
    ${node(160,54,'Switch',ICONS.network||'')}
    ${node(260,54,'Router',ICONS.router||'')}
    ${node(440,24,'Server',ICONS.server||'')}
    ${node(440,88,'DNS',ICONS.globe||'')}
    ${node(520,55,'Web',ICONS.wifi||'')}
  </svg>`;
  hero.appendChild(el);
};

/* ---------------- Khởi tạo khung (sau init() cũ) ---------------- */
document.addEventListener('DOMContentLoaded',()=>{
  try{
    /* Đổi nhãn hiển thị "Tiến bộ của tôi" -> "Hành trình học tập"
       (route myprogress, dữ liệu và biểu đồ giữ nguyên). Làm ở đây vì
       analytics.js đăng ký route sau file này; init() cũ đã chạy trước
       nên dựng lại sidebar một lần nếu đang đăng nhập. */
    if(ROUTES.myprogress){
      ROUTES.myprogress.label='Hành trình học tập';
      ROUTES.myprogress.title='Hành trình học tập';
      if(getSession()){
        buildSidebar();
        const cur=parseHash().name;
        markActive(cur);
        if(cur==='myprogress'){
          const t=$('#topbar-title');if(t)t.textContent=ROUTES.myprogress.title;
        }
      }
    }
    const bar=$('.topbar');
    if(bar&&!$('#ng-side-toggle')){
      const b=document.createElement('button');
      b.type='button';b.id='ng-side-toggle';b.className='btn btn-ghost btn-icon ng-side-toggle';
      b.innerHTML='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="9" y1="4" x2="9" y2="20"/></svg>';
      b.onclick=()=>NG.setSide(!document.body.classList.contains('ng-collapsed'));
      const title=$('#topbar-title',bar);
      if(title)title.before(b);else bar.prepend(b);
    }
    NG.setSide(document.body.classList.contains('ng-collapsed'));
    NG.loginArt();
    const banner=$('#lf-banner');
    if(banner){banner.setAttribute('role','alert');banner.setAttribute('aria-live','polite')}
    const eye=$('#lf-eye'),pass=$('#lf-pass');
    if(eye&&pass){
      eye.setAttribute('aria-label','Ẩn / hiện mật khẩu');
      eye.setAttribute('aria-pressed','false');
      eye.addEventListener('click',()=>eye.setAttribute('aria-pressed',pass.type==='text'?'true':'false'));
    }
  }catch(e){console.error(e)}
});
