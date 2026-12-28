'use strict';
/* =====================================================================
   NetWiz Next Generation — Trò chơi kiến thức, bảng xếp hạng, huy hiệu
   (giai đoạn 4-5). Chỉ dùng hợp đồng NG ở đầu js/nextgen-core.js:
   NG.registerRoute / NG.db / NG.mutate / NG.notify / NG.dayKey.

   Dữ liệu: db.gamePlays[] {id,studentId,game,score,maxScore,
   durationSec,createdAt,details{level,correct,total,qids,
   topicCorrect,topicTotal,fastCorrect,...}} và db.badgesEarned[]
   {id,studentId,badgeId,earnedAt}. KHÔNG chạm XP/huy hiệu cũ
   (computeStats, ustate.badges, #/progress giữ nguyên).

   Nguyên tắc trung thực:
   - Mọi điểm đều tính từ lượt chơi thật trong trình duyệt này;
     không có máy chủ nên không đồng bộ giữa thiết bị (ghi rõ trên UI).
   - Giảng viên chơi ở chế độ thử: không lưu lượt, không vào xếp hạng.
   - Xếp hạng chống "farm": điểm một trò chơi = lượt tốt nhất trong kỳ,
     điểm tổng = cộng điểm tốt nhất của từng trò chơi (chơi nhiều lần
     chỉ giúp cải thiện lượt tốt nhất, không cộng dồn vô hạn).
   - Ngân hàng câu hỏi nằm ở phía trình duyệt (như mọi dữ liệu demo
     của NetWiz): đây là trò chơi ôn tập, không phải bài thi bảo mật.

   Vị trí bảng xếp hạng: mỗi trò có bảng riêng tại
   #/games/xep-hang-<game> (lọc sẵn theo gamePlays.game, vẫn đổi được
   khoảng thời gian), bảng tổng hợp + lọc trò/thời gian ở tab
   "Bảng tổng hợp" tại #/games/tong-hop. Route cũ #/leaderboard:
   sinh viên/giảng viên tự chuyển tới vị trí mới tương ứng
   (#/leaderboard/<game> -> bảng của trò đó), admin giữ nguyên trang
   cũ kèm quản lý/xóa lượt chơi và mục sidebar riêng.
   ===================================================================== */
const GM={S:null,timer:null,wheelRot:0};
Object.assign(ICONS,{
  gmGame:'<path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><path d="M17.3 5H6.7a4.7 4.7 0 0 0-4.6 5.6l.9 4.4A3 3 0 0 0 7.7 17l1.8-2h5l1.8 2a3 3 0 0 0 4.7-2l.9-4.4A4.7 4.7 0 0 0 17.3 5z"/>',
  gmMedal:'<circle cx="12" cy="14" r="6"/><path d="M8.5 9.5L6 2h4l2 4 2-4h4l-2.5 7.5M12 11l.9 1.9 2.1.3-1.5 1.5.3 2.1L12 15.8l-1.8 1 .3-2.1L9 13.2l2.1-.3z"/>'
});

GM.TOPICS={osi:'Mô hình OSI',proto:'Giao thức',ip:'Địa chỉ IP',subnet:'Subnetting',device:'Thiết bị mạng',security:'Bảo mật'};
GM.GAMES={
  picture:{name:'Đuổi hình bắt chữ',icon:'eye',level:'Dễ · Trung bình · Khó',
    desc:'Nhìn hình minh họa tự vẽ và gợi ý để đoán thuật ngữ mạng. Gợi ý và đoán sai đều trừ điểm, trả lời nhanh được cộng thêm.'},
  wheel:{name:'Chiếc nón kỳ diệu',icon:'refresh',level:'6 vòng, điểm tăng dần',
    desc:'Quay vòng quay thật gồm 6 chủ đề, trả lời câu hỏi đúng chủ đề kim chỉ. Vòng cuối là thử thách 500 điểm.'},
  millionaire:{name:'Ai là triệu phú',icon:'trophy',level:'12 câu, khó dần',
    desc:'Leo thang điểm qua 12 câu trắc nghiệm với hai mốc an toàn, trợ giúp 50:50 và gợi ý chuyên gia. Có thể dừng để bảo toàn điểm.'},
  match:{name:'Ghép cặp thuật ngữ',icon:'cards',level:'Dễ · Trung bình · Khó',
    desc:'Ghép thuật ngữ với định nghĩa, giao thức với chức năng, thiết bị với nhiệm vụ. Điểm theo tốc độ và độ chính xác.'},
  expert:{name:'Thử thách chuyên gia mạng',icon:'zap',level:'Cơ bản · Nâng cao · Chuyên gia',
    desc:'10 câu hỏi nhanh có đồng hồ đếm ngược, khó dần, gồm cả bài tính subnet sinh ngẫu nhiên. Đúng và nhanh thì điểm cao.'}
};

/* ---------------- Ngân hàng trắc nghiệm ----------------
   [chủ đề, độ khó 1-3, câu hỏi, [đáp án đúng, 3 phương án sai], giải thích]
   Thứ tự phương án được xáo khi hiển thị. 6 chủ đề x 12 câu = 72 câu
   (mỗi chủ đề 5 dễ / 4 trung bình / 3 khó), cộng câu subnet tính động. */
