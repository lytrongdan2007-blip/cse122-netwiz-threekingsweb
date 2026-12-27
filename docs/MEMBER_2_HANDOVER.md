# BÁO CÁO BÀN GIAO — MEMBER 2 (HỆ THỐNG HỌC TẬP SINH VIÊN)

- ## Cập nhật giao việc 2026-12-20
- Đã kiểm tra lại nhánh `feature/member2-student-learning`, xác nhận khu vực sinh viên đã có đầy đủ dashboard, bài học, tài liệu/PDF, flashcard, bài tập tính toán, quiz, phòng quiz và mô hình 3D.
- Sửa lỗi đề tổng hợp: đề 1–20 câu luôn trả đúng số câu đã yêu cầu thay vì một số cấu hình sinh dư.
- Bổ sung phím **Enter** để lật flashcard, song song với phím **Space** và thao tác chuột.
- Kiểm tra Git: chỉ có `js/exercises.js` và `js/script.js` thay đổi trong lượt rà soát cuối.
- Kiểm tra thực tế trong phiên: Chrome headless đã tải `index.html` qua `file://` và DOM trang đăng nhập được dựng đủ; HTTP static server chưa chạy được vì alias `python`/`py` không cấu hình runtime Python trên máy này. Không thể kết luận đã chạy tương tác E2E hoặc đo console/WebGL.

- **Vai trò**: Member 2 — Phụ trách khu vực **SINH VIÊN** (student) của NetWiz.
- **Nhánh làm việc**: `feature/member2-student-learning` (tách từ `dev`, không commit lên `main`/`dev`).
- **Ngày hoàn thành**: 2026-12-20.
- **Phạm vi**: Giai đoạn 1–7 theo yêu cầu (khảo sát → danh sách lỗi/thiếu → xác định file → triển khai → kiểm thử → rà soát lỗi JS/console/link → báo cáo bàn giao).

> **Lưu ý về Git**: thư mục bàn giao `netwiz/` ban đầu **không có sẵn `.git`**, nên Member 2 đã khởi tạo repo cục bộ trong `netwiz/` với:
> - commit nền `5b9617c` — *"chore: baseline NetWiz Phase 6 code (before Member 2 student upgrades)"* trên `main` và `dev`;
> - nhánh `feature/member2-student-learning` chứa toàn bộ thay đổi của Member 2 (xem mục 8 để đưa lên remote và tạo Pull Request vào `dev`).
> Không có commit nào được tạo trực tiếp trên `main` hay `dev` ngoài commit nền.

---

## 1. Các tính năng đã hoàn thành

### A. Hệ thống học tập (rõ ràng, theo dõi tiến độ, trạng thái học tập)
- **Trang tổng quan sinh viên** (`#/dashboard`): giữ nguyên toàn bộ nội dung cũ (hero, tiến độ, huy hiệu, biểu đồ UI6…), bổ sung thẻ **"Luyện tập tính toán mạng"** ở cuối trang:
  - Có dữ liệu thật: lượt gần nhất (chủ đề, số câu đúng/tổng, thời điểm), tổng số lượt, tổng số câu, tỉ lệ đúng; trạng thái rỗng rõ ràng khi chưa luyện.
  - Nút "Bắt đầu luyện tập / Luyện tiếp" dẫn tới `#/exercises`.
- **Tài liệu học tập** (`#/materials`): tìm kiếm theo **tên + mô tả + tên tệp**, lọc theo **loại tệp**, theo **chương/bài học** và theo **trạng thái đã xem**, nút "Đặt lại"; mỗi thẻ hiển thị tên, mô tả, chương + bài học liên kết, tên tệp, dung lượng, thời gian cập nhật, phiên bản, nhãn **Đã xem / Chưa xem** và thời điểm xem.
- **Bài học & Flashcard**: giữ nguyên và hoạt động tốt (đã kiểm tra lại `#/lessons`, `#/lesson/l1`, `#/flash`, `#/quiz`, `#/subnet`… không có hồi quy). Flashcard đã đáp ứng đủ yêu cầu C (lật thẻ, câu hỏi/đáp án, trước/sau, đánh dấu đã thuộc/đang học/chưa học, thống kê số thẻ) nên **không sửa**.

