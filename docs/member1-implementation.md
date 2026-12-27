# NetWiz — Báo cáo triển khai Member 1

## 1. Tổng quan nhiệm vụ

Phạm vi Member 1 được rà soát trong báo cáo này là lớp dữ liệu mock chạy trong trình duyệt, khởi tạo và di trú dữ liệu, đăng nhập/đăng ký/đăng xuất, quản lý phiên, và định tuyến theo vai trò Student/Teacher/Admin. Ứng dụng là bản demo tĩnh, không có API server.

Không phát hiện lỗi runtime cụ thể cần sửa trong phạm vi trên; vì vậy lần cập nhật này chỉ bổ sung báo cáo, không thay đổi hành vi ứng dụng.

## 2. File liên quan đến phạm vi Member 1

| File | Vai trò thực tế |
|---|---|
| `netwiz/NetWiz-3D-Upgrade-FINAL (1)/netwiz/index.html` | Khung ứng dụng, form đăng nhập, tài khoản demo, nút đăng ký và đăng xuất; nạp các script của ứng dụng. |
| `netwiz/NetWiz-3D-Upgrade-FINAL (1)/netwiz/js/script.js` | Lõi `mockApi`, dữ liệu mẫu, LocalStorage, chuẩn hóa/di trú dữ liệu, phiên đăng nhập, xác thực demo, route registry và kiểm tra quyền truy cập route. |
| `netwiz/NetWiz-3D-Upgrade-FINAL (1)/netwiz/js/auth3d.js` | Hiệu ứng đồ họa 3D trên màn hình đăng nhập; không thực hiện xác thực hay lưu phiên. |
| `netwiz/NetWiz-3D-Upgrade-FINAL (1)/netwiz/js/classwork.js`, `attendance.js`, `exams.js`, `exams-ui.js`, `materials.js`, `notify.js`, `viz3d-core.js`, `lab3d.js`, `sim3d.js` | Các module tính năng đăng ký route theo vai trò và tích hợp với lõi dữ liệu. Đây là các điểm tích hợp; báo cáo này không nhận các chức năng riêng của những module này là công việc Member 1. Trong lần rà soát sau, `lab3d.js` được sửa lỗi truyền thiếu host container khi khởi tạo tương tác 3D. |
| `docs/docs/member1-implementation.md` | Báo cáo được thêm trong lần cập nhật này. |

Lịch sử Git hiện có gộp gói website vào commit `c7fdecb` thay vì tách commit theo module/thành viên. Vì vậy, bảng trên mô tả phạm vi code liên quan có thể kiểm chứng, không khẳng định quyền tác giả riêng cho từng module ngoài bằng chứng lịch sử.

## 3. Mock API và dữ liệu

- `mockApi` trong `script.js` cung cấp `list`, `get`, `create`, `update`, `remove`, `reset` và độ trễ giả lập; dữ liệu chính được lưu tại khóa `netwiz_db_v1` trong LocalStorage.
- `seedData()` khởi tạo tài khoản demo thuộc ba vai trò cùng lớp học, bài học, bài tập, câu hỏi, bài nộp, tiến độ và dữ liệu lab.
- `initDb()` khởi tạo dữ liệu, cập nhật nội dung bài học và bổ sung trường cho dữ liệu cũ. `normalizeDbShape()` đảm bảo các collection cốt lõi có dạng mảng; khi JSON hỏng, ứng dụng cố gắng lưu bản sao ở khóa hậu tố `_corrupt` trước khi khôi phục dữ liệu mẫu.
- Lỗi hết dung lượng khi ghi qua `_save()` được chuyển thành thông báo rõ ràng. IndexedDB được một số module khác dùng cho tệp tài liệu; đó không phải API server hoặc đồng bộ đa thiết bị.

## 4. Authentication và quản lý phiên

- Đăng nhập kiểm tra email không phân biệt hoa/thường, mật khẩu và trạng thái tài khoản; tài khoản bị khóa không được đăng nhập.
- Đăng ký tạo tài khoản Student đang hoạt động, kiểm tra định dạng email, độ dài mật khẩu, xác nhận mật khẩu và email trùng.
- Tùy chọn ghi nhớ dùng LocalStorage; phiên chỉ trong tab dùng SessionStorage. Đăng xuất xóa phiên ở cả hai nơi.
- Khi đọc phiên, ứng dụng đối chiếu ID với tài khoản hiện tại, từ chối tài khoản bị xóa/khóa hoặc role không hợp lệ, đồng thời làm mới tên/email/role từ dữ liệu tài khoản.
- “Chuyển vai trò nhanh” và tài khoản demo là tiện ích trình diễn, không phải cơ chế phân quyền an toàn.

## 5. Role-based Navigation

Mỗi route khai báo danh sách role được phép. Sidebar chỉ hiển thị route của role hiện tại; `render()` kiểm tra route hash trước khi render và chuyển người dùng không đủ quyền về trang chủ tương ứng. Các module tính năng bổ sung route qua cùng `ROUTES` và dùng chung `mockApi`.

