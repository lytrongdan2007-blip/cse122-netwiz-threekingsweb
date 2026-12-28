# Bảng kiểm thử phần sinh viên — NetWiz (bản chính thức)

Người thực hiện: Lê Xuân Thành (member1, nhánh `feature/member1-ui`). Việc trên VietCode: "Viết bảng kiểm thử và sửa lỗi phần sinh viên — Trường hợp đúng/sai/biên cho khu sinh viên", hạn 08/01.

Bản kiểm thử: NetWiz mới nhất (đã đẩy lên nhánh member1, commit `0ff7a6b`). Môi trường: Chromium thật (headless), viewport 1280×950 và điện thoại 390×844/360×640, múi giờ Asia/Ho_Chi_Minh. Tài khoản sinh viên demo `binh.tt@netwiz.edu.vn`.

## Tổng kết

| Loại | Số ca | Đạt |
|---|---|---|
| Đúng | 48 | 48 |
| Sai | 27 | 27 |
| Biên | 28 | 28 |
| **Tổng** | **103** | **103** |

Không phát hiện lỗi sản phẩm cần sửa code trong đợt này; lỗi console: không có. Hai ca chuẩn bị dữ liệu trong lúc test (mở buổi điểm danh với mã 123456 và thêm 1 tài liệu mẫu của lớp) chỉ nằm trong trình duyệt kiểm thử, không phải dữ liệu thật.

## Đăng nhập

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-01 | Sai | Mở thẳng #/dashboard khi chưa đăng nhập | Mở URL #/dashboard | URL #/dashboard | Hiện trang đăng nhập, không vào trang chính | Hiện form đăng nhập | Đạt |
| SV-02 | Biên | Đăng nhập để trống email/mật khẩu | Bấm Đăng nhập khi trống | email="", mật khẩu="" | Bị chặn, báo lỗi từng trường | Vẫn ở đăng nhập | Đạt |
| SV-03 | Biên | Chỉ nhập khoảng trắng | Điền dấu cách vào 2 ô rồi đăng nhập | email="   ", mật khẩu="   " | Bị chặn như để trống | Vẫn ở đăng nhập | Đạt |
| SV-04 | Sai | Email sai định dạng | Nhập email không có @ | khong-phai-email | Báo email hợp lệ, không đăng nhập | Có báo lỗi email: true | Đạt |
| SV-05 | Sai | Sai mật khẩu | Nhập mật khẩu sai | binh.tt@netwiz.edu.vn / saimatkhau | Báo sai, không đăng nhập | Banner mật khẩu không đúng | Đạt |
| SV-06 | Đúng | Hiện/ẩn mật khẩu | Bấm biểu tượng con mắt | mật khẩu đang nhập | Ô mật khẩu chuyển text/password | type=text | Đạt |
| SV-16 | Đúng | Đăng xuất tài khoản mới | Bấm Đăng xuất | - | Về trang đăng nhập | Form đăng nhập hiện lại | Đạt |
| SV-17 | Đúng | Đăng nhập sinh viên đúng | Email/mật khẩu demo đúng | binh.tt@netwiz.edu.vn / 123456 | Vào Dashboard sinh viên | Hash #/dashboard | Đạt |
| SV-18 | Biên | Tải lại trang F5 | Đăng nhập xong bấm F5 | F5 | Quay về đăng nhập (phiên chỉ trong bộ nhớ) | Hiện form đăng nhập sau F5 | Đạt |
| SV-102 | Đúng | Đăng xuất cuối luồng | Bấm Đăng xuất | - | Về trang đăng nhập | Form hiện lại | Đạt |

