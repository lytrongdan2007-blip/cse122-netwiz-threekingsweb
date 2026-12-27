'use strict';
/* =====================================================================
   NetWiz — Quyền Lab/Mô phỏng + sơ đồ Lab riêng theo người dùng +
   xuất/nhập sơ đồ JSON (nạp gần cuối index.html, sau lab-sim.js).

   1) ROUTES.lab / ROUTES.sim được mở thêm cho teacher + admin (chỉ
      mutate roles, sidebar tự hiện mục theo buildSidebar cũ). View/bind
      Lab + Mô phỏng không phụ thuộc classId nên giảng viên/admin dùng
      được nguyên trạng, gồm thẻ lab-sim và nút trình chiếu/phóng to
      của viewer-tools (gắn theo DOM, không theo vai trò).

   2) Sơ đồ Lab tách theo người dùng: mỗi tài khoản một bản ghi
      db.lab id='topo:<uid>' kèm ownerId + updatedAt. Bản ghi cũ
      id='topo' (dùng chung) KHÔNG bị sửa/xóa: lần đầu một tài khoản
      truy cập Lab/Mô phỏng mà chưa có bản ghi riêng, hệ thống SAO CHÉP
      bản ghi cũ sang bản ghi của tài khoản đó rồi từ đó chỉ đọc/ghi
      bản riêng. Code cũ vẫn thấy id='topo' nhờ lớp bọc mockApi
      list/get/create/update/remove cho riêng collection 'lab' (các
      collection khác đi qua nguyên trạng, tương thích các lớp bọc
      guard/scope của classwork/attendance/exams/materials/notify —
      chúng đều cho 'lab' đi qua). Chưa đăng nhập: hành vi cũ
      (đọc/ghi bản ghi 'topo' chung). Admin xuất JSON toàn DB vẫn đọc
      mockApi._db() thô nên thấy mọi bản ghi như trước. Seed/reset:
      db.lab=[] như cũ, migration tự tạo bản ghi riêng rỗng khi cần.

   3) Xuất/nhập sơ đồ: thẻ "Sơ đồ của tôi" trong cột bên trang Lab.
      File JSON {format:'netwiz-lab-topology',version:1,name,
      exportedAt,exportedBy:{id,name,role},devices,links}. Nhập được
      validate kỹ (xem validateImport) và chỉ ghi đè sơ đồ của chính
      người nhập sau khi xem tóm tắt + xác nhận; file hỏng/sai định
      dạng bị từ chối và sơ đồ hiện tại giữ nguyên.

   API dùng chung cho module khác: window.NWLabTopo
     current()            đồng bộ -> {devices,links,name,ownerId,updatedAt}
                          của người dùng hiện tại (tự migration lần đầu)
     save(devices,links[,{name}])  -> Promise<bản ghi đã lưu>
                          (ghi ngay vào DB trước khi trả Promise)
     exportData([name[,topo]])     -> object file xuất (đồng bộ)
     validate(obj)        -> {ok,errors[],value} không ghi DB
     importData(obj)      -> Promise<tóm tắt> (validate + ghi đè của mình)
   ===================================================================== */
