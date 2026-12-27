# NetWiz — Báo cáo nâng cấp Lab Topology 3D (v6.1)

## Phạm vi
Nâng cấp trang `#/lab` của sinh viên, giữ cấu trúc website và dữ liệu topology hiện có. Chế độ 2D không bị loại bỏ; 2D và 3D cùng sử dụng `labState.devices` và `labState.links`.

## File thay đổi
- `index.html`: nạp module `js/lab3d.js` sau các module 3D dùng chung.
- `js/script.js`: mở rộng danh mục thiết bị và glyph 2D với Laptop, Firewall, Printer, Access Point và Internet; bổ sung IP mẫu mặc định phù hợp cho một số loại.
- `js/lab3d.js`: module Lab 3D tích hợp; mô hình 3D dựng bằng Three.js; dây nối, thao tác chọn/di chuyển/nối/xóa, cấu hình thiết bị, cổng, thống kê, chẩn đoán, hoạt ảnh gói tin, 2D/3D và fallback.
- `css/style.css`: giao diện Isometric Lab, panel mô phỏng, inspector, responsive và dark mode.
- `README.md`: bổ sung hướng dẫn và mô tả tính năng.

## Tính năng đã triển khai trong mã nguồn
- Chuyển đổi 2D/3D và dùng chung dữ liệu topology.
- Mô hình PC, Laptop, Switch, Router, Server, Firewall, Printer, Access Point, Internet.
- Kéo thả từ thanh thiết bị vào canvas 3D; kéo mô hình để di chuyển.
- Nối dây giữa các thiết bị; tự gán cổng khả dụng ở chế độ 3D; xóa thiết bị hoặc dây.
- Cấu hình tên, IP/prefix, Default Gateway, MAC Address.
- Inspector gồm Cấu hình / Thông tin / Cổng.
- Tự sắp xếp topology, nạp mạng mẫu, lưu và xóa sơ đồ.
- Chẩn đoán IP trùng, định dạng IP/prefix và thiết bị không có liên kết.
- Hạt dữ liệu trên đường truyền và animation gói tin theo đường BFS của sơ đồ khi kiểm tra kết nối thành công.
- Packet Inspector hiển thị protocol ICMP mô phỏng, IP nguồn/đích, số router trung gian, số liên kết, đường đi và ghi chú TTL minh họa.
- Điều khiển mô phỏng Play/Pause/Từng bước/Reset, tốc độ 1×/2×/4×.
- Fallback 2D khi WebGL không được hỗ trợ.

## Kiểm tra đã thực hiện
- `node --check` cho toàn bộ file JavaScript trong `js/`: đạt.
- Phân tích cú pháp CSS bằng `tinycss2`: không phát hiện lỗi cú pháp top-level.
- Smoke test dựng HTML của `VIEWS.lab`: xác nhận có canvas 3D, công tắc 2D/3D, panel inspector, playback, chẩn đoán và đầy đủ palette thiết bị.
- Smoke test tạo mô hình với Three.js mock cho cả 9 loại thiết bị: đạt.

## Giới hạn cần biết
- Trong phiên làm việc này, trình duyệt kiểm thử bị môi trường chặn cả `127.0.0.1` và `file://`; vì vậy chưa thể xác nhận bằng kiểm thử trực quan trong trình duyệt thật hoặc đo hiệu năng WebGL trên GPU người dùng.
- Hoạt ảnh gói tin và Ping hiện là mô phỏng logic dựa trên kết nối trong topology, không gửi gói ICMP/TCP/UDP thật qua hệ điều hành.
- Bảng cổng hiển thị trạng thái suy ra từ liên kết đồ họa; chưa mô phỏng negotiation Ethernet, VLAN, STP, ARP, routing table hoặc trạng thái cổng vật lý ở mức thiết bị.
- Dữ liệu tiếp tục sử dụng mock API/LocalStorage của bản hiện tại; đây không phải backend nhiều người dùng và không tự đồng bộ giữa máy tính.

## Chạy thử
Giải nén ZIP, mở `index.html` hoặc chạy máy chủ tĩnh trong thư mục dự án:

```bash
python -m http.server 8080
```

Sau đó mở `http://localhost:8080` bằng Chrome hoặc Edge. Đăng nhập demo sinh viên với `an.nv@netwiz.edu.vn` / `123456`, mở **Lab tô pô mạng**.
