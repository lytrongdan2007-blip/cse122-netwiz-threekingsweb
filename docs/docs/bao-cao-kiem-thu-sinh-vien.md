# Báo cáo kiểm thử luồng sinh viên — NetWiz Mốc 3

Người thực hiện: Lê Xuân Thành (member1, nhánh feature/member1-ui). Việc trên VietCode: "Kiểm thử luồng sinh viên: học bài, bài tập tính toán, nộp bài", hạn 01/01.

## Bản đã kiểm thử và lý do
- Đã tải nhánh feature/member1-ui về thư mục riêng và đọc cấu trúc: nhánh đang ở bản cũ (chỉ css/style.css, chưa có các module nextgen/lesson-check/games/appointments/analytics/login/teacher-stats, chưa có đăng nhập-trước và địa cầu tương tác). Nhánh hơn main 9 commit, thua main 28 commit.
- Vì vậy kiểm thử trên bản NetWiz mới nhất ở máy Lê (~/workspace/projects/netwiz) — bản sẽ đưa lên nhánh member1 để hợp nhất 28/12 và nộp Mốc 3. Kiểm thử bản cũ trên nhánh sẽ không phản ánh sản phẩm nộp.

## Phạm vi đã chạy thật trên Chromium
Đăng nhập/phân quyền/đăng xuất/F5; danh sách + tìm kiếm bài học; khóa/mở bài; kiểm tra cuối bài 10 câu (thiếu câu, 4/10 trượt, 10/10 đạt); subnet đúng/sai/biên (/0 /24 /26 /31 /32, IP sai, trống, /33); bài tập theo lớp + nộp trống + nộp thật; flashcard; trò chơi; hành trình học tập + thành tích; hẹn giảng viên thiếu/đủ; Lab, mô phỏng kịch bản DNS/DHCP, mô hình 3D; tài liệu, bài kiểm tra, điểm danh; responsive 390px; console.

## Kết quả
- Luồng sinh viên: **47/47 đạt, 0 lỗi** (chi tiết: bang-kiem-thu-sinh-vien.md/.csv).
- Tích hợp toàn hệ thống: **93/93 đạt**.
- Không phát hiện lỗi cần sửa code trong đợt này nên không có changed-files; script kiểm thử student-flow.e2e.js kèm theo để chạy lại.

## Việc Lê cần làm tiếp
1. Đưa bản NetWiz mới nhất lên nhánh feature/member1-ui bằng VS Code (giữ cấu trúc thư mục netwiz/... như repo đang có, hoặc thống nhất với nhóm trưởng khi hợp nhất 28/12), commit + push, cập nhật PR #3.
2. Trên VietCode chuyển việc "Kiểm thử luồng sinh viên" sang Đang làm/Hoàn thành theo quy định nhóm, đính kèm bảng kiểm thử này làm minh chứng.
3. Mốc 3 (hạn 23:59 03/01/2027): nhóm thay minh chứng Figma bằng link PR vào dev hoặc link demo, viết báo cáo thay chữ "đang làm".
4. Test lại nhanh trên Chrome Windows thật: đăng nhập, địa cầu, nộp bài, subnet.

## Giới hạn
Chưa kiểm Chrome Windows/máy chiếu/GPU thật; dữ liệu mock một trình duyệt, chưa backend.