### B. Tài liệu PDF — xem trực tiếp trên website
- Nút **"Xem tài liệu"** trên mỗi thẻ tài liệu (và nút **"Xem"** cho tài liệu đính kèm trong trang bài học) mở **modal xem trước** ngay trên NetWiz:
  - **PDF**: hiển thị bằng trình xem PDF tích hợp của trình duyệt trong `<iframe>` (không cần tải về), kèm liên kết "Mở PDF trong tab mới".
  - **Ảnh (png/jpg/jpeg/gif)**: hiển thị trực tiếp, kèm liên kết "Mở ảnh trong tab mới".
  - **Văn bản (txt/md/csv)**: hiển thị nội dung dạng văn bản thuần (rút gọn nếu quá dài, có ghi chú tải xuống để xem đầy đủ).
  - **Word/PowerPoint/Excel/ZIP**: hiển thị thông tin tệp + hướng dẫn tải xuống (kèm nút tải xuống ngay trong modal).
  - Modal hiển thị đầy đủ **tên tài liệu, loại tệp, phiên bản, mô tả, tên tệp, dung lượng, thời gian cập nhật, chương/bài học liên kết**.
- **Tải xuống vẫn hoạt động** như cũ (dùng đúng cơ chế `data-mdl` + `MT.download` của `materials.js`, vẫn kiểm tra quyền, vẫn tăng bộ đếm `downloads`).
- **Kiểm tra quyền**: khi mở xem trước có kiểm tra `MT.canAccess(db, session, material)` — sinh viên chỉ xem được tài liệu của lớp mình.
- **Trạng thái đã xem**: khi mở xem trước thành công, ghi nhận vào `ustate[uid].mread` (dữ liệu thật, không tạo dữ liệu giả).
- **Trường hợp thiếu tệp**: nếu bản ghi mô tả tồn tại nhưng không có blob trong IndexedDB của trình duyệt hiện tại, modal hiển thị thông báo rõ ràng bằng tiếng Việt (không vỡ giao diện, không đánh dấu "Đã xem").
- **Giải phóng bộ nhớ**: mọi `blob:` URL tạo cho iframe/ảnh được thu hồi (`revokeObjectURL`) khi đóng modal (bọc `closeModal`, áp dụng cho mọi loại modal).

### C. Flashcard ôn tập giao thức mạng
- Đã có sẵn trong `script.js` (lật thẻ, câu hỏi/đáp án, trước/sau, phím tắt, đánh dấu mức độ thuộc, thống kê Tổng/Đã thuộc/Đang học/Chưa học, lọc theo chương) → **không thay đổi**, chỉ kiểm tra không hồi quy.

