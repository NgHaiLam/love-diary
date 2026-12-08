-- ============================================================================
-- LOVE DIARY — SUPABASE FULL SCHEMA (Database + RLS + Storage Bucket)
-- Paste & Run this entire file once in Supabase Dashboard -> SQL Editor
-- ============================================================================

-- 1. Bảng cài đặt chung (Thông tin cặp đôi cho Hero Banner & Bộ đếm ngày)
CREATE TABLE IF NOT EXISTS site_settings (
  id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  couple_name TEXT NOT NULL DEFAULT 'Lâm & Huyền',
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  hero_subtitle TEXT DEFAULT 'Lưu giữ từng khoảnh khắc dịu dàng bên nhau',
  hero_image_url TEXT DEFAULT './assets/demo/hero.jpg',
  passcode_enabled BOOLEAN NOT NULL DEFAULT false,
  passcode TEXT DEFAULT ''
);

INSERT INTO site_settings (id, couple_name, start_date, hero_subtitle, hero_image_url)
VALUES (
  1,
  'Lâm & Huyền',
  '2026-12-02',
  'Lưu giữ từng khoảnh khắc dịu dàng trên hành trình của chúng mình',
  './assets/demo/hero.jpg'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Bảng nhật ký kỷ niệm
CREATE TABLE IF NOT EXISTS memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anniversary_date DATE NOT NULL,
  title TEXT NOT NULL,
  story TEXT NOT NULL,
  mood TEXT NOT NULL DEFAULT 'happy', -- 'happy' | 'romantic' | 'travel' | 'nostalgic' | 'funny' | 'cozy'
  location TEXT DEFAULT '',
  cover_image_url TEXT DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Bảng lưu trữ media (Ảnh/Video) của từng kỷ niệm
CREATE TABLE IF NOT EXISTS memory_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  memory_id UUID NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
  media_url TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Cấp quyền truy cập bảng cho role anon (chỉ đọc) & authenticated (Admin) + Bật Row Level Security (RLS)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.site_settings, public.memories, public.memory_media TO anon;
GRANT ALL ON TABLE public.site_settings, public.memories, public.memory_media TO authenticated;

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_media ENABLE ROW LEVEL SECURITY;

-- Policy cho Public (Chỉ đọc - Read-only)
DROP POLICY IF EXISTS "Public read settings" ON site_settings;
CREATE POLICY "Public read settings"
  ON site_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Public read published memories" ON memories;
CREATE POLICY "Public read published memories"
  ON memories FOR SELECT
  USING (is_published = true);

DROP POLICY IF EXISTS "Public read media of published memories" ON memory_media;
CREATE POLICY "Public read media of published memories"
  ON memory_media FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM memories
      WHERE memories.id = memory_media.memory_id
        AND memories.is_published = true
    )
  );

-- Policy cho Admin (Chỉ tài khoản đã đăng nhập mới có toàn quyền)
DROP POLICY IF EXISTS "Admin full access settings" ON site_settings;
CREATE POLICY "Admin full access settings"
  ON site_settings FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin full access memories" ON memories;
CREATE POLICY "Admin full access memories"
  ON memories FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin full access media" ON memory_media;
CREATE POLICY "Admin full access media"
  ON memory_media FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- 5. Storage Bucket cho ảnh & video kỷ niệm (diary-media)
INSERT INTO storage.buckets (id, name, public)
VALUES ('diary-media', 'diary-media', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public view diary media" ON storage.objects;
CREATE POLICY "Public view diary media"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'diary-media');

DROP POLICY IF EXISTS "Admin upload diary media" ON storage.objects;
CREATE POLICY "Admin upload diary media"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'diary-media' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin update diary media" ON storage.objects;
CREATE POLICY "Admin update diary media"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'diary-media' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Admin delete diary media" ON storage.objects;
CREATE POLICY "Admin delete diary media"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'diary-media' AND auth.role() = 'authenticated');
