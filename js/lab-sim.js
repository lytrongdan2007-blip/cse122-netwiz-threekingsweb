'use strict';
/* NetWiz — Mô phỏng gói tin trên mạng TỰ DỰNG trong Lab (2D SVG).
   Một thẻ học tập dùng chung cho trang Lab (#/lab, dưới workspace) và trang
   Mô phỏng gói tin (#/sim, mục "Mạng tôi tự dựng" dưới mạng mẫu có sẵn).
   Cả hai route hiện chỉ dành cho sinh viên (ROUTES trong script.js); giảng
   viên không có route sim/lab riêng nên không gắn thêm nơi nào khác.

   Dữ liệu: sơ đồ thật của Lab — ở Lab đọc `labState` sống, ở trang Mô phỏng
   đọc bản ghi db.lab id='topo'. Bản ghi này DÙNG CHUNG mọi tài khoản trong
   cùng trình duyệt (kiến trúc cũ, đợt này không tách theo sinh viên).
   Chữ ký dữ liệu được kiểm tra mỗi lần DOM đổi / trước mỗi thao tác: sơ đồ
   sửa (thiết bị, dây, IP, vị trí) là mô phỏng đặt lại, không chạy đường cũ.

   Luật kiểm tra bám đúng ping cũ trong script.js: BFS trên dây nối thật,
   cần IP hai đầu, cùng subnet = cùng prefix + cùng địa chỉ mạng sau mask,
   khác subnet phải có router ở giữa đường, cùng subnet mà vòng qua router
   thì cảnh báo bất thường. Không có đường / thiếu IP / khác subnet không
   router -> báo rõ và KHÔNG chạy gói tin thành công giả (chỉ tô đường vật
   lý đứt nét khi có). Chỉ hiển thị IP/gateway đã khai thật, không bịa
   MAC/TTL cụ thể.

   Hợp đồng với chế độ trình chiếu (viewer-tools.js): thẻ .nw-ls-card
   [data-nw-presentable="lab-sim"], .nw-ls-title, .nw-ls-stage,
   .nw-ls-step-text, .nw-ls-controls, nút [data-nw-step="prev|next|play"].
   Khung thẻ dựng MỘT lần rồi chỉ cập nhật từng vùng (SVG, giải thích, nhật
   ký) để không xóa nút mà viewer-tools gắn thêm vào tiêu đề/điều khiển. */