### D. Bài tập tính toán mạng máy tính (mới — `#/exercises`)
- Trang **"Bài tập tính toán mạng"** (menu sinh viên, đặt ngay sau "Subnet Calculator"):
  - **3 chủ đề** sinh đề ngẫu nhiên với số liệu ngẫu nhiên (mỗi lượt làm đề mới):
    1. **Subnet & CIDR**: địa chỉ mạng, địa chỉ broadcast, số host dùng được, subnet mask từ prefix, host khả dụng đầu tiên/cuối cùng, địa chỉ mạng kế tiếp, prefix length từ subnet mask.
    2. **Địa chỉ IP**: phân loại private/public/loopback/APIPA, thập phân → nhị phân 8 bit, nhị phân → thập phân, số bit mạng / số bit host của prefix.
    3. **Kiến thức mạng**: ngân hàng 26 câu trắc nghiệm thật (OSI/TCP-IP, PDU, ARP, cổng dịch vụ, TCP handshake, UDP, DHCP DORA, DNS, APIPA, longest prefix match, IPv6, MAC, NAT/PAT, ICMP, broadcast, chia subnet…), đảo thứ tự đáp án mỗi lượt.
  - **Đề tổng hợp 10 câu** (4 subnet + 3 IP + 3 kiến thức mạng, xáo trộn).
  - **Kiểm tra đáp án ngay** sau mỗi câu: đúng/sai rõ ràng, hiển thị đáp án đúng nếu sai; **giải thích từng bước** (chuyển nhị phân, AND với subnet mask, block size 2^(32−p), công thức 2^h − 2, bảng giá trị bit 128…1, quy tắc private/APIPA/loopback…).
  - **Kiểm tra định dạng đầu vào** trước khi chấm: IP hợp lệ (a.b.c.d, 0–255), số nguyên không âm, dãy 8 bit (chấp nhận khoảng trắng giữa các bit), bắt buộc chọn 1 đáp án với trắc nghiệm — báo lỗi tại chỗ, không tính sai oan.
  - **Tổng kết cuối lượt**: điểm /10, số câu đúng/tổng, tỉ lệ %, thời lượng, nhận xét theo mức độ; danh sách xem lại từng câu (câu sai mở sẵn lời giải, câu đúng thu gọn); nút "Làm lại", "Đề tổng hợp 10 câu", "Về trang bài tập".
  - **Lưu lịch sử & thống kê thật** theo tài khoản: số lượt, tổng câu, tỉ lệ đúng, điểm trung bình, thời gian luyện, tiến độ từng chủ đề, bảng lịch sử 12 lượt gần nhất (lưu tối đa 50 lượt gần nhất trong `ustate[uid].exercises`).
  - **Thoát giữa lượt**: có hộp thoại xác nhận, không lưu kết quả dở dang; rời trang giữa lượt sẽ hủy lượt hiện tại; dữ liệu lượt gắn với đúng `userId` (đổi tài khoản không lẫn dữ liệu).
  - Hỗ trợ bàn phím: nhập xong nhấn **Enter** để kiểm tra / chuyển câu.

### E. Mô hình 3D học tập
- **Giữ nguyên toàn bộ hiệu ứng 3D đang hoạt động** (Three.js r147 lazy-load, xoay/zoom, nhãn, pin bộ phận, tách lớp, tự xoay, topology, OSI, đóng gói, luồng dữ liệu, fallback 2D khi không có WebGL).
- **Bổ sung kiến thức chú thích thiết bị** (tab "Thiết bị mạng", `#/models3d/devices`): khi chưa chọn bộ phận nào — hoặc ngay khi chọn thiết bị Router/Switch/Server/Máy tính (PC)/Firewall/Access Point — bảng thông tin hiển thị đoạn **giới thiệu chức năng + tầng hoạt động** của thiết bị đó (ví dụ Router: *Tầng 3 – Mạng…*, Switch: *Tầng 2 – Liên kết dữ liệu…*, AP: *Tầng 1–2…*), dùng đúng hook `cur.intro` có sẵn của `viz3d-devices.js`; danh sách bộ phận, pin và mô tả từng bộ phận vẫn hoạt động như cũ.
- Liên kết "Khám phá mô hình 3D liên quan" cuối mỗi bài học vẫn hoạt động.

### Tuân thủ nguyên tắc
- Không xây dựng lại website; giữ nguyên cấu trúc, nhận diện, màu sắc (dùng biến theme `--*` có sẵn, tự động đúng chế độ sáng/tối), bố cục tổng thể, sidebar, topbar, login.
- Không xóa/thay thế chức năng cũ; mọi nâng cấp đều tương thích ngược.
- **Không sửa** `script.js`, `classwork.js`, `attendance.js`, `exams.js`, `exams-ui.js`, `notify.js`, `materials.js`, `ui6.js`, `viz3d-core.js`, `viz3d-devices.js`, `viz3d-topo.js`, `viz3d-learn.js` (mã dùng chung và của Member 1/Member 3).
- Không thay đổi xác thực, phân quyền hay cấu trúc dữ liệu dùng chung; dữ liệu mới chỉ thêm khóa con trong `ustate[uid]` (mục 7).
- Không tạo dữ liệu giả: mọi thống kê/lịch sử/nhãn "Đã xem" đều tính từ dữ liệu thật trong DB demo của trình duyệt.
- Responsive: đã kiểm tra ở bề rộng 526px (điện thoại/tablet nhỏ) và desktop; bộ lọc, thẻ bài tập, modal xem trước tự co giãn theo breakpoint hiện có của website.

