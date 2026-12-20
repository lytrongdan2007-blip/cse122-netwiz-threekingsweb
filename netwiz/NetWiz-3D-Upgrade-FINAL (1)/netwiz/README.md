# NetWiz – cấu trúc đã tách file

```text
NetWiz_tach_file/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── script.js            (lõi: mockApi, router, các view gốc)
│   ├── classwork.js         (v4: lớp học, bài tập, phân quyền, nhật ký)
│   └── vendor/purify.min.js (DOMPurify 3.1.6, lọc HTML bài giảng)
└── assets/
    └── images/
        └── README.txt
```

- `index.html`: cấu trúc và nội dung trang.
- `css/style.css`: toàn bộ CSS được tách từ thẻ `<style>`.
- `js/script.js`: toàn bộ JavaScript được tách từ thẻ `<script>`.
- `assets/images/`: thư mục để thêm ảnh sau này. File gốc không chứa ảnh rời; các icon SVG được tạo bằng mã nên vẫn nằm trong JavaScript.

Mở `index.html` bằng trình duyệt để chạy. Giữ nguyên cấu trúc thư mục để đường dẫn CSS/JS hoạt động.


## Nhật ký thay đổi v4

**Giai đoạn 0 – sửa lỗi nhỏ**
- Dữ liệu LocalStorage hỏng JSON: tự khôi phục dữ liệu mẫu và giữ bản sao lỗi ở khóa `netwiz_db_v1_corrupt`.
- Ghi LocalStorage đầy bộ nhớ: báo lỗi rõ ràng thay vì mất dữ liệu âm thầm.
- Nội dung bài giảng (HTML) được lọc bằng DOMPurify khi lưu và khi hiển thị.

**Giai đoạn 1 – Quản lý lớp học**
- Mỗi lớp có mã tham gia 6 ký tự, bật/tắt đăng ký, đổi mã.
- Giảng viên tự tạo/sửa/xóa lớp, thêm/bớt sinh viên. Sinh viên tham gia/rời lớp bằng mã (trang mới "Lớp của tôi").
- Admin: xem mã lớp, số bài tập, quản lý thành viên. Không xóa được lớp còn bài tập.
- Phân quyền trong `mockApi` theo vai trò của phiên hiện tại (ô chuyển vai trò nhanh vẫn giữ cho demo).
- Trang Admin mới "Nhật ký thao tác".

**Giai đoạn 2 – Bài tập**
- Giao bài theo lớp; đính kèm liên kết và tệp (≤ 300 KB/tệp, tối đa 3 tệp); tùy chọn cho nộp lại, nhận bài muộn.
- Sinh viên chỉ thấy bài của lớp mình và bài chung; nộp bài có tệp, nộp lại có lưu lịch sử điểm cũ, đánh dấu nộp muộn.
- Giảng viên chỉ thấy và chấm bài nộp của lớp mình; xem danh sách chưa nộp; xuất CSV điểm.

## v5 — Giai đoạn 1: Điểm danh
- `js/attendance.js` (mới), `js/vendor/qrcode.js` (qrcode-generator 1.4.4), CSS "v5: Điểm danh".
- Dữ liệu: `attendance` (buổi), `attendanceRecords`, `attendanceLog`; tự di trú từ DB v4.
- Giảng viên (`#/tattend`): tạo/sửa/xóa buổi, mở/đóng, mã 6 số có hạn + tự đổi + QR, chỉnh trạng thái (bắt buộc lý do, có log), thống kê chuyên cần, xuất CSV.
- Sinh viên (`#/attend`): nhập mã điểm danh, lịch sử, tỷ lệ chuyên cần, chuông thông báo khi buổi đang mở.
- Admin (`#/aattend`): chỉ xem, lọc lớp/giảng viên/ngày/sinh viên, xuất CSV.
- Giới hạn: mã nằm trong LocalStorage (không an toàn phía máy chủ), QR chỉ hoạt động cùng trình duyệt, không đồng bộ nhiều thiết bị.
- Kiểm thử: `e2e_at.js` (63) + hồi quy v4 `e2e.js` (78).

