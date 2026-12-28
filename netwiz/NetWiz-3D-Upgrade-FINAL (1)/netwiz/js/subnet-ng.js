'use strict';
/* =====================================================================
   NetWiz Next Generation — Subnet Calculator nâng cấp (giai đoạn 8)
   Thay VIEWS.subnet/BINDS.subnet (không module cũ nào bọc subnet).
   GIỮ NGUYÊN thuật toán cũ trong script.js: ipToInt/intToIp/toBin/
   validIp dùng lại trực tiếp; mask = /0 ? 0 : (0xFFFFFFFF << (32-p))>>>0,
   network = IP AND mask, broadcast = network OR wildcard, và quy ước
   biên cũ: /32 = 1 địa chỉ host route, /31 theo RFC 3021 = 2 host,
   còn lại trừ network+broadcast. Phần thêm: nhập subnet mask (đồng bộ
   hai chiều với prefix, chặn mask không liên tục), thanh trượt prefix,
   xóa, sao chép kết quả thật, ví dụ nhanh gồm cả biên, thông báo lỗi
   riêng cho rỗng/sai/ngoài giới hạn.
   ===================================================================== */
const NGSubnet={};
NGSubnet.maskOf=pfx=>pfx===0?0:(0xFFFFFFFF<<(32-pfx))>>>0;
/* Trả prefix nếu mask hợp lệ (bit 1 liên tục rồi bit 0), ngược lại null */
NGSubnet.prefixOfMask=function(mask){
  if(!validIp(mask))return null;
  const n=ipToInt(mask);
  for(let p=0;p<=32;p++)if(NGSubnet.maskOf(p)===n)return p;
  return null;
};
NGSubnet.compute=function(ip,pfx){
  const ipInt=ipToInt(ip);
  const mask=NGSubnet.maskOf(pfx);
  const wildcard=(~mask)>>>0;
  const network=(ipInt&mask)>>>0;
  const broadcast=(network|wildcard)>>>0;
  const total=Math.pow(2,32-pfx);
  let hosts,first,last,hostNote;
  if(pfx===32){hosts=1;first=last=network;hostNote='Quy ước /32: địa chỉ đơn (host route) — network, broadcast và host là cùng một địa chỉ, không trừ địa chỉ đặc biệt.'}
  else if(pfx===31){hosts=2;first=network;last=broadcast;hostNote='Quy ước /31 theo RFC 3021 (liên kết điểm-điểm): cả 2 địa chỉ đều gán được cho host, không dành riêng network/broadcast.'}
  else{hosts=total-2;first=(network+1)>>>0;last=(broadcast-1)>>>0;hostNote='Trừ 2 địa chỉ đặc biệt: network (bit host = 0 hết) và broadcast (bit host = 1 hết).'}
  if(pfx===0)hostNote='Quy ước /0: toàn bộ không gian IPv4 (tuyến mặc định 0.0.0.0/0). '+hostNote;
  const o1=ipInt>>>24;
  const cls=o1<128?'A':o1<192?'B':o1<224?'C':o1<240?'D (multicast)':'E (dự phòng)';
  const top12=ipInt>>>20;
  const isPrivate=o1===10||(top12>=2753&&top12<=2767)||((ipInt>>>16)===49320);
  return {ip,pfx,ipInt,mask,wildcard,network,broadcast,total,hosts,first,last,hostNote,cls,isPrivate};
};
NGSubnet.text=function(r){
  return [
    `Subnet ${r.ip}/${r.pfx}`,
    `Network address: ${intToIp(r.network)}`,
    `Broadcast address: ${intToIp(r.broadcast)}`,
    `Subnet mask: ${intToIp(r.mask)}`,
    `Wildcard mask: ${intToIp(r.wildcard)}`,
    `Dải host khả dụng: ${intToIp(r.first)} - ${intToIp(r.last)}`,
    `Số host dùng được: ${r.hosts}`,
    `Tổng địa chỉ trong khối: ${r.total}`,
    `Loại: Class ${r.cls} · ${r.isPrivate?'Private (RFC 1918)':'Public'}`
  ].join('\n');
};

