# Love Diary — Bản Demo Web Nhật Ký Tình Yêu

Ứng dụng web lưu trữ nhật ký tình yêu gồm 2 phân vùng tách biệt rõ ràng:
- **Public View (`/` & `/memories/[id]`):** Chỉ đọc (Read-only), hiển thị Hero Banner, Bộ đếm ngày yêu tự động, Bộ lọc tìm kiếm (từ khóa, năm, tâm trạng), Dòng thời gian (Timeline), Album ảnh Lightbox & trình phát video HTML5.
- **Admin Portal (`/admin`):** Bảo vệ bằng phiên đăng nhập HttpOnly Cookie (tự động chuyển về `/admin/login` nếu chưa đăng nhập). Cho phép thêm/sửa/xóa kỷ niệm, kéo thả upload nhiều ảnh & video, chọn ảnh bìa, sắp xếp thứ tự media, bật/tắt trạng thái Công khai/Bản nháp và tùy chỉnh cài đặt trang (kèm tùy chọn mã PIN bảo vệ).

## Cách chạy trên máy (Python 3.12 — không cần cài thêm thư viện)

```powershell
python server.py
```

Sau đó mở trình duyệt:
- **Trang công khai (Chỉ xem):** http://127.0.0.1:8765/
- **Trang quản trị (Admin):** http://127.0.0.1:8765/admin/login
  - Email mặc định: `admin@lovediary.vn`
  - Mật khẩu mặc định: `love2026`

## Chuyển sang Supabase khi triển khai thật

File `supabase/schema.sql` và `.env.example` đã được chuẩn bị sẵn theo đúng cấu trúc 3 bảng (`site_settings`, `memories`, `memory_media`) kèm Row Level Security (RLS) từ bản kế hoạch.
