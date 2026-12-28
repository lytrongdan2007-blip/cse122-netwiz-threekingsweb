'use strict';
/* =====================================================================
   NetWiz Next Generation — Kiểm tra sau bài học + khóa/mở bài (GĐ 3)
   Nạp sau nextgen-core.js + subnet-ng.js (index.html đã chốt), nên file
   này bọc tiếp VIEWS/BINDS.lessons|lesson ở trạng thái cuối của module
   cũ: chuỗi vá materials.js (tài liệu + thẻ PDF cuối bài học), ghi chú,
   hỏi đáp, tiến độ đọc đều giữ nguyên. Thẻ kiểm tra được chèn bằng DOM
   TRƯỚC thẻ PDF (.lp-section) để không đẩy PDF xuống; thẻ 3D cũ
   (.v3-lesson) vốn đã nằm sau PDF từ trước và vẫn ở nguyên chỗ.

   QUY TẮC (hiển thị cả trên UI, không giấu trong code):
   1) Thứ tự bài = thứ tự mảng db.lessons (dữ liệu không có trường order).
      Bài đầu luôn mở. Bài sau chỉ mở khi bài ngay trước "đã qua":
      đạt bài kiểm tra (>= ngConfig.lessonPassScore, mặc định 7/10),
      hoặc bỏ qua bản demo, hoặc tiến độ cũ được công nhận (mục 3),
      hoặc bài trước không có bài kiểm tra và đã hoàn thành đọc (mục 4).
      Chặn ở tầng view + tầng hàm (LC.submit/LC.skip) — gõ thẳng hash
      bài đang khóa cũng chỉ thấy trang khóa, không lộ nội dung.
      Giảng viên/Admin KHÔNG bị khóa (LC.state trả mở cho mọi vai trò
      khác sinh viên; route #/lesson vốn chỉ dành cho sinh viên nên GV
      vẫn xem bài qua Quản lý bài giảng như cũ, không bị đụng tới).
   2) Câu hỏi: ngân hàng riêng 10 câu/bài cho 5 bài seed, soạn từ nội
      dung thật của buildLessons() (ngân hàng `questions` cũ chỉ có 10
      câu tổng, không có lessonId nên không dùng). Khớp bài: ưu tiên id
      seed l1..l5 (initDb giữ nguyên id khi nâng lessonsVer); nếu id lạ
      thì chỉ khớp khi tiêu đề đã bỏ dấu trùng đúng tiêu đề seed HOẶC
      cùng chương và chứa đủ từ khóa đặc trưng của bài đó. Ngoài ra
      coi là "chưa có bài kiểm tra" — không bịa câu hỏi lạc đề.
   3) Di trú tiến độ cũ: lần đầu module này thấy một DB (initDb) hoặc
      khi seed/reset, nó chụp một lần db.lcLegacy = {uid:{done:[ids],
      read:[ids]}} từ progress.done + ustate.reads>0 hiện có. Sinh viên
      được mở tới bài xa nhất đã hoàn thành/đã đọc trong ảnh chụp đó, và
      bài đã hoàn thành cũ được tính "đã qua" (bài tiếp mở) mà không
      phải làm lại kiểm tra. Ảnh chụp một lần là cần thiết để nút "Đánh
      dấu hoàn thành" của luồng mới không trở thành đường tắt bỏ qua
      bài kiểm tra: hoàn thành SAU di trú không tự mở bài tiếp.
      Sinh viên đăng ký sau di trú không có mục legacy — học từ bài 1.
   4) Bài không có bài kiểm tra (GV tự tạo): qua bài khi đánh dấu hoàn
      thành, hoặc đọc >=90%, hoặc bỏ qua bản demo — không khóa cứng ai.
   5) "Bỏ qua (Demo)": nút nhỏ vị trí phụ, chỉ khi ngConfig.
      demoSkipEnabled; tắt thì ẩn nút VÀ LC.skip() ném lỗi. Bỏ qua ghi
      db.lessonSkips, trạng thái "Đã bỏ qua bản demo", mở bài tiếp,
      KHÔNG ghi điểm, KHÔNG tính đạt, KHÔNG đánh dấu hoàn thành (nên
      không cộng XP của hệ cũ). Sau khi bỏ qua vẫn làm kiểm tra thật được.

   Dữ liệu (hợp đồng NG): db.lessonChecks[]{id,studentId,lessonId,score,
   total,passed,answers,createdAt} — answers là chỉ số phương án theo
   đúng thứ tự câu trong ngân hàng, null = bỏ trống; db.lessonSkips[]
   {id,studentId,lessonId,createdAt}. Ngày hoàn thành = createdAt của
   lần đạt đầu tiên / lần bỏ qua / progress. Đạt lần đầu -> NG.notify.
   Bản nháp bài đang làm giữ ở sessionStorage (theo SV+bài), xóa khi nộp.
   Giới hạn thật: đáp án nằm ở client như toàn bộ NetWiz demo (không có
   backend), nên đây là kiểm tra tự học, không phải thi có giám sát.

   GIẢNG VIÊN SOẠN CÂU HỎI (thẻ trong Quản lý bài giảng #/tlessons,
   bọc VIEWS/BINDS.tlessons sau materials.js nên thẻ PDF giữ nguyên):
   6) Câu tùy chỉnh lưu db.lcCustomQuestions = {lessonId:[{id,q,
      options[4],answer,explain,authorId,updatedAt}]} (migration cộng
      thêm ở seed/init, reset về {} cùng seed; câu seed-copy có thêm
      origin:'seed'). Ngân hàng hiệu lực của một bài = danh sách tùy
      chỉnh nếu có ít nhất 1 câu, ngược lại ngân hàng seed khớp bài,
      ngược lại không có kiểm tra. Đủ cfg.total câu (mặc định 10) mới
      mở kiểm tra; thiếu thì hiện rõ x/10 và qua bài bằng đọc/demo
      như bài chưa có kiểm tra. Tối đa 10 câu tùy chỉnh mỗi bài.
   7) Sửa/xóa câu của bài seed là copy-on-write: sao 10 câu seed thành
      bản tùy chỉnh rồi mới sửa, LC.BANK gốc không bao giờ bị đụng;
      "Khôi phục ngân hàng gốc" xóa bản tùy chỉnh để quay về seed.
      Chỉ teacher ghi được (kiểm ở tầng hàm LC.add/update/delete/
      restore), admin chỉ đọc qua LC.authorList (không có UI riêng vì
      #/tlessons là trang giảng viên, mở cho admin sẽ lộ cả CRUD bài
      giảng). Validate: không trống, 4 phương án không trùng nhau
      (bỏ dấu/khoảng trắng thừa khi so), độ dài hợp lý.
   8) Khi nộp, bản ghi lessonChecks kèm qSnapshot[{text,options,
      correct,explain}] + qSource để xem lại đúng đề đã làm dù giảng
      viên sửa/xóa câu sau đó. Bản ghi cũ không có snapshot hiển thị
      theo ngân hàng hiện tại kèm ghi chú có thể lệch.
   ===================================================================== */
const LC={};

/* ---------------- Ngân hàng câu hỏi: 10 câu x 5 bài seed ----------------
   [câu hỏi, [4 phương án], chỉ số đúng, giải thích] — mọi con số/ví dụ
   (15 liên kết mesh, 192.168.10.77/26, ISN 1000/5000, BDP 100 Mbps…)
   lấy từ chính nội dung bài học trong script.js. */
