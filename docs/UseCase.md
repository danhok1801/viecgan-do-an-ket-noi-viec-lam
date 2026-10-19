# TÀI LIỆU BIỂU ĐỒ TRƯỜNG HỢP SỬ DỤNG (USE CASE SPECIFICATION)
## Dự án: Nền Tảng Kết Nối Việc Làm Ngắn Hạn "ViệcGần"

---

## 1. DANH SÁCH TÁC NHÂN (ACTORS)

| Tác nhân (Actor) | Phân loại | Mô tả vai trò |
| :--- | :--- | :--- |
| **Khách truy cập (Guest)** | Người dùng chưa đăng nhập | Khám phá hệ thống, tìm kiếm việc làm, xem thông tin giới thiệu và quy trình an toàn. |
| **Người lao động (Worker)** | Người dùng đã đăng nhập | Tìm kiếm ca làm gần, nộp đơn ứng tuyển, theo dõi trạng thái ca, đánh giá nhà tuyển dụng và cập nhật hồ sơ định danh CCCD. |
| **Nhà tuyển dụng (Employer)** | Người dùng đã đăng nhập | Đăng việc làm theo ca, quản lý tin đăng, duyệt/từ chối ứng viên, xác nhận hoàn thành ca làm và cập nhật hồ sơ cơ sở kinh doanh. |
| **Quản trị viên (Admin)** | Người dùng nội bộ có thẩm quyền | Giám sát nền tảng, xét duyệt xác thực CCCD, kiểm duyệt/ẩn tin vi phạm và xử lý báo cáo khiếu nại. |

---

## 2. BIỂU ĐỒ USE CASE TỔNG QUAN (USE CASE DIAGRAM)

```mermaid
flowchart LR
    subgraph Hệ Thống ViệcGần
        UC01["UC-01: Đăng ký / Đăng nhập / Đổi mật khẩu"]
        UC02["UC-02: Tìm kiếm & Lọc việc làm theo ca"]
        UC03["UC-03: Xem chi tiết việc làm & Đánh giá NTD"]
        UC04["UC-04: Nộp đơn ứng tuyển"]
        UC05["UC-05: Quản lý & Hủy đơn ứng tuyển"]
        UC06["UC-06: Đánh giá cơ sở sau khi làm xong"]
        UC07["UC-07: Gửi yêu cầu xác thực CCCD"]
        UC08["UC-08: Đăng tin tuyển dụng mới"]
        UC09["UC-09: Xem & Sàng lọc hồ sơ ứng viên"]
        UC10["UC-10: Nhận / Từ chối ứng viên"]
        UC11["UC-11: Xác nhận hoàn tất ca làm"]
        UC12["UC-12: Quản trị & Phê duyệt CCCD"]
        UC13["UC-13: Kiểm duyệt tin đăng vi phạm"]
        UC14["UC-14: Xử lý báo cáo & Khiếu nại"]
    end

    Guest["Khách truy cập"] --> UC01
    Guest --> UC02
    Guest --> UC03

    Worker["Người lao động"] --> UC01
    Worker --> UC02
    Worker --> UC03
    Worker --> UC04
    Worker --> UC05
    Worker --> UC06
    Worker --> UC07

    Employer["Nhà tuyển dụng"] --> UC01
    Employer --> UC08
    Employer --> UC09
    Employer --> UC10
    Employer --> UC11

    Admin["Quản trị viên"] --> UC01
    Admin --> UC12
    Admin --> UC13
    Admin --> UC14
```

---

## 3. ĐẶC TẢ CHI TIẾT CÁC USE CASE QUAN TRỌNG

### UC-04: Nộp đơn ứng tuyển (Apply Job)
- **Actor:** Người lao động (Worker).
- **Tiền điều kiện (Pre-conditions):**
  - Người dùng đã đăng nhập tài khoản có quyền `worker`.
  - Công việc có trạng thái `open`.
  - Người lao động chưa từng nộp đơn cho công việc này trước đó.
- **Luồng sự kiện chính (Main Flow):**
  1. Người lao động xem chi tiết thẻ công việc hoặc popup thông tin việc làm.
  2. Người lao động bấm nút **"Ứng tuyển ngay"**.
  3. Hệ thống kiểm tra điều kiện hợp lệ và ghi nhận bản ghi vào bảng `applications` với trạng thái `pending`.
  4. Hệ thống tự động tạo một thông báo gửi tới Nhà tuyển dụng tương ứng.
  5. Giao diện cập nhật nút thành **"Đã ứng tuyển"** và hiển thị thông báo thành công.
- **Luồng ngoại lệ (Alternative / Exception Flows):**
  - *Chưa đăng nhập:* Hệ thống mở modal Đăng nhập và nhắc nhở người dùng.
  - *Tài khoản là Employer/Admin:* Hệ thống cảnh báo không thể nộp đơn bằng tài khoản quản lý.
  - *Đã ứng tuyển trước đó:* Hệ thống chặn nộp trùng và thông báo đã có đơn.

---

### UC-10: Nhận / Từ chối ứng viên (Accept / Reject Candidate)
- **Actor:** Nhà tuyển dụng (Employer).
- **Tiền điều kiện:** Công việc do chính Nhà tuyển dụng này tạo ra và có ứng viên nộp đơn ở trạng thái `pending`.
- **Luồng sự kiện chính:**
  1. Nhà tuyển dụng vào tab "Quản lý tuyển dụng".
  2. Chọn công việc cần xem danh sách ứng viên.
  3. Bấm xem hồ sơ ứng viên (Kỹ năng, kinh nghiệm, điểm đánh giá).
  4. Bấm **"Nhận ứng viên"** (Accept) hoặc **"Từ chối"** (Reject).
  5. Hệ thống cập nhật trạng thái đơn ứng tuyển thành `accepted` hoặc `rejected`.
  6. Nếu số lượng ứng viên được nhận đạt đủ số chỉ tiêu `slots` của công việc, hệ thống tự động cập nhật trạng thái tin tuyển dụng sang `filled` (Đã đủ người).
  7. Hệ thống tạo thông báo gửi tới người lao động để họ chủ động thời gian đến làm.

---

### UC-06: Đánh giá cơ sở sau khi làm xong (Review Employer)
- **Actor:** Người lao động (Worker).
- **Tiền điều kiện:** Đơn ứng tuyển của người lao động thuộc công việc đó đã được chuyển sang trạng thái `completed`.
- **Luồng sự kiện chính:**
  1. Người lao động vào mục "Công việc của tôi".
  2. Tại công việc có trạng thái `Hoàn thành`, bấm nút **"Đánh giá"**.
  3. Nhập số sao (1 đến 5 sao) và viết nhận xét khách quan.
  4. Bấm **"Gửi đánh giá"**.
  5. Hệ thống lưu bản ghi vào bảng `reviews` và tự động cập nhật lại điểm số trung bình `rating` của Nhà tuyển dụng.
