# ĐỒ ÁN TỐT NGHIỆP: NỀN TẢNG KẾT NỐI VIỆC LÀM NGẮN HẠN "VIỆCGẦN"

> **Dự án tốt nghiệp Chuyên ngành Công nghệ Thông tin / Kỹ thuật Phần mềm**  
> **Tên đề tài:** Thiết kế & Xây dựng Hệ thống Kết nối Việc làm Ngắn hạn theo Ca tại Hà Nội  
> **Kiến trúc:** Client-Server kiến trúc đa tầng (Multi-tier Architecture) với React (Vite) + Node.js (Express MVC) + PostgreSQL.

---

## 1. GIỚI THIỆU TỔNG QUAN

**ViệcGần** là nền tảng số giải quyết bài toán việc làm ngắn hạn (theo ca, theo ngày) cho sinh viên và người lao động tự do tại khu vực Hà Nội. Nền tảng kết nối trực tiếp cơ sở kinh doanh (quán cà phê, nhà hàng, đơn vị sự kiện, kho bãi) với người lao động xung quanh mà **không thông qua trung gian hay phát sinh phí môi giới ẩn**.

### Điểm nổi bật về trải nghiệm (UX/UI):
- **Tìm việc theo vị trí & bán kính:** Thuật toán lọc theo quận huyện và cự ly (3km - 25km).
- **Minh bạch thông tin:** Mức thù lao, khung giờ và địa điểm rõ ràng trước khi bấm ứng tuyển.
- **Quy trình 1 chạm:** Người lao động chỉ cần 1 thao tác để gửi hồ sơ; nhà tuyển dụng chỉ cần 1 thao tác để duyệt hoặc từ chối.
- **Cơ chế tín nhiệm & an toàn:** Định danh CCCD và hệ thống Đánh giá hai chiều sau khi kết thúc ca làm việc.

---

## 2. CẤU TRÚC THƯ MỤC CHUẨN ĐỒ ÁN

```text
DO_AN_KET_NOI_VIEC_LAM/
│
├── frontend/                     # Ứng dụng giao diện người dùng (React 18 + Vite)
│   ├── src/
│   │   ├── components/           # Các thành phần tái sử dụng (Navbar, Footer, Modals, Cards)
│   │   ├── pages/                # Các trang chính (Home, Jobs, About, Dashboards, Landings)
│   │   ├── services/             # Lớp giao tiếp API và hàm định dạng dữ liệu
│   │   ├── styles/               # Tệp định dạng CSS thuần tối ưu hóa
│   │   ├── App.jsx               # Component điều phối trạng thái và luồng dữ liệu chính
│   │   └── main.jsx              # Điểm khởi chạy của ứng dụng React
│   ├── index.html
│   ├── vite.config.js            # Cấu hình cổng cố định 5173
│   └── package.json
│
├── backend/                      # Máy chủ dịch vụ & Xử lý nghiệp vụ RESTful API (Express)
│   ├── src/
│   │   ├── config/               # Cấu hình kết nối PostgreSQL Pool
│   │   ├── controllers/          # Tầng xử lý logic nghiệp vụ (Auth, Job, App, Review, Admin)
│   │   ├── middleware/           # Tầng kiểm soát xác thực JWT và phân quyền RBAC
│   │   ├── routes/               # Bộ định tuyến API RESTful
│   │   ├── app.js                # Khởi tạo Express, CORS, Middleware và Landing Page API
│   │   └── server.js             # Khởi động máy chủ, kiểm tra kết nối Database
│   └── package.json
│
├── database/                     # Thiết kế và kịch bản cơ sở dữ liệu
│   ├── schema.sql                # Cấu trúc bảng, khóa ngoại, ràng buộc và chỉ mục
│   └── seed.sql                  # Dữ liệu mẫu thực tế tại Hà Nội (mật khẩu Bcrypt)
│
├── docs/                         # Hồ sơ tài liệu kỹ thuật đồ án
│   ├── BRD_SRS.md                # Tài liệu yêu cầu nghiệp vụ & đặc tả hệ thống
│   ├── UseCase.md                # Đặc tả trường hợp sử dụng & biểu đồ Use Case (Mermaid)
│   ├── ERD.md                    # Mô hình thực thể liên kết quan hệ & biểu đồ ER (Mermaid)
│   └── TestCases.md              # Ma trận 18 kịch bản kiểm thử chất lượng QA
│
├── screenshots/                  # Thư mục lưu ảnh chụp màn hình minh chứng chức năng
│   └── README.md
│
├── docker-compose.yml            # Khởi tạo nhanh PostgreSQL bằng Docker
├── .env.example                  # Mẫu biến môi trường
├── .gitignore                    # Bỏ qua node_modules và tệp cấu hình bí mật
└── README.md                     # Hướng dẫn cài đặt và vận hành hệ thống
```

---

## 3. TÀI KHOẢN TRẢI NGHIỆM HỆ THỐNG (DEMO ACCOUNTS)

Hệ thống đã chuẩn bị sẵn 3 tài khoản tương ứng với 3 vai trò:

