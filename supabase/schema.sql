-- Supabase PostgreSQL Schema (ready for production migration)

-- 1. Bảng cài đặt chung (Thông tin cặp đôi cho Hero Banner & Bộ đếm ngày)
CREATE TABLE site_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  couple_name TEXT NOT NULL DEFAULT 'Our Story',
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  hero_subtitle TEXT DEFAULT 'Lưu giữ từng khoảnh khắc bên nhau',
  hero_image_url TEXT
);

-- 2. Bảng nhật ký kỷ niệm
CREATE TABLE memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anniversary_date DATE NOT NULL,
  title TEXT NOT NULL,
  story TEXT NOT NULL,
  mood TEXT NOT NULL, -- 'happy' | 'romantic' | 'travel' | 'nostalgic' | 'funny' | 'cozy'
  location TEXT,
  cover_image_url TEXT,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Bảng lưu trữ media (Ảnh/Video) của từng kỷ niệm
CREATE TABLE memory_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Bật Row Level Security (RLS)
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_media ENABLE ROW LEVEL SECURITY;

-- Policy cho Public (Chỉ đọc)
CREATE POLICY "Public read settings" ON site_settings FOR SELECT USING (true);
CREATE POLICY "Public read published memories" ON memories FOR SELECT USING (is_published = true);
CREATE POLICY "Public read media of published memories" ON memory_media FOR SELECT
  USING (EXISTS (SELECT 1 FROM memories WHERE memories.id = memory_media.memory_id AND memories.is_published = true));

-- Policy cho Admin (Đã đăng nhập có toàn quyền)
CREATE POLICY "Admin full access settings" ON site_settings FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin full access memories" ON memories FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Admin full access media" ON memory_media FOR ALL USING (auth.role() = 'authenticated');