GM.BANK_RAW=[
/* --- OSI --- */
['osi',1,'Mô hình OSI gồm bao nhiêu tầng?',['7 tầng','4 tầng','5 tầng','6 tầng'],'OSI có 7 tầng, từ Vật lý (1) đến Ứng dụng (7).'],
['osi',1,'Tầng nào của OSI chịu trách nhiệm định tuyến gói tin giữa các mạng?',['Tầng Mạng (Network)','Tầng Vật lý','Tầng Phiên','Tầng Trình diễn'],'Tầng 3 (Network) dùng địa chỉ IP và bảng định tuyến.'],
['osi',1,'Địa chỉ MAC thuộc tầng nào trong mô hình OSI?',['Tầng Liên kết dữ liệu (Data Link)','Tầng Mạng','Tầng Vận chuyển','Tầng Ứng dụng'],'MAC là địa chỉ tầng 2, dùng trong khung (frame).'],
['osi',1,'Đơn vị dữ liệu (PDU) của tầng Vận chuyển khi dùng TCP gọi là gì?',['Segment','Frame','Packet','Bit'],'TCP chia dữ liệu thành segment; tầng Mạng là packet, tầng 2 là frame.'],
['osi',1,'Tầng Vật lý trong OSI truyền tải cái gì?',['Bit dưới dạng tín hiệu điện, quang hoặc sóng','Gói tin IP','Khung Ethernet','Phiên kết nối'],'Tầng 1 chỉ quan tâm tín hiệu vật lý mang các bit.'],
['osi',2,'Thứ tự đúng của 4 tầng trên trong OSI (từ dưới lên) là?',['Vận chuyển, Phiên, Trình diễn, Ứng dụng','Phiên, Vận chuyển, Ứng dụng, Trình diễn','Vận chuyển, Trình diễn, Phiên, Ứng dụng','Ứng dụng, Trình diễn, Phiên, Vận chuyển'],'Tầng 4-5-6-7: Transport, Session, Presentation, Application.'],
['osi',2,'Việc mã hóa và nén dữ liệu thường được gắn với tầng OSI nào?',['Trình diễn (Presentation)','Phiên (Session)','Liên kết dữ liệu','Vật lý'],'Tầng 6 lo định dạng, mã hóa, nén dữ liệu.'],
['osi',2,'Khi dữ liệu đi xuống các tầng ở máy gửi, mỗi tầng thường làm gì?',['Thêm tiêu đề (header) của tầng mình — đóng gói','Bỏ tiêu đề của tầng trên','Đổi địa chỉ MAC đích','Nén toàn bộ dữ liệu'],'Đó là encapsulation; máy nhận gỡ dần theo chiều ngược lại.'],
['osi',2,'Switch thông thường (không phải switch lớp 3) ra quyết định chuyển khung ở tầng nào?',['Tầng 2','Tầng 1','Tầng 4','Tầng 7'],'Switch học địa chỉ MAC ở tầng Liên kết dữ liệu.'],
['osi',3,'Một gói tin đi qua router: thành phần nào thay đổi ở mỗi chặng, thành phần nào giữ nguyên (khi không có NAT)?',['MAC nguồn/đích thay đổi, IP nguồn/đích giữ nguyên','IP thay đổi, MAC giữ nguyên','Cả IP và MAC đều giữ nguyên','Cả IP và MAC đều thay đổi'],'Khung tầng 2 được đóng lại mỗi chặng; địa chỉ IP đầu cuối giữ nguyên nếu không NAT.'],
['osi',3,'Trường TTL trong tiêu đề IPv4 có vai trò gì?',['Giới hạn số chặng, hết TTL thì gói tin bị hủy để tránh vòng lặp','Đặt thời gian sống của kết nối TCP','Xác định độ ưu tiên của gói tin','Chứa mã kiểm tra lỗi của phần dữ liệu'],'Mỗi router giảm TTL đi 1; về 0 thì hủy và thường báo ICMP Time Exceeded.'],
['osi',3,'Tầng Liên kết dữ liệu được chia thành hai tầng con nào?',['LLC và MAC','TCP và UDP','IP và ICMP','LAN và WAN'],'LLC (Logical Link Control) và MAC (Media Access Control).'],
/* --- Giao thức --- */
['proto',1,'Giao thức nào dịch tên miền thành địa chỉ IP?',['DNS','DHCP','FTP','SMTP'],'DNS phân giải tên miền như netwiz.edu.vn thành địa chỉ IP.'],
['proto',1,'DHCP dùng để làm gì?',['Cấp phát tự động địa chỉ IP và cấu hình mạng','Truyền trang web','Gửi thư điện tử','Định tuyến giữa các mạng'],'DHCP cấp IP, mask, gateway, DNS cho máy khách.'],
['proto',1,'HTTPS mặc định dùng cổng nào?',['443','80','21','25'],'HTTP là 80, HTTPS là 443.'],
['proto',1,'Giao thức vận chuyển nào đảm bảo dữ liệu đến đủ và đúng thứ tự?',['TCP','UDP','ICMP','ARP'],'TCP có xác nhận (ACK), truyền lại và sắp xếp thứ tự.'],
['proto',1,'Lệnh ping dựa trên giao thức nào?',['ICMP','TCP','HTTP','DNS'],'Ping gửi ICMP Echo Request và chờ Echo Reply.'],
['proto',2,'Quá trình bắt tay ba bước của TCP theo thứ tự nào?',['SYN, SYN-ACK, ACK','ACK, SYN, FIN','SYN, ACK, SYN-ACK','FIN, ACK, SYN'],'Ba bước: SYN → SYN-ACK → ACK rồi mới truyền dữ liệu.'],
['proto',2,'ARP giải quyết bài toán gì trong mạng LAN IPv4?',['Tìm địa chỉ MAC tương ứng với một địa chỉ IP','Tìm IP từ tên miền','Cấp IP động','Mã hóa khung Ethernet'],'ARP hỏi quảng bá: ai giữ IP này, cho tôi MAC.'],
['proto',2,'Vì sao truyền video trực tiếp thường chọn UDP thay vì TCP?',['Độ trễ thấp, chấp nhận mất ít gói hơn là chờ truyền lại','UDP đảm bảo không mất gói nào','UDP mã hóa sẵn dữ liệu','UDP dùng ít băng thông hơn mọi trường hợp'],'Với trực tiếp, gói đến muộn gần như vô ích nên không chờ truyền lại.'],
['proto',2,'Bản ghi DNS loại A chứa thông tin gì?',['Địa chỉ IPv4 của tên miền','Máy chủ thư của tên miền','Địa chỉ IPv6','Tên bí danh của tên miền'],'A = IPv4, AAAA = IPv6, MX = thư, CNAME = bí danh.'],
['proto',3,'Trong DHCP, bốn bước DORA theo thứ tự là?',['Discover, Offer, Request, Acknowledge','Discover, Request, Offer, Acknowledge','Offer, Discover, Acknowledge, Request','Request, Offer, Discover, Acknowledge'],'Máy khách Discover, máy chủ Offer, máy khách Request, máy chủ Acknowledge.'],
['proto',3,'Cửa sổ trượt (sliding window) của TCP phục vụ mục đích nào?',['Điều khiển luồng: giới hạn lượng dữ liệu chưa được xác nhận','Chọn tuyến ngắn nhất','Mã hóa dữ liệu','Gán địa chỉ IP động'],'Người nhận quảng bá cửa sổ còn trống để người gửi không gửi quá nhanh.'],
['proto',3,'OSPF là giao thức định tuyến thuộc loại nào?',['Link-state, dùng thuật toán Dijkstra','Distance-vector thuần túy','Định tuyến tĩnh','Giao thức tầng Ứng dụng'],'OSPF trao đổi trạng thái liên kết và tính đường ngắn nhất bằng Dijkstra.'],
/* --- Địa chỉ IP --- */
['ip',1,'Địa chỉ IPv4 gồm bao nhiêu bit?',['32 bit','48 bit','64 bit','128 bit'],'IPv4 32 bit, viết thành 4 octet; IPv6 mới là 128 bit.'],
['ip',1,'Địa chỉ nào sau đây là địa chỉ IP riêng (private)?',['192.168.1.10','8.8.8.8','1.1.1.1','203.0.113.5'],'Dải riêng: 10/8, 172.16/12 và 192.168/16.'],
['ip',1,'Địa chỉ 127.0.0.1 có ý nghĩa gì?',['Địa chỉ loopback, chỉ chính máy đó','Địa chỉ quảng bá toàn mạng','Cổng mặc định của mọi mạng','Địa chỉ của máy chủ DNS gốc'],'127.0.0.0/8 là loopback để tự kiểm tra ngăn xếp mạng.'],
['ip',1,'Default gateway là gì?',['Router mà máy gửi gói tin đi ra ngoài mạng của mình','Máy chủ cấp IP','Thiết bị phát Wi-Fi duy nhất trong mạng','Địa chỉ quảng bá của subnet'],'Không biết đường tới mạng đích thì máy gửi cho gateway mặc định.'],
['ip',1,'IPv6 có độ dài bao nhiêu bit?',['128 bit','32 bit','64 bit','256 bit'],'IPv6 128 bit, viết dạng thập lục phân.'],
['ip',2,'Dải 172.16.0.0/12 gồm các địa chỉ riêng từ 172.16.x.x đến đâu?',['172.31.x.x','172.255.x.x','172.15.x.x','172.32.x.x'],'/12 khóa 4 bit đầu của octet hai: 16 đến 31.'],
['ip',2,'Địa chỉ MAC gồm bao nhiêu bit và thường viết thế nào?',['48 bit, dạng thập lục phân','32 bit, dạng thập phân','128 bit, dạng thập lục phân','64 bit, dạng nhị phân'],'Ví dụ AA:BB:CC:DD:EE:FF là 48 bit.'],
['ip',2,'NAT giúp giải quyết vấn đề gì?',['Nhiều máy dùng IP riêng chia sẻ ít địa chỉ IP công cộng','Tăng tốc độ cáp quang','Thay thế hoàn toàn DNS','Chia mạng thành VLAN'],'Router NAT đổi IP/cổng riêng thành IP công cộng khi ra Internet.'],
['ip',2,'Địa chỉ 169.254.x.x trên máy Windows thường cho thấy điều gì?',['Máy không nhận được IP từ DHCP nên tự gán APIPA','Máy đang dùng VPN','Máy là máy chủ DNS','Máy có IP công cộng'],'APIPA 169.254/16 là dấu hiệu DHCP không trả lời.'],
['ip',3,'Địa chỉ nào là địa chỉ quảng bá có hướng của mạng 10.1.2.0/24?',['10.1.2.255','255.255.255.255','10.1.2.0','10.1.255.255'],'Quảng bá có hướng là địa chỉ cuối của chính subnet đó.'],
['ip',3,'Trong IPv6, tiền tố fe80::/10 dành cho loại địa chỉ nào?',['Link-local','Multicast','Loopback','Toàn cầu (global unicast)'],'fe80::/10 là link-local; ff00::/8 là multicast, ::1 là loopback.'],
['ip',3,'Hai máy 192.168.1.10/24 và 192.168.2.10/24 muốn nói chuyện với nhau cần gì?',['Router (hoặc switch lớp 3) vì khác subnet','Chỉ cần cùng một hub','Chỉ cần đổi tên máy','Không cần gì, cùng dải 192.168 là đủ'],'/24 nghĩa là 192.168.1.0 và 192.168.2.0 là hai mạng khác nhau.'],
/* --- Subnetting --- */
['subnet',1,'Subnet mask 255.255.255.0 tương ứng prefix nào?',['/24','/16','/25','/32'],'Ba octet 255 = 24 bit 1 liên tục.'],
['subnet',1,'Mạng /24 có bao nhiêu địa chỉ host dùng được (theo quy ước thông thường)?',['254','256','255','252'],'256 địa chỉ trừ network và broadcast còn 254.'],
['subnet',1,'Địa chỉ mạng (network address) của 192.168.1.10/24 là?',['192.168.1.0','192.168.1.1','192.168.1.255','192.168.0.0'],'Phần host bằng 0 hết: 192.168.1.0.'],
['subnet',1,'Ký hiệu /26 nghĩa là gì?',['26 bit đầu là phần mạng','26 địa chỉ host','26 subnet','Mask có 26 bit 0'],'Prefix length đếm số bit 1 của mask.'],
['subnet',1,'Địa chỉ cuối cùng của một subnet, phần host toàn bit 1, gọi là?',['Địa chỉ quảng bá (broadcast)','Địa chỉ mạng','Gateway','Địa chỉ loopback'],'Broadcast là địa chỉ cuối, host bits toàn 1.'],
['subnet',2,'Mạng 10.0.0.0/26 có bước nhảy subnet (block size) ở octet cuối là bao nhiêu?',['64','32','128','16'],'/26 còn 6 bit host nên mỗi khối 2^6 = 64 địa chỉ.'],
['subnet',2,'Cần ít nhất 50 host trong một subnet, prefix dài nhất còn đủ là?',['/26','/27','/28','/25'],'/26 cho 62 host; /27 chỉ 30 nên thiếu.'],
['subnet',2,'Chia một mạng /24 thành các subnet /27 thì được bao nhiêu subnet?',['8','4','16','32'],'Mượn 3 bit nên 2^3 = 8 subnet.'],
['subnet',2,'Wildcard mask của 255.255.255.192 là?',['0.0.0.63','0.0.0.64','0.0.0.31','255.255.255.63'],'Wildcard là phần bù của mask: 255-192=63.'],
['subnet',3,'VLSM cho phép điều gì mà chia subnet cố định không làm được?',['Dùng nhiều độ dài prefix khác nhau trong cùng một mạng gốc','Bỏ qua địa chỉ broadcast','Dùng lại cùng một IP cho hai máy','Tăng số bit của IPv4'],'VLSM cắt khối vừa nhu cầu từng nhóm để đỡ lãng phí địa chỉ.'],
['subnet',3,'Liên kết điểm-điểm giữa hai router tiết kiệm địa chỉ nhất theo RFC 3021 dùng prefix nào?',['/31','/30','/32','/29'],'/31 cho đúng 2 địa chỉ dùng được cho hai đầu liên kết.'],
['subnet',3,'Gộp (summarize) bốn mạng 192.168.0.0/24 đến 192.168.3.0/24 thành một tuyến duy nhất là?',['192.168.0.0/22','192.168.0.0/23','192.168.0.0/21','192.168.0.0/24'],'Bốn khối /24 liên tiếp, thẳng hàng gộp thành /22.'],
/* --- Thiết bị --- */
['device',1,'Thiết bị nào nối các máy trong cùng một mạng LAN và chuyển khung theo địa chỉ MAC?',['Switch','Router','Modem','Repeater'],'Switch học bảng MAC để gửi khung đúng cổng.'],
['device',1,'Router khác switch thông thường ở điểm cốt lõi nào?',['Router nối các mạng khác nhau và định tuyến theo IP','Router chỉ phát Wi-Fi','Router không có địa chỉ IP','Router chỉ hoạt động ở tầng Vật lý'],'Router là thiết bị tầng 3, switch thông thường ở tầng 2.'],
['device',1,'Hub xử lý khung nhận được thế nào?',['Phát lại ra mọi cổng còn lại','Chỉ gửi đúng cổng của máy đích','Định tuyến theo IP','Lọc theo luật tường lửa'],'Hub là thiết bị tầng 1, không đọc địa chỉ.'],
['device',1,'Access point (AP) làm nhiệm vụ gì?',['Cầu nối thiết bị không dây vào mạng có dây','Cấp địa chỉ IP công cộng','Dịch tên miền','Chặn virus cho toàn mạng'],'AP phát Wi-Fi và nối vào switch/router bằng cáp.'],
['device',1,'Cáp xoắn đôi Cat6 thường dùng đầu nối nào cho Ethernet?',['RJ45','USB-C','HDMI','RJ11'],'Ethernet cáp đồng dùng đầu RJ45 8 chân.'],
['device',2,'Switch học địa chỉ MAC bằng cách nào?',['Ghi lại MAC nguồn của khung đến và cổng nó đi vào','Hỏi máy chủ DHCP','Đọc bảng định tuyến','Quét toàn bộ Internet'],'Bảng MAC xây từ MAC nguồn của khung nhận được.'],
['device',2,'VLAN giúp ích gì?',['Chia một switch vật lý thành nhiều mạng logic tách biệt','Tăng tốc độ cáp lên gấp đôi','Thay thế địa chỉ IP','Mã hóa mọi khung Ethernet'],'Mỗi VLAN là một miền quảng bá riêng.'],
['device',2,'Cổng trunk trên switch thường mang lưu lượng của nhiều VLAN nhờ chuẩn gắn thẻ nào?',['IEEE 802.1Q','802.11ac','802.3af','802.15.1'],'802.1Q chèn thẻ VLAN vào khung Ethernet.'],
['device',2,'PoE (Power over Ethernet) cho phép điều gì?',['Cấp nguồn điện qua chính cáp mạng','Truyền dữ liệu qua đường điện dân dụng','Sạc pin cho router bằng Wi-Fi','Tăng số cổng của switch'],'Camera, AP, điện thoại IP thường nhận nguồn PoE qua cáp.'],
['device',3,'Vì sao mạng dùng switch full-duplex gần như không còn xung đột (collision)?',['Mỗi cổng là miền xung đột riêng và gửi/nhận trên cặp dây tách nhau','Switch nén mọi khung lại','CSMA/CD chạy nhanh hơn','Địa chỉ MAC dài hơn'],'Full-duplex điểm-điểm loại bỏ tranh chấp đường truyền chung.'],
['device',3,'Spanning Tree Protocol (STP) sinh ra để ngăn điều gì?',['Vòng lặp tầng 2 gây bão quảng bá','Hết địa chỉ IPv4','Nghe lén Wi-Fi','Trùng địa chỉ MAC toàn cầu'],'STP khóa bớt đường dư để đồ thị switch không có vòng.'],
['device',3,'Switch lớp 3 khác switch lớp 2 ở khả năng nào?',['Định tuyến giữa các VLAN/mạng bằng địa chỉ IP','Phát Wi-Fi mạnh hơn','Có nhiều đèn báo hơn','Không cần địa chỉ MAC'],'Switch lớp 3 làm cả chuyển mạch tầng 2 và định tuyến tầng 3.'],
/* --- Bảo mật --- */
['security',1,'Tường lửa (firewall) làm gì?',['Lọc lưu lượng theo luật cho phép hoặc chặn','Tăng băng thông đường truyền','Cấp IP cho máy khách','Sao lưu dữ liệu tự động'],'Firewall quyết định gói tin được qua hay bị chặn theo chính sách.'],
['security',1,'HTTPS bảo vệ dữ liệu trên đường truyền bằng gì?',['Mã hóa TLS','Nén dữ liệu','Đổi cổng liên tục','Ẩn địa chỉ IP máy chủ'],'TLS mã hóa và xác thực máy chủ bằng chứng chỉ.'],
['security',1,'Mật khẩu Wi-Fi gia đình hiện nay nên dùng chuẩn nào trở lên?',['WPA2 hoặc WPA3','WEP','Không mật khẩu nhưng ẩn tên mạng','Lọc MAC là đủ'],'WEP đã bị phá từ lâu; WPA2/WPA3 là mức tối thiểu.'],
['security',1,'VPN tạo ra điều gì giữa hai đầu kết nối?',['Đường hầm mã hóa qua mạng không tin cậy','Một mạng LAN vật lý mới','Địa chỉ MAC mới cho card mạng','Tốc độ cáp cao hơn gói cước'],'VPN bọc và mã hóa lưu lượng trong một đường hầm.'],
['security',1,'Phishing là hình thức tấn công nào?',['Giả mạo để lừa người dùng tự đưa thông tin','Làm ngập băng thông máy chủ','Cắt cáp mạng vật lý','Đoán địa chỉ MAC'],'Phishing đánh vào con người: thư, trang đăng nhập giả.'],
['security',2,'Tấn công DDoS nhằm vào điều gì?',['Làm dịch vụ quá tải để người dùng thật không vào được','Đọc trộm mật khẩu trong cơ sở dữ liệu','Đổi tên miền của nạn nhân','Tăng tốc máy chủ'],'Nhiều nguồn cùng dồn yêu cầu làm cạn tài nguyên dịch vụ.'],
['security',2,'Xác thực hai yếu tố (2FA) mạnh hơn mật khẩu đơn thuần vì?',['Kẻ tấn công cần thêm yếu tố thứ hai ngoài mật khẩu','Mật khẩu trở nên không cần nữa','Dữ liệu được mã hóa hai lần','Máy chủ không lưu tài khoản'],'Biết mật khẩu vẫn chưa đủ để đăng nhập.'],
['security',2,'Nguyên tắc đặc quyền tối thiểu (least privilege) nghĩa là?',['Chỉ cấp đúng quyền cần cho công việc','Ai cũng có quyền quản trị cho tiện','Đổi mật khẩu mỗi giờ','Tắt mọi bản ghi nhật ký'],'Quyền càng hẹp, thiệt hại khi bị chiếm tài khoản càng nhỏ.'],
['security',2,'Chứng chỉ TLS của một trang web giúp trình duyệt kiểm tra điều gì?',['Máy chủ đúng là chủ của tên miền và khóa công khai của nó','Trang web không có quảng cáo','Máy chủ đặt ở cùng quốc gia','Nội dung trang là sự thật'],'Chứng chỉ xác thực danh tính tên miền, không bảo chứng nội dung.'],
['security',3,'Tấn công ARP spoofing trong LAN dựa vào điểm yếu nào?',['ARP không xác thực, máy tin câu trả lời giả về cặp IP-MAC','IPv4 thiếu địa chỉ','Cáp xoắn đôi quá ngắn','DNS dùng cổng 53'],'Kẻ tấn công giả làm gateway để đứng giữa luồng dữ liệu.'],
['security',3,'DMZ trong thiết kế mạng doanh nghiệp là gì?',['Vùng mạng trung gian chứa dịch vụ công khai, tách khỏi mạng nội bộ','Vùng không có sóng Wi-Fi','Mạng chỉ dùng IPv6','Tên gọi khác của VLAN quản trị'],'Máy chủ web/thư ở DMZ để bị xâm nhập cũng không vào thẳng nội bộ.'],
['security',3,'Mã hóa bất đối xứng dùng cặp khóa thế nào để gửi bí mật cho một người?',['Mã hóa bằng khóa công khai của người nhận, họ giải bằng khóa riêng','Mã hóa bằng khóa riêng của người nhận','Cả hai dùng chung một khóa bí mật duy nhất','Không cần khóa, chỉ cần thuật toán bí mật'],'Khóa công khai khóa lại, chỉ khóa riêng tương ứng mở được.']
];
GM.BANK=GM.BANK_RAW.map((r,i)=>({id:'gq'+(i+1),topic:r[0],diff:r[1],q:r[2],correct:r[3][0],options:r[3].slice(),explain:r[4]}));

/* Câu subnet tính động bằng chính NGSubnet.compute của máy tính subnet,
   nên đáp án không bao giờ lệch với công cụ trong NetWiz. */
