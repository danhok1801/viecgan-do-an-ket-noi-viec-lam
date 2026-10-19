# TÀI LIỆU YÊU CẦU NGHIỆP VỤ & ĐẶC TẢ HỆ THỐNG (BRD & SRS)
## Nền Tảng Kết Nối Việc Làm Ngắn Hạn & Theo Ca "ViệcGần"

---

## 1. TỔNG QUAN DỰ ÁN (EXECUTIVE SUMMARY)

### 1.1. Bối cảnh & Vấn đề thực tế
Tại các đô thị lớn như Hà Nội, nhu cầu tìm kiếm và tuyển dụng lao động làm việc theo ca, theo ngày (phục vụ bàn, phụ bếp, pha chế, bốc xếp hàng hóa, bảo vệ sự kiện) là cực kỳ lớn. Tuy nhiên, thị trường hiện tại đang gặp các nút thắt nghiêm trọng:
1. **Người lao động (Đặc biệt là sinh viên & lao động tự do):**
   - Dễ bị lừa đảo đặt cọc, phí môi giới từ các hội nhóm mạng xã hội thiếu kiểm duyệt.
   - Không nắm rõ thông tin về địa điểm chính xác, thời gian bắt đầu ca và mức thù lao thực nhận trước khi đến làm.
   - Thường xuyên bị ép giờ, chậm trả công hoặc không có bằng chứng chứng minh đã hoàn thành ca.
2. **Nhà tuyển dụng (Chủ quán cà phê, nhà hàng, đơn vị sự kiện, kho vận):**
   - Tỷ lệ "bùng ca" (no-show) lên tới 30-40% khi tuyển qua mạng xã hội mà không có cơ chế ràng buộc hay điểm uy tín.
   - Mất quá nhiều thời gian chat trao đổi lặp đi lặp lại những thông tin cơ bản (địa chỉ, giờ làm, tiền công).
   - Khó tìm được người ở cự ly gần để đáp ứng ca gấp trong ngày.
3. **Mục tiêu của ViệcGần:**
   - Xây dựng nền tảng kết nối **trực tiếp - minh bạch - an toàn** theo thời gian thực.
   - **Tối giản thao tác:** Đăng việc trong 60 giây, ứng tuyển với 1 chạm.
   - **Xác thực danh tính (CCCD/ĐKKD)** và cơ chế **Đánh giá hai chiều (Two-way Review)** để loại bỏ hoàn toàn tình trạng bùng việc và gian lận thù lao.

---

## 2. CHÂN DUNG NGƯỜI DÙNG (USER PERSONAS)

### Persona 1: Sinh viên tìm việc theo ca (Nguyễn Văn Hùng - 20 tuổi)
- **Nơi ở:** Cầu Giấy, Hà Nội.
- **Mục tiêu:** Tìm ca làm phục vụ hoặc phụ bếp 4-6 tiếng vào buổi tối hoặc cuối tuần để kiếm thêm thu nhập phụ giúp chi phí sinh hoạt.
- **Rào cản:** Lịch học thay đổi liên tục, không có xe máy đi xa (>7km), sợ bị lừa tiền cọc đồng phục.
- **Yêu cầu đối với hệ thống:** Lọc việc theo bán kính gần nhà, thấy rõ tiền công theo ca, biết ngay sau khi nộp đơn có được nhận hay không mà không cần chờ đợi cả ngày.

### Persona 2: Chủ quán cà phê / nhà hàng (Chị Lê Hoàng Mai - 34 tuổi)
- **Cơ sở kinh doanh:** Quán cà phê tại Đống Đa, Hà Nội.
- **Mục tiêu:** Cần tuyển gấp 2 bạn nhân viên phụ quán ca sáng thứ 7 do nhân viên chính nghỉ ốm đột xuất.
- **Rào cản:** Đăng Facebook thì nhận hàng chục tin nhắn hỏi han nhưng sát giờ không ai tới.
- **Yêu cầu đối với hệ thống:** Đăng tin nhanh, xem được ngay điểm đánh giá uy tín của ứng viên, duyệt người là chắc chắn có người đến làm, thanh toán trực tiếp khi hết ca.

### Persona 3: Quản trị viên nền tảng (Platform Administrator)
- **Mục tiêu:** Duy trì chất lượng dữ liệu và sự an toàn cho cộng đồng.
- **Nhiệm vụ:** Kiểm duyệt hồ sơ CCCD, tiếp nhận và xử lý khiếu nại/báo cáo gian lận, ẩn các tin tuyển dụng có dấu hiệu vi phạm pháp luật.

---

## 3. CÁC NGUYÊN TẮC THIẾT KẾ SẢN PHẨM (PRODUCT PRINCIPLES)

