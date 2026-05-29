# Hướng dẫn sử dụng Phần mềm Quản lý Vận tải (TMS)

## 1. Tổng quan Hệ thống
Phần mềm Quản lý Vận tải (TMS) là giải pháp toàn diện giúp doanh nghiệp quản lý quy trình giao nhận hàng hóa, theo dõi trạng thái chuyến xe, quản lý tài xế, xe tải, doanh thu và chi phí hoạt động một cách hiệu quả.

## 2. Đăng nhập và Phân quyền
* **Đăng nhập:** Người dùng truy cập hệ thống và đăng nhập bằng Tài khoản (Tên đăng nhập) và Mật khẩu được cấp. Nếu là lần đầu tiên, vui lòng liên hệ Admin để nhận mật khẩu. Trình duyệt có thể hiện thông báo đổi mật khẩu nếu phát hiện mật khẩu yếu, vui lòng đổi mật khẩu để bảo mật.
* **Vai trò:** Hệ thống hỗ trợ đa dạng vai trò (Admin, Điều phối viên, Kế toán, Quản lý kho, v.v.). Tùy thuộc vào vai trò, bạn sẽ nhìn thấy các menu và có quyền thao tác (Thêm/Sửa/Xóa/Duyệt) khác nhau.

## 3. Quản lý Danh mục (Master Data)
Hệ thống cho phép quản lý các thông tin cốt lõi:
* **Khách hàng:** Quản lý thông tin đối tác, số điện thoại, email, địa chỉ và mã khách hàng.
* **Xe tải (Vehicles):** Quản lý thông tin xe (Biển số, Tải trọng, Hạn đăng kiểm). Các trạng thái của xe: `Rảnh`, `Đang chạy`, `Bảo dưỡng`.
* **Tài xế (Drivers):** Quản lý thông tin tài xế, hạng bằng lái, ngày hết hạn bằng. Trạng thái tài xế: `Rảnh`, `Đang chạy chuyến`, `Nghỉ phép`.

## 4. Quản lý Đơn hàng (Orders)
Nơi tiếp nhận và xử lý yêu cầu giao hàng.
* **Tạo đơn hàng:** Nhập thông tin người gửi, người nhận, loại hàng hóa, trọng lượng và phí vận chuyển.
* **Quy trình Duyệt đơn (Mới):** Đơn hàng mới tạo sẽ ở trạng thái **Chờ duyệt** (PENDING). Người có quyền (ORDER_APPROVE) cần chọn các đơn hàng trên lưới và ấn **Duyệt đơn** để chuyển sang trạng thái **Chờ điều phối** (NEW) hoặc **Từ chối** (kèm lý do) để chuyển sang Đã hủy.
* **Các trạng thái đơn hàng:** `Chờ duyệt` -> `Chờ điều phối` -> `Đã điều phối` -> `Đang giao` -> `Đã giao` -> `Hoàn thành` (hoặc `Đã hủy` / `Giao thất bại`).

## 5. Điều phối chuyến xe (Trips)
Đây là nghiệp vụ cốt lõi của Điều phối viên.
* **Lập chuyến:** Từ danh sách các đơn hàng ở trạng thái `Chờ điều phối`, tích chọn các đơn hàng cần gom vào một chuyến, sau đó nhấn **+ Lập chuyến**.
* **Phân tài xế & Xe:** Trong màn hình lập chuyến, chọn Xe và Tài xế (đang ở trạng thái Rảnh). Hệ thống tự động tính toán tổng trọng lượng các đơn hàng để đối chiếu với tải trọng xe.
* **Xóa đơn khỏi chuyến:** Nếu muốn loại bỏ 1 đơn hàng khỏi chuyến (trong lúc lập chuyến hoặc lúc sửa chuyến), ấn biểu tượng `✕` ở cột Thao tác. Đơn hàng đó sẽ tự động quay lại trạng thái `Chờ điều phối`.
* **Cập nhật thông tin phụ phí:** Có thể nhập Phí COD và Phụ phí (surcharge) cho từng đơn hàng trên chuyến.
* **Cập nhật trạng thái chuyến:**
  * `Đã lên kế hoạch` (PLANNED)
  * `Đang chạy` (RUNNING) - Xe & Tài xế tự động chuyển sang Đang chạy.
  * `Hoàn thành` (COMPLETED) - Yêu cầu nhập Giờ hoàn thành, Phí xăng dầu, Phí cầu đường. Hệ thống sẽ có tùy chọn tự động sinh Hóa đơn cho chuyến này.
  * `Đã hủy` (CANCELLED) - Yêu cầu nhập Lý do hủy. Các đơn hàng sẽ quay lại `Chờ điều phối`.

## 6. Quản lý Hóa đơn & Công nợ (Invoices)
* Kế toán có thể tạo hóa đơn thủ công hoặc hệ thống tự động sinh hóa đơn khi Chuyến xe hoàn thành.
* Cập nhật số tiền **Đã thanh toán** cho hóa đơn. 
* Trạng thái hóa đơn tự động tính toán: `Chưa thanh toán`, `Thanh toán một phần`, `Đã thanh toán`, hoặc `Quá hạn` (dựa vào hạn thanh toán).

## 7. Quản lý Chi phí (Expenses)
* Ghi nhận các chi phí phát sinh liên quan đến Vận hành: Tiền xăng, Vé cầu đường, Sửa chữa, Lương tài xế, v.v.
* Chi phí được gắn với Chuyến xe hoặc Xe cụ thể để phục vụ báo cáo.

---
*Cảm ơn bạn đã sử dụng Hệ thống TMS. Nếu có thắc mắc, vui lòng liên hệ Bộ phận IT / Quản trị viên.*
