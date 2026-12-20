# Báo cáo Member 3 - Khu vực giảng viên và quản trị

## Chức năng đã kiểm tra
- Dashboard giảng viên và dashboard quản trị.
- Quản lý lớp, danh sách sinh viên và phân quyền hiện có.
- Điểm danh, tạo buổi điểm danh, mã, trạng thái, báo cáo và CSV.
- Tài liệu giáo trình, tải tệp PDF, lưu IndexedDB và phân quyền truy cập.
- Tạo đề thi, quản lý câu hỏi, Quiz phòng, chấm bài và xuất CSV.
- Kết quả học tập, thống kê chuyên cần và thống kê bài kiểm tra.
- Thông báo, nhật ký thao tác và lịch hệ thống.
- Mô hình 3D giảng viên vẫn được giữ nguyên.

## Thay đổi đã triển khai
- Giảng viên chưa chủ nhiệm lớp không còn nhìn thấy danh sách sinh viên của các lớp không thuộc quyền phụ trách.
- Điểm danh tính trạng thái đi muộn theo thời điểm mở buổi cộng thời gian cho phép đi muộn, thay vì tính theo ngày dự kiến của buổi.
- Tài liệu hỗ trợ thêm trường phân loại/chương, hiển thị trong bảng quản lý, bộ lọc và trang tài liệu sinh viên.
- Cập nhật tài liệu vẫn giữ phân loại/chương và tương thích với dữ liệu tài liệu cũ; bản ghi cũ sẽ hiển thị mặc định `Giáo trình`.

## File đã sửa
- `js/script.js`
- `js/attendance.js`
- `js/materials.js`

## File mới
- `css/responsive.css`
- `MEMBER3_REPORT.md`

## Kết quả kiểm thử
- Kiểm tra cú pháp tất cả file JavaScript bằng `node --check`: pass.
- Kiểm tra `git diff --check`: pass.
- Chưa chạy Playwright/headless browser trong phiên hiện tại vì chưa có cấu hình test browser trong workspace.

## Vấn đề chưa tự động hóa
- Giữ nguyên giới hạn nền tảng: dữ liệu LocalStorage/IndexedDB chỉ nằm trong trình duyệt.
- Điểm danh và Quiz phòng không đồng bộ đa thiết bị.
- Tệp tài liệu không đồng bộ máy chủ.
- Cần Member 1 tích hợp backend/API và xác thực nếu triển khai production.

## Chạy kiểm tra
1. Mở `index.html` bằng trình duyệt hiện đại.
2. Hoặc chạy local server trong thư mục dự án:
   `npx http-server . -p 8080`
3. Đăng nhập tài khoản giảng viên hoặc admin demo.