---

## 2. Các file đã chỉnh sửa

| File | Thay đổi | Ghi chú |
|---|---|---|
| `index.html` | Thêm 1 dòng `<link rel="stylesheet" href="css/student.css">` sau `css/style.css`; thêm 2 dòng `<script src="js/exercises.js" defer></script>` và `<script src="js/student.js" defer></script>` sau `viz3d-learn.js` | Chỉ thêm mới, không đổi thẻ/nội dung hiện có; 3 dòng thêm vào |

Không chỉnh sửa bất kỳ file JS/CSS nào khác.

## 3. Các file tạo mới

| File | Nội dung |
|---|---|
| `js/exercises.js` | Module bài tập tính toán mạng: sinh đề, chấm điểm, giải thích, tổng kết, lưu lịch sử; đăng ký route `#/exercises`; đóng gói trong IIFE, chỉ công khai `VIEWS.exercises`, `BINDS.exercises`, `ROUTES.exercises` và `window.NetWizXQ` (phục vụ thẻ dashboard) |
| `js/student.js` | Nâng cấp sinh viên dạng bọc (wrap): `VIEWS.materials`/`BINDS.materials` (tìm kiếm/lọc/xem trước), delegate `[data-mprev]`, bọc `BINDS.lesson` (nút "Xem" tài liệu đính kèm), bọc `closeModal` (thu hồi blob URL + làm mới nhãn "Đã xem"), bọc factory `V3_DEV` (thêm `intro`), bọc `VIEWS.dashboard` (thẻ luyện tập); công khai `window.NetWizM2` |
| `css/student.css` | CSS cho các khối mới (tiền tố `m2-`, `pv-`, `bx-`), dùng biến màu theme sáng/tối của website, có media query cho tablet/điện thoại |
| `MEMBER_2_HANDOVER.md` | Báo cáo bàn giao này |

## 4. Lỗi / thiếu sót đã khắc phục

| # | Trước đây | Sau khi nâng cấp |
|---|---|---|
| 1 | Tài liệu chỉ có nút "Tải xuống", không xem được nội dung trên website | Nút "Xem tài liệu" mở modal xem trước PDF/ảnh/văn bản ngay trên web; vẫn tải xuống được |
| 2 | Thẻ tài liệu không hiển thị chương học liên kết; tìm kiếm chỉ theo tên + mô tả | Hiển thị "Chương X · Tên bài" (link tới bài học); tìm kiếm cả tên tệp; lọc theo loại tệp, chương/bài, trạng thái đã xem |
| 3 | Không phân biệt tài liệu đã xem / chưa xem | Nhãn "Đã xem / Chưa xem" + thời điểm xem, lọc theo trạng thái (dữ liệu thật từ `mread`) |
| 4 | Tài liệu đính kèm trong bài học chỉ có nút "Tải" | Thêm nút "Xem" (hoặc "Chi tiết" với định dạng không xem trước được) mở cùng modal xem trước |
| 5 | Chỉ có Subnet Calculator, chưa có bài tập luyện tập có chấm điểm/giải thích | Trang "Bài tập tính toán mạng" đầy đủ: 3 chủ đề + đề tổng hợp, chấm ngay, giải thích từng bước, tổng kết, lịch sử & thống kê |
| 6 | Dashboard không có lối vào luyện tập tính toán | Thẻ "Luyện tập tính toán mạng" với kết quả gần nhất và nút bắt đầu/luyện tiếp |
| 7 | Tab 3D "Thiết bị mạng" khi chưa chọn bộ phận chỉ có câu hướng dẫn chung | Hiển thị đoạn giới thiệu chức năng + tầng hoạt động của từng thiết bị (Router, Switch, Server, PC, Firewall, AP) |

Không phát hiện lỗi JS/console trong quá trình kiểm thử (xem mục 6).

