'use strict';
/* NetWiz — Kịch bản mô phỏng dựng sẵn trong trang Mô phỏng gói tin (#/sim).
   Bốn tình huống kinh điển chạy từng bước trên sơ đồ SVG cố định:
   DNS, DHCP (DORA), mất gói & TCP truyền lại, sai subnet/không có gateway.
   Thẻ tự gắn sau .sim-layout bằng MutationObserver (như lab-sim), không sửa
   sim 2D/3D cũ và không đụng thẻ mạng tự dựng; rời trang là gỡ thẻ + hủy
   vòng rAF, quay lại chỉ có đúng một thẻ.

   Hợp đồng trình chiếu với viewer-tools.js (đọc code thật): thẻ mang
   data-nw-presentable="lab-sim" + nút [data-nw-step="prev|next|play"] nên
   phím →/Space/←/P trong trình chiếu bấm đúng nút thật của thẻ này, và
   gợi ý phím của viewer-tools nói đúng việc phím làm. Nút Toàn màn hình /
   Trình chiếu của thẻ gọi thẳng NWVT.toggleFull / NWVT.present (Fullscreen
   API thật + dự phòng mở rộng trong trang của viewer-tools) và mang
   data-nwvt="full|present" để viewer-tools tự đồng bộ nhãn khi Esc/thoát.
   Class thẻ là .nw-sc-card (không phải .nw-ls-card) để không chạm guard
   "đã có thẻ lab-sim" của lab-sim.js; bố cục khi trình chiếu nằm trong
   css/sim-scenarios.css. */