VIEWS.subnet=async()=>`
  <div class="page-head"><div><h2>Máy tính Subnet / CIDR cho sinh viên</h2><p>Nhập địa chỉ IP cùng prefix hoặc subnet mask để xem network, broadcast, dải host và giải thích từng bước.</p></div></div>
  <div class="subnet-layout">
    <div class="card">
      <div class="card-title">${icon('calc')} Thông số đầu vào</div>
      <div class="field" id="f-ip"><label for="sn-ip">Địa chỉ IPv4 <span class="ng-req">*</span></label><input id="sn-ip" class="mono" value="192.168.1.10" placeholder="VD: 192.168.1.10" autocomplete="off" spellcheck="false"><div class="err"></div></div>
      <div class="field" id="f-pfx"><label for="sn-pfx">Prefix (CIDR) <span class="ng-req">*</span></label>
        <div class="ng-pfx-row"><span class="ng-pfx-slash">/</span><input id="sn-pfx" type="number" min="0" max="32" step="1" value="24"><input id="sn-range" type="range" min="0" max="32" step="1" value="24" aria-label="Trượt để chọn prefix"></div>
        <div class="err"></div></div>
      <div class="field" id="f-mask"><label for="sn-mask">Subnet mask</label><input id="sn-mask" class="mono" value="255.255.255.0" placeholder="VD: 255.255.255.192" autocomplete="off" spellcheck="false"><div class="err"></div></div>
      <div class="field" id="f-cidr"><label for="sn-cidr">Hoặc nhập nhanh CIDR rồi Enter</label><input id="sn-cidr" class="mono" placeholder="VD: 10.0.0.5/22" autocomplete="off" spellcheck="false"><div class="err"></div></div>
      <div class="ng-sn-actions">
        <button class="btn btn-primary" id="sn-calc">${icon('zap')} Tính toán</button>
        <button class="btn btn-ghost" id="sn-clear">${icon('x')} Xóa</button>
      </div>
      <div class="divider"></div>
      <p class="small text-muted mb">Ví dụ nhanh:</p>
      <div class="chat-chips ng-sn-chips">
        ${['192.168.1.10/24','172.16.5.4/20','10.0.0.130/26','192.168.0.1/30','10.0.0.0/31','8.8.8.8/32','0.0.0.0/0'].map(x=>`<button class="chip" data-ex="${x}">${x}</button>`).join('')}
      </div>
      <p class="small text-muted mt">Quy ước biên: /31 theo RFC 3021 dùng cả 2 địa chỉ cho host (điểm-điểm); /32 là một địa chỉ đơn; /0 là toàn bộ IPv4.</p>
    </div>
    <div id="sn-out"></div>
  </div>`;