LC.BANK=[
{id:'l1',chapter:'Chương 1',title:'Mô hình OSI và TCP/IP',keys:['osi','tcp/ip'],q:[
 ['Full mesh 6 nút cần bao nhiêu liên kết?', ['6','12','15','30'],2,
  'Full mesh có n(n−1)/2 liên kết: 6×5/2 = 15. Số liên kết tăng theo bình phương nên chi phí tăng rất nhanh (10 nút đã là 45).'],
 ['Internet dùng chuyển mạch gói. Hệ quả nào sau đây không sai?',
  ['Một kênh riêng được dành sẵn từ đầu đến cuối trước khi truyền',
   'Mỗi gói được định tuyến độc lập, các gói cùng luồng có thể đến sai thứ tự',
   'Mọi gói bắt buộc đi cùng một đường như gói đầu tiên',
   'Tài nguyên không bao giờ bị tắc nghẽn'],1,
  'Mỗi gói mang địa chỉ đích nên router quyết định đường cho từng gói; gói có thể đi đường khác nhau và đến sai thứ tự — TCP ở tầng trên sắp xếp lại.'],
 ['PDU của tầng 2 (Data Link) và trường kiểm tra lỗi của nó là gì?',
  ['Packet và TTL','Segment và số thứ tự','Frame và FCS (CRC)','Bit và mã hóa đường truyền'],2,
  'Tầng 2 đóng dữ liệu thành frame có địa chỉ MAC nguồn/đích và trailer FCS kiểm tra lỗi CRC. Packet là tầng 3, Segment tầng 4, Bit tầng 1.'],
 ['Trong mô hình TCP/IP 4 tầng, ba tầng OSI 5, 6, 7 được xử lý thế nào?',
  ['Giữ nguyên thành ba tầng riêng','Gộp thành một tầng Application',
   'Bỏ hẳn vì không cần thiết','Chuyển xuống tầng Transport'],1,
  'TCP/IP gộp Session, Presentation, Application của OSI thành một tầng Application; trong thực tế chức năng phiên/trình diễn thường nằm trong chính ứng dụng.'],
 ['Thứ tự đóng gói (encapsulation) khi dữ liệu đi xuống các tầng ở máy gửi là?',
  ['Data → Frame → Packet → Segment → Bit','Data → Packet → Segment → Frame → Bit',
   'Data → Segment → Packet → Frame → Bit','Data → Segment → Frame → Packet → Bit'],2,
  'Transport thêm header TCP thành segment, Network thêm header IP thành packet, Data Link thêm header Ethernet + FCS thành frame, Physical phát thành bit.'],
 ['Gói tin đi qua một router sang mạng khác (không có NAT). Địa chỉ nào thay đổi?',
  ['IP nguồn và IP đích','Địa chỉ MAC nguồn/đích — đóng frame mới cho liên kết kế tiếp',
   'Số cổng TCP','Cả IP lẫn số cổng'],1,
  'IP nguồn/đích giữ nguyên suốt hành trình; MAC chỉ có ý nghĩa trên một liên kết nên mỗi chặng router đóng frame mới với MAC của chặng đó.'],
 ['Switch tầng 2 học địa chỉ MAC bằng cách nào?',
  ['Hỏi router trong mạng','Ghi MAC nguồn của frame đi vào gắn với cổng vào đó',
   'Đọc địa chỉ IP đích trong packet','Quét toàn bộ mạng định kỳ'],1,
  'Learning: frame vào cổng nào thì switch ghi MAC nguồn gắn với cổng đó vào bảng MAC (CAM). MAC đích chưa biết thì flooding ra mọi cổng trừ cổng vào.'],
 ['MTU Ethernet 1500 byte, header IP và TCP mỗi cái 20 byte. MSS TCP điển hình là?',
  ['1500 byte','1480 byte','1460 byte','1518 byte'],2,
  'MSS = 1500 − 20 (IP) − 20 (TCP) = 1460 byte, đúng ví dụ trong bài.'],
 ['Liên kết dài 2000 km, tốc độ lan truyền 2×10⁸ m/s. Trễ lan truyền (propagation) xấp xỉ?',
  ['0,12 ms','1 ms','10 ms','100 ms'],2,
  'd_prop = 2.000.000 m / (2×10⁸ m/s) = 10 ms. Ở đường dài trễ lan truyền chiếm ưu thế; 0,12 ms là trễ truyền của gói 1500 byte ở 100 Mbps.'],
 ['Một máy mất mạng. Theo phương pháp bottom-up trong bài, kiểm tra gì trước?',
  ['Cài lại trình duyệt','Cáp, đèn link, sóng Wi-Fi — tầng 1 trước',
   'Đổi DNS server','Xóa bộ nhớ đệm trình duyệt'],1,
  'Bottom-up đi từ tầng 1 lên: vật lý (cáp/link) → MAC → IP/gateway → giao vận → ứng dụng, khoanh vùng sự cố theo tầng thay vì đoán.']
]},
{id:'l2',chapter:'Chương 2',title:'Địa chỉ IP & Subnetting',keys:['subnet','ip'],q:[
 ['Octet nhị phân 10101000 bằng bao nhiêu ở thập phân?',['168','172','160','192'],0,
  '128 + 32 + 8 = 168 (trọng số các bit: 128 64 32 16 8 4 2 1). 11000000 mới là 192.'],
 ['Mạng /26 có subnet mask và số host dùng được là?',
  ['255.255.255.128 và 126 host','255.255.255.192 và 62 host',
   '255.255.255.192 và 64 host','255.255.255.224 và 30 host'],1,
  '/26 còn 6 bit host: 2⁶ − 2 = 62 host (trừ network và broadcast); mask 255.255.255.192.'],
 ['Địa chỉ network của 192.168.10.77/26 là?',
  ['192.168.10.0','192.168.10.64','192.168.10.77','192.168.10.128'],1,
  'Block size = 256 − 192 = 64, các network là 0, 64, 128, 192. 77 nằm giữa 64 và 128 nên network là 192.168.10.64, broadcast .127.'],
 ['Máy tự nhận địa chỉ 169.254.x.x thường có nghĩa là gì?',
  ['Đang dùng địa chỉ private RFC 1918','Không nhận được địa chỉ từ DHCP (APIPA/link-local)',
   'Địa chỉ loopback','Địa chỉ multicast'],1,
  '169.254.0.0/16 là APIPA: máy tự gán khi DHCP không phản hồi. Loopback là 127.0.0.0/8, multicast 224.0.0.0/4.'],
 ['Khi chia mạng bằng VLSM, thứ tự cấp phát đúng là?',
  ['Mạng nhỏ trước để tiết kiệm','Theo thứ tự phòng ban đăng ký',
   'Sắp nhu cầu từ lớn đến nhỏ rồi cấp lần lượt','Cấp ngẫu nhiên miễn không chồng lấn'],2,
  'VLSM: liệt kê nhu cầu (kể cả liên kết điểm-điểm), sắp lớn → nhỏ, chọn prefix nhỏ nhất đủ host, cấp liên tục từ địa chỉ thấp. Cấp mạng nhỏ trước làm mạng lớn hết chỗ căn chỉnh.'],
 ['Gộp 192.168.0.0/24, 192.168.1.0/24, 192.168.2.0/24, 192.168.3.0/24 được tuyến nào?',
  ['192.168.0.0/23','192.168.0.0/22','192.168.0.0/21','192.168.0.0/24'],1,
  'Octet 3 là 0,1,2,3 — chung 6 bit đầu nên prefix chung = 16 + 6 = /22, bao trùm 192.168.0.0 – 192.168.3.255.'],
 ['Máy gửi cho một IP khác mạng của mình. Nó dùng ARP để hỏi MAC của ai?',
  ['MAC của chính IP đích','MAC của default gateway','MAC của DNS server','Không cần ARP'],1,
  'Khác mạng thì frame gửi cho default gateway, nên ARP lấy MAC của gateway. Gateway phải nằm cùng subnet với máy, nếu không máy không ARP được nó.'],
 ['Quy trình DORA của DHCP theo đúng thứ tự là?',
  ['Discover → Request → Offer → Acknowledge','Discover → Offer → Request → Acknowledge',
   'Offer → Discover → Acknowledge → Request','Request → Offer → Discover → Acknowledge'],1,
  'Discover (broadcast hỏi server) → Offer (đề nghị IP) → Request (chọn đề nghị) → Acknowledge (xác nhận lease). DHCP chạy UDP, server cổng 67, client 68.'],
 ['PAT (NAT overload) cho nhiều máy nội bộ dùng chung một IP public bằng cách nào?',
  ['Mỗi máy dùng vào một thời điểm khác nhau','Phân biệt các kết nối bằng số cổng nguồn',
   'Đổi địa chỉ MAC của từng máy','Chia IP public thành nhiều subnet'],1,
  'PAT ánh xạ nhiều địa chỉ private vào một IP public và phân biệt bằng số cổng nguồn — dạng NAT router gia đình đang dùng.'],
 ['Rút gọn IPv6 2001:0db8:0000:0000:0000:ff00:0042:8329 đúng là?',
  ['2001:db8::ff00:42:8329','2001:db8:0::ff00:42:8329',
   '2001:db8::ff00::8329','2001:0db8::ff00:0042:8329'],0,
  'Bỏ số 0 ở đầu mỗi nhóm và thay một chuỗi nhóm toàn 0 bằng :: — :: chỉ được dùng một lần trong một địa chỉ.']
]},
{id:'l3',chapter:'Chương 3',title:'Định tuyến: Tĩnh & Động',keys:['dinh tuyen'],q:[
 ['Routing và forwarding khác nhau ở điểm nào?',
  ['Routing xử lý từng gói, forwarding xây bảng định tuyến',
   'Routing xây bảng định tuyến (control plane), forwarding tra bảng chuyển từng gói (data plane)',
   'Hai từ này hoàn toàn đồng nghĩa','Forwarding chỉ xảy ra khi topology thay đổi'],1,
  'Routing học tuyến và tính đường tốt nhất khi cấu hình/topology đổi; forwarding làm với mỗi gói ở tốc độ rất cao, thường bằng phần cứng.'],
 ['Router giảm TTL và TTL thành 0. Nó làm gì?',
  ['Vẫn chuyển tiếp gói','Hủy gói và gửi ICMP Time Exceeded về nguồn',
   'Gửi ICMP Destination Unreachable','Đặt lại TTL = 255'],1,
  'TTL = 0 → hủy gói + ICMP Time Exceeded. Destination Unreachable là khi không có tuyến khớp và không có default route.'],
 ['Bảng có 0.0.0.0/0, 10.0.0.0/8, 10.1.0.0/16, 10.1.2.0/24. Gói tới 10.1.2.55 đi theo tuyến nào?',
  ['0.0.0.0/0','10.0.0.0/8','10.1.0.0/16','10.1.2.0/24'],3,
  'Longest prefix match: cả bốn tuyến đều khớp nhưng /24 cụ thể nhất nên thắng, bất kể metric hay AD.'],
 ['Cùng một prefix, một tuyến học từ OSPF (AD 110), một từ RIP (AD 120). Tuyến nào vào bảng?',
  ['RIP vì metric hop nhỏ hơn','OSPF vì AD thấp hơn','Cả hai, cân bằng tải','Tuyến học được trước'],1,
  'Cùng prefix nhưng khác nguồn thì AD thấp hơn thắng. Metric chỉ so sánh trong cùng một giao thức.'],
 ['Default route 0.0.0.0/0 thường dùng ở đâu?',
  ['Mọi router lõi của Internet','Router biên hoặc stub network chỉ có một lối ra',
   'Chỉ trên switch tầng 2','Thay cho bảng MAC'],1,
  '0.0.0.0/0 khớp mọi đích nên là "gateway of last resort" ở router biên/stub network; router lõi cần tuyến cụ thể.'],
 ['Floating static route hoạt động nhờ cơ chế nào?',
  ['Metric bằng 0','Đặt AD cao hơn tuyến chính để chỉ nổi lên khi tuyến chính biến mất',
   'Gửi cập nhật mỗi 30 giây','Ưu tiên prefix ngắn hơn'],1,
  'Ví dụ AD 200 > OSPF 110: bình thường dùng tuyến OSPF, mất tuyến chính thì tuyến tĩnh dự phòng mới được dùng.'],
 ['Metric của RIP và giới hạn của nó là?',
  ['Băng thông, tối đa 100 Mbps','Số hop, tối đa 15 — 16 nghĩa là không đến được',
   'Độ trễ, tối đa 255 ms','Cost, không giới hạn'],1,
  'RIP chỉ đếm hop và bỏ qua băng thông, nên đường 1 hop 56 kbps vẫn được ưu tiên hơn 2 hop gigabit; hội tụ chậm, cập nhật cả bảng mỗi 30 giây.'],
 ['Split horizon chống vòng lặp distance-vector bằng cách nào?',
  ['Không gửi lại thông tin về một route qua đúng cổng đã học route đó',
   'Tăng metric lên 16 cho mọi route','Chia mạng thành các area','Dùng TCP thay UDP'],0,
  'Split horizon cùng route poisoning, poison reverse, hold-down timer và triggered update khắc phục vấn đề "đếm đến vô cùng".'],
 ['Phát biểu nào đúng về OSPF?',
  ['Mỗi router chỉ biết tin đồn từ láng giềng',
   'Mọi router trong vùng có LSDB giống nhau và tự chạy Dijkstra, area 0 là bắt buộc',
   'Metric là số hop, AD 120','Chạy trên UDP cổng 520'],1,
  'OSPF là link-state: flood LSA để ai cũng có bản đồ đầy đủ, tự chạy SPF/Dijkstra; cost theo băng thông, AD 110, chạy trực tiếp trên IP (giao thức 89).'],
 ['BGP khác các IGP như OSPF ở điểm cốt lõi nào?',
  ['Là path-vector giữa các AS, chạy TCP 179, quyết định theo chính sách và AS-path',
   'Chỉ dùng trong một LAN','Metric là số hop tối đa 15','Không cần cấu hình láng giềng'],0,
  'BGP định tuyến giữa các hệ tự trị; mỗi route kèm danh sách AS đã đi qua để phát hiện vòng lặp và áp chính sách, láng giềng cấu hình tay.']
]},
{id:'l4',chapter:'Chương 4',title:'TCP vs UDP — Tầng Giao vận',keys:['tcp','udp'],q:[
 ['Hai tab trình duyệt cùng vào một web server cổng 443 vẫn là hai kết nối khác nhau nhờ đâu?',
  ['Khác địa chỉ MAC','Khác cổng nguồn trong bộ 5 thông tin (5-tuple)',
   'Khác tên miền','Server cấp mỗi tab một cổng đích riêng'],1,
  'Kết nối TCP định danh bởi giao thức, IP nguồn, cổng nguồn, IP đích, cổng đích. Cùng IP và cổng đích nhưng khác cổng nguồn là hai kết nối.'],
 ['Header UDP dài bao nhiêu và gồm những gì?',
  ['20 byte, có SEQ/ACK/cửa sổ','8 byte: cổng nguồn, cổng đích, độ dài, checksum',
   '8 byte, có cờ SYN/FIN','60 byte tối đa'],1,
  'UDP không kết nối, không xác nhận, không truyền lại nên header chỉ 8 byte; TCP tối thiểu 20, tối đa 60 byte.'],
 ['Bắt tay 3 bước: ISN client = 1000, ISN server = 5000. Gói SYN-ACK của server có SEQ/ACK là?',
  ['SEQ 5000, ACK 1000','SEQ 5000, ACK 1001','SEQ 5001, ACK 1001','SEQ 1001, ACK 5001'],1,
  'Cờ SYN tiêu tốn 1 số thứ tự dù không mang dữ liệu nên ACK = ISN + 1 = 1001; SEQ của server là ISN của nó, 5000.'],
 ['Client gửi 100 byte với SEQ = 1001 và server nhận đủ. Server trả ACK bao nhiêu, nghĩa là gì?',
  ['ACK 1001 — đã nhận byte 1001','ACK 1100 — byte cuối đã nhận',
   'ACK 1101 — đã nhận đủ tới 1100, mong byte 1101 tiếp theo','ACK 100 — số byte đã nhận'],2,
  'ACK tích lũy: ACK = n nghĩa là đã nhận đủ mọi byte đến n−1 và mong byte n tiếp theo.'],
 ['Nhận 3 ACK trùng lặp cho cùng một số, TCP làm gì?',
  ['Chờ hết RTO rồi mới gửi lại','Fast retransmit: gửi lại segment bị mất ngay',
   'Đóng kết nối bằng RST','Giảm cửa sổ nhận về 0'],1,
  '3 dup ACK cho thấy segment kế tiếp bị mất nhưng các segment sau vẫn đến, nên gửi lại ngay không chờ timeout.'],
 ['Kiểm soát lưu lượng (flow control) bảo vệ ai, bằng cơ chế nào?',
  ['Bảo vệ mạng, bằng cwnd','Bảo vệ bộ đệm bên nhận, bằng cửa sổ nhận rwnd',
   'Bảo vệ router, bằng TTL','Bảo vệ server DNS, bằng TTL bản ghi'],1,
  'Bên nhận thông báo rwnd trong mỗi segment; bên gửi không có quá rwnd byte chưa ACK. Bảo vệ mạng là việc của congestion control (cwnd).'],
 ['Liên kết 100 Mbps, RTT 40 ms. Bandwidth-Delay Product (BDP) xấp xỉ?',
  ['50.000 byte','500.000 byte','4.000.000 byte','64 KiB'],1,
  'BDP = 100.000.000 × 0,04 = 4.000.000 bit = 500.000 byte. Cửa sổ 64 KiB chỉ khai thác khoảng 13% đường truyền.'],
 ['Lượng dữ liệu TCP được gửi đi chưa ACK bị giới hạn bởi?',
  ['Chỉ rwnd','Chỉ cwnd','min(cwnd, rwnd)','Kích thước MTU'],2,
  'cwnd bảo vệ mạng, rwnd bảo vệ bên nhận; bên gửi phải tôn trọng cả hai nên lấy giá trị nhỏ hơn.'],
 ['Vì sao bên đóng kết nối trước phải chờ ở TIME_WAIT (2×MSL)?',
  ['Để tiết kiệm điện','Bảo đảm ACK cuối không bị mất và gói trễ của kết nối cũ không lẫn sang kết nối mới',
   'Để server kịp ghi log','Vì cổng nguồn bị khóa vĩnh viễn'],1,
  'TIME_WAIT thường 60–120 giây; nếu ACK cuối mất, bên kia gửi lại FIN và vẫn được trả lời.'],
 ['Gọi video thời gian thực thường chọn UDP vì sao?',
  ['UDP bảo đảm không mất gói nào','Gói đến trễ không còn giá trị — mất vài gói tốt hơn chờ truyền lại',
   'UDP có kiểm soát tắc nghẽn tốt hơn TCP','UDP mã hóa sẵn dữ liệu'],1,
  'Thời gian thực cần trễ thấp; truyền lại một khung hình đã qua là vô ích. Tải file, email, ngân hàng thì cần TCP vì phải đủ từng byte.']
]},
{id:'l5',chapter:'Chương 5',title:'DNS & HTTP — Tầng Ứng dụng',keys:['dns','http'],q:[
 ['Trong phân giải DNS, truy vấn nào là đệ quy, truy vấn nào là lặp (iterative)?',
  ['Client hỏi resolver là lặp; resolver hỏi root/TLD là đệ quy',
   'Client hỏi resolver là đệ quy; resolver hỏi root, TLD, authoritative là lặp',
   'Cả hai đều đệ quy','Cả hai đều lặp'],1,
  'Resolver phải trả cho client đáp án cuối cùng hoặc lỗi (đệ quy); root/TLD chỉ trả lời hoặc chỉ sang server khác (lặp).'],
 ['Bản ghi DNS nào chỉ máy chủ nhận mail, và số ưu tiên đọc thế nào?',
  ['A — số lớn ưu tiên hơn','MX — số nhỏ ưu tiên hơn','CNAME — không có ưu tiên','PTR — số nhỏ ưu tiên hơn'],1,
  'MX kèm độ ưu tiên, số nhỏ được ưu tiên hơn. A là tên → IPv4, AAAA → IPv6, CNAME là bí danh, PTR là phân giải ngược.'],
 ['DNS dùng UDP/53 cho truy vấn thường. Khi nào chuyển sang TCP/53?',
  ['Khi tên miền quá dài','Khi đáp án quá lớn (cờ TC) hoặc sao chép vùng giữa các server',
   'Khi truy vấn bản ghi AAAA','Không bao giờ'],1,
  'Đáp án bị cắt (truncated) hoặc zone transfer cần TCP; truy vấn ngắn một lượt thì UDP tránh được chi phí bắt tay.'],
 ['DNSSEC và DoH khác nhau ở điểm nào?',
  ['DNSSEC mã hóa truy vấn; DoH ký số bản ghi',
   'DNSSEC ký số để xác minh xác thực/toàn vẹn (không mã hóa); DoH mã hóa truy vấn client–resolver',
   'Cả hai chỉ là hai tên của một cơ chế','DNSSEC thay thế hoàn toàn DNS'],1,
  'DNSSEC chống cache poisoning bằng chữ ký số nhưng nội dung vẫn đọc được; DoT (853) và DoH (443) chống nghe lén trên đường đi.'],
 ['HTTP là giao thức không trạng thái (stateless) nghĩa là gì?',
  ['Server không lưu bất kỳ dữ liệu nào',
   'Mỗi request độc lập, server không tự nhớ request trước — muốn nhớ phải dùng cookie/token/session',
   'Không thể đăng nhập trên web','Mỗi request phải mở kết nối mới'],1,
  'Stateless giúp mở rộng dễ, còn trạng thái phiên được mang theo bằng cookie hoặc token ở mỗi request.'],
 ['Phương thức nào KHÔNG idempotent theo bảng trong bài?',
  ['GET','PUT','POST','DELETE'],2,
  'POST hai lần có thể tạo hai bản ghi. Xóa hai lần cùng tài nguyên vẫn là "đã xóa" nên DELETE idempotent; PUT thay thế toàn bộ cũng vậy.'],
 ['Phân biệt 401 và 403 đúng là?',
  ['401 là không có quyền, 403 là chưa đăng nhập',
   '401 là chưa xác thực/thông tin sai, 403 là biết bạn là ai nhưng không được phép',
   'Cả hai đều là lỗi server','403 là không tìm thấy tài nguyên'],1,
  '4xx là lỗi phía client: 404 Not Found, 429 Too Many Requests; 5xx mới là lỗi server.'],
 ['Trình duyệt gửi If-None-Match: "v1" và nội dung chưa đổi. Server trả gì?',
  ['200 kèm toàn bộ nội dung','304 Not Modified, không có body',
   '301 Moved Permanently','204 No Content kèm ETag mới'],1,
  'Request có điều kiện với ETag: chưa đổi thì 304 không body để tiết kiệm băng thông; đã đổi thì 200 kèm nội dung và ETag mới.'],
 ['HTTP/3 giải quyết hạn chế nào còn lại của HTTP/2?',
  ['HTTP/2 không nén header',
   'Head-of-line blocking ở mức TCP — HTTP/3 chạy QUIC trên UDP với các luồng độc lập',
   'HTTP/2 không hỗ trợ HTTPS','HTTP/2 mỗi request một kết nối'],1,
  'HTTP/2 ghép nhiều luồng trên một kết nối TCP nên mất một gói làm chậm mọi luồng. QUIC tách luồng, tích hợp TLS 1.3, bắt tay 1-RTT.'],
 ['Trong TLS, mã hóa bất đối xứng và đối xứng chia việc thế nào?',
  ['Bất đối xứng mã hóa toàn bộ dữ liệu vì an toàn hơn',
   'Bất đối xứng để trao đổi khóa và xác thực; đối xứng (AES, ChaCha20) mã hóa dữ liệu vì nhanh hơn nhiều',
   'Chỉ dùng đối xứng, khóa gửi kèm trong URL','Chỉ dùng bất đối xứng cho cả hai việc'],1,
  'TLS 1.3 bắt tay 1 RTT và có forward secrecy: lộ khóa riêng server sau này cũng không giải mã được các phiên cũ.']
]}
];

