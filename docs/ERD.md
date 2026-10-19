# TÀI LIỆU THIẾT KẾ CƠ SỞ DỮ LIỆU QUAN HỆ (ERD SPECIFICATION)
## Dự án: Nền Tảng Kết Nối Việc Làm Ngắn Hạn "ViệcGần"

---

## 1. MÔ HÌNH THỰC THỂ LIÊN KẾT (ENTITY RELATIONSHIP DIAGRAM)

```mermaid
erDiagram
    USERS ||--o| WORKER_PROFILES : "extends (role = worker)"
    USERS ||--o| EMPLOYER_PROFILES : "extends (role = employer)"
    USERS ||--o{ JOBS : "posts (as employer)"
    USERS ||--o{ APPLICATIONS : "submits (as worker)"
    USERS ||--o{ NOTIFICATIONS : "receives"
    USERS ||--o{ REVIEWS : "writes / receives"
    USERS ||--o{ USER_REPORTS : "reports / reported"

    JOBS ||--o{ APPLICATIONS : "has"
    JOBS ||--o{ REVIEWS : "evaluated_in"

    USERS {
        int id PK
        varchar email UK
        varchar password_hash
        varchar role "worker | employer | admin"
        varchar full_name
        varchar phone
        varchar verification_status "not_submitted | pending | approved | rejected"
        boolean is_verified
        timestamptz created_at
    }

    WORKER_PROFILES {
        int user_id PK, FK
        text skills
        text experience
        varchar availability
        text address
        numeric rating
        int completed_jobs_count
    }

    EMPLOYER_PROFILES {
        int user_id PK, FK
        varchar business_name
        text address
        text description
        numeric rating
        int total_jobs_posted
    }

    JOBS {
        int id PK
        int employer_id FK
        varchar title
        varchar job_type
        numeric pay
        varchar shift
        varchar location
        numeric distance_km
        int slots
        boolean urgent
        varchar status "open | filled | cancelled | completed"
        timestamptz created_at
    }

    APPLICATIONS {
        int id PK
        int job_id FK
        int worker_id FK
        varchar status "pending | accepted | rejected | cancelled | completed | no_show"
        timestamptz created_at
    }

    REVIEWS {
        int id PK
        int job_id FK
        int reviewer_id FK
        int reviewee_id FK
        int rating "1 - 5"
        text comment
        timestamptz created_at
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        varchar title
        text body
        boolean is_read
        timestamptz created_at
    }

    USER_REPORTS {
        int id PK
        int reporter_id FK
        int target_user_id FK
        int job_id FK
        varchar category
        text description
        varchar status "open | reviewing | resolved | dismissed"
        timestamptz created_at
    }
```

---

## 2. CHI TIẾT CÁC BẢNG DỮ LIỆU & RÀNG BUỘC

### 2.1. Bảng `users` (Tài khoản người dùng)
- **Mục đích:** Lưu trữ thông tin đăng nhập và định danh cơ bản của mọi tài khoản.
- **Khóa chính:** `id` (UUIDv4 tự động sinh).
- **Ràng buộc duy nhất:** `email` UNIQUE, không phân biệt hoa thường.
- **Ràng buộc miền giá trị:**
  - `role` IN (`'worker'`, `'employer'`, `'admin'`).
  - `verification_status` IN (`'none'`, `'pending'`, `'approved'`, `'rejected'`).

### 2.2. Bảng `worker_profiles` & `employer_profiles`
- **Mục đích:** Tách biệt hồ sơ chuyên môn theo mô hình Sub-typing (Table Inheritance) để tối ưu dung lượng và tránh các cột giá trị NULL thừa thãi.
- **Khóa ngoại:** `user_id` liên kết `users(id)` ON DELETE CASCADE.
- `worker_profiles` lưu kỹ năng, số năm kinh nghiệm, lịch rảnh và tổng số ca hoàn thành.
- `employer_profiles` lưu tên thương hiệu/cơ sở, ngành kinh doanh, quận huyện và điểm sao trung bình.

### 2.3. Bảng `jobs` (Tin tuyển dụng việc làm theo ca)
- **Mục đích:** Chứa thông tin chi tiết về từng ca làm việc ngắn hạn.
- **Khóa ngoại:** `employer_id` liên kết `users(id)` ON DELETE CASCADE.
- **Ràng buộc:** `pay >= 0`, `slots >= 1`.
- **Trạng thái vòng đời tin:** `open` (Đang tuyển) -> `filled` (Đã nhận đủ ứng viên) -> `completed` (Đã hoàn thành ca) hoặc `cancelled` (Đã đóng/hủy).

### 2.4. Bảng `applications` (Đơn ứng tuyển)
- **Mục đích:** Quản lý mối quan hệ n-n giữa Người lao động và Công việc.
- **Ràng buộc nghiệp vụ quan trọng:**
  - `UNIQUE (job_id, worker_id)`: Một người lao động chỉ được nộp đơn một lần cho một công việc, ngăn chặn việc spam đơn ứng tuyển.
- **Trạng thái đơn:** `pending` (Chờ duyệt) -> `accepted` (Đã nhận) -> `completed` (Đã hoàn thành ca) / `rejected` (Từ chối) / `cancelled` (Người lao động chủ động hủy).

### 2.5. Bảng `reviews` (Đánh giá & Xếp hạng 2 chiều)
- **Mục đích:** Xây dựng hệ thống tín nhiệm minh bạch cho cả hai bên sau khi hoàn tất công việc.
- **Ràng buộc:** `rating` CHECK (`rating >= 1 AND rating <= 5`).
- Mỗi đánh giá gắn liền với một `job_id`, một `reviewer_id` và một `reviewee_id`.

---

## 3. CHIẾN LƯỢC ĐÁNH CHỈ MỤC HIỆU NĂNG (INDEXING STRATEGY)

Để đảm bảo hệ thống phản hồi nhanh dưới 50ms khi lượng bản ghi tăng trưởng lớn, các chỉ mục (B-Tree Indexes) được thiết lập tại:
1. `idx_jobs_status`: Tối ưu hóa truy vấn hiển thị việc làm đang mở (`WHERE status = 'open'`).
2. `idx_jobs_location_type`: Phục vụ bộ lọc kết hợp khu vực quận huyện và ngành nghề.
3. `idx_applications_user`: Tối ưu trang "Công việc của tôi" theo dõi lịch sử ứng tuyển của người lao động.
4. `idx_applications_job`: Tối ưu bảng ứng viên trong trang quản trị tuyển dụng của chủ cơ sở.
5. `idx_notifications_user_read`: Tối ưu truy vấn đếm thông báo chưa đọc (`WHERE user_id = ? AND is_read = false`).