Đây là kiểm soát ở phía trình duyệt. Nó không thay thế xác thực/phân quyền tại server.

## 6. Kiểm thử và kiểm tra

- Mở ứng dụng tĩnh trong trình duyệt, đăng nhập bằng tài khoản demo Admin và đăng xuất: **đạt**.
- Đăng ký tài khoản Student mới và đăng nhập tự động: **đạt**; dữ liệu thử nghiệm trong trình duyệt được khôi phục sau kiểm tra.
- Nhập mật khẩu sai: thông báo lỗi xuất hiện và không đăng nhập. Skeleton loading xuất hiện trong lúc tải bài học rồi biến mất sau khi render: **đạt**.
- Kiểm tra Student, Teacher, Admin: lần lượt vào dashboard đúng vai trò, mỗi vai trò nhận menu khác nhau; truy cập trực tiếp route quản lý người dùng chuyển Student về dashboard và Teacher về dashboard lớp; Admin được phép: **đạt**.
- Trong các luồng smoke test trên không ghi nhận lỗi JavaScript ở trang.
- Duyệt **42 route** được hiển thị trong sidebar theo ba role: không gặp lỗi render hoặc chuyển hướng ngoài dự kiến.
- Kiểm tra Lab 3D phát hiện `lab3dBindSceneEvents()` dùng `host` ngoài phạm vi khai báo. Đã truyền host từ `lab3dSetupScene()`; sau sửa, chế độ 3D tạo canvas và không phát sinh warning/error trong console.
- Mô hình 3D và mô phỏng gói tin mỗi trang khởi tạo canvas; tại viewport 375 px không ghi nhận tràn ngang.
- Trang tài liệu Sinh viên hiển thị empty state khi không có tài liệu.
- Tải một PDF fixture tạm thời lên IndexedDB và mở modal PDF: **đạt**; bản ghi và blob thử nghiệm được dọn sau kiểm tra.
- Kiểm tra các đường dẫn CSS/JS cục bộ trong `index.html`: **17/17 tồn tại**.
- `node --check` và bộ test E2E tự động không chạy được trong môi trường này: Node.js không có trong PATH và checkout không chứa các bộ test đó. Vì vậy không tuyên bố đã chạy hoặc đạt các kiểm thử này.

## 7. Hạn chế còn lại

- Mật khẩu và dữ liệu phiên là dữ liệu demo phía trình duyệt; không được dùng thông tin thật hoặc triển khai như hệ thống production.
- LocalStorage/SessionStorage/IndexedDB phụ thuộc profile trình duyệt, không có đồng bộ đa thiết bị, xác thực server, hoặc enforcement quyền truy cập server.
- PDF được smoke test bằng fixture; chưa kiểm tra rendering/điều hướng của trình đọc native trên các trình duyệt và tệp người dùng khác nhau.
- Script khởi động Windows chưa chạy được trong môi trường này vì không có `py` hoặc `python`; ứng dụng được kiểm tra trực tiếp bằng URL `file://`.
- Có **393 thuộc tính inline `style`** trong first-party HTML/JavaScript hiện có. Yêu cầu loại bỏ inline CSS chưa hoàn thành; không chuyển hàng loạt style trong các module tính năng khác vì thay đổi rộng có thể làm lệch giao diện đang hoạt động.
- Cần chạy cú pháp JavaScript và các luồng E2E đầy đủ trong môi trường có Node.js/test harness; smoke test trình duyệt không thay thế chúng.
- Cần review PR và xác nhận LMS trước khi đánh dấu hoàn tất. Không đánh dấu “Done” chỉ dựa trên báo cáo này.

## 8. Git workflow

- Branch: [`feature/member1-ui`](https://github.com/lytrongdan2007-blip/cse122-netwiz-threekingsweb/tree/feature/member1-ui), tracking `origin/feature/member1-ui`.
- Base dự kiến cho PR: `dev`.
- Commit lịch sử hiện có bao gồm các message không theo Conventional Commits (`delete`); không sửa/rebase lịch sử. Lần cập nhật báo cáo dùng message `docs: add member 1 implementation report`.
- Pull Request chưa được tạo. Tiêu đề đang chuẩn bị: `feat: improve NetWiz UI and learning experience`.
- PR body cần nêu lỗi khởi tạo Lab 3D đã sửa, liệt kê toàn bộ file thực sự đổi so với `dev`, kết quả kiểm thử ở Mục 6 và các giới hạn tại Mục 7. Branch so với `dev` hiện còn bao gồm cả gói website NetWiz; cần người review xác nhận phạm vi branch trước khi merge.
- Trước khi cập nhật, worktree có thay đổi sẵn ở `README.md` và file không theo dõi `how --stat --oneline 0d8aa22`; không đưa các mục này vào commit báo cáo.