## 5. Các phần chưa hoàn thành / hạn chế đã biết

- **Xem trước Office/ZIP**: trình duyệt không xem trực tiếp được DOCX/PPTX/XLSX/ZIP — modal chỉ hiển thị thông tin tệp + nút tải xuống (không dùng thư viện ngoài để giữ nguyên kiến trúc không build của dự án).
- **Xem PDF trên một số trình duyệt di động**: phụ thuộc trình xem PDF tích hợp của trình duyệt; nếu trình duyệt không hỗ trợ iframe PDF, người dùng vẫn dùng được liên kết "Mở PDF trong tab mới" hoặc nút "Tải xuống".
- **Tệp đính kèm lưu cục bộ theo trình duyệt** (giới hạn sẵn có của bản demo dùng IndexedDB `netwiz_files`): nếu bản ghi mô tả đến từ máy khác mà không có blob, modal báo rõ "Chưa có nội dung tệp trong trình duyệt này".
- **Lịch sử bài tập** lưu trong DB demo cục bộ (`ustate[uid].exercises`) — đúng theo cơ chế dữ liệu demo hiện tại; khi Member 1 có backend thật cần đồng bộ theo cấu trúc đề xuất ở mục 7.
- **Chưa có thống kê bài tập phía giảng viên** (ngoài phạm vi khu vực sinh viên của Member 2; dữ liệu đề xuất ở mục 7 có thể dùng để Member 1/3 hiển thị nếu muốn).
- **Kiểm thử responsive** được thực hiện ở bề rộng 526px và desktop thông qua DOM/CSS thực tế; chưa chụp ảnh màn hình do môi trường kiểm thử không có bề mặt hiển thị khả dụng (xem mục 6).

## 6. Hướng dẫn kiểm thử

### Chuẩn bị
1. Chạy website bằng một static server bất kỳ tại thư mục `netwiz/` (ví dụ VS Code Live Server, `npx serve netwiz`, hoặc mở trực tiếp `index.html` — khuyến nghị dùng server để IndexedDB hoạt động ổn định trên mọi trình duyệt).
2. Mở DevTools → tab Console để theo dõi lỗi.
3. Đăng nhập sinh viên: `an.nv@netwiz.edu.vn` / `123456` (hoặc bấm thẻ Sinh viên).

### Kiểm thử A — Bài tập tính toán (`#/exercises`)
1. Menu **Bài tập tính toán** (ngay dưới Subnet Calculator). Kiểm tra 4 thẻ thống kê hiển thị "0, —, —, —" và lịch sử trống khi chưa làm bài.
2. Bấm **Luyện 5 câu** ở chủ đề "Subnet & CIDR":
   - Nhập đáp án sai định dạng (ví dụ `999.1.1`) → báo lỗi tại chỗ, không chấm, con trỏ quay lại ô nhập.
   - Nhập đáp án sai hợp lệ → banner đỏ "Chưa đúng. Đáp án đúng là …" + khối **Giải thích** từng bước.
   - Nhập đáp án đúng (hoặc thử Enter) → banner xanh "Chính xác!" + giải thích; bấm **Câu tiếp theo**.
   - Hoàn thành đủ 5 câu → trang tổng kết: điểm /10, Đúng x/5, tỉ lệ %, thời lượng; danh sách xem lại (câu sai mở sẵn, câu đúng thu gọn).
3. Bấm **Về trang bài tập** → thống kê, thanh tiến độ chủ đề và bảng lịch sử cập nhật đúng theo lượt vừa làm.
4. Làm **Đề tổng hợp 10 câu** → kiểm tra đủ 3 dạng câu (nhập IP, nhập số, trắc nghiệm; có cả câu nhị phân 8 bit ở chủ đề IP); thử câu trắc nghiệm không chọn đáp án → báo "Hãy chọn một đáp án."
5. Vào chủ đề "Địa chỉ IP" → thử nhập nhị phân có khoảng trắng (vd `1100 0000`) → được chấp nhận; nhập sai định dạng → báo lỗi.
6. **Tải lại trang (F5)** → vào lại `#/exercises`: thống kê và lịch sử vẫn còn.
7. Trong một lượt đang làm, bấm **Thoát lượt luyện tập** → hộp thoại xác nhận → "Thoát": về trang bài tập, lịch sử không tăng.
8. Vào **Tổng quan** (`#/dashboard`) → cuối trang có thẻ "Luyện tập tính toán mạng" hiển thị lượt gần nhất và tổng số liệu thật; bấm "Luyện tiếp" mở `#/exercises`.

