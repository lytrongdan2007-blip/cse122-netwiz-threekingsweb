# NetWiz — Phase 9: 3D Experience & PDF Learning System

## Phạm vi
Nâng cấp tiếp trên bản v6.1 (Lab Topology 3D), giữ nguyên cấu trúc ứng dụng vanilla JavaScript, Mock API, phân quyền hiện có và các luồng học tập đang hoạt động.

## Thay đổi
- `index.html`: thêm nút đăng ký sinh viên và nạp `sim3d.js`, `auth3d.js` sau các module 3D hiện có.
- `js/sim3d.js`: chế độ mô phỏng gói tin 3D cho `#/sim`, tái sử dụng `SIM_NODES`, `SIM_LINKS`, `buildSimSteps()` và `OSI_LAYERS`; thêm chuyển 2D/3D, packet animation, điều khiển trước/sau/từng bước, TCP/UDP, Packet Inspector và Exploded View OSI.
- `js/auth3d.js`: cảnh mạng 3D nhẹ cho màn hình đăng nhập, tải Three.js khi cần và hủy renderer khi rời màn hình.
- `js/script.js`: bổ sung đăng ký tài khoản Sinh viên với kiểm tra tên, email, mật khẩu, xác nhận mật khẩu và email trùng. Tạo user trực tiếp theo mô hình demo hiện tại; không mở quyền tự tạo tài khoản Giảng viên/Admin.
- `js/materials.js`: bổ sung tiến trình đọc/ghi IndexedDB, kéo-thả file, xem trước PDF trong modal, toàn màn hình, tải PDF và các nút Đọc PDF ở trang tài liệu và bài học.
- `css/style.css`: bổ sung giao diện cho cảnh đăng nhập 3D, mô phỏng gói tin, Packet Inspector, các lớp OSI và PDF viewer.
- `README.md`: cập nhật hướng dẫn và giới hạn lưu trữ.

## Lưu trữ tài liệu
Nội dung PDF được lưu dưới dạng Blob trong IndexedDB (`netwiz_files` / `blobs`); metadata được lưu trong `materials` của Mock API hiện dùng LocalStorage. Không lưu nội dung PDF dạng Base64 trong `db.json`. Các quyền xem/tải vẫn qua `MT.canAccess()` và `MT.download()`.

Dự án hiện không có backend file server. Do đó upload là lưu cục bộ theo browser profile, không đồng bộ liên máy. Đây là giới hạn kiến trúc được ghi rõ trong README.

## Kiểm thử đã thực hiện và giới hạn
- `node --check` toàn bộ JavaScript: đạt.
- Parse CSS bằng tinycss2: không có lỗi cú pháp top-level hoặc trong block.
- Kiểm tra cấu trúc HTML và đường dẫn script/style/tài nguyên: thực hiện khi đóng gói.
- Đã thử mở ứng dụng cục bộ bằng Chromium để smoke test trực tiếp; môi trường thực thi chặn truy cập localhost/file URL với `ERR_BLOCKED_BY_ADMINISTRATOR`, nên không thể xác nhận render WebGL/PDF trực tiếp trong trình duyệt tại môi trường này.
- ZIP cuối cùng đã được kiểm tra bằng `unzip -t`: không có lỗi dữ liệu nén.

Không tuyên bố các luồng WebGL, upload hoặc PDF đã được kiểm thử end-to-end khi chưa có browser runtime cho phép truy cập ứng dụng cục bộ.

## Giới hạn mô phỏng
Packet Inspector dùng header/IP/MAC và payload ví dụ để giải thích; không phải capture gói tin thật. Ping/TCP/UDP không được gửi qua network interface. PDF viewer sử dụng trình đọc PDF nhúng sẵn của trình duyệt, vì dự án chưa vendor PDF.js.