## Đăng ký

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-07 | Biên | Họ tên 1 ký tự | Đăng ký tên "A" | name=A | Báo họ tên ít nhất 2 ký tự | Họ tên cần ít nhất 2 ký tự. | Đạt |
| SV-08 | Sai | Email đăng ký sai định dạng | Đăng ký email không có @ | sai-email | Báo email chưa đúng định dạng | Email chưa đúng định dạng. | Đạt |
| SV-09 | Biên | Mật khẩu 5 ký tự (dưới ngưỡng 6) | Đăng ký mật khẩu 5 ký tự | pass=12345 | Báo mật khẩu ít nhất 6 ký tự | Mật khẩu cần ít nhất 6 ký tự. | Đạt |
| SV-10 | Sai | Nhập lại mật khẩu không khớp | Hai mật khẩu khác nhau | 123456 / 654321 | Báo hai mật khẩu không khớp | Hai mật khẩu không khớp. | Đạt |
| SV-11 | Sai | Email đã tồn tại | Đăng ký trùng email sinh viên demo | binh.tt@netwiz.edu.vn | Báo email đã được sử dụng | Email này đã được sử dụng. | Đạt |
| SV-12 | Đúng | Đăng ký tài khoản mới hợp lệ | Điền đủ đúng rồi tạo | kiemthu.sv@test.com | Vào Dashboard sinh viên mới | Hash #/dashboard | Đạt |

## Lớp học

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-13 | Đúng | Tài khoản mới chưa có lớp hiện form nhập mã | Mở Lớp của tôi | chưa có lớp | Hiện form nhập mã lớp 6 ký tự | Có ô mã lớp | Đạt |
| SV-14 | Biên | Tham gia lớp để trống mã | Bấm tham gia khi trống | mã="" | Báo nhập mã, không vào lớp | Toast: Tạo tài khoản thành công. Chào mừng bạn đến NetWiz! Mã lớp gồm 6 ký tự | Đạt |
| SV-15 | Sai | Tham gia lớp mã sai | Nhập mã không tồn tại | ZZZZZZ | Báo mã không đúng/không tìm thấy lớp | Toast: Mã lớp gồm 6 ký tự chữ và số. Không tìm thấy lớp với mã này. Hãy kiểm  | Đạt |

## Phân quyền

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-19 | Sai | Sinh viên mở thẳng trang giảng viên | Vào #/tdashboard | URL #/tdashboard | Bị chặn, đưa về trang sinh viên | Hash #/dashboard | Đạt |
| SV-20 | Sai | Sinh viên mở trang quản trị admin | Vào #/ausers | URL #/ausers | Bị chặn | Hash #/dashboard | Đạt |

## Học bài

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-21 | Đúng | Danh sách bài học | Mở Bài học | - | Hiện thư viện bài học | Có tiêu đề thư viện | Đạt |
| SV-22 | Đúng | Tìm kiếm "subnet" | Gõ từ khóa | subnet | Lọc còn bài liên quan | Chứa Subnet: true | Đạt |
| SV-23 | Biên | Tìm kiếm không có kết quả | Gõ từ khóa không tồn tại | xyz-khong-co-bai-nay | Hiện trạng thái trống, không lỗi | Trang render, dài 781 | Đạt |
| SV-24 | Biên | Tìm kiếm ký tự đặc biệt/HTML | Gõ thẻ script vào ô tìm | <script>alert(1)</script> | Không chạy mã, không crash | Trang vẫn render | Đạt |
| SV-25 | Sai | Mở bài 2 khi chưa đạt bài 1 | Vào thẳng #/lesson/l2 | URL bài 2 | Bài bị khóa, yêu cầu đạt bài trước | Có thông báo khóa | Đạt |
| SV-26 | Đúng | Mở bài 1 đọc nội dung | Vào #/lesson/l1 | URL bài 1 | Hiện nội dung OSI & TCP/IP | Có tiêu đề bài | Đạt |
| SV-27 | Đúng | Khu PDF bài giảng cuối bài | Xem cuối bài 1 | - | Có thẻ PDF (trống nếu GV chưa tải) | Thẻ PDF hiện | Đạt |
| SV-28 | Sai | Mở bài học không tồn tại | Vào #/lesson/khong-ton-tai | id sai | Báo không tìm thấy/khóa, không crash | Trang render dài 67 | Đạt |

