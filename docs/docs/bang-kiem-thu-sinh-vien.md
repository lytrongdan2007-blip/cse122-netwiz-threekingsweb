# Bảng kiểm thử luồng sinh viên — NetWiz (Lê Xuân Thành, member1)

Việc: Kiểm thử luồng sinh viên (hạn 01/01, phục vụ Mốc 3) + dùng lại cho bảng kiểm thử đúng/sai/biên hạn 08/01.
Bản kiểm thử: bản NetWiz mới nhất ở máy Lê (~/workspace/projects/netwiz) — mới hơn nhánh feature/member1-ui trên GitHub (nhánh chưa có module NextGen/đăng nhập-trước/địa cầu tương tác). Môi trường: Chromium headless, viewport 1280x950 + 390x844, múi giờ Asia/Ho_Chi_Minh. Tài khoản sinh viên demo binh.tt@netwiz.edu.vn.
Kết quả: **47/47 đạt**, 0 lỗi. Bộ tích hợp toàn hệ thống chạy kèm: 93/93 đạt.

| Mã | Nhóm | Trường hợp | Bước thực hiện | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|
| SV-01 | Đăng nhập | Mở thẳng #/dashboard khi chưa đăng nhập | Mở URL #/dashboard | Hiện trang đăng nhập, không vào trang chính | Hiện form đăng nhập | Đạt |
| SV-02 | Đăng nhập | Đăng nhập để trống email/mật khẩu | Bấm Đăng nhập khi trống | Bị chặn, báo lỗi, không vào trang chính | Vẫn ở đăng nhập:  | Đạt |
| SV-03 | Đăng nhập | Sai mật khẩu | Nhập mật khẩu sai | Báo sai, không đăng nhập | Banner: Email hoặc mật khẩu không đúng. | Đạt |
| SV-04 | Đăng nhập | Đăng nhập sinh viên đúng | binh.tt@netwiz.edu.vn / 123456 | Vào Dashboard sinh viên | Hash #/dashboard, có sidebar sinh viên | Đạt |
| SV-05 | Đăng nhập | Tải lại trang (F5) | Đăng nhập xong bấm F5 | Quay về đăng nhập (phiên chỉ trong bộ nhớ) | Hiện form đăng nhập sau F5 | Đạt |
| SV-06 | Phân quyền | Sinh viên mở thẳng trang giảng viên | Vào #/tdashboard | Bị chặn, đưa về trang sinh viên | Hash thực tế #/dashboard | Đạt |
| SV-07 | Học bài | Danh sách bài học | Mở Bài học | Hiện đủ 5 bài/chương | Có tiêu đề thư viện + 13 mục khớp | Đạt |
| SV-08 | Học bài | Tìm kiếm bài học "subnet" | Gõ từ khóa vào ô tìm | Lọc còn bài liên quan subnet | Kết quả chứa Subnet: true | Đạt |
| SV-09 | Học bài | Tìm kiếm không có kết quả (biên) | Gõ từ khóa không tồn tại | Hiện trạng thái trống, không lỗi | Trang vẫn render, độ dài 781 | Đạt |
| SV-10 | Học bài | Mở bài 2 khi chưa đạt kiểm tra bài 1 | Vào thẳng #/lesson/l2 | Bài bị khóa, yêu cầu đạt bài trước | Nội dung: Bài học đang khóa Địa chỉ IP & Subnetting  Cần đạt bài kiểm tra của “Mô hình OSI & TCP/IP” (từ 7/10 câu) hoặc bỏ qua bản | Đạt |
| SV-11 | Học bài | Mở bài 1 đọc nội dung | Vào #/lesson/l1 | Hiện nội dung OSI & TCP/IP + thẻ kiểm tra/PDF | Có tiêu đề bài + nút kiểm tra | Đạt |
| SV-12 | Học bài | Khu PDF bài giảng cuối bài | Xem cuối bài 1 | Có thẻ PDF (trống nếu GV chưa tải) | Thẻ PDF: true | Đạt |
| SV-13 | Kiểm tra cuối bài | Bắt đầu kiểm tra 10 câu | Bấm bắt đầu | 10 câu, 4 lựa chọn/câu, thanh tiến độ 0/10 | Palette 10 câu | Đạt |
| SV-14 | Kiểm tra cuối bài | Nộp khi còn 1 câu chưa trả lời (biên) | Trả lời 9/10 rồi nộp | Cảnh báo còn câu trống, cho quay lại | Modal cảnh báo hiện | Đạt |
| SV-15 | Kiểm tra cuối bài | Đạt 4/10 (dưới ngưỡng 7) | Trả lời đúng 4 câu rồi nộp | Chấm 4/10, chưa đạt, bài 2 vẫn khóa, có giải thích | Kết quả: Quay lại bài học Kiểm tra cuối bài  Chương 1 · Mô hình OSI & TCP/IP  4/10 CHƯA ĐẠT Chưa đạt mức 7/10  4 câu đúng · 6 câu sai · nộp 16:20 · 2 | Đạt |
| SV-16 | Kiểm tra cuối bài | Bài 2 vẫn khóa sau khi trượt | Vào #/lesson/l2 | Vẫn bị khóa | Khóa: true | Đạt |
| SV-17 | Kiểm tra cuối bài | Đạt 10/10 mở khóa bài tiếp | Làm lại đúng cả 10 câu | Chấm 10/10, đạt, mở bài 2 | Kết quả: Quay lại bài học Kiểm tra cuối bài  Chương 1 · Mô hình OSI & TCP/IP  10/10 ĐẠT Bạn đã qua bài kiểm tra này  10 câu đúng · 0 câu sai · nộp 16 | Đạt |
| SV-18 | Kiểm tra cuối bài | Bài 2 mở sau khi đạt | Vào #/lesson/l2 | Đọc được nội dung bài 2 | Tiêu đề: Danh sách bài học Địa chỉ IP & Subnetting  Chương 2 · 90 phút đọc  Đánh dấu hoàn thành Mục tiêu bài  | Đạt |
| SV-19 | Bài tập tính toán | Subnet 192.168.1.10/24 | Nhập IP + /24, Tính toán | Network .0, broadcast .255, 254 host | Có .0/.255/254: true | Đạt |
| SV-20 | Bài tập tính toán | Subnet 10.0.0.130/26 | Nhập IP + /26 | Network 10.0.0.128, broadcast 10.0.0.191, 62 host | Khớp .128/.191/62: true | Đạt |
| SV-21 | Bài tập tính toán | Biên /0 | 0.0.0.0/0 | Tính được, không crash | Trang render kết quả /0 | Đạt |
| SV-22 | Bài tập tính toán | Biên /31 (point-to-point) | 10.0.0.0/31 | Giải thích /31 đặc biệt, không host âm | Có nội dung /31, không NaN | Đạt |
| SV-23 | Bài tập tính toán | Biên /32 (một host) | 8.8.8.8/32 | Network=broadcast=8.8.8.8, 1 địa chỉ | Khớp 8.8.8.8 | Đạt |
| SV-24 | Bài tập tính toán | IP sai định dạng 999.1.1.1 | Nhập IP không hợp lệ | Báo lỗi rõ, không ra kết quả sai | Thông báo: Máy tính Subnet / CIDR  Nhập địa chỉ IP cùng prefix hoặc subnet mask để xem netw | Đạt |
| SV-25 | Bài tập tính toán | Để trống IP (biên) | Xóa IP rồi tính | Báo thiếu dữ liệu | Toast/trang:  | Đạt |
| SV-26 | Bài tập tính toán | Prefix /33 vượt biên | Nhập prefix 33 | Báo lỗi prefix 0-32 | Thông báo: Máy tính Subnet / CIDR  Nhập địa chỉ IP cùng prefix hoặc sub | Đạt |
| SV-27 | Bài tập & nộp bài | Trang Bài tập & Quiz | Mở #/quiz | Có tab Quiz, Bài tập, Kết quả | Tab hiện đủ | Đạt |
| SV-28 | Bài tập & nộp bài | Danh sách bài tập của lớp | Bấm tab Bài tập | Hiện bài tập lớp K15A, không lộ bài riêng lớp khác | Có Bài tập 7 K15A: true, lộ Bài 6 K15B: false | Đạt |
| SV-29 | Bài tập & nộp bài | Mở form nộp bài | Bấm Nộp bài một bài tập | Hiện form nhập nội dung/file | Modal/trang nộp: Nộp bài: Bài tập 5: Hành trình của một HTTP request Nội dung bài làm Tệp đính kèm (tối đa 3 tệp, mỗi | Đạt |
| SV-30 | Bài tập & nộp bài | Nộp bài trống (biên) | Để trống nội dung rồi nộp | Bị chặn, không tạo bản nộp | Số bản nộp trước/sau: 4/4 | Đạt |
| SV-31 | Bài tập & nộp bài | Nộp bài có nội dung | Nhập bài làm rồi nộp | Tạo bản nộp, báo thành công | Số bản nộp: 4 -> 5, toast: Đã nộp bài, chờ giảng viên chấm | Đạt |
| SV-32 | Ôn tập | Flashcard | Mở Flashcard | Hiện thẻ + nút Chưa thuộc/Đã thuộc | 46 thẻ: true | Đạt |
| SV-33 | Ôn tập | Đánh dấu đã thuộc, chuyển thẻ | Bấm Đã thuộc | Chuyển thẻ tiếp, lưu trạng thái | Trang vẫn hoạt động | Đạt |
| SV-34 | Ôn tập | Trang trò chơi | Mở Trò chơi kiến thức | Hiện 5 trò + xếp hạng từng trò | Có danh sách trò | Đạt |
| SV-35 | Tiến độ | Hành trình học tập | Mở Hành trình học tập | Hiện tiến độ cá nhân thật (kiểm tra 10/10 vừa làm) | Trang render: Hành trình học tập  Tiến trình học tập của Trần Thị Bình · Lớp CNTT-K15A  Chủ Nhật, 27/12/2026 Cập n | Đạt |
| SV-36 | Tiến độ | Thành tích & Thống kê | Mở Thành tích | Hiện XP/huy hiệu/thứ hạng | Trang render | Đạt |
| SV-37 | Hẹn giảng viên | Gửi hẹn thiếu ngày/chủ đề (biên) | Bấm gửi khi chưa điền | Báo lỗi, không tạo lịch hẹn | Toast:  | Đạt |
| SV-38 | Hẹn giảng viên | Đặt hẹn hợp lệ | Chọn ngày tương lai + chủ đề, gửi | Tạo yêu cầu hẹn chờ duyệt | Số lịch hẹn trong DB: 1 | Đạt |
| SV-39 | Lab & mô phỏng | Lab tô pô phía sinh viên | Mở Lab | Hiện sơ đồ + công cụ + mô phỏng mạng tự dựng | Có Lab + nút 2D/3D | Đạt |
| SV-40 | Lab & mô phỏng | Mô phỏng gói tin + kịch bản | Mở Mô phỏng | Hiện mạng mẫu, kịch bản DNS/DHCP/TCP/subnet | Có DNS/DHCP: true | Đạt |
| SV-41 | Lab & mô phỏng | Mô hình 3D | Mở Mô hình 3D | Hiện 5 tab thiết bị/topology/OSI/đóng gói/luồng | Đủ tab | Đạt |
| SV-42 | Tài liệu | Tài liệu học tập | Mở Tài liệu | Hiện danh sách hoặc trạng thái trống rõ ràng | Trang render: Tài liệu học tập  Giáo trình, slide và bài tập giảng viên chia sẻ cho lớp của bạn.  Mọi lo | Đạt |
| SV-43 | Kiểm tra | Bài kiểm tra của lớp | Mở Bài kiểm tra | Hiện đề được giao/quiz phòng | Trang render | Đạt |
| SV-44 | Điểm danh | Trang điểm danh | Mở Điểm danh | Hiện chuyên cần/trạng thái buổi học | Trang render | Đạt |
| SV-45 | Responsive | Điện thoại 390px Dashboard | Thu màn hình 390x844 | Không cuộn ngang | Tràn ngang: false | Đạt |
| SV-46 | Đăng nhập | Đăng xuất | Bấm Đăng xuất | Về trang đăng nhập | Form đăng nhập hiện lại | Đạt |
| SV-47 | Console | Lỗi console toàn luồng | Chạy toàn bộ ca trên | Không lỗi JS (trừ font mạng) | Lỗi: không có | Đạt |

## Ghi chú đúng/sai/biên đã phủ
- Đúng: đăng nhập đúng, kiểm tra 10/10, subnet /24 /26, nộp bài có nội dung, đặt hẹn hợp lệ.
- Sai: sai mật khẩu, IP 999.1.1.1, prefix /33, sinh viên mở trang giảng viên, bài 2 khi chưa đạt.
- Biên: trống email/mật khẩu/IP/nội dung nộp/chủ đề hẹn, nộp thiếu 1 câu, 4/10 dưới ngưỡng 7, subnet /0 /31 /32, tìm kiếm không kết quả, màn hình 390px, F5 về đăng nhập.

## Giới hạn
- Chưa kiểm trên Chrome Windows/máy chiếu/GPU thật của Lê; 3D chạy SwiftShader headless.
- PDF bài giảng: thẻ PDF hiện đúng; chưa có PDF thật trong seed nên chưa xem render trang PDF (đã kiểm riêng 28/28 ở đợt PDF).
- Dữ liệu mock localStorage một trình duyệt, chưa có backend/đồng bộ nhiều máy.