## v5 — Giai đoạn 2: Thi trắc nghiệm & Quiz phòng
- `js/exams.js` (dữ liệu/nghiệp vụ), `js/exams-ui.js` (giao diện), CSS "v5: Thi & Quiz phòng".
- Ngân hàng câu hỏi mở rộng: một đáp án, nhiều đáp án, đúng/sai, chủ đề; câu cũ tự thành "một đáp án".
- Đề thi (`#/texams`, `#/exams`): giao cho lớp, giới hạn thời gian/số lần/khung giờ, xáo trộn câu, đồng hồ đếm ngược, đánh dấu xem lại, tự lưu, tự nộp khi hết giờ, chấm tự động (câu nhiều đáp án: đúng khi chọn đúng toàn bộ), điểm tính lần cao nhất, cấu hình hiện điểm/đáp án.
- Quiz phòng: mã 6 ký tự, sảnh chờ, câu hỏi theo đồng hồ, điểm theo tốc độ, bảng xếp hạng. Chỉ hoạt động trong cùng một trình duyệt (không đồng bộ thiết bị).
- Admin (`#/aexams`): chỉ xem và thống kê.
- Lớp còn điểm danh/đề thi/phòng thì không xóa được.
- Kiểm thử: `e2e_ax.js` (101) + `e2e_at.js` (63) + `e2e.js` (78).

## v5 — Giai đoạn 3: Thông báo & Lịch học
- `js/notify.js` (mới), CSS "v5: Thông báo & Lịch". Sửa nhỏ `script.js`: nút chuông, trang `tnews` dùng `NT.*`.
- Thông báo thủ công (`announcements` mở rộng classId/audience/authorId): GV gửi cho lớp mình, Admin gửi toàn hệ thống/theo vai trò/theo lớp; GV thấy tỷ lệ đã đọc.
- Thông báo tự sinh từ dữ liệu thật: bài tập mới, sắp hết hạn, đã chấm điểm, đề thi, kết quả thi, mở điểm danh, lịch sắp diễn ra, bài cần chấm (GV). Đã đọc lưu theo người dùng.
- Chuông + Trung tâm thông báo (`#/notices`) cho cả 3 vai trò, lọc theo loại/chưa đọc; khu "Thông báo mới" nổi bật trên dashboard.
- Lịch tháng/tuần/ngày: `#/calendar` (SV), `#/tcalendar` (GV tạo/sửa/xóa sự kiện lớp), `#/acalendar` (Admin, lọc lớp). Gộp bài tập, đề thi, điểm danh, thông báo có ngày, sự kiện.
- Lớp còn sự kiện/thông báo/đề/điểm danh thì không xóa được.
- Kiểm thử: `e2e_nt.js` (76) + `e2e_ax.js` (101) + `e2e_at.js` (63) + `e2e.js` (78).

## v5 — Giai đoạn 5 (rút gọn): Tài liệu giáo trình & báo cáo học tập
(Giai đoạn 4 — Khảo sát & La bàn nghề nghiệp — được bỏ qua theo yêu cầu.)
- `js/materials.js` (mới). Tệp tài liệu lưu trong IndexedDB, không nhồi vào LocalStorage; metadata trong `materials`.
- Giảng viên: tải lên (pdf/doc/docx/ppt/pptx/xls/xlsx/csv/txt/md/zip/ảnh, ≤10 MB), gắn với lớp và bài giảng, sửa thông tin, thay tệp (tăng phiên bản), xóa. Admin xem/xóa.
- Sinh viên: chỉ thấy và tải tài liệu của lớp mình; tài liệu gắn bài giảng hiện cuối trang bài học; có thông báo tài liệu mới.
- Thông báo khi giảng viên trả lời câu hỏi của sinh viên.
- Báo cáo "Kết quả học tập" (GV/Admin): tiến độ bài giảng, bài tập, kiểm tra, chuyên cần, cờ cảnh báo, xuất CSV.
- Giới hạn: tệp chỉ nằm trong trình duyệt đã tải lên (không đồng bộ thiết bị); chưa có thực thể Khóa học/Chương riêng.
- Kiểm thử: `e2e_mt.js` (52) + các bộ trước (78/63/101/76).

## v6 — Giai đoạn 6: UI/UX + Phòng mô hình 3D học tập
**Cách chạy:** giải nén, mở `index.html` bằng trình duyệt hiện đại (Chrome/Edge/Firefox/Safari). Không cần cài đặt hay máy chủ; mọi thư viện (DOMPurify, qrcode-generator, three.js r147) đã nằm sẵn trong `js/vendor/`. Nếu trình duyệt chặn một số tính năng ở chế độ `file://`, chạy `python3 -m http.server 8080` trong thư mục này rồi mở `http://localhost:8080`.