GM.subnetQ=function(diff){
  const pick=a=>a[Math.floor(GM.rand()*a.length)];
  const pfx=diff>=3?pick([26,27,28,29,30]):diff===2?pick([24,25,26,27]):pick([24,25]);
  const base=pick(['10','172.16','192.168']);
  const oct=base.split('.').map(Number);
  while(oct.length<4)oct.push(Math.floor(GM.rand()*200)+5);
  const ip=oct.join('.'),r=NGSubnet.compute(ip,pfx);
  const kind=pick(diff>=2?['network','broadcast','hosts','mask']:['network','hosts','mask']);
  const step=Math.pow(2,32-pfx);
  let q,correct,wrongs,explain;
  if(kind==='network'){
    q=`Cho địa chỉ ${ip}/${pfx}. Địa chỉ mạng (network) của subnet chứa nó là?`;
    correct=intToIp(r.network);
    wrongs=[intToIp((r.network+step)>>>0),intToIp((r.network-step)>>>0),ip];
    explain=`Giữ ${pfx} bit mạng, phần host bằng 0: ${correct}.`;
  }else if(kind==='broadcast'){
    q=`Cho địa chỉ ${ip}/${pfx}. Địa chỉ quảng bá (broadcast) của subnet chứa nó là?`;
    correct=intToIp(r.broadcast);
    wrongs=[intToIp(r.network),intToIp((r.broadcast+step)>>>0),intToIp((r.broadcast-step)>>>0)];
    explain=`Địa chỉ cuối của khối ${intToIp(r.network)}/${pfx} là ${correct}.`;
  }else if(kind==='hosts'){
    q=`Một subnet /${pfx} (ví dụ chứa ${ip}) có bao nhiêu địa chỉ host dùng được?`;
    correct=String(r.hosts);
    wrongs=[String(r.total),String(Math.max(2,r.hosts*2+2)),String(Math.max(2,Math.floor(r.hosts/2)-1))];
    explain=`2^${32-pfx} = ${r.total} địa chỉ, trừ network và broadcast còn ${r.hosts}.`;
  }else{
    q=`Prefix /${pfx} (ví dụ ${ip}/${pfx}) tương ứng subnet mask nào?`;
    correct=intToIp(r.mask);
    wrongs=[intToIp(NGSubnet.maskOf(Math.min(32,pfx+1))),intToIp(NGSubnet.maskOf(Math.max(0,pfx-1))),intToIp(r.wildcard)];
    explain=`${pfx} bit 1 liên tục cho mask ${correct}.`;
  }
  const options=[correct,...[...new Set(wrongs)].filter(x=>x!==correct)].slice(0,4);
  /* Biên nhỏ (/30, IP trùng đầu khối) có thể làm trùng phương án sai:
     bổ sung phương án khác đáp án để luôn đủ 4 lựa chọn. */
  for(let k=1;options.length<4&&k<40;k++){
    const c=correct.includes('.')?intToIp((ipToInt(correct)+k*7)>>>0):String(Number(correct)+k*4+2);
    if(!options.includes(c))options.push(c);
  }
  return {id:'sn-'+kind+'-'+ip+'-'+pfx,topic:'subnet',diff,q,correct,options,explain};
};

/* ---------------- Đuổi hình bắt chữ: hình SVG tự vẽ ----------------
   Mỗi hình chỉ gợi ý bằng hình khối và số liệu, không ghi đáp án. */
GM._r=(x,y,w,h,c='a-box',rx=8)=>`<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
GM._t=(x,y,s,c='a-txt')=>`<text class="${c}" x="${x}" y="${y}">${esc(s)}</text>`;
GM._l=(x1,y1,x2,y2,c='a-line')=>`<line class="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
GM._c=(x,y,r,c='a-dot')=>`<circle class="${c}" cx="${x}" cy="${y}" r="${r}"/>`;
GM._pc=(x,y)=>GM._r(x,y,44,30,'a-box',5)+GM._l(x+22,y+30,x+22,y+38)+GM._l(x+10,y+38,x+34,y+38);
GM._globe=(x,y,r)=>`<circle class="a-ring" cx="${x}" cy="${y}" r="${r}"/><path class="a-line" d="M${x-r} ${y}h${2*r}M${x} ${y-r}c${r*.7} ${r*.6} ${r*.7} ${r*1.4} 0 ${2*r}c${-r*.7} ${-r*.6} ${-r*.7} ${-r*1.4} 0 ${-2*r}"/>`;
GM._box=(x,y,w,h,ports)=>GM._r(x,y,w,h,'a-dev',10)+Array.from({length:ports},(_,i)=>GM._r(x+12+i*((w-24)/Math.max(1,ports-1||1))-5,y+h-16,10,9,'a-port',2)).join('');
GM.PICTURES=[
{id:'osi',answer:'OSI',variants:['mô hình osi','mo hinh osi'],topic:'osi',
 clue:'Một mô hình tham chiếu xếp chồng đúng bảy tầng, từ tín hiệu vật lý tới ứng dụng.',
 hint:'Tên viết tắt 3 chữ cái của Open Systems Interconnection.',
 art:()=>Array.from({length:7},(_,i)=>GM._r(70+i*7,18+i*24,180-i*14,19,i%2?'a-alt':'a-box',5)+GM._t(160,32+i*24,String(7-i))).join('')},
{id:'tcpip',answer:'TCP/IP',variants:['tcp ip','tcpip','mô hình tcp ip','bộ giao thức tcp ip'],topic:'proto',
 clue:'Bộ giao thức thật của Internet, thường vẽ bốn tầng và mang tên hai giao thức cốt lõi của nó.',
 hint:'Một giao thức vận chuyển tin cậy ghép với giao thức tầng Mạng, ngăn bằng dấu gạch chéo.',
 art:()=>[0,1,2,3].map(i=>GM._r(80,26+i*40,160,32,i===1||i===2?'a-hot':'a-box',7)+GM._t(160,47+i*40,['Ứng dụng','?','?','Liên kết'][i])).join('')+GM._l(262,30,262,178,'a-arrow')+GM._t(262,16,'4 tầng','a-small')},
{id:'router',answer:'Router',variants:['bộ định tuyến','thiết bị định tuyến'],topic:'device',
 clue:'Thiết bị đứng giữa nhiều mạng khác nhau, đọc địa chỉ IP để chọn đường đi tiếp theo.',
 hint:'Nhà bạn thường có một cái nối mạng trong nhà với nhà mạng.',
 art:()=>GM._l(120,78,96,34)+GM._l(200,78,224,34)+GM._c(96,30,5,'a-dot2')+GM._c(224,30,5,'a-dot2')+GM._box(105,78,110,46,4)+GM._l(105,100,48,64,'a-arrow')+GM._l(105,112,48,150,'a-arrow')+GM._l(215,100,268,100,'a-arrow')+GM._pc(8,44)+GM._pc(8,132)+GM._globe(288,100,20)},
{id:'switch',answer:'Switch',variants:['bộ chuyển mạch','thiết bị chuyển mạch'],topic:'device',
 clue:'Thiết bị nhiều cổng trong LAN, học địa chỉ MAC để gửi khung đúng máy đích thay vì phát cho tất cả.',
 hint:'Tên tiếng Anh cũng có nghĩa là công tắc.',
 art:()=>GM._box(80,34,160,44,6)+[36,108,180,252].map((x,i)=>GM._l(105+i*38,78,x+22,132,i===2?'a-arrow':'a-line')+GM._pc(x,132)).join('')+GM._t(160,22,'bảng MAC','a-small')},
{id:'firewall',answer:'Firewall',variants:['tường lửa','tuong lua'],topic:'security',
 clue:'Hàng rào kiểm soát lưu lượng: gói hợp lệ được qua, gói bị cấm dừng lại.',
 hint:'Tên tiếng Việt ghép từ một bức tường và lửa.',
 art:()=>{let s='';for(let r=0;r<6;r++)for(let c=0;c<3;c++)s+=GM._r(128+c*24+(r%2?10:0),30+r*24,22,20,'a-brick',3);return s+GM._l(40,70,118,70,'a-arrow')+GM._t(70,58,'cho phép','a-small')+GM._l(40,150,118,150,'a-stop')+GM._t(70,138,'chặn','a-small')+`<path class="a-flame" d="M262 158c-18-12-20-30-8-46 2 8 6 12 10 15-2-14 4-26 14-34 0 16 6 22 12 32 8 13 4 28-8 35-7 4-14 3-20-2z"/>`}},
{id:'dns',answer:'DNS',variants:['hệ thống tên miền','dịch vụ tên miền'],topic:'proto',
 clue:'Danh bạ của Internet: người nhớ tên dễ đọc, máy cần con số để gửi gói tin.',
 hint:'Viết tắt 3 chữ của Domain Name System.',
 art:()=>GM._r(18,72,128,52,'a-box',10)+GM._t(82,103,'netwiz.edu.vn','a-mono')+GM._l(152,98,196,98,'a-arrow')+GM._t(174,84,'?','a-big')+GM._r(202,72,104,52,'a-hot',10)+GM._t(254,103,'203.0.113.8','a-mono')+GM._globe(160,38,20)},
{id:'dhcp',answer:'DHCP',variants:['cấp ip động','giao thức cấp ip động'],topic:'proto',
 clue:'Dịch vụ tự phát địa chỉ và cấu hình cho máy mới vào mạng, khỏi gõ tay từng máy.',
 hint:'Bốn bước của nó là Discover, Offer, Request, Acknowledge.',
 art:()=>GM._r(126,18,68,58,'a-dev',8)+GM._l(138,38,182,38)+GM._l(138,56,182,56)+GM._c(144,29,3,'a-dot2')+[30,138,246].map((x,i)=>GM._l(160,76,x+22,126,'a-arrow')+GM._pc(x,130)+GM._t(x+22,118,'.1'+(i+1),'a-tag')).join('')},
{id:'ip',answer:'Địa chỉ IP',variants:['ip','dia chi ip','địa chỉ ipv4'],topic:'ip',
 clue:'Nhãn số logic của một máy trong mạng, đổi được khi máy sang mạng khác.',
 hint:'Dạng phổ biến gồm bốn số ngăn bằng dấu chấm.',
 art:()=>GM._pc(138,26)+`<path class="a-tagshape" d="M62 92h168l28 26-28 26H62z"/><circle class="a-hole" cx="84" cy="118" r="7"/>`+GM._t(172,126,'192.168.1.10','a-mono2')+GM._l(160,66,150,92)},
{id:'mask',answer:'Subnet mask',variants:['mask','mặt nạ mạng','mặt nạ subnet','netmask'],topic:'subnet',
 clue:'Dãy bit 1 rồi bit 0 cho biết phần nào của địa chỉ là mạng, phần nào là host.',
 hint:'Ví dụ quen thuộc bắt đầu bằng 255.255.255 và kết thúc bằng 0.',
 art:()=>GM._t(160,58,'11111111.11111111.11111111.00000000','a-bits')+GM._r(28,78,198,26,'a-hot',7)+GM._r(232,78,62,26,'a-box',7)+GM._t(127,96,'phần mạng')+GM._t(263,96,'host')+GM._t(160,150,'255.255.255.0','a-mono2')+GM._t(160,178,'= /24','a-small')},
{id:'mac',answer:'Địa chỉ MAC',variants:['mac','dia chi mac','địa chỉ vật lý'],topic:'device',
 clue:'Số seri 48 bit gắn với card mạng, switch dùng nó để giao khung trong LAN.',
 hint:'Thường viết thập lục phân như AA:BB:CC:DD:EE:FF.',
 art:()=>GM._r(96,36,128,86,'a-chip',10)+[0,1,2,3].map(i=>GM._l(116+i*30,36,116+i*30,18)+GM._l(116+i*30,122,116+i*30,140)).join('')+GM._r(126,60,68,38,'a-box',6)+GM._t(160,172,'AA:BB:CC:DD:EE:FF','a-mono2')},
{id:'gateway',answer:'Default gateway',variants:['gateway','cổng mặc định','cổng ra mặc định'],topic:'ip',
 clue:'Cánh cửa mặc định mà máy tìm đến khi đích nằm ngoài mạng của mình.',
 hint:'Thường là địa chỉ IP của router trong cùng subnet.',
 art:()=>GM._pc(24,80)+GM._l(72,96,126,96,'a-arrow')+GM._r(132,34,58,132,'a-door',6)+GM._c(178,102,5,'a-dot2')+GM._l(196,96,244,96,'a-arrow')+GM._globe(278,96,30)+GM._t(161,24,'ra ngoài?','a-small')},
{id:'hub',answer:'Hub',variants:['bộ chia mạng','thiết bị hub'],topic:'device',
 clue:'Thiết bị tầng 1 cũ: nhận gì là phát lại cho mọi cổng, không đọc địa chỉ.',
 hint:'Tên 3 chữ cái, cũng là trục giữa của bánh xe.',
 art:()=>GM._box(122,78,76,40,4)+[[30,24],[30,140],[246,24],[246,140]].map(p=>GM._l(160,98,p[0]+22,p[1]+16,'a-arrow')+GM._pc(p[0],p[1])).join('')+GM._t(160,64,'gửi cho tất cả','a-small')},
{id:'nat',answer:'NAT',variants:['dịch địa chỉ mạng','network address translation'],topic:'ip',
 clue:'Kỹ thuật để cả nhà dùng địa chỉ riêng nhưng ra Internet chỉ lộ một địa chỉ công cộng.',
 hint:'Viết tắt của Network Address Translation.',
 art:()=>[34,88,142].map((y,i)=>GM._t(72,y+6,'192.168.1.'+(10+i),'a-mono')+GM._l(126,y,168,94,'a-line')).join('')+GM._box(168,72,58,44,3)+GM._l(226,94,258,94,'a-arrow')+GM._t(282,88,'203.0.','a-mono')+GM._t(282,108,'113.5','a-mono')},
{id:'vpn',answer:'VPN',variants:['mạng riêng ảo','duong ham vpn','đường hầm vpn'],topic:'security',
 clue:'Đường hầm mã hóa xuyên qua mạng công cộng, như có một lối riêng giữa hai nơi.',
 hint:'Viết tắt của Virtual Private Network.',
 art:()=>GM._pc(14,80)+`<path class="a-tunnel" d="M74 140V92a86 52 0 0 1 172 0v48"/><path class="a-tunnel2" d="M94 140V98a66 38 0 0 1 132 0v42"/>`+GM._r(142,86,36,30,'a-hot',6)+`<path class="a-line" d="M150 86v-8a10 10 0 0 1 20 0v8"/>`+GM._c(160,101,5)+GM._r(262,66,44,62,'a-dev',7)+GM._l(270,86,298,86)+GM._l(270,106,298,106)},
{id:'ping',answer:'Ping',variants:['lệnh ping','icmp echo'],topic:'proto',
 clue:'Lệnh gửi tiếng vọng ICMP để hỏi máy kia còn đó không và đi mất bao lâu.',
 hint:'Tên lấy từ tiếng sonar, kết quả hay hiện thời gian ms.',
 art:()=>GM._pc(22,80)+[26,48,70].map(r=>`<path class="a-wave" d="M${86+r*.35} ${96-r} a${r} ${r} 0 0 1 0 ${2*r}"/>`).join('')+GM._r(238,62,58,70,'a-dev',8)+GM._t(160,182,'Echo Request → Echo Reply · 12 ms','a-small')},
{id:'wifi',answer:'Wi-Fi',variants:['wifi','mạng không dây','wlan'],topic:'device',
 clue:'Kết nối không dây trong nhà và quán cà phê, theo họ chuẩn IEEE 802.11.',
 hint:'Tên có dấu gạch nối, sóng thường vẽ hình quạt.',
 art:()=>[34,62,90].map(r=>`<path class="a-wave" d="M${160-r} ${150-r*.72} a${r} ${r} 0 0 1 ${2*r} 0"/>`).join('')+GM._c(160,150,9,'a-dot2')+GM._t(160,188,'802.11','a-small')},
{id:'vlan',answer:'VLAN',variants:['mạng lan ảo','virtual lan'],topic:'device',
 clue:'Một switch vật lý nhưng chia thành nhiều mạng logic tách biệt, mỗi nhóm một miền quảng bá.',
 hint:'Thêm một chữ V (virtual) trước tên mạng cục bộ.',
 art:()=>GM._box(70,26,180,42,6)+GM._r(24,104,128,76,'a-zone1',12)+GM._r(168,104,128,76,'a-zone2',12)+GM._pc(44,124)+GM._pc(96,124)+GM._pc(188,124)+GM._pc(240,124)+GM._l(120,68,88,104)+GM._l(200,68,232,104)+GM._t(88,96,'nhóm 10','a-small')+GM._t(232,96,'nhóm 20','a-small')},
{id:'fiber',answer:'Cáp quang',variants:['cap quang','sợi quang','fiber','fibre'],topic:'device',
 clue:'Đường truyền đưa dữ liệu bằng xung ánh sáng trong sợi thủy tinh, xa và nhanh hơn cáp đồng.',
 hint:'Nhà mạng hay quảng cáo loại đường truyền này tới tận nhà.',
 art:()=>`<path class="a-fiber" d="M16 150 C90 60 150 190 214 84 S290 60 308 74"/><path class="a-fiber2" d="M16 168 C96 82 156 206 220 102 S292 82 308 92"/>`+[70,140,210,272].map((x,i)=>GM._c(x,[104,146,92,72][i],6,'a-dot2')).join('')+GM._t(160,32,'xung ánh sáng','a-small')}
];