/* ---------------- Khớp bài <-> ngân hàng, cấu hình, di trú ---------------- */
LC.questionsFor=function(lesson){
  if(!lesson)return null;
  let bank=LC.BANK.find(b=>b.id===lesson.id);
  if(!bank){
    const t=normS(lesson.title||''),ch=normS(lesson.chapter||'');
    bank=LC.BANK.find(b=>t===normS(b.title))
      ||LC.BANK.find(b=>ch===normS(b.chapter)&&b.keys.every(k=>t.includes(k)));
  }
  if(!bank)return null;
  return bank.q.map(x=>({text:x[0],options:x[1],correct:x[2],explain:x[3]}));
};
/* ---------------- Ngân hàng hiệu lực: tùy chỉnh của GV > seed ---------------- */
LC.MAX_CUSTOM=10;
LC.ensureCustom=function(db){
  if(!db||(db.lcCustomQuestions&&typeof db.lcCustomQuestions==='object'
    &&!Array.isArray(db.lcCustomQuestions)))return false;
  db.lcCustomQuestions={};return true;
};
LC.customOf=function(db,lessonId){
  const all=(db&&db.lcCustomQuestions)||{};
  const list=all[lessonId];
  return Array.isArray(list)?list.filter(x=>x&&typeof x==='object'):[];
};
/* Một nguồn sự thật về "bài này kiểm tra bằng bộ câu nào":
   source 'custom'|'seed'|'none', questions đã chuẩn hóa về
   {text,options,correct,explain} (kèm id nếu là câu tùy chỉnh). */
LC.bankInfo=function(db,lesson){
  if(!lesson)return {source:'none',questions:[],seedAvailable:false};
  const seed=LC.questionsFor(lesson);
  const custom=LC.customOf(db,lesson.id);
  if(custom.length)return {source:'custom',seedAvailable:!!seed,
    questions:custom.map(x=>({id:x.id,text:String(x.q||''),
      options:Array.isArray(x.options)?x.options.map(String):[],
      correct:x.answer,explain:String(x.explain||'')}))};
  if(seed)return {source:'seed',seedAvailable:true,questions:seed};
  return {source:'none',questions:[],seedAvailable:false};
};
LC.cfg=function(db){
  const c=(db&&db.ngConfig)||{};
  const total=Math.max(1,Math.min(10,Math.round(+c.lessonQuizTotal)||10));
  return {total,pass:Math.max(1,Math.min(total,Math.round(+c.lessonPassScore)||7)),
    demoSkipEnabled:c.demoSkipEnabled!==false};
};
/* Ảnh chụp tiến độ cũ đúng một lần cho mỗi DB (xem quy tắc 3 ở đầu file). */
LC.snapshotLegacy=function(db){
  if(!db||(db.lcLegacy&&typeof db.lcLegacy==='object'&&!Array.isArray(db.lcLegacy)))return false;
  const out={};
  const slot=u=>out[u]||(out[u]={done:[],read:[]});
  (db.progress||[]).forEach(p=>{if(p.done&&p.userId&&p.lessonId&&!slot(p.userId).done.includes(p.lessonId))slot(p.userId).done.push(p.lessonId)});
  Object.entries(db.ustate||{}).forEach(([u,st])=>{
    Object.entries((st&&st.reads)||{}).forEach(([id,v])=>{if(+v>0&&!slot(u).read.includes(id))slot(u).read.push(id)});
  });
  db.lcLegacy=out;return true;
};
(function(){
  const _lcSeed=seedData;
  seedData=function(){const d=_lcSeed();LC.snapshotLegacy(d);LC.ensureCustom(d);return d};
  const _lcInit=initDb;
  initDb=function(){_lcInit();const db=NG.db();
    const a=LC.snapshotLegacy(db),b=LC.ensureCustom(db);
    if(a||b)NG.save(db)};
})();

/* ---------------- Trạng thái từng bài cho một người dùng ----------------
   Một nguồn sự thật duy nhất cho danh sách, trang bài học, trang kiểm
   tra và các hàm ghi — không nơi nào tự suy luận khóa riêng. */
LC.state=function(db,s){
  const lessons=db.lessons||[],cfg=LC.cfg(db);
  const student=!!s&&s.role==='student';
  const legacy=(student&&(db.lcLegacy||{})[s.id])||{done:[],read:[]};
  const reads=(student&&(((db.ustate||{})[s.id]||{}).reads))||{};
  let legacyMax=-1;
  lessons.forEach((l,i)=>{if((legacy.done||[]).includes(l.id)||(legacy.read||[]).includes(l.id))legacyMax=Math.max(legacyMax,i)});
  const rows=lessons.map((l,i)=>{
    const bank=LC.bankInfo(db,l);
    /* Đủ cfg.total câu mới mở kiểm tra; thiếu (GV đang soạn dở) thì
       quiz=null và qua bài bằng đọc/demo như bài chưa có kiểm tra. */
    const quiz=bank.questions.length>=cfg.total?bank.questions.slice(0,cfg.total):null;
    const quizInfo={source:bank.source,count:bank.questions.length,
      need:cfg.total,seedAvailable:bank.seedAvailable};
    const checks=student?(db.lessonChecks||[]).filter(c=>c.studentId===s.id&&c.lessonId===l.id)
      .sort((a,b)=>b.createdAt-a.createdAt):[];
    const skip=student?(db.lessonSkips||[]).find(x=>x.studentId===s.id&&x.lessonId===l.id)||null:null;
    const prog=student?(db.progress||[]).find(p=>p.userId===s.id&&p.lessonId===l.id)||null:null;
    const firstPass=checks.filter(c=>c.passed).slice(-1)[0]||null;
    const legacyDone=student&&(legacy.done||[]).includes(l.id);
    const readPct=Math.round(+reads[l.id]||0);
    const readDone=!!(prog&&prog.done)||readPct>=90;
    const by=firstPass?'passed':legacyDone?'legacy':skip?'skipped':(!quiz&&readDone)?'read':null;
    return {lesson:l,i,quiz,quizInfo,checks,skip,prog,firstPass,legacyDone,readPct,readDone,
      best:checks.length?Math.max(...checks.map(c=>c.score)):null,
      satisfied:!!by,by,
      completedAt:firstPass?firstPass.createdAt:skip?skip.createdAt
        :(legacyDone||(!quiz&&readDone))&&prog?(prog.completedAt||prog.createdAt||null):null,
      accessible:true,reason:''};
  });
  rows.forEach((r,i)=>{
    if(!student||i===0||i<=legacyMax||rows[i-1].satisfied)return;
    r.accessible=false;
    const p=rows[i-1];
    r.reason=p.quiz
      ?`Cần đạt bài kiểm tra của “${p.lesson.title}” (từ ${cfg.pass}/${cfg.total} câu)${cfg.demoSkipEnabled?' hoặc bỏ qua bản demo':''} để mở bài này.`
      :`Cần hoàn thành “${p.lesson.title}” (đánh dấu hoàn thành hoặc đọc từ 90%)${cfg.demoSkipEnabled?' hoặc bỏ qua bản demo':''} để mở bài này.`;
  });
  return rows;
};
LC.row=function(db,s,id){return LC.state(db,s).find(r=>r.lesson.id===id)||null};
LC.statusLabel=function(r,cfg){
  if(!r.accessible)return {cls:'lc-chip-lock',text:'Đang khóa'};
  if(r.firstPass)return {cls:'lc-chip-pass',text:`Kiểm tra: đạt ${r.best}/${cfg.total}`};
  if(r.legacyDone)return {cls:'lc-chip-legacy',text:'Tiến độ cũ được công nhận'};
  if(r.skip)return {cls:'lc-chip-skip',text:'Đã bỏ qua bản demo'};
  if(!r.quiz){
    if(r.satisfied)return {cls:'lc-chip-pass',text:'Đã hoàn thành đọc'};
    if(r.quizInfo&&r.quizInfo.count>0)
      return {cls:'lc-chip-todo',text:`Kiểm tra chưa đủ câu ${r.quizInfo.count}/${r.quizInfo.need}`};
    return {cls:'lc-chip-none',text:'Chưa có bài kiểm tra'};
  }
  if(r.checks.length)return {cls:'lc-chip-fail',text:`Chưa đạt · cao nhất ${r.best}/${cfg.total}`};
  return {cls:'lc-chip-todo',text:`Kiểm tra ${cfg.total} câu chưa làm`};
};