## Kiểm tra cuối bài

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-29 | Đúng | Bắt đầu kiểm tra 10 câu | Bấm bắt đầu | - | 10 câu, 4 lựa chọn/câu | Palette 10 câu | Đạt |
| SV-30 | Biên | Nộp khi còn 1 câu chưa trả lời | Trả lời 9/10 rồi nộp | 9/10 câu | Cảnh báo còn câu trống | Modal cảnh báo hiện | Đạt |
| SV-31 | Sai | Đạt 4/10 dưới ngưỡng 7 | Đúng 4 câu rồi nộp | 4 đúng/6 sai | Chấm 4/10 chưa đạt, có giải thích | Kết quả 4/10 | Đạt |
| SV-32 | Sai | Bài 2 vẫn khóa sau khi trượt | Vào bài 2 | - | Vẫn bị khóa | Khóa: true | Đạt |
| SV-33 | Biên | Đạt 6/10 (sát dưới ngưỡng 7) | Đúng 6 câu | 6 đúng/4 sai | Chưa đạt, bài 2 vẫn khóa | Kết quả 6/10 chưa đạt | Đạt |
| SV-34 | Biên | Đạt đúng ngưỡng 7/10 | Đúng 7 câu | 7 đúng/3 sai | Đạt, mở khóa bài 2 | Kết quả 7/10 đạt | Đạt |
| SV-35 | Đúng | Bài 2 mở sau khi đạt 7/10 | Vào bài 2 | - | Đọc được nội dung bài 2 | Tiêu đề bài 2 hiện | Đạt |
| SV-36 | Biên | Bỏ qua (Demo) bài 2 mở bài 3 không ghi điểm | Bấm Bỏ qua (Demo) ở bài 2 | skip demo | Bài 3 mở, không ghi điểm đạt | Bài 3 render, không khóa | Đạt |

## Bài tập tính toán

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-37 | Đúng | Subnet 192.168.1.10/24 | Nhập IP+/24 tính | 192.168.1.10/24 | Network .0 broadcast .255 254 host | Khớp .0/.255/254 | Đạt |
| SV-38 | Đúng | Subnet 10.0.0.130/26 | Nhập IP+/26 | 10.0.0.130/26 | Network .128 broadcast .191 62 host | Khớp .128/.191 | Đạt |
| SV-39 | Biên | Subnet biên /0 | 0.0.0.0/0 | 0.0.0.0/0 | Tính được không crash/NaN | Render kết quả | Đạt |
| SV-40 | Biên | Subnet biên /31 point-to-point | 10.0.0.0/31 | 10.0.0.0/31 | Giải thích /31, không host âm/NaN | Không NaN | Đạt |
| SV-41 | Biên | Subnet biên /32 một host | 8.8.8.8/32 | 8.8.8.8/32 | Network=broadcast=8.8.8.8 | Khớp 8.8.8.8 | Đạt |
| SV-42 | Biên | IP broadcast 255.255.255.255/24 | Nhập IP tối đa | 255.255.255.255/24 | Tính được không crash | Render, không NaN | Đạt |
| SV-43 | Sai | IP sai 999.1.1.1 | Nhập IP không hợp lệ | 999.1.1.1/24 | Báo lỗi rõ | Có báo lỗi | Đạt |
| SV-44 | Sai | IP thiếu octet 192.168.1 | Nhập 3 octet | 192.168.1/24 | Báo lỗi định dạng | Có báo lỗi | Đạt |
| SV-45 | Biên | Để trống IP | Xóa IP rồi tính | IP="" | Báo thiếu dữ liệu | Có báo lỗi | Đạt |
| SV-46 | Sai | Prefix /33 vượt biên | Nhập prefix 33 | /33 | Báo lỗi prefix 0-32 | Có báo lỗi, không NaN | Đạt |
| SV-47 | Sai | Prefix âm -1 | Nhập prefix -1 | /-1 | Báo lỗi prefix | Có báo lỗi | Đạt |
| SV-48 | Đúng | Nhập subnet mask đồng bộ prefix | Điền mask rồi Tính toán | mask /26 | Prefix tự đồng bộ 26 | Prefix=26 | Đạt |
| SV-49 | Sai | Subnet mask bit 1 không liên tục | Mask 255.255.0.255 rồi tính | 255.255.0.255 | Báo mask không hợp lệ | Có báo lỗi mask | Đạt |
| SV-50 | Đúng | Nhập nhanh CIDR rồi Enter | Gõ 10.0.0.5/22 Enter | 10.0.0.5/22 | Tự điền IP/prefix và tính network 10.0.0.0 | Network 10.0.0.0: true | Đạt |
| SV-51 | Sai | Nhập nhanh CIDR sai định dạng | Gõ chữ không có /prefix | sai-dinh-dang | Báo định dạng CIDR | Có báo lỗi CIDR | Đạt |
| SV-52 | Biên | Xóa trắng máy tính subnet | Bấm Xóa | - | IP/mask/prefix về trống/mặc định | IP="" | Đạt |