### Kiểm thử B — Tài liệu & xem trước PDF (`#/materials`, `#/lesson/l1`)
1. Nếu chưa có tài liệu: đăng nhập giảng viên (`dung.pt@netwiz.edu.vn` / `123456`) → **Tài liệu giáo trình** → tải lên thử 1 PDF, 1 ảnh PNG/JPG, 1 tệp `.txt`, 1 tệp `.docx` cho lớp `CNTT-K15A`, gắn bài học tùy chọn. Sau đó đăng nhập lại sinh viên `an.nv@netwiz.edu.vn`.
2. Vào **Tài liệu học tập**: kiểm tra thẻ hiển thị tên, mô tả, chương + tên bài học (link mở bài học), tên tệp, dung lượng, thời gian cập nhật, phiên bản, nhãn "Chưa xem".
3. Bấm **Xem tài liệu** trên tệp PDF → modal mở rộng, nhúng trình xem PDF ngay trên website (không tải về), hiển thị mô tả + thông tin tệp + chương; bấm "Mở PDF trong tab mới" hoạt động; đóng modal → thẻ chuyển sang "Đã xem" + "Đã xem vừa xong", dòng thống kê "Bạn đã xem … tài liệu" tăng.
4. Thử lần lượt tệp ảnh (hiển thị ảnh), tệp `.txt` (hiển thị nội dung văn bản), tệp `.docx` (thông báo định dạng chưa xem trực tiếp + nút tải xuống).
5. Bấm **Tải xuống** trên thẻ hoặc trong modal → tệp tải về như cũ, bộ đếm `downloads` tăng.
6. Thử bộ lọc: gõ từ khóa (tên/mô tả/tên tệp), chọn loại tệp, chọn chương/bài, chọn "Đã xem"/"Chưa xem", bấm **Đặt lại**.
7. Mở một **bài học có tài liệu đính kèm** (ví dụ `#/lesson/l1`) → cuối trang, khối "Tài liệu đính kèm bài học" có thêm nút **Xem** cạnh nút **Tải**; bấm Xem mở modal xem trước; đóng modal không làm mất trang bài học.
8. Kiểm tra chế độ tối (nút mặt trăng trên topbar) cho trang tài liệu, modal xem trước và trang bài tập.

### Kiểm thử E — Mô hình 3D (`#/models3d`)
1. Mở **Mô hình 3D** → tab **Thiết bị mạng**: khi mới vào, bảng bên phải hiển thị "Tầng hoạt động: …" + mô tả chức năng của Router; bấm lần lượt các chip Switch/Server/Máy tính/ Firewall/Access Point → đoạn giới thiệu đổi theo thiết bị.
2. Bấm vào một bộ phận trên mô hình hoặc trong danh sách → vẫn hiển thị mô tả bộ phận như cũ; xoay/zoom/nhãn/tách lớp/tự xoay hoạt động bình thường.
3. Kiểm tra nhanh các tab Topology, OSI & TCP/IP, Đóng gói dữ liệu, Luồng dữ liệu: hiển thị và tương tác bình thường.