BINDS.subnet=async()=>{
  const ipEl=$('#sn-ip'),pfxEl=$('#sn-pfx'),rangeEl=$('#sn-range'),maskEl=$('#sn-mask'),cidrEl=$('#sn-cidr'),out=$('#sn-out');
  let maskDirty=false,last=null;
  const setErr=(id,msg)=>{const f=$(id);f.classList.toggle('invalid',!!msg);$('.err',f).textContent=msg||'';return !msg};
  const syncFromPrefix=()=>{
    const p=Number(pfxEl.value);
    if(pfxEl.value.trim()!==''&&Number.isInteger(p)&&p>=0&&p<=32){
      rangeEl.value=p;maskEl.value=intToIp(NGSubnet.maskOf(p));maskDirty=false;setErr('#f-mask','');
    }
  };
  const render=r=>{
    last=r;
    const item=(k,label,val,cls='')=>`<div class="subnet-item"><div class="k">${label}</div><div class="v ${cls}" data-sn="${k}">${val}</div></div>`;
    out.innerHTML=`
    <div class="card mb">
      <div class="card-title">${icon('check')} Kết quả cho <span class="mono ng-sn-title">${esc(r.ip)}/${r.pfx}</span>
        <button class="btn btn-soft btn-sm ng-sn-copy" id="sn-copy">${icon('file')} Sao chép kết quả</button></div>
      <div class="subnet-results">
        ${item('network','Network address',intToIp(r.network),'ng-v-net')}
        ${item('broadcast','Broadcast address',intToIp(r.broadcast),'ng-v-bc')}
        ${item('mask','Subnet mask',intToIp(r.mask))}
        ${item('wildcard','Wildcard mask',intToIp(r.wildcard))}
        ${item('range','Dải host khả dụng',intToIp(r.first)+' → '+intToIp(r.last),'ng-v-host')}
        ${item('hosts','Số host dùng được',r.hosts.toLocaleString('vi-VN'),'ng-v-num')}
        ${item('total','Tổng địa chỉ trong khối',r.total.toLocaleString('vi-VN'))}
        ${item('kind','Loại',`Class ${r.cls} · ${r.isPrivate?'Private (RFC 1918)':'Public'}`,'ng-v-sm')}
      </div>
      ${r.pfx>=31||r.pfx===0?`<p class="small ng-sn-note">${icon('alert')} ${esc(r.hostNote)}</p>`:''}
    </div>
    <div class="card">
      <div class="card-title">${icon('book')} Giải thích từng bước</div>
      <div class="subnet-steps">
        <div class="subnet-step"><div><b>Chuyển IP sang nhị phân</b><br><span class="mono">${toBin(r.ipInt)}</span><br><span class="small text-muted">Mỗi octet 8 bit, tổng 32 bit.</span></div></div>
        <div class="subnet-step"><div><b>Tạo subnet mask từ /${r.pfx}</b><br><span class="mono">${toBin(r.mask)}</span><br><span class="small text-muted">${r.pfx} bit 1 liên tiếp (phần mạng) + ${32-r.pfx} bit 0 (phần host) = ${intToIp(r.mask)}.</span></div></div>
        <div class="subnet-step"><div><b>AND từng bit: IP &amp; Mask → Network</b><br><span class="mono">${toBin(r.network)}</span><br><span class="small text-muted">Bit host bị "che" về 0 → <b class="mono">${intToIp(r.network)}</b>.</span></div></div>
        <div class="subnet-step"><div><b>Đặt toàn bộ bit host = 1 → Broadcast</b><br><span class="mono">${toBin(r.broadcast)}</span><br><span class="small text-muted">Network OR Wildcard (${intToIp(r.wildcard)}) → <b class="mono">${intToIp(r.broadcast)}</b>.</span></div></div>
        <div class="subnet-step"><div><b>Tính số host: 2<sup>${32-r.pfx}</sup> − ${r.pfx>=31?0:2} = ${r.hosts.toLocaleString('vi-VN')}</b><br><span class="small text-muted">${esc(r.hostNote)}</span></div></div>
        <div class="subnet-step"><div><b>Dải host khả dụng</b><br><span class="mono">${intToIp(r.first)} → ${intToIp(r.last)}</span><br><span class="small text-muted">${r.pfx>=31?'Trường hợp đặc biệt /31 hoặc /32 (xem quy ước ở trên).':'Từ network + 1 đến broadcast − 1.'}</span></div></div>
      </div>
    </div>`;
    $('#sn-copy').onclick=async()=>{
      const text=NGSubnet.text(last);
      try{
        if(navigator.clipboard&&window.isSecureContext)await navigator.clipboard.writeText(text);
        else{
          const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');
          ta.className='ng-copy-ta';document.body.appendChild(ta);ta.select();
          const done=document.execCommand('copy');ta.remove();
          if(!done)throw new Error('copy bị từ chối');
        }
        toast('Đã sao chép kết quả subnet','success');
      }catch(e){toast('Không sao chép được — trình duyệt chặn quyền clipboard. Hãy bôi đen kết quả để chép tay.','error')}
    };
  };
  const calc=()=>{
    const ip=ipEl.value.trim(),pfxRaw=pfxEl.value.trim(),maskRaw=maskEl.value.trim();
    let ok=true,pfx=null;
    if(!ip)ok=setErr('#f-ip','Vui lòng nhập địa chỉ IPv4.')&&ok;
    else if(!validIp(ip))ok=setErr('#f-ip','IP không hợp lệ: cần 4 octet, mỗi octet 0–255 (VD 192.168.1.10).')&&ok;
    else setErr('#f-ip','');
    if(maskDirty&&maskRaw){
      const p=NGSubnet.prefixOfMask(maskRaw);
      if(p==null){ok=setErr('#f-mask',validIp(maskRaw)?'Subnet mask không hợp lệ: bit 1 phải liên tục rồi mới đến bit 0 (VD 255.255.255.192).':'Subnet mask không hợp lệ: cần 4 octet 0–255.')&&ok}
      else{setErr('#f-mask','');pfx=p;pfxEl.value=p;rangeEl.value=p}
    }else setErr('#f-mask','');
    if(pfx==null){
      const p=Number(pfxRaw);
      if(pfxRaw==='')ok=setErr('#f-pfx','Vui lòng nhập prefix (0–32).')&&ok;
      else if(!Number.isInteger(p))ok=setErr('#f-pfx','Prefix phải là số nguyên (0–32).')&&ok;
      else if(p<0||p>32)ok=setErr('#f-pfx','Prefix ngoài giới hạn: chỉ từ 0 đến 32.')&&ok;
      else{setErr('#f-pfx','');pfx=p}
    }else setErr('#f-pfx','');
    if(!ok||pfx==null){last=null;out.innerHTML=`<div class="card">${emptyHtml('Chưa tính được','Sửa các trường được đánh dấu rồi bấm Tính toán.')}</div>`;return}
    maskEl.value=intToIp(NGSubnet.maskOf(pfx));maskDirty=false;rangeEl.value=pfx;
    render(NGSubnet.compute(ip,pfx));
  };
  $('#sn-calc').onclick=calc;
  $('#sn-clear').onclick=()=>{
    ipEl.value='';pfxEl.value='';maskEl.value='';cidrEl.value='';rangeEl.value=24;maskDirty=false;last=null;
    ['#f-ip','#f-pfx','#f-mask','#f-cidr'].forEach(id=>setErr(id,''));
    out.innerHTML=`<div class="card">${emptyHtml('Chưa có kết quả','Nhập IP và prefix hoặc chọn một ví dụ nhanh.')}</div>`;
    ipEl.focus();
  };
  pfxEl.addEventListener('input',syncFromPrefix);
  rangeEl.addEventListener('input',()=>{pfxEl.value=rangeEl.value;syncFromPrefix()});
  maskEl.addEventListener('input',()=>{maskDirty=true});
  [ipEl,pfxEl,maskEl].forEach(el=>el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();calc()}}));
  cidrEl.addEventListener('keydown',e=>{
    if(e.key!=='Enter')return;
    const m=cidrEl.value.trim().match(/^([^/\s]+)\s*\/\s*(\d{1,2})$/);
    if(!m){setErr('#f-cidr','Định dạng CIDR: IP/prefix, ví dụ 10.0.0.5/22.');return}
    setErr('#f-cidr','');ipEl.value=m[1];pfxEl.value=m[2];maskDirty=false;syncFromPrefix();calc();
  });
  $$('.chip[data-ex]').forEach(c=>c.onclick=()=>{
    const [ip,p]=c.dataset.ex.split('/');ipEl.value=ip;pfxEl.value=p;cidrEl.value='';maskDirty=false;syncFromPrefix();calc();
  });
  calc();
};
