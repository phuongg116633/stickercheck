# Sổ sticker và quay thưởng

Trang theo dõi sticker và lượt quay thưởng cho 3 lớp (Lớp 2, Lớp 3, Lớp 4+5). Mở bằng trình duyệt nào cũng được, không cần đăng nhập.

- Cứ 10 sticker là được 1 lượt quay.
- Lượt đã quay được đánh dấu kèm ngày và bị khoá, không dùng lại được.
- Muốn đánh dấu hoặc bỏ đánh dấu một lượt phải nhập mã PIN. Ai không có PIN thì chỉ xem được.

## Dữ liệu nằm ở đâu

Tất cả dữ liệu nằm trong file Google Sheets "Danh sách lớp":

| Tab | Nội dung |
|---|---|
| `L2 - 2019`, `L3 - 2018`, `L5 - 16 17` | Cột D là họ tên, cột E là số sticker. Trang chỉ đọc hai cột này. |
| `Lượt quay` | Mỗi dòng là một lượt đã quay: lớp, học sinh, mã, lượt số, ngày quay, phần thưởng. |
| `Ẩn` | Những tên có trên Sheets nhưng không hiện trên trang. |

Repo này không chứa dữ liệu nào. Trang lấy dữ liệu qua `apps-script/Code.gs`, một đoạn Apps Script gắn vào file Sheets. Đoạn mã đó chỉ gửi ra họ tên, số sticker và lượt quay. Các cột phụ huynh, số điện thoại và học phí không được gửi ra.

## Cài đặt Apps Script

1. Mở file Sheets, vào **Tiện ích mở rộng → Apps Script**.
2. Xoá hết nội dung có sẵn, dán toàn bộ `apps-script/Code.gs` vào, rồi bấm Lưu.
3. Vào **Cài đặt dự án** (biểu tượng bánh răng), kéo xuống **Thuộc tính tập lệnh**, bấm **Thêm thuộc tính**: tên là `PIN`, giá trị là mã PIN muốn dùng. Bấm Lưu.
4. Bấm **Triển khai → Tùy chọn triển khai mới**, loại **Ứng dụng web**:
   - Thực thi dưới dạng: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
5. Bấm **Triển khai**, cấp quyền khi được hỏi, rồi chép link kết thúc bằng `/exec`.
6. Dán link đó vào `index.html`, thay cho `__API_URL__`.

Khi sửa `Code.gs` sau này, vào **Triển khai → Quản lý triển khai → Sửa**, rồi chọn phiên bản mới để giữ nguyên link cũ.