/* ---------------- Ghi dữ liệu: mọi đường đều kiểm quyền ở tầng hàm ---------------- */
LC.markDoneIn=function(db,s,id){
  const p=(db.progress=db.progress||[]).find(x=>x.userId===s.id&&x.lessonId===id);
  if(p){if(!p.done){p.done=true;p.completedAt=Date.now()}}
  else db.progress.push({id:uid(),userId:s.id,lessonId:id,done:true,createdAt:Date.now(),completedAt:Date.now()});
};
LC.markDone=function(s,id){
  if(!s||s.role!=='student')throw new Error('Chỉ sinh viên mới ghi tiến độ bài học.');
  NG.mutate(db=>{
    const r=LC.row(db,s,id);
    if(!r)throw new Error('Bài học không tồn tại.');
    if(!r.accessible)throw new Error('Bài học đang khóa. '+r.reason);
    LC.markDoneIn(db,s,id);
  });
};
LC.submit=function(s,id,answers){
  if(!s||s.role!=='student')throw new Error('Chỉ sinh viên mới nộp bài kiểm tra.');
  const rec=NG.mutate(db=>{
    const cfg=LC.cfg(db),rows=LC.state(db,s),r=rows.find(x=>x.lesson.id===id);
    if(!r)throw new Error('Bài học không tồn tại.');
    if(!r.accessible)throw new Error('Bài học đang khóa. '+r.reason);
    if(!r.quiz)throw new Error('Bài học này chưa có bài kiểm tra.');
    if(!Array.isArray(answers)||answers.length!==r.quiz.length)
      throw new Error('Bài nộp không đủ '+r.quiz.length+' câu.');
    const clean=answers.map((a,i)=>Number.isInteger(a)&&a>=0&&a<r.quiz[i].options.length?a:null);
    const score=clean.filter((a,i)=>a===r.quiz[i].correct).length;
    const passed=score>=cfg.pass,first=passed&&!r.firstPass;
    /* Chụp nguyên văn đề đã làm: GV sửa/xóa câu sau này không làm
       lịch sử lệch nghĩa (answers chỉ là chỉ số phương án). */
    const out={id:uid(),studentId:s.id,lessonId:id,score,total:r.quiz.length,
      passed,answers:clean,createdAt:Date.now(),qSource:r.quizInfo.source,
      qSnapshot:r.quiz.map(q=>({text:q.text,options:[...q.options],
        correct:q.correct,explain:q.explain}))};
    db.lessonChecks.push(out);
    if(passed)LC.markDoneIn(db,s,id);
    if(first){
      const next=rows[r.i+1];
      NG.notify(s.id,'lesson',`Đạt bài kiểm tra: ${r.lesson.title}`,
        `${score}/${r.quiz.length} câu đúng (cần từ ${cfg.pass}).`+(next?` Bài “${next.lesson.title}” đã mở khóa.`:' Bạn đã qua bài cuối của lộ trình.'),
        next?'lesson/'+next.lesson.id:'lessons',db);
    }
    return out;
  });
  if(typeof updateBell==='function')updateBell();
  return rec;
};
LC.skip=function(s,id){
  if(!s||s.role!=='student')throw new Error('Chỉ sinh viên mới bỏ qua bản demo.');
  return NG.mutate(db=>{
    if(!LC.cfg(db).demoSkipEnabled)throw new Error('Tính năng bỏ qua bản demo đang tắt.');
    const r=LC.row(db,s,id);
    if(!r)throw new Error('Bài học không tồn tại.');
    if(!r.accessible)throw new Error('Bài học đang khóa. '+r.reason);
    if(r.skip)return r.skip;
    if(r.satisfied)throw new Error('Bài này đã qua rồi, không cần bỏ qua.');
    const rec={id:uid(),studentId:s.id,lessonId:id,createdAt:Date.now()};
    db.lessonSkips.push(rec);return rec;
  });
};
LC.draftKey=(s,id)=>'netwiz_lc_draft_'+s.id+'_'+id;
LC.loadDraft=function(s,id,total){
  try{
    const a=JSON.parse(sessionStorage.getItem(LC.draftKey(s,id))||'null');
    if(Array.isArray(a)&&a.length===total)return a.map(x=>Number.isInteger(x)?x:null);
  }catch(e){}
  return Array(total).fill(null);
};
LC.saveDraft=function(s,id,a){try{sessionStorage.setItem(LC.draftKey(s,id),JSON.stringify(a))}catch(e){}};
LC.clearDraft=function(s,id){try{sessionStorage.removeItem(LC.draftKey(s,id))}catch(e){}};

/* ---------------- Mảnh giao diện dùng chung ---------------- */
LC.lockedHtml=function(r,rows){
  const prev=rows[r.i-1];
  return `<section class="card lc-locked-page" data-lc-locked="${esc(r.lesson.id)}" aria-labelledby="lc-lock-title">
    <div class="lc-lock-ico">${icon('lock')}</div>
    <span class="badge badge-amber">Bài học đang khóa</span>
    <h2 id="lc-lock-title">${esc(r.lesson.title)}</h2>
    <p class="lc-lock-reason">${esc(r.reason)}</p>
    <p class="small text-muted">Lộ trình học theo thứ tự: đọc lý thuyết và PDF, hoàn thành bài, rồi làm kiểm tra cuối bài. Nội dung bài đang khóa không được tải xuống trang này.</p>
    <div class="lc-actions lc-actions-center">
      ${prev?`<button class="btn btn-primary" data-lc-go="lesson/${esc(prev.lesson.id)}">${icon('book')} Học bài trước: ${esc(prev.lesson.title)}</button>`:''}
      <button class="btn btn-ghost" data-lc-go="lessons">${icon('arrowL')} Danh sách bài học</button>
    </div></section>`;
};
LC.bindGo=function(root){
  $$('[data-lc-go]',root||document).forEach(b=>b.onclick=()=>nav(b.dataset.lcGo));
};
LC.historyHtml=function(r){
  if(!r.checks.length)return `<div class="lc-empty">${icon('inbox')}<span>Chưa có lần làm nào. Điểm và thời gian từng lần nộp sẽ hiện ở đây.</span></div>`;
  return `<div class="lc-history">${r.checks.map((c,i)=>`
    <div class="lc-history-row">
      <span class="lc-history-score ${c.passed?'is-pass':'is-fail'}">${c.score}/${c.total}</span>
      <span class="lc-history-meta"><b>Lần ${r.checks.length-i} · ${c.passed?'Đạt':'Chưa đạt'}</b>
      <small>${NG.fmtDateTime(c.createdAt)} (giờ Việt Nam)</small></span>
      <button class="btn btn-ghost btn-sm" data-lc-review="${esc(c.id)}">${icon('eye')} Xem lại</button>
    </div>`).join('')}</div>`;
};
LC.skipBtnHtml=function(r,cfg){
  return cfg.demoSkipEnabled&&!r.satisfied
    ?`<button class="btn btn-ghost btn-sm lc-skip-btn" data-lc-skip="${esc(r.lesson.id)}" title="Chỉ dành cho bản demo: mở bài tiếp theo mà không ghi điểm">Bỏ qua (Demo)</button>`:'';
};
LC.confirmSkip=function(s,id,after){
  const db=NG.db(),rows=LC.state(db,s),r=rows.find(x=>x.lesson.id===id);
  if(!r)return;
  const next=rows[r.i+1];
  const m=openModal(`
    <div class="modal-head"><h3>Bỏ qua bài này (bản demo)?</h3><button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div>
    <div class="modal-body lc-modal-body">
      <p>Đây là đường tắt <b>chỉ dành cho bản demo</b> để xem nhanh ${next?`bài “<b>${esc(next.lesson.title)}</b>”`:'phần còn lại của lộ trình'}.</p>
      <ul class="lc-skip-rules">
        <li>Trạng thái ghi là <b>“Đã bỏ qua bản demo”</b>, kèm thời gian.</li>
        <li><b>Không cộng điểm, không tính đạt</b> và không đánh dấu hoàn thành bài.</li>
        <li>Bạn vẫn quay lại đọc và làm bài kiểm tra thật bất cứ lúc nào.</li>
      </ul>
    </div>
    <div class="modal-foot"><button class="btn btn-ghost" data-close>Học tiếp</button>
    <button class="btn btn-primary" id="lc-skip-yes">Bỏ qua (Demo)</button></div>`);
  $('#lc-skip-yes',m).onclick=()=>{
    try{LC.skip(s,id);closeModal();toast('Đã bỏ qua bản demo — không ghi điểm, không tính đạt','info');after&&after()}
    catch(e){closeModal();toast(e.message,'error')}
  };
};
LC.bindSkip=function(root,s,after){
  $$('[data-lc-skip]',root).forEach(b=>b.onclick=e=>{e.stopPropagation();LC.confirmSkip(s,b.dataset.lcSkip,after)});
};