(function(){
  const FORMAT='netwiz-lab-topology';
  const VERSION=1;
  const MAX_DEVICES=60, MAX_LINKS=120, MAX_FILE_BYTES=512*1024;
  const CANVAS_W=900, CANVAS_H=480;
  const escH=s=>typeof esc==='function'?esc(String(s==null?'':s))
    :String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const isPlain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const session=()=>{try{return typeof getSession==='function'?getSession():null}catch(e){return null}};
  const recordId=uid=>'topo:'+uid;
  const routeName=()=>String(location.hash||'').replace(/^#\/?/,'').split(/[./?]/)[0];
  const roleLabel=r=>({student:'Sinh viên',teacher:'Giảng viên',admin:'Quản trị viên'})[r]||String(r||'');

  /* ---------- 1) Mở Lab + Mô phỏng cho giảng viên/admin ---------- */
  try{
    ['lab','sim'].forEach(name=>{
      const r=typeof ROUTES!=='undefined'&&ROUTES[name];
      if(!r||!Array.isArray(r.roles))return;
      ['teacher','admin'].forEach(role=>{if(!r.roles.includes(role))r.roles.push(role)});
    });
  }catch(e){/* ROUTES chưa sẵn sàng thì giữ nguyên hành vi cũ */}

  /* ---------- 2) Bản ghi sơ đồ theo người dùng ---------- */
  function readDb(){return mockApi._db()}
  function labArr(db){return Array.isArray(db.lab)?db.lab:[]}
  function legacyRecord(db){return labArr(db).find(x=>x&&x.id==='topo')||null}
  function ownRecord(db,uid){return labArr(db).find(x=>x&&x.id===recordId(uid))||null}

  /* Đảm bảo tài khoản có bản ghi riêng trong object db (chưa lưu).
     Lần đầu: sao chép từ bản ghi 'topo' cũ, không đụng bản cũ. */
  function ensureOwn(db,s){
    if(!Array.isArray(db.lab))db.lab=[];
    let rec=ownRecord(db,s.id);
    if(rec){
      if(!Array.isArray(rec.devices))rec.devices=[];
      if(!Array.isArray(rec.links))rec.links=[];
      if(!rec.ownerId)rec.ownerId=s.id;
      return {rec,changed:false};
    }
    const legacy=legacyRecord(db);
    const now=Date.now();
    rec={
      id:recordId(s.id),ownerId:s.id,
      devices:clone((legacy&&legacy.devices)||[]),
      links:clone((legacy&&legacy.links)||[]),
      createdAt:now,updatedAt:now
    };
    if(legacy&&typeof legacy.name==='string'&&legacy.name)rec.name=legacy.name;
    if(legacy)rec.migratedFrom='topo';
    db.lab.push(rec);
    return {rec,changed:true};
  }
  /* ensure + lưu nếu vừa tạo; lưu lỗi (đầy bộ nhớ) vẫn trả bản sao trong
     bộ nhớ để trang đọc được, lần truy cập sau sẽ thử migration lại. */
  function ensureSaved(s){
    const db=readDb();
    const {rec,changed}=ensureOwn(db,s);
    if(changed){try{mockApi._save(db)}catch(e){/* giữ nguyên bản cũ, không phá trang */}}
    return rec;
  }
  const disguise=rec=>({...clone(rec),id:'topo'});

  function writeOwn(s,devices,links,opts){
    const db=readDb();
    const {rec}=ensureOwn(db,s);
    rec.devices=clone(devices);rec.links=clone(links);
    rec.ownerId=s.id;rec.updatedAt=Date.now();
    if(opts&&opts.name!==undefined){
      const name=String(opts.name||'').trim().slice(0,80);
      if(name)rec.name=name;else delete rec.name;
    }
    /* Phòng khi dữ liệu cũ lỡ có hai bản ghi trùng id: giữ bản đầu. */
    let seen=false;
    db.lab=db.lab.filter(x=>{
      if(x&&x.id===rec.id){if(seen)return false;seen=true}
      return true;
    });
    mockApi._save(db);
    return clone(rec);
  }
  function writeLegacy(devices,links,opts){
    const db=readDb();
    if(!Array.isArray(db.lab))db.lab=[];
    let rec=legacyRecord(db);
    if(!rec){rec={id:'topo',createdAt:Date.now()};db.lab.push(rec)}
    rec.devices=clone(devices);rec.links=clone(links);rec.updatedAt=Date.now();
    if(opts&&opts.name!==undefined){
      const name=String(opts.name||'').trim().slice(0,80);
      if(name)rec.name=name;else delete rec.name;
    }
    mockApi._save(db);
    return clone(rec);
  }

  /* ---------- Chuẩn hóa thiết bị/dây khi xuất ---------- */
  function exportDevice(d){
    const type=(typeof DEV_TYPES!=='undefined'&&DEV_TYPES[d&&d.type])?d.type:'pc';
    const out={
      id:String((d&&d.id)!=null?d.id:''),
      type,
      name:String((d&&d.name)||'Thiết bị').slice(0,60),
      x:clamp(Math.round(Number.isFinite(+d.x)?+d.x:CANVAS_W/2),0,CANVAS_W),
      y:clamp(Math.round(Number.isFinite(+d.y)?+d.y:CANVAS_H/2),0,CANVAS_H),
      ip:String((d&&d.ip)||'').trim().slice(0,45)
    };
    const gw=String((d&&d.gateway)||'').trim().slice(0,45);
    const mac=String((d&&d.mac)||'').trim().slice(0,32);
    if(gw)out.gateway=gw;
    if(mac)out.mac=mac;
    return out;
  }
  function exportTopo(topo){
    const devices=((topo&&topo.devices)||[]).filter(d=>d&&d.id!=null).map(exportDevice);
    const ids=new Set(devices.map(d=>d.id));
    const seen=new Set(),links=[];
    ((topo&&topo.links)||[]).forEach(l=>{
      if(!l)return;
      const a=String(l.a),b=String(l.b);
      if(a===b||!ids.has(a)||!ids.has(b))return;
      const k=[a,b].sort().join('|');if(seen.has(k))return;seen.add(k);
      const out={a,b};
      if(typeof l.portA==='string'&&l.portA)out.portA=l.portA.slice(0,16);
      if(typeof l.portB==='string'&&l.portB)out.portB=l.portB.slice(0,16);
      links.push(out);
    });
    return {devices,links};
  }

  /* ---------- Validate file nhập (không chạy mã từ file) ---------- */
  function validIpField(ip){
    if(!ip)return true;
    const m=ip.match(/^(.+)\/(\d{1,2})$/);
    const host=m?m[1]:ip;
    if(m&&+m[2]>32)return false;
    if(typeof validIp==='function')return validIp(host);
    return /^(\d{1,3}\.){3}\d{1,3}$/.test(host)&&host.split('.').every(o=>+o<=255);
  }
  function validateImport(obj){
    const errors=[];
    const err=m=>{if(errors.length<8)errors.push(m)};
    if(!isPlain(obj)){
      return {ok:false,errors:['File không chứa một object JSON hợp lệ.'],value:null};
    }
    if(obj.format!==FORMAT)
      err(`Sai định dạng file: cần format "${FORMAT}" (file này: ${typeof obj.format==='string'?'"'+obj.format.slice(0,40)+'"':'không có'}).`);
    if(obj.version!==VERSION)
      err(`Phiên bản file không được hỗ trợ: cần version ${VERSION} (file này: ${obj.version===undefined?'không có':String(obj.version).slice(0,20)}).`);
    let name='Sơ đồ nhập từ file';
    if(obj.name!==undefined){
      if(typeof obj.name!=='string'||!obj.name.trim())err('Tên sơ đồ (name) phải là chuỗi không trống.');
      else if(obj.name.trim().length>80)err('Tên sơ đồ dài quá 80 ký tự.');
      else name=obj.name.trim();
    }
    let exportedAt=null;
    if(obj.exportedAt!==undefined&&obj.exportedAt!==null&&obj.exportedAt!==''){
      const t=new Date(obj.exportedAt).getTime();
      if(!Number.isFinite(t))err('Ngày xuất (exportedAt) không hợp lệ.');
      else exportedAt=new Date(t).toISOString();
    }
    let exportedBy={id:'',name:'',role:''};
    if(obj.exportedBy!==undefined&&obj.exportedBy!==null){
      if(!isPlain(obj.exportedBy))err('Thông tin người xuất (exportedBy) không hợp lệ.');
      else{
        ['id','name','role'].forEach(k=>{
          const v=obj.exportedBy[k];
          if(v!==undefined&&typeof v!=='string')err(`exportedBy.${k} phải là chuỗi.`);
          else exportedBy[k]=String(v||'').trim().slice(0,k==='role'?20:80);
        });
      }
    }
    const devices=[],ids=new Set();
    if(!Array.isArray(obj.devices))err('Thiếu danh sách thiết bị (devices phải là mảng).');
    else{
      if(obj.devices.length>MAX_DEVICES)
        err(`Sơ đồ có ${obj.devices.length} thiết bị, vượt giới hạn ${MAX_DEVICES} thiết bị.`);
      obj.devices.slice(0,MAX_DEVICES).forEach((d,i)=>{
        const at=`Thiết bị thứ ${i+1}`;
        if(!isPlain(d)){err(`${at} không phải object.`);return}
        if(typeof d.id!=='string'||!d.id||d.id.length>64||!/^[A-Za-z0-9._:-]+$/.test(d.id)){
          err(`${at} có id không hợp lệ (chuỗi 1–64 ký tự chữ/số/._:-).`);return;
        }
        if(ids.has(d.id)){err(`Trùng id thiết bị "${d.id}".`);return}
        if(typeof DEV_TYPES!=='undefined'&&!DEV_TYPES[d.type]){
          err(`${at} ("${d.id}") có loại thiết bị không hỗ trợ: ${String(d.type).slice(0,30)}.`);return;
        }
        if(typeof d.name!=='string'||!d.name.trim()||d.name.trim().length>60){
          err(`${at} ("${d.id}") có tên không hợp lệ (chuỗi 1–60 ký tự).`);return;
        }
        if(typeof d.x!=='number'||typeof d.y!=='number'||!Number.isFinite(d.x)||!Number.isFinite(d.y)){
          err(`${at} ("${d.id}") có tọa độ không phải số.`);return;
        }
        const ip=d.ip===undefined?'':d.ip;
        const gateway=d.gateway===undefined?'':d.gateway;
        const mac=d.mac===undefined?'':d.mac;
        if(typeof ip!=='string'||ip.length>45){err(`${at} ("${d.id}") có IP dài quá 45 ký tự hoặc không phải chuỗi.`);return}
        if(!validIpField(ip.trim())){err(`${at} ("${d.id}") có IP "${ip.trim().slice(0,45)}" không đúng định dạng IP/prefix.`);return}
        if(typeof gateway!=='string'||gateway.length>45||!validIpField(gateway.trim())){
          err(`${at} ("${d.id}") có gateway không hợp lệ.`);return;
        }
        if(typeof mac!=='string'||mac.length>32||(mac&&!/^[0-9A-Fa-f:.-]+$/.test(mac.trim()))){
          err(`${at} ("${d.id}") có MAC không hợp lệ.`);return;
        }
        ids.add(d.id);
        const out={
          id:d.id,type:d.type,name:d.name.trim(),
          x:clamp(Math.round(d.x),0,CANVAS_W),
          y:clamp(Math.round(d.y),0,CANVAS_H),
          ip:ip.trim()
        };
        if(gateway.trim())out.gateway=gateway.trim();
        if(mac.trim())out.mac=mac.trim();
        devices.push(out);
      });
    }
    const links=[],seenLink=new Set();
    if(!Array.isArray(obj.links))err('Thiếu danh sách dây nối (links phải là mảng).');
    else{
      if(obj.links.length>MAX_LINKS)
        err(`Sơ đồ có ${obj.links.length} dây nối, vượt giới hạn ${MAX_LINKS} dây.`);
      obj.links.slice(0,MAX_LINKS).forEach((l,i)=>{
        const at=`Dây nối thứ ${i+1}`;
        if(!isPlain(l)||typeof l.a!=='string'||typeof l.b!=='string'){
          err(`${at} không hợp lệ (cần a và b là id thiết bị).`);return;
        }
        if(l.a===l.b){err(`${at} nối thiết bị "${l.a}" với chính nó.`);return}
        if(!ids.has(l.a)||!ids.has(l.b)){
          err(`${at} trỏ tới thiết bị không tồn tại ("${l.a.slice(0,30)}" — "${l.b.slice(0,30)}").`);return;
        }
        const k=[l.a,l.b].sort().join('|');
        if(seenLink.has(k)){err(`Trùng dây nối giữa "${l.a}" và "${l.b}".`);return}
        seenLink.add(k);
        const out={a:l.a,b:l.b};
        ['portA','portB'].forEach(p=>{
          if(l[p]!==undefined){
            if(typeof l[p]!=='string'||l[p].length>16)err(`${at} có ${p} không hợp lệ.`);
            else if(l[p])out[p]=l[p];
          }
        });
        links.push(out);
      });
    }
    if(errors.length)return {ok:false,errors,value:null};
    return {ok:true,errors:[],value:{name,exportedAt,exportedBy,devices,links}};
  }

  /* ---------- API NWLabTopo ---------- */
  const NWLabTopo={
    FORMAT,VERSION,MAX_DEVICES,MAX_LINKS,
    recordId,
    current(){
      const s=session();
      if(!s||!s.id){
        const legacy=legacyRecord(readDb());
        return {
          devices:clone((legacy&&legacy.devices)||[]),
          links:clone((legacy&&legacy.links)||[]),
          name:(legacy&&legacy.name)||'',ownerId:null,
          updatedAt:(legacy&&legacy.updatedAt)||null
        };
      }
      const rec=ensureSaved(s);
      return {
        devices:clone(rec.devices||[]),links:clone(rec.links||[]),
        name:rec.name||'',ownerId:s.id,updatedAt:rec.updatedAt||null
      };
    },
    async save(devices,links,opts){
      if(!Array.isArray(devices)||!Array.isArray(links))
        throw new Error('NWLabTopo.save cần devices và links là mảng.');
      const s=session();
      if(!s||!s.id)return writeLegacy(devices,links,opts);
      return writeOwn(s,devices,links,opts);
    },
    exportData(name,topo){
      const s=session();
      const src=topo&&Array.isArray(topo.devices)?topo:NWLabTopo.current();
      const clean=exportTopo(src);
      const fallback=(src&&src.name)||defaultName(s);
      return {
        format:FORMAT,version:VERSION,
        name:String(name||'').trim().slice(0,80)||fallback,
        exportedAt:new Date().toISOString(),
        exportedBy:s?{id:String(s.id||''),name:String(s.name||''),role:String(s.role||'')}
                     :{id:'',name:'',role:''},
        devices:clean.devices,links:clean.links
      };
    },
    validate:validateImport,
    async importData(obj){
      const s=session();
      if(!s||!s.id)throw new Error('Hãy đăng nhập trước khi nhập sơ đồ.');
      const v=validateImport(obj);
      if(!v.ok)throw new Error(v.errors.join(' '));
      writeOwn(s,v.value.devices,v.value.links,{name:v.value.name});
      return {
        name:v.value.name,
        devices:v.value.devices.length,links:v.value.links.length,
        exportedBy:v.value.exportedBy,exportedAt:v.value.exportedAt
      };
    }
  };
  function defaultName(s){
    const d=new Date();
    const dd=String(d.getDate()).padStart(2,'0'),mm=String(d.getMonth()+1).padStart(2,'0');
    return `Sơ đồ của ${s&&s.name?s.name:'tôi'} — ${dd}/${mm}/${d.getFullYear()}`;
  }
  window.NWLabTopo=NWLabTopo;

  /* ---------- Bọc mockApi cho riêng collection 'lab' ---------- */
  (function wrapMockApi(){
    if(typeof mockApi==='undefined'||mockApi.__nwLabAccess)return;
    const prevList=mockApi.list.bind(mockApi);
    const prevGet=mockApi.get.bind(mockApi);
    const prevCreate=mockApi.create.bind(mockApi);
    const prevUpdate=mockApi.update.bind(mockApi);
    const prevRemove=mockApi.remove.bind(mockApi);
    mockApi.__nwLabAccess=true;

    const isOtherTopo=(s,id)=>typeof id==='string'&&id.startsWith('topo:')&&id!==recordId(s.id);
    const stripId=data=>{
      const out={...(isPlain(data)?data:{})};
      delete out.id;delete out.ownerId;
      if(out.devices!==undefined)out.devices=Array.isArray(out.devices)?clone(out.devices):[];
      if(out.links!==undefined)out.links=Array.isArray(out.links)?clone(out.links):[];
      return out;
    };

    mockApi.list=async col=>{
      const s=session();
      if(col!=='lab'||!s||!s.id)return prevList(col);
      await prevList(col); /* giữ độ trễ + các lớp guard/scope phía trong */
      const now=session();
      return [disguise(ensureSaved(now&&now.id?now:s))];
    };
    mockApi.get=async(col,id)=>{
      const s=session();
      if(col!=='lab'||!s||!s.id)return prevGet(col,id);
      if(isOtherTopo(s,id))return null; /* không đọc sơ đồ của người khác */
      if(id!=='topo'&&id!==recordId(s.id))return prevGet(col,id);
      await prevGet(col,id);
      const rec=ensureSaved(session()||s);
      return id==='topo'?disguise(rec):clone(rec);
    };
    mockApi.create=async(col,data)=>{
      const s=session();
      if(col!=='lab'||!s||!s.id)return prevCreate(col,data);
      if(isPlain(data)&&isOtherTopo(s,data.id))
        throw new Error('Không thể ghi sơ đồ của người dùng khác.');
      const patch=stripId(data);
      if(patch.devices===undefined)patch.devices=[];
      if(patch.links===undefined)patch.links=[];
      /* saveLab() gọi create khi bản ghi 'topo' chung chưa tồn tại, kể cả
         khi bản ghi riêng đã có: chuyển thành update bản riêng. */
      if(ownRecord(readDb(),s.id)){
        const rec=await prevUpdate('lab',recordId(s.id),
          {...patch,ownerId:s.id,updatedAt:Date.now()});
        return disguise(rec);
      }
      const rec=await prevCreate('lab',
        {...patch,id:recordId(s.id),ownerId:s.id,updatedAt:Date.now()});
      return disguise(rec);
    };
    mockApi.update=async(col,id,patch)=>{
      const s=session();
      if(col!=='lab'||!s||!s.id)return prevUpdate(col,id,patch);
      if(isOtherTopo(s,id))throw new Error('Không thể ghi sơ đồ của người dùng khác.');
      if(id!=='topo'&&id!==recordId(s.id))return prevUpdate(col,id,patch);
      ensureSaved(s); /* migration trước khi ghi đè bằng patch mới */
      const rec=await prevUpdate('lab',recordId(s.id),
        {...stripId(patch),ownerId:s.id,updatedAt:Date.now()});
      return id==='topo'?disguise(rec):clone(rec);
    };
    mockApi.remove=async(col,id)=>{
      const s=session();
      if(col!=='lab'||!s||!s.id)return prevRemove(col,id);
      if(isOtherTopo(s,id))throw new Error('Không thể xóa sơ đồ của người dùng khác.');
      if(id!=='topo'&&id!==recordId(s.id))return prevRemove(col,id);
      /* Xóa = làm trống sơ đồ riêng của mình; giữ bản ghi (trống) để lần
         sau không sao chép lại bản 'topo' cũ, và không đụng bản cũ. */
      if(typeof mockApi.delay==='function')await mockApi.delay();
      writeOwn(s,[],[],{name:''});
      return true;
    };
  })();

  /* ---------- 3) Thẻ xuất/nhập trong trang Lab ---------- */
  const liveTopo=()=>{
    if(typeof labState!=='undefined'&&labState&&Array.isArray(labState.devices))
      return {devices:labState.devices,links:labState.links||[]};
    return NWLabTopo.current();
  };
  function slugify(name){
    const base=String(name||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
      .replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase()
      .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
    return base||'so-do-mang';
  }
  function setStatus(card,kind,msg){
    const el=card.querySelector('.nw-la-status');
    if(!el)return;
    el.className='nw-la-status'+(kind?' is-'+kind:'');
    el.textContent=msg||'';
    el.hidden=!msg;
  }

  async function doExport(card){
    const s=session();
    if(!s){setStatus(card,'error','Hãy đăng nhập trước khi xuất sơ đồ.');return}
    const input=card.querySelector('.nw-la-name');
    const name=(input&&input.value.trim())||defaultName(s);
    const topo=liveTopo();
    const data=NWLabTopo.exportData(name,topo);
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
    const a=document.createElement('a');
    a.href=URL.createObjectURL(blob);
    a.download='netwiz-lab-'+slugify(name)+'.json';
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    let note='';
    try{await NWLabTopo.save(topo.devices,topo.links,{name})}
    catch(e){note=' File đã tải xuống nhưng chưa lưu được tên/sơ đồ vào trình duyệt: '+((e&&e.message)||e)}
    const over=data.devices.length>MAX_DEVICES||data.links.length>MAX_LINKS
      ?` Lưu ý: sơ đồ vượt giới hạn nhập (${MAX_DEVICES} thiết bị/${MAX_LINKS} dây) nên file này có thể bị từ chối khi nhập lại.`:'';
    setStatus(card,note?'warn':'ok',
      `Đã xuất "${data.name}": ${data.devices.length} thiết bị, ${data.links.length} dây nối.${over}${note}`);
    if(typeof toast==='function')toast('Đã xuất sơ đồ ra file JSON','success');
    refreshCard(card,true);
  }

  function summaryModal(card,value){
    const s=session();
    const cur=liveTopo();
    const when=value.exportedAt
      ?new Date(value.exportedAt).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'})
      :'Không ghi trong file';
    const by=value.exportedBy&&value.exportedBy.name
      ?value.exportedBy.name+(value.exportedBy.role?' ('+roleLabel(value.exportedBy.role)+')':'')
      :'Không ghi trong file';
    const html=`
      <div class="modal-head"><h3>${typeof icon==='function'?icon('network'):''} Nhập sơ đồ Lab</h3>
        <button type="button" class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${typeof icon==='function'?icon('x'):'×'}</button></div>
      <div class="modal-body">
        <dl class="nw-la-summary">
          <div><dt>Tên sơ đồ</dt><dd>${escH(value.name)}</dd></div>
          <div><dt>Nội dung</dt><dd>${value.devices.length} thiết bị · ${value.links.length} dây nối</dd></div>
          <div><dt>Người xuất</dt><dd>${escH(by)}</dd></div>
          <div><dt>Ngày xuất</dt><dd>${escH(when)}</dd></div>
        </dl>
        <p class="nw-la-warn">Nhập sẽ <b>ghi đè sơ đồ hiện tại của chính bạn</b>
          (${escH(s?s.name:'')}, đang có ${cur.devices.length} thiết bị · ${cur.links.length} dây nối).
          Sơ đồ của tài khoản khác không bị ảnh hưởng. Thao tác này không hoàn tác được —
          hãy xuất file sao lưu trước nếu cần giữ sơ đồ hiện tại.</p>
        <div class="nw-la-status is-error" role="alert" hidden></div>
      </div>
      <div class="modal-foot">
        <button type="button" class="btn btn-ghost" data-close>Hủy, giữ sơ đồ hiện tại</button>
        <button type="button" class="btn btn-primary" id="nw-la-confirm">Ghi đè sơ đồ của tôi</button>
      </div>`;
    const m=typeof openModal==='function'?openModal(html):null;
    if(!m)return;
    const btn=m.querySelector('#nw-la-confirm');
    btn.addEventListener('click',async()=>{
      btn.disabled=true;btn.textContent='Đang nhập...';
      try{
        const done=await NWLabTopo.importData({
          format:FORMAT,version:VERSION,name:value.name,
          exportedAt:value.exportedAt,exportedBy:value.exportedBy,
          devices:value.devices,links:value.links
        });
        if(typeof closeModal==='function')closeModal();
        if(typeof toast==='function')
          toast(`Đã nhập sơ đồ "${done.name}" (${done.devices} thiết bị, ${done.links} dây)`,'success');
        if(typeof render==='function')await render(); /* vẽ lại Lab 2D/3D + thẻ mô phỏng */
        /* Thẻ xuất/nhập gắn lại qua MutationObserver (rAF) sau render:
           chờ tối đa ~1 giây để ghi trạng thái lên đúng thẻ mới. */
        let fresh=document.querySelector('.nw-la-card');
        for(let i=0;i<20&&!fresh;i++){
          await new Promise(r=>setTimeout(r,50));
          fresh=document.querySelector('.nw-la-card');
        }
        if(fresh){
          setStatus(fresh,'ok',`Đã nhập "${done.name}": ${done.devices} thiết bị, ${done.links} dây nối. Sơ đồ phía trên đã là bản vừa nhập.`);
          fresh.scrollIntoView({block:'nearest'});
        }
      }catch(e){
        btn.disabled=false;btn.textContent='Ghi đè sơ đồ của tôi';
        const el=m.querySelector('.nw-la-status');
        if(el){el.hidden=false;el.textContent='Không nhập được: '+((e&&e.message)||e)+' Sơ đồ hiện tại vẫn nguyên.'}
      }
    });
  }

  async function handleImportFile(card,file){
    if(!file)return;
    const fail=msg=>{
      setStatus(card,'error',msg+' Sơ đồ hiện tại vẫn nguyên.');
      if(typeof toast==='function')toast('Không nhập được sơ đồ','error');
    };
    if(!/\.json$/i.test(file.name||'')&&file.type!=='application/json')
      return fail('File không phải .json. Hãy chọn file sơ đồ NetWiz đã xuất (đuôi .json).');
    if(file.size>MAX_FILE_BYTES)
      return fail(`File quá lớn (${Math.round(file.size/1024)} KB, giới hạn ${MAX_FILE_BYTES/1024} KB).`);
    let text;
    try{text=await file.text()}
    catch(e){return fail('Không đọc được file đã chọn.')}
    let obj;
    try{obj=JSON.parse(text)}
    catch(e){return fail('File hỏng: nội dung không phải JSON hợp lệ.')}
    const v=validateImport(obj);
    if(!v.ok)return fail('File bị từ chối: '+v.errors.join(' '));
    setStatus(card,'','');
    summaryModal(card,v.value);
  }

  function mountCard(aside){
    const s=session();
    const card=document.createElement('section');
    card.className='card mb nw-la-card';
    card.setAttribute('aria-label','Sơ đồ Lab của tôi: xuất và nhập file');
    card.innerHTML=`
      <div class="card-title">${typeof icon==='function'?icon('network'):''} Sơ đồ của tôi</div>
      <p class="nw-la-owner"></p>
      <p class="nw-la-counts" aria-live="polite"></p>
      <div class="field nw-la-field">
        <label for="nw-la-name">Tên sơ đồ khi xuất</label>
        <input id="nw-la-name" class="nw-la-name" type="text" maxlength="80" autocomplete="off">
      </div>
      <div class="nw-la-actions">
        <button type="button" class="btn btn-primary btn-sm nw-la-export">Xuất sơ đồ</button>
        <button type="button" class="btn btn-soft btn-sm nw-la-import">Nhập sơ đồ</button>
        <input class="nw-la-file" type="file" accept=".json,application/json" aria-label="Chọn file sơ đồ JSON để nhập">
      </div>
      <p class="nw-la-note">Xuất tải file JSON chứa đúng sơ đồ đang vẽ. Nhập file sẽ hỏi xác nhận
        trước khi ghi đè sơ đồ của chính bạn (tối đa ${MAX_DEVICES} thiết bị, ${MAX_LINKS} dây nối);
        có thể kéo-thả file .json vào thẻ này.</p>
      <div class="nw-la-status" role="alert" hidden></div>`;
    /* Ngay sau thẻ Thuộc tính thiết bị, trước Kiểm tra kết nối: nhìn thấy
       được mà không phải cuộn qua hết cột bên. */
    const ping=aside.querySelector('.nw3-ping-card');
    if(ping)aside.insertBefore(card,ping);else aside.appendChild(card);
    const input=card.querySelector('.nw-la-name');
    const cur=NWLabTopo.current();
    input.value=cur.name||defaultName(s);
    card.querySelector('.nw-la-export').addEventListener('click',()=>doExport(card));
    const fileInput=card.querySelector('.nw-la-file');
    card.querySelector('.nw-la-import').addEventListener('click',()=>fileInput.click());
    fileInput.addEventListener('change',()=>{
      const f=fileInput.files&&fileInput.files[0];
      fileInput.value=''; /* chọn lại cùng file vẫn kích hoạt change */
      handleImportFile(card,f);
    });
    card.addEventListener('dragover',e=>{e.preventDefault();card.classList.add('is-dragover')});
    card.addEventListener('dragleave',()=>card.classList.remove('is-dragover'));
    card.addEventListener('drop',e=>{
      e.preventDefault();card.classList.remove('is-dragover');
      const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];
      handleImportFile(card,f);
    });
    refreshCard(card,true);
    return card;
  }
  function refreshCard(card,force){
    const s=session();
    const topo=liveTopo();
    const sig=(s?s.id:'')+'|'+topo.devices.length+'|'+topo.links.length;
    if(!force&&card.dataset.nwLaSig===sig)return;
    card.dataset.nwLaSig=sig;
    const owner=card.querySelector('.nw-la-owner');
    if(owner)owner.textContent=s
      ?`Sơ đồ riêng của ${s.name} (${roleLabel(s.role).toLowerCase()}) trong trình duyệt này — tài khoản khác không xem hay ghi đè được.`
      :'Hãy đăng nhập để dùng sơ đồ riêng.';
    const counts=card.querySelector('.nw-la-counts');
    if(counts)counts.textContent=`Đang có ${topo.devices.length} thiết bị · ${topo.links.length} dây nối.`;
  }

  /* lab-sim.js còn câu chữ cũ "dùng chung mọi tài khoản": sửa tại chỗ
     hiển thị cho đúng kiến trúc mới mà không đụng logic của nó. */
  function patchLabSimText(){
    document.querySelectorAll('.nw-ls-card .nw-ls-sub').forEach(el=>{
      if(el.dataset.nwLaPatched)return;
      if(el.textContent.includes('dùng chung cho mọi tài khoản')){
        el.textContent=el.textContent.replace(
          'Sơ đồ Lab dùng chung cho mọi tài khoản trong trình duyệt này.',
          'Sơ đồ Lab là của riêng tài khoản đang đăng nhập trong trình duyệt này.');
        el.dataset.nwLaPatched='1';
      }
    });
  }

  function scan(){
    try{
      patchLabSimText();
      if(routeName()!=='lab')return;
      const aside=document.querySelector('.lab-side');
      if(!aside)return;
      const card=aside.querySelector(':scope > .nw-la-card');
      if(card)refreshCard(card,false);
      else mountCard(aside);
    }catch(e){/* thẻ phụ trợ: không để lỗi của nó phá trang Lab cũ */}
  }
  let queued=false;
  const queue=()=>{
    if(queued)return;queued=true;
    requestAnimationFrame(()=>{queued=false;scan()});
  };
  if(typeof MutationObserver!=='undefined'&&document.body)
    new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('hashchange',queue);
  queue();
})();
