// ============================================================================
// CẤU HÌNH SUPABASE CHO GITHUB PAGES
// 1. Tạo project miễn phí tại https://supabase.com
// 2. Chạy file supabase/schema.sql trong Supabase SQL Editor
// 3. Vào Project Settings -> API, copy Project URL và anon public key dán vào đây:
// ============================================================================
window.LOVE_DIARY_CONFIG = {
  SUPABASE_URL: "",      // vd: "https://abcdefghijkl.supabase.co"
  SUPABASE_ANON_KEY: "", // vd: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
};

// Demo fallback data (hiển thị trước khi bạn điền Supabase URL & Key)
window.LOVE_DIARY_DEMO_DATA = {
  settings: {
    id: 1,
    couple_name: "Lâm & Huyền",
    start_date: "2024-02-14",
    hero_subtitle: "Lưu giữ từng khoảnh khắc dịu dàng trên hành trình của chúng mình",
    hero_image_url: "./assets/demo/hero.jpg",
    passcode_enabled: false,
    passcode: "",
  },
  memories: [
    {
      id: "demo-dalat",
      anniversary_date: "2025-11-18",
      title: "Buổi sáng săn mây và tách cà phê ấm ở Đà Lạt",
      story:
        "5 giờ sáng trời Đà Lạt lạnh buốt, hai đứa co ro chạy xe máy qua con dốc đầy sương mù chỉ để kịp ngồi ngoài ban công gỗ của quán cà phê nhỏ nhìn thung lũng thông thức giấc.\n\n**Khoảnh khắc đáng nhớ nhất:** Khi nắng sớm vừa xuyên qua lớp sương, tay em vẫn còn lạnh nhưng nụ cười thì ấm hơn cả hai ly latte trên bàn. Chúng mình đã ngồi đó gần ba tiếng đồng hồ, chẳng vội đi đâu cả, chỉ nghe nhạc acoustic khe khẽ và kể nhau nghe mấy chuyện vu vơ.\n\nHẹn nhau mùa đông năm sau sẽ quay lại đúng chiếc bàn gỗ này nhé.",
      mood: "travel",
      location: "Đà Lạt, Lâm Đồng",
      cover_image_url: "./assets/demo/dalat.jpg",
      is_published: true,
      memory_media: [
        { id: "m1", media_url: "./assets/demo/dalat.jpg", media_type: "image", sort_order: 0 },
        { id: "m2", media_url: "./assets/demo/hero.jpg", media_type: "image", sort_order: 1 },
      ],
    },
    {
      id: "demo-phuquoc",
      anniversary_date: "2025-07-04",
      title: "Hoàng hôn màu san hô trên bãi biển Phú Quốc",
      story:
        "Cả buổi chiều hai đứa tự chuẩn bị một tấm khăn linen, hai ly nước mát và dây đèn vàng nhỏ xíu để đón hoàng hôn ở góc biển vắng người nhất.\n\nBầu trời hôm đó chuyển dần từ vàng mật sang hồng san hô rồi tím dịu, phản chiếu xuống mặt nước yên bình đến lạ. Em bảo đây là buổi chiều **bình yên nhất của mùa hè**, còn anh thì chỉ mong thời gian trôi chậm lại thêm một chút nữa thôi.",
      mood: "romantic",
      location: "Bãi Sao, Phú Quốc",
      cover_image_url: "./assets/demo/beach.jpg",
      is_published: true,
      memory_media: [
        { id: "m3", media_url: "./assets/demo/beach.jpg", media_type: "image", sort_order: 0 },
      ],
    },
    {
      id: "demo-hanoi",
      anniversary_date: "2024-10-12",
      title: "Chiều mưa thu trú chân ở quán nhỏ phố cổ",
      story:
        "Cơn mưa bất chợt lúc tan tầm làm kế hoạch đi dạo hồ Gươm bị hủy phút chót. Thế là hai đứa tấp đại vào một quán trà cũ có khung cửa kính nhìn thẳng ra con phố nhỏ.\n\nNgoài kia đèn đường loang lổ qua những giọt mưa, còn bên trong chỉ có mùi trà hoa cúc ấm nóng và cuốn sổ tay nhỏ hai đứa cùng viết danh sách *100 điều muốn làm cùng nhau*.\n\nHóa ra những buổi hẹn không theo kế hoạch lại là những buổi hẹn nhớ lâu nhất.",
      mood: "nostalgic",
      location: "Phố Cổ, Hà Nội",
      cover_image_url: "./assets/demo/hanoi-rain.jpg",
      is_published: true,
      memory_media: [
        { id: "m4", media_url: "./assets/demo/hanoi-rain.jpg", media_type: "image", sort_order: 0 },
      ],
    },
  ],
};

window.DiarySupabase = (() => {
  const cfg = window.LOVE_DIARY_CONFIG || {};
  const isConfigured =
    Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_URL.startsWith("http")) &&
    Boolean(cfg.SUPABASE_ANON_KEY && cfg.SUPABASE_ANON_KEY.length > 20);

  let client = null;
  function getClient() {
    if (!isConfigured) return null;
    if (!client && window.supabase) {
      client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
    }
    return client;
  }

  function resolveAssetUrl(url, prefix = "./") {
    if (!url) return "";
    if (/^https?:\/\//i.test(url) || url.startsWith("data:")) return url;
    if (url.startsWith("./assets/")) return prefix + url.slice(2);
    if (url.startsWith("/static/")) return prefix + "assets/" + url.slice(8);
    return url;
  }

  return {
    isConfigured,
    getClient,
    resolveAssetUrl,
  };
})();