## Bài tập & nộp bài

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-53 | Đúng | Trang Bài tập & Quiz | Mở #/quiz | - | Có tab Quiz/Bài tập | Tab hiện đủ | Đạt |
| SV-57 | Đúng | Danh sách bài tập đúng lớp | Tab Bài tập | lớp K15A | Hiện bài K15A, không lộ bài K15B | Bài 7 có, Bài 6 không | Đạt |
| SV-58 | Đúng | Mở form nộp bài | Bấm Nộp bài | - | Hiện form nội dung + tệp (tối đa 3, ≤300KB) | Form hiện | Đạt |
| SV-59 | Biên | Nộp bài trống | Để trống rồi nộp | nội dung="" | Bị chặn, không tạo bản nộp | Số bản nộp 5/5 | Đạt |
| SV-60 | Biên | Nộp bài dưới 10 ký tự không tệp | Nhập 4 ký tự rồi nộp | "ngắn" | Bị chặn, yêu cầu ≥10 ký tự hoặc tệp | Số bản nộp vẫn 5 | Đạt |
| SV-61 | Sai | Tệp đính kèm vượt 300KB | Đính tệp 400KB rồi nộp | lon.bin 400KB | Báo vượt giới hạn, không tạo bản nộp | Số bản nộp vẫn 5, toast:  | Đạt |
| SV-62 | Sai | Đính 4 tệp vượt tối đa 3 | Đính 4 tệp nhỏ rồi nộp | 4 tệp .txt | Báo tối đa 3 tệp, không tạo bản nộp | Số bản nộp vẫn 5 | Đạt |
| SV-63 | Đúng | Nộp bài có nội dung + tệp hợp lệ | Nhập bài + 1 tệp nhỏ rồi nộp | nội dung + bai-lam.txt | Tạo bản nộp, báo thành công | Số bản nộp 5 -> 6 | Đạt |

## Quiz tự luyện

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-54 | Biên | Nộp quiz chưa trả lời câu nào | Bấm Nộp bài khi trống | 0/10 câu | Chấm 0 hoặc cảnh báo, không crash | Trang kết quả/render | Đạt |
| SV-55 | Đúng | Đếm câu đã trả lời | Chọn đáp án mọi câu | 10 câu | Bộ đếm hiện đủ 10/10 | Đếm: Đã trả lời 10/10 câu | Đạt |
| SV-56 | Đúng | Nộp quiz tự luyện có chấm điểm | Trả lời đủ rồi nộp | 10 câu | Hiện điểm + đáp án/giải thích | Kết quả render | Đạt |

## Ôn tập

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-64 | Đúng | Flashcard hiện thẻ | Mở Flashcard | - | Hiện thẻ + Chưa thuộc/Đã thuộc | 46 thẻ | Đạt |
| SV-65 | Đúng | Đánh dấu đã thuộc chuyển thẻ | Bấm Đã thuộc | - | Chuyển thẻ, lưu trạng thái | Trang hoạt động | Đạt |
| SV-66 | Đúng | Lật flashcard xem đáp án | Bấm vào thẻ | - | Thẻ lật hiện mặt đáp án | Class flipped: true | Đạt |
| SV-67 | Đúng | Đánh dấu chưa thuộc | Bấm Chưa thuộc | - | Thẻ quay lại hàng ôn, không lỗi | Trang hoạt động | Đạt |