| Vai trò | Email đăng nhập | Mật khẩu | Quyền hạn & Chức năng kiểm thử |
| :--- | :--- | :--- | :--- |
| **Người lao động (Worker)** | `worker@viecgan.local` | `123456` | Tìm việc, lọc cự ly, ứng tuyển, quản lý ca làm, đánh giá cơ sở, yêu cầu duyệt CCCD. |
| **Nhà tuyển dụng (Employer)** | `employer@viecgan.local` | `123456` | Đăng tin việc làm, xem hồ sơ ứng viên, nhận/từ chối, đóng tin, hoàn thành ca làm. |
| **Quản trị viên (Admin)** | `admin@viecgan.local` | `123456` | Duyệt xác thực CCCD, kiểm duyệt/ẩn tin vi phạm, giải quyết báo cáo & khiếu nại. |

---

## 4. HƯỚNG DẪN CÀI ĐẶT & CHẠY HỆ THỐNG

### Yêu cầu tiên quyết:
- **Node.js:** Phiên bản 18.x trở lên.
- **Docker Desktop** (hoặc PostgreSQL 14+ cài trực tiếp).

### Bước 1: Khởi động Cơ sở dữ liệu PostgreSQL
Tại thư mục gốc `DO_AN_KET_NOI_VIEC_LAM/`, chạy lệnh Docker:
```bash
docker-compose up -d
```
*Lưu ý:* Cơ sở dữ liệu sẽ tự động nạp cấu trúc từ `database/schema.sql` và dữ liệu mẫu từ `database/seed.sql`.

### Bước 2: Chạy Backend API (Port 4000)
Mở cửa sổ dòng lệnh thứ nhất:
```bash
cd backend
npm install
npm run dev
```
- Máy chủ API chạy tại: `http://localhost:4000/api`
- Trang kiểm tra trạng thái API trực quan tại: `http://localhost:4000/`

### Bước 3: Chạy Frontend (Port 5173)
Mở cửa sổ dòng lệnh thứ hai:
```bash
cd frontend
npm install
npm run dev
```
- Mở trình duyệt và truy cập: `http://localhost:5173/`

---

## 5. BẢNG TỔNG HỢP CÁC ENDPOINT RESTFUL API CHÍNH

### Xác thực & Người dùng (`/api/auth`, `/api/me`):
- `POST /api/auth/register`: Đăng ký tài khoản mới (hỗ trợ cả Worker và Employer).
- `POST /api/auth/login`: Đăng nhập hệ thống, cấp mã JWT.
- `GET /api/me`: Lấy thông tin tài khoản hiện tại kèm hồ sơ chi tiết.
- `PUT /api/me/profile`: Cập nhật thông tin kỹ năng hoặc hồ sơ kinh doanh.
- `POST /api/verification/request`: Gửi yêu cầu xác minh CCCD lên Quản trị viên.
- `GET /api/me/notifications`: Danh sách thông báo theo thời gian thực.

### Việc làm (`/api/jobs`):
- `GET /api/jobs`: Danh sách việc làm có hỗ trợ tìm kiếm toàn văn (`q`), quận huyện (`location`), loại việc (`type`), lương tối thiểu (`minPay`).
- `GET /api/jobs/:id`: Xem chi tiết công việc.
- `POST /api/jobs`: Đăng tin tuyển dụng mới (chỉ dành cho Employer).
- `PATCH /api/jobs/:id/status`: Đóng hoặc hủy tin tuyển dụng.
- `POST /api/jobs/:id/complete`: Xác nhận ca làm đã hoàn tất.

### Ứng tuyển & Tuyển dụng (`/api/applications`, `/api/employer`):
- `POST /api/applications`: Nộp đơn ứng tuyển cho một ca làm việc (chỉ dành cho Worker).
- `GET /api/me/applications`: Danh sách lịch sử ứng tuyển của người lao động.
- `PATCH /api/applications/:id/status`: Cập nhật trạng thái đơn (`cancelled`, `accepted`, `rejected`).
- `GET /api/employer/jobs`: Danh sách việc làm do chính cơ sở này đăng.
- `GET /api/employer/applications`: Danh sách các ứng viên nộp vào các tin của cơ sở.

### Đánh giá tín nhiệm (`/api/reviews`):
- `POST /api/reviews`: Gửi đánh giá sao và nhận xét sau khi kết thúc công việc.
- `GET /api/reviews/employer/:id`: Xem danh sách nhận xét công khai về một cơ sở kinh doanh.

### Quản trị hệ thống (`/api/admin`):
- `GET /api/admin/overview`: Thống kê số liệu toàn bộ nền tảng.
- `PATCH /api/admin/users/:id/verification`: Phê duyệt hoặc từ chối CCCD.
- `PATCH /api/admin/jobs/:id/moderation`: Ẩn hoặc mở lại tin tuyển dụng vi phạm.
- `PATCH /api/admin/reports/:id`: Xử lý phản ánh và khiếu nại của người dùng.

---

## 6. THÀNH VIÊN THỰC HIỆN ĐỀ TÀI

- **Sinh viên thực hiện:** Đặng Quang Đan & Nhóm nghiên cứu
- **Giảng viên hướng dẫn:** TS. Nguyễn Thị Lan
- **Bản quyền:** © 2026 Nền tảng ViệcGần. Được xây dựng phục vụ nghiên cứu và đánh giá đồ án tốt nghiệp.
