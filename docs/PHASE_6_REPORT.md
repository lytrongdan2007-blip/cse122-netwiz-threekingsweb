# NetWiz — Báo cáo Giai đoạn 6 (UI/UX + 3D chọn lọc + Mô hình 3D học tập)

## 1. Đã nâng cấp
**Dashboard theo vai trò (dữ liệu thật, thiếu dữ liệu thì hiện trạng thái trống)** — `js/ui6.js`
- Sinh viên: donut tiến độ bài học + mức đã đọc theo bài; trạng thái bài tập (đã chấm / chờ chấm / cần làm / quá hạn) và bài kiểm tra (đã làm / đang mở / bỏ lỡ); điểm gần đây.
- Giảng viên: chuyên cần theo lớp (cờ đỏ dưới 80%), tình hình nộp bài, phân bố điểm trung bình. Dùng lại `classReport` của Giai đoạn 5.
- Admin: người dùng theo vai trò, sinh viên theo lớp, hoạt động hệ thống 7 ngày (từ nhật ký `db.activity`).

**CSS 3D chọn lọc**: thẻ thống kê có chiều sâu, nghiêng nhẹ và nâng khi hover; nút có micro-interaction; header bảng dính; empty state có biểu tượng nền tròn. Sidebar không bị đụng. Mọi chuyển động có `prefers-reduced-motion`.

**Thành phần dùng chung bổ sung**: `.alert`, `.chip.active`, `.progress>span`, bảng có hover và header dính.

## 2. Mô hình 3D đã xây dựng (trang `#/models3d`, GV: `#/tmodels3d`)
| Mô hình | Công nghệ | Nội dung |
|---|---|---|
| Router | Three.js | thân, ăng-ten, LED, cổng WAN/LAN, nguồn, chân đế |
| Switch 24 cổng | Three.js | tai gá rack, cổng RJ-45 có LED, uplink, console, quạt, khe tản nhiệt |
| Server 2U | Three.js | khung hở nhìn thấy bo mạch, CPU+tản nhiệt, RAM, khay ổ cứng, nguồn kép, card mạng |
| PC | Three.js | case nắp kính, mainboard, CPU, RAM, GPU, nguồn, ổ cứng, màn hình, bàn phím, chuột |
| Firewall | Three.js | cổng LAN/DMZ/WAN, bộ xử lý kiểm tra gói, đèn trạng thái |
| Access Point | Three.js | vỏ mái vòm, đèn vòng, ăng-ten/RF, chip radio, vòng sóng minh họa |
| Topology Bus/Star/Ring/Mesh/Tree/Hybrid | Three.js | thiết bị có nhãn, liên kết, chấm sáng chạy theo đường nối, ưu/nhược điểm |
| OSI & TCP/IP tách lớp | CSS 3D | 7 tầng, kéo xoay, chọn tầng xem chức năng/PDU/giao thức/thiết bị, đối chiếu 4 tầng TCP/IP |
| Đóng gói / giải đóng gói | HTML/CSS | 10 bước Data→Segment→Packet→Frame→Bit rồi ngược lại; Play/Pause/Trước/Sau/Reset/thanh tiến trình |
| Luồng dữ liệu | Three.js | PC → Switch A → Router → Switch B → Server, 9 bước có giải thích, các nút điều khiển |

Thiết bị: xoay 360°, zoom, nhấp bộ phận (hoặc nút số / danh sách) để xem giải thích, bật/tắt nhãn, "tổng quan" và "tách chi tiết", tự xoay, đặt lại góc nhìn.
Tích hợp bài giảng: bài l1–l5 có thẻ liên kết tới mô hình phù hợp. Cấu trúc quản lý bài giảng và quyền GV không đổi.
Kỹ thuật: Three.js r147 (vendor, không dùng React), nạp khi cần, giải phóng tài nguyên khi đổi tab/rời trang, dừng vẽ khi canvas ra khỏi màn hình, có bản 2D khi không có WebGL.

## 3. Tệp thay đổi
Mới: `js/ui6.js`, `js/viz3d-core.js`, `js/viz3d-devices.js`, `js/viz3d-topo.js`, `js/viz3d-learn.js`, `js/vendor/three/*` (three.min.js, OrbitControls.js, CSS2DRenderer.js, LICENSE).
Sửa: `index.html` (5 thẻ script), `css/style.css` (phần "v6"), `README.md`. `script.js` và các module Giai đoạn 1–5 không bị sửa. Các view `dashboard`/`tdashboard`/`aoverview`/`lesson` được bọc thêm, không thay thế.
Thanh bên: thêm mục "Mô hình 3D" cho Sinh viên và Giảng viên.