(function(){
  const escH=s=>typeof esc==='function'?esc(String(s==null?'':s))
    :String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const reduced=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const typeOf=d=>(typeof DEV_TYPES!=='undefined'&&DEV_TYPES[d.type])?d.type:'pc';
  const typeLabel=d=>DEV_TYPES[typeOf(d)].label;
  const routeName=()=>String(location.hash||'').replace(/^#\/?/,'').split(/[./?]/)[0];

  /* ---------- Đọc + làm sạch sơ đồ thật ---------- */
  function readTopo(where){
    let raw=null;
    try{
      if(where==='lab'&&typeof labState!=='undefined'&&labState)raw=labState;
      else{
        /* Sơ đồ riêng của tài khoản đang đăng nhập qua NWLabTopo
           (js/lab-access.js, nạp sau file này nên kiểm tra lúc chạy);
           chưa có module đó thì đọc bản ghi 'topo' cũ như trước.
           Observer gọi thường xuyên: chỉ đọc lại khi DB hoặc tài khoản đổi. */
        const str=localStorage.getItem('netwiz_db_v1')||'';
        const sid=(typeof getSession==='function'&&(getSession()||{}).id)||'';
        const key=sid+'\n'+str;
        if(key!==readTopo._key){readTopo._key=key;
          readTopo._raw=(window.NWLabTopo&&typeof NWLabTopo.current==='function')
            ?NWLabTopo.current()
            :((typeof mockApi!=='undefined'&&mockApi._db)?((mockApi._db().lab||[]).find(x=>x.id==='topo')||null):null)}
        raw=readTopo._raw;
      }
    }catch(e){raw=null}
    const devices=((raw&&raw.devices)||[]).filter(d=>d&&d.id!=null).map(d=>({
      id:String(d.id),type:d.type||'pc',name:String(d.name||'Thiết bị'),
      x:Number.isFinite(+d.x)?+d.x:450,y:Number.isFinite(+d.y)?+d.y:240,
      ip:String(d.ip||'').trim(),gateway:String(d.gateway||'').trim(),mac:String(d.mac||'').trim()
    }));
    const ids=new Set(devices.map(d=>d.id));
    const seen=new Set(),links=[];
    ((raw&&raw.links)||[]).forEach(l=>{
      if(!l)return;const a=String(l.a),b=String(l.b);
      if(a===b||!ids.has(a)||!ids.has(b))return;
      const k=[a,b].sort().join('|');if(seen.has(k))return;seen.add(k);
      links.push({a,b});
    });
    return {devices,links};
  }
  const signature=t=>JSON.stringify([t.devices.map(d=>[d.id,d.type,d.name,d.x,d.y,d.ip,d.gateway]),t.links.map(l=>[l.a,l.b])]);

  /* BFS trên dây nối thật — cùng cách labPath() của script.js nhưng chạy trên
     bản sao sơ đồ của thẻ này (dùng được cả ở trang Mô phỏng, nơi labState
     có thể chưa nạp), và không bao giờ ném lỗi khi không có đường. */
  function findPath(t,a,b){
    const adj={};t.devices.forEach(d=>adj[d.id]=[]);
    t.links.forEach(l=>{adj[l.a].push(l.b);adj[l.b].push(l.a)});
    if(!adj[a]||!adj[b])return null;
    const q=[[a]],seen=new Set([a]);
    while(q.length){const p=q.shift(),last=p[p.length-1];
      if(last===b)return p;
      for(const n of adj[last])if(!seen.has(n)){seen.add(n);q.push([...p,n])}}
    return null;
  }
  /* IP/prefix hợp lệ theo đúng editor của Lab (validIp + prefix 0–32). */
  function parseIp(s){
    const m=String(s||'').match(/^(.+)\/(\d+)$/);
    if(!m||typeof validIp!=='function'||!validIp(m[1])||+m[2]>32)return null;
    return {ip:m[1],p:+m[2]};
  }
  /* Cùng logic subnet của ping cũ: cùng prefix VÀ cùng địa chỉ mạng sau mask
     (chỉ sửa so sánh /0 từ chuỗi sang số cho đúng ý định của công thức). */
  function subnetInfo(A,B){
    const a=parseIp(A.ip),b=parseIp(B.ip);if(!a||!b)return null;
    const mask=a.p===0?0:(0xFFFFFFFF<<(32-a.p))>>>0;
    const same=a.p===b.p&&((ipToInt(a.ip)&mask)>>>0)===((ipToInt(b.ip)&mask)>>>0);
    const net=(x,p)=>intToIp((ipToInt(x)&(p===0?0:(0xFFFFFFFF<<(32-p))>>>0))>>>0)+'/'+p;
    return {same,a,b,netA:net(a.ip,a.p),netB:net(b.ip,b.p)};
  }

  /* ---------- Giải thích từng bước (chỉ dữ liệu thật) ---------- */
  function roleText(d,ctx,next,prev){
    const t=typeOf(d),to=next?` rồi đẩy gói sang <b>${escH(next.name)}</b>`:'';
    if(t==='switch')return `<b>${escH(d.name)}</b> là switch tầng 2: nó không đọc địa chỉ IP mà tra <b>bảng MAC</b> để biết máy đích nằm ở cổng nào trong mạng cục bộ, chuyển frame ra đúng cổng đó${to}. Địa chỉ IP nguồn/đích giữ nguyên.`;
    if(t==='router')return `<b>${escH(d.name)}</b> là router tầng 3: nó mở frame, đọc <b>IP đích ${escH(ctx.dstIp)}</b>, tra bảng định tuyến để chọn đường sang mạng bên kia, <b>giảm TTL đi 1</b> (TTL về 0 thì gói bị hủy) rồi đóng một frame mới${to}. Đây là ranh giới giữa hai mạng IP.`;
    if(t==='firewall')return `<b>${escH(d.name)}</b> kiểm tra gói tin theo luật an ninh (nguồn, đích, giao thức) trước khi cho qua${to}. Lab hiện chưa cấu hình luật firewall nên mô phỏng này giả định gói được phép đi qua.`;
    if(t==='ap')return `<b>${escH(d.name)}</b> là access point: cầu nối tầng 2 giữa phần không dây và có dây của cùng một mạng cục bộ, chuyển frame theo địa chỉ MAC${to}. Nó không định tuyến giữa các mạng IP.`;
    if(t==='internet')return `Gói tin đi vào <b>${escH(d.name)}</b> — đám mây gồm rất nhiều router của các nhà mạng. Bên trong, gói được định tuyến từng chặng theo IP đích ${escH(ctx.dstIp)}; mô phỏng này không vẽ chi tiết các chặng đó${next?`, gói ra ở phía <b>${escH(next.name)}</b>`:''}.`;
    return `<b>${escH(d.name)}</b> là thiết bị đầu cuối (${escH(typeLabel(d))}) nhưng lại nằm giữa đường dây bạn vẽ. Ngoài thực tế máy đầu cuối thường <b>không chuyển tiếp</b> gói cho máy khác (trừ khi cấu hình làm gateway) — hãy cân nhắc nối qua switch/router. Mô phỏng vẫn đi tiếp theo đúng dây${to}.`;
  }
  function buildSteps(t,path,A,B,info){
    const byId=id=>t.devices.find(d=>d.id===id);
    const nodes=path.map(byId);
    const seq=[...nodes,...nodes.slice(0,-1).reverse()]; /* đi rồi về, đích chỉ một lần */
    const turn=nodes.length-1;
    return seq.map((d,i)=>{
      const dir=i<=turn?'req':'rep';
      const src=dir==='req'?A:B,dst=dir==='req'?B:A;
      const ctx={dstIp:parseIp(dst.ip).ip};
      const next=seq[i+1]||null,prev=seq[i-1]||null;
      let title,body;
      if(i===0){
        title=`${d.name} tạo gói yêu cầu`;
        body=`<b>${escH(d.name)}</b> (${escH(A.ip)}) đóng gói một <b>ICMP Echo Request</b> — kiểu gói của lệnh ping — với IP đích là <b>${escH(parseIp(B.ip).ip)}</b> của ${escH(B.name)}. `
          +(info.same
            ?`Hai máy cùng mạng <b>${escH(info.netA)}</b> nên gói đi thẳng trong mạng cục bộ, không cần router định tuyến.`
            :`Hai máy khác mạng (<b>${escH(info.netA)}</b> và <b>${escH(info.netB)}</b>) nên gói phải qua router ở giữa mới tới được.`
              +(A.gateway?` Default gateway đã khai trong Lab: <b>${escH(A.gateway)}</b>.`:` Lưu ý: ${escH(d.name)} chưa khai default gateway trong Lab — ngoài thực tế máy cần gateway để gửi ra khỏi mạng của mình.`))
          +(next?` Gói rời máy qua dây nối tới <b>${escH(next.name)}</b>.`:'');
      }else if(i===turn){
        title=`${d.name} nhận và trả lời`;
        body=`Gói yêu cầu tới <b>${escH(d.name)}</b> (${escH(B.ip)}): máy kiểm tra thấy IP đích đúng là của mình nên mở gói, rồi tạo <b>ICMP Echo Reply</b> — đổi ngược IP nguồn/đích — và gửi trả lại theo đường cũ${next?`, bắt đầu qua <b>${escH(next.name)}</b>`:''}. Ping chỉ thành công khi chiều về cũng thông.`;
      }else if(i===seq.length-1){
        title=`${d.name} nhận gói trả lời`;
        body=`<b>${escH(d.name)}</b> nhận được Echo Reply từ ${escH(B.name)}: hai máy <b>thông nhau cả hai chiều</b> qua ${path.length-1} chặng dây mỗi chiều (${escH(nodes.map(n=>n.name).join(' → '))}). Đây là mô phỏng logic theo dây nối và subnet, không gửi gói thật qua card mạng.`;
      }else{
        title=`${d.name} ${typeOf(d)==='router'?'định tuyến':'chuyển tiếp'} gói ${dir==='req'?'yêu cầu':'trả lời'}`;
        body=(prev?`Gói ${dir==='req'?'yêu cầu':'trả lời'} từ <b>${escH(prev.name)}</b> tới đây. `:'')+roleText(d,ctx,next,prev);
      }
      return {dev:d,dir,title,body,srcIp:parseIp(src.ip).ip,dstIp:ctx.dstIp};
    });
  }

  /* ---------- Một thẻ mô phỏng ---------- */
  let current=null;
  function mount(where,anchor){
    const card=document.createElement('section');
    card.className='card nw-ls-card';
    card.dataset.nwPresentable='lab-sim';
    card.dataset.nwLsWhere=where;
    card.setAttribute('aria-label','Mô phỏng gói tin trên mạng tôi tự dựng');
    card.innerHTML=`
      <div class="nw-ls-head">
        <div>
          <h3 class="nw-ls-title">Mô phỏng gói tin trên mạng của tôi</h3>
          <p class="nw-ls-sub">Mạng tôi tự dựng trong Lab — gửi một gói ping đi và về trên đúng sơ đồ của bạn, xem từng thiết bị làm gì. Sơ đồ Lab dùng chung cho mọi tài khoản trong trình duyệt này.</p>
        </div>
        <button type="button" class="btn btn-ghost btn-sm nw-ls-refresh">↻ Cập nhật sơ đồ</button>
      </div>
      <div class="nw-ls-pickers">
        <div class="field nw-ls-field"><label>Máy gửi</label><select class="nw-ls-from" aria-label="Máy gửi"></select></div>
        <button type="button" class="btn btn-ghost btn-sm nw-ls-swap" title="Đổi chiều gửi/nhận" aria-label="Đổi chiều gửi và nhận">⇄</button>
        <div class="field nw-ls-field"><label>Máy nhận</label><select class="nw-ls-to" aria-label="Máy nhận"></select></div>
        <button type="button" class="btn btn-primary nw-ls-send">Gửi gói tin</button>
        <span class="nw-ls-pick-hint">Hoặc bấm thẳng vào thiết bị trên sơ đồ: lần 1 chọn máy gửi, lần 2 chọn máy nhận.</span>
      </div>
      <div class="nw-ls-status" role="status" aria-live="polite"></div>
      <div class="nw-ls-main">
        <div class="nw-ls-stage"><svg class="nw-ls-svg" viewBox="0 0 900 480" role="img" aria-label="Sơ đồ mạng tự dựng và gói tin đang di chuyển"></svg></div>
        <aside class="nw-ls-side">
          <div class="nw-ls-step-text" aria-live="polite"></div>
          <div class="nw-ls-log-wrap"><div class="nw-ls-log-title">Các bước của gói tin</div><ol class="nw-ls-log"></ol></div>
        </aside>
      </div>
      <div class="nw-ls-controls">
        <button type="button" class="btn btn-ghost btn-sm" data-nw-step="prev">⏮ Bước trước</button>
        <button type="button" class="btn btn-primary btn-sm" data-nw-step="play">▶ Phát</button>
        <button type="button" class="btn btn-ghost btn-sm" data-nw-step="next">Bước tiếp ⏭</button>
        <button type="button" class="btn btn-ghost btn-sm nw-ls-reset">↻ Làm lại</button>
        <label class="nw-ls-speed">Tốc độ
          <select class="nw-ls-speed-sel" aria-label="Tốc độ mô phỏng">
            <option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option>
          </select>
        </label>
        <span class="nw-ls-legend"><i class="nw-ls-dot req"></i> Chiều đi · Yêu cầu <i class="nw-ls-dot rep"></i> Chiều về · Trả lời</span>
        <span class="nw-ls-progress"></span>
      </div>`;
    anchor.after(card);

    const $q=s=>card.querySelector(s);
    const S={card,where,topo:{devices:[],links:[]},sig:'',steps:[],idx:-1,path:null,blocked:null,
      playing:false,raf:0,anim:null,dwell:0,lastTs:0,pos:null,speed:1,pickNext:'from',warn:''};
    const svg=$q('.nw-ls-svg'),selFrom=$q('.nw-ls-from'),selTo=$q('.nw-ls-to');
    const statusEl=$q('.nw-ls-status'),stepEl=$q('.nw-ls-step-text'),logEl=$q('.nw-ls-log');
    const btnPrev=$q('[data-nw-step="prev"]'),btnNext=$q('[data-nw-step="next"]'),btnPlay=$q('[data-nw-step="play"]');

    const dev=id=>S.topo.devices.find(d=>d.id===id);
    function setStatus(kind,html){
      statusEl.className='nw-ls-status'+(kind?' is-'+kind:'');
      statusEl.innerHTML=html||'';
      statusEl.hidden=!html;
    }
    function setState(s){card.dataset.nwLsState=s;card.dataset.nwLsStep=String(S.idx)}

    /* ----- vẽ sơ đồ ----- */
    function renderStage(){
      const t=S.topo,cur=S.steps[S.idx]||null;
      const pathIds=S.path||S.blocked||[];
      const onPath=new Set();
      for(let i=0;i<pathIds.length-1;i++)onPath.add([pathIds[i],pathIds[i+1]].sort().join('|'));
      const dir=cur?cur.dir:'req';
      const links=t.links.map(l=>{
        const a=dev(l.a),b=dev(l.b);if(!a||!b)return '';
        const hot=onPath.has([l.a,l.b].sort().join('|'));
        const cls='nw-ls-link'+(hot?(S.blocked?' is-blocked':' is-path dir-'+dir):'');
        return `<line class="${cls}" data-ls-link="${escH(l.a)}|${escH(l.b)}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      }).join('');
      const devs=t.devices.map(d=>{
        const isCur=cur&&cur.dev.id===d.id;
        const tag=d.id===selFrom.value?'Gửi':d.id===selTo.value?'Nhận':'';
        const name=d.name.length>20?d.name.slice(0,19)+'…':d.name;
        return `<g class="nw-ls-dev${isCur?' is-current dir-'+dir:''}${pathIds.includes(d.id)?' on-path':''}" data-ls-dev="${escH(d.id)}" transform="translate(${d.x},${d.y})" tabindex="0" role="button" aria-label="Chọn ${escH(d.name)}">
          <title>${escH(d.name)} · ${escH(typeLabel(d))}${d.ip?' · '+escH(d.ip):' · chưa đặt IP'}</title>
          ${isCur?'<circle class="nw-ls-halo" r="52"/>':''}
          <rect class="nw-ls-box" x="-43" y="-31" width="86" height="62" rx="14" stroke="${DEV_TYPES[typeOf(d)].hex}"/>
          <g transform="translate(0,-2)">${devGlyph(typeOf(d))}</g>
          ${tag?`<g class="nw-ls-tag ${tag==='Gửi'?'from':'to'}"><rect x="-24" y="-52" width="48" height="18" rx="9"/><text text-anchor="middle" y="-39">${tag}</text></g>`:''}
          <text class="nw-ls-name" text-anchor="middle" y="48">${escH(name)}</text>
          <text class="nw-ls-ip" text-anchor="middle" y="64">${escH(d.ip||'chưa đặt IP')}</text>
        </g>`;
      }).join('');
      const empty=t.devices.length?''
        :`<text class="nw-ls-empty" x="450" y="228" text-anchor="middle">Sơ đồ Lab đang trống</text>
          <text class="nw-ls-empty-sub" x="450" y="256" text-anchor="middle">Dựng vài thiết bị, nối dây và đặt IP rồi quay lại đây gửi gói tin.</text>`;
      const packet=(S.pos&&cur)?`<g class="nw-ls-packet dir-${dir}" transform="translate(${S.pos.x},${S.pos.y})">
          <circle class="nw-ls-packet-ring" r="17"/><circle class="nw-ls-packet-core" r="11"/>
          <path class="nw-ls-packet-mail" d="M-6 -4 H6 V4 H-6 Z M-6 -4 L0 1 L6 -4"/>
          <g class="nw-ls-packet-lbl"><rect x="-45" y="-46" width="90" height="20" rx="10"/><text text-anchor="middle" y="-32">${dir==='req'?'Yêu cầu →':'← Trả lời'}</text></g>
        </g>`:'';
      svg.innerHTML=links+devs+empty+packet;
      S.packetEl=svg.querySelector('.nw-ls-packet');
    }

    /* ----- giải thích + nhật ký + nút ----- */
    function renderStep(){
      const cur=S.steps[S.idx]||null;
      if(cur){
        stepEl.innerHTML=`
          <span class="nw-ls-badge dir-${cur.dir}">${cur.dir==='req'?'Chiều đi · Yêu cầu (Echo Request)':'Chiều về · Trả lời (Echo Reply)'}</span>
          <h4>Bước ${S.idx+1}/${S.steps.length}: ${escH(cur.title)}</h4>
          <p>${cur.body}</p>
          <p class="nw-ls-meta">IP nguồn <b>${escH(cur.srcIp)}</b> → IP đích <b>${escH(cur.dstIp)}</b> · Thiết bị của bước này: <b>${escH(cur.dev.name)}</b> (${escH(typeLabel(cur.dev))})</p>`;
      }
      logEl.innerHTML=S.steps.map((s,i)=>
        `<li><button type="button" class="nw-ls-log-item dir-${s.dir}${i===S.idx?' is-current':''}${i<S.idx?' is-done':''}" data-ls-goto="${i}">
           <span class="nw-ls-log-n">${i+1}</span><span>${escH(s.title)}</span></button></li>`).join('');
      const li=logEl.querySelector('.is-current');
      if(li){/* chỉ cuộn trong hộp nhật ký, không kéo cả trang */
        const top=li.offsetTop-logEl.offsetTop;
        if(top<logEl.scrollTop||top+li.offsetHeight>logEl.scrollTop+logEl.clientHeight)
          logEl.scrollTop=Math.max(0,top-8);
      }
      $q('.nw-ls-progress').textContent=S.steps.length?`Bước ${Math.max(S.idx+1,0)} / ${S.steps.length}`:'';
      btnPrev.disabled=!S.steps.length||S.idx<=0;
      btnNext.disabled=!S.steps.length||S.idx>=S.steps.length-1;
      btnPlay.textContent=S.playing?'⏸ Tạm dừng':'▶ Phát';
      btnPlay.setAttribute('aria-pressed',S.playing?'true':'false');
      setState(S.playing?'playing':S.steps.length?(S.idx>=S.steps.length-1?'done':'paused'):card.dataset.nwLsState==='error'?'error':'idle');
    }
    function idleText(){
      const n=S.topo.devices.length;
      if(!n)stepEl.innerHTML=`<h4>Chưa có sơ đồ để mô phỏng</h4><p>${where==='lab'?'Kéo thiết bị từ thanh công cụ phía trên vào sân khấu, nối dây và đặt IP cho hai máy đầu cuối.':'Bạn chưa dựng mạng nào trong Lab. <a href="#/lab">Mở Lab tô pô mạng</a> để dựng thiết bị, nối dây, đặt IP, rồi quay lại đây.'} Mô phỏng này chạy trên đúng sơ đồ đó, không dùng mạng mẫu.</p>`;
      else if(n<2)stepEl.innerHTML=`<h4>Cần ít nhất 2 thiết bị</h4><p>Sơ đồ hiện chỉ có ${n} thiết bị. Thêm ít nhất một máy nữa, nối dây giữa chúng và đặt IP cho hai máy đầu cuối rồi bấm <b>Gửi gói tin</b>.</p>`;
      else stepEl.innerHTML=`<h4>Sẵn sàng gửi gói tin</h4><p>Chọn máy gửi và máy nhận rồi bấm <b>Gửi gói tin</b>. Gói ping sẽ đi theo đúng dây nối bạn đã vẽ, tới máy nhận rồi quay về, kèm giải thích ở từng thiết bị. Dùng Bước trước/tiếp hoặc bấm vào danh sách bước để xem lại.</p>`;
    }
    function resetRun(keepStatus){
      stopLoop();S.playing=false;S.anim=null;S.dwell=0;
      S.steps=[];S.idx=-1;S.path=null;S.blocked=null;S.pos=null;S.warn='';
      if(!keepStatus)setStatus('','');
      card.dataset.nwLsState='idle';
      idleText();renderStage();renderStep();
    }

    /* ----- đồng bộ sơ đồ ----- */
    function applyTopo(t,reason){
      const oldFrom=selFrom.value,oldTo=selTo.value,hadRun=S.steps.length||S.blocked;
      S.topo=t;S.sig=signature(t);S.pickNext='from';
      const opts=t.devices.map(d=>`<option value="${escH(d.id)}">${escH(d.name)}${d.ip?' — '+escH(d.ip):' — chưa có IP'}</option>`).join('');
      selFrom.innerHTML=opts;selTo.innerHTML=opts;
      /* Mặc định: máy đầu cuối có IP ở hai đầu sơ đồ, nếu có. */
      const ends=t.devices.filter(d=>['pc','laptop','server','printer'].includes(typeOf(d))&&d.ip);
      const pick=(v,fb)=>t.devices.some(d=>d.id===v)?v:(fb&&fb.id)||(t.devices[0]&&t.devices[0].id)||'';
      selFrom.value=pick(oldFrom,ends[0]||t.devices[0]);
      selTo.value=pick(oldTo,ends[ends.length-1]!==undefined&&ends[ends.length-1].id!==selFrom.value?ends[ends.length-1]:t.devices.find(d=>d.id!==selFrom.value));
      if(selTo.value===selFrom.value){const o=t.devices.find(d=>d.id!==selFrom.value);if(o)selTo.value=o.id}
      selFrom.disabled=selTo.disabled=t.devices.length<1;
      $q('.nw-ls-send').disabled=t.devices.length<2;
      resetRun();
      if(reason==='changed'&&hadRun)setStatus('info','Sơ đồ Lab vừa thay đổi nên mô phỏng đã đặt lại theo sơ đồ mới — bấm <b>Gửi gói tin</b> để chạy lại.');
    }
    function checkFresh(){
      const t=readTopo(where);
      if(signature(t)!==S.sig){applyTopo(t,'changed');return true}
      return false;
    }
    S.checkFresh=checkFresh;

    /* ----- animation (rAF, tạm dừng giữa đường được) ----- */
    function stopLoop(){if(S.raf)cancelAnimationFrame(S.raf);S.raf=0;S.lastTs=0}
    S.dispose=()=>{stopLoop();S.playing=false};
    function ensureLoop(){if(!S.raf){S.lastTs=0;S.raf=requestAnimationFrame(loop)}}
    function placePacket(){
      if(S.packetEl&&S.pos)S.packetEl.setAttribute('transform',`translate(${S.pos.x.toFixed(1)},${S.pos.y.toFixed(1)})`);
    }
    function loop(ts){
      S.raf=0;
      if(!card.isConnected){S.playing=false;return}
      const dt=S.lastTs?Math.min(ts-S.lastTs,120):16;S.lastTs=ts;
      if(S.anim){
        const a=S.anim;a.elapsed+=dt*S.speed;
        const k=Math.min(a.elapsed/a.dur,1);
        const ease=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
        let dist=ease*a.total;
        for(let i=0;i<a.segs.length;i++){
          const s=a.segs[i];
          if(dist<=s.len||i===a.segs.length-1){
            const f=s.len?Math.min(dist/s.len,1):1;
            S.pos={x:s.x1+(s.x2-s.x1)*f,y:s.y1+(s.y2-s.y1)*f};break;
          }
          dist-=s.len;
        }
        placePacket();
        if(k>=1){S.anim=null;if(S.playing)S.dwell=780}
      }else if(S.playing){
        if(S.dwell>0)S.dwell-=dt*S.speed;
        else if(S.idx<S.steps.length-1){goTo(S.idx+1,true);if(!S.anim)S.dwell=1200} /* giảm chuyển động: đứng lại đọc từng bước */
        else{S.playing=false;renderStep();
          setStatus(S.warn?'warn':'ok',(S.warn?S.warn+' ':'')+'<b>Ping thành công cả hai chiều.</b> Bấm Bước trước hoặc một bước trong danh sách để xem lại, hoặc Làm lại để chạy từ đầu.');}
      }
      /* goTo() trong vòng lặp có thể đã hẹn khung kế — không hẹn trùng, kẻo hai vòng rAF chạy song song và Tạm dừng không đóng băng được gói. */
      if((S.anim||S.playing)&&!S.raf)S.raf=requestAnimationFrame(loop);
      if(!S.anim&&!S.playing)S.lastTs=0;
    }
    function goTo(i,animate){
      if(!S.steps.length)return;
      i=Math.max(0,Math.min(i,S.steps.length-1));
      const old=S.idx,target=S.steps[i].dev;
      S.idx=i;S.dwell=0;
      if(!animate||reduced()||old<0||old===i||!S.pos){
        S.anim=null;S.pos={x:target.x,y:target.y};
      }else{
        /* Đi dọc đúng các chặng dây giữa hai bước, kể cả khi nhảy trong nhật ký. */
        const pts=[{...S.pos}],step=i>old?1:-1;
        for(let j=old+step;step>0?j<=i:j>=i;j+=step)pts.push({x:S.steps[j].dev.x,y:S.steps[j].dev.y});
        const segs=[];let total=0;
        for(let j=0;j<pts.length-1;j++){
          const len=Math.hypot(pts[j+1].x-pts[j].x,pts[j+1].y-pts[j].y);
          if(len<1)continue;
          segs.push({x1:pts[j].x,y1:pts[j].y,x2:pts[j+1].x,y2:pts[j+1].y,len});total+=len;
        }
        S.anim=segs.length?{segs,total,elapsed:0,dur:Math.min(980*Math.abs(i-old),2600)}:null;
        if(!S.anim)S.pos={x:target.x,y:target.y};
      }
      renderStage();renderStep();
      if(S.anim||S.playing)ensureLoop();
    }

    /* ----- gửi gói: kiểm tra trung thực trước khi chạy ----- */
    function fail(html,blockedPath){
      stopLoop();S.playing=false;S.anim=null;S.steps=[];S.idx=-1;S.path=null;S.pos=null;
      S.blocked=blockedPath||null;
      setStatus('error',html);
      stepEl.innerHTML=`<h4>Gói tin không tới được</h4><p>${html}</p><p class="nw-ls-meta">Sửa sơ đồ trong Lab rồi bấm <b>Cập nhật sơ đồ</b> (hoặc mô phỏng tự nhận ra khi sơ đồ đổi) và gửi lại. Mô phỏng không chạy thành công giả khi cấu hình chưa đúng.</p>`;
      card.dataset.nwLsState='error';
      renderStage();renderStep();card.dataset.nwLsState='error';
    }
    function send(){
      checkFresh();
      const t=S.topo,A=dev(selFrom.value),B=dev(selTo.value);
      if(t.devices.length<2)return fail(`Sơ đồ cần <b>ít nhất 2 thiết bị</b> mới gửi gói tin được. ${where==='lab'?'Thêm thiết bị ở thanh công cụ phía trên':'<a href="#/lab">Mở Lab</a> để dựng mạng'}, nối dây và đặt IP cho hai máy đầu cuối.`);
      if(!A||!B)return fail('Hãy chọn máy gửi và máy nhận trong hai ô phía trên.');
      if(A.id===B.id)return fail(`Máy gửi và máy nhận đang là cùng một thiết bị (<b>${escH(A.name)}</b>). Hãy chọn hai thiết bị khác nhau.`);
      const path=findPath(t,A.id,B.id);
      if(!path)return fail(`<b>Không có đường dây</b> nối ${escH(A.name)} với ${escH(B.name)} — sơ đồ đang đứt đoạn nên gói tin không có đường để đi. Hãy nối dây tạo thành một đường liên tục giữa hai máy (qua switch/router nếu cần).`);
      const names=path.map(id=>dev(id).name).join(' → ');
      const missing=[A,B].filter(d=>!d.ip);
      if(missing.length)return fail(`Có đường dây (${escH(names)}) nhưng <b>${missing.map(d=>escH(d.name)).join(' và ')}</b> chưa được đặt IP nên gói tin không biết gửi tới đâu. Bấm vào thiết bị trong Lab và đặt IP/prefix, ví dụ 192.168.1.10/24. Đường vật lý được tô đứt nét đỏ.`,path);
      const bad=[A,B].filter(d=>!parseIp(d.ip));
      if(bad.length)return fail(`IP của <b>${bad.map(d=>escH(d.name)+' ('+escH(d.ip)+')').join(', ')}</b> không đúng định dạng IP/prefix (ví dụ 192.168.1.10/24). Hãy sửa lại trong Lab.`,path);
      const info=subnetInfo(A,B);
      const routers=path.slice(1,-1).map(dev).filter(d=>typeOf(d)==='router');
      if(!info.same&&!routers.length)
        return fail(`Có đường dây (${escH(names)}) nhưng hai máy <b>khác mạng</b> — ${escH(A.name)} ở ${escH(info.netA)}, ${escH(B.name)} ở ${escH(info.netB)} — mà <b>không có router</b> trên đường đi. Switch tầng 2 không chuyển tiếp được giữa hai mạng IP. Hãy thêm router nối hai mạng, hoặc đặt lại IP cho cùng một mạng. Đường vật lý được tô đứt nét đỏ.`,path);
      S.blocked=null;S.path=path;S.steps=buildSteps(t,path,A,B,info);S.idx=-1;S.pos=null;
      S.warn=(info.same&&routers.length)
        ?`<b>Thông nhưng bất thường:</b> hai máy cùng mạng ${escH(info.netA)} mà đường dây vòng qua router (${escH(routers.map(r=>r.name).join(', '))}) — thực tế nên nối cùng mạng LAN để switch chuyển tiếp trực tiếp.`:'';
      setStatus(S.warn?'warn':'info',
        (S.warn?S.warn+' ':'')+`Đường đi thật theo dây nối: <b>${escH(names)}</b> — ${info.same?'cùng mạng '+escH(info.netA):'khác mạng '+escH(info.netA)+' ↔ '+escH(info.netB)+', có router định tuyến ở giữa'}.`);
      S.playing=true;
      goTo(0,false);
      S.dwell=reduced()?350:850; /* kịp đọc bước đầu trước khi gói rời máy */
      renderStep();ensureLoop();
    }

    /* ----- sự kiện (gắn một lần, ủy quyền trong thẻ) ----- */
    $q('.nw-ls-send').addEventListener('click',send);
    $q('.nw-ls-refresh').addEventListener('click',()=>{
      const changed=checkFresh();
      if(!changed)setStatus('info',`Sơ đồ đã là bản mới nhất: ${S.topo.devices.length} thiết bị, ${S.topo.links.length} dây nối.`);
      else if(!statusEl.textContent)setStatus('info',`Đã cập nhật sơ đồ: ${S.topo.devices.length} thiết bị, ${S.topo.links.length} dây nối.`);
    });
    $q('.nw-ls-swap').addEventListener('click',()=>{
      const v=selFrom.value;selFrom.value=selTo.value;selTo.value=v;resetRun();
    });
    [selFrom,selTo].forEach(s=>s.addEventListener('change',()=>resetRun()));
    $q('.nw-ls-speed-sel').addEventListener('change',e=>{S.speed=+e.target.value||1});
    btnPrev.addEventListener('click',()=>{if(checkFresh())return;S.playing=false;goTo(S.idx-1,true)});
    btnNext.addEventListener('click',()=>{
      if(checkFresh())return;
      if(!S.steps.length)return send();
      S.playing=false;goTo(S.idx+1,true);
    });
    btnPlay.addEventListener('click',()=>{
      if(S.playing){S.playing=false;stopLoop();renderStep();return} /* giữ nguyên vị trí gói giữa đường */
      if(checkFresh()||!S.steps.length)return send();
      if(S.idx>=S.steps.length-1&&!S.anim){goTo(0,false);S.dwell=500}
      S.playing=true;renderStep();ensureLoop();
    });
    $q('.nw-ls-reset').addEventListener('click',()=>{
      if(checkFresh())return;
      S.playing=false;stopLoop();S.anim=null;
      if(S.steps.length){goTo(0,false);setStatus('info','Đã đưa gói tin về máy gửi. Bấm <b>Phát</b> để chạy lại hoặc <b>Bước tiếp</b> để đi từng bước.')}
      else resetRun();
    });
    logEl.addEventListener('click',e=>{
      const b=e.target.closest('[data-ls-goto]');if(!b)return;
      S.playing=false;goTo(+b.dataset.lsGoto,true);
    });
    function pickDevice(id){
      if(!dev(id))return;
      if(S.pickNext==='from'){selFrom.value=id;S.pickNext='to';
        resetRun();setStatus('info',`Máy gửi: <b>${escH(dev(id).name)}</b>. Bấm tiếp một thiết bị nữa để chọn máy nhận, hoặc bấm Gửi gói tin.`);}
      else{selTo.value=id;S.pickNext='from';
        resetRun();setStatus('info',`Máy nhận: <b>${escH(dev(id).name)}</b>. Bấm <b>Gửi gói tin</b> để chạy.`);}
    }
    svg.addEventListener('click',e=>{
      const g=e.target.closest('[data-ls-dev]');if(g)pickDevice(g.dataset.lsDev);
    });
    svg.addEventListener('keydown',e=>{
      if(e.key!=='Enter'&&e.key!==' ')return;
      const g=e.target.closest&&e.target.closest('[data-ls-dev]');
      if(g){e.preventDefault();pickDevice(g.dataset.lsDev)}
    });

    applyTopo(readTopo(where));
    return S;
  }

  /* Thanh chọn ở trang Mô phỏng: mạng mẫu có sẵn hay mạng tự dựng (cuộn tới
     đúng phần, không giấu chức năng cũ). */
  function simChoice(layout,card){
    if(document.querySelector('.nw-ls-choice'))return;
    const bar=document.createElement('div');
    bar.className='nw-ls-choice';
    bar.innerHTML=`<span><b>Chạy mô phỏng trên mạng nào?</b></span>
      <button type="button" class="btn btn-ghost btn-sm" data-ls-jump="sample">Mạng mẫu có sẵn (OSI 7 tầng)</button>
      <button type="button" class="btn btn-soft btn-sm" data-ls-jump="mine">Mạng tôi tự dựng trong Lab ↓</button>`;
    bar.addEventListener('click',e=>{
      const b=e.target.closest('[data-ls-jump]');if(!b)return;
      (b.dataset.lsJump==='mine'?card:layout).scrollIntoView({behavior:reduced()?'auto':'smooth',block:'start'});
    });
    const mode=document.querySelector('.sim3d-modebar');
    if(mode)mode.after(bar);else layout.before(bar);
  }

  function scan(){
    const route=routeName();
    if(current&&!current.card.isConnected){current.dispose();current=null}
    if(route!=='lab'&&route!=='sim')return;
    if(current&&current.where===route){current.checkFresh();return}
    if(current){current.dispose();current.card.remove();current=null}
    const anchor=route==='lab'
      ?document.querySelector('#lab3d-workspace,.lab-layout')
      :document.querySelector('.sim-layout');
    if(!anchor||anchor.parentElement.querySelector(':scope > .nw-ls-card'))return;
    current=mount(route,anchor);
    if(route==='sim')simChoice(anchor,current.card);
  }
  let queued=false;
  const queue=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;try{scan()}catch(e){/* thẻ phụ trợ: không để lỗi của nó phá trang cũ */}})};
  new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('hashchange',()=>{if(current)current.dispose();queue()});
  queue();
})();
