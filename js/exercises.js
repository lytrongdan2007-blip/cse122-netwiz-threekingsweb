'use strict';
/* =====================================================================
   NetWiz v5 — Member 2 (GĐ4): Bài tập tính toán mạng máy tính
   - Sinh đề ngẫu nhiên theo 3 chủ đề: Subnet & CIDR, Địa chỉ IP, Kiến thức mạng.
   - Chấm ngay sau mỗi câu kèm lời giải từng bước; tổng kết cuối lượt.
   - Lưu lịch sử vào ustate[uid].exercises (cấu trúc đề xuất — xem báo cáo bàn giao).
   - File độc lập, chỉ đăng ký thêm route #/exercises; không sửa mã dùng chung.
   ===================================================================== */
(function(){
const XQ={};
window.NetWizXQ=XQ;

/* ---------------- Tiện ích ----------------
   Dùng lại các helper toàn cục có sẵn: ipToInt, intToIp, toBin, validIp,
   esc, icon, uid, ustate, setU, render, sess, parseHash, openConfirm,
   fmtDateTime, ago, emptyHtml, confetti. */
const rInt=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[Math.floor(Math.random()*a.length)];
const shuffle=a=>{const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x};
const fmtTime=sec=>{sec=Math.max(0,Math.round(sec));if(sec<60)return sec+' giây';if(sec<3600)return Math.floor(sec/60)+' phút '+(sec%60)+' giây';return Math.floor(sec/3600)+' giờ '+Math.floor((sec%3600)/60)+' phút'};

/* ---------------- Toán subnet ---------------- */
const maskOf=p=>(0xFFFFFFFF<<(32-p))>>>0;
const blockOf=p=>Math.pow(2,32-p);
const netOf=(ipn,p)=>(ipn&maskOf(p))>>>0;
const bcastOf=(ipn,p)=>(netOf(ipn,p)|(~maskOf(p)>>>0))>>>0;
const maskBin=p=>{const m=maskOf(p);return [24,16,8,0].map(s=>((m>>>s)&255).toString(2).padStart(8,'0')).join('.')};
const octDecomp=bits=>{const v=[128,64,32,16,8,4,2,1],t=[];bits.split('').forEach((b,i)=>{if(b==='1')t.push(v[i])});return t.join(' + ')};

const R_PRIV=[
  ()=>`10.${rInt(0,255)}.${rInt(0,255)}.${rInt(1,254)}`,
  ()=>`172.${rInt(16,31)}.${rInt(0,255)}.${rInt(1,254)}`,
  ()=>`192.168.${rInt(0,255)}.${rInt(1,254)}`
];
const randPub=()=>`${pick([1,8,23,45,64,91,104,142,185,203])}.${rInt(0,255)}.${rInt(0,255)}.${rInt(1,254)}`;
const randIp=()=>Math.random()<.6?pick(R_PRIV)():randPub();
const randPrefix=()=>pick([8,12,16,20,22,24,25,26,27,28,29,30]);

const mk=(topic,type,o)=>Object.assign({topic,type},o);

function subnetSteps(ip,p){
  const ipn=ipToInt(ip),net=netOf(ipn,p),bc=bcastOf(ipn,p),b=blockOf(p),hb=32-p,hosts=b-2;
  return [
    `Đổi IP <b class="mono">${esc(ip)}</b> sang nhị phân: <span class="mono">${toBin(ipn)}</span>`,
    `Prefix <b>/${p}</b> ⇒ subnet mask <b class="mono">${intToIp(maskOf(p))}</b> (<span class="mono">${maskBin(p)}</span>): ${p} bit đầu là phần mạng, ${hb} bit cuối là phần host.`,
    `Kích thước mỗi subnet (block) = 2<sup>${hb}</sup> = <b>${b}</b> địa chỉ.`,
    `Lấy IP <b>AND</b> subnet mask (bit mạng giữ nguyên, bit host đặt về 0) ⇒ địa chỉ mạng <b class="mono">${intToIp(net)}</b>.`,
    `Địa chỉ broadcast = giữ phần mạng, đặt toàn bộ ${hb} bit host = 1 ⇒ <b class="mono">${intToIp(bc)}</b>.`,
    `Host dùng được = 2<sup>${hb}</sup> − 2 = <b>${hosts}</b> (trừ địa chỉ mạng và broadcast). Dải host khả dụng: <b class="mono">${intToIp(net+1)} → ${intToIp(bc-1)}</b>.`
  ];
}

/* ---------------- Chủ đề 1: Subnet & CIDR ---------------- */
const G_SUBNET={
  network(){
    const ip=randIp(),p=randPrefix(),net=netOf(ipToInt(ip),p);
    return mk('subnet','ip',{
      short:`Địa chỉ mạng của ${ip}/${p}`,
      prompt:`Cho địa chỉ IP <b class="mono">${esc(ip)}</b>/${p}. Địa chỉ mạng (network address) của subnet chứa IP này là gì?`,
      hint:'VD: 192.168.1.0',
      answer:net,answerText:intToIp(net),
      steps:subnetSteps(ip,p).concat([`⇒ <b>Địa chỉ mạng cần tìm: <span class="mono">${intToIp(net)}</span></b>`])
    });
  },
  broadcast(){
    const ip=randIp(),p=randPrefix(),bc=bcastOf(ipToInt(ip),p);
    return mk('subnet','ip',{
      short:`Địa chỉ broadcast của ${ip}/${p}`,
      prompt:`Cho địa chỉ IP <b class="mono">${esc(ip)}</b>/${p}. Địa chỉ broadcast của subnet chứa IP này là gì?`,
      hint:'VD: 192.168.1.63',
      answer:bc,answerText:intToIp(bc),
      steps:subnetSteps(ip,p).concat([`⇒ <b>Địa chỉ broadcast cần tìm: <span class="mono">${intToIp(bc)}</span></b>`])
    });
  },
  hosts(){
    const ip=randIp(),p=randPrefix(),ipn=ipToInt(ip),net=netOf(ipn,p),bc=bcastOf(ipn,p),hb=32-p,b=blockOf(p),hosts=b-2;
    return mk('subnet','num',{
      short:`Số host dùng được của mạng /${p}`,
      prompt:`Một subnet có prefix <b>/${p}</b> (ví dụ: mạng <span class="mono">${intToIp(net)}/${p}</span>). Subnet này có bao nhiêu địa chỉ IP dùng được để gán cho host?`,
      hint:'Chỉ nhập con số',
      answer:hosts,answerText:String(hosts),
      steps:[
        `Địa chỉ IPv4 dài 32 bit; prefix /${p} dành ${p} bit cho phần mạng ⇒ còn ${hb} bit cho phần host.`,
        `Tổng số địa chỉ trong subnet = 2<sup>${hb}</sup> = <b>${b}</b>.`,
        `Trừ 2 địa chỉ không gán cho host được: địa chỉ mạng (<span class="mono">${intToIp(net)}</span>) và địa chỉ broadcast (<span class="mono">${intToIp(bc)}</span>).`,
        `2<sup>${hb}</sup> − 2 = <b>${hosts}</b> host dùng được.`
      ]
    });
  },
  mask(){
    const p=randPrefix(),m=intToIp(maskOf(p));
    return mk('subnet','ip',{
      short:`Subnet mask của /${p}`,
      prompt:`Subnet mask tương ứng với prefix <b>/${p}</b> là gì?`,
      hint:'VD: 255.255.255.0',
      answer:maskOf(p),answerText:m,
      steps:[
        `Prefix /${p} nghĩa là ${p} bit đầu tiên của subnet mask bằng 1, ${32-p} bit còn lại bằng 0.`,
        `Viết đủ 32 bit rồi chia thành 4 octet: <span class="mono">${maskBin(p)}</span>.`,
        `Đổi từng octet nhị phân sang thập phân ⇒ <b class="mono">${m}</b>.`
      ]
    });
  },
  first(){
    const ip=randIp(),p=randPrefix(),ipn=ipToInt(ip),net=netOf(ipn,p),bc=bcastOf(ipn,p),b=blockOf(p);
    return mk('subnet','ip',{
      short:`Host khả dụng đầu tiên của ${intToIp(net)}/${p}`,
      prompt:`Cho mạng <b class="mono">${intToIp(net)}</b>/${p}. Địa chỉ IP khả dụng đầu tiên có thể gán cho host là gì?`,
      hint:'VD: 192.168.1.1',
      answer:net+1,answerText:intToIp(net+1),
      steps:[
        `Prefix /${p} ⇒ ${32-p} bit host, block size = 2<sup>${32-p}</sup> = ${b} địa chỉ, subnet mask ${intToIp(maskOf(p))}.`,
        `Địa chỉ mạng: <span class="mono">${intToIp(net)}</span> (bit host toàn 0) — không gán cho host.`,
        `Địa chỉ broadcast: <span class="mono">${intToIp(bc)}</span> (bit host toàn 1) — không gán cho host.`,
        `Host đầu tiên = địa chỉ mạng + 1 = ${net} + 1 ⇒ <b class="mono">${intToIp(net+1)}</b>.`
      ]
    });
  },
  last(){
    const ip=randIp(),p=randPrefix(),ipn=ipToInt(ip),net=netOf(ipn,p),bc=bcastOf(ipn,p),b=blockOf(p);
    return mk('subnet','ip',{
      short:`Host khả dụng cuối cùng của ${intToIp(net)}/${p}`,
      prompt:`Cho mạng <b class="mono">${intToIp(net)}</b>/${p}. Địa chỉ IP khả dụng cuối cùng có thể gán cho host là gì?`,
      hint:'VD: 192.168.1.62',
      answer:bc-1,answerText:intToIp(bc-1),
      steps:[
        `Prefix /${p} ⇒ ${32-p} bit host, block size = 2<sup>${32-p}</sup> = ${b} địa chỉ, subnet mask ${intToIp(maskOf(p))}.`,
        `Địa chỉ mạng: <span class="mono">${intToIp(net)}</span>, địa chỉ broadcast: <span class="mono">${intToIp(bc)}</span> (không gán cho host).`,
        `Host cuối cùng = địa chỉ broadcast − 1 = ${bc} − 1 ⇒ <b class="mono">${intToIp(bc-1)}</b>.`
      ]
    });
  },
  nextnet(){
    let ip,p,ipn,net,b;
    do{ip=randIp();p=randPrefix();ipn=ipToInt(ip);net=netOf(ipn,p);b=blockOf(p)}while(net+b>0xFFFFFFFF);
    const nxt=net+b;
    return mk('subnet','ip',{
      short:`Địa chỉ mạng kế tiếp sau ${intToIp(net)}/${p}`,
      prompt:`Cho mạng <b class="mono">${intToIp(net)}</b>/${p}. Địa chỉ mạng kế tiếp (subnet liền sau) là gì?`,
      hint:'VD: 192.168.1.64',
      answer:nxt,answerText:intToIp(nxt),
      steps:[
        `Prefix /${p} ⇒ block size = 2<sup>${32-p}</sup> = <b>${b}</b> địa chỉ cho mỗi subnet.`,
        `Mạng hiện tại: <span class="mono">${intToIp(net)}</span> → broadcast <span class="mono">${intToIp(bcastOf(ipn,p))}</span>.`,
        `Subnet kế tiếp bắt đầu ngay sau broadcast, cách địa chỉ mạng hiện tại đúng ${b} địa chỉ: ${intToIp(net)} + ${b} ⇒ <b class="mono">${intToIp(nxt)}</b>.`
      ]
    });
  },
  prefix(){
    const p=randPrefix(),m=intToIp(maskOf(p));
    return mk('subnet','num',{
      short:`Prefix length của subnet mask ${m}`,
      prompt:`Subnet mask <b class="mono">${m}</b> tương ứng với prefix length (CIDR) nào? (ví dụ: nếu là /24 hãy nhập 24)`,
      hint:'Chỉ nhập con số',
      answer:p,answerText:String(p),
      steps:[
        `Đổi subnet mask sang nhị phân: <span class="mono">${maskBin(p)}</span>.`,
        `Đếm số bit 1 liên tiếp kể từ bit ngoài cùng bên trái: có <b>${p}</b> bit 1.`,
        `⇒ Prefix length = <b>/${p}</b> (còn ${32-p} bit dành cho host).`
      ]
    });
  }
};

/* ---------------- Chủ đề 2: Địa chỉ IP ---------------- */
const IP_CLASSES={
  priv:['Địa chỉ private (mạng nội bộ – RFC 1918)','Thuộc một trong ba dải private dành riêng cho mạng nội bộ: <b>10.0.0.0/8</b>, <b>172.16.0.0/12</b> (172.16–172.31) và <b>192.168.0.0/16</b>. Các dải này không được định tuyến trực tiếp trên Internet; muốn ra Internet phải qua NAT.'],
  pub:['Địa chỉ public (công cộng)','Không nằm trong các dải dành riêng (private, loopback, APIPA, multicast…), nên đây là địa chỉ public — có thể định tuyến trên Internet.'],
  loop:['Địa chỉ loopback (127.0.0.0/8)','Bắt đầu bằng 127 ⇒ địa chỉ loopback: gói tin gửi tới chính máy mình (phổ biến nhất là 127.0.0.1 – localhost), không đi ra mạng.'],
  apipa:['Địa chỉ APIPA (169.254.0.0/16)','Nằm trong 169.254.0.0/16 ⇒ APIPA (Automatic Private IP Addressing): máy tự gán địa chỉ khi không liên lạc được với máy chủ DHCP.']
};
const G_IP={
  classify(){
    const kind=pick(['priv','priv','pub','pub','loop','apipa']);
    const ip=kind==='priv'?pick(R_PRIV)():kind==='pub'?randPub():kind==='loop'?`127.${rInt(0,255)}.${rInt(0,255)}.${rInt(1,254)}`:`169.254.${rInt(0,255)}.${rInt(1,254)}`;
    const keys=shuffle(Object.keys(IP_CLASSES));
    return mk('ip','mc',{
      short:`Phân loại địa chỉ ${ip}`,
      prompt:`Địa chỉ <b class="mono">${esc(ip)}</b> thuộc loại nào sau đây?`,
      options:keys.map(k=>IP_CLASSES[k][0]),
      answer:keys.indexOf(kind),answerText:IP_CLASSES[kind][0],
      steps:[`Địa chỉ cần xét: <span class="mono">${esc(ip)}</span>.`,IP_CLASSES[kind][1]]
    });
  },
  dec2bin(){
    const oct=rInt(1,254),bits=oct.toString(2).padStart(8,'0');
    return mk('ip','bin',{
      short:`Nhị phân 8 bit của ${oct}`,
      prompt:`Chuyển số thập phân <b class="mono">${oct}</b> sang dạng nhị phân 8 bit.`,
      hint:'VD: 10101010',
      answer:bits,answerText:bits,
      steps:[
        `Ghi bảng giá trị 8 bit từ trái sang phải: 128, 64, 32, 16, 8, 4, 2, 1.`,
        `Chọn các bit sao cho tổng giá trị các bit 1 bằng ${oct}: ${octDecomp(bits)} = ${oct}.`,
        `Các bit còn lại đặt bằng 0 ⇒ <b class="mono">${bits}</b>.`
      ]
    });
  },
  bin2dec(){
    const oct=rInt(1,254),bits=oct.toString(2).padStart(8,'0');
    return mk('ip','num',{
      short:`Giá trị thập phân của ${bits}`,
      prompt:`Dãy nhị phân <b class="mono">${bits}</b> tương ứng với số thập phân nào (một octet của địa chỉ IP)?`,
      hint:'Chỉ nhập con số',
      answer:oct,answerText:String(oct),
      steps:[
        `Bảng giá trị 8 bit từ trái sang phải: 128, 64, 32, 16, 8, 4, 2, 1.`,
        `Cộng giá trị các vị trí có bit 1: ${octDecomp(bits)} = <b>${oct}</b>.`
      ]
    });
  },
  hostBits(){
    const p=randPrefix(),hb=32-p;
    return mk('ip','num',{
      short:`Số bit host của prefix /${p}`,
      prompt:`Địa chỉ IPv4 dài 32 bit. Với prefix <b>/${p}</b>, phần host chiếm bao nhiêu bit?`,
      hint:'Chỉ nhập con số',
      answer:hb,answerText:String(hb),
      steps:[
        `IPv4 dài 32 bit; prefix /${p} dùng ${p} bit cho phần mạng.`,
        `Số bit host = 32 − ${p} = <b>${hb}</b> bit (tương ứng 2<sup>${hb}</sup> − 2 = ${blockOf(p)-2} host dùng được).`
      ]
    });
  },
  netBits(){
    const p=randPrefix();
    return mk('ip','num',{
      short:`Số bit mạng của prefix /${p}`,
      prompt:`Địa chỉ IPv4 dài 32 bit. Với prefix <b>/${p}</b>, phần mạng (network) chiếm bao nhiêu bit?`,
      hint:'Chỉ nhập con số',
      answer:p,answerText:String(p),
      steps:[
        `Prefix length chính là số bit mạng được bật 1 trong subnet mask.`,
        `⇒ Phần mạng chiếm <b>${p}</b> bit, phần host chiếm ${32-p} bit (subnet mask ${intToIp(maskOf(p))}).`
      ]
    });
  }
};

const POOLS={
  subnet:()=>shuffle(Object.keys(G_SUBNET)).map(k=>G_SUBNET[k]),
  ip:()=>shuffle(Object.keys(G_IP)).map(k=>G_IP[k])
};

/* ---------------- Chủ đề 3: Kiến thức mạng (ngân hàng câu hỏi thật) ---------------- */
const BANK=[
  {q:'Thiết bị nào hoạt động chủ yếu ở tầng Mạng (tầng 3) của mô hình OSI?',ok:'Router',no:['Switch','Hub','Card mạng (NIC)'],ex:'Router định tuyến gói tin dựa trên địa chỉ IP — chức năng của tầng Mạng (tầng 3). Hub/Repeater thuộc tầng Vật lý, Switch/Bridge thuộc tầng Liên kết dữ liệu.'},
  {q:'Đơn vị dữ liệu (PDU) ở tầng Giao vận (Transport) khi dùng TCP được gọi là gì?',ok:'Segment',no:['Packet','Frame','Bit'],ex:'TCP tạo ra segment; tầng Mạng đóng gói thành packet, tầng Liên kết dữ liệu đóng gói thành frame, tầng Vật lý truyền dưới dạng bit.'},
  {q:'Giao thức nào phân giải địa chỉ IP thành địa chỉ MAC trong mạng LAN?',ok:'ARP',no:['DNS','DHCP','ICMP'],ex:'ARP (Address Resolution Protocol) hỏi “Ai có địa chỉ IP này?” và nhận lại địa chỉ MAC tương ứng để đóng khung Ethernet.'},
  {q:'Cổng mặc định của dịch vụ HTTPS là cổng nào?',ok:'443',no:['80','53','22'],ex:'HTTP dùng cổng 80, HTTPS (HTTP qua TLS) dùng cổng 443; 53 là DNS, 22 là SSH.'},
  {q:'Thứ tự đúng của quá trình bắt tay 3 bước (three-way handshake) của TCP là gì?',ok:'SYN → SYN-ACK → ACK',no:['SYN → ACK → SYN-ACK','ACK → SYN → SYN-ACK','SYN-ACK → SYN → ACK'],ex:'Máy khách gửi SYN, máy chủ trả lời SYN-ACK, máy khách gửi ACK xác nhận — sau đó kết nối TCP được thiết lập.'},
  {q:'Giao thức nào không có bắt tay, không đảm bảo truyền tin và có header chỉ 8 byte?',ok:'UDP',no:['TCP','ICMP','ARP'],ex:'UDP là giao thức phi kết nối, header cố định 8 byte (port nguồn, port đích, length, checksum), phù hợp cho ứng dụng cần nhanh và chấp nhận mất gói.'},
  {q:'Thứ tự 4 bước cấp phát địa chỉ IP của DHCP (DORA) là gì?',ok:'Discover → Offer → Request → Acknowledge',no:['Discover → Request → Offer → Acknowledge','Request → Offer → Discover → Acknowledge','Offer → Discover → Acknowledge → Request'],ex:'DORA: máy khách Discover, máy chủ Offer, máy khách Request, máy chủ Acknowledge — viết tắt của 4 thông điệp theo đúng thứ tự.'},
  {q:'Bản ghi DNS nào ánh xạ tên miền sang địa chỉ IPv4?',ok:'A',no:['AAAA','MX','CNAME'],ex:'Bản ghi A ánh xạ tới IPv4; AAAA ánh xạ tới IPv6; MX chỉ máy chủ thư; CNAME tạo tên bí danh.'},
  {q:'Một máy tính hiển thị địa chỉ 169.254.x.x. Điều này thường có nghĩa là gì?',ok:'Máy không xin được địa chỉ IP từ DHCP nên tự gán APIPA',no:['Máy đã nhận IP private từ router','Máy đang dùng địa chỉ loopback','Máy đã kết nối Internet thành công'],ex:'Dải 169.254.0.0/16 là APIPA: khi không liên lạc được với máy chủ DHCP, hệ điều hành tự gán địa chỉ trong dải này (và không ra được Internet).'},
  {q:'Cổng mặc định của dịch vụ SSH là cổng nào?',ok:'22',no:['21','23','25'],ex:'SSH dùng cổng 22; 21 là FTP, 23 là Telnet (không mã hóa), 25 là SMTP.'},
  {q:'Tầng nào trong mô hình OSI chịu trách nhiệm thêm địa chỉ IP nguồn và đích vào gói tin?',ok:'Tầng Mạng (Network)',no:['Tầng Giao vận (Transport)','Tầng Liên kết dữ liệu (Data Link)','Tầng Vật lý (Physical)'],ex:'Tầng Mạng (tầng 3) thêm header IP gồm địa chỉ nguồn, địa chỉ đích và thực hiện định tuyến; tầng Giao vận dùng số hiệu cổng, tầng Liên kết dữ liệu dùng địa chỉ MAC.'},
  {q:'Giao thức nào dùng để gửi thư điện tử từ máy khách tới máy chủ thư?',ok:'SMTP',no:['POP3','IMAP','SNMP'],ex:'SMTP dùng để gửi thư đi; POP3 và IMAP dùng để nhận thư; SNMP dùng để giám sát thiết bị mạng.'},
  {q:'Tiện ích nào cho biết đường đi từng chặng (hop) mà gói tin đi qua tới đích?',ok:'traceroute / tracert',no:['ping','ipconfig / ifconfig','nslookup'],ex:'traceroute (Linux/macOS) hay tracert (Windows) liệt kê các router trung gian trên đường đi; ping chỉ kiểm tra máy đích có phản hồi hay không.'},
  {q:'Mã trạng thái HTTP 404 có ý nghĩa gì?',ok:'Không tìm thấy tài nguyên được yêu cầu',no:['Yêu cầu thành công','Lỗi máy chủ nội bộ','Không có quyền truy cập'],ex:'404 Not Found: máy chủ không tìm thấy tài nguyên tương ứng với URL. 200 là thành công, 500 là lỗi máy chủ, 403 là bị từ chối truy cập.'},
  {q:'Khi bảng định tuyến có nhiều tuyến cùng khớp đích đến, router chọn tuyến theo nguyên tắc nào?',ok:'Longest prefix match — mạng đích có prefix dài nhất (cụ thể nhất)',no:['Tuyến có prefix ngắn nhất','Tuyến được khai báo đầu tiên','Chọn ngẫu nhiên'],ex:'Longest prefix match: route càng cụ thể (prefix càng dài) càng được ưu tiên. Ví dụ /32 thắng /24, /24 thắng default route 0.0.0.0/0.'},
  {q:'Địa chỉ IPv6 dài bao nhiêu bit?',ok:'128 bit',no:['32 bit','64 bit','48 bit'],ex:'IPv4 dài 32 bit (4 octet), IPv6 dài 128 bit (8 nhóm 16 bit viết dạng thập lục phân).'},
  {q:'Địa chỉ MAC (Ethernet) dài bao nhiêu bit?',ok:'48 bit',no:['32 bit','64 bit','128 bit'],ex:'MAC dài 48 bit, viết thành 12 chữ số thập lục phân; 24 bit đầu là OUI của nhà sản xuất, 24 bit sau là số thứ tự thiết bị.'},
  {q:'Mô hình TCP/IP (biến thể giảng dạy phổ biến) gồm mấy tầng?',ok:'4 tầng',no:['5 tầng','6 tầng','7 tầng'],ex:'TCP/IP gồm 4 tầng: Application, Transport, Internet, Network Access. Mô hình OSI tham chiếu có 7 tầng.'},
  {q:'Trường nào trong header TCP dùng để điều khiển luồng (flow control)?',ok:'Window size',no:['Checksum','Urgent pointer','TTL'],ex:'Window size cho bên gửi biết bên nhận còn bao nhiêu byte bộ đệm trống. Checksum kiểm tra lỗi; TTL thuộc header IP; urgent pointer đánh dấu dữ liệu khẩn.'},
  {q:'Cổng mặc định của dịch vụ DNS là cổng nào?',ok:'53',no:['80','443','67'],ex:'DNS dùng cổng 53 (chủ yếu UDP cho truy vấn ngắn, chuyển sang TCP cho dữ liệu lớn hoặc chuyển vùng).'},
  {q:'NAT/PAT cho phép nhiều máy trong mạng nội bộ dùng chung một địa chỉ IP public bằng cách nào?',ok:'Phân biệt các kết nối bằng số cổng nguồn khác nhau',no:['Mỗi máy dùng một địa chỉ MAC public riêng','Mã hóa toàn bộ gói tin','Chia đôi địa chỉ IP public cho từng máy'],ex:'PAT (NAT overload) thay địa chỉ IP nguồn private bằng IP public và gán cho mỗi phiên một cổng nguồn khác nhau, lưu bảng ánh xạ để chuyển phản hồi về đúng máy.'},
  {q:'Địa chỉ broadcast của một mạng IPv4 có đặc điểm gì?',ok:'Toàn bộ bit phần host bằng 1',no:['Toàn bộ bit phần host bằng 0','Bit phần mạng bằng 0','Luôn bắt đầu bằng 127'],ex:'Broadcast = giữ nguyên phần mạng, đặt tất cả bit host = 1. Phần host toàn 0 là địa chỉ mạng.'},
  {q:'Giao thức ICMP thường được sử dụng bởi tiện ích nào sau đây?',ok:'ping',no:['nslookup','telnet','ftp'],ex:'ping gửi ICMP Echo Request và nhận Echo Reply để kiểm tra kết nối và độ trễ.'},
  {q:'Địa chỉ nào sau đây là địa chỉ loopback?',ok:'127.0.0.1',no:['192.168.1.1','10.0.0.1','169.254.1.1'],ex:'Toàn bộ 127.0.0.0/8 là loopback; 127.0.0.1 là địa chỉ localhost quen thuộc. 192.168/10 là private, 169.254 là APIPA.'},
  {q:'Từ mạng 192.168.1.0/24, có thể chia thành bao nhiêu subnet /26?',ok:'4',no:['2','8','16'],ex:'Mượn thêm 26 − 24 = 2 bit ⇒ 2² = 4 subnet /26, mỗi subnet 64 địa chỉ (62 host).'},
  {q:'Thiết bị nào chỉ khuếch đại tín hiệu ở tầng Vật lý (tầng 1) và không đọc địa chỉ MAC?',ok:'Hub',no:['Switch','Router','Bridge'],ex:'Hub là bộ lặp đa cổng ở tầng 1: nhận tín hiệu cổng nào thì phát lại ra tất cả cổng khác, không học địa chỉ MAC nên dễ xung đột.'}
];
function bankItem(b){
  const all=shuffle([{t:b.ok,ok:true},...b.no.map(t=>({t,ok:false}))]);
  return mk('network','mc',{
    short:b.q,
    prompt:esc(b.q),
    options:all.map(o=>o.t),
    answer:all.findIndex(o=>o.ok),answerText:b.ok,
    steps:[b.ex]
  });
}

/* ---------------- TOPICS & tạo đề ---------------- */
XQ.TOPICS={
  subnet:{label:'Subnet & CIDR',icon:'calc',badge:'badge-blue',desc:'Địa chỉ mạng, broadcast, subnet mask, dải host khả dụng, subnet kế tiếp, prefix length…'},
  ip:{label:'Địa chỉ IP',icon:'network',badge:'badge-violet',desc:'Phân loại private/public/loopback/APIPA, chuyển đổi nhị phân, bit mạng – bit host…'},
  network:{label:'Kiến thức mạng',icon:'book',badge:'badge-cyan',desc:'Mô hình OSI/TCP-IP, giao thức, cổng dịch vụ, TCP/UDP, DNS, DHCP, ARP…'}
};
const TYPE_HINT={ip:'Nhập địa chỉ IP',num:'Nhập số',bin:'Nhập dãy nhị phân 8 bit',mc:'Chọn 1 đáp án'};

function pickItems(topic,n){
  if(topic==='network')return shuffle(BANK).slice(0,Math.min(n,BANK.length)).map(bankItem);
  const pool=POOLS[topic]();
  const out=[];
  for(let i=0;i<n;i++)out.push(pool[i%pool.length]());
  return out;
}
XQ.makeRound=function(topic,n,userId){
  n=Math.max(1,Math.min(20,n||5));
  let items;
  if(topic==='mixed'){
    const ns=Math.max(1,Math.ceil(n/3));
    const ni=Math.max(1,Math.ceil(n/3));
    items=shuffle([
      ...pickItems('subnet',ns),
      ...pickItems('ip',ni),
      ...pickItems('network',n)
    ]).slice(0,n);
  }else{
    if(!XQ.TOPICS[topic])topic='subnet';
    if(topic==='network')n=Math.min(n,BANK.length);
    items=pickItems(topic,n);
  }
  return {userId,topic,items,idx:0,results:items.map(()=>null),checked:false,startedAt:Date.now(),finishedAt:null};
};

/* ---------------- Lưu & thống kê (ustate[uid].exercises) ---------------- */
XQ.stats=function(userId){
  const u=ustate(userId).exercises||{};
  const h=Array.isArray(u.history)?u.history.slice().sort((a,b)=>b.ts-a.ts):[];
  const total=h.reduce((a,x)=>a+(x.total||0),0),correct=h.reduce((a,x)=>a+(x.correct||0),0),dur=h.reduce((a,x)=>a+(x.durSec||0),0);
  const pct=total?Math.round(correct/total*100):null;
  return {history:h,rounds:h.length,total,correct,dur,pct,avg10:pct==null?null:Math.round(pct)/10,topics:(u.topics&&typeof u.topics==='object')?u.topics:{}};
};
XQ.save=function(userId,round){
  const total=round.items.length,correct=round.results.filter(r=>r&&r.ok).length;
  const durSec=Math.max(1,Math.round((round.finishedAt-round.startedAt)/1000));
  const rec={id:uid(),ts:round.finishedAt,topic:round.topic,total,correct,durSec};
  setU(userId,u=>{
    u.exercises=u.exercises&&typeof u.exercises==='object'?u.exercises:{};
    const ex=u.exercises;
    ex.history=Array.isArray(ex.history)?ex.history:[];
    ex.topics=ex.topics&&typeof ex.topics==='object'?ex.topics:{};
    ex.history.push(rec);
    if(ex.history.length>50)ex.history=ex.history.slice(ex.history.length-50);
    round.items.forEach((it,i)=>{
      const t=ex.topics[it.topic]||(ex.topics[it.topic]={done:0,correct:0});
      t.done++;if(round.results[i]&&round.results[i].ok)t.correct++;
    });
  });
  return rec;
};

/* ---------------- Chấm & hiển thị ---------------- */
function parseAnswer(it,raw){
  const v=String(raw??'').trim();
  if(it.type==='mc'){
    if(v==='')return {err:'Hãy chọn một đáp án.'};
    const i=+v;if(!(i>=0&&i<it.options.length))return {err:'Hãy chọn một đáp án.'};
    return {ok:i===it.answer,display:it.options[i]};
  }
  if(it.type==='ip'){
    const s=v.replace(/\s+/g,'');
    if(!s)return {err:'Hãy nhập địa chỉ IP.'};
    if(!validIp(s))return {err:'Địa chỉ IP không hợp lệ. Định dạng đúng là a.b.c.d với mỗi nhóm từ 0 đến 255 (ví dụ 192.168.1.0).'};
    const n=ipToInt(s);return {ok:n===it.answer,display:intToIp(n)};
  }
  if(it.type==='num'){
    if(!v)return {err:'Hãy nhập một con số.'};
    if(!/^\d+$/.test(v))return {err:'Đáp án phải là số nguyên không âm.'};
    return {ok:+v===it.answer,display:String(+v)};
  }
  if(it.type==='bin'){
    const s=v.replace(/\s+/g,'');
    if(!s)return {err:'Hãy nhập dãy 8 bit.'};
    if(!/^[01]{8}$/.test(s))return {err:'Đáp án phải gồm đúng 8 ký tự 0 hoặc 1 (ví dụ 11000000).'};
    return {ok:s===it.answer,display:s};
  }
  return {err:'Đáp án không hợp lệ.'};
}
const explainHtml=it=>it.steps.length===1?`<p>${it.steps[0]}</p>`:`<ol class="bx-steps">${it.steps.map(s=>`<li>${s}</li>`).join('')}</ol>`;

function homeHtml(s,st){
  const cards=Object.entries(XQ.TOPICS).map(([k,t])=>{
    const ts=st.topics[k]||{done:0,correct:0};
    const pct=ts.done?Math.round(ts.correct/ts.done*100):0;
    return `<div class="card bx-topic">
      <div class="flex" style="gap:12px;align-items:flex-start"><div class="stat-ico" style="background:var(--blue-bg);color:var(--primary)">${icon(t.icon)}</div><div class="grow"><h3 style="font-size:15px">${esc(t.label)}</h3><p class="small text-muted" style="margin-top:4px">${esc(t.desc)}</p></div></div>
      <div class="mini-progress" style="margin-top:14px"><div style="width:${pct}%"></div></div>
      <p class="small text-muted" style="margin-top:8px">${ts.done?`Đã làm <b>${ts.done}</b> câu · đúng <b>${ts.correct}</b> (${pct}%)`:'Chưa luyện tập'}</p>
      <div class="flex" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" data-xq-topic="${k}" data-xq-n="5">${icon('play')} Luyện 5 câu</button><button class="btn btn-ghost btn-sm" data-xq-topic="${k}" data-xq-n="10">10 câu</button></div>
    </div>`;
  }).join('');
  const rows=st.history.slice(0,12).map(h=>{
    const T=XQ.TOPICS[h.topic];
    const label=h.topic==='mixed'?'Tổng hợp':(T?T.label:h.topic);
    const pct=h.total?Math.round(h.correct/h.total*100):0;
    const sc=(pct/10).toFixed(1);
    return `<tr><td class="small">${fmtDateTime(h.ts)}</td><td><span class="badge ${T?T.badge:'badge-violet'}">${esc(label)}</span></td><td><b>${h.correct}/${h.total}</b> <span class="small text-muted">(${pct}%)</span></td><td><span class="badge ${sc>=8?'badge-green':sc>=5?'badge-blue':'badge-red'}">${sc}/10</span></td><td class="small text-muted">${esc(fmtTime(h.durSec))}</td></tr>`;
  }).join('');
  return `<div class="page-head"><div><h2>Bài tập tính toán mạng</h2><p>Luyện subnetting, địa chỉ IP/CIDR và kiến thức mạng máy tính. Mỗi câu được chấm ngay kèm lời giải từng bước, có lưu lịch sử luyện tập.</p></div><div class="head-actions"><button class="btn btn-primary" id="xq-mix">${icon('zap')} Đề tổng hợp 10 câu</button></div></div>
  <div class="grid grid-4 mb">
    <div class="card stat-card"><div class="stat-ico" style="background:var(--blue-bg);color:var(--primary)">${icon('edit')}</div><div><div class="stat-val">${st.rounds}</div><div class="small text-muted">Lượt đã luyện</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--green-bg);color:var(--green)">${icon('check')}</div><div><div class="stat-val">${st.pct==null?'—':st.pct+'%'}</div><div class="small text-muted">Tỉ lệ đúng (${st.correct}/${st.total} câu)</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--amber-bg);color:var(--amber)">${icon('award')}</div><div><div class="stat-val">${st.avg10==null?'—':st.avg10.toFixed(1)+'/10'}</div><div class="small text-muted">Điểm trung bình</div></div></div>
    <div class="card stat-card"><div class="stat-ico" style="background:var(--violet-bg);color:var(--violet)">${icon('clock')}</div><div><div class="stat-val">${st.rounds?esc(fmtTime(st.dur)):'—'}</div><div class="small text-muted">Thời gian luyện tập</div></div></div>
  </div>
  <h3 class="bx-h">Chọn chủ đề</h3>
  <div class="grid grid-3 mb">${cards}</div>
  <div class="card" style="padding:0;overflow:hidden">
    <div class="card-title" style="padding:16px 18px 12px;margin:0">${icon('clock')} Lịch sử luyện tập</div>
    ${st.history.length?`<div class="table-wrap" style="border:none;border-radius:0"><table><thead><tr><th>Thời gian</th><th>Chủ đề</th><th>Kết quả</th><th>Điểm</th><th>Thời lượng</th></tr></thead><tbody>${rows}</tbody></table></div>`
      :`<div style="padding:0 18px 10px">${emptyHtml('Chưa có lượt luyện tập nào','Chọn một chủ đề phía trên hoặc làm đề tổng hợp 10 câu để bắt đầu.')}</div>`}
    <p class="small text-muted" style="padding:0 18px 14px;margin:0">Lịch sử được lưu theo tài khoản trong dữ liệu demo của trình duyệt này.</p>
  </div>`;
}

function roundHtml(cur){
  const it=cur.items[cur.idx],res=cur.results[cur.idx],checked=!!res;
  const total=cur.items.length,answered=cur.results.filter(Boolean).length,correct=cur.results.filter(r=>r&&r.ok).length;
  const label=cur.topic==='mixed'?'Đề tổng hợp':XQ.TOPICS[cur.topic].label;
  const last=cur.idx===total-1;
  const T=XQ.TOPICS[it.topic]||{label:'Khác',badge:'badge-gray'};
  let field;
  if(it.type==='mc'){
    field=`<div class="bx-opts" role="radiogroup" aria-label="Chọn đáp án">${it.options.map((o,i)=>`<label class="q-opt"><input type="radio" name="xq-opt" value="${i}" ${res&&String(res.given)===String(i)?'checked':''} ${checked?'disabled':''}><span>${esc(o)}</span></label>`).join('')}</div>`;
  }else{
    field=`<input id="xq-ans" class="bx-input ${it.type==='ip'||it.type==='bin'?'mono':''}" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="${esc(it.hint||'')}" aria-label="Đáp án của bạn" value="${res?esc(res.display):''}" ${checked?'disabled':''}>`;
  }
  return `<div class="page-head"><div><h2>Bài tập tính toán mạng</h2><p>${esc(label)} · Câu ${cur.idx+1}/${total}${answered?` · Đúng ${correct}/${answered}`:''}</p></div></div>
  <div class="card bx-card">
    <div class="flex bx-top"><span class="badge ${T.badge}">${esc(T.label)}</span><span class="small text-muted">${esc(label)} · Câu <b>${cur.idx+1}</b>/${total}${answered?` · Đúng ${correct}/${answered}`:''}</span></div>
    <div class="progress bx-prog"><div style="width:${Math.round((cur.idx+(checked?1:0))/total*100)}%"></div></div>
    <div class="bx-type">${TYPE_HINT[it.type]||'Trả lời'}</div>
    <div class="bx-prompt">${it.prompt}</div>
    <form id="xq-form" novalidate>
      ${field}
      <div id="xq-err" class="bx-err" role="alert" style="display:none"></div>
      ${checked?`<div class="bx-fb ${res.ok?'ok':'bad'}" role="status">
          <span class="bx-fb-ic">${icon(res.ok?'check':'x')}</span>
          <div><b>${res.ok?'Chính xác!':'Chưa đúng.'}</b> ${res.ok?'':`Đáp án đúng là <b class="mono">${esc(it.answerText)}</b>.`}</div>
        </div>
        <div class="bx-explain"><h5>${icon('book')} Giải thích</h5>${explainHtml(it)}</div>
        <div class="flex bx-foot"><button type="submit" class="btn btn-primary" id="xq-next">${last?'Xem kết quả':'Câu tiếp theo'} ${icon('arrowR')}</button></div>`
      :`<div class="flex bx-foot"><button type="submit" class="btn btn-primary" id="xq-check">${icon('check')} Kiểm tra đáp án</button><span class="small text-muted">Nhấn Enter để kiểm tra</span></div>`}
    </form>
  </div>
  <div class="flex bx-round-ops"><button type="button" class="btn btn-ghost btn-sm" id="xq-exit">${icon('arrowL')} Thoát lượt luyện tập</button><span class="small text-muted">Kết quả chỉ được lưu vào lịch sử khi bạn hoàn thành đủ ${total} câu.</span></div>`;
}

function summaryHtml(s,cur){
  const total=cur.items.length;
  const correct=cur.results.filter(r=>r&&r.ok).length;
  const pct=total?Math.round(correct/total*100):0;
  const score=(pct/10).toFixed(1);
  const dur=fmtTime(Math.max(1,Math.round((cur.finishedAt-cur.startedAt)/1000)));
  const label=cur.topic==='mixed'?'Đề tổng hợp':(XQ.TOPICS[cur.topic]||{label:cur.topic}).label;
  const msg=pct===100?'Tuyệt đối! Bạn đã làm đúng tất cả các câu.':pct>=80?'Rất tốt! Chỉ còn vài câu cần xem lại lời giải.':pct>=50?'Khá ổn — đọc kỹ lời giải các câu sai để chắc kiến thức hơn nhé.':'Đừng nản — xem lại lời giải từng bước rồi luyện lại nhé.';
  const rev=cur.items.map((it,i)=>{
    const r=cur.results[i]||{};
    return `<details class="bx-rev" ${r.ok?'':'open'}><summary><span class="badge ${r.ok?'badge-green':'badge-red'}">${r.ok?'Đúng':'Sai'}</span><span>${esc(it.short||'Câu '+(i+1))}</span></summary>
      <div class="bx-rev-body">
        <p class="small"><b>Bạn trả lời:</b> <b class="mono">${esc(r.display??'—')}</b>${r.ok?'':` · <b>Đáp án đúng:</b> <b class="mono">${esc(it.answerText)}</b>`}</p>
        <p class="small" style="margin-top:6px"><b>Câu hỏi:</b> ${it.prompt}</p>
        <div class="bx-explain"><h5>${icon('book')} Giải thích</h5>${explainHtml(it)}</div>
      </div></details>`;
  }).join('');
  return `<div class="page-head"><div><h2>Bài tập tính toán mạng</h2><p>Kết quả lượt luyện tập · ${esc(label)}</p></div></div>
  <div class="score-hero">
    <div class="small text-muted">Kết quả lượt luyện tập · ${esc(label)}</div>
    <div class="score">${score}/10</div>
    <p><b>${esc(msg)}</b></p>
    <div class="bx-sum-stats"><span class="badge badge-green">Đúng ${correct}/${total}</span><span class="badge badge-blue">Tỉ lệ ${pct}%</span><span class="badge badge-gray">${icon('clock')} ${esc(dur)}</span></div>
  </div>
  <div class="card mb">
    <div class="card-title">${icon('quiz')} Xem lại bài làm</div>
    <div class="bx-review">${rev}</div>
  </div>
  <div class="bx-sum-actions">
    <button class="btn btn-primary" id="xq-again">${icon('refresh')} Làm lại ${cur.topic==='mixed'?'đề tổng hợp':'chủ đề này'}</button>
    ${cur.topic==='mixed'?'':`<button class="btn btn-soft" id="xq-mix2">${icon('zap')} Đề tổng hợp 10 câu</button>`}
    <button class="btn btn-ghost" id="xq-home2">${icon('arrowL')} Về trang bài tập</button>
  </div>`;
}

/* ---------------- Tương tác ---------------- */
function paint(scrollTop){
  const v=$('#view');if(!v||!XQ.cur)return;
  v.innerHTML=roundHtml(XQ.cur);
  bindRound();
  if(scrollTop)window.scrollTo({top:0,behavior:'smooth'});
}
function checkQ(){
  const cur=XQ.cur;if(!cur||cur.checked)return;
  const it=cur.items[cur.idx];
  let raw='';
  if(it.type==='mc'){const c=document.querySelector('input[name="xq-opt"]:checked');raw=c?c.value:''}
  else{const el=$('#xq-ans');raw=el?el.value:''}
  const r=parseAnswer(it,raw);
  if(r.err){
    const e=$('#xq-err');if(e){e.textContent=r.err;e.style.display='block'}
    const el=$('#xq-ans');if(el){el.classList.add('invalid');try{el.focus({preventScroll:true})}catch(_){el.focus()}}
    return;
  }
  cur.results[cur.idx]={given:raw,display:r.display,ok:r.ok};
  cur.checked=true;
  paint(false);
}
function nextQ(){
  const cur=XQ.cur;if(!cur||!cur.checked)return;
  if(cur.idx<cur.items.length-1){cur.idx++;cur.checked=false;paint(true);return}
  cur.finishedAt=Date.now();
  const s=sess();if(s)XQ.save(s.id,cur);
  const pct=cur.items.length?Math.round(cur.results.filter(r=>r&&r.ok).length/cur.items.length*100):0;
  if(pct>=80){try{if(typeof confetti==='function')confetti()}catch(e){}}
  render();
}
function start(topic,n){
  const s=sess();if(!s)return;
  XQ.cur=XQ.makeRound(topic,n,s.id);
  render();
}
function bindRound(){
  const cur=XQ.cur;if(!cur)return;
  const ex=$('#xq-exit');
  if(ex)ex.onclick=()=>openConfirm('Thoát lượt luyện tập?','Kết quả của lượt này sẽ không được lưu vào lịch sử.',()=>{XQ.cur=null;render()},'Thoát');
  const f=$('#xq-form');
  if(f)f.onsubmit=e=>{e.preventDefault();if(XQ.cur&&XQ.cur.checked)nextQ();else checkQ()};
  if(!cur.checked){const el=$('#xq-ans');if(el){try{el.focus({preventScroll:true})}catch(_){}}}
}
function bindHome(){
  $$('[data-xq-topic]').forEach(b=>b.onclick=()=>start(b.dataset.xqTopic,+b.dataset.xqN));
  const mx=$('#xq-mix');if(mx)mx.onclick=()=>start('mixed',10);
}
function bindSummary(){
  const cur=XQ.cur;if(!cur)return;
  const again=$('#xq-again');if(again)again.onclick=()=>start(cur.topic,cur.items.length);
  const mx=$('#xq-mix2');if(mx)mx.onclick=()=>start('mixed',10);
  const hm=$('#xq-home2');if(hm)hm.onclick=()=>{XQ.cur=null;render()};
}

/* ---------------- Đăng ký route & view ---------------- */
VIEWS.exercises=async(_,s)=>{
  let cur=XQ.cur;
  if(cur&&cur.userId!==s.id){cur=XQ.cur=null}
  if(!cur)return homeHtml(s,XQ.stats(s.id));
  if(cur.finishedAt)return summaryHtml(s,cur);
  return roundHtml(cur);
};
BINDS.exercises=async(_,s)=>{
  const cur=XQ.cur;
  if(!cur){bindHome();return}
  if(cur.finishedAt){bindSummary();return}
  bindRound();
};
ROUTES.exercises={roles:['student'],label:'Bài tập tính toán',icon:'calc',title:'Bài tập tính toán mạng máy tính'};
(function(){
  const keys=Object.keys(ROUTES);
  const move=(k,after)=>{const i=keys.indexOf(k);if(i>=0)keys.splice(i,1);const a=keys.indexOf(after);keys.splice(a+1,0,k)};
  if(keys.includes('subnet'))move('exercises','subnet');
  const copy={...ROUTES};keys.forEach(k=>delete ROUTES[k]);keys.forEach(k=>{ROUTES[k]=copy[k]});
})();
window.addEventListener('hashchange',()=>{if(XQ.cur&&parseHash().name!=='exercises')XQ.cur=null});
})();
