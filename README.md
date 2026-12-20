# NetWiz — Học Mạng máy tính

NetWiz là ứng dụng web học tập về mạng máy tính. Người học có thể xem bài giảng, luyện quiz, làm bài tập và thực hành với mô hình topology cùng mô phỏng gói tin.

> Đây là bản demo chạy phía trình duyệt, không phải hệ thống production và không có backend.

## Tính năng

- **Sinh viên:** bài học, bài tập và quiz, flashcard, điểm danh, tài liệu, lịch học và theo dõi tiến độ.
- **Giảng viên:** quản lý lớp, bài giảng, bài tập, câu hỏi, bài nộp, điểm danh, lịch và tài liệu.
- **Quản trị viên:** quản lý người dùng/lớp và xem thống kê hệ thống.
- **Thực hành mạng:** công cụ subnet, lab vẽ topology 2D/3D, mô hình thiết bị/topology 3D và mô phỏng luồng gói tin.
- **Tài liệu:** tải tài liệu lên kho cục bộ của trình duyệt; PDF được mở bằng trình đọc tích hợp của trình duyệt.

Các mô hình và gói tin 3D mang tính minh họa học tập. Lab không gửi ping ICMP thật và mô phỏng gói tin không capture lưu lượng mạng thật.

## Chạy ứng dụng trên Windows

Yêu cầu: trình duyệt hiện đại và Python 3. Không cần cài npm packages hoặc build project.

**Cách nhanh:** mở [Start-NetWiz-Windows.bat](<netwiz/NetWiz-3D-Upgrade-FINAL (1)/netwiz/Start-NetWiz-Windows.bat>). Script khởi động máy chủ tĩnh tại cổng `8080` nếu tìm thấy `py` hoặc `python`.

**Cách thủ công:** mở PowerShell tại thư mục repository, sau đó chạy:

```powershell
Set-Location 'netwiz\NetWiz-3D-Upgrade-FINAL (1)\netwiz'
py -3 -m http.server 8080
```

Nếu lệnh `py` không có trên máy, thử:

```powershell
python -m http.server 8080
```

Mở [http://localhost:8080](http://localhost:8080). Dừng máy chủ bằng `Ctrl+C`. Có thể dùng VS Code Live Server thay thế. Nên dùng máy chủ tĩnh thay vì `file://` để việc lưu tệp và đọc PDF ổn định hơn.

## Tài khoản demo

Màn hình đăng nhập liệt kê các tài khoản demo theo vai trò và hướng dẫn đăng nhập. Có thể đăng ký tài khoản sinh viên mới ngay trên màn hình này.

## Lưu trữ và bảo mật

- Dữ liệu mock và phiên đăng nhập được lưu trong LocalStorage/SessionStorage của trình duyệt.
- Nội dung tệp tài liệu được lưu trong IndexedDB của cùng profile trình duyệt; dữ liệu không tự đồng bộ giữa máy hoặc trình duyệt.
- Phân quyền được kiểm tra ở phía giao diện. Không dùng mật khẩu hoặc dữ liệu cá nhân thật; không triển khai bản demo này như ứng dụng production.

## Cấu trúc repository

```text
.
├── docs/
│   └── docs/
│       └── member1-implementation.md
└── netwiz/
    └── NetWiz-3D-Upgrade-FINAL (1)/
        └── netwiz/
            ├── index.html
            ├── css/style.css
            ├── js/
            │   ├── script.js
            │   ├── classwork.js
            │   ├── attendance.js
            │   ├── exams.js
            │   ├── materials.js
            │   ├── notify.js
            │   └── vendor/
            └── Start-NetWiz-Windows.bat
```

Các module JavaScript được nạp từ `index.html`; giữ nguyên cấu trúc thư mục để các đường dẫn tài nguyên hoạt động.

## Tài liệu

- [Hướng dẫn và ghi chú phiên bản ứng dụng](<netwiz/NetWiz-3D-Upgrade-FINAL (1)/netwiz/README.md>)
- [Báo cáo triển khai Member 1](docs/docs/member1-implementation.md)
- Các báo cáo giai đoạn nằm trong thư mục ứng dụng `netwiz/NetWiz-3D-Upgrade-FINAL (1)/netwiz/`.
