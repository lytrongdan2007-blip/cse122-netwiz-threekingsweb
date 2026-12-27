# NetWiz — Báo cáo Giai đoạn 7 (kiểm thử toàn hệ thống)

## Đã chạy thật
| Bộ test | Phạm vi | Kết quả |
|---|---|---|
| `e2e.js` | lớp, bài tập, phân quyền (v4) | 78/78 |
| `e2e_at.js` | điểm danh | 63/63 |
| `e2e_ax.js` | thi, quiz phòng | 101/101 |
| `e2e_nt.js` | thông báo, lịch | 76/76 |
| `e2e_mt.js` | tài liệu, báo cáo | 52/52 |
| `e2e_p6.js`, `e2e_p6b.js` | mô hình 3D, dashboard | 33/33, 24/24 |
| `e2e_p7.js` (quét toàn bộ) | 3 vai trò × mọi route hiển thị × 3 cỡ màn hình (1440/1024/375) × sáng/tối = 252 lượt mở trang | 0 lỗi |
| `e2e_p7b.js` | ma trận quyền (mỗi vai trò mở thử mọi route của vai trò khác), DB LocalStorage bị hỏng, đăng nhập/đăng xuất lặp, Esc đóng modal | 82/82 |

Bộ quét kiểm tra mỗi trang: lỗi JS và console, tràn ngang, chữ `undefined`/`NaN`/`[object Object]`, trang trống, nút hoặc liên kết không có tên truy cập, ảnh thiếu `alt`, ô nhập không nhãn.

## Phát hiện và sửa
- Nút sửa/xóa chỉ có biểu tượng ở trang Thông báo (`tnews`) và danh sách tài nguyên không có tên truy cập. Đã thêm `title` và `aria-label`. Quét lại: 0 vấn đề.
- Không phát hiện lỗi chức năng, lỗi phân quyền hay lỗi tràn ngang.

## Giới hạn của việc kiểm thử (nói rõ)
- Chỉ Chromium headless; chưa chạy Firefox/Safari/thiết bị thật; chưa kiểm tra bằng trình đọc màn hình hay đo độ tương phản tự động.
- Quét toàn bộ chỉ kiểm tra tình trạng trang sau khi mở, chưa thao tác mọi nút/biểu mẫu. Chức năng sâu dựa vào các bộ test theo giai đoạn.
- Kiểm tra quyền là kiểm tra giao diện/định tuyến và API demo; dữ liệu nằm trong LocalStorage nên **không phải bảo mật thật**.
- Chưa test tải lớn (nhiều lớp/sinh viên), đồng bộ nhiều thiết bị, hay hai tab chỉnh sửa cùng lúc.
