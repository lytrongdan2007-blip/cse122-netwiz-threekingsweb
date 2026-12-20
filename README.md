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