/* ---------------- Ghép cặp: 30 cặp, 3 loại ---------------- */
GM.PAIRS=[
['DNS','Dịch tên miền thành địa chỉ IP','proto'],['DHCP','Cấp tự động IP và cấu hình mạng','proto'],
['TCP','Vận chuyển tin cậy, có xác nhận và truyền lại','proto'],['UDP','Vận chuyển nhẹ, độ trễ thấp, không bảo đảm','proto'],
['ICMP','Báo lỗi và chẩn đoán, nền của lệnh ping','proto'],['ARP','Tìm địa chỉ MAC từ địa chỉ IP trong LAN','proto'],
['HTTPS','Web có mã hóa TLS, cổng 443','proto'],['SSH','Đăng nhập và quản trị từ xa có mã hóa, cổng 22','proto'],
['SMTP','Gửi thư điện tử giữa các máy chủ thư','proto'],['OSPF','Định tuyến link-state trong một hệ tự trị','proto'],
['Router','Định tuyến gói tin giữa các mạng theo IP','device'],['Switch','Chuyển khung trong LAN theo địa chỉ MAC','device'],
['Hub','Phát lại tín hiệu ra mọi cổng, tầng 1','device'],['Access point','Cầu nối thiết bị không dây vào mạng có dây','device'],
['Firewall','Lọc lưu lượng theo luật cho phép hoặc chặn','device'],['Modem','Chuyển đổi tín hiệu đường truyền của nhà mạng','device'],
['Card mạng (NIC)','Giao diện mạng của máy, mang địa chỉ MAC','device'],['Repeater','Khuếch đại, tái tạo tín hiệu để đi xa hơn','device'],
['Địa chỉ IP','Nhãn số logic của máy trong mạng','term'],['Subnet mask','Cho biết phần mạng và phần host của địa chỉ','term'],
['Default gateway','Lối ra mặc định khi đích ở ngoài mạng','term'],['Broadcast','Gửi tới mọi máy trong cùng subnet','term'],
['VLAN','Mạng logic tách biệt trên cùng switch vật lý','term'],['NAT','Nhiều IP riêng chia sẻ IP công cộng','term'],
['VPN','Đường hầm mã hóa qua mạng công cộng','term'],['Băng thông','Lượng dữ liệu tối đa truyền trong một giây','term'],
['Độ trễ','Thời gian gói tin đi từ nguồn tới đích','term'],['TTL','Giới hạn số chặng của gói tin IPv4','term'],
['Loopback 127.0.0.1','Địa chỉ chỉ chính máy đó để tự kiểm tra','term'],['Cổng (port)','Số phân biệt dịch vụ trên cùng một máy','term']
].map((r,i)=>({id:'gp'+(i+1),term:r[0],def:r[1],kind:r[2]}));