- `js/ui6.js`: biểu đồ phân tích trên Dashboard của Sinh viên / Giảng viên / Admin, chỉ dùng dữ liệu có thật (thiếu thì hiện trạng thái trống). Vẽ bằng HTML/CSS, không thêm thư viện.
- `js/viz3d-core.js`, `viz3d-devices.js`, `viz3d-topo.js`, `viz3d-learn.js`: trang **Mô hình 3D** (`#/models3d` cho Sinh viên, `#/tmodels3d` cho Giảng viên).
  - Thiết bị 3D: Router, Switch, Server, PC, Firewall, Access Point (xoay/zoom, nhấp bộ phận, bật/tắt nhãn, chế độ tách chi tiết).
  - Topology 3D: Bus, Star, Ring, Mesh, Tree, Hybrid.
  - OSI & TCP/IP tách lớp (CSS 3D, không cần WebGL).
  - Đóng gói/giải đóng gói và Luồng dữ liệu (Play/Pause/Trước/Sau/Reset/thanh tiến trình).
  - Bài học l1–l5 có thẻ "Khám phá mô hình 3D liên quan".
- Three.js chỉ được nạp khi mở trang 3D (lazy loading); rời trang/đổi tab sẽ giải phóng renderer, geometry, material. Không có WebGL thì hiển thị bản mô tả 2D.
- CSS: thẻ thống kê có chiều sâu và nâng khi hover, header bảng dính, minh họa trạng thái trống; tôn trọng `prefers-reduced-motion`. Sidebar không thay đổi.
- Mô hình mang tính minh họa giáo dục, không phải mô phỏng gói tin hay thiết bị thật. Chi tiết xem `PHASE_6_REPORT.md`.

## v6.1 — Lab vẽ tô pô mạng 3D tương tác
- `js/lab3d.js`: tích hợp chế độ 3D trực tiếp trong trang Lab hiện tại; dùng chung `labState`, dữ liệu lưu và các thao tác 2D cũ.
- Canvas Isometric 3D dựng bằng Three.js có sẵn trong `js/vendor/three/`; mô hình PC, Laptop, Switch, Router, Server, Firewall, Printer, Access Point và Internet được dựng bằng hình học 3D, không dùng ảnh nền tĩnh.
- Có thể chuyển 2D/3D mà không tạo bản sao topology; kéo thả thiết bị vào canvas 3D, kéo thiết bị để sắp xếp, nối/xóa dây, lưu sơ đồ và tự sắp xếp bố cục.
- Bảng thuộc tính có các tab Cấu hình / Thông tin / Cổng; hỗ trợ IP/prefix, Default Gateway và MAC Address. Danh sách cổng thể hiện trạng thái suy ra từ các dây kết nối.
- Dây kết nối có lớp phát sáng và hạt dữ liệu chạy; kiểm tra Ping dùng logic topology hiện có và có hoạt ảnh gói tin minh họa. Giao diện ghi rõ kết quả là mô phỏng logic, không phải ping ICMP thật qua hệ điều hành.
- Chẩn đoán nhanh phát hiện IP trùng, IP/prefix không hợp lệ và thiết bị bị cô lập. Có nhật ký thao tác, điều khiển Play/Pause/Từng bước/Reset và tốc độ 1×/2×/4×.
- Nếu WebGL không khả dụng, Lab tự chuyển về chế độ 2D. Three.js vẫn được tải khi mở Lab 3D, không tải trước trên các trang khác.

## v6.2 — 3D Experience & PDF Learning System

### Mô phỏng gói tin 3D (`#/sim`)
- Trang mô phỏng có nút chuyển **2D sơ đồ / 3D tương tác**; mặc định mở ở 3D nếu trình duyệt hỗ trợ WebGL. Chế độ 2D gốc vẫn được giữ.
- Cảnh 3D dùng Three.js đã vendored trong `js/vendor/three/`, tái sử dụng sơ đồ Client → Switch → Router → Switch → Server và các bước OSI đang có.
- Thiết bị có mô hình 3D, nhãn, dây kết nối phát sáng; gói tin dạng khối dữ liệu di chuyển trên đường đi. Có Play/Pause, Từng bước, Trước, Reset và tốc độ.
- Packet Inspector hiển thị IP/MAC nguồn/đích, giao thức TCP/UDP, cổng, TTL, header và payload ví dụ. Tầng OSI đang xử lý được làm nổi bật; nút **Tách lớp OSI** tạo hiệu ứng Exploded View.
- Các header và địa chỉ MAC được dùng làm dữ liệu minh họa giáo dục, không phải capture packet từ card mạng. Mô phỏng dùng logic đường đi trong topology mẫu, không thực hiện ICMP/TCP/UDP thật.