## 4. Lỗi phát hiện và đã sửa trong giai đoạn này
- Nhãn đối chiếu TCP/IP sáng toàn bộ do `classList.toggle` nhận `undefined`.
- Không nhấp chọn được tầng OSI do `setPointerCapture` chặn sự kiện click.
- Nhãn CSS2D của topology/thiết bị cũ không bị gỡ khi đổi mô hình (nhãn chồng lên nhau).
- Case PC và vỏ Server che hết linh kiện bên trong; đã chuyển sang khung hở.
- Màn hình PC bị lật ngang; các chấm chú thích PC lệch vị trí do nhóm lồng nhau.
- Tầng OSI trên cùng bị cắt khỏi khung; thanh tab bị bóp chữ trên điện thoại.

## 5. Kết quả kiểm thử (đã chạy thật, Chromium headless qua Playwright)
| Bộ test | Kết quả |
|---|---|
| `e2e.js` (v4: lớp, bài tập, phân quyền) | 78/78 |
| `e2e_at.js` (điểm danh) | 63/63 |
| `e2e_ax.js` (thi, quiz phòng) | 101/101 |
| `e2e_nt.js` (thông báo, lịch) | 76/76 |
| `e2e_mt.js` (tài liệu, báo cáo) | 52/52 |
| `e2e_p6.js` (3D lab: 6 thiết bị, 6 topology, OSI, đóng gói, luồng dữ liệu, dispose, fallback không WebGL, liên kết từ bài học) | 33/33 |
| `e2e_p6b.js` (dashboard 3 vai trò, phân quyền Khách/SV/GV, dữ liệu trống, mobile 375px không tràn ngang, dark mode, reduced-motion, không rò rỉ canvas khi đổi tab) | 24/24 |
Không có lỗi JavaScript trên trang trong mọi bộ test (chỉ có lỗi tải Google Fonts do môi trường chặn mạng).
Đã xem ảnh chụp: dashboard 3 vai trò (sáng/tối/mobile), các mô hình 3D, OSI, đóng gói, luồng dữ liệu.

## 6. Chưa làm hoặc còn hạn chế (nói rõ)
- **Mô hình dựng bằng hình khối lập trình (procedural), không phải GLB/GLTF thiết kế bởi họa sĩ.** Có vật liệu, ánh sáng và chi tiết nhưng không đạt mức mô hình thương mại. Không tạo mô hình cho thiết bị ngoài 6 loại trên (ví dụ modem, load balancer).
- **Hiệu ứng phản hồi chỉ làm một phần**: có hiệu ứng mọc biểu đồ, hiện bước đóng gói, nâng thẻ khi hover, chuyển tab/trang sẵn có và confetti cũ. Chưa thêm animation riêng cho: hoàn thành bài học, nộp bài thành công, hoàn thành bài kiểm tra, mở modal.
- **Chưa làm**: khối 3D trang trí ở trang đăng nhập/trang chủ, minh họa 3D ở khu giới thiệu tính năng, phân trang bảng dữ liệu, skeleton riêng cho từng trang (giữ skeleton sẵn có), rà soát đồng nhất toàn bộ component trên mọi trang cũ. Hệ thống thiết kế hiện có đã khá nhất quán nên chỉ bổ sung các phần còn thiếu.
- **Dark mode / responsive**: đã kiểm tra bằng ảnh và test cho dashboard 3 vai trò và các trang 3D. Chưa rà từng trang cũ khác (chỉ chạy bộ test chức năng, không so sánh ảnh trước/sau từng trang).
- Test chạy trên Chromium headless với WebGL phần mềm. Chưa đo hiệu năng trên GPU thật, Safari, Firefox hay thiết bị di động thật. Chưa kiểm tra bằng trình đọc màn hình.
- Topology 3D dùng dữ liệu cố định của bài học, chưa liên kết với dữ liệu sơ đồ người dùng vẽ ở "Lab tô pô mạng" (tránh tạo hệ thống dữ liệu mới theo yêu cầu).
- Admin chưa có trang Mô hình 3D (chỉ Sinh viên và Giảng viên).
- Giới hạn nền tảng như trước: LocalStorage/IndexedDB chỉ lưu trong từng trình duyệt, không phải bảo mật thật, không đồng bộ giữa thiết bị. Giai đoạn 4 (Khảo sát, La bàn nghề) được bỏ qua theo yêu cầu. Giai đoạn 7 (kiểm thử toàn hệ thống) chưa làm.
