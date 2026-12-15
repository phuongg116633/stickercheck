# Sổ sticker và quay thưởng

Trang theo dõi sticker và lượt quay thưởng cho 3 lớp (Lớp 2, Lớp 3, Lớp 4+5).

- Cứ 10 sticker là được 1 lượt quay. Lượt đã quay được đánh dấu kèm ngày và bị khoá, không dùng lại được.
- Số sticker được đọc từ Google Sheets "Danh sách lớp" (cột D: Học sinh, cột E: Sticker), mỗi lớp một tab.
- Dữ liệu lượt quay được lưu trong cơ sở dữ liệu của artifact trên Claude, không nằm trong repo này.

## Chạy trang

`index.html` được viết để chạy như một artifact trên claude.ai. Trang dùng hai khả năng của artifact:
`db` (lưu học sinh và lượt quay) và `mcp` (đọc Google Sheets qua connector).
Nếu mở file trực tiếp trên trình duyệt hoặc qua GitHub Pages, trang chỉ hiện khung, không có dữ liệu.

Bản đang chạy: https://claude.ai/artifact/UZ3ZZ8V2J4sJZkMcEAUVSP