/* ---------------- Tiện ích dùng chung ---------------- */
GM.rand=()=>Math.random();
GM.shuffle=a=>{const x=a.slice();for(let i=x.length-1;i>0;i--){const j=Math.floor(GM.rand()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x};
GM.norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d')
  .toLowerCase().replace(/[^a-z0-9]/g,'');
GM.fmt=n=>Number(n||0).toLocaleString('vi-VN');
GM.plays=(db,uid2)=>(db.gamePlays||[]).filter(p=>!uid2||p.studentId===uid2);
GM.cleanup=function(){
  if(GM.timer){clearInterval(GM.timer);GM.timer=null}
  if(GM.S&&GM.S.spinT){clearTimeout(GM.S.spinT);GM.S.spinT=null}
};
window.addEventListener('hashchange',()=>{GM.cleanup();GM.S=null});
/* Đồng hồ đếm ngược duy nhất cho mọi trò chơi: một interval, luôn được
   dọn khi đổi trang, kết thúc lượt hoặc bắt đầu đồng hồ mới. */
GM.countdown=function(sec,onEnd){
  GM.cleanup();
  const st=GM.S;if(!st)return;
  st.endsAt=Date.now()+sec*1000;st.totalSec=sec;
  const paint=()=>{
    const left=Math.max(0,(st.endsAt-Date.now())/1000);
    const t=$('#gm-time'),b=$('#gm-timebar');
    if(t){t.textContent=Math.ceil(left)+' giây';t.classList.toggle('gm-urgent',left<=5)}
    if(b){b.max=st.totalSec;b.value=left}
    return left;
  };
  paint();
  GM.timer=setInterval(()=>{
    if(GM.S!==st){GM.cleanup();return}
    if(paint()<=0){GM.cleanup();onEnd()}
  },200);
};
GM.leftSec=()=>GM.S&&GM.S.endsAt?Math.max(0,(GM.S.endsAt-Date.now())/1000):0;
GM.timeHtml=label=>`<div class="gm-clock">${icon('clock')}<span>${esc(label||'Thời gian còn lại')}</span>
  <b id="gm-time" role="timer">—</b><progress id="gm-timebar" class="gm-timebar" value="1" max="1" aria-label="Thời gian còn lại"></progress></div>`;
GM.lastQids=function(db,uid2,game){
  const p=GM.plays(db,uid2).filter(x=>x.game===game).sort((a,b)=>b.createdAt-a.createdAt)[0];
  return new Set(p&&p.details&&Array.isArray(p.details.qids)?p.details.qids:[]);
};
/* Chọn câu không trùng trong lượt, ưu tiên tránh câu của lượt gần nhất
   (chỉ dùng lại khi ngân hàng của lát cắt đó không còn đủ câu). */
GM.pick=function(pool,n,used,avoid){
  const fresh=GM.shuffle(pool.filter(q=>!used.has(q.id)&&!avoid.has(q.id)));
  const rest=GM.shuffle(pool.filter(q=>!used.has(q.id)&&avoid.has(q.id)));
  const out=[...fresh,...rest].slice(0,n);
  out.forEach(q=>used.add(q.id));
  return out;
};
GM.qDiff=(diff,used,avoid,topic)=>GM.pick(GM.BANK.filter(q=>q.diff===diff&&(!topic||q.topic===topic)),1,used,avoid)[0]
  ||GM.pick(GM.BANK.filter(q=>!topic||q.topic===topic),1,used,avoid)[0];
GM.noteQ=function(st,q,ok,elapsedSec){
  st.details.qids.push(q.id);
  st.details.topicTotal[q.topic]=(st.details.topicTotal[q.topic]||0)+1;
  if(ok){
    st.correct++;
    st.details.topicCorrect[q.topic]=(st.details.topicCorrect[q.topic]||0)+1;
    if(elapsedSec!=null&&elapsedSec<=5)st.details.fastCorrect++;
  }
};
GM.newState=function(game,level,s){
  GM.cleanup();
  GM.S={game,level,s,trial:s.role!=='student',startedAt:Date.now(),score:0,correct:0,
    idx:0,locked:false,finished:false,used:new Set(),
    avoid:s.role==='student'?GM.lastQids(NG.db(),s.id,game):new Set(),
    details:{level:level||null,qids:[],topicCorrect:{},topicTotal:{},fastCorrect:0}};
  return GM.S;
};
GM.root=()=>$('#gm-root');
GM.head=function(game,extra){
  const g=GM.GAMES[game];
  return `<div class="gm-play-head"><a class="btn btn-ghost btn-sm" href="#/games">${icon('arrowL')} Trò chơi</a>
    <h3>${icon(g.icon)} ${esc(g.name)}</h3>${extra||''}
    <span class="gm-scorepill">Điểm <b id="gm-score">${GM.fmt(GM.S?GM.S.score:0)}</b></span></div>`;
};
GM.paintScore=()=>{const e=$('#gm-score');if(e&&GM.S)e.textContent=GM.fmt(GM.S.score)};
GM.mcqHtml=function(q,opts){
  return `<p class="gm-q">${esc(q.q)}</p>
  <div class="gm-opts">${opts.map((o,i)=>`<button type="button" class="gm-opt" data-i="${i}">
    <span class="gm-opt-key">${'ABCD'[i]}</span><span class="gm-opt-text">${esc(o)}</span></button>`).join('')}</div>
  <div class="gm-feedback" id="gm-feedback" aria-live="polite"></div>`;
};
/* Gắn đáp án trắc nghiệm: khóa ngay lần bấm đầu (chống cộng điểm trùng),
   tô đáp án đúng/sai rồi trả kết quả cho từng trò chơi tự quyết bước sau. */
GM.bindMcq=function(q,opts,onDone){
  $$('.gm-opt').forEach(b=>b.onclick=()=>{
    const st=GM.S;if(!st||st.locked)return;st.locked=true;
    const chosen=opts[Number(b.dataset.i)],ok=chosen===q.correct;
    $$('.gm-opt').forEach((x,i)=>{
      x.disabled=true;
      if(opts[i]===q.correct)x.classList.add('gm-right');
      else if(x===b)x.classList.add('gm-wrong');
    });
    onDone(ok,chosen);
  });
};
GM.feedback=function(ok,q,extra){
  const f=$('#gm-feedback');if(!f)return;
  f.className='gm-feedback show '+(ok?'gm-fb-ok':'gm-fb-bad');
  f.innerHTML=`<b>${ok?'Chính xác!':'Chưa đúng.'}</b> ${ok?'':`Đáp án đúng: <b>${esc(q.correct)}</b>. `}
    <span>${esc(q.explain||'')}</span>${extra||''}`;
};

/* ---------------- Lưu lượt chơi + kết quả ---------------- */
GM.finish=function(st,maxScore,total,note){
  if(!st||st.finished)return null;   /* bấm nhiều lần cũng chỉ lưu một lượt */
  st.finished=true;GM.cleanup();
  st.score=Math.max(0,Math.round(st.score));
  const durationSec=Math.max(1,Math.round((Date.now()-st.startedAt)/1000));
  let fresh=[];
  if(!st.trial){
    NG.mutate(db=>{
      db.gamePlays.push({id:uid(),studentId:st.s.id,game:st.game,score:st.score,
        maxScore:Math.round(maxScore),durationSec,createdAt:Date.now(),
        details:{...st.details,correct:st.correct,total}});
      fresh=GM.awardBadges(db,st.s.id);
    });
    fresh.forEach(b=>toast('Huy hiệu mới: '+b.name,'success'));
    if(typeof updateBell==='function')updateBell();
  }
  const r=GM.root();if(!r)return null;
  r.innerHTML=`<div class="card gm-result" id="gm-result" data-score="${st.score}" data-game="${st.game}">
    <div class="gm-result-ico">${icon('trophy')}</div>
    <h3>${st.trial?'Kết quả chơi thử':'Hoàn thành lượt chơi'}</h3>
    <p class="gm-result-score"><b>${GM.fmt(st.score)}</b> / ${GM.fmt(maxScore)} điểm</p>
    <p class="text-muted">Đúng ${st.correct}/${total} · Thời gian ${durationSec} giây${note?' · '+esc(note):''}</p>
    ${st.trial?`<p class="gm-note">${icon('eye')} Chế độ thử của giảng viên: lượt này không được lưu và không vào bảng xếp hạng của sinh viên.</p>`
      :`<p class="gm-note">${icon('check')} Lượt chơi đã lưu. Bảng xếp hạng lấy lượt tốt nhất của mỗi trò chơi nên chơi lại chỉ có lợi khi bạn vượt kỷ lục của chính mình.</p>`}
    ${fresh.length?`<div class="gm-fresh">${fresh.map(b=>`<span class="badge badge-amber">${icon('gmMedal')} Huy hiệu mới: ${esc(b.name)}</span>`).join('')}</div>`:''}
    <div class="gm-actions">
      <button type="button" class="btn btn-primary" id="gm-again">${icon('refresh')} Chơi lại</button>
      <a class="btn btn-soft" href="#/games">Chọn trò chơi khác</a>
      <a class="btn btn-ghost" href="#/games/xep-hang-${st.game}">${icon('trophy')} Bảng xếp hạng của trò này</a>
    </div></div>`;
  const again=$('#gm-again');
  if(again)again.onclick=()=>GM.setup(st.game,st.s);
  return st;
};

/* ---------------- Bảng xếp hạng: cách tính ---------------- */
GM.periodStart=function(period){
  if(period==='today')return NG.todayKey();
  if(period!=='week')return null;
  const [y,m,d]=NG.todayKey().split('-').map(Number);
  const t=new Date(Date.UTC(y,m-1,d));
  t.setUTCDate(t.getUTCDate()-((t.getUTCDay()+6)%7));   /* thứ Hai, giờ Việt Nam */
  return t.toISOString().slice(0,10);
};
GM.inPeriod=(p,start)=>!start||NG.dayKey(p.createdAt)>=start;
GM.board=function(db,game,period){
  const start=GM.periodStart(period||'all');
  const students=(db.users||[]).filter(u=>u.role==='student');
  const rows=[];
  students.forEach(u=>{
    const ps=GM.plays(db,u.id).filter(p=>GM.inPeriod(p,start)&&(!game||game==='all'||p.game===game)
      &&GM.GAMES[p.game]);
    if(!ps.length)return;
    const best={};
    ps.forEach(p=>{best[p.game]=Math.max(best[p.game]||0,p.score||0)});
    rows.push({user:u,score:Object.values(best).reduce((a,b)=>a+b,0),best,plays:ps.length,
      badges:(db.badgesEarned||[]).filter(b=>b.studentId===u.id).length,
      last:Math.max(...ps.map(p=>p.createdAt))});
  });
  rows.sort((a,b)=>b.score-a.score||a.plays-b.plays||a.user.name.localeCompare(b.user.name,'vi'));
  let rank=0,prev=null;
  rows.forEach((r,i)=>{if(r.score!==prev){rank=i+1;prev=r.score}r.rank=rank});
  return rows;
};

/* ---------------- Huy hiệu NextGen (điều kiện đo từ dữ liệu thật) ---------------- */
GM.stats=function(db,uid2){
  const ps=GM.plays(db,uid2),topic={};
  let fast=0;
  ps.forEach(p=>{
    const d=p.details||{};
    Object.entries(d.topicCorrect||{}).forEach(([k,v])=>{topic[k]=(topic[k]||0)+v});
    fast+=d.fastCorrect||0;
  });
  const days=new Set([...ps,...(db.lessonChecks||[]).filter(x=>x.studentId===uid2)]
    .map(x=>NG.dayKey(x.createdAt)));
  const games=new Set(ps.map(p=>p.game).filter(g=>GM.GAMES[g]));
  const row=GM.board(db,'all','all').find(r=>r.user.id===uid2);
  return {plays:ps.length,topic,fast,days:days.size,games:games.size,
    rank:row?row.rank:null,score:row?row.score:0};
};
GM.BADGES=[
 {id:'gm-rookie',name:'Tân binh mạng',icon:'play',cond:'Hoàn thành lượt chơi kiến thức đầu tiên.',
  prog:st=>[Math.min(st.plays,1),1,'lượt chơi']},
 {id:'gm-osi',name:'Bậc thầy OSI',icon:'grid',cond:'Trả lời đúng tổng cộng 10 câu chủ đề Mô hình OSI trong các trò chơi.',
  prog:st=>[Math.min(st.topic.osi||0,10),10,'câu OSI đúng']},
 {id:'gm-subnet',name:'Chuyên gia Subnet',icon:'calc',cond:'Trả lời đúng tổng cộng 10 câu Subnetting, kể cả câu tính subnet sinh ngẫu nhiên.',
  prog:st=>[Math.min(st.topic.subnet||0,10),10,'câu subnet đúng']},
 {id:'gm-champion',name:'Nhà vô địch',icon:'trophy',cond:'Đứng hạng 1 bảng xếp hạng tổng hợp sau khi đã chơi ít nhất 3 trò chơi khác nhau.',
  prog:st=>[st.rank===1&&st.games>=3?1:0,1,st.rank?`hiện hạng ${st.rank}, đã chơi ${st.games}/5 trò`:'chưa có lượt chơi']},
 {id:'gm-persistent',name:'Học tập bền bỉ',icon:'flame',cond:'Có hoạt động học (trò chơi hoặc kiểm tra cuối bài) trong 5 ngày khác nhau theo giờ Việt Nam.',
  prog:st=>[Math.min(st.days,5),5,'ngày học']},
 {id:'gm-reflex',name:'Phản xạ nhanh',icon:'zap',cond:'Trả lời đúng 12 câu trong vòng 5 giây mỗi câu ở các trò chơi có đồng hồ.',
  prog:st=>[Math.min(st.fast,12),12,'câu đúng nhanh']},
 {id:'gm-explorer',name:'Người khám phá',icon:'globe',cond:'Chơi hoàn chỉnh cả 5 trò chơi kiến thức ít nhất một lượt mỗi trò.',
  prog:st=>[Math.min(st.games,5),5,'trò chơi']}
];
/* Cấp huy hiệu còn thiếu mà đã đủ điều kiện; gọi bên trong NG.mutate.
   Không cấp trùng (kiểm tra badgesEarned), không cấp khi chưa đủ. */
GM.awardBadges=function(db,uid2){
  const user=(db.users||[]).find(u=>u.id===uid2);
  if(!user||user.role!=='student')return [];
  const had=new Set((db.badgesEarned||[]).filter(b=>b.studentId===uid2).map(b=>b.badgeId));
  const st=GM.stats(db,uid2),fresh=[];
  GM.BADGES.forEach(b=>{
    if(had.has(b.id))return;
    const [cur,target]=b.prog(st);
    if(cur<target)return;
    db.badgesEarned.push({id:uid(),studentId:uid2,badgeId:b.id,earnedAt:Date.now()});
    NG.notify(uid2,'badge','Huy hiệu mới: '+b.name,b.cond,'badges',db);
    fresh.push(b);
  });
  return fresh;
};

/* ---------------- Màn hình luật chơi + chọn cấp độ ---------------- */
GM.LEVELS={
 picture:{easy:{label:'Dễ',sec:45,base:100,note:'45 giây/hình · 100 điểm/hình'},
   medium:{label:'Trung bình',sec:30,base:140,note:'30 giây/hình · 140 điểm/hình'},
   hard:{label:'Khó',sec:20,base:180,note:'20 giây/hình · 180 điểm/hình'}},
 match:{easy:{label:'Dễ',pairs:6,sec:180,note:'6 cặp · 3 phút'},
   medium:{label:'Trung bình',pairs:8,sec:150,note:'8 cặp · 2 phút 30'},
   hard:{label:'Khó',pairs:10,sec:120,note:'10 cặp · 2 phút'}},
 expert:{easy:{label:'Cơ bản',sec:15,base:80,bonus:40,diffs:[1,1,1,1,1,2,2,2,2,3],note:'15 giây/câu · tối đa 1.200 điểm'},
   medium:{label:'Nâng cao',sec:12,base:100,bonus:50,diffs:[1,1,2,2,2,2,3,3,3,3],note:'12 giây/câu · tối đa 1.500 điểm'},
   hard:{label:'Chuyên gia',sec:10,base:120,bonus:60,diffs:[2,2,2,3,3,3,3,3,3,3],note:'10 giây/câu · tối đa 1.800 điểm'}}
};
GM.RULES={
 picture:['8 hình mỗi lượt. Gõ thuật ngữ bạn đoán — không phân biệt hoa thường, dấu tiếng Việt hay khoảng cách, và chấp nhận các biến thể quen thuộc (ví dụ “tường lửa” hoặc “firewall”).',
  'Tối đa 3 lần đoán mỗi hình, mỗi lần sai trừ 10 điểm của hình đó. Gợi ý 1 trừ 30 điểm, gợi ý 2 (chữ cái đầu) trừ thêm 50 điểm.',
  'Đoán đúng còn được cộng tối đa 30 điểm tốc độ theo thời gian còn lại. Hết giờ hoặc bỏ qua thì hình đó 0 điểm và đáp án được hiện ra.'],
 wheel:['6 vòng quay. Kim ở trên cùng chỉ vào chủ đề nào thì bạn trả lời câu hỏi của chủ đề đó trong 30 giây.',
  'Điểm vòng tăng dần: 100, 100, 200, 200, 300 và vòng thử thách cuối 500 điểm với câu khó nhất.',
  'Đúng từ 3 vòng liên tiếp trở lên được cộng thêm 50 điểm mỗi vòng. Sai hoặc hết giờ thì vòng đó 0 điểm, vẫn chơi tiếp vòng sau.'],
 millionaire:['12 câu trắc nghiệm khó dần, 45 giây mỗi câu. Thang điểm từ 50 tới 1.500, hai mốc an toàn ở câu 4 (250 điểm) và câu 8 (850 điểm).',
  'Trợ giúp mỗi thứ một lần: 50:50 loại hai phương án sai; Gợi ý chuyên gia nêu chủ đề và loại thêm một phương án sai.',
  'Trả lời sai hoặc hết giờ: lượt kết thúc và điểm tụt về mốc an toàn gần nhất đã qua (chưa qua mốc nào thì 0). Bấm “Dừng, bảo toàn điểm” trước khi trả lời để giữ nguyên điểm câu trước.'],
 match:['Bấm một thuật ngữ ở cột trái rồi bấm định nghĩa đúng ở cột phải (thứ tự ngược lại cũng được).',
  'Mỗi cặp đúng 100 điểm, mỗi lần ghép sai trừ 15 điểm. Ghép xong trước giờ được cộng tối đa 200 điểm tốc độ theo thời gian còn lại.',
  'Hết giờ lượt vẫn được lưu với số cặp đã ghép đúng, không có điểm tốc độ.'],
 expert:['10 câu hỏi nhanh khó dần, trong đó có 2 câu tính subnet sinh ngẫu nhiên bằng chính bộ tính của NetWiz.',
  'Mỗi câu có đồng hồ riêng: đúng được điểm cơ bản của cấp độ cộng điểm tốc độ theo thời gian còn lại.',
  'Sai hoặc hết giờ thì câu đó 0 điểm, đáp án và giải thích hiện ra trước khi sang câu tiếp.']
};
GM.setup=function(game,s){
  GM.cleanup();GM.S=null;
  const g=GM.GAMES[game],r=GM.root();if(!r||!g)return;
  const lv=GM.LEVELS[game];
  r.innerHTML=`<div class="card gm-setup">
    <div class="gm-play-head"><a class="btn btn-ghost btn-sm" href="#/games">${icon('arrowL')} Trò chơi</a>
    <h3>${icon(g.icon)} ${esc(g.name)}</h3></div>
    <p class="text-muted">${esc(g.desc)}</p>
    <h4 class="gm-sub">Luật chơi và cách tính điểm</h4>
    <ul class="gm-rules">${GM.RULES[game].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
    ${lv?`<h4 class="gm-sub">Cấp độ</h4><div class="gm-levels" role="radiogroup" aria-label="Cấp độ">
      ${Object.entries(lv).map(([k,v])=>`<label class="gm-level"><input type="radio" name="gm-level" value="${k}" ${k==='medium'?'checked':''}>
        <b>${esc(v.label)}</b><span>${esc(v.note)}</span></label>`).join('')}</div>`:''}
    ${s.role!=='student'?`<p class="gm-note">${icon('eye')} Bạn đang xem với vai trò giảng viên: chơi thử được, nhưng điểm không được lưu vào bảng xếp hạng của sinh viên.</p>`:''}
    <div class="gm-actions"><button type="button" class="btn btn-primary" id="gm-begin">${icon('play')} Bắt đầu chơi</button>
    <a class="btn btn-soft" href="#/games/xep-hang-${game}">${icon('trophy')} Bảng xếp hạng của trò này</a></div>
  </div>`;
  $('#gm-begin').onclick=()=>{
    const sel=$('input[name="gm-level"]:checked');
    GM.START[game](s,sel?sel.value:null);
  };
};
GM.nextBtn=function(label,fn){
  const w=$('#gm-next-wrap');if(!w)return;
  w.innerHTML=`<button type="button" class="btn btn-primary" id="gm-next">${esc(label)} ${icon('arrowR')}</button>`;
  $('#gm-next').onclick=e=>{e.currentTarget.disabled=true;fn()};
};

/* ================= 1. Đuổi hình bắt chữ ================= */
GM.START={};
GM.START.picture=function(s,level){
  const L=GM.LEVELS.picture[level]||GM.LEVELS.picture.medium;
  const st=GM.newState('picture',level,s);
  st.items=GM.pick(GM.PICTURES,8,st.used,st.avoid);
  const max=8*(L.base+30);
  const show=()=>{
    if(GM.S!==st)return;
    if(st.idx>=st.items.length)return GM.finish(st,max,8);
    const it=st.items[st.idx];
    st.locked=false;st.attempts=0;st.hints=0;st.penalty=0;
    GM.root().innerHTML=`<div class="card gm-play">${GM.head('picture',
      `<span class="badge badge-blue">Hình ${st.idx+1}/8</span>`)}
      ${GM.timeHtml()}
      <div class="gm-art" role="img" aria-label="Hình minh họa gợi ý: ${esc(it.clue)}">
        <svg viewBox="0 0 320 200" focusable="false">${it.art()}</svg></div>
      <p class="gm-clue">${esc(it.clue)}</p>
      <div id="gm-hints"></div>
      <form class="gm-answer" id="gm-answer-form">
        <label class="gm-sr" for="gm-answer">Thuật ngữ bạn đoán</label>
        <input id="gm-answer" type="text" autocomplete="off" placeholder="Gõ thuật ngữ, ví dụ: router">
        <button type="submit" class="btn btn-primary" id="gm-check">${icon('check')} Kiểm tra</button>
      </form>
      <div class="gm-actions gm-actions-sub">
        <button type="button" class="btn btn-soft btn-sm" id="gm-hint">${icon('eye')} Gợi ý (trừ điểm)</button>
        <button type="button" class="btn btn-ghost btn-sm" id="gm-skip">Bỏ qua hình này</button>
        <span class="small text-muted" id="gm-attempts">Còn 3 lần đoán</span>
      </div>
      <div class="gm-feedback" id="gm-feedback" aria-live="polite"></div>
      <div class="gm-actions" id="gm-next-wrap"></div></div>`;
    const input=$('#gm-answer');input.focus();
    const resolve=(ok,msg)=>{
      if(st.locked)return;st.locked=true;GM.cleanup();
      const left=GM.leftSec();
      let gained=0;
      if(ok)gained=Math.max(20,L.base-st.penalty-st.attempts*10)+Math.round(left/L.sec*30);
      st.score+=gained;GM.paintScore();
      GM.noteQ(st,it,ok,L.sec-left);
      const f=$('#gm-feedback');
      f.className='gm-feedback show '+(ok?'gm-fb-ok':'gm-fb-bad');
      f.innerHTML=`<b>${esc(msg)}</b> Đáp án: <b>${esc(it.answer)}</b>.${ok?` Cộng ${gained} điểm.`:''}`;
      ['#gm-check','#gm-hint','#gm-skip'].forEach(x=>{const e=$(x);if(e)e.disabled=true});
      input.disabled=true;
      GM.nextBtn(st.idx+1>=8?'Xem kết quả':'Hình tiếp theo',()=>{st.idx++;show()});
    };
    st._resolve=resolve;
    GM.countdown(L.sec,()=>resolve(false,'Hết giờ!'));
    $('#gm-answer-form').onsubmit=e=>{
      e.preventDefault();if(st.locked)return;
      const v=GM.norm(input.value),f=$('#gm-feedback');
      if(!v){f.className='gm-feedback show gm-fb-bad';f.innerHTML='<b>Hãy gõ một thuật ngữ trước đã.</b> Lượt trống không bị trừ lần đoán.';return}
      if([it.answer,...it.variants].some(a=>GM.norm(a)===v))return resolve(true,'Chính xác!');
      st.attempts++;
      if(st.attempts>=3)return resolve(false,'Hết 3 lần đoán.');
      $('#gm-attempts').textContent=`Còn ${3-st.attempts} lần đoán`;
      f.className='gm-feedback show gm-fb-bad';
      f.innerHTML=`<b>Chưa đúng.</b> Trừ 10 điểm của hình này, bạn còn ${3-st.attempts} lần đoán.`;
      input.select();
    };
    $('#gm-hint').onclick=e=>{
      if(st.locked||st.hints>=2)return;
      st.hints++;
      const box=$('#gm-hints');
      if(st.hints===1){st.penalty+=30;box.innerHTML+=`<p class="gm-hintline">${icon('eye')} ${esc(it.hint)} <span class="text-muted">(−30 điểm)</span></p>`}
      else{
        st.penalty+=50;
        const pat=it.answer.split(/\s+/).map(w=>w[0].toUpperCase()+' _'.repeat(Math.max(0,w.length-1))).join('   ');
        box.innerHTML+=`<p class="gm-hintline">${icon('eye')} Chữ cái đầu: <b class="gm-pattern">${esc(pat)}</b> <span class="text-muted">(−50 điểm)</span></p>`;
        e.currentTarget.disabled=true;
      }
    };
    $('#gm-skip').onclick=()=>resolve(false,'Đã bỏ qua.');
  };
  show();
};

/* ================= 2. Chiếc nón kỳ diệu ================= */
GM.WHEEL=['osi','proto','ip','subnet','device','security'];
GM.WHEEL_LABEL={osi:'OSI',proto:'Giao thức',ip:'Địa chỉ IP',subnet:'Subnetting',device:'Thiết bị',security:'Bảo mật'};
GM.wheelSvg=function(){
  const cx=170,cy=170,r=158;
  const pt=(a,rr)=>[cx+rr*Math.sin(a*Math.PI/180),cy-rr*Math.cos(a*Math.PI/180)];
  const segs=GM.WHEEL.map((t,i)=>{
    const [x1,y1]=pt(i*60,r),[x2,y2]=pt((i+1)*60,r),mid=i*60+30,[lx,ly]=pt(mid,r*.64);
    const flip=mid>90&&mid<270;
    return `<path class="gm-seg gm-seg${i}" d="M${cx} ${cy} L${x1.toFixed(1)} ${y1.toFixed(1)} A${r} ${r} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z"/>
    <text class="gm-seg-txt" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" transform="rotate(${flip?mid+180:mid} ${lx.toFixed(1)} ${ly.toFixed(1)})">${esc(GM.WHEEL_LABEL[t])}</text>`;
  }).join('');
  return `<div class="gm-wheel-wrap">
    <div class="gm-pointer" aria-hidden="true"></div>
    <svg class="gm-wheel" id="gm-wheel" viewBox="0 0 340 340" role="img" aria-label="Vòng quay 6 chủ đề: ${GM.WHEEL.map(t=>GM.WHEEL_LABEL[t]).join(', ')}">
      <g id="gm-wheel-g">${segs}</g>
      <circle class="gm-hub" cx="170" cy="170" r="34"/><text class="gm-hub-txt" x="170" y="176">NetWiz</text>
    </svg></div>`;
};
GM.START.wheel=function(s){
  const st=GM.newState('wheel',null,s);
  const points=[100,100,200,200,300,500],diffs=[1,1,2,2,3,3];
  st.streak=0;st.prevTopic=null;
  GM.root().innerHTML=`<div class="card gm-play">${GM.head('wheel','<span class="badge badge-blue" id="gm-round"></span>')}
    <div class="gm-wheel-layout"><div>${GM.wheelSvg()}</div><div id="gm-wheel-panel"></div></div></div>`;
  const g=$('#gm-wheel-g');
  g.style.setProperty('--gm-rot',GM.wheelRot+'deg');
  const panel=()=>$('#gm-wheel-panel');
  const ready=()=>{
    if(GM.S!==st)return;
    if(st.idx>=6)return GM.finish(st,1600,6);
    $('#gm-round').textContent=`Vòng ${st.idx+1}/6 · ${points[st.idx]} điểm`;
    panel().innerHTML=`<h4 class="gm-sub">${st.idx===5?'Vòng thử thách cuối':'Vòng '+(st.idx+1)} — ${points[st.idx]} điểm</h4>
      <p class="text-muted">Quay để chọn chủ đề. Kim dừng ở đâu, câu hỏi thuộc chủ đề đó.${st.streak>=2?' Đúng vòng này nữa là chuỗi '+ (st.streak+1) +' và được cộng 50 điểm thưởng.':''}</p>
      <div class="gm-actions"><button type="button" class="btn btn-primary" id="gm-spin">${icon('refresh')} Quay vòng quay</button></div>
      <p class="small text-muted">Thang điểm: 100 · 100 · 200 · 200 · 300 · 500, cộng 50 mỗi vòng khi đúng từ 3 vòng liên tiếp.</p>`;
    $('#gm-spin').onclick=e=>{
      e.currentTarget.disabled=true;
      let i;
      do{i=Math.floor(GM.rand()*6)}while(GM.WHEEL[i]===st.prevTopic);
      const topic=GM.WHEEL[i];st.prevTopic=topic;
      /* Góc dừng tính thật: ô i chiếm [i*60,(i+1)*60) đo từ kim trên cùng,
         quay thêm 5 vòng rồi dừng lệch ngẫu nhiên tối đa 18 độ khỏi tâm ô
         nên kim luôn chỉ trong ô của chủ đề sắp hỏi. */
      const jitter=Math.round(GM.rand()*36-18);
      const want=(360-(i*60+30+jitter)%360)%360;
      const cur=((GM.wheelRot%360)+360)%360;
      GM.wheelRot+=5*360+((want-cur+360)%360);
      const still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
      const ms=still?300:3200;
      g.style.setProperty('--gm-spin',ms+'ms');
      g.style.setProperty('--gm-rot',GM.wheelRot+'deg');
      panel().innerHTML=`<p class="text-muted" id="gm-spinning">Vòng quay đang quay…</p>`;
      st.spinT=setTimeout(()=>{if(GM.S===st)ask(topic)},ms+90);
    };
  };
  const ask=topic=>{
    const diff=diffs[st.idx];
    const q=(topic==='subnet'&&st.idx>=2&&GM.rand()<0.6)?GM.subnetQ(diff):GM.qDiff(diff,st.used,st.avoid,topic);
    st.used.add(q.id);st.locked=false;
    const opts=GM.shuffle(q.options);
    panel().innerHTML=`<p class="gm-wheel-topic" id="gm-wheel-topic" data-topic="${topic}">${icon('check')} Kim dừng ở chủ đề <b>${esc(GM.TOPICS[topic])}</b> · ${points[st.idx]} điểm</p>
      ${GM.timeHtml()}${GM.mcqHtml(q,opts)}<div class="gm-actions" id="gm-next-wrap"></div>`;
    const done=(ok,msg)=>{
      GM.cleanup();
      const left=GM.leftSec();
      st.streak=ok?st.streak+1:0;
      const bonus=ok&&st.streak>=3?50:0;
      const gained=ok?points[st.idx]+bonus:0;
      st.score+=gained;GM.paintScore();
      GM.noteQ(st,q,ok,30-left);
      GM.feedback(ok,q,(msg?` <b>${esc(msg)}</b>`:'')+(gained?` Cộng ${gained} điểm${bonus?' (gồm 50 điểm chuỗi)':''}.`:''));
      GM.nextBtn(st.idx+1>=6?'Xem kết quả':'Vòng tiếp theo',()=>{st.idx++;ready()});
    };
    GM.countdown(30,()=>{
      if(st.locked)return;st.locked=true;
      $$('.gm-opt').forEach((x,i)=>{x.disabled=true;if(opts[i]===q.correct)x.classList.add('gm-right')});
      done(false,'Hết giờ!');
    });
    GM.bindMcq(q,opts,ok=>done(ok));
  };
  ready();
};

/* ================= 3. Ai là triệu phú ================= */
GM.LADDER=[50,100,150,250,400,550,700,850,1000,1150,1300,1500];
GM.START.millionaire=function(s){
  const st=GM.newState('millionaire',null,s);
  st.qs=[1,1,1,1,2,2,2,2,3,3,3,3].map(d=>GM.qDiff(d,st.used,st.avoid));
  st.fifty=false;st.hintUsed=false;
  const safe=i=>i>=8?850:i>=4?250:0;
  const show=()=>{
    if(GM.S!==st)return;
    const q=st.qs[st.idx];st.locked=false;
    const opts=GM.shuffle(q.options);
    GM.root().innerHTML=`<div class="card gm-play">${GM.head('millionaire',
      `<span class="badge badge-blue">Câu ${st.idx+1}/12 · ${GM.fmt(GM.LADDER[st.idx])} điểm</span>`)}
      <div class="gm-million"><div>
        ${GM.timeHtml()}
        <p class="small text-muted">Chủ đề ẩn tới khi bạn dùng gợi ý · mốc an toàn hiện có: <b>${GM.fmt(safe(st.idx))} điểm</b></p>
        ${GM.mcqHtml(q,opts)}
        <div class="gm-actions gm-actions-sub">
          <button type="button" class="btn btn-soft btn-sm" id="gm-fifty" ${st.fifty?'disabled':''}>50:50</button>
          <button type="button" class="btn btn-soft btn-sm" id="gm-hintline" ${st.hintUsed?'disabled':''}>${icon('eye')} Gợi ý chuyên gia</button>
          <button type="button" class="btn btn-ghost btn-sm" id="gm-walk">${icon('shield')} Dừng, bảo toàn ${GM.fmt(st.idx?GM.LADDER[st.idx-1]:0)} điểm</button>
        </div>
        <div id="gm-hint-box"></div>
        <div class="gm-actions" id="gm-next-wrap"></div>
      </div>
      <ol class="gm-ladder" aria-label="Thang điểm">${GM.LADDER.map((v,i)=>
        `<li class="${i===st.idx?'gm-now':''} ${i<st.idx?'gm-done':''} ${i===3||i===7?'gm-safe':''}">
          <span>Câu ${i+1}</span><b>${GM.fmt(v)}</b>${i===3||i===7?'<em>mốc an toàn</em>':''}</li>`).reverse().join('')}
      </ol></div></div>`;
    const removeWrong=n=>{
      const cand=GM.shuffle($$('.gm-opt').filter((x,i)=>opts[i]!==q.correct&&!x.disabled));
      cand.slice(0,n).forEach(x=>{x.disabled=true;x.classList.add('gm-gone')});
    };
    $('#gm-fifty').onclick=e=>{if(st.locked||st.fifty)return;st.fifty=true;e.currentTarget.disabled=true;removeWrong(2)};
    $('#gm-hintline').onclick=e=>{
      if(st.locked||st.hintUsed)return;st.hintUsed=true;e.currentTarget.disabled=true;removeWrong(1);
      $('#gm-hint-box').innerHTML=`<p class="gm-hintline">${icon('eye')} Chuyên gia: câu này thuộc chủ đề <b>${esc(GM.TOPICS[q.topic])}</b>, độ khó ${q.diff}/3. Một phương án sai đã bị loại.</p>`;
    };
    $('#gm-walk').onclick=()=>{
      if(st.locked)return;st.locked=true;GM.cleanup();
      st.score=st.idx?GM.LADDER[st.idx-1]:0;
      st.details.walkedAwayAt=st.idx+1;
      GM.finish(st,1500,12,'dừng ở câu '+(st.idx+1)+' để bảo toàn điểm');
    };
    const done=(ok,msg)=>{
      GM.cleanup();
      const left=GM.leftSec();
      GM.noteQ(st,q,ok,45-left);
      ['#gm-fifty','#gm-hintline','#gm-walk'].forEach(x=>{const e=$(x);if(e)e.disabled=true});
      if(ok){
        st.score=GM.LADDER[st.idx];GM.paintScore();
        GM.feedback(true,q,` Bạn đang có <b>${GM.fmt(st.score)} điểm</b>${st.idx===3||st.idx===7?' và vừa chạm mốc an toàn':''}.`);
        if(st.idx+1>=12)GM.nextBtn('Nhận 1.500 điểm',()=>GM.finish(st,1500,12,'vượt qua cả 12 câu'));
        else GM.nextBtn('Câu '+(st.idx+2),()=>{st.idx++;show()});
      }else{
        st.score=safe(st.idx);GM.paintScore();
        GM.feedback(false,q,` ${msg?esc(msg)+' ':''}Theo luật, điểm tụt về mốc an toàn gần nhất: <b>${GM.fmt(st.score)} điểm</b>.`);
        GM.nextBtn('Xem kết quả',()=>GM.finish(st,1500,12,'dừng ở câu '+(st.idx+1)));
      }
    };
    GM.countdown(45,()=>{
      if(st.locked)return;st.locked=true;
      $$('.gm-opt').forEach((x,i)=>{x.disabled=true;if(opts[i]===q.correct)x.classList.add('gm-right')});
      done(false,'Hết giờ!');
    });
    GM.bindMcq(q,opts,ok=>done(ok));
  };
  show();
};

/* ================= 4. Ghép cặp thuật ngữ ================= */
GM.START.match=function(s,level){
  const L=GM.LEVELS.match[level]||GM.LEVELS.match.medium;
  const st=GM.newState('match',level,s);
  const pairs=GM.pick(GM.PAIRS,L.pairs,st.used,st.avoid);
  st.details.qids=pairs.map(p=>p.id);
  const left=GM.shuffle(pairs),right=GM.shuffle(pairs);
  let selL=null,selR=null,matched=0,wrong=0,busy=false;
  const max=L.pairs*100+200;
  GM.root().innerHTML=`<div class="card gm-play">${GM.head('match',
    `<span class="badge badge-blue" id="gm-matched">0/${L.pairs} cặp</span>`)}
    ${GM.timeHtml()}
    <p class="small text-muted">Thuật ngữ, giao thức và thiết bị ở cột trái; định nghĩa, chức năng và nhiệm vụ ở cột phải. Ghép sai trừ 15 điểm.</p>
    <div class="gm-match">
      <div class="gm-match-col" aria-label="Thuật ngữ">${left.map((p,i)=>
        `<button type="button" class="gm-pair gm-pair-l" data-i="${i}">${esc(p.term)}</button>`).join('')}</div>
      <div class="gm-match-col" aria-label="Định nghĩa">${right.map((p,i)=>
        `<button type="button" class="gm-pair gm-pair-r" data-i="${i}">${esc(p.def)}</button>`).join('')}</div>
    </div>
    <div class="gm-feedback" id="gm-feedback" aria-live="polite"></div></div>`;
  const score=bonus=>Math.max(0,matched*100-wrong*15+(bonus||0));
  const end=(doneAll,msg)=>{
    if(st.finished)return;
    const leftSec=GM.leftSec();
    st.correct=matched;st.details.wrongAttempts=wrong;
    st.score=score(doneAll?Math.round(leftSec/L.sec*200):0);
    GM.finish(st,max,L.pairs,msg+(wrong?` · ghép sai ${wrong} lần`:' · không sai lần nào'));
  };
  GM.countdown(L.sec,()=>end(false,'hết giờ'));
  const tryPair=()=>{
    if(selL==null||selR==null)return;
    const a=left[selL],b=right[selR];
    const elL=$(`.gm-pair-l[data-i="${selL}"]`),elR=$(`.gm-pair-r[data-i="${selR}"]`);
    selL=selR=null;
    const f=$('#gm-feedback');
    if(a.id===b.id){
      matched++;
      [elL,elR].forEach(e=>{e.disabled=true;e.classList.remove('gm-sel');e.classList.add('gm-matched')});
      $('#gm-matched').textContent=`${matched}/${L.pairs} cặp`;
      st.score=score();GM.paintScore();
      f.className='gm-feedback show gm-fb-ok';f.innerHTML=`<b>Đúng:</b> ${esc(a.term)} — ${esc(a.def)}.`;
      if(matched>=L.pairs)end(true,'ghép xong trước giờ, có điểm tốc độ');
    }else{
      wrong++;busy=true;st.score=score();GM.paintScore();
      [elL,elR].forEach(e=>e.classList.add('gm-shake'));
      f.className='gm-feedback show gm-fb-bad';f.innerHTML=`<b>Chưa khớp</b> (−15 điểm). Thử cặp khác nhé.`;
      setTimeout(()=>{[elL,elR].forEach(e=>e.classList.remove('gm-sel','gm-shake'));busy=false},520);
    }
  };
  const wire=(sel,set)=>$$(sel).forEach(b=>b.onclick=()=>{
    if(busy||b.disabled||GM.S!==st)return;
    $$(sel).forEach(x=>x.classList.remove('gm-sel'));
    b.classList.add('gm-sel');set(Number(b.dataset.i));tryPair();
  });
  wire('.gm-pair-l',i=>{selL=i});
  wire('.gm-pair-r',i=>{selR=i});
};

/* ================= 5. Thử thách chuyên gia mạng ================= */
GM.START.expert=function(s,level){
  const L=GM.LEVELS.expert[level]||GM.LEVELS.expert.medium;
  const st=GM.newState('expert',level,s);
  st.qs=L.diffs.map((d,i)=>(i===5||i===8)?GM.subnetQ(d):GM.qDiff(d,st.used,st.avoid));
  st.qs.forEach(q=>st.used.add(q.id));
  const max=10*(L.base+L.bonus);
  const show=()=>{
    if(GM.S!==st)return;
    if(st.idx>=10)return GM.finish(st,max,10);
    const q=st.qs[st.idx];st.locked=false;
    const opts=GM.shuffle(q.options);
    GM.root().innerHTML=`<div class="card gm-play">${GM.head('expert',
      `<span class="badge badge-blue">Câu ${st.idx+1}/10</span>
       <span class="badge badge-gray">${esc(GM.TOPICS[q.topic])} · khó ${q.diff}/3</span>`)}
      ${GM.timeHtml()}
      <progress class="gm-progress" value="${st.idx}" max="10" aria-label="Tiến độ lượt chơi"></progress>
      ${GM.mcqHtml(q,opts)}
      <div class="gm-actions" id="gm-next-wrap"></div></div>`;
    const done=(ok,msg)=>{
      GM.cleanup();
      const left=GM.leftSec();
      const gained=ok?L.base+Math.round(left/L.sec*L.bonus):0;
      st.score+=gained;GM.paintScore();
      GM.noteQ(st,q,ok,L.sec-left);
      GM.feedback(ok,q,(msg?` <b>${esc(msg)}</b>`:'')+(gained?` Cộng ${gained} điểm (${L.base} cơ bản + ${gained-L.base} tốc độ).`:''));
      GM.nextBtn(st.idx+1>=10?'Xem kết quả':'Câu tiếp theo',()=>{st.idx++;show()});
    };
    GM.countdown(L.sec,()=>{
      if(st.locked)return;st.locked=true;
      $$('.gm-opt').forEach((x,i)=>{x.disabled=true;if(opts[i]===q.correct)x.classList.add('gm-right')});
      done(false,'Hết giờ!');
    });
    GM.bindMcq(q,opts,ok=>done(ok));
  };
  show();
};

/* ---------------- Trang trò chơi ---------------- */
GM.cardArt=function(game){
  const inner={
    picture:GM.PICTURES[0].art(),
    wheel:`<g transform="translate(58 -2) scale(.6)">${GM.WHEEL.map((t,i)=>{
      const pt=(a,r)=>[170+r*Math.sin(a*Math.PI/180),170-r*Math.cos(a*Math.PI/180)];
      const [x1,y1]=pt(i*60,150),[x2,y2]=pt((i+1)*60,150);
      return `<path class="gm-seg gm-seg${i}" d="M170 170 L${x1.toFixed(0)} ${y1.toFixed(0)} A150 150 0 0 1 ${x2.toFixed(0)} ${y2.toFixed(0)} Z"/>`}).join('')}
      <circle class="gm-hub" cx="170" cy="170" r="30"/></g><path class="a-pointer" d="M160 2l13 22h-26z"/>`,
    millionaire:[0,1,2,3,4].map(i=>GM._r(36+i*52,158-i*28,42,22+i*28,i===4?'a-hot':'a-box',6)).join('')
      +`<path class="a-flame" d="M265 18h34v10a17 17 0 0 1-34 0z"/><path class="a-line" d="M282 45v16M266 66h32"/>`,
    match:[0,1,2].map(i=>GM._r(24,34+i*52,96,36,'a-box',9)+GM._r(200,34+i*52,96,36,i===1?'a-hot':'a-alt',9)).join('')
      +GM._l(120,52,200,156,'a-arrow')+GM._l(120,104,200,104,'a-arrow')+GM._l(120,156,200,52,'a-arrow'),
    expert:`<circle class="a-ring" cx="160" cy="104" r="76"/><path class="a-line" d="M160 104V52M160 104l38 24"/>`
      +`<path class="a-flame" d="M252 14L218 66h22l-10 40 40-58h-24z"/>`+GM._t(160,198,'10 câu · tính giờ','a-small')
  }[game]||'';
  return `<div class="gm-card-art gm-art" aria-hidden="true"><svg viewBox="0 0 320 200" focusable="false">${inner}</svg></div>`;
};
/* Tab trong khu trò chơi: danh sách trò / bảng xếp hạng tổng hợp.
   Tab là liên kết thật (#/games, #/games/tong-hop) để chia sẻ được
   đường dẫn và nút quay lại của trình duyệt hoạt động đúng. */
GM.gamesTabs=function(active){
  return `<nav class="gm-tabs" aria-label="Khu vực trò chơi kiến thức">
    <a class="gm-tab ${active==='games'?'is-active':''}" href="#/games"
      ${active==='games'?'aria-current="page"':''}>${icon('gmGame')} Trò chơi</a>
    <a class="gm-tab ${active==='total'?'is-active':''}" href="#/games/tong-hop"
      ${active==='total'?'aria-current="page"':''}>${icon('trophy')} Bảng tổng hợp</a>
  </nav>`;
};
GM.periodOptions=`<option value="all">Tất cả</option><option value="today">Hôm nay</option>
      <option value="week">Tuần này (từ thứ Hai)</option>`;
/* Một khu bảng xếp hạng dùng lại GM.board/GM.lbTable: fixedGame=null
   thì có thêm bộ lọc trò chơi (bảng tổng hợp), có giá trị thì bảng
   riêng của trò đó. Bộ lọc thời gian luôn đổi được. */
GM.boardSectionHtml=function(fixedGame){
  return `<div class="filter-bar gm-filters">
    ${fixedGame?'':`<label>Trò chơi <select data-gm-lb-game>
      <option value="all">Tất cả (tổng hợp)</option>
      ${Object.entries(GM.GAMES).map(([k,g])=>`<option value="${k}">${esc(g.name)}</option>`).join('')}
    </select></label>`}
    <label>Thời gian <select data-gm-lb-period>${GM.periodOptions}</select></label>
    <span class="small text-muted">Ngày tính theo giờ Việt Nam (Asia/Ho_Chi_Minh).</span>
  </div>
  <div data-gm-lb-out></div>`;
};
GM.bindBoard=function(root,fixedGame,s){
  if(!root)return;
  const gameSel=root.querySelector('[data-gm-lb-game]');
  const periodSel=root.querySelector('[data-gm-lb-period]');
  const out=root.querySelector('[data-gm-lb-out]');
  if(!periodSel||!out)return;
  const paint=()=>{
    out.innerHTML=GM.lbTable(NG.db(),fixedGame||gameSel.value,periodSel.value,s);
  };
  if(gameSel)gameSel.onchange=paint;
  periodSel.onchange=paint;
  paint();
};
GM.gamesView=async function(param,s){
  if(param&&GM.GAMES[param])return `<div id="gm-root"></div>`;
  const db=NG.db(),student=s.role==='student';
  /* Bảng xếp hạng riêng của một trò: #/games/xep-hang-<game> */
  if(param&&param.startsWith('xep-hang-')&&GM.GAMES[param.slice(9)]){
    const game=param.slice(9),g=GM.GAMES[game];
    return `<div class="page-head"><div>
      <a class="btn btn-ghost btn-sm mb" href="#/games">${icon('arrowL')} Trò chơi kiến thức</a>
      <h2>Bảng xếp hạng · ${esc(g.name)}</h2>
      <p>Chỉ tính lượt chơi <b>${esc(g.name)}</b> của sinh viên trên trình duyệt này. Điểm là <b>lượt tốt nhất</b> trong kỳ — chơi lặp lại không cộng dồn. Đồng điểm thì ít lượt hơn xếp trên.</p></div>
      <div class="head-actions"><a class="btn btn-primary" href="#/games/${game}">${icon('play')} Chơi trò này</a>
      <a class="btn btn-soft" href="#/games/tong-hop">${icon('trophy')} Bảng tổng hợp</a></div></div>
    <section class="card gm-board-card" id="gm-game-board" data-game="${game}">
      ${GM.boardSectionHtml(game)}
    </section>
    <p class="gm-note gm-note-page">${icon('alert')} Giới hạn thật của bản demo: dữ liệu nằm trong một trình duyệt duy nhất, không có máy chủ nên bảng này không gồm lượt chơi trên máy hay trình duyệt khác.</p>`;
  }
  if(param==='tong-hop'){
    return `<div class="page-head"><div><h2>Trò chơi kiến thức</h2>
      <p>Bảng xếp hạng tổng hợp của cả năm trò chơi. Điểm tổng cộng <b>lượt tốt nhất của từng trò</b> trong kỳ — chơi lặp lại không cộng dồn, chỉ kỷ lục cá nhân mới tính. Đồng điểm thì ít lượt hơn xếp trên.</p></div>
      ${student?`<div class="head-actions"><a class="btn btn-ghost" href="#/badges">${icon('gmMedal')} Huy hiệu</a></div>`:''}</div>
    ${GM.gamesTabs('total')}
    <section class="card gm-board-card" id="gm-total-board">
      ${GM.boardSectionHtml(null)}
    </section>
    <p class="gm-note gm-note-page">${icon('alert')} Giới hạn thật của bản demo: dữ liệu nằm trong một trình duyệt duy nhất, không có máy chủ nên bảng này không gồm lượt chơi trên máy hay trình duyệt khác, và điểm do trình duyệt tự tính chứ không được máy chủ kiểm chứng.</p>`;
  }
  const mine=student?GM.plays(db,s.id):[];
  const row=student?GM.board(db,'all','all').find(r=>r.user.id===s.id):null;
  const badges=student?(db.badgesEarned||[]).filter(b=>b.studentId===s.id).length:0;
  return `<div class="page-head"><div><h2>Trò chơi kiến thức</h2>
    <p>Năm trò chơi ôn tập Mạng máy tính: điểm lưu thật vào hồ sơ học tập trong trình duyệt này, xếp hạng lấy lượt tốt nhất của mỗi trò. Mỗi trò có bảng xếp hạng riêng, bảng tổng hợp nằm ở tab bên cạnh.</p></div>
    <div class="head-actions">
    ${student?`<a class="btn btn-ghost" href="#/badges">${icon('gmMedal')} Huy hiệu</a>`:''}</div></div>
  ${GM.gamesTabs('games')}
  ${student?`<div class="gm-summary">
      <div class="card gm-sum"><span>Tổng điểm (lượt tốt nhất)</span><b>${GM.fmt(row?row.score:0)}</b></div>
      <div class="card gm-sum"><span>Hạng tổng hợp</span><b>${row?'#'+row.rank:'—'}</b></div>
      <div class="card gm-sum"><span>Lượt đã chơi</span><b>${mine.length}</b></div>
      <div class="card gm-sum"><span>Huy hiệu trò chơi</span><b>${badges}/${GM.BADGES.length}</b></div>
    </div>`
    :`<p class="gm-note gm-note-page">${icon('eye')} Chế độ giảng viên: bạn chơi thử được mọi trò để xem nội dung, nhưng điểm không được lưu. Bảng xếp hạng từng trò và bảng tổng hợp (tab phía trên) chỉ gồm sinh viên.</p>`}
  <div class="gm-grid">${Object.entries(GM.GAMES).map(([k,g])=>{
    const ps=mine.filter(p=>p.game===k);
    const best=ps.length?Math.max(...ps.map(p=>p.score)):null;
    return `<article class="card gm-card" data-gm-card="${k}">
      ${GM.cardArt(k)}
      <h3>${icon(g.icon)} ${esc(g.name)}</h3>
      <p class="text-muted">${esc(g.desc)}</p>
      <p class="gm-card-meta"><span class="badge badge-blue">${esc(g.level)}</span></p>
      <dl class="gm-card-stats">
        <div><dt>Điểm cao nhất của bạn</dt><dd data-gm-best>${student?(best==null?'Chưa chơi':GM.fmt(best)):'Chơi thử'}</dd></div>
        <div><dt>Số lượt chơi</dt><dd data-gm-plays>${student?ps.length:'—'}</dd></div>
      </dl>
      <div class="gm-card-actions">
        <a class="btn btn-primary gm-start" data-gm-start="${k}" href="#/games/${k}">${icon('play')} Bắt đầu</a>
        <a class="btn btn-soft" data-gm-board="${k}" href="#/games/xep-hang-${k}">${icon('trophy')} Bảng xếp hạng</a>
      </div>
    </article>`}).join('')}
  </div>
  <p class="gm-note gm-note-page">${icon('alert')} NetWiz bản này chạy hoàn toàn trong một trình duyệt, không có máy chủ: điểm, xếp hạng và huy hiệu chỉ gồm dữ liệu trên máy này, không đồng bộ giữa thiết bị hay trình duyệt khác.</p>`;
};

/* ---------------- Bảng xếp hạng ---------------- */
GM.lbTable=function(db,game,period,s){
  const rows=GM.board(db,game,period);
  if(!rows.length)return emptyHtml('Chưa có lượt chơi nào trong bộ lọc này',
    'Khi sinh viên hoàn thành một lượt chơi trên trình duyệt này, bảng sẽ có dữ liệu thật ngay.');
  const cls=id=>{const c=(db.classes||[]).find(x=>x.id===id);return c?c.name:'Chưa phân lớp'};
  return `<div class="table-wrap"><table class="gm-lb">
    <thead><tr><th>Hạng</th><th>Sinh viên</th><th>Lớp</th><th>${game==='all'?'Điểm tổng':'Điểm tốt nhất'}</th><th>Số lượt</th><th>Huy hiệu</th></tr></thead>
    <tbody id="gm-lb-body">${rows.map(r=>`<tr data-student="${r.user.id}" class="${r.user.id===s.id?'gm-me':''}">
      <td><span class="gm-rank ${r.rank<=3?'gm-rank-'+r.rank:''}">${r.rank}</span></td>
      <td><div class="flex"><div class="avatar gm-avatar">${esc(initials(r.user.name))}</div>
        <b>${esc(r.user.name)}</b>${r.user.id===s.id?'<span class="badge badge-blue">Bạn</span>':''}</div></td>
      <td>${esc(cls(r.user.classId))}</td>
      <td><b data-gm-score>${GM.fmt(r.score)}</b>${game==='all'?`<span class="small text-muted gm-best-detail">${Object.entries(r.best).map(([g,v])=>esc(GM.GAMES[g].name)+': '+GM.fmt(v)).join(' · ')}</span>`:''}</td>
      <td>${r.plays}</td>
      <td><span class="badge badge-amber">${icon('gmMedal')} ${r.badges}</span></td>
    </tr>`).join('')}</tbody></table></div>`;
};
GM.adminPlays=function(db,game,period){
  const start=GM.periodStart(period);
  const ps=GM.plays(db).filter(p=>GM.inPeriod(p,start)&&(game==='all'||p.game===game))
    .sort((a,b)=>b.createdAt-a.createdAt);
  const name=id=>{const u=(db.users||[]).find(x=>x.id===id);return u?u.name:'(tài khoản đã xóa)'};
  return `<div class="card gm-admin"><h3 class="card-title">${icon('shield')} Quản lý dữ liệu xếp hạng</h3>
    <p class="text-muted small">Xóa một lượt chơi sẽ tính lại bảng xếp hạng ngay. Huy hiệu đã cấp là ghi nhận tại thời điểm đạt được nên không tự thu hồi khi xóa lượt. Hiển thị tối đa 50 lượt gần nhất của bộ lọc hiện tại (tổng ${ps.length} lượt).</p>
    ${ps.length?`<div class="table-wrap"><table><thead><tr><th>Sinh viên</th><th>Trò chơi</th><th>Điểm</th><th>Thời gian chơi</th><th>Lúc lưu</th><th></th></tr></thead>
      <tbody id="gm-admin-plays">${ps.slice(0,50).map(p=>`<tr data-play="${p.id}">
        <td><b>${esc(name(p.studentId))}</b></td><td>${esc((GM.GAMES[p.game]||{}).name||p.game)}</td>
        <td>${GM.fmt(p.score)}/${GM.fmt(p.maxScore)}</td><td>${p.durationSec} giây</td><td>${NG.fmtDateTime(p.createdAt)}</td>
        <td><button type="button" class="btn btn-ghost btn-sm gm-del" data-del="${p.id}">${icon('trash')} Xóa lượt</button></td>
      </tr>`).join('')}</tbody></table></div>`
      :emptyHtml('Không có lượt chơi nào trong bộ lọc này')}
  </div>`;
};
GM.lbView=async function(param,s){
  /* Route cũ: sinh viên/giảng viên chuyển tới vị trí mới trong khu
     trò chơi (bảng của trò tương ứng nếu có param, còn lại tab tổng
     hợp) thay vì link chết hay đá về trang chủ. Admin giữ trang này
     để quản lý/xóa lượt chơi. */
  if(s.role!=='admin'){
    const target=param&&GM.GAMES[param]?'#/games/xep-hang-'+param:'#/games/tong-hop';
    location.replace(target);
    return `<div class="card"><p class="gm-note">${icon('trophy')} Bảng xếp hạng đã chuyển vào khu Trò chơi kiến thức — đang đưa bạn tới vị trí mới…</p></div>`;
  }
  return `<div class="page-head"><div><h2>Bảng xếp hạng trò chơi</h2>
    <p>Chỉ sinh viên. Điểm một trò chơi là <b>lượt tốt nhất</b> trong kỳ; điểm tổng cộng lượt tốt nhất của từng trò — chơi lặp lại không cộng dồn, chỉ kỷ lục cá nhân mới tính. Đồng điểm thì ít lượt hơn xếp trên.</p></div></div>
  <div class="filter-bar gm-filters">
    <label>Trò chơi <select id="gm-lb-game">
      <option value="all">Tất cả (tổng hợp)</option>
      ${Object.entries(GM.GAMES).map(([k,g])=>`<option value="${k}">${esc(g.name)}</option>`).join('')}
    </select></label>
    <label>Thời gian <select id="gm-lb-period">
      <option value="all">Tất cả</option><option value="today">Hôm nay</option>
      <option value="week">Tuần này (từ thứ Hai)</option>
    </select></label>
    <span class="small text-muted">Ngày tính theo giờ Việt Nam (Asia/Ho_Chi_Minh).</span>
  </div>
  <div id="gm-lb-out"></div>
  <div id="gm-lb-admin"></div>
  <p class="gm-note gm-note-page">${icon('alert')} Giới hạn thật của bản demo: dữ liệu nằm trong một trình duyệt duy nhất, không có máy chủ nên bảng này không gồm lượt chơi trên máy hay trình duyệt khác, và điểm do trình duyệt tự tính chứ không được máy chủ kiểm chứng.</p>`;
};
GM.lbBind=async function(param,s){
  if(s.role!=='admin'||!$('#gm-lb-game'))return; /* đã chuyển hướng ở lbView */
  const paint=()=>{
    const db=NG.db(),game=$('#gm-lb-game').value,period=$('#gm-lb-period').value;
    $('#gm-lb-out').innerHTML=GM.lbTable(db,game,period,s);
    $('#gm-lb-admin').innerHTML=s.role==='admin'?GM.adminPlays(db,game,period):'';
    $$('.gm-del').forEach(b=>b.onclick=()=>{
      const p=GM.plays(NG.db()).find(x=>x.id===b.dataset.del);
      if(!p)return;
      const u=(NG.db().users||[]).find(x=>x.id===p.studentId);
      openConfirm('Xóa lượt chơi này?',
        `Lượt ${ (GM.GAMES[p.game]||{}).name||p.game } của ${u?u.name:'sinh viên'} (${GM.fmt(p.score)} điểm, ${NG.fmtDateTime(p.createdAt)}) sẽ bị xóa vĩnh viễn khỏi trình duyệt này và bảng xếp hạng tính lại ngay.`,
        ()=>{NG.mutate(db2=>{db2.gamePlays=db2.gamePlays.filter(x=>x.id!==p.id)});
          toast('Đã xóa lượt chơi','success');paint()});
    });
  };
  $('#gm-lb-game').onchange=paint;
  $('#gm-lb-period').onchange=paint;
  paint();
};

/* ---------------- Huy hiệu và thành tích ---------------- */
GM.badgesView=async function(param,s){
  /* Kiểm tra lại khi mở trang: hoạt động ở module khác (kiểm tra cuối
     bài) cũng có thể làm đủ điều kiện mà không cần chơi thêm lượt nào. */
  GM._fresh=NG.mutate(db=>GM.awardBadges(db,s.id));
  const db=NG.db(),st=GM.stats(db,s.id);
  const earned={};
  (db.badgesEarned||[]).filter(b=>b.studentId===s.id).forEach(b=>{earned[b.badgeId]=b});
  const old=((db.ustate||{})[s.id]||{}).badges||[];
  return `<div class="page-head"><div><h2>Huy hiệu và thành tích</h2>
    <p>Bảy huy hiệu trò chơi với điều kiện đo từ dữ liệu thật của bạn. Đạt đủ mới được cấp, kèm thông báo trong chuông; không có huy hiệu nào tự mở.</p></div>
    <div class="head-actions"><a class="btn btn-soft" href="#/games">${icon('gmGame')} Chơi để tích lũy</a></div></div>
  <div class="gm-summary">
    <div class="card gm-sum"><span>Huy hiệu trò chơi</span><b>${Object.keys(earned).length}/${GM.BADGES.length}</b></div>
    <div class="card gm-sum"><span>Lượt đã chơi</span><b>${st.plays}</b></div>
    <div class="card gm-sum"><span>Trò đã khám phá</span><b>${st.games}/5</b></div>
    <div class="card gm-sum"><span>Hạng tổng hợp</span><b>${st.rank?'#'+st.rank:'—'}</b></div>
  </div>
  <div class="gm-badge-grid">${GM.BADGES.map(b=>{
    const [cur,target,unit]=b.prog(st),got=earned[b.id];
    return `<article class="card gm-badge ${got?'gm-got':'gm-locked'}" data-badge="${b.id}">
      <div class="gm-medallion">${icon(got?b.icon:'lock')}</div>
      <h3>${esc(b.name)}</h3>
      <p class="text-muted">${esc(b.cond)}</p>
      <progress class="gm-progress" value="${got?target:cur}" max="${target}" aria-label="Tiến độ ${esc(b.name)}"></progress>
      <p class="small gm-badge-state">${got
        ?`<b>Đã đạt</b> · ${NG.fmtDate(got.earnedAt)}`
        :`Tiến độ: <b>${cur}/${target}</b> ${esc(unit)}`}</p>
    </article>`}).join('')}
  </div>
  <div class="card gm-old-badges"><h3 class="card-title">${icon('award')} Huy hiệu học tập sẵn có</h3>
    <p class="text-muted">NetWiz còn có bộ huy hiệu học tập cũ (bài học, flashcard, chuỗi ngày, XP) — bạn đang có <b>${old.length}</b> huy hiệu trong bộ đó. Hai bộ chạy song song và không ghi đè nhau.</p>
    <a class="btn btn-soft btn-sm" href="#/progress">Xem tiến độ, XP và huy hiệu học tập</a></div>`;
};

/* ---------------- Route + mục sidebar ---------------- */
NG.registerRoute('games',{roles:['student','teacher'],label:'Trò chơi kiến thức',icon:'gmGame',
  title:'Trò chơi kiến thức',after:'progress',view:GM.gamesView,
  bind:async(param,s)=>{
    if(param&&GM.GAMES[param]){GM.setup(param,s);return}
    if(param&&param.startsWith('xep-hang-')&&GM.GAMES[param.slice(9)])
      GM.bindBoard($('#gm-game-board'),param.slice(9),s);
    else if(param==='tong-hop')GM.bindBoard($('#gm-total-board'),null,s);
  }});
NG.registerRoute('leaderboard',{roles:['student','teacher','admin'],label:'Bảng xếp hạng',icon:'trophy',
  title:'Bảng xếp hạng trò chơi',after:'games',view:GM.lbView,bind:GM.lbBind});
NG.registerRoute('badges',{roles:['student'],label:'Huy hiệu và thành tích',icon:'gmMedal',
  title:'Huy hiệu và thành tích',after:'leaderboard',view:GM.badgesView,
  bind:async()=>{(GM._fresh||[]).forEach(b=>toast('Huy hiệu mới: '+b.name,'success'));GM._fresh=[];
    if(typeof updateBell==='function')updateBell()}});
