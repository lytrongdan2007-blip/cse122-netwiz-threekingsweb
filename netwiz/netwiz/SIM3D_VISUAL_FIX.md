# NetWiz – tinh chỉnh giao diện mô phỏng gói tin 3D

## Mục tiêu
Đưa vùng mô phỏng `#/sim` về cùng ngôn ngữ hiển thị với trang `Mô hình 3D học tập`: canvas xanh sáng, viền mảnh, không có bóng đen dày quanh khung.

## Điều chỉnh
- Bỏ `contain: paint` và `isolation` riêng trên vùng WebGL vì tổ hợp này có thể tạo viền ghép lớp tối trên một số cấu hình Chrome/Windows.
- Dùng nền radial-gradient, border và bo góc cùng phong cách `.v3-view`.
- Tắt box-shadow/filter trên các card trong trang mô phỏng để loại bỏ quầng đen dày.
- Giữ nguyên canvas Three.js, lớp nhãn CSS2D, mô hình thiết bị, hoạt ảnh gói tin và bảng OSI.
- Tăng chiều cao khung ở desktop và đặt kích thước thích ứng trên tablet/mobile.

## Kiểm tra
- Kiểm tra cú pháp các JavaScript trong dự án bằng `node --check`.
- Kiểm tra cấu trúc CSS và tài nguyên nội bộ.
- Kiểm tra ZIP sau khi đóng gói.
- Chưa thể xác nhận trực quan trên Chrome Windows của người dùng từ môi trường này; cần mở bản ZIP mới để xác nhận kết quả hiển thị.