/* ---------------- Trang kiểm tra #/lesson-check/:id ---------------- */
LC.checkPage=function(root,s,id){
  let mode='intro',idx=0,answers=null,result=null;
  const fresh=()=>{const db=NG.db();return {db,cfg:LC.cfg(db),rows:LC.state(db,s)}};
  const draw=()=>{
    try{
      const {cfg,rows}=fresh(),r=rows.find(x=>x.lesson.id===id);
      if(!r){root.innerHTML=`<div class="card">${emptyHtml('Bài học không tồn tại','Có thể đã bị xóa bởi giảng viên.')}<div class="lc-actions"><button class="btn btn-ghost" data-lc-go="lessons">${icon('arrowL')} Danh sách bài học</button></div></div>`;LC.bindGo(root);return}
      if(!r.accessible){root.innerHTML=LC.lockedHtml(r,rows);LC.bindGo(root);return}
      if(mode==='result'&&result){drawResult(r,cfg,rows);return}
      if(!r.quiz){drawNoQuiz(r,cfg,rows);return}
      if(mode==='quiz')drawQuiz(r,cfg);
      else drawIntro(r,cfg,rows);
    }catch(e){
      root.innerHTML=`<div class="card"><div class="empty">${icon('alert')}<b>Không tải được bài kiểm tra</b><span class="small">${esc(e.message||'Lỗi không xác định')}</span><button class="btn btn-primary btn-sm" id="lc-retry-load">${icon('refresh')} Thử lại</button></div></div>`;
      const b=$('#lc-retry-load',root);if(b)b.onclick=draw;
    }
  };
  const head=r=>`<div class="page-head"><div>
      <button class="btn btn-ghost btn-sm mb" data-lc-go="lesson/${esc(id)}">${icon('arrowL')} Quay lại bài học</button>
      <h2>Kiểm tra cuối bài</h2><p>${esc(r.lesson.chapter)} · ${esc(r.lesson.title)}</p></div></div>`;
  const startQuiz=r=>{
    try{
      if(!(r.prog&&r.prog.done))LC.markDone(s,id);
      answers=LC.loadDraft(s,id,r.quiz.length);idx=0;mode='quiz';draw();
    }catch(e){toast(e.message,'error')}
  };
  function drawNoQuiz(r,cfg,rows){
    const next=rows[r.i+1];
    root.innerHTML=head(r)+`<section class="card lc-card">
      <div class="card-title">${icon('quiz')} ${r.quizInfo.count>0?'Bài kiểm tra chưa đủ câu':'Bài này chưa có bài kiểm tra'}</div>
      ${r.quizInfo.count>0
        ?`<p class="lc-note">Giảng viên đang soạn bộ câu hỏi cho bài này, hiện có <b>${r.quizInfo.count}/${r.quizInfo.need} câu</b> — chưa đủ ${r.quizInfo.need} câu nên bài kiểm tra <b>chưa mở</b>. Hệ thống không mượn câu hỏi của bài khác để lấp chỗ trống.</p>`
        :`<p class="lc-note">Hệ thống <b>chưa có bộ câu hỏi riêng cho bài này</b>, nên không dùng câu hỏi của bài khác thay thế.</p>`}
      <p class="lc-note">Quy tắc qua bài: <b>đánh dấu hoàn thành</b> hoặc <b>đọc từ 90%</b> (hiện tại ${r.readPct}%)${cfg.demoSkipEnabled?', hoặc bỏ qua bản demo':''}. Bạn không bị khóa cứng ở bài này.</p>
      ${r.satisfied?`<p class="lc-banner is-pass">${icon('check')} ${r.skip?'Đã bỏ qua bản demo':'Đã hoàn thành đọc'}${r.completedAt?' · '+NG.fmtDateTime(r.completedAt):''}${next?` — bài “${esc(next.lesson.title)}” đã mở.`:''}</p>`:''}
      <div class="lc-actions">
        ${r.satisfied?'':`<button class="btn btn-primary" id="lc-mark-done">${icon('check')} Đánh dấu hoàn thành</button>`}
        <button class="btn btn-ghost" data-lc-go="lesson/${esc(id)}">${icon('book')} Đọc bài học</button>
        ${r.satisfied&&next?`<button class="btn btn-primary" data-lc-go="lesson/${esc(next.lesson.id)}">Bài tiếp theo ${icon('arrowR')}</button>`:''}
        <span class="lc-spacer"></span>${LC.skipBtnHtml(r,cfg)}
      </div></section>`
      +(r.checks.length?`<section class="card lc-card"><div class="card-title">${icon('clock')} Lịch sử điểm</div>
        <p class="small text-muted">Các lần làm trước vẫn xem lại được đúng đề đã làm, kể cả khi bộ câu hỏi hiện tại đang được soạn lại.</p>
        ${LC.historyHtml(r)}</section>`:'');
    LC.bindGo(root);LC.bindSkip(root,s,draw);
    $$('[data-lc-review]',root).forEach(b=>b.onclick=()=>{
      result=r.checks.find(c=>c.id===b.dataset.lcReview);mode='result';draw();
    });
    const b=$('#lc-mark-done',root);
    if(b)b.onclick=()=>{try{LC.markDone(s,id);toast('Đã hoàn thành bài học','success');draw()}catch(e){toast(e.message,'error')}};
  }
  function drawIntro(r,cfg,rows){
    const next=rows[r.i+1],st=LC.statusLabel(r,cfg);
    const draft=LC.loadDraft(s,id,r.quiz.length),draftN=draft.filter(a=>a!==null).length;
    root.innerHTML=head(r)+`
    <section class="card lc-card lc-hero">
      <div class="lc-hero-main">
        <span class="lc-chip ${st.cls}">${esc(st.text)}</span>
        <h3>${cfg.total} câu trắc nghiệm · đạt từ ${cfg.pass}/${cfg.total}</h3>
        <p class="lc-note">Câu hỏi soạn từ nội dung của chính bài “${esc(r.lesson.title)}”, mỗi câu 4 phương án và có giải thích sau khi nộp. Không giới hạn thời gian, làm lại được nhiều lần; mọi lần nộp đều được lưu.</p>
        ${r.firstPass?`<p class="lc-banner is-pass">${icon('check')} Đã đạt · điểm cao nhất ${r.best}/${cfg.total} · hoàn thành ${NG.fmtDateTime(r.completedAt)}${next?` — “${esc(next.lesson.title)}” đã mở khóa.`:''}</p>`
          :r.legacyDone?`<p class="lc-banner is-legacy">${icon('check')} Bạn đã hoàn thành bài này trước khi có bài kiểm tra, nên tiến độ cũ được công nhận${next?` và “${esc(next.lesson.title)}” đã mở`:''}. Làm kiểm tra ở đây là tự nguyện để tự đánh giá.</p>`
          :r.skip?`<p class="lc-banner is-skip">${icon('alert')} Đã bỏ qua bản demo · ${NG.fmtDateTime(r.skip.createdAt)} — không có điểm và không tính đạt. Làm bài kiểm tra thật ở đây bất cứ lúc nào.</p>`
          :r.checks.length?`<p class="lc-banner is-fail">${icon('alert')} Lần gần nhất ${r.checks[0].score}/${cfg.total}, chưa đạt mức ${cfg.pass}/${cfg.total}${next?` nên “${esc(next.lesson.title)}” vẫn đang khóa`:''}. Đọc lại phần giải thích rồi làm lại nhé.</p>`:''}
        ${draftN?`<p class="small text-muted">Có bản nháp chưa nộp: đã trả lời ${draftN}/${cfg.total} câu trong phiên trình duyệt này.</p>`:''}
        <div class="lc-actions">
          <button class="btn btn-primary" id="lc-start">${icon('play')} ${draftN?'Làm tiếp bản nháp':r.checks.length?'Làm lại bài kiểm tra':(r.prog&&r.prog.done)?'Bắt đầu kiểm tra':'Đã đọc xong — bắt đầu kiểm tra'}</button>
          ${r.satisfied&&next?`<button class="btn btn-soft" data-lc-go="lesson/${esc(next.lesson.id)}">Bài tiếp theo ${icon('arrowR')}</button>`:''}
          <span class="lc-spacer"></span>${LC.skipBtnHtml(r,cfg)}
        </div>
        ${!(r.prog&&r.prog.done)&&!r.satisfied?'<p class="small text-muted lc-fineprint">Bấm bắt đầu cũng ghi nhận bạn đã hoàn thành phần đọc của bài này. Chỉ điểm kiểm tra mới mở bài tiếp theo.</p>':''}
      </div>
      <dl class="lc-facts">
        <div><dt>Số câu</dt><dd>${cfg.total}</dd></div>
        <div><dt>Mức đạt</dt><dd>${cfg.pass}/${cfg.total}</dd></div>
        <div><dt>Lần đã làm</dt><dd>${r.checks.length}</dd></div>
        <div><dt>Điểm cao nhất</dt><dd>${r.best===null?'—':r.best+'/'+cfg.total}</dd></div>
      </dl>
    </section>
    <section class="card lc-card"><div class="card-title">${icon('clock')} Lịch sử điểm</div>${LC.historyHtml(r)}</section>`;
    LC.bindGo(root);LC.bindSkip(root,s,draw);
    $('#lc-start',root).onclick=()=>startQuiz(r);
    $$('[data-lc-review]',root).forEach(b=>b.onclick=()=>{
      result=r.checks.find(c=>c.id===b.dataset.lcReview);mode='result';draw();
    });
  }
  function drawQuiz(r,cfg){
    const total=r.quiz.length,q=r.quiz[idx];
    const doneN=answers.filter(a=>a!==null).length;
    root.innerHTML=head(r)+`
    <section class="card lc-card" aria-labelledby="lc-q-title">
      <div class="lc-quiz-top">
        <b>Câu ${idx+1} / ${total}</b>
        <span class="small text-muted">Đã trả lời ${doneN}/${total} · đạt từ ${cfg.pass}/${total}</span>
      </div>
      <progress class="lc-bar" max="${total}" value="${doneN}" aria-label="Đã trả lời ${doneN} trên ${total} câu"></progress>
      <nav class="lc-palette" aria-label="Điều hướng câu hỏi">${r.quiz.map((_,i)=>`
        <button type="button" class="lc-dot ${answers[i]!==null?'is-done':''} ${i===idx?'is-current':''}" data-lc-q="${i}"
          aria-label="Câu ${i+1}${answers[i]!==null?', đã trả lời':', chưa trả lời'}" ${i===idx?'aria-current="true"':''}>${i+1}</button>`).join('')}
      </nav>
      <h3 class="lc-question" id="lc-q-title">${esc(q.text)}</h3>
      <div class="lc-options" role="radiogroup" aria-label="Các phương án">${q.options.map((o,i)=>`
        <button type="button" class="lc-option ${answers[idx]===i?'is-picked':''}" data-lc-opt="${i}" role="radio" aria-checked="${answers[idx]===i}">
          <span class="lc-opt-key">${'ABCD'[i]}</span><span>${esc(o)}</span>
        </button>`).join('')}
      </div>
      <div class="lc-actions lc-quiz-nav">
        <button class="btn btn-ghost" id="lc-prev" ${idx===0?'disabled':''}>${icon('arrowL')} Câu trước</button>
        <button class="btn btn-ghost" id="lc-next" ${idx===total-1?'disabled':''}>Câu tiếp ${icon('arrowR')}</button>
        <span class="lc-spacer"></span>
        <button class="btn btn-ghost btn-sm" id="lc-quit">Thoát (giữ bản nháp)</button>
        <button class="btn btn-primary" id="lc-submit">${icon('send')} Nộp bài</button>
      </div>
    </section>`;
    LC.bindGo(root);
    $$('[data-lc-q]',root).forEach(b=>b.onclick=()=>{idx=+b.dataset.lcQ;draw()});
    $$('[data-lc-opt]',root).forEach(b=>b.onclick=()=>{
      answers[idx]=+b.dataset.lcOpt;LC.saveDraft(s,id,answers);draw();
    });
    $('#lc-prev',root).onclick=()=>{if(idx>0){idx--;draw()}};
    $('#lc-next',root).onclick=()=>{if(idx<total-1){idx++;draw()}};
    $('#lc-quit',root).onclick=()=>{mode='intro';draw()};
    $('#lc-submit',root).onclick=()=>{
      const missing=answers.map((a,i)=>a===null?i+1:null).filter(Boolean);
      if(!missing.length)return submit();
      const m=openModal(`
        <div class="modal-head"><h3>Còn ${missing.length} câu chưa trả lời</h3><button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div>
        <div class="modal-body lc-modal-body"><p>Bạn chưa trả lời câu <b>${missing.join(', ')}</b>. Câu bỏ trống tính là sai và lần nộp này vẫn được lưu vào lịch sử.</p></div>
        <div class="modal-foot"><button class="btn btn-ghost" id="lc-back-missing">Làm tiếp câu ${missing[0]}</button>
        <button class="btn btn-primary" id="lc-submit-anyway">Vẫn nộp bài</button></div>`);
      $('#lc-back-missing',m).onclick=()=>{closeModal();idx=missing[0]-1;draw()};
      $('#lc-submit-anyway',m).onclick=()=>{closeModal();submit()};
    };
    function submit(){
      const btn=$('#lc-submit',root);if(btn){btn.disabled=true;btn.textContent='Đang chấm bài…'}
      try{
        result=LC.submit(s,id,answers);LC.clearDraft(s,id);answers=null;mode='result';draw();
        toast(result.passed?`Đạt ${result.score}/${result.total} — chúc mừng!`:`${result.score}/${result.total} — chưa đạt, xem giải thích rồi làm lại nhé`,result.passed?'success':'info');
      }catch(e){toast(e.message,'error');draw()}
    }
  }
  function drawResult(r,cfg,rows){
    const c=result,next=rows[r.i+1];
    /* Ưu tiên bản chụp đề lúc nộp; bản ghi cũ không có snapshot thì
       theo ngân hàng hiện tại và nói rõ có thể lệch. Ngân hàng hiện
       tại cũng không còn (GV xóa câu) thì chỉ hiện điểm, không bịa. */
    const snap=Array.isArray(c.qSnapshot)&&c.qSnapshot.length===c.answers.length
      &&c.qSnapshot.every(q=>q&&Array.isArray(q.options))?c.qSnapshot:null;
    const qs=snap||r.quiz;
    const wrong=qs?c.answers.filter((a,i)=>a!==null&&qs[i]&&a!==qs[i].correct).length:0;
    const blank=c.answers.filter(a=>a===null).length;
    root.innerHTML=head(r)+`
    <section class="card lc-card lc-result ${c.passed?'is-pass':'is-fail'}">
      <div class="lc-score"><b>${c.score}<small>/${c.total}</small></b><span>${c.passed?'ĐẠT':'CHƯA ĐẠT'}</span></div>
      <div class="lc-result-main">
        <h3>${c.passed?'Bạn đã qua bài kiểm tra này':'Chưa đạt mức '+cfg.pass+'/'+cfg.total}</h3>
        <p class="lc-note">${c.score} câu đúng · ${wrong} câu sai${blank?` · ${blank} câu bỏ trống`:''} · nộp ${NG.fmtDateTime(c.createdAt)} (giờ Việt Nam).</p>
        <p class="lc-note">${c.passed
          ?(next?`Bài “<b>${esc(next.lesson.title)}</b>” đã mở khóa.`:'Đây là bài cuối của lộ trình — bạn đã hoàn thành toàn bộ.')
          :(r.satisfied?'Bài này trước đó đã qua bằng tiến độ cũ hoặc bản demo nên lộ trình không bị khóa lại; lần làm này chỉ để tự đánh giá.'
            :(next?`Bài “<b>${esc(next.lesson.title)}</b>” vẫn đang khóa. Đọc giải thích bên dưới, ôn lại bài học rồi làm lại — không giới hạn số lần.`:'Đọc giải thích bên dưới rồi làm lại — không giới hạn số lần.'))}</p>
        <progress class="lc-bar" max="${c.total}" value="${c.score}" aria-label="Điểm ${c.score} trên ${c.total}"></progress>
        <div class="lc-actions">
          ${c.passed&&next?`<button class="btn btn-primary" data-lc-go="lesson/${esc(next.lesson.id)}">Học bài tiếp theo ${icon('arrowR')}</button>`:''}
          ${r.quiz?`<button class="btn ${c.passed?'btn-soft':'btn-primary'}" id="lc-again">${icon('refresh')} Làm lại</button>`:''}
          <button class="btn btn-ghost" data-lc-go="lesson/${esc(id)}">${icon('book')} Ôn lại bài học</button>
          <button class="btn btn-ghost" id="lc-to-intro">Lịch sử điểm</button>
          <span class="lc-spacer"></span>${LC.skipBtnHtml(r,cfg)}
        </div>
      </div>
    </section>
    <section class="card lc-card"><div class="card-title">${icon('quiz')} Giải thích từng câu</div>
      ${snap?'':qs?`<p class="lc-banner is-skip">${icon('alert')} Lần làm này có trước khi hệ thống lưu bản chụp câu hỏi, nên phần dưới hiển thị theo ngân hàng hiện tại và có thể khác đề bạn đã làm.</p>`
        :`<p class="lc-banner is-skip">${icon('alert')} Lần làm này có trước khi hệ thống lưu bản chụp câu hỏi và ngân hàng hiện tại không còn đủ câu, nên không hiển thị lại được từng câu. Điểm ${c.score}/${c.total} ở trên vẫn là kết quả đã lưu.</p>`}
      <div class="lc-review">${(qs||[]).map((q,i)=>{
        const a=c.answers[i],ok=a===q.correct;
        return `<article class="lc-review-item ${ok?'is-pass':'is-fail'}">
          <h4><span class="lc-review-mark">${icon(ok?'check':'x')}</span> Câu ${i+1}. ${esc(q.text)}</h4>
          <p class="lc-answer ${ok?'is-right':'is-wrong'}">Bạn chọn: ${a===null?'<b>bỏ trống</b>':`<b>${'ABCD'[a]}. ${esc(q.options[a])}</b>`}</p>
          ${ok?'':`<p class="lc-answer is-right">Đáp án đúng: <b>${'ABCD'[q.correct]}. ${esc(q.options[q.correct])}</b></p>`}
          <p class="lc-explain">${esc(q.explain)}</p>
        </article>`}).join('')}
      </div>
    </section>`;
    LC.bindGo(root);LC.bindSkip(root,s,()=>{mode='intro';draw()});
    const again=$('#lc-again',root);
    if(again)again.onclick=()=>{LC.clearDraft(s,id);answers=Array(r.quiz.length).fill(null);idx=0;mode='quiz';draw()};
    $('#lc-to-intro',root).onclick=()=>{mode='intro';draw()};
  }
  draw();
};
NG.registerRoute('lesson-check',{
  roles:['student'],hidden:true,title:'Kiểm tra cuối bài',icon:'quiz',
  view:async()=>`<div id="lc-root"><div class="card lc-card" aria-busy="true"><p class="lc-note">Đang tải bài kiểm tra…</p></div></div>`,
  bind:async(id,s)=>{const root=$('#lc-root');if(root){root.dataset.lesson=id;LC.checkPage(root,s,id)}}
});

