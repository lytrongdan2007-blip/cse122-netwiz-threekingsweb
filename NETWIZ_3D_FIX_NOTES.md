# NetWiz – ghi chú sửa lỗi 3D (bản cuối)

## Nguyên nhân gốc
1. **Khung đen + mất chuột trên trang Mô phỏng gói tin**: bảng OSI dùng `<td class="osi-layer">`, trùng tên lớp với CSS của mô hình OSI 3D (`position:absolute; inset:0; box-shadow:0 6px 18px rgba(0,0,0,.25)`). Bảy ô `td` bị kéo ra phủ kín toàn bộ `.sim-layout` (≈1224×1268px): vẽ vệt shadow đen quanh khu vực mô hình và nằm *trên* canvas nên chặn mọi sự kiện chuột.
2. **"Thiết bị chưa khởi tạo được 3D" ở Lab**: `lab3dBindSceneEvents()` gọi `hostDropSetup(host.parentElement, host)` nhưng biến `host` không được khai báo → `ReferenceError` sau khi WebGL renderer đã tạo xong → code bắt lỗi và tự hạ về 2D. WebGL của máy vẫn hoạt động bình thường.

## Đã sửa
- `css/style.css`: giới hạn CSS OSI 3D vào `.osi-stack .osi-layer` (không còn ảnh hưởng bảng OSI của trang mô phỏng).
- `js/lab3d.js`: khai báo `const host=lab3dStage.host` trong `lab3dBindSceneEvents`; thông báo dự phòng hiển thị lỗi thật và hướng dẫn bấm nút 3D để thử lại.
- `js/viz3d-core.js`: tạo WebGL renderer theo 3 cấu hình giảm dần trước khi báo lỗi.
- `js/sim3d.js`: camera tự lùi theo tỉ lệ khung (không cắt thiết bị khi thu phóng trình duyệt lớn); thông báo dự phòng hiển thị lỗi thật.