(function(){
  const escH=s=>typeof esc==='function'?esc(String(s==null?'':s))
    :String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const reduced=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const routeName=()=>String(location.hash||'').replace(/^#\/?/,'').split(/[./?]/)[0];

  /* ================= Nội dung 4 kịch bản =================
     IP nhất quán xuyên suốt: mạng nội bộ 192.168.1.0/24, gateway
     192.168.1.1, DNS công cộng 203.0.113.53, web www.netwiz.edu.vn =
     203.0.113.25 (dải TEST-NET-3 dành cho tài liệu/ví dụ).
     Mỗi bước: badge, title, body (HTML), meta, focus (thiết bị sáng),
     hot (dây sáng [a,b,kind]), packets (path = dãy thiết bị gói đi qua,
     kind = màu, stopAt<1 = gói dừng/mất giữa đường), notes (chú thích
     trên sơ đồ, at = mốc 0..1 của animation bước mới hiện). */
  const SCENARIOS=[
  {
    id:'dns',tab:'1 · DNS: tên miền → IP',
    sub:'PC chưa biết địa chỉ IP của www.netwiz.edu.vn nên phải hỏi DNS server trước, rồi mới kết nối tới Web server bằng IP nhận được.',
    zones:[{x:24,y:56,w:520,h:348,label:'Mạng nội bộ 192.168.1.0/24'},
           {x:566,y:56,w:310,h:348,label:'Internet'}],
    nodes:[
      {id:'pc',type:'pc',name:'PC của bạn',x:112,y:230,lines:['192.168.1.10/24','Gateway 192.168.1.1']},
      {id:'sw',type:'switch',name:'Switch',x:292,y:230,lines:['tầng 2 · theo MAC']},
      {id:'r',type:'router',name:'Router',x:466,y:230,lines:['LAN 192.168.1.1','WAN 203.0.113.1']},
      {id:'inet',type:'internet',name:'Internet',x:640,y:230,lines:['nhiều router ISP']},
      {id:'dns',type:'server',name:'DNS Server',x:792,y:128,lines:['203.0.113.53','cổng UDP 53']},
      {id:'web',type:'server',name:'Web Server',x:792,y:336,lines:['www.netwiz.edu.vn','203.0.113.25 · cổng 443']}
    ],
    links:[['pc','sw'],['sw','r'],['r','inet'],['inet','dns'],['inet','web']],
    result:{kind:'ok',html:'<b>Hoàn thành:</b> PC hỏi DNS một lần để đổi <b>www.netwiz.edu.vn → 203.0.113.25</b>, lưu vào cache 300 giây, rồi kết nối Web server bằng IP đó. DNS là “danh bạ” của Internet — máy tính luôn liên lạc bằng IP, tên miền chỉ để con người dễ nhớ.'},
    steps:[
      {badge:'Bắt đầu · chưa biết IP',kind:'req',focus:['pc'],
       title:'Gõ tên miền, nhưng PC chỉ gửi được tới địa chỉ IP',
       body:'Bạn gõ <b>www.netwiz.edu.vn</b> vào trình duyệt. PC kiểm tra <b>DNS cache</b> (bộ nhớ đệm tên miền) của mình trước — lần đầu vào trang nên cache trống, PC <b>chưa biết IP</b> của Web server và chưa gửi được gói nào tới đó. Việc đầu tiên phải làm: hỏi <b>DNS server</b> (Domain Name System — hệ thống phân giải tên miền) đã được cấu hình sẵn là <b>203.0.113.53</b>.',
       meta:'Tên cần phân giải: <b>www.netwiz.edu.vn</b> · DNS server đã cấu hình: <b>203.0.113.53</b> · Cache: trống',
       packets:[{path:['pc'],label:'www.netwiz.edu.vn = ?',kind:'req'}]},
      {badge:'Truy vấn DNS (DNS Query)',kind:'req',focus:['pc','dns'],
       hot:[['pc','sw','req'],['sw','r','req'],['r','inet','req'],['inet','dns','req']],
       title:'PC gửi truy vấn DNS: “www.netwiz.edu.vn có IP là gì?”',
       body:'PC gửi một <b>truy vấn DNS (DNS query)</b> bằng <b>UDP cổng 53</b> — nhẹ và nhanh vì chỉ hỏi một câu ngắn. Vì DNS server nằm ngoài mạng nội bộ, gói đi qua Switch tới <b>gateway 192.168.1.1</b> (Router), rồi được định tuyến qua Internet tới 203.0.113.53. Nội dung câu hỏi: bản ghi <b>A</b> (địa chỉ IPv4) của www.netwiz.edu.vn.',
       meta:'UDP · 192.168.1.10:53124 → 203.0.113.53:53 · Query: www.netwiz.edu.vn, type A',
       packets:[{path:['pc','sw','r','inet','dns'],label:'DNS Query: www.netwiz.edu.vn A?',kind:'req'}]},
      {badge:'Đáp DNS (DNS Response)',kind:'rep',focus:['dns','pc'],
       hot:[['inet','dns','rep'],['r','inet','rep'],['sw','r','rep'],['pc','sw','rep']],
       title:'DNS server trả lời: www.netwiz.edu.vn = 203.0.113.25',
       body:'DNS server tra cứu và gửi <b>đáp DNS (DNS response)</b> ngược lại: bản ghi A của www.netwiz.edu.vn là <b>203.0.113.25</b>, kèm <b>TTL 300 giây</b> — thời gian PC được phép nhớ kết quả này. Đây mới là bước “hỏi đường”, chưa có nội dung trang web nào được tải.',
       meta:'UDP · 203.0.113.53:53 → 192.168.1.10:53124 · Answer: www.netwiz.edu.vn A 203.0.113.25, TTL 300',
       packets:[{path:['dns','inet','r','sw','pc'],label:'DNS Response: 203.0.113.25',kind:'rep'}]},
      {badge:'Lưu cache',kind:'rep',focus:['pc'],
       title:'PC lưu kết quả vào DNS cache trong 300 giây',
       body:'PC ghi vào cache: <b>www.netwiz.edu.vn → 203.0.113.25</b> (hết hạn sau 300 giây). Trong thời gian đó, mở lại trang sẽ <b>không cần hỏi DNS nữa</b> — nhanh hơn và giảm tải cho DNS server. Hết TTL, PC mới hỏi lại để tránh dùng IP cũ khi máy chủ đổi địa chỉ.',
       meta:'DNS cache: www.netwiz.edu.vn → 203.0.113.25 · còn hiệu lực 300 giây',
       packets:[{path:['pc'],label:'Cache: 203.0.113.25 (TTL 300s)',kind:'rep'}],
       notes:[{x:112,y:128,text:'DNS cache ✓',kind:'ok',at:0}]},
      {badge:'Kết nối tới Web server',kind:'req',focus:['pc','web'],
       hot:[['pc','sw','req'],['sw','r','req'],['r','inet','req'],['inet','web','req']],
       title:'Giờ PC kết nối thẳng tới Web server bằng IP 203.0.113.25',
       body:'Đã có IP, PC mở kết nối <b>TCP tới 203.0.113.25 cổng 443</b> (HTTPS). Gói vẫn đi qua Switch → gateway Router → Internet, nhưng lần này đích là Web server chứ không phải DNS server. Tên miền không xuất hiện trong địa chỉ IP của gói — nó chỉ nằm trong yêu cầu HTTP/TLS bên trong.',
       meta:'TCP · 192.168.1.10 → 203.0.113.25:443 · mở kết nối HTTPS',
       packets:[{path:['pc','sw','r','inet','web'],label:'TCP → 203.0.113.25:443',kind:'req'}]},
      {badge:'Yêu cầu trang (HTTP Request)',kind:'req',focus:['web'],
       hot:[['pc','sw','req'],['sw','r','req'],['r','inet','req'],['inet','web','req']],
       title:'Kết nối xong, PC gửi yêu cầu tải trang',
       body:'Web server chấp nhận kết nối, PC gửi <b>yêu cầu HTTP</b> “GET /” kèm tên miền www.netwiz.edu.vn (để máy chủ biết bạn muốn trang nào nếu nó chứa nhiều website). Mọi gói đều mang IP đích 203.0.113.25 mà DNS vừa cho.',
       meta:'HTTPS · GET / · Host: www.netwiz.edu.vn · đích 203.0.113.25:443',
       packets:[{path:['pc','sw','r','inet','web'],label:'GET / (Host: www.netwiz.edu.vn)',kind:'req'}]},
      {badge:'Nhận trang web',kind:'rep',focus:['pc','web'],
       hot:[['inet','web','rep'],['r','inet','rep'],['sw','r','rep'],['pc','sw','rep']],
       title:'Web server gửi nội dung về, trình duyệt hiển thị trang',
       body:'Web server trả nội dung trang (HTML, CSS, hình ảnh…) về PC, trình duyệt dựng thành trang bạn thấy. Toàn bộ quá trình gồm hai chặng rõ rệt: <b>hỏi DNS để biết IP</b> rồi <b>kết nối bằng IP đó</b>. Lần vào sau, nếu cache còn hạn, chặng hỏi DNS được bỏ qua.',
       meta:'203.0.113.25:443 → 192.168.1.10 · nội dung trang web',
       packets:[{path:['web','inet','r','sw','pc'],label:'Nội dung trang web',kind:'rep'}]}
    ]
  },
  {
    id:'dhcp',tab:'2 · DHCP: xin IP tự động (DORA)',
    sub:'PC mới cắm vào mạng chưa có địa chỉ IP. Nó xin cấu hình từ DHCP server qua 4 bước Discover → Offer → Request → Ack (gọi tắt là DORA).',
    zones:[{x:24,y:56,w:852,h:348,label:'Mạng nội bộ 192.168.1.0/24'}],
    nodes:[
      {id:'pc',type:'pc',name:'PC mới',x:130,y:230,lines:['chưa có IP','0.0.0.0']},
      {id:'sw',type:'switch',name:'Switch',x:400,y:230,lines:['tầng 2 · theo MAC']},
      {id:'dhcp',type:'server',name:'DHCP Server',x:680,y:128,lines:['192.168.1.5','cổng UDP 67']},
      {id:'r',type:'router',name:'Router (Gateway)',x:680,y:336,lines:['192.168.1.1']}
    ],
    links:[['pc','sw'],['sw','dhcp'],['sw','r']],
    result:{kind:'ok',html:'<b>Hoàn thành:</b> PC nhận cấu hình đầy đủ từ DHCP — <b>IP 192.168.1.110/24, gateway 192.168.1.1, DNS 203.0.113.53</b>, thuê 24 giờ. Nhờ vậy bạn cắm máy vào mạng là dùng được ngay, không phải tự đặt IP bằng tay.'},
    steps:[
      {badge:'Bắt đầu · chưa có IP',kind:'req',focus:['pc'],
       title:'PC mới khởi động: chưa có IP, chưa biết gateway/DNS',
       body:'PC vừa cắm dây, card mạng chưa được cấu hình gì: địa chỉ hiện tại là <b>0.0.0.0</b>. Nó không biết IP của mình, không biết gateway để ra Internet, cũng không biết DNS server để hỏi tên miền. Thay vì đặt tay, PC sẽ xin tất cả từ <b>DHCP server</b> (Dynamic Host Configuration Protocol) trong mạng.',
       meta:'Cấu hình hiện tại: IP 0.0.0.0 · mask — · gateway — · DNS —',
       packets:[{path:['pc'],label:'Chưa có IP!',kind:'err'}]},
      {badge:'D · Discover (broadcast)',kind:'bcast',focus:['pc','sw','dhcp'],
       hot:[['pc','sw','bcast'],['sw','dhcp','bcast'],['sw','r','bcast']],
       title:'Discover: PC hét lên cả mạng “ai cấp IP cho tôi?”',
       body:'PC chưa biết DHCP server ở đâu nên gửi <b>DHCP Discover</b> dạng <b>broadcast</b> (phát cho mọi máy): nguồn 0.0.0.0:68, đích <b>255.255.255.255:67</b>. Switch nhận và phát bản sao ra <b>mọi cổng</b> — cả DHCP server lẫn Router đều nghe thấy. Broadcast chỉ lan trong mạng nội bộ, Router không chuyển nó sang mạng khác (trừ khi cấu hình DHCP relay).',
       meta:'UDP broadcast · 0.0.0.0:68 → 255.255.255.255:67 · DHCP Discover',
       packets:[{path:['pc','sw'],label:'Discover (broadcast)',kind:'bcast'},
                {path:['sw','dhcp'],label:'Discover',kind:'bcast',delay:0.45},
                {path:['sw','r'],label:'Discover',kind:'bcast',delay:0.45}]},
      {badge:'O · Offer (đề nghị)',kind:'rep',focus:['dhcp','pc'],
       hot:[['sw','dhcp','rep'],['pc','sw','rep']],
       title:'Offer: DHCP server đề nghị IP 192.168.1.110',
       body:'DHCP server 192.168.1.5 chọn một IP còn trống trong dải cấp phát và gửi <b>DHCP Offer</b> đề nghị: <b>192.168.1.110/24</b>, gateway <b>192.168.1.1</b>, DNS <b>203.0.113.53</b>. Đây mới là lời đề nghị — PC chưa chính thức dùng được IP này.',
       meta:'DHCP Offer · đề nghị 192.168.1.110/24 · gateway 192.168.1.1 · DNS 203.0.113.53',
       packets:[{path:['dhcp','sw','pc'],label:'Offer: 192.168.1.110/24',kind:'rep'}]},
      {badge:'R · Request (xin nhận)',kind:'bcast',focus:['pc','dhcp'],
       hot:[['pc','sw','bcast'],['sw','dhcp','bcast'],['sw','r','bcast']],
       title:'Request: PC broadcast xin nhận IP vừa được đề nghị',
       body:'PC gửi <b>DHCP Request</b> — vẫn broadcast — nói rõ: “Tôi nhận IP <b>192.168.1.110</b> từ server <b>192.168.1.5</b>”. Phải broadcast để nếu có nhiều DHCP server cùng đề nghị, các server còn lại biết mình không được chọn và thu hồi IP đã giữ chỗ.',
       meta:'UDP broadcast · 0.0.0.0:68 → 255.255.255.255:67 · Request 192.168.1.110 từ 192.168.1.5',
       packets:[{path:['pc','sw'],label:'Request: nhận 192.168.1.110',kind:'bcast'},
                {path:['sw','dhcp'],label:'Request',kind:'bcast',delay:0.45},
                {path:['sw','r'],label:'Request',kind:'bcast',delay:0.45}]},
      {badge:'A · Ack (xác nhận cấp)',kind:'rep',focus:['dhcp','pc'],
       hot:[['sw','dhcp','rep'],['pc','sw','rep']],
       title:'Ack: DHCP server xác nhận cấp chính thức, thuê 24 giờ',
       body:'DHCP server ghi vào sổ: 192.168.1.110 thuộc về PC này, rồi gửi <b>DHCP Ack</b> (acknowledge — xác nhận) kèm toàn bộ thông số và <b>thời gian thuê (lease) 24 giờ</b>. Gần hết hạn, PC sẽ xin gia hạn; nếu PC tắt máy lâu quá hạn, IP được thu hồi cấp cho máy khác.',
       meta:'DHCP Ack · cấp 192.168.1.110/24 · gateway 192.168.1.1 · DNS 203.0.113.53 · lease 24 giờ',
       packets:[{path:['dhcp','sw','pc'],label:'Ack: cấp chính thức',kind:'rep'}]},
      {badge:'Áp dụng cấu hình',kind:'rep',focus:['pc'],
       title:'PC áp dụng cấu hình và kiểm tra trùng IP',
       body:'PC đặt cấu hình vừa nhận lên card mạng, đồng thời kiểm tra nhanh xem có máy nào đang dùng trùng 192.168.1.110 không (bằng ARP). Không trùng — PC chính thức có danh tính trên mạng. Từ giờ mọi gói PC gửi đều mang IP nguồn 192.168.1.110.',
       meta:'IP <b>192.168.1.110</b> · Mask <b>255.255.255.0 (/24)</b> · Gateway <b>192.168.1.1</b> · DNS <b>203.0.113.53</b>',
       packets:[{path:['pc'],label:'192.168.1.110/24 ✓',kind:'rep'}],
       notes:[{x:130,y:118,text:'IP 192.168.1.110/24',kind:'ok',at:0},
              {x:130,y:146,text:'Gateway 192.168.1.1 · DNS 203.0.113.53',kind:'ok',at:0}]},
      {badge:'Sẵn sàng dùng mạng',kind:'req',focus:['pc','r'],
       hot:[['pc','sw','req'],['sw','r','req']],
       title:'PC đã vào mạng: gửi gói ra gateway được ngay',
       body:'Có đủ IP/mask/gateway/DNS, PC liên lạc được cả trong mạng nội bộ lẫn ra Internet qua gateway 192.168.1.1, và hỏi được DNS 203.0.113.53 khi cần phân giải tên miền. Bốn bước <b>DORA</b> diễn ra tự động trong chưa đầy một giây mỗi khi máy mới vào mạng.',
       meta:'192.168.1.110 → gateway 192.168.1.1 · sẵn sàng ra Internet',
       packets:[{path:['pc','sw','r'],label:'Gói đầu tiên qua gateway',kind:'req'}]}
    ]
  },
  {
    id:'tcp',tab:'3 · TCP: mất gói & truyền lại',
    sub:'PC gửi dữ liệu bằng TCP tới Web server. Một segment bị mất giữa đường — xem TCP phát hiện bằng số thứ tự/ACK và truyền lại đúng phần đã mất.',
    zones:[{x:24,y:56,w:520,h:348,label:'Mạng nội bộ 192.168.1.0/24'},
           {x:566,y:56,w:310,h:348,label:'Internet'}],
    nodes:[
      {id:'pc',type:'pc',name:'PC (bên gửi)',x:112,y:230,lines:['192.168.1.10/24']},
      {id:'sw',type:'switch',name:'Switch',x:292,y:230,lines:['tầng 2 · theo MAC']},
      {id:'r',type:'router',name:'Router',x:466,y:230,lines:['gateway 192.168.1.1']},
      {id:'inet',type:'internet',name:'Internet',x:640,y:230,lines:['đường truyền có thể mất gói']},
      {id:'web',type:'server',name:'Web Server (bên nhận)',x:792,y:230,lines:['203.0.113.25 · cổng 443']}
    ],
    links:[['pc','sw'],['sw','r'],['r','inet'],['inet','web']],
    result:{kind:'ok',html:'<b>Hoàn thành:</b> segment SEQ=2000 bị mất trên đường Internet, nhưng TCP phát hiện nhờ <b>ACK trùng + timeout</b> và <b>truyền lại đúng segment đó</b>. Bên nhận cuối cùng có đủ byte 1000–3999, đúng thứ tự — đó là tính <b>tin cậy (reliable)</b> của TCP.'},
    steps:[
      {badge:'Gửi segment 1',kind:'req',focus:['pc','web'],
       hot:[['pc','sw','req'],['sw','r','req'],['r','inet','req'],['inet','web','req']],
       title:'PC gửi segment 1: SEQ=1000, chứa 1000 byte dữ liệu',
       body:'Kết nối TCP đã thiết lập. PC cắt dữ liệu thành các <b>segment</b> 1000 byte, mỗi segment mang <b>số thứ tự SEQ (sequence number)</b> là vị trí byte đầu tiên của nó. Segment 1: <b>SEQ=1000</b> (byte 1000–1999). Số SEQ ở đây là số minh họa cho dễ theo dõi; thực tế TCP bắt đầu bằng một số ngẫu nhiên lớn.',
       meta:'TCP · SEQ=1000 · 1000 byte (byte 1000–1999) · 192.168.1.10 → 203.0.113.25:443',
       packets:[{path:['pc','sw','r','inet','web'],label:'Segment 1 · SEQ=1000',kind:'req'}]},
      {badge:'ACK=2000',kind:'rep',focus:['web','pc'],
       hot:[['inet','web','rep'],['r','inet','rep'],['sw','r','rep'],['pc','sw','rep']],
       title:'Server nhận đủ segment 1, trả ACK=2000',
       body:'Server nhận trọn byte 1000–1999 nên gửi <b>ACK=2000</b> (acknowledgment): nghĩa là “tôi đã nhận đủ tới byte 1999, hãy gửi tiếp từ byte <b>2000</b>”. Số ACK luôn là <b>byte tiếp theo bên nhận đang chờ</b> — đây là chìa khóa để phát hiện mất gói.',
       meta:'TCP · ACK=2000 · đã nhận đủ tới byte 1999, chờ byte 2000',
       packets:[{path:['web','inet','r','sw','pc'],label:'ACK=2000',kind:'rep'}]},
      {badge:'Gửi segment 2 + 3 · một gói mất',kind:'err',focus:['pc','web'],
       hot:[['pc','sw','req'],['sw','r','req'],['r','inet','req'],['inet','web','err']],
       title:'PC gửi tiếp segment 2 (SEQ=2000) và 3 (SEQ=3000) — segment 2 bị mất!',
       body:'Cửa sổ gửi cho phép PC gửi liên tiếp hai segment mà không chờ ACK từng cái. Nhưng trên đoạn Internet, <b>segment 2 (SEQ=2000) bị mất</b> — có thể do tắc nghẽn, router quá tải phải hủy gói. Segment 3 (SEQ=3000) vẫn tới nơi. Bên gửi chưa biết gì về sự cố này.',
       meta:'Segment 2 · SEQ=2000 (byte 2000–2999) ✕ MẤT · Segment 3 · SEQ=3000 (byte 3000–3999) tới nơi',
       packets:[{path:['pc','sw','r','inet','web'],label:'Segment 2 · SEQ=2000',kind:'err',stopAt:0.82},
                {path:['pc','sw','r','inet','web'],label:'Segment 3 · SEQ=3000',kind:'req',delay:0.5}],
       notes:[{x:716,y:168,text:'✕ Segment 2 mất tại đây',kind:'err',at:0.82}]},
      {badge:'ACK trùng (duplicate ACK)',kind:'rep',focus:['web','pc'],
       hot:[['inet','web','rep'],['r','inet','rep'],['sw','r','rep'],['pc','sw','rep']],
       title:'Server nhận segment 3 nhưng vẫn gửi ACK trùng =2000: “còn thiếu byte 2000”',
       body:'Server nhận byte 3000–3999 nhưng <b>không thể ghép</b> vì còn lỗ hổng 2000–2999. Nó giữ segment 3 trong bộ đệm và gửi lại <b>ACK=2000</b> — gọi là <b>ACK trùng (duplicate ACK)</b> — để báo: “tôi vẫn đang chờ byte 2000”. Dữ liệu tới sớm không bị vứt, chỉ chờ phần thiếu.',
       meta:'TCP · ACK=2000 (trùng) · đã đệm byte 3000–3999, thiếu byte 2000–2999',
       packets:[{path:['web','inet','r','sw','pc'],label:'ACK trùng =2000',kind:'rep'}]},
      {badge:'Timeout hết hạn',kind:'err',focus:['pc'],
       title:'PC chờ mãi không thấy ACK mới: timeout → kết luận segment 2 đã mất',
       body:'Mỗi segment gửi đi, PC đều hẹn một <b>đồng hồ timeout (RTO)</b>. ACK trùng cho thấy có dấu hiệu mất gói (nếu nhận đủ 3 ACK trùng, TCP truyền lại ngay — fast retransmit; ở đây mới có 1). Khi đồng hồ hết hạn mà ACK vẫn dừng ở 2000, PC kết luận chắc chắn: <b>segment SEQ=2000 đã mất</b> và phải gửi lại.',
       meta:'RTO hết hạn · ACK vẫn =2000 · kết luận: mất segment SEQ=2000',
       packets:[{path:['pc'],label:'⏱ Timeout! Mất SEQ=2000',kind:'err'}],
       notes:[{x:112,y:128,text:'⏱ Hết thời gian chờ ACK',kind:'err',at:0}]},
      {badge:'Truyền lại (retransmission)',kind:'req',focus:['pc','web'],
       hot:[['pc','sw','req'],['sw','r','req'],['r','inet','req'],['inet','web','req']],
       title:'PC truyền lại đúng segment 2 (SEQ=2000), không gửi lại segment 3',
       body:'PC <b>truyền lại (retransmit)</b> đúng phần đã mất: segment <b>SEQ=2000</b>. Segment 3 không cần gửi lại vì server đã đệm sẵn. Đây là hiệu quả của việc đánh số từng byte: mất chỗ nào, vá đúng chỗ đó.',
       meta:'TCP truyền lại · SEQ=2000 · 1000 byte (byte 2000–2999)',
       packets:[{path:['pc','sw','r','inet','web'],label:'Truyền lại · SEQ=2000',kind:'req'}]},
      {badge:'ACK=4000',kind:'rep',focus:['web','pc'],
       hot:[['inet','web','rep'],['r','inet','rep'],['sw','r','rep'],['pc','sw','rep']],
       title:'Server ghép đủ 1000–3999, trả ACK=4000',
       body:'Segment truyền lại lấp đúng lỗ hổng. Server ghép segment 2 với segment 3 đã đệm, có đủ <b>byte 1000–3999 đúng thứ tự</b> và gửi <b>ACK=4000</b>: “đã nhận đủ tới 3999, gửi tiếp từ 4000”. Một ACK này xác nhận cả phần truyền lại lẫn phần đã đệm.',
       meta:'TCP · ACK=4000 · đã nhận đủ byte 1000–3999, chờ byte 4000',
       packets:[{path:['web','inet','r','sw','pc'],label:'ACK=4000 ✓',kind:'rep'}]},
      {badge:'Hoàn thành tin cậy',kind:'rep',focus:['pc'],
       title:'PC nhận ACK=4000: dữ liệu tới đủ, đúng thứ tự, không mất byte nào',
       body:'PC biết toàn bộ dữ liệu đã tới nơi nguyên vẹn dù một segment từng bị mất giữa đường. Nhờ <b>số thứ tự SEQ + ACK + timeout + truyền lại</b>, TCP biến một đường truyền “có thể mất gói” thành kênh <b>tin cậy</b> cho web, email, truyền file. UDP thì không có cơ chế này — mất là mất, đổi lại nhanh và nhẹ.',
       meta:'Kết quả: 3000 byte tới đủ · 1 segment mất đã được truyền lại · ACK cuối =4000',
       packets:[{path:['pc'],label:'Đủ dữ liệu ✓ ACK=4000',kind:'rep'}],
       notes:[{x:112,y:128,text:'Truyền tin cậy ✓',kind:'ok',at:0}]}
    ]
  },
  {
    id:'subnet',tab:'4 · Sai subnet / thiếu gateway',
    sub:'PC 192.168.1.10/24 muốn tới máy 192.168.2.20 ở mạng khác, nhưng cấu hình gateway bị để trống. Xem gói tin chết ngay tại máy gửi — và cách sửa đúng.',
    zones:[{x:24,y:56,w:492,h:348,label:'Mạng A · 192.168.1.0/24'},
           {x:596,y:56,w:280,h:348,label:'Mạng B · 192.168.2.0/24'}],
    nodes:[
      {id:'pc',type:'pc',name:'PC gửi',x:118,y:230,lines:['192.168.1.10/24','Gateway: (trống!)']},
      {id:'sw',type:'switch',name:'Switch',x:320,y:230,lines:['tầng 2 · theo MAC']},
      {id:'r',type:'router',name:'Router',x:540,y:230,lines:['192.168.1.1 | 192.168.2.1']},
      {id:'pc2',type:'pc',name:'PC đích',x:756,y:230,lines:['192.168.2.20/24','Gateway 192.168.2.1']}
    ],
    links:[['pc','sw'],['sw','r'],['r','pc2']],
    result:{kind:'err',html:'<b>Thất bại:</b> gói tin không rời được PC gửi vì <b>thiếu default gateway</b> — máy đích ở mạng khác mà PC không biết nhờ ai chuyển tiếp. <b>Cách sửa:</b> đặt gateway của PC gửi là <b>192.168.1.1</b> (chân Router cùng mạng A); PC đích giữ gateway 192.168.2.1. Sửa xong, gói mới đi được PC → Switch → Router → PC đích.'},
    steps:[
      {badge:'Tính subnet',kind:'req',focus:['pc','pc2'],
       title:'PC tính toán: máy đích ở mạng khác với mình',
       body:'Bạn muốn liên lạc với <b>192.168.2.20</b>. PC áp mask /24 lên hai địa chỉ: mình thuộc mạng <b>192.168.1.0/24</b>, máy đích thuộc <b>192.168.2.0/24</b> — <b>khác mạng</b>. Quy tắc vàng: cùng mạng thì gửi thẳng qua Switch; <b>khác mạng thì bắt buộc nhờ Router</b> (qua default gateway) chuyển tiếp.',
       meta:'Mình: 192.168.1.10/24 → mạng 192.168.1.0/24 · Đích: 192.168.2.20 → mạng 192.168.2.0/24 · KHÁC MẠNG',
       packets:[{path:['pc'],label:'Đích 192.168.2.20: khác mạng!',kind:'req'}]},
      {badge:'Kiểm tra gateway',kind:'err',focus:['pc'],
       title:'Khác mạng thì phải gửi cho gateway — nhưng gateway đang trống!',
       body:'Vì khác mạng, PC không gửi frame thẳng cho máy đích (Switch tầng 2 không qua được ranh giới mạng IP). PC phải đóng frame gửi tới <b>default gateway</b> — địa chỉ của Router trong mạng mình, lẽ ra là <b>192.168.1.1</b>. Nhưng khi kiểm tra cấu hình, ô gateway của PC <b>để trống</b>: không có địa chỉ nào để gửi nhờ.',
       meta:'Cấu hình PC gửi: IP 192.168.1.10/24 · Gateway <b>(trống)</b> · cần gateway 192.168.1.1',
       packets:[{path:['pc'],label:'Gateway: (trống) ✕',kind:'err'}],
       notes:[{x:118,y:128,text:'✕ Không có default gateway',kind:'err',at:0}]},
      {badge:'Gói chết tại máy gửi',kind:'err',focus:['pc'],
       hot:[['pc','sw','err']],
       title:'Không có gateway: gói bị hủy ngay tại PC, không rời mạng nội bộ',
       body:'PC không biết gửi frame cho ai — nó thậm chí không có địa chỉ IP gateway để hỏi MAC bằng ARP. Hệ điều hành hủy gói ngay tại chỗ và báo lỗi kiểu <b>“Destination host unreachable”</b> (không tới được máy đích). Dây vẫn cắm, Switch vẫn chạy, nhưng <b>không một gói nào rời khỏi PC</b> — đây là lỗi cấu hình, không phải lỗi đường truyền.',
       meta:'Kết quả gửi: thất bại ngay tại PC · 0 gói rời khỏi máy · lỗi: không có đường (no route)',
       packets:[{path:['pc','sw'],label:'✕ Bị hủy tại PC',kind:'err',stopAt:0.22}],
       notes:[{x:196,y:168,text:'✕ Gói dừng tại PC gửi',kind:'err',at:0.25}]},
      {badge:'Phía bên kia im lặng',kind:'err',focus:['r','pc2'],
       title:'Switch, Router và PC đích không nhận được bất cứ thứ gì',
       body:'Vì gói chưa từng rời PC, Switch không có frame nào để chuyển, Router — dù đang đứng đúng chỗ nối hai mạng với hai chân 192.168.1.1 và 192.168.2.1 — cũng <b>không được nhờ</b> vì PC không khai nó làm gateway. PC đích hoàn toàn im lặng: nó không hề biết có người muốn liên lạc. Ping sẽ báo timeout/unreachable mãi, dù phần cứng nối đúng hết.',
       meta:'Switch: không nhận frame · Router: không được dùng · PC đích 192.168.2.20: không nhận gì',
       packets:[],
       notes:[{x:540,y:128,text:'Router sẵn sàng nhưng không được nhờ',kind:'err',at:0},
              {x:756,y:128,text:'PC đích: im lặng',kind:'err',at:0}]},
      {badge:'Kết luận: THẤT BẠI',kind:'err',focus:['pc'],
       title:'Thất bại vì thiếu default gateway, không phải vì dây hay Switch',
       body:'Nguyên nhân gốc: <b>máy đích khác subnet mà PC không có default gateway</b> để nhờ Router chuyển tiếp. Switch chỉ chuyển frame trong cùng một mạng IP, không thay Router được. Cùng mạng A (ví dụ ping 192.168.1.50) thì PC vẫn liên lạc bình thường — lỗi chỉ lộ ra khi đi <b>ra khỏi mạng của mình</b>.',
       meta:'Nguyên nhân: khác subnet (192.168.1.0/24 → 192.168.2.0/24) + gateway trống = không có đường đi',
       packets:[{path:['pc'],label:'✕ THẤT BẠI',kind:'err'}]},
      {badge:'Cách sửa đúng',kind:'rep',focus:['pc','r','pc2'],
       hot:[['pc','sw','rep'],['sw','r','rep'],['r','pc2','rep']],
       title:'Cách sửa: đặt gateway 192.168.1.1 — khi đó gói mới qua được Router',
       body:'Sửa cấu hình PC gửi: <b>Default gateway = 192.168.1.1</b> (chân Router nằm cùng mạng A; gateway luôn phải cùng subnet với máy). PC đích đã đúng sẵn gateway 192.168.2.1 cho chiều về. Đường mờ xanh trên sơ đồ là đường gói <b>sẽ đi sau khi sửa</b>: PC → Switch → Router (định tuyến sang mạng B) → PC đích. Lưu ý: lần gửi trong kịch bản này <b>vẫn thất bại</b> cho tới khi bạn sửa cấu hình thật.',
       meta:'Sửa: PC gửi gateway = <b>192.168.1.1</b> · PC đích gateway = 192.168.2.1 · sau sửa: PC → Switch → Router → PC đích',
       packets:[{path:['pc','sw','r','pc2'],label:'Sau khi sửa gateway: đi được ✓',kind:'ghost'}],
       notes:[{x:118,y:128,text:'Đặt gateway 192.168.1.1',kind:'ok',at:0}]}
    ]
  }];

  const KIND={req:{color:'#1D5BD8'},rep:{color:'#0E7C86'},bcast:{color:'#D97706'},
              err:{color:'#C62828'},ghost:{color:'#067A5B'}};
  const DEV_COLOR={pc:'#1D5BD8',laptop:'#1D5BD8',switch:'#0E9BB8',router:'#14213D',
                   server:'#0E7C86',internet:'#0E9BB8',firewall:'#C62828',printer:'#D97706',ap:'#0E9BB8'};

  /* ---------- Một thẻ kịch bản ---------- */
  let current=null;
  function mount(anchor){
    const wrap=document.createElement('div');
    wrap.className='nw-sc-wrap';
    const card=document.createElement('section');
    card.className='card nw-sc-card nw-vt-target';
    card.dataset.nwPresentable='lab-sim'; /* hợp đồng phím trình chiếu của viewer-tools */
    card.setAttribute('aria-label','Kịch bản mô phỏng dựng sẵn');
    card.innerHTML=`
      <div class="nw-sc-head">
        <div>
          <h3 class="nw-sc-title">Kịch bản mô phỏng dựng sẵn</h3>
          <p class="nw-sc-sub">Bốn tình huống kinh điển của môn Mạng máy tính, bấm một kịch bản là gói tin chạy từng bước kèm giải thích. Dùng Bước trước/tiếp để giảng chậm, hoặc Trình chiếu để chiếu lên lớp (phím →/Space bước tiếp, ← bước trước, P phát/tạm dừng).</p>
        </div>
      </div>
      <div class="nw-sc-tabs" role="group" aria-label="Chọn kịch bản">
        ${SCENARIOS.map(s=>`<button type="button" class="btn btn-ghost btn-sm nw-sc-tab" data-sc-tab="${s.id}" aria-pressed="false">${escH(s.tab)}</button>`).join('')}
      </div>
      <p class="nw-sc-scenario-sub"></p>
      <div class="nw-sc-status" role="status" aria-live="polite" hidden></div>
      <div class="nw-sc-main">
        <div class="nw-sc-stage"><svg class="nw-sc-svg" viewBox="0 0 900 460" role="img" aria-label="Sơ đồ kịch bản và gói tin đang di chuyển"></svg></div>
        <aside class="nw-sc-side">
          <div class="nw-sc-step-text" aria-live="polite"></div>
          <div class="nw-sc-log-wrap"><div class="nw-sc-log-title">Các bước của kịch bản</div><ol class="nw-sc-log"></ol></div>
        </aside>
      </div>
      <div class="nw-sc-controls">
        <button type="button" class="btn btn-ghost btn-sm" data-nw-step="prev">⏮ Bước trước</button>
        <button type="button" class="btn btn-primary btn-sm" data-nw-step="play">▶ Phát</button>
        <button type="button" class="btn btn-ghost btn-sm" data-nw-step="next">Bước tiếp ⏭</button>
        <button type="button" class="btn btn-ghost btn-sm nw-sc-reset">↻ Làm lại</button>
        <label class="nw-sc-speed">Tốc độ
          <select class="nw-sc-speed-sel" aria-label="Tốc độ mô phỏng">
            <option value="0.5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option>
          </select>
        </label>
        <span class="nw-sc-legend"><i class="nw-sc-dot req"></i>Yêu cầu/đi <i class="nw-sc-dot rep"></i>Trả lời/về <i class="nw-sc-dot bcast"></i>Broadcast <i class="nw-sc-dot err"></i>Lỗi/mất gói</span>
        <span class="nw-sc-progress"></span>
        <button type="button" class="btn btn-ghost btn-sm nw-sc-full" data-nwvt="full" title="Phóng to toàn màn hình">⛶ Toàn màn hình</button>
        <button type="button" class="btn btn-sm nw-vt-present nw-sc-present" data-nwvt="present" title="Trình chiếu toàn màn hình cho máy chiếu: chữ lớn, phím mũi tên điều khiển" aria-label="Trình chiếu toàn màn hình cho máy chiếu: chữ lớn, phím mũi tên điều khiển" aria-pressed="false">▶ Trình chiếu</button>
      </div>
      <div class="nw-vt-keys" role="note"></div>`;
    wrap.appendChild(card);
    anchor.after(wrap);

    const $q=s=>card.querySelector(s);
    const svg=$q('.nw-sc-svg'),stepEl=$q('.nw-sc-step-text'),logEl=$q('.nw-sc-log'),
          statusEl=$q('.nw-sc-status'),subEl=$q('.nw-sc-scenario-sub');
    const btnPrev=$q('[data-nw-step="prev"]'),btnNext=$q('[data-nw-step="next"]'),btnPlay=$q('[data-nw-step="play"]');
    const S={card,wrap,sc:null,idx:0,playing:false,raf:0,anim:null,dwell:0,lastTs:0,speed:1,finished:false};
    const node=id=>S.sc.nodes.find(n=>n.id===id);

    function setStatus(kind,html){
      statusEl.className='nw-sc-status'+(kind?' is-'+kind:'');
      statusEl.innerHTML=html||'';statusEl.hidden=!html;
    }
    function setDataset(){
      card.dataset.nwScScenario=S.sc?S.sc.id:'';
      card.dataset.nwScStep=String(S.idx);
      card.dataset.nwScState=S.playing?'playing':S.finished?(S.sc.result.kind==='err'?'failed':'done'):'paused';
    }

    /* ----- vẽ sơ đồ ----- */
    function packetGeom(p){
      const pts=p.path.map(id=>{const n=node(id);return{x:n.x,y:n.y}});
      const segs=[];let total=0;
      for(let i=0;i<pts.length-1;i++){
        const len=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].y-pts[i].y);
        if(len<1)continue;
        segs.push({x1:pts[i].x,y1:pts[i].y,x2:pts[i+1].x,y2:pts[i+1].y,len});total+=len;
      }
      return{pts,segs,total};
    }
    function posAt(g,frac){
      if(!g.segs.length)return g.pts[0];
      let dist=Math.max(0,Math.min(1,frac))*g.total;
      for(let i=0;i<g.segs.length;i++){
        const s=g.segs[i];
        if(dist<=s.len||i===g.segs.length-1){
          const f=s.len?Math.min(dist/s.len,1):1;
          return{x:s.x1+(s.x2-s.x1)*f,y:s.y1+(s.y2-s.y1)*f};
        }
        dist-=s.len;
      }
      return g.pts[g.pts.length-1];
    }
    function renderStage(final){
      const sc=S.sc,step=sc.steps[S.idx];
      const hot=new Map((step.hot||[]).map(h=>[[h[0],h[1]].sort().join('|'),h[2]]));
      const zones=(sc.zones||[]).map(z=>`<g class="nw-sc-zone">
          <rect x="${z.x}" y="${z.y}" width="${z.w}" height="${z.h}" rx="18"/>
          <text x="${z.x+16}" y="${z.y+26}">${escH(z.label)}</text></g>`).join('');
      const links=sc.links.map(l=>{
        const a=node(l[0]),b=node(l[1]),k=hot.get([l[0],l[1]].sort().join('|'));
        return `<line class="nw-sc-link${k?' is-hot kind-'+k:''}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`;
      }).join('');
      const devs=sc.nodes.map(n=>{
        const cur=(step.focus||[]).includes(n.id);
        const glyph=(typeof devGlyph==='function'&&typeof DEV_TYPES!=='undefined'&&DEV_TYPES[n.type])
          ?devGlyph(n.type):`<circle r="13" fill="none" stroke="${DEV_COLOR[n.type]||'#1D5BD8'}" stroke-width="2"/>`;
        return `<g class="nw-sc-dev${cur?' is-current kind-'+step.kind:''}" transform="translate(${n.x},${n.y})">
          <title>${escH(n.name)}${n.lines?' · '+escH(n.lines.join(' · ')):''}</title>
          ${cur?'<circle class="nw-sc-halo" r="56"/>':''}
          <rect class="nw-sc-box" x="-47" y="-33" width="94" height="66" rx="15" stroke="${DEV_COLOR[n.type]||'#1D5BD8'}"/>
          <g transform="translate(0,-3)">${glyph}</g>
          <text class="nw-sc-name" text-anchor="middle" y="52">${escH(n.name)}</text>
          ${(n.lines||[]).map((t,i)=>`<text class="nw-sc-ip${/trống|chưa có/.test(t)?' is-bad':''}" text-anchor="middle" y="${69+i*16}">${escH(t)}</text>`).join('')}
        </g>`;
      }).join('');
      const notes=(step.notes||[]).map((nt,i)=>{
        const w=Math.max(120,nt.text.length*7.4+22);
        return `<g class="nw-sc-note kind-${nt.kind}" data-sc-note="${i}" opacity="${final||!nt.at?1:0}">
          <rect x="${nt.x-w/2}" y="${nt.y-15}" width="${w}" height="30" rx="15"/>
          <text text-anchor="middle" x="${nt.x}" y="${nt.y+5}">${escH(nt.text)}</text></g>`;
      }).join('');
      const packets=(step.packets||[]).map((p,i)=>{
        const g=packetGeom(p);
        const endFrac=p.stopAt!=null?p.stopAt:1;
        const pos=posAt(g,final?endFrac:0);
        const w=Math.max(96,p.label.length*7+24);
        const lost=p.stopAt!=null;
        return `<g class="nw-sc-packet kind-${p.kind}${lost?' is-lost':''}" data-sc-packet="${i}"
            transform="translate(${pos.x},${pos.y})" opacity="${final||!p.delay?1:0}">
          <circle class="nw-sc-packet-ring" r="18"/><circle class="nw-sc-packet-core" r="11.5"/>
          <path class="nw-sc-packet-mail" d="M-6 -4 H6 V4 H-6 Z M-6 -4 L0 1 L6 -4"/>
          ${lost?`<g class="nw-sc-packet-x" opacity="${final?1:0}"><circle r="13"/><path d="M-5 -5 L5 5 M5 -5 L-5 5"/></g>`:''}
          <g class="nw-sc-packet-lbl"><rect x="${-w/2}" y="-50" width="${w}" height="22" rx="11"/>
          <text text-anchor="middle" y="-35">${escH(p.label)}</text></g>
        </g>`;
      }).join('');
      svg.innerHTML=zones+links+devs+notes+packets;
      /* Ghi lại hình học để vòng rAF di chuyển gói mà không vẽ lại SVG. */
      S.packetEls=[...svg.querySelectorAll('[data-sc-packet]')].map((el,i)=>{
        const p=step.packets[i];
        return{el,geom:packetGeom(p),delay:(p.delay||0)*950,stopAt:p.stopAt!=null?p.stopAt:1,
               xEl:el.querySelector('.nw-sc-packet-x')};
      });
      S.noteEls=[...svg.querySelectorAll('[data-sc-note]')].map((el,i)=>({el,at:step.notes[i].at||0}));
    }

    /* ----- giải thích + danh sách bước + nút ----- */
    function renderStep(){
      const sc=S.sc,step=sc.steps[S.idx];
      stepEl.innerHTML=`
        <span class="nw-sc-badge kind-${step.kind}">${escH(step.badge)}</span>
        <h4>Bước ${S.idx+1}/${sc.steps.length}: ${escH(step.title)}</h4>
        <p>${step.body}</p>
        <p class="nw-sc-meta">${step.meta}</p>`;
      logEl.innerHTML=sc.steps.map((s,i)=>
        `<li><button type="button" class="nw-sc-log-item kind-${s.kind}${i===S.idx?' is-current':''}${i<S.idx?' is-done':''}" data-sc-goto="${i}">
           <span class="nw-sc-log-n">${i+1}</span><span>${escH(s.title)}</span></button></li>`).join('');
      const li=logEl.querySelector('.is-current');
      if(li){const top=li.offsetTop-logEl.offsetTop;
        if(top<logEl.scrollTop||top+li.offsetHeight>logEl.scrollTop+logEl.clientHeight)
          logEl.scrollTop=Math.max(0,top-8);}
      $q('.nw-sc-progress').textContent=`Bước ${S.idx+1} / ${sc.steps.length}`;
      btnPrev.disabled=S.idx<=0;
      btnNext.disabled=S.idx>=sc.steps.length-1;
      btnPlay.textContent=S.playing?'⏸ Tạm dừng':(S.finished?'▶ Phát lại':'▶ Phát');
      btnPlay.setAttribute('aria-pressed',S.playing?'true':'false');
      setDataset();
    }
    function renderTabs(){
      card.querySelectorAll('[data-sc-tab]').forEach(b=>{
        const on=b.dataset.scTab===S.sc.id;
        b.classList.toggle('is-active',on);b.setAttribute('aria-pressed',on?'true':'false');
      });
      subEl.textContent=S.sc.sub;
    }

    /* ----- animation (rAF, tạm dừng giữa đường được) ----- */
    function stopLoop(){if(S.raf)cancelAnimationFrame(S.raf);S.raf=0;S.lastTs=0}
    S.dispose=()=>{stopLoop();S.playing=false};
    function ensureLoop(){if(!S.raf){S.lastTs=0;S.raf=requestAnimationFrame(loop)}}
    function applyAnim(){
      const a=S.anim;if(!a)return;
      S.packetEls.forEach(pe=>{
        const k=Math.max(0,Math.min((a.elapsed-pe.delay)/a.dur,1));
        const pos=posAt(pe.geom,k*pe.stopAt);
        pe.el.setAttribute('transform',`translate(${pos.x.toFixed(1)},${pos.y.toFixed(1)})`);
        pe.el.setAttribute('opacity',a.elapsed<pe.delay?0:1);
        if(pe.xEl)pe.xEl.setAttribute('opacity',k>=1?1:0);
      });
      const frac=Math.min(a.elapsed/(a.dur+450),1);
      S.noteEls.forEach(ne=>ne.el.setAttribute('opacity',frac>=ne.at?1:0));
    }
    function finishRun(){
      S.playing=false;S.finished=true;
      setStatus(S.sc.result.kind,S.sc.result.html);
      renderStep();
    }
    function loop(ts){
      S.raf=0;
      if(!card.isConnected){S.playing=false;return}
      const dt=S.lastTs?Math.min(ts-S.lastTs,120):16;S.lastTs=ts;
      if(S.anim){
        S.anim.elapsed+=dt*S.speed;applyAnim();
        if(S.anim.elapsed>=S.anim.total){S.anim=null;
          if(S.playing)S.dwell=820;
          else if(S.idx>=S.sc.steps.length-1)finishRun(); /* bước tiếp tới bước cuối cũng phải kết luận */}
      }else if(S.playing){
        if(S.dwell>0)S.dwell-=dt*S.speed;
        else if(S.idx<S.sc.steps.length-1){goTo(S.idx+1,true);if(!S.anim)S.dwell=1300}
        else finishRun();
      }
      if((S.anim||S.playing)&&!S.raf)S.raf=requestAnimationFrame(loop);
      if(!S.anim&&!S.playing)S.lastTs=0;
    }
    function goTo(i,animate){
      i=Math.max(0,Math.min(i,S.sc.steps.length-1));
      S.idx=i;S.dwell=0;
      if(i<S.sc.steps.length-1){S.finished=false;if(!S.playing)setStatus('','')}
      const hasPackets=(S.sc.steps[i].packets||[]).length>0;
      if(!animate||reduced()||!hasPackets){
        S.anim=null;renderStage(true);
      }else{
        renderStage(false);
        const maxDelay=Math.max(0,...S.sc.steps[i].packets.map(p=>p.delay||0))*950;
        S.anim={elapsed:0,dur:950,total:950+maxDelay};
        applyAnim();
      }
      renderStep();
      if(S.anim||S.playing)ensureLoop();
      if(i===S.sc.steps.length-1&&!S.anim&&!S.playing)finishRun();
    }
    function loadScenario(id,play){
      const sc=SCENARIOS.find(s=>s.id===id)||SCENARIOS[0];
      stopLoop();S.sc=sc;S.playing=false;S.anim=null;S.finished=false;
      setStatus('','');renderTabs();
      S.playing=!!play;
      goTo(0,!!play);
      if(play){S.dwell=reduced()?400:900;renderStep();ensureLoop()}
    }

    /* ----- sự kiện (gắn một lần, ủy quyền trong thẻ) ----- */
    card.querySelector('.nw-sc-tabs').addEventListener('click',e=>{
      const b=e.target.closest('[data-sc-tab]');if(!b)return;
      loadScenario(b.dataset.scTab,true); /* bấm kịch bản là chạy */
    });
    btnPlay.addEventListener('click',()=>{
      if(S.playing){S.playing=false;stopLoop();renderStep();return} /* đóng băng gói giữa đường */
      if(S.finished){loadScenario(S.sc.id,true);return}
      S.playing=true;renderStep();ensureLoop();
    });
    btnNext.addEventListener('click',()=>{
      S.playing=false;stopLoop();goTo(S.idx+1,true);
    });
    btnPrev.addEventListener('click',()=>{
      S.playing=false;stopLoop();setStatus('','');goTo(S.idx-1,false);
    });
    $q('.nw-sc-reset').addEventListener('click',()=>{
      loadScenario(S.sc.id,false);
      setStatus('info','Đã đưa kịch bản về bước 1. Bấm <b>Phát</b> để chạy lại hoặc <b>Bước tiếp</b> để đi từng bước.');
    });
    $q('.nw-sc-speed-sel').addEventListener('change',e=>{S.speed=+e.target.value||1});
    logEl.addEventListener('click',e=>{
      const b=e.target.closest('[data-sc-goto]');if(!b)return;
      const i=+b.dataset.scGoto,forward=i>S.idx;
      S.playing=false;stopLoop();if(i<S.sc.steps.length-1)setStatus('','');
      goTo(i,forward);
    });
    /* Toàn màn hình / trình chiếu: dùng đúng cơ chế viewer-tools. */
    $q('.nw-sc-full').addEventListener('click',()=>{
      if(typeof NWVT!=='undefined'&&NWVT.toggleFull)NWVT.toggleFull(card);
      else if(document.fullscreenElement)document.exitFullscreen();
      else if(card.requestFullscreen)card.requestFullscreen();
    });
    $q('.nw-sc-present').addEventListener('click',()=>{
      if(typeof NWVT!=='undefined'&&NWVT.present)NWVT.present(card);
      else if(card.requestFullscreen)card.requestFullscreen();
    });

    loadScenario('dns',false); /* sẵn sàng ở kịch bản 1, chưa tự chạy khi mở trang */
    return S;
  }

  function scan(){
    const route=routeName();
    if(current&&!current.card.isConnected){current.dispose();current=null}
    if(route!=='sim'){
      if(current){current.dispose();current.wrap.remove();current=null}
      return;
    }
    const anchor=document.querySelector('.sim-layout');
    if(!anchor)return;
    if(current){
      /* Giữ thứ tự hợp lý: mô phỏng mẫu → kịch bản dựng sẵn → mạng tự dựng.
         lab-sim gắn thẻ của nó ngay sau .sim-layout; nếu thẻ đó xuất hiện
         sau thẻ này thì đưa thẻ kịch bản lên trước nó (không di chuyển khi
         đang toàn màn hình/trình chiếu). */
      const ls=anchor.parentElement.querySelector(':scope > .nw-ls-card');
      if(ls&&current.wrap.compareDocumentPosition(ls)&2 /* ls đứng trước wrap */
         &&!document.fullscreenElement&&!current.card.classList.contains('nw-presenting'))
        ls.before(current.wrap);
      return;
    }
    if(document.querySelector('.nw-sc-card'))return;
    current=mount(anchor);
  }
  let queued=false;
  const queue=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;try{scan()}catch(e){/* thẻ phụ trợ: không để lỗi của nó phá trang cũ */}})};
  new MutationObserver(queue).observe(document.body,{childList:true,subtree:true});
  window.addEventListener('hashchange',()=>{if(current&&routeName()!=='sim')current.dispose();queue()});
  queue();
})();
