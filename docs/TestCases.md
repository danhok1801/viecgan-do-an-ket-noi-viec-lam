# BẢNG KỊCH BẢN KIỂM THỬ CHẤT LƯỢNG (QA TEST CASES MATRIX)
## Dự án: Nền Tảng Kết Nối Việc Làm Ngắn Hạn "ViệcGần"

---

## 1. TỔNG QUAN PHẠM VI KIỂM THỬ

Hệ thống kiểm thử bao gồm kiểm thử chức năng (Functional Testing), kiểm thử giao diện & trải nghiệm (UX/UI Testing), kiểm thử bảo mật (Security Testing) và kiểm thử các trường hợp biên/bất thường (Edge Cases).

---

## 2. MA TRẬN KỊCH BẢN KIỂM THỬ CHI TIẾT (TEST SUITE MATRIX)

| Mã TC | Phân hệ / Chức năng | Kịch bản kiểm thử (Test Scenario) | Các bước thực hiện (Steps) | Kết quả kỳ vọng (Expected Result) | Đánh giá |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TC-AUTH-01** | Xác thực | Đăng nhập tài khoản hợp lệ | 1. Mở modal Đăng nhập.<br>2. Nhập `worker@viecgan.local` / `123456`.<br>3. Bấm "Đăng nhập". | Đăng nhập thành công, lưu token vào `localStorage`, chuyển hướng tới trang "Công việc của tôi", hiển thị thông báo chào mừng. | **PASS** |
| **TC-AUTH-02** | Xác thực | Đăng nhập với mật khẩu không đúng | 1. Nhập email đúng, mật khẩu sai (`111111`).<br>2. Bấm "Đăng nhập". | Hệ thống không đăng nhập, hiển thị thông báo lỗi màu đỏ: "Email hoặc mật khẩu không chính xác.", không làm tải lại trang. | **PASS** |
| **TC-AUTH-03** | Xác thực | Đăng ký tài khoản mới hợp lệ | 1. Chuyển sang tab Đăng ký.<br>2. Nhập Họ tên, Email mới, SĐT (10 số), Độ tuổi, Mật khẩu >= 6 ký tự, chọn vai trò.<br>3. Bấm "Đăng ký ngay". | Tạo tài khoản thành công, tự động đăng nhập và khởi tạo bản ghi hồ sơ tương ứng trong database. | **PASS** |
| **TC-AUTH-04** | Xác thực (Validation) | Kiểm tra số điện thoại không đủ 10 số | 1. Nhập SĐT 9 số (`091234567`) hoặc chứa chữ cái.<br>2. Bấm "Đăng ký ngay". | Hệ thống chặn và hiển thị lỗi: "Yêu cầu nhập số điện thoại đủ 10 số và bắt đầu bằng số 0". | **PASS** |
| **TC-AUTH-05** | Xác thực (Validation) | Kiểm tra độ tuổi lao động | 1. Nhập độ tuổi < 16 hoặc > 80.<br>2. Bấm "Đăng ký ngay". | Hệ thống báo lỗi: "Độ tuổi không hợp lệ (từ 16 đến 80 tuổi)". | **PASS** |
| **TC-AUTH-06** | Xác thực (eKYC) | Tải ảnh đại diện (áo có cổ) & CCCD 2 mặt | 1. Chọn tệp ảnh đại diện chân dung.<br>2. Tải ảnh CCCD mặt trước và CCCD mặt sau.<br>3. Đăng ký tài khoản. | Ảnh được hiển thị bản xem trước tức thì, lưu trữ dưới dạng DataURL, tài khoản chuyển sang trạng thái "Đang chờ Admin duyệt CCCD". | **PASS** |
| **TC-JOB-01** | Tìm kiếm | Tìm việc theo từ khóa | 1. Nhập từ khóa "Pha chế" vào ô tìm kiếm.<br>2. Nhấn Enter. | Danh sách chỉ hiển thị các công việc có tiêu đề hoặc mô tả chứa từ khóa "Pha chế". | **PASS** |
| **TC-JOB-02** | Bộ lọc | Lọc việc theo quận huyện và cự ly | 1. Chọn khu vực "Cầu Giấy".<br>2. Kéo thanh khoảng cách về mức 5km. | Danh sách chỉ hiển thị các công việc thuộc Cầu Giấy và có khoảng cách <= 5km. | **PASS** |
| **TC-JOB-03** | Bộ lọc | Tìm kiếm không có kết quả | 1. Nhập từ khóa ngẫu nhiên không tồn tại (`xyz123456789`). | Hiển thị giao diện Empty State thân thiện: "Chưa tìm thấy công việc phù hợp", không bị lỗi giao diện. | **PASS** |
| **TC-APP-01** | Ứng tuyển | Người lao động ứng tuyển ca làm | 1. Đăng nhập tài khoản Worker.<br>2. Chọn một công việc mở.<br>3. Bấm "Ứng tuyển ngay". | Đơn nộp thành công, nút chuyển thành "Đã ứng tuyển", đơn xuất hiện trong tab "Công việc của tôi" với trạng thái "Đang chờ". | **PASS** |
| **TC-APP-02** | Ứng tuyển (Phòng vệ) | Khách chưa đăng nhập bấm ứng tuyển | 1. Ở trạng thái khách vãng lai.<br>2. Bấm "Ứng tuyển ngay" trên thẻ việc. | Hệ thống tự động mở modal Đăng nhập và nhắc người dùng đăng nhập để tiếp tục. | **PASS** |
| **TC-APP-03** | Ứng tuyển (Phòng vệ) | Chặn ứng tuyển trùng lặp | 1. Đã ứng tuyển việc A.<br>2. Cố tình gửi lại yêu cầu ứng tuyển cho việc A. | Hệ thống báo lỗi: "Bạn đã ứng tuyển công việc này rồi.", không phát sinh bản ghi trùng. | **PASS** |
| **TC-APP-04** | Ứng tuyển (Phân quyền) | Nhà tuyển dụng nộp đơn ứng tuyển | 1. Đăng nhập tài khoản Employer.<br>2. Cố tình ứng tuyển công việc. | Hệ thống chặn thao tác và thông báo: "Tài khoản nhà tuyển dụng không thể nộp đơn ứng tuyển." | **PASS** |
| **TC-APP-05** | Hủy đơn | Người lao động hủy đơn đang chờ | 1. Vào danh sách đơn ứng tuyển.<br>2. Bấm nút "Hủy" tại đơn có trạng thái "Đang chờ".<br>3. Xác nhận trên popup trình duyệt. | Trạng thái chuyển sang "Đã hủy", danh sách cập nhật ngay lập tức. | **PASS** |
| **TC-EMP-01** | Tuyển dụng | Đăng tin tuyển dụng mới | 1. Đăng nhập tài khoản Employer.<br>2. Bấm "Đăng việc mới".<br>3. Điền đầy đủ thông tin ca làm.<br>4. Bấm "Đăng tin ngay". | Tin mới xuất hiện ngay trên trang tìm kiếm và trong danh sách quản lý của nhà tuyển dụng. | **PASS** |
| **TC-EMP-02** | Tuyển dụng | Sàng lọc và nhận ứng viên | 1. Xem danh sách ứng viên của tin A.<br>2. Bấm vào ứng viên để xem kỹ năng/đánh giá.<br>3. Bấm "Nhận ứng viên". | Đơn của ứng viên chuyển sang "Đã nhận", số ứng viên nhận được cập nhật. | **PASS** |
| **TC-EMP-03** | Tuyển dụng (Tự động) | Đủ số lượng người cần tuyển | 1. Công việc cần 1 người (`slots = 1`).<br>2. Nhà tuyển dụng bấm "Nhận" cho 1 ứng viên. | Hệ thống tự động đổi trạng thái công việc sang `filled` (Đủ người), không nhận thêm đơn mới. | **PASS** |
| **TC-REV-01** | Đánh giá | Gửi đánh giá sau khi hoàn thành | 1. Công việc chuyển sang `completed`.<br>2. Người lao động bấm "Đánh giá".<br>3. Chọn 5 sao và nhập nhận xét.<br>4. Bấm gửi. | Bản ghi lưu vào database, điểm trung bình sao của Nhà tuyển dụng được tính toán lại chính xác. | **PASS** |
| **TC-ADM-01** | Quản trị | Quản trị viên duyệt xác thực CCCD | 1. Đăng nhập tài khoản `admin@viecgan.local`.<br>2. Vào tab "Xác thực CCCD".<br>3. Bấm "Duyệt". | Trạng thái của người dùng đổi thành `approved`, tài khoản hiển thị huy hiệu "Đã xác thực CCCD". | **PASS** |
| **TC-ADM-02** | Quản trị (eKYC) | Xem phóng to chi tiết CCCD 2 mặt & Avatar | 1. Tại tab "Xác thực CCCD", nhấp vào ảnh đại diện hoặc ảnh CCCD mặt trước/sau. | Cửa sổ Lightbox phóng to hiển thị ảnh kích thước lớn sắc nét để Admin đối chiếu thông tin. | **PASS** |
| **TC-SEC-01** | Bảo mật | Ngăn chặn truy cập API trái phép | 1. Gửi request PATCH vào `/api/admin/users/:id/verification` không có JWT token. | Server trả về mã lỗi HTTP `401 Unauthorized`. | **PASS** |
| **TC-SEC-02** | Bảo mật | Ngăn chặn người dùng Worker gọi API Admin | 1. Dùng token của tài khoản Worker gửi request vào endpoint `/api/admin/overview`. | Server trả về mã lỗi HTTP `403 Forbidden: Yêu cầu quyền Quản trị viên.` | **PASS** |

---

## 3. TỔNG KẾT KẾT QUẢ KIỂM THỬ

- **Tổng số ca kiểm thử:** 22 Test Cases.
- **Số ca đạt (Passed):** 22/22 (100%).
- **Lỗi nghiêm trọng (Critical Bugs):** 0.
- **Trạng thái hệ thống:** Đạt tiêu chuẩn chất lượng đồ án tốt nghiệp, sẵn sàng đưa vào vận hành thử nghiệm thực tế.