1. **Hiển thị thông tin then chốt trước tiên (Progressive Disclosure):** Tiền công, thời gian ca làm, cự ly và địa điểm luôn hiển thị ngay tại thẻ công việc, người dùng không cần phải click nhiều lần để tìm thấy thông tin cơ bản.
2. **Không phí môi giới ẩn (Zero Fee Hidden):** Nền tảng kết nối trực tiếp, không thu phí cắt phế tiền công của người lao động.
3. **Phòng ngừa sai sót (Defensive UX):**
   - Nhà tuyển dụng không thể tự nộp đơn ứng tuyển cho chính mình hoặc cơ sở khác.
   - Đơn ứng tuyển chỉ được nộp 1 lần cho 1 công việc để chống spam.
   - Người chưa đăng nhập được nhắc nhở nhẹ nhàng thay vì gặp lỗi đột ngột.
4. **Phản hồi trạng thái tức thì:** Mọi hành động duyệt, từ chối, hủy đơn hay đổi trạng thái đều phát sinh thông báo trong hệ thống.

---

## 4. YÊU CẦU NGHIỆP VỤ & CHỨC NĂNG (FUNCTIONAL REQUIREMENTS)

### 4.1. Phân hệ Người lao động (Worker Module)
- **FR-01: Tìm kiếm & Lọc việc làm:**
  - Tìm theo từ khóa (tiêu đề, tên quán, công việc).
  - Lọc theo quận huyện (Ba Đình, Cầu Giấy, Đống Đa, Hai Bà Trưng, v.v.).
  - Lọc theo loại công việc (Phục vụ, Phụ bếp, Pha chế, Bốc xếp, Sự kiện,...).
  - Lọc theo mức thù lao tối thiểu và khoảng cách bán kính (km).
  - Sắp xếp theo: Gần nhất, Thu nhập cao nhất, Cần người gấp.
- **FR-02: Ứng tuyển công việc (Application):**
  - Xem chi tiết mô tả công việc, yêu cầu ca làm và lưu ý an toàn.
  - Xem đánh giá và phản hồi của các lao động trước về cơ sở tuyển dụng.
  - Nộp đơn ứng tuyển chỉ với 1 thao tác.
  - Hủy đơn ứng tuyển nếu đang ở trạng thái `pending` (chờ duyệt).
- **FR-03: Quản lý ca làm & Đánh giá (Shift Tracking & Review):**
  - Theo dõi danh sách đơn: Đang chờ, Đã nhận, Hoàn thành, Từ chối, Đã hủy.
  - Gửi đánh giá sao (1-5★) và bình luận sau khi ca làm hoàn tất.
- **FR-04: Đăng ký & Quản lý hồ sơ cá nhân (Định danh eKYC rút gọn):**
  - Đăng ký tài khoản với số điện thoại bắt buộc đủ **10 chữ số** (bắt đầu bằng số 0) và độ tuổi từ 16 - 80 tuổi.
  - Tải ảnh đại diện chân dung lịch sự (yêu cầu nghiêm ngặt: **áo có cổ, rõ khuôn mặt**).
  - Tải ảnh **Căn cước công dân (CCCD) 2 mặt** (mặt trước và mặt sau) phục vụ quy trình xác minh.
  - Cập nhật kỹ năng, kinh nghiệm, khung giờ rảnh và địa chỉ cư trú.

### 4.2. Phân hệ Nhà tuyển dụng (Employer Module)
- **FR-05: Đăng tin tuyển dụng (Job Posting):**
  - Nhập tiêu đề, loại việc, địa điểm, quận huyện, khung giờ ca làm, thù lao, số lượng người cần tuyển, cờ "Cần gấp".
  - Kiểm tra tính hợp lệ của dữ liệu đầu vào (lương > 0, số lượng >= 1).
- **FR-06: Sàng lọc & Quản lý ứng viên:**
  - Xem danh sách hồ sơ ứng tuyển theo từng công việc.
  - Xem thông tin kỹ năng, kinh nghiệm và điểm uy tín trung bình của ứng viên.
  - Phê duyệt ứng viên (`accepted`) hoặc từ chối (`rejected`).
  - Tự động đóng tin (`filled`) khi số lượng người nhận đã đủ chỉ tiêu `slots`.
- **FR-07: Xác nhận hoàn thành ca & Quản lý tin:**
  - Đóng tin tuyển dụng nếu không còn nhu cầu.
  - Xác nhận ca làm đã hoàn tất (`completed`) để chuyển sang bước thanh toán và đánh giá.
  - Cập nhật thông tin cơ sở (tên quán, địa chỉ kinh doanh, mô tả).

### 4.3. Phân hệ Quản trị viên cấp cao (Super Admin Module)
- **FR-08: Thống kê & Giám sát tổng quan nền tảng:**
  - Bảng điều khiển phân tích 6 chỉ số thời gian thực: Tổng người dùng (chi tiết Người lao động vs Nhà tuyển dụng), Tổng tin tuyển dụng (tin đang mở), Tổng lượt ứng tuyển toàn sàn, Ca làm đã hoàn thành, Yêu cầu chờ duyệt CCCD, Khiếu nại cần xử lý.
