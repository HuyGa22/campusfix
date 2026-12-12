# CampusFix · Theo dõi sửa chữa trong trường học

Sinh viên và giảng viên gửi phiếu báo hỏng. Quản lý phân công kỹ thuật viên, còn người gửi quyết định sự cố đã được khắc phục hay cần kiểm tra lại.

![Màn hình quản lý hiển thị số phiếu theo trạng thái và danh sách yêu cầu gần đây](docs/demo.png)

## Phần tôi thực hiện

Tôi dùng Codex để bổ sung bước xác nhận sau sửa chữa và kiểm tra quyền của từng vai trò. Nếu lỗi vẫn còn, người gửi có thể mở lại chính phiếu cũ. Hệ thống lưu lý do, giữ kỹ thuật viên phụ trách và thông báo cho người liên quan. Xem [logic xử lý phiếu](backend/src/services/requestService.js).

## Chạy thử

Cần Node.js 22.13 trở lên có SQLite tích hợp. Từ thư mục gốc, chạy hai lệnh sau. Bước cài đặt tự cài các gói cho cả frontend và backend.

~~~sh
npm ci
npm start
~~~

Mở [CampusFix](http://localhost:5173). API dùng cổng 5000. Lần đầu chạy, ứng dụng tạo SQLite từ [lược đồ](database/schema.sql) và [dữ liệu mẫu](database/seed.sql).

1. Chọn tài khoản giảng viên mẫu, mở phiếu số 4 đang chờ xác nhận.
2. Yêu cầu kiểm tra lại và nhập lý do. Chuyển sang tài khoản kỹ thuật viên phụ trách để hoàn tất lần nữa.
3. Quay lại tài khoản giảng viên và xác nhận kết quả. Kiểm tra lịch sử trên cùng một phiếu.

## Kiểm thử

`npm test` chạy 8 bài kiểm thử backend về đăng nhập, phân quyền và vòng đời phiếu. Xem [các tình huống kiểm thử](tests/request.test.js).

**Công nghệ** · React, Vite, Express, SQLite. Chỉ chạy cục bộ với tài khoản mẫu. Khóa ký phiên phát triển được tạo lại khi khởi động API nếu chưa đặt JWT_SECRET.