### Đăng nhập 3D và đăng ký
- `js/auth3d.js` tải Three.js khi màn hình đăng nhập hiển thị, dựng quả cầu mạng dạng wireframe, các nút mạng, đường liên kết và hạt dữ liệu chuyển động. Khi người dùng đăng nhập, renderer được giải phóng.
- Form đăng nhập hiện tại và luồng quên mật khẩu được giữ lại; thêm đăng ký tài khoản Sinh viên. Tài khoản tự đăng ký được tạo ở trạng thái hoạt động, chưa thuộc lớp; sinh viên có thể tham gia lớp bằng mã lớp.
- Đây vẫn là xác thực demo phía trình duyệt; không dùng để triển khai production hoặc lưu mật khẩu thật.

### Upload và đọc PDF
- `js/materials.js` tiếp tục lưu nội dung file trong IndexedDB và metadata trong LocalStorage; không nhúng PDF/Base64 vào `db.json`.
- Form upload hỗ trợ kéo-thả, chọn file, hiển thị tiến trình đọc và ghi IndexedDB. Thay tệp cũng có callback tiến trình.
- Với tài liệu PDF, nút **Đọc PDF** mở trình đọc PDF nhúng của trình duyệt trong modal; trình đọc native thường cung cấp điều hướng trang, tìm kiếm và zoom. Có nút toàn màn hình và tải PDF.
- Giảng viên có thể xem trước PDF trong danh sách quản lý; sinh viên có thể đọc trong danh sách tài liệu và phần tài liệu gắn với bài học. Kiểm tra quyền truy cập được thực hiện qua `MT.download` trước khi đọc/tải.
- **Giới hạn lưu trữ:** Đây là dự án Mock API chạy phía trình duyệt, chưa có backend file server. File được lưu bền vững trong IndexedDB của profile trình duyệt đã upload; không tự đồng bộ sang máy/trình duyệt khác. Muốn dùng đa thiết bị cần backend xác thực và endpoint lưu file dùng chung.

### Chạy
Trên Windows, có thể chạy nhanh bằng cách nhấp đúp `Start-NetWiz-Windows.bat` (yêu cầu Python). Hoặc mở terminal tại thư mục `netwiz` và chạy:

```bash
python -m http.server 8080
```

Mở `http://localhost:8080`. Có thể dùng VS Code Live Server thay thế. Dùng server tĩnh thay cho `file://` để trình duyệt xử lý Blob URL / PDF viewer ổn định hơn. Ba thư viện Three.js, OrbitControls và CSS2DRenderer đã nằm trong `js/vendor/three/`, không cần cài package bổ sung.


### Ghi chú kiểm thử v6.2
Mã JavaScript và CSS đã được kiểm tra cú pháp. Môi trường tạo bản nâng cấp không cho phép Chromium truy cập máy chủ cục bộ (`ERR_BLOCKED_BY_ADMINISTRATOR`), vì vậy cần chạy website trên máy của bạn để xác nhận thao tác WebGL và trình đọc PDF theo trình duyệt thực tế. Nếu WebGL không khả dụng, trang mô phỏng cung cấp chế độ 2D. PDF được đọc bằng trình đọc nhúng sẵn của trình duyệt; có nút tải xuống dự phòng.

## v6.2.1 — Ổn định dữ liệu và phiên đăng nhập
- Chuẩn hóa các bảng dữ liệu nền tảng khi LocalStorage thiếu một số trường, đồng thời giữ lại những bảng hợp lệ đang có.
- Không reset toàn bộ dữ liệu chỉ vì thao tác lưu bản vá cấu trúc thất bại do bộ nhớ đầy.
- Phiên đăng nhập được đối chiếu với tài khoản hiện tại: tài khoản đã bị xóa/khóa sẽ phải đăng nhập lại; vai trò và thông tin phiên được đồng bộ theo dữ liệu tài khoản mới nhất.
- Bổ sung di trú trạng thái tài khoản cũ và gán lớp mặc định cho sinh viên cũ chưa có lớp.
- Đã chạy `node --check` cho toàn bộ 15 tệp JavaScript và kiểm tra các đường dẫn tài nguyên cục bộ được tham chiếu trong `index.html`.
- Đây vẫn là Mock API phía trình duyệt; kiểm tra vai trò ở giao diện không thay thế xác thực/phân quyền phía máy chủ khi triển khai thật.