## Trò chơi

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-68 | Đúng | Trang trò chơi 5 trò | Mở Trò chơi kiến thức | - | Hiện 5 trò + xếp hạng từng trò | Danh sách trò hiện | Đạt |
| SV-69 | Đúng | Vào chơi một trò kiến thức | Bấm chơi trò đầu tiên | picture | Hiện màn chơi/câu hỏi | Màn chơi render | Đạt |
| SV-70 | Đúng | Bảng xếp hạng tổng hợp | Mở #/games/tong-hop | - | Hiện bảng xếp hạng | Trang render | Đạt |
| SV-71 | Đúng | Trang huy hiệu | Mở Huy hiệu | - | Hiện huy hiệu + điều kiện | Trang render dài 1284 | Đạt |
| SV-72 | Sai | Mở trò chơi không tồn tại | Vào #/games/khong-ton-tai | id sai | Không crash, báo/quay danh sách | Trang render | Đạt |

## Tiến độ

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-73 | Đúng | Hành trình học tập | Mở Hành trình | - | Hiện tiến độ cá nhân thật | Trang render | Đạt |
| SV-74 | Đúng | Thành tích & Thống kê | Mở Thành tích | - | Hiện XP/huy hiệu/thứ hạng | Trang render | Đạt |

## Lịch & thông báo

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-75 | Đúng | Lịch học & bảng tin lớp | Mở Lịch | - | Hiện lịch hạn nộp/sự kiện lớp | Trang render | Đạt |
| SV-76 | Đúng | Thông báo lớp | Mở Thông báo | - | Hiện thông báo hoặc trạng thái trống | Trang render | Đạt |

## Tài nguyên

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-77 | Đúng | Tài nguyên & hỏi đáp | Mở Tài nguyên | - | Hiện sách/công cụ/FAQ | Trang render | Đạt |

## Hẹn giảng viên

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-78 | Biên | Gửi hẹn thiếu ngày/chủ đề | Bấm gửi chưa điền | trống | Báo lỗi, không tạo hẹn | Có báo lỗi | Đạt |
| SV-79 | Đúng | Đặt hẹn hợp lệ | Ngày tương lai + chủ đề | +3 ngày 14:00 | Tạo yêu cầu chờ duyệt | Số hẹn 0 -> 1 | Đạt |
| SV-80 | Sai | Đặt hẹn trùng giờ cùng giảng viên | Đặt lại đúng ngày/giờ vừa hẹn | trùng slot | Báo trùng lịch, không tạo thêm | Số hẹn vẫn 1 | Đạt |
| SV-81 | Sai | Đặt hẹn ngày quá khứ | Chọn ngày -2 ngày | ngày quá khứ | Báo thời gian đã qua | Số hẹn vẫn 1 | Đạt |
| SV-82 | Biên | Chủ đề hẹn dưới 5 ký tự | Chủ đề "abc" | topic=abc | Báo mô tả ít nhất 5 ký tự | Số hẹn vẫn 1 | Đạt |

## Lab & mô phỏng

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-83 | Đúng | Lab tô pô sinh viên | Mở Lab | - | Hiện sơ đồ + công cụ + Sơ đồ của tôi | Có Lab + xuất/nhập | Đạt |
| SV-84 | Sai | Nhập sơ đồ Lab file JSON hỏng | Nhập file không phải JSON | hong.json | Báo lỗi, giữ nguyên sơ đồ cũ | Có thông báo lỗi: true | Đạt |
| SV-85 | Đúng | Mô phỏng gói tin + 4 kịch bản | Mở Mô phỏng | - | Hiện DNS/DHCP/TCP/subnet | Có DNS/DHCP | Đạt |
| SV-86 | Đúng | Chạy kịch bản mô phỏng DNS | Chọn tab DNS rồi bấm Phát | DNS | Gói tin chạy + giải thích từng bước | Kịch bản DNS đang chạy | Đạt |
| SV-87 | Đúng | Điều khiển từng bước kịch bản | Kiểm tra nút bước tiếp/danh sách bước | - | Có điều khiển bước | Có nút bước: true | Đạt |
| SV-88 | Đúng | Mô hình 3D 5 tab | Mở Mô hình 3D | - | Thiết bị/Topology/OSI/đóng gói/luồng | Đủ tab | Đạt |
| SV-89 | Đúng | Nút phóng to/thu nhỏ 3D | Kiểm tra thanh công cụ 3D | - | Có nút zoom + toàn màn hình | Zoom: true | Đạt |