/* ---------------- Thẻ kiểm tra trong trang bài học ---------------- */
LC.lessonCardHtml=function(r,cfg,rows){
  const next=rows[r.i+1],st=LC.statusLabel(r,cfg);
  if(!r.quiz)return `
    <div class="lc-card-head"><div class="card-title">${icon('quiz')} Kiểm tra cuối bài</div><span class="lc-chip ${st.cls}">${esc(st.text)}</span></div>
    ${r.quizInfo.count>0
      ?`<p class="lc-note">Giảng viên đang soạn bộ câu hỏi cho bài này: <b>${r.quizInfo.count}/${r.quizInfo.need} câu</b> — chưa đủ ${r.quizInfo.need} câu nên bài kiểm tra <b>chưa mở</b>, và hệ thống không mượn câu hỏi của bài khác.</p>`
      :`<p class="lc-note">Bài này <b>chưa có bài kiểm tra</b> (hệ thống chưa có bộ câu hỏi riêng cho bài nên không mượn câu hỏi của bài khác).</p>`}
    <p class="lc-note">Quy tắc qua bài: đánh dấu hoàn thành hoặc đọc từ 90% (hiện tại ${r.readPct}%)${cfg.demoSkipEnabled?', hoặc bỏ qua bản demo':''}${next?` — khi đó “${esc(next.lesson.title)}” sẽ mở`:''}.</p>
    ${r.satisfied?`<p class="lc-banner ${r.skip?'is-skip':'is-pass'}">${icon(r.skip?'alert':'check')} ${r.skip?'Đã bỏ qua bản demo — không ghi điểm, không tính đạt':'Đã hoàn thành đọc'}${r.completedAt?' · '+NG.fmtDateTime(r.completedAt):''}</p>`:''}
    <div class="lc-actions">
      ${r.satisfied?'':`<button class="btn btn-primary" id="lc-card-done">${icon('check')} Đánh dấu hoàn thành</button>`}
      ${r.checks.length?`<button class="btn btn-soft" data-lc-go="lesson-check/${esc(r.lesson.id)}">${icon('clock')} Xem lịch sử điểm (${r.checks.length} lần)</button>`:''}
      ${r.satisfied&&next?`<button class="btn btn-primary" data-lc-go="lesson/${esc(next.lesson.id)}">Bài tiếp theo ${icon('arrowR')}</button>`:''}
      <span class="lc-spacer"></span>${LC.skipBtnHtml(r,cfg)}
    </div>`;
  return `
    <div class="lc-card-head"><div class="card-title">${icon('quiz')} Kiểm tra cuối bài · ${cfg.total} câu</div><span class="lc-chip ${st.cls}">${esc(st.text)}</span></div>
    <p class="lc-note">Đọc xong lý thuyết và PDF ở trên, làm ${cfg.total} câu trắc nghiệm của chính bài này. Đạt từ <b>${cfg.pass}/${cfg.total}</b> là ${next?`mở khóa “<b>${esc(next.lesson.title)}</b>”`:'hoàn thành lộ trình'}; có giải thích từng câu và làm lại được nhiều lần.</p>
    ${r.firstPass?`<p class="lc-banner is-pass">${icon('check')} Đã đạt · điểm cao nhất ${r.best}/${cfg.total} · hoàn thành ${NG.fmtDateTime(r.completedAt)}</p>`
      :r.legacyDone?`<p class="lc-banner is-legacy">${icon('check')} Tiến độ cũ được công nhận: bạn đã hoàn thành bài này trước khi có bài kiểm tra nên không bị khóa ngược. Làm kiểm tra là tự nguyện.</p>`
      :r.skip?`<p class="lc-banner is-skip">${icon('alert')} Đã bỏ qua bản demo · ${NG.fmtDateTime(r.skip.createdAt)} — không có điểm, không tính đạt.</p>`
      :r.checks.length?`<p class="lc-banner is-fail">${icon('alert')} Lần gần nhất ${r.checks[0].score}/${cfg.total} · ${NG.fmtDateTime(r.checks[0].createdAt)} — cần từ ${cfg.pass}/${cfg.total} để mở bài tiếp.</p>`:''}
    <div class="lc-actions">
      <button class="btn btn-primary" data-lc-go="lesson-check/${esc(r.lesson.id)}">${icon('play')} ${r.checks.length?'Làm lại / xem lịch sử điểm':'Làm bài kiểm tra'}</button>
      ${r.satisfied&&next?`<button class="btn btn-soft" data-lc-go="lesson/${esc(next.lesson.id)}">Bài tiếp theo ${icon('arrowR')}</button>`:''}
      <span class="lc-spacer"></span>${LC.skipBtnHtml(r,cfg)}
    </div>
    ${r.checks.length?`<p class="small text-muted lc-fineprint">Đã làm ${r.checks.length} lần · điểm cao nhất ${r.best}/${cfg.total}. Lịch sử đầy đủ và giải thích từng lần nằm trong trang kiểm tra.</p>`:''}`;
};

/* ---------------- Bọc trang bài học + danh sách (không sửa file cũ) ---------------- */
(function(){
  const _lcLessonView=VIEWS.lesson,_lcLessonBind=BINDS.lesson;
  VIEWS.lesson=async(id,s)=>{
    if(s&&s.role==='student'){
      const db=NG.db(),rows=LC.state(db,s),r=rows.find(x=>x.lesson.id===id);
      if(r&&!r.accessible)return LC.lockedHtml(r,rows);
    }
    return _lcLessonView(id,s);
  };
  BINDS.lesson=async(id,s)=>{
    if(s&&s.role==='student'){
      const db=NG.db(),r=LC.row(db,s,id);
      if(r&&!r.accessible){LC.bindGo($('#view'));return}
    }
    await _lcLessonBind(id,s);
    if(!s||s.role!=='student'||!$('.lesson-content'))return;
    const mount=()=>{
      const db=NG.db(),cfg=LC.cfg(db),rows=LC.state(db,s),r=rows.find(x=>x.lesson.id===id);
      if(!r)return;
      let card=$('#lc-lesson-card');
      if(!card){
        card=document.createElement('section');
        card.className='card mt lc-card';card.id='lc-lesson-card';card.dataset.lesson=id;
        card.setAttribute('aria-label','Kiểm tra cuối bài');
        const pdf=$('#view .lp-section');
        if(pdf)pdf.before(card);else $('#view').appendChild(card);
      }
      card.innerHTML=LC.lessonCardHtml(r,cfg,rows);
      LC.bindGo(card);LC.bindSkip(card,s,mount);
      const done=$('#lc-card-done',card);
      if(done)done.onclick=()=>{try{LC.markDone(s,id);toast('Đã hoàn thành bài học','success');render()}catch(e){toast(e.message,'error')}};
      /* Nút "bài tiếp" của trang cũ phải nói thật khi bài tiếp đang khóa;
         chặn thật vẫn ở VIEWS.lesson, đây chỉ là hiển thị trung thực. */
      const next=rows[r.i+1];
      if(next&&!next.accessible)$$('#view .lesson-nav button').forEach(b=>{
        if((b.getAttribute('onclick')||'').includes("lesson/"+next.lesson.id)){
          b.removeAttribute('onclick');b.classList.add('lc-nav-locked');
          b.innerHTML=icon('lock')+' '+esc(next.lesson.title)+' — đang khóa';
          b.onclick=()=>{toast(next.reason,'error');card.scrollIntoView({behavior:'smooth',block:'center'})};
        }
      });
    };
    mount();
  };

  const _lcLessonsBind=BINDS.lessons;
  BINDS.lessons=async(param,s)=>{
    await _lcLessonsBind(param,s);
    if(!s||s.role!=='student')return;
    const db=NG.db(),cfg=LC.cfg(db),rows=LC.state(db,s);
    if(!rows.length)return;
    const passed=rows.filter(r=>r.firstPass).length,skipped=rows.filter(r=>r.skip&&!r.firstPass).length,
      locked=rows.filter(r=>!r.accessible).length,withQuiz=rows.filter(r=>r.quiz).length;
    const roadmap=$('#view .roadmap');
    if(roadmap&&!$('#lc-summary')){
      const sum=document.createElement('section');
      sum.className='card lc-card lc-summary';sum.id='lc-summary';
      sum.innerHTML=`<div class="lc-summary-main">
          <b>${icon('quiz')} Kiểm tra cuối bài mở khóa lộ trình</b>
          <p class="small text-muted">Các bài của chương trình có bộ câu hỏi riêng ${cfg.total} câu, đạt từ ${cfg.pass}/${cfg.total} là mở bài tiếp. Bài chưa có bài kiểm tra thì hoàn thành đọc là qua${cfg.demoSkipEnabled?'; nút “Bỏ qua (Demo)” trong trang bài học mở nhanh nhưng không ghi điểm':''}.</p>
        </div>
        <dl class="lc-facts lc-facts-inline">
          <div><dt>Đã đạt</dt><dd>${passed}/${withQuiz}</dd></div>
          <div><dt>Bỏ qua demo</dt><dd>${skipped}</dd></div>
          <div><dt>Đang khóa</dt><dd>${locked}</dd></div>
        </dl>`;
      roadmap.after(sum);
    }
    rows.forEach(r=>{
      const st=LC.statusLabel(r,cfg);
      const card=$$('#ls-grid .lesson-card').find(c=>c.dataset.id===r.lesson.id);
      if(card){
        const meta=$('.lesson-meta',card);
        if(meta&&!$('.lc-chip',card)){
          const chip=document.createElement('span');
          chip.className='lc-chip '+st.cls;chip.textContent=st.text;meta.appendChild(chip);
        }
        if(r.completedAt&&r.accessible){
          const body=$('.lesson-body',card);
          if(body&&!$('.lc-done-date',card)){
            const d=document.createElement('p');
            d.className='lc-done-date';
            d.textContent=(r.skip&&!r.firstPass?'Bỏ qua bản demo: ':'Hoàn thành: ')+NG.fmtDate(r.completedAt);
            body.appendChild(d);
          }
        }
        if(!r.accessible){
          card.classList.add('lc-is-locked');card.setAttribute('aria-disabled','true');
          const num=$('.lesson-num',card);if(num)num.innerHTML=icon('lock');
          const body=$('.lesson-body',card);
          if(body&&!$('.lc-lock-note',card)){
            const n=document.createElement('p');
            n.className='lc-lock-note';n.innerHTML=icon('lock')+'<span>'+esc(r.reason)+'</span>';
            body.appendChild(n);
          }
          const deny=e=>{e.preventDefault();toast(r.reason,'error')};
          card.onclick=deny;
          card.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')deny(e)};
        }
      }
      const step=$$('#view .rm-step').find(c=>c.dataset.go===r.lesson.id);
      if(step&&!r.accessible){
        step.classList.add('lc-is-locked');step.setAttribute('aria-disabled','true');
        const dot=$('.rm-dot',step);if(dot)dot.innerHTML=icon('lock');
        const deny=e=>{e.preventDefault();toast(r.reason,'error')};
        step.onclick=deny;step.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')deny(e)};
      }
    });
  };
})();

