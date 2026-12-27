# Kế hoạch Mốc 3 & Mốc 4 — NetWiz (Three King of Web)

Hôm nay 27/12/2026. Mốc 3 hạn 23:59 03/01/2027, Mốc 4 hạn 23:59 15/01/2027.
Nguyên tắc: mỗi người 6 trang như phân công cũ, xong phần mình thì kiểm tra chéo phần người khác.

## Mốc 3 — JavaScript, Mock API, nghiệp vụ đầu-cuối (27/12 – 03/01)

### 27–28/12: Khung chung trước, code sau
- Sơn: style.css dùng chung (màu, font, nút, thẻ, bảng) + icon SVG PC/Switch/Router/Hub
- Đàn: navbar/footer mẫu + cấu trúc thư mục repo, tạo 3 nhánh feature
- Thành: db.json dữ liệu mẫu (tài khoản, thiết bị, giao thức, bài tập) + quy ước khóa localStorage

### 29–30/12: Dựng trang + JS của mình
- Đàn: index, visitor-packet-preview, visitor-topic-feedback, student-topology-editor, student-packet-sim, student-protocol-flashcards
- Thành: student-network-calculation, student-dashboard, teacher-topology-builder, teacher-exercise-build, teacher-grading, teacher-class-analysis
- Sơn: login, register, profile, admin-dashboard, admin-user-management, admin-device-config, notifications, 403, 404

### 31/12–01/01: Nối luồng đầu-cuối + kiểm tra chéo
- Luồng 1 (Sơn + Đàn): đăng nhập theo vai trò → vào đúng dashboard
- Luồng 2 (Thành + Đàn): GV tạo bài tập → SV làm, nộp → GV chấm, xem thống kê
- Luồng 3 (Đàn + Sơn): thiết bị mẫu của Admin hiện trong trang vẽ tô pô
- Mỗi người test phần của 1 người khác, ghi lỗi vào issue GitHub

### 02/01: Chốt Mốc 3
- Ghép 3 nhánh vào main, bật GitHub Pages lấy link demo
- Cập nhật README (cách chạy, tài khoản demo), đổi docs Word thành Markdown thật
- Đàn cập nhật minh chứng Mốc 3 trên LMS: link PR + link demo, viết báo cáo mốc

### 03/01: Dự phòng sửa lỗi, nộp trước 23:59

## Mốc 4 — Video OBS, Báo cáo AI, Kiểm thử, Demo (04/01 – 15/01)

### 04–08/01: Kiểm thử + sửa lỗi
- Mỗi người viết bảng kiểm thử cho 6 trang của mình (trường hợp đúng/sai/biên), chạy và sửa
- Kiểm tra responsive mobile/laptop toàn bộ trang (Sơn chủ trì, 2 người còn lại hỗ trợ)

### 09–11/01: Video OBS
- Mỗi người quay video giải thích 6 trang của mình, mỗi trang 2–3 phút (theo phân công cũ)
- Đàn ghép video, kiểm tra âm thanh/hình ảnh

### 12–13/01: Báo cáo AI + hoàn thiện demo
- Mỗi người viết phần khai báo dùng AI cho phần việc của mình, Đàn tổng hợp
- Kiểm tra link demo chạy ổn định, cập nhật README lần cuối

### 14/01: Rà soát toàn bộ, chuẩn bị minh chứng Mốc 4
### 15/01: Dự phòng, nộp trước 23:59

## Quy ước chung
- Code đẩy lên nhánh feature của mình, xong mới ghép vào main qua Pull Request
- Commit nhỏ, ghi rõ làm gì; không dồn 1 commit cuối
- Dữ liệu chỉ dùng localStorage + db.json mẫu, không cần backend
- Ai kẹt quá 1 ngày thì báo nhóm ngay để người khác hỗ trợ