- **FR-09: Kiểm duyệt CCCD & Định danh (Identity Verification):**
  - Xem danh sách yêu cầu xác thực người dùng kèm ảnh chân dung áo có cổ, độ tuổi và số điện thoại 10 số.
  - Xem trực quan **ảnh CCCD 2 mặt** (mặt trước & mặt sau) qua cửa sổ phóng to Lightbox để đối chiếu tính xác thực.
  - Phê duyệt (`approved`) để cấp tích xanh tin cậy hoặc từ chối (`rejected`) có kèm lý do phản hồi.
- **FR-10: Kiểm duyệt tin đăng & Xử lý báo cáo:**
  - Ẩn/hủy tin đăng vi phạm quy định, mở lại tin sau khi đã thẩm định.
  - Tiếp nhận và đánh dấu trạng thái xử lý các khiếu nại gian lận.
- **FR-11: Giám sát toàn diện Người dùng & Đối tác (User Deep Inspector):**
  - Quản trị viên có toàn quyền tra cứu, tìm kiếm (theo Tên, Email, SĐT, Tên quán) và lọc người dùng theo vai trò.
  - Mở cửa sổ thanh tra chuyên sâu (Inspector Dialog):
    - Đối với Người lao động: Xem đầy đủ ảnh chân dung có cổ, SĐT 10 số, tuổi, ảnh CCCD 2 mặt (bấm phóng to), kỹ năng, kinh nghiệm, địa chỉ cư trú, và **toàn bộ lịch sử các đơn đã nộp** (kèm trạng thái, mức lương, nhà tuyển dụng).
    - Đối với Nhà tuyển dụng: Xem tên cơ sở kinh doanh, địa chỉ quán, người đại diện, số điện thoại, mô tả kinh doanh, và **toàn bộ danh sách các tin tuyển dụng đã đăng** cùng số lượng ứng viên đã nộp vào từng tin.
- **FR-12: Giám sát Đơn ứng tuyển toàn sàn & Đánh giá 2 chiều:**
  - Theo dõi toàn bộ dòng kết nối việc làm trên toàn hệ thống (bộ lọc theo trạng thái: Chờ duyệt, Đã nhận, Hoàn thành, Bị từ chối, Đã hủy).
  - Giám sát toàn bộ đánh giá 2 chiều (Reviews) giữa Người lao động và Nhà tuyển dụng để bảo đảm tính minh bạch và uy tín của sàn.
- **FR-13: Quản lý Danh mục & Khu vực hoạt động (Master Data CRUD):**
  - Quản trị viên có toàn quyền cấu hình dữ liệu nguồn của hệ thống:
    - **Quản lý Khu vực (Locations):** Thêm mới khu vực/quận huyện, chỉnh sửa tên trực tiếp, xóa khu vực. Dữ liệu này tự động đồng bộ thời gian thực vào ô chọn *"Tất cả khu vực"* trên thanh tìm kiếm của Người lao động và biểu mẫu đăng tin của Nhà tuyển dụng.
    - **Quản lý Loại hình công việc (Job Categories):** Thêm mới ngành nghề/loại việc (F&B, Nhà hàng, Kho vận, Thu ngân...), chỉnh sửa tên, xóa loại việc. Dữ liệu này tự động cập nhật vào bộ lọc *"Tất cả loại việc"* và danh mục chọn ngành nghề khi đăng ca làm.

---

## 5. ĐẶC TẢ PHI CHỨC NĂNG (NON-FUNCTIONAL REQUIREMENTS - SRS)

- **NFR-01: Hiệu năng & Thời gian phản hồi (Performance):**
  - Thời gian phản hồi API trung bình < 100ms trên môi trường máy chủ tiêu chuẩn.
  - Tìm kiếm toàn văn và truy vấn lọc có hỗ trợ Index (`idx_jobs_status`, `idx_jobs_location_type`, `idx_applications_user`).
- **NFR-02: Bảo mật (Security):**
  - Mật khẩu mã hóa 1 chiều bằng thuật toán `Bcrypt` (cost factor 10).
  - Xác thực phiên làm việc bằng JSON Web Token (JWT) có thời hạn (7 ngày).
  - Cơ chế Role-Based Access Control (RBAC) phân quyền chặt chẽ: `worker`, `employer`, `admin`.
  - Tham số hóa truy vấn SQL 100% để loại trừ nguy cơ SQL Injection.
- **NFR-03: Tính sẵn sàng & Chịu lỗi (Availability & Fault Tolerance):**
  - Máy chủ Backend cấu hình `Graceful Shutdown` và kiểm tra `Healthcheck` cơ sở dữ liệu trước khi nhận traffic.
  - Cơ chế Pool kết nối PostgreSQL tối ưu tài nguyên và tự động hồi phục khi rớt mạng.
- **NFR-04: Khả năng tương thích (Compatibility):**
  - Giao diện Responsive 100% trên cả Desktop, Tablet và Mobile.
  - Hỗ trợ tốt trên tất cả các trình duyệt hiện đại (Chrome, Edge, Safari, Firefox).