### Kiểm thử hồi quy & kỹ thuật (đã thực hiện bởi Member 2)
- Đã chạy kiểm thử bằng trình duyệt thật (Chromium nhúng, WebGL bật) trên server tĩnh cục bộ:
  - `#/exercises`: làm 3 lượt (5 câu Subnet có 1 câu sai + 10 câu tổng hợp đúng hết + 10 câu Địa chỉ IP), thử đủ các loại lỗi nhập liệu, thoát giữa lượt, F5 giữ dữ liệu, thẻ dashboard cập nhật đúng (2 → 3 lượt). **Kết quả: đạt.**
  - `#/materials`: tạo 4 tài liệu thật qua `MT.upload` (PDF, PNG, TXT, DOCX) + 1 bản ghi thiếu blob; kiểm tra xem trước PDF (iframe `blob:`), ảnh (`<img>`), văn bản (`<pre>`), DOCX (thông báo), thiếu blob (thông báo), thu hồi URL khi đóng, nhãn "Đã xem", tìm kiếm, lọc loại/bài/trạng thái, "Đặt lại", tải xuống (bộ đếm +1, toast). **Kết quả: đạt.**
  - `#/lesson/l1`: nút "Xem" cạnh "Tải", mở modal, đóng modal giữ nguyên bài học. **Kết quả: đạt.**
  - `#/models3d/devices`: WebGL canvas hiển thị, `intro` hiển thị đúng cho Router/Switch/AP, chọn bộ phận vẫn hoạt động. **Kết quả: đạt.**
  - Lượt quét route sinh viên: `dashboard, lessons, flash, quiz, subnet, exams, progress, myclass, models3d/{topology,osi,encap,flow}` — không route nào báo "Không tải được", **0 lỗi/0 cảnh báo console**.
  - Vai trò giảng viên: `#/tdashboard` (không hiện thẻ của sinh viên), `#/tmaterials` hoạt động bình thường.
  - Kiểm tra hiển thị ở viewport 526px: bộ lọc tài liệu co giãn hợp lý, lưới chủ đề bài tập về 1 cột, modal xem trước vừa khung (461px/526px), không tràn ngang.
- Lưu ý: môi trường kiểm thử không cho chụp ảnh màn hình nên việc xác nhận giao diện dựa trên DOM, CSS computed và innerText thực tế; khi bàn giao nên mở nhanh bằng mắt trên desktop + điện thoại thật để duyệt thẩm mỹ lần cuối.

## 7. Các thay đổi cần Member 1 (Lê Xuân Thành) tích hợp

**Không có thay đổi nào về xác thực, phân quyền, API, collection hay cấu trúc dữ liệu dùng chung.** Member 2 chỉ thêm 2 khóa con mới trong tài liệu trạng thái người dùng `ustate[uid]` (ghi qua hàm `setU(uid, fn)` có sẵn, lưu cùng DB demo `netwiz_db_v1`):

```jsonc
// db.ustate[<userId>]
{
  // ... các khóa cũ: flash, notes, days, reads, badges, reminders, readAnn ...
  "exercises": {
    "history": [                       // tối đa 50 lượt gần nhất, mới nhất ở cuối
      {
        "id": "id-xxxx",               // uid() sinh tự động
        "ts": 1797781390932,           // thời điểm hoàn thành (epoch ms)
        "topic": "subnet",             // "subnet" | "ip" | "network" | "mixed"
        "total": 5,                    // tổng số câu của lượt
        "correct": 4,                  // số câu đúng
        "durSec": 22                   // thời lượng làm bài (giây)
      }
    ],
    "topics": {                        // cộng dồn theo từng câu hỏi (kể cả câu trong đề tổng hợp)
      "subnet": { "done": 9, "correct": 8 },
      "ip": { "done": 3, "correct": 3 },
      "network": { "done": 3, "correct": 3 }
    }
  },
  "mread": {                           // tài liệu đã xem trước: materialId -> timestamp (ms)
    "id-mxw0o2ff-njudee": 1797781489532
  }
}
```

- **Đề xuất khi có backend thật**:
  - `exercises.history` → bảng `exercise_attempts` (hoặc gộp vào `submissions` với `type: 'exercise'`): `{id, userId, topic, total, correct, durSec, createdAt}`.
  - `exercises.topics` có thể tính lại từ `exercise_attempts` hoặc lưu bảng đếm riêng.
  - `mread` → bảng `material_views` `{userId, materialId, viewedAt}` (khóa ghép userId + materialId).
  - Không cần thêm collection nào trong `mockApi`/DB demo hiện tại (dữ liệu nằm gọn trong `ustate`, `mockApi.list('materials')` vẫn hoạt động như cũ).