/* ---------------- Giảng viên soạn câu hỏi kiểm tra cuối bài ----------------
   Quyền kiểm ở tầng hàm: chỉ teacher ghi, teacher/admin đọc danh sách.
   Sửa/xóa câu của bài seed = copy-on-write (xem quy tắc 6-8 đầu file). */
LC.validateQuestion=function(data){
  const d=data||{};
  const q=String(d.q||'').trim();
  const options=(Array.isArray(d.options)?d.options:[]).map(x=>String(x||'').trim());
  const explain=String(d.explain||'').trim();
  if(q.length<5)throw new Error('Câu hỏi quá ngắn hoặc đang trống (cần ít nhất 5 ký tự).');
  if(q.length>500)throw new Error('Câu hỏi quá dài (tối đa 500 ký tự).');
  if(options.length!==4)throw new Error('Mỗi câu cần đúng 4 phương án.');
  options.forEach((o,i)=>{
    if(!o)throw new Error(`Phương án ${'ABCD'[i]} đang trống.`);
    if(o.length>200)throw new Error(`Phương án ${'ABCD'[i]} quá dài (tối đa 200 ký tự).`);
  });
  const seen=new Map();
  options.forEach((o,i)=>{
    const key=normS(o).replace(/\s+/g,' ');
    if(seen.has(key))throw new Error(`Phương án ${'ABCD'[seen.get(key)]} và ${'ABCD'[i]} trùng nhau — mỗi phương án phải khác nhau.`);
    seen.set(key,i);
  });
  if(!Number.isInteger(d.answer)||d.answer<0||d.answer>3)
    throw new Error('Hãy chọn một phương án đúng (A, B, C hoặc D).');
  if(!explain)throw new Error('Hãy viết giải thích để sinh viên học được sau khi nộp bài.');
  if(explain.length>1000)throw new Error('Giải thích quá dài (tối đa 1000 ký tự).');
  return {q,options,answer:d.answer,explain};
};
LC._authorGuard=function(s){
  if(!s||s.role!=='teacher')
    throw new Error('Chỉ giảng viên mới soạn được câu hỏi kiểm tra cuối bài.');
};
LC.authorList=function(s,lessonId){
  if(!s||(s.role!=='teacher'&&s.role!=='admin'))
    throw new Error('Chỉ giảng viên (soạn) và admin (xem) mới truy cập được danh sách câu hỏi này.');
  const db=NG.db(),lesson=(db.lessons||[]).find(l=>l.id===lessonId);
  if(!lesson)throw new Error('Bài học không tồn tại.');
  const bank=LC.bankInfo(db,lesson),cfg=LC.cfg(db);
  const custom=LC.customOf(db,lessonId);
  const items=bank.questions.map((x,i)=>{
    const raw=bank.source==='custom'?custom[i]:null;
    return {id:bank.source==='custom'?x.id:'seed-'+i,q:x.text,options:x.options,
      answer:x.correct,explain:x.explain,
      origin:bank.source==='seed'?'seed':(raw&&raw.origin)||'custom',
      authorId:raw?raw.authorId:null,updatedAt:raw?raw.updatedAt:null};
  });
  return {lesson,source:bank.source,seedAvailable:bank.seedAvailable,
    count:items.length,need:cfg.total,items};
};
/* Sao ngân hàng seed thành bản tùy chỉnh khi GV chạm vào lần đầu;
   LC.BANK gốc không bao giờ bị sửa. Trả về danh sách tùy chỉnh sống. */
LC._materialize=function(db,s,lesson){
  LC.ensureCustom(db);
  let list=db.lcCustomQuestions[lesson.id];
  if(!Array.isArray(list)||!list.length){
    const seed=LC.questionsFor(lesson)||[];
    list=seed.map(x=>({id:uid(),q:x.text,options:[...x.options],answer:x.correct,
      explain:x.explain,authorId:s.id,updatedAt:Date.now(),origin:'seed'}));
    db.lcCustomQuestions[lesson.id]=list;
  }
  return list;
};
LC._findCustomIdx=function(list,qid){
  let idx=list.findIndex(x=>x.id===qid);
  if(idx<0&&/^seed-\d+$/.test(String(qid||''))){
    const i=+String(qid).slice(5);
    if(i<list.length)idx=i;
  }
  if(idx<0)throw new Error('Câu hỏi không còn tồn tại (có thể đã bị xóa). Hãy tải lại trang.');
  return idx;
};
LC.addQuestion=function(s,lessonId,data){
  LC._authorGuard(s);
  const clean=LC.validateQuestion(data);
  return NG.mutate(db=>{
    const lesson=(db.lessons||[]).find(l=>l.id===lessonId);
    if(!lesson)throw new Error('Bài học không tồn tại.');
    const bank=LC.bankInfo(db,lesson);
    if(bank.questions.length>=LC.MAX_CUSTOM)
      throw new Error(bank.source==='seed'
        ?`Bài này đang dùng ngân hàng gốc đủ ${LC.MAX_CUSTOM} câu. Hãy sửa hoặc xóa một câu sẵn có thay vì thêm câu mới.`
        :`Bài này đã đủ ${LC.MAX_CUSTOM} câu. Hãy sửa hoặc xóa một câu sẵn có thay vì thêm câu mới.`);
    const list=LC._materialize(db,s,lesson);
    const rec={id:uid(),...clean,authorId:s.id,updatedAt:Date.now()};
    list.push(rec);return rec;
  });
};
LC.updateQuestion=function(s,lessonId,qid,data){
  LC._authorGuard(s);
  const clean=LC.validateQuestion(data);
  return NG.mutate(db=>{
    const lesson=(db.lessons||[]).find(l=>l.id===lessonId);
    if(!lesson)throw new Error('Bài học không tồn tại.');
    const list=LC._materialize(db,s,lesson);
    const idx=LC._findCustomIdx(list,qid);
    list[idx]={...list[idx],...clean,authorId:s.id,updatedAt:Date.now()};
    delete list[idx].origin;
    return list[idx];
  });
};
LC.deleteQuestion=function(s,lessonId,qid){
  LC._authorGuard(s);
  return NG.mutate(db=>{
    const lesson=(db.lessons||[]).find(l=>l.id===lessonId);
    if(!lesson)throw new Error('Bài học không tồn tại.');
    const list=LC._materialize(db,s,lesson);
    list.splice(LC._findCustomIdx(list,qid),1);
    /* Xóa câu tùy chỉnh cuối cùng = quay về ngân hàng gốc (nếu có)
       hoặc trạng thái chưa có kiểm tra, không để lại danh sách rỗng. */
    if(!list.length)delete db.lcCustomQuestions[lessonId];
    return list.length;
  });
};
LC.restoreSeed=function(s,lessonId){
  LC._authorGuard(s);
  return NG.mutate(db=>{
    const lesson=(db.lessons||[]).find(l=>l.id===lessonId);
    if(!lesson)throw new Error('Bài học không tồn tại.');
    if(!LC.questionsFor(lesson))
      throw new Error('Bài này không có ngân hàng gốc để khôi phục.');
    LC.ensureCustom(db);
    if(!LC.customOf(db,lessonId).length)
      throw new Error('Bài này đang dùng ngân hàng gốc rồi, không có bản tùy chỉnh để xóa.');
    delete db.lcCustomQuestions[lessonId];
    return true;
  });
};

/* ---------------- Thẻ soạn câu hỏi trong Quản lý bài giảng ----------------
   Bọc sau materials.js: gọi view/bind cũ (gồm thẻ PDF) rồi gắn thêm
   thẻ này ở cuối trang. Chỉ route teacher nên admin không thấy UI;
   tầng hàm ở trên vẫn chặn ghi cho mọi vai trò khác giảng viên. */