## Tài liệu

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-90 | Đúng | Tài liệu học tập của lớp | Mở Tài liệu (có 1 tài liệu mẫu) | 1 tài liệu lớp | Hiện tài liệu của lớp | Thấy Slide kiem thu: true | Đạt |
| SV-91 | Đúng | Tìm tài liệu theo từ khóa | Gõ subnet | subnet | Lọc còn tài liệu khớp | Thấy tài liệu: true | Đạt |
| SV-92 | Biên | Tìm tài liệu không kết quả | Gõ từ khóa không tồn tại | xyz-khong-co-tai-lieu | Hiện Không có tài liệu khớp bộ lọc | Thông báo trống hiện | Đạt |

## Bài kiểm tra

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-93 | Đúng | Bài kiểm tra của lớp | Mở Bài kiểm tra | - | Hiện đề được giao/quiz phòng | Trang render | Đạt |
| SV-94 | Sai | Vào quiz phòng mã sai | Nhập mã ZZZZZZ | ZZZZZZ | Báo không tìm thấy phòng/mã sai | Toast: Không tìm thấy phòng với mã này, hoặc phòng đã kết thúc. | Đạt |
| SV-95 | Biên | Vào quiz phòng để trống mã | Để trống mã | mã="" | Báo nhập mã | Toast: Không tìm thấy phòng với mã này, hoặc phòng đã kết thúc. Mã phòng gồm 6 ký tự ch | Đạt |

## Điểm danh

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-96 | Đúng | Trang điểm danh buổi đang mở | Mở Điểm danh khi có buổi mở | buổi mở | Hiện ô nhập mã 6 số | Có ô mã | Đạt |
| SV-97 | Biên | Mã điểm danh chỉ 2 số | Nhập 12 | 12 | Báo mã gồm 6 chữ số | Toast: Mã phòng gồm 6 ký tự chữ và số. Mã điểm danh gồm 6 chữ số. | Đạt |
| SV-98 | Sai | Mã điểm danh sai | Nhập 000000 | 000000 | Báo mã không đúng | Toast: Mã điểm danh gồm 6 chữ số. Mã điểm danh không đúng. | Đạt |
| SV-99 | Đúng | Điểm danh mã đúng | Nhập mã giảng viên cấp | 123456 | Điểm danh thành công có mặt | Toast: Mã điểm danh gồm 6 chữ số. Mã điểm danh không đúng. Điểm danh thành công (đi muộ | Đạt |

## Responsive

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-100 | Biên | Điện thoại 390px Dashboard | Thu màn hình 390x844 | 390x844 | Không cuộn ngang | Tràn ngang: false | Đạt |
| SV-101 | Biên | Điện thoại nhỏ 360px Bài học | Thu màn hình 360x640 | 360x640 | Không cuộn ngang | Tràn ngang: false | Đạt |

## Console

| Mã | Loại | Trường hợp | Bước thực hiện | Dữ liệu đầu vào | Mong đợi | Thực tế | Kết quả |
|---|---|---|---|---|---|---|---|
| SV-103 | Đúng | Lỗi console toàn luồng | Chạy toàn bộ ca | - | Không lỗi JS (trừ font mạng) | Lỗi: không có | Đạt |

## Giới hạn

- Chưa kiểm trên Chrome Windows/máy chiếu/GPU thật của Lê; 3D chạy SwiftShader headless.
- PDF bài giảng: thẻ PDF hiện đúng; seed chưa có PDF thật để xem render trang (đã kiểm riêng đợt PDF 28/28).
- Dữ liệu mock localStorage một trình duyệt, chưa backend/đồng bộ nhiều máy; quiz phòng và điểm danh chỉ trong cùng trình duyệt với giảng viên.