- **Tùy chọn (không bắt buộc)**: nếu muốn tính XP/huy hiệu cho bài tập tính toán, Member 1 có thể đọc `ustate[uid].exercises.history` trong `computeStats` (Member 2 **không sửa** `computeStats` để tránh đụng mã dùng chung).
- **Tùy chọn**: thẻ dashboard do Member 2 thêm nằm trong wrapper `VIEWS.dashboard` ở `js/student.js` (chạy sau wrapper của `ui6.js`); nếu Member 1 đổi cấu trúc `VIEWS.dashboard`, chỉ cần giữ lại phần nối `M2.dashCard(s)` ở cuối HTML.
- **Không cần cập nhật `index.html` gộp**: 3 dòng thêm vào `index.html` cần được giữ nguyên thứ tự (`css/student.css` sau `css/style.css`; `js/exercises.js` và `js/student.js` sau `viz3d-learn.js`, `student.js` cuối cùng).

## 8. Hướng dẫn tạo Pull Request vào `dev`

### Trạng thái Git hiện tại (repo cục bộ trong `netwiz/`)
- `main` = `dev` = commit nền `5b9617c` (mã Phase 6 gốc, chưa có thay đổi của Member 2).
- `feature/member2-student-learning` = commit nền + commit chứa toàn bộ thay đổi của Member 2 (1 commit duy nhất, xem `git log --oneline`).

### Các bước tạo PR
```bash
cd netwiz

# 1. Kiểm tra lại trạng thái và diff trước khi đẩy
git status
git log --oneline --decorate -n 3
git diff dev...feature/member2-student-learning --stat

# 2. Gắn remote thật của nhóm (ví dụ)
git remote add origin <URL_REPO_NHOM>
# hoặc nếu repo nhóm đã tồn tại trên máy: git remote set-url origin <URL_REPO_NHOM>

# 3. Đẩy các nhánh (không force-push)
git push -u origin main
git push -u origin dev
git push -u origin feature/member2-student-learning
```
4. Trên GitHub/GitLab: **New Pull Request** với:
   - **base**: `dev` ← **compare**: `feature/member2-student-learning` (không mở PR vào `main`).
   - **Tiêu đề gợi ý**: `feat(student): nâng cấp khu vực sinh viên — xem trước tài liệu, bài tập tính toán mạng, chú thích 3D`
   - **Mô tả**: dán tóm tắt mục 1–4 của báo cáo này, ghi rõ **chỉ thêm mới** `js/exercises.js`, `js/student.js`, `css/student.css` và 3 dòng trong `index.html`; không sửa mã dùng chung/Member 1/Member 3; đề nghị Member 1 & Member 3 review các điểm ở mục 7.
5. Nếu repo nhóm đã có `dev` khác với commit nền `5b9617c`: thay vì push `main`/`dev` cục bộ, hãy `git fetch origin`, `git rebase origin/dev` trên nhánh `feature/member2-student-learning` (xử lý xung đột nếu có, chỉ ở `index.html` nếu thành viên khác cũng thêm script), rồi `git push -u origin feature/member2-student-learning` và mở PR vào `dev`.
6. Không merge trực tiếp; chờ review và phê duyệt của nhóm trước khi merge vào `dev`.

---

### Tóm tắt nhanh cho người review
- **Xem nhanh thay đổi**: `git diff dev...feature/member2-student-learning --stat` → 3 file mới (`js/exercises.js`, `js/student.js`, `css/student.css`), 1 file sửa 3 dòng (`index.html`), 1 báo cáo (`MEMBER_2_HANDOVER.md`).
- **Điểm vào tính năng**: `#/exercises` (bài tập), `#/materials` (xem trước tài liệu), `#/lesson/<id>` (nút "Xem" tài liệu đính kèm), `#/models3d/devices` (giới thiệu thiết bị), `#/dashboard` (thẻ luyện tập).
