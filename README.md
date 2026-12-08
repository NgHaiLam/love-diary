# Love Diary — Web Nhật Ký Tình Yêu

Ứng dụng web lưu trữ nhật ký tình yêu gồm 2 phân vùng tách biệt rõ ràng:
- **Public View (Chỉ đọc — Read-only):** Hero Banner, bộ đếm ngày yêu tự động, hiệu ứng hoa rơi & thả tim cute, bộ lọc tìm kiếm (từ khóa, năm, tâm trạng), Dòng thời gian (Timeline), Album ảnh Lightbox & trình phát video HTML5.
- **Admin Portal (`/admin/`):** Yêu cầu đăng nhập quản trị, thêm/sửa/xóa kỷ niệm, kéo thả upload nhiều ảnh & video, chọn ảnh bìa, sắp xếp thứ tự media, chuyển Công khai/Bản nháp và tùy chỉnh cài đặt cặp đôi (kèm tùy chọn mã PIN bảo vệ).

## 1. Truy cập bản công khai trên GitHub Pages

- **Trang công khai (Chỉ xem):** https://nghailam.github.io/love-diary/
- **Trang quản trị (Admin):** https://nghailam.github.io/love-diary/admin/

### Kết nối Supabase để lưu dữ liệu & đăng nhập Admin online (Miễn phí)

1. Tạo một project miễn phí tại https://supabase.com.
2. Vào **SQL Editor**, dán toàn bộ nội dung tệp [`supabase/schema.sql`](supabase/schema.sql) và bấm **Run** (tự động tạo 3 bảng dữ liệu, chính sách bảo mật RLS và kho lưu ảnh/video `diary-media`).
3. Vào **Authentication → Users → Add user** để tạo 1 tài khoản Email/Mật khẩu cho Admin (và vào **Authentication → Providers → Email** tắt đăng ký công khai nếu muốn).
4. Vào **Project Settings → API**, copy **Project URL** và **anon public key**, dán vào tệp [`docs/supabase-config.js`](docs/supabase-config.js) rồi commit/push lên GitHub.

## 2. Chạy bản local trên máy (Python 3.12 + SQLite)

```powershell
python server.py
```

- **Trang công khai:** http://127.0.0.1:8765/
- **Trang quản trị:** http://127.0.0.1:8765/admin/login (`admin@lovediary.vn` / `love2026`)