LC._authorLessonId=null;
LC.authorStatusHtml=function(info){
  const {source,count,need,seedAvailable}=info;
  if(source==='seed')return `<p class="lc-banner is-legacy">${icon('check')} Đang dùng <b>ngân hàng gốc ${count}/${need} câu</b> của hệ thống — sinh viên làm kiểm tra được ngay. Sửa hoặc xóa một câu sẽ sao chép cả bộ thành bản riêng của giảng viên, bản gốc giữ nguyên và khôi phục lại được.</p>`;
  if(source==='none')return `<p class="lc-banner is-skip">${icon('alert')} Bài này <b>chưa có câu hỏi nào (0/${need})</b> nên sinh viên chưa có bài kiểm tra và qua bài bằng hoàn thành đọc. Soạn đủ ${need} câu để mở kiểm tra cuối bài.</p>`;
  if(count<need)return `<p class="lc-banner is-skip">${icon('alert')} Bộ câu hỏi của giảng viên mới có <b>${count}/${need} câu</b> — chưa đủ ${need} câu nên kiểm tra <b>chưa mở</b> cho sinh viên (các em qua bài bằng hoàn thành đọc hoặc bỏ qua demo).${seedAvailable?' Khôi phục ngân hàng gốc ở nút bên dưới nếu muốn dùng lại bộ câu hệ thống.':''}</p>`;
  return `<p class="lc-banner is-pass">${icon('check')} Bộ câu hỏi của giảng viên đã đủ <b>${count}/${need} câu</b> — sinh viên làm kiểm tra được, đạt từ mức cấu hình hiện tại là mở bài tiếp theo.${count>need?` Bài kiểm tra dùng ${need} câu đầu tiên trong danh sách.`:' '}</p>`;
};
LC.authorCardHtml=function(s){
  const db=NG.db(),lessons=db.lessons||[];
  const head=`<div class="lc-card-head"><div class="card-title">${icon('quiz')} Câu hỏi kiểm tra cuối bài</div></div>
    <p class="lc-note">Soạn bộ câu hỏi riêng cho từng bài giảng. Sinh viên chỉ làm kiểm tra khi bài đủ số câu yêu cầu; lịch sử điểm cũ giữ nguyên bản chụp đề đã làm nên sửa câu sau này không làm lệch kết quả đã nộp.</p>`;
  if(!lessons.length)return head+`<div class="lc-empty">${icon('inbox')}<span>Chưa có bài giảng nào. Hãy tạo bài giảng ở bảng trên trước, rồi quay lại đây soạn câu hỏi.</span></div>`;
  if(!lessons.some(l=>l.id===LC._authorLessonId))LC._authorLessonId=lessons[0].id;
  const info=LC.authorList(s,LC._authorLessonId);
  const cfg=LC.cfg(db);
  const suffix=l=>{
    const b=LC.bankInfo(db,l);
    if(b.source==='seed')return ` — ngân hàng gốc ${b.questions.length}/${cfg.total}`;
    if(b.source==='custom')return b.questions.length>=cfg.total
      ?` — đủ ${b.questions.length}/${cfg.total} câu`:` — mới ${b.questions.length}/${cfg.total} câu`;
    return ' — chưa có câu hỏi';
  };
  const chapters=[];
  lessons.forEach(l=>{
    const g=chapters[chapters.length-1];
    if(g&&g.chapter===l.chapter)g.items.push(l);else chapters.push({chapter:l.chapter,items:[l]});
  });
  const userName=id=>{const u=(db.users||[]).find(x=>x.id===id);return u?u.name:''};
  const originLabel=x=>x.origin==='seed'
    ?(info.source==='seed'?'Ngân hàng gốc':'Sao từ ngân hàng gốc'):'Giảng viên soạn';
  return head+`
  <div class="lc-author-bar">
    <label class="lc-author-pick"><span>Bài học</span>
      <select id="lc-author-lesson" aria-label="Chọn bài học để soạn câu hỏi">
        ${chapters.map(g=>`<optgroup label="${esc(g.chapter)}">${g.items.map(l=>
          `<option value="${esc(l.id)}" ${l.id===LC._authorLessonId?'selected':''}>${esc(l.title)}${esc(suffix(l))}</option>`).join('')}</optgroup>`).join('')}
      </select></label>
    <span class="lc-chip ${info.count>=info.need?'lc-chip-pass':'lc-chip-todo'}">${info.count}/${info.need} câu</span>
    <span class="lc-spacer"></span>
    ${info.source==='custom'&&info.seedAvailable
      ?`<button class="btn btn-ghost btn-sm" id="lc-author-restore">${icon('refresh')} Khôi phục ngân hàng gốc</button>`:''}
    <button class="btn btn-primary btn-sm" id="lc-author-add" ${info.count>=LC.MAX_CUSTOM?'disabled title="Đã đủ số câu tối đa cho một bài"':''}>${icon('plus')} Thêm câu hỏi</button>
  </div>
  ${LC.authorStatusHtml(info)}
  ${info.items.length?`<div class="lc-author-list">${info.items.map((x,i)=>`
    <article class="lc-author-item" data-lc-qid="${esc(x.id)}">
      <div class="lc-author-item-head">
        <b>Câu ${i+1}. ${esc(x.q)}</b>
        <span class="lc-chip lc-chip-none">${esc(originLabel(x))}</span>
      </div>
      <ul class="lc-author-opts">${x.options.map((o,j)=>`
        <li class="${j===x.answer?'is-right':''}"><span class="lc-opt-key">${'ABCD'[j]}</span>
        <span>${esc(o)}${j===x.answer?' <b>· Đáp án đúng</b>':''}</span></li>`).join('')}
      </ul>
      <p class="lc-explain lc-author-explain"><b>Giải thích:</b> ${esc(x.explain)}</p>
      ${x.updatedAt?`<p class="small text-muted">Cập nhật ${NG.fmtDateTime(x.updatedAt)}${userName(x.authorId)?' · '+esc(userName(x.authorId)):''}</p>`:''}
      <div class="lc-actions lc-author-actions">
        <button class="btn btn-ghost btn-sm" data-lc-preview="${esc(x.id)}">${icon('eye')} Xem trước như sinh viên</button>
        <button class="btn btn-soft btn-sm" data-lc-edit="${esc(x.id)}">${icon('edit')} Sửa</button>
        <button class="btn btn-danger btn-sm" data-lc-del="${esc(x.id)}">${icon('trash')} Xóa</button>
      </div>
    </article>`).join('')}</div>`
  :`<div class="lc-empty">${icon('inbox')}<span>Chưa có câu hỏi nào cho bài này. Bấm “Thêm câu hỏi” để soạn câu đầu tiên.</span></div>`}`;
};
LC.drawAuthorCard=function(s){
  const root=$('#lc-author-card');if(!root)return;
  try{root.innerHTML=LC.authorCardHtml(s)}
  catch(e){
    root.innerHTML=`<div class="card-title">${icon('quiz')} Câu hỏi kiểm tra cuối bài</div>
      <p class="lc-banner is-fail">${icon('alert')} Không tải được danh sách câu hỏi: ${esc(e.message||'lỗi không xác định')}</p>
      <button class="btn btn-soft btn-sm" id="lc-author-retry">${icon('refresh')} Thử lại</button>`;
    const b=$('#lc-author-retry',root);if(b)b.onclick=()=>LC.drawAuthorCard(s);
    return;
  }
  const sel=$('#lc-author-lesson',root);
  if(sel)sel.onchange=()=>{LC._authorLessonId=sel.value;LC.drawAuthorCard(s)};
  const lessonId=LC._authorLessonId;
  const add=$('#lc-author-add',root);
  if(add)add.onclick=()=>LC.questionForm(s,lessonId,null,()=>LC.drawAuthorCard(s));
  const restore=$('#lc-author-restore',root);
  if(restore)restore.onclick=()=>{
    const info=LC.authorList(s,lessonId);
    openConfirm('Khôi phục ngân hàng gốc?',
      `Toàn bộ ${info.count} câu trong bản riêng của giảng viên cho bài “${info.lesson.title}” sẽ bị xóa và sinh viên quay lại làm bộ câu gốc của hệ thống. Lịch sử điểm đã nộp không bị ảnh hưởng.`,
      ()=>{LC.restoreSeed(s,lessonId);toast('Đã khôi phục ngân hàng gốc cho bài này','success');LC.drawAuthorCard(s)},
      'Khôi phục');
  };
  $$('[data-lc-edit]',root).forEach(b=>b.onclick=()=>{
    const item=LC.authorList(s,lessonId).items.find(x=>x.id===b.dataset.lcEdit);
    if(item)LC.questionForm(s,lessonId,item,()=>LC.drawAuthorCard(s));
  });
  $$('[data-lc-del]',root).forEach(b=>b.onclick=()=>{
    const info=LC.authorList(s,lessonId);
    const item=info.items.find(x=>x.id===b.dataset.lcDel);
    if(!item)return;
    const last=info.count===1;
    openConfirm('Xóa câu hỏi này?',
      `“${item.q}” sẽ bị xóa khỏi bộ câu hỏi của bài “${info.lesson.title}”.`
      +(info.source==='seed'?' Bộ câu gốc của hệ thống sẽ được sao thành bản riêng của giảng viên rồi mới xóa câu này, nên vẫn khôi phục lại được.':'')
      +(last&&info.seedAvailable?' Đây là câu cuối cùng của bản riêng: xóa xong bài sẽ quay về ngân hàng gốc.':'')
      +(info.count-1<info.need&&!(last&&info.seedAvailable)?` Sau khi xóa bài chỉ còn ${info.count-1}/${info.need} câu nên kiểm tra sẽ đóng với sinh viên cho tới khi soạn đủ lại.`:'')
      +' Lịch sử điểm đã nộp giữ nguyên bản chụp đề cũ.',
      ()=>{LC.deleteQuestion(s,lessonId,item.id);toast('Đã xóa câu hỏi','info');LC.drawAuthorCard(s)});
  });
  $$('[data-lc-preview]',root).forEach(b=>b.onclick=()=>{
    const info=LC.authorList(s,lessonId);
    const idx=info.items.findIndex(x=>x.id===b.dataset.lcPreview);
    if(idx>=0)LC.previewQuestion(info.items[idx],idx,info.items.length);
  });
};
/* Form thêm/sửa một câu: validate ở cả giao diện lẫn tầng hàm,
   lỗi hiện ngay trong modal và không đóng form khi nhập sai. */
LC.questionForm=function(s,lessonId,item,onDone){
  const v=item||{q:'',options:['','','',''],answer:0,explain:''};
  const m=openModal(`
    <div class="modal-head"><h3>${item?'Sửa câu hỏi':'Thêm câu hỏi kiểm tra'}</h3>
      <button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div>
    <div class="modal-body lc-modal-body">
      <div class="field"><label for="lc-f-q">Câu hỏi</label>
        <textarea id="lc-f-q" rows="3" maxlength="500" placeholder="Nhập câu hỏi trắc nghiệm…">${esc(v.q)}</textarea></div>
      <fieldset class="lc-f-opts"><legend>4 phương án — chọn nút tròn ở phương án đúng</legend>
      ${v.options.map((o,i)=>`
        <div class="lc-f-opt">
          <label class="lc-f-radio"><input type="radio" name="lc-f-correct" value="${i}" ${v.answer===i?'checked':''}
            aria-label="Phương án ${'ABCD'[i]} là đáp án đúng"><span class="lc-opt-key">${'ABCD'[i]}</span></label>
          <input type="text" id="lc-f-opt-${i}" maxlength="200" value="${esc(o)}"
            placeholder="Phương án ${'ABCD'[i]}" aria-label="Nội dung phương án ${'ABCD'[i]}">
        </div>`).join('')}
      </fieldset>
      <div class="field"><label for="lc-f-explain">Giải thích (sinh viên đọc sau khi nộp)</label>
        <textarea id="lc-f-explain" rows="3" maxlength="1000" placeholder="Vì sao đáp án đúng, các phương án còn lại sai ở đâu…">${esc(v.explain)}</textarea></div>
      <p class="lc-f-err" id="lc-f-err" role="alert" hidden></p>
    </div>
    <div class="modal-foot"><button class="btn btn-ghost" data-close>Hủy</button>
      <button class="btn btn-primary" id="lc-f-save">${icon('check')} ${item?'Lưu câu hỏi':'Thêm câu hỏi'}</button></div>`,
    {large:true});
  $('#lc-f-q',m).focus();
  $('#lc-f-save',m).onclick=()=>{
    const picked=$('input[name="lc-f-correct"]:checked',m);
    const data={q:$('#lc-f-q',m).value,
      options:[0,1,2,3].map(i=>$('#lc-f-opt-'+i,m).value),
      answer:picked?+picked.value:-1,
      explain:$('#lc-f-explain',m).value};
    try{
      if(item)LC.updateQuestion(s,lessonId,item.id,data);
      else LC.addQuestion(s,lessonId,data);
      closeModal();
      toast(item?'Đã lưu câu hỏi':'Đã thêm câu hỏi vào bộ kiểm tra của bài','success');
      onDone&&onDone();
    }catch(e){
      const err=$('#lc-f-err',m);
      err.textContent=e.message;err.hidden=false;
    }
  };
};
/* Xem trước đúng như sinh viên thấy khi làm bài: đáp án không lộ cho
   tới khi giảng viên bấm nút hiện đáp án (nút chỉ có trong bản này). */
LC.previewQuestion=function(item,idx,total){
  const m=openModal(`
    <div class="modal-head"><h3>Xem trước như sinh viên · Câu ${idx+1}/${total}</h3>
      <button class="btn btn-ghost btn-icon" data-close aria-label="Đóng">${icon('x')}</button></div>
    <div class="modal-body lc-modal-body">
      <p class="small text-muted">Đây là giao diện sinh viên thấy khi làm bài kiểm tra. Đáp án đúng và giải thích đang ẩn; nút hiện đáp án bên dưới chỉ dành cho giảng viên kiểm tra lại.</p>
      <h3 class="lc-question">${esc(item.q)}</h3>
      <div class="lc-options" role="radiogroup" aria-label="Các phương án">${item.options.map((o,i)=>`
        <button type="button" class="lc-option" data-lc-pv-opt="${i}" role="radio" aria-checked="false">
          <span class="lc-opt-key">${'ABCD'[i]}</span><span>${esc(o)}</span>
        </button>`).join('')}
      </div>
      <div id="lc-pv-answer" hidden>
        <p class="lc-banner is-pass">${icon('check')} Đáp án đúng: <b>${'ABCD'[item.answer]}. ${esc(item.options[item.answer])}</b></p>
        <p class="lc-explain"><b>Giải thích:</b> ${esc(item.explain)}</p>
      </div>
    </div>
    <div class="modal-foot"><button class="btn btn-soft" id="lc-pv-reveal">${icon('eye')} Hiện đáp án (chỉ giảng viên)</button>
      <button class="btn btn-ghost" data-close>Đóng</button></div>`,{large:true});
  $$('[data-lc-pv-opt]',m).forEach(b=>b.onclick=()=>{
    $$('[data-lc-pv-opt]',m).forEach(x=>{
      x.classList.toggle('is-picked',x===b);
      x.setAttribute('aria-checked',x===b?'true':'false');
    });
  });
  $('#lc-pv-reveal',m).onclick=e=>{
    $('#lc-pv-answer',m).hidden=false;
    const right=$(`[data-lc-pv-opt="${item.answer}"]`,m);
    if(right)right.classList.add('lc-preview-right');
    e.currentTarget.disabled=true;
    e.currentTarget.textContent='Đã hiện đáp án';
  };
};
(function(){
  const _lcTLessonsView=VIEWS.tlessons,_lcTLessonsBind=BINDS.tlessons;
  VIEWS.tlessons=async(param,s)=>{
    const html=await _lcTLessonsView(param,s);
    return html+`<section class="card mt lc-card lc-author" id="lc-author-card"
      aria-label="Soạn câu hỏi kiểm tra cuối bài">
      <div class="card-title">${icon('quiz')} Câu hỏi kiểm tra cuối bài</div>
      <p class="lc-note">Đang tải danh sách câu hỏi…</p></section>`;
  };
  BINDS.tlessons=async(param,s)=>{
    await _lcTLessonsBind(param,s);
    LC.drawAuthorCard(s);
  };
})();
