import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
import time
import urllib.parse
import uuid
from datetime import datetime, timezone
from email.parser import BytesParser
from email.policy import default as email_default_policy
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
UPLOADS_DIR = BASE_DIR / "uploads"
STATIC_DIR = BASE_DIR / "static"
TEMPLATES_DIR = BASE_DIR / "templates"
DB_PATH = DATA_DIR / "diary.db"
SECRET_PATH = DATA_DIR / ".secret"

ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@lovediary.vn").strip().lower()
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "love2026")
PORT = int(os.environ.get("PORT", "8765"))

ALLOWED_MOODS = {"happy", "romantic", "travel", "nostalgic", "funny", "cozy"}
IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
VIDEO_EXTS = {".mp4", ".mov", ".webm"}
MAX_UPLOAD_BYTES = 50 * 1024 * 1024  # 50MB

mimetypes.add_type("image/webp", ".webp")
mimetypes.add_type("video/mp4", ".mp4")
mimetypes.add_type("video/webm", ".webm")
mimetypes.add_type("video/quicktime", ".mov")


def get_secret_key() -> bytes:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if SECRET_PATH.exists():
        return SECRET_PATH.read_bytes().strip()
    key = secrets.token_hex(32).encode("utf-8")
    SECRET_PATH.write_bytes(key)
    return key


SECRET_KEY = get_secret_key()


def sign_token(payload: str) -> str:
    sig = hmac.new(SECRET_KEY, payload.encode("utf-8"), hashlib.sha256).hexdigest()
    return f"{payload}.{sig}"


def verify_token(token: str | None) -> str | None:
    if not token or "." not in token:
        return None
    payload, sig = token.rsplit(".", 1)
    expected = hmac.new(SECRET_KEY, payload.encode("utf-8"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(sig, expected):
        return None
    return payload


def create_session_token(email: str) -> str:
    exp = int(time.time()) + 60 * 60 * 24 * 7  # 7 days
    payload = f"{email}|{exp}"
    return sign_token(payload)


def verify_session_token(token: str | None) -> str | None:
    payload = verify_token(token)
    if not payload or "|" not in payload:
        return None
    email, exp_str = payload.rsplit("|", 1)
    try:
        if int(exp_str) < int(time.time()):
            return None
    except ValueError:
        return None
    return email


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_db() -> sqlite3.Connection:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def init_db() -> None:
    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    STATIC_DIR.mkdir(parents=True, exist_ok=True)
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS site_settings (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                couple_name TEXT NOT NULL DEFAULT 'Minh & An',
                start_date TEXT NOT NULL DEFAULT '2024-02-14',
                hero_subtitle TEXT DEFAULT 'Lưu giữ từng khoảnh khắc dịu dàng bên nhau',
                hero_image_url TEXT DEFAULT '/static/demo/hero.jpg',
                passcode_enabled INTEGER NOT NULL DEFAULT 0,
                passcode TEXT NOT NULL DEFAULT ''
            );

            CREATE TABLE IF NOT EXISTS memories (
                id TEXT PRIMARY KEY,
                anniversary_date TEXT NOT NULL,
                title TEXT NOT NULL,
                story TEXT NOT NULL,
                mood TEXT NOT NULL,
                location TEXT DEFAULT '',
                cover_image_url TEXT DEFAULT '',
                is_published INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS memory_media (
                id TEXT PRIMARY KEY,
                memory_id TEXT NOT NULL REFERENCES memories(id) ON DELETE CASCADE,
                media_url TEXT NOT NULL,
                media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
                sort_order INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            """
        )

        # Ensure default settings row exists
        row = conn.execute("SELECT id FROM site_settings WHERE id = 1").fetchone()
        if not row:
            conn.execute(
                """
                INSERT INTO site_settings (id, couple_name, start_date, hero_subtitle, hero_image_url, passcode_enabled, passcode)
                VALUES (1, ?, ?, ?, ?, 0, '')
                """,
                (
                    "Minh & An",
                    "2024-02-14",
                    "Lưu giữ từng khoảnh khắc dịu dàng trên hành trình của chúng mình",
                    "/static/demo/hero.jpg",
                ),
            )

        # Seed sample memories if empty
        count = conn.execute("SELECT COUNT(*) AS c FROM memories").fetchone()["c"]
        if count == 0:
            now = utc_now_iso()
            seed_memories = [
                {
                    "id": str(uuid.uuid4()),
                    "anniversary_date": "2025-11-18",
                    "title": "Buổi sáng săn mây và tách cà phê ấm ở Đà Lạt",
                    "story": (
                        "5 giờ sáng trời Đà Lạt lạnh buốt, hai đứa co ro chạy xe máy qua con dốc đầy sương mù "
                        "chỉ để kịp ngồi ngoài ban công gỗ của quán cà phê nhỏ nhìn thung lũng thông thức giấc.\n\n"
                        "**Khoảnh khắc đáng nhớ nhất:** Khi nắng sớm vừa xuyên qua lớp sương, tay em vẫn còn lạnh "
                        "nhưng nụ cười thì ấm hơn cả hai ly latte trên bàn. Chúng mình đã ngồi đó gần ba tiếng đồng hồ, "
                        "chẳng vội đi đâu cả, chỉ nghe nhạc acoustic khe khẽ và kể nhau nghe mấy chuyện vu vơ.\n\n"
                        "Hẹn nhau mùa đông năm sau sẽ quay lại đúng chiếc bàn gỗ này nhé."
                    ),
                    "mood": "travel",
                    "location": "Đà Lạt, Lâm Đồng",
                    "cover_image_url": "/static/demo/dalat.jpg",
                    "is_published": 1,
                    "media": [
                        ("/static/demo/dalat.jpg", "image", 0),
                        ("/static/demo/hero.jpg", "image", 1),
                    ],
                },
                {
                    "id": str(uuid.uuid4()),
                    "anniversary_date": "2025-07-04",
                    "title": "Hoàng hôn màu san hô trên bãi biển Phú Quốc",
                    "story": (
                        "Cả buổi chiều hai đứa tự chuẩn bị một tấm khăn linen, hai ly nước mát và dây đèn vàng nhỏ xíu "
                        "để đón hoàng hôn ở góc biển vắng người nhất.\n\n"
                        "Bầu trời hôm đó chuyển dần từ vàng mật sang hồng san hô rồi tím dịu, phản chiếu xuống mặt nước "
                        "yên bình đến lạ. Em bảo đây là buổi chiều **bình yên nhất của mùa hè**, còn anh thì chỉ mong "
                        "thời gian trôi chậm lại thêm một chút nữa thôi."
                    ),
                    "mood": "romantic",
                    "location": "Bãi Sao, Phú Quốc",
                    "cover_image_url": "/static/demo/beach.jpg",
                    "is_published": 1,
                    "media": [
                        ("/static/demo/beach.jpg", "image", 0),
                    ],
                },
                {
                    "id": str(uuid.uuid4()),
                    "anniversary_date": "2024-10-12",
                    "title": "Chiều mưa thu trú chân ở quán nhỏ phố cổ",
                    "story": (
                        "Cơn mưa bất chợt lúc tan tầm làm kế hoạch đi dạo hồ Gươm bị hủy phút chót. "
                        "Thế là hai đứa tấp đại vào một quán trà cũ có khung cửa kính nhìn thẳng ra con phố nhỏ.\n\n"
                        "Ngoài kia đèn đường loang lổ qua những giọt mưa, còn bên trong chỉ có mùi trà hoa cúc ấm nóng "
                        "và cuốn sổ tay nhỏ hai đứa cùng viết danh sách *100 điều muốn làm cùng nhau*.\n\n"
                        "Hóa ra những buổi hẹn không theo kế hoạch lại là những buổi hẹn nhớ lâu nhất."
                    ),
                    "mood": "nostalgic",
                    "location": "Phố Cổ, Hà Nội",
                    "cover_image_url": "/static/demo/hanoi-rain.jpg",
                    "is_published": 1,
                    "media": [
                        ("/static/demo/hanoi-rain.jpg", "image", 0),
                    ],
                },
                {
                    "id": str(uuid.uuid4()),
                    "anniversary_date": "2026-02-14",
                    "title": "Bản nháp: Kế hoạch bất ngờ cho kỷ niệm 2 năm",
                    "story": (
                        "Ghi chú bí mật của Admin (chưa công khai ngoài Timeline):\n\n"
                        "- Đặt bàn tối tại quán quen có nến và hoa cúc họa mi\n"
                        "- In album ảnh 2 năm yêu nhau từ những bài viết trong cuốn nhật ký này\n"
                        "- Viết thêm một bức thư tay kẹp ở trang cuối."
                    ),
                    "mood": "cozy",
                    "location": "Hà Nội",
                    "cover_image_url": "/static/demo/hero.jpg",
                    "is_published": 0,
                    "media": [
                        ("/static/demo/hero.jpg", "image", 0),
                    ],
                },
            ]

            for m in seed_memories:
                conn.execute(
                    """
                    INSERT INTO memories (id, anniversary_date, title, story, mood, location, cover_image_url, is_published, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        m["id"],
                        m["anniversary_date"],
                        m["title"],
                        m["story"],
                        m["mood"],
                        m["location"],
                        m["cover_image_url"],
                        m["is_published"],
                        now,
                        now,
                    ),
                )
                for url, mtype, order in m["media"]:
                    conn.execute(
                        """
                        INSERT INTO memory_media (id, memory_id, media_url, media_type, sort_order, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                        (str(uuid.uuid4()), m["id"], url, mtype, order, now),
                    )
            conn.commit()


def serialize_memory(conn: sqlite3.Connection, row: sqlite3.Row) -> dict:
    media_rows = conn.execute(
        """
        SELECT id, memory_id, media_url, media_type, sort_order, created_at
        FROM memory_media
        WHERE memory_id = ?
        ORDER BY sort_order ASC, created_at ASC
        """,
        (row["id"],),
    ).fetchall()
    return {
        "id": row["id"],
        "anniversary_date": row["anniversary_date"],
        "title": row["title"],
        "story": row["story"],
        "mood": row["mood"],
        "location": row["location"] or "",
        "cover_image_url": row["cover_image_url"] or "",
        "is_published": bool(row["is_published"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
        "media": [dict(mr) for mr in media_rows],
    }


def serialize_settings(row: sqlite3.Row, include_passcode: bool = False) -> dict:
    data = {
        "id": row["id"],
        "couple_name": row["couple_name"],
        "start_date": row["start_date"],
        "hero_subtitle": row["hero_subtitle"] or "",
        "hero_image_url": row["hero_image_url"] or "",
        "passcode_enabled": bool(row["passcode_enabled"]) and bool((row["passcode"] or "").strip()),
    }
    if include_passcode:
        data["passcode_enabled"] = bool(row["passcode_enabled"])
        data["passcode"] = row["passcode"] or ""
    return data


def safe_resolve_under(base: Path, rel_path: str) -> Path | None:
    clean = urllib.parse.unquote(rel_path).lstrip("/")
    candidate = (base / clean).resolve()
    try:
        candidate.relative_to(base.resolve())
    except ValueError:
        return None
    return candidate


class LoveDiaryHandler(BaseHTTPRequestHandler):
    server_version = "LoveDiaryDemo/1.0"

    def log_message(self, format: str, *args) -> None:
        # Clean concise logging
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {self.command} {self.path} -> {args[1] if len(args) > 1 else ''}")

    def parse_cookies(self) -> dict[str, str]:
        raw = self.headers.get("Cookie", "")
        jar = cookies.SimpleCookie()
        try:
            jar.load(raw)
        except cookies.CookieError:
            return {}
        return {k: v.value for k, v in jar.items()}

    def get_admin_email(self) -> str | None:
        c = self.parse_cookies()
        return verify_session_token(c.get("diary_session"))

    def is_passcode_unlocked(self, passcode: str) -> bool:
        if self.get_admin_email():
            return True
        c = self.parse_cookies()
        token = c.get("diary_passcode")
        payload = verify_token(token)
        if not payload:
            return False
        expected_hash = hashlib.sha256(passcode.encode("utf-8")).hexdigest()[:16]
        return hmac.compare_digest(payload, f"pin:{expected_hash}")

    def send_json(self, status: int, data: dict | list, extra_headers: list[tuple[str, str]] | None = None) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers:
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def send_html_file(self, filename: str, status: int = 200) -> None:
        file_path = TEMPLATES_DIR / filename
        if not file_path.exists():
            self.send_error(404, "Template not found")
            return
        body = file_path.read_bytes()
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def send_redirect(self, location: str) -> None:
        self.send_response(302)
        self.send_header("Location", location)
        self.end_headers()

    def serve_file_with_range(self, file_path: Path) -> None:
        if not file_path.exists() or not file_path.is_file():
            self.send_error(404, "File not found")
            return

        file_size = file_path.stat().st_size
        content_type, _ = mimetypes.guess_type(str(file_path))
        if not content_type:
            content_type = "application/octet-stream"

        range_header = self.headers.get("Range")
        if range_header and range_header.startswith("bytes="):
            m = re.match(r"bytes=(\d*)-(\d*)", range_header)
            if m:
                start_str, end_str = m.groups()
                start = int(start_str) if start_str else 0
                end = int(end_str) if end_str else file_size - 1
                if start >= file_size or end < start:
                    self.send_response(416)
                    self.send_header("Content-Range", f"bytes */{file_size}")
                    self.end_headers()
                    return
                end = min(end, file_size - 1)
                length = end - start + 1
                self.send_response(206)
                self.send_header("Content-Type", content_type)
                self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
                self.send_header("Content-Length", str(length))
                self.send_header("Accept-Ranges", "bytes")
                self.end_headers()
                with open(file_path, "rb") as f:
                    f.seek(start)
                    remaining = length
                    while remaining > 0:
                        chunk = f.read(min(65536, remaining))
                        if not chunk:
                            break
                        self.wfile.write(chunk)
                        remaining -= len(chunk)
                return

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(file_size))
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Cache-Control", "public, max-age=3600")
        self.end_headers()
        with open(file_path, "rb") as f:
            while True:
                chunk = f.read(65536)
                if not chunk:
                    break
                self.wfile.write(chunk)

    def read_json_body(self) -> dict | None:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 2 * 1024 * 1024:
            return None
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
            return data if isinstance(data, dict) else None
        except (ValueError, UnicodeDecodeError):
            return None

    def require_admin(self) -> str | None:
        email = self.get_admin_email()
        if not email:
            self.send_json(401, {"error": "Yêu cầu đăng nhập quản trị viên (Unauthorized)."})
            return None
        return email

    # -------------------- GET --------------------
    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        query = urllib.parse.parse_qs(parsed.query)

        # Static & uploaded files
        if path.startswith("/static/"):
            target = safe_resolve_under(STATIC_DIR, path[len("/static/"):])
            if not target:
                self.send_error(403, "Forbidden")
                return
            self.serve_file_with_range(target)
            return

        if path.startswith("/uploads/"):
            target = safe_resolve_under(UPLOADS_DIR, path[len("/uploads/"):])
            if not target:
                self.send_error(403, "Forbidden")
                return
            self.serve_file_with_range(target)
            return

        # Auth API
        if path == "/api/auth/me":
            email = self.get_admin_email()
            self.send_json(200, {"authenticated": bool(email), "email": email})
            return

        # Public API (Read-only!)
        if path == "/api/public/settings":
            with get_db() as conn:
                row = conn.execute("SELECT * FROM site_settings WHERE id = 1").fetchone()
                settings = serialize_settings(row, include_passcode=False)
                locked = settings["passcode_enabled"] and not self.is_passcode_unlocked(row["passcode"] or "")
                settings["locked"] = locked
            self.send_json(200, settings)
            return

        if path == "/api/public/memories":
            with get_db() as conn:
                srow = conn.execute("SELECT passcode_enabled, passcode FROM site_settings WHERE id = 1").fetchone()
                if srow["passcode_enabled"] and (srow["passcode"] or "").strip():
                    if not self.is_passcode_unlocked(srow["passcode"]):
                        self.send_json(403, {"error": "Cần nhập mã PIN để xem nhật ký.", "locked": True})
                        return

                clauses = ["is_published = 1"]
                params: list = []

                q = (query.get("q", [""])[0] or "").strip()
                if q:
                    clauses.append("(title LIKE ? OR location LIKE ? OR story LIKE ?)")
                    like = f"%{q}%"
                    params.extend([like, like, like])

                mood = (query.get("mood", [""])[0] or "").strip()
                if mood and mood != "all":
                    clauses.append("mood = ?")
                    params.append(mood)

                year = (query.get("year", [""])[0] or "").strip()
                if year and year != "all":
                    clauses.append("substr(anniversary_date, 1, 4) = ?")
                    params.append(year)

                sql = f"SELECT * FROM memories WHERE {' AND '.join(clauses)} ORDER BY anniversary_date DESC, created_at DESC"
                rows = conn.execute(sql, params).fetchall()

                year_rows = conn.execute(
                    "SELECT DISTINCT substr(anniversary_date, 1, 4) AS y FROM memories WHERE is_published = 1 ORDER BY y DESC"
                ).fetchall()
                years = [r["y"] for r in year_rows if r["y"]]

                memories = [serialize_memory(conn, r) for r in rows]
            self.send_json(200, {"memories": memories, "years": years})
            return

        m_pub = re.fullmatch(r"/api/public/memories/([a-zA-Z0-9_-]+)", path)
        if m_pub:
            mem_id = m_pub.group(1)
            with get_db() as conn:
                srow = conn.execute("SELECT passcode_enabled, passcode FROM site_settings WHERE id = 1").fetchone()
                if srow["passcode_enabled"] and (srow["passcode"] or "").strip():
                    if not self.is_passcode_unlocked(srow["passcode"]):
                        self.send_json(403, {"error": "Cần nhập mã PIN để xem nhật ký.", "locked": True})
                        return
                row = conn.execute(
                    "SELECT * FROM memories WHERE id = ? AND is_published = 1", (mem_id,)
                ).fetchone()
                if not row:
                    self.send_json(404, {"error": "Không tìm thấy kỷ niệm này."})
                    return
                mem = serialize_memory(conn, row)
            self.send_json(200, mem)
            return

        # Admin API (Protected!)
        if path == "/api/admin/memories":
            if not self.require_admin():
                return
            with get_db() as conn:
                rows = conn.execute(
                    "SELECT * FROM memories ORDER BY anniversary_date DESC, created_at DESC"
                ).fetchall()
                memories = [serialize_memory(conn, r) for r in rows]
            self.send_json(200, {"memories": memories})
            return

        m_adm = re.fullmatch(r"/api/admin/memories/([a-zA-Z0-9_-]+)", path)
        if m_adm:
            if not self.require_admin():
                return
            mem_id = m_adm.group(1)
            with get_db() as conn:
                row = conn.execute("SELECT * FROM memories WHERE id = ?", (mem_id,)).fetchone()
                if not row:
                    self.send_json(404, {"error": "Không tìm thấy kỷ niệm."})
                    return
                mem = serialize_memory(conn, row)
            self.send_json(200, mem)
            return

        if path == "/api/admin/settings":
            if not self.require_admin():
                return
            with get_db() as conn:
                row = conn.execute("SELECT * FROM site_settings WHERE id = 1").fetchone()
                settings = serialize_settings(row, include_passcode=True)
            self.send_json(200, settings)
            return

        # Frontend Pages & Route Protection Middleware
        if path == "/admin/login":
            if self.get_admin_email():
                self.send_redirect("/admin")
                return
            self.send_html_file("login.html")
            return

        if path == "/admin" or path.startswith("/admin/"):
            if not self.get_admin_email():
                self.send_redirect("/admin/login")
                return
            self.send_html_file("admin.html")
            return

        if path == "/" or re.fullmatch(r"/memories/[a-zA-Z0-9_-]+", path):
            self.send_html_file("public.html")
            return

        self.send_error(404, "Not Found")

    # -------------------- POST --------------------
    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/auth/login":
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Dữ liệu không hợp lệ."})
                return
            email = str(body.get("email", "")).strip().lower()
            password = str(body.get("password", ""))
            if hmac.compare_digest(email, ADMIN_EMAIL) and hmac.compare_digest(password, ADMIN_PASSWORD):
                token = create_session_token(email)
                cookie_val = f"diary_session={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={60 * 60 * 24 * 7}"
                self.send_json(200, {"ok": True, "email": email}, extra_headers=[("Set-Cookie", cookie_val)])
                return
            self.send_json(401, {"error": "Email hoặc mật khẩu không chính xác."})
            return

        if path == "/api/auth/logout":
            cookie_val = "diary_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0"
            self.send_json(200, {"ok": True}, extra_headers=[("Set-Cookie", cookie_val)])
            return

        if path == "/api/public/unlock":
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Vui lòng nhập mã PIN."})
                return
            pin = str(body.get("passcode", "")).strip()
            with get_db() as conn:
                row = conn.execute("SELECT passcode_enabled, passcode FROM site_settings WHERE id = 1").fetchone()
            expected = (row["passcode"] or "").strip()
            if not row["passcode_enabled"] or not expected or hmac.compare_digest(pin, expected):
                h = hashlib.sha256(expected.encode("utf-8")).hexdigest()[:16]
                token = sign_token(f"pin:{h}")
                cookie_val = f"diary_passcode={token}; Path=/; HttpOnly; SameSite=Lax; Max-Age={60 * 60 * 24 * 30}"
                self.send_json(200, {"ok": True}, extra_headers=[("Set-Cookie", cookie_val)])
                return
            self.send_json(401, {"error": "Mã PIN chưa đúng, thử lại nhé!"})
            return

        if path == "/api/admin/upload":
            if not self.require_admin():
                return
            self.handle_upload()
            return

        if path == "/api/admin/memories":
            if not self.require_admin():
                return
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Thiếu dữ liệu nhật ký."})
                return
            err, cleaned = self.validate_memory_payload(body)
            if err:
                self.send_json(400, {"error": err})
                return

            mem_id = str(uuid.uuid4())
            now = utc_now_iso()
            with get_db() as conn:
                conn.execute(
                    """
                    INSERT INTO memories (id, anniversary_date, title, story, mood, location, cover_image_url, is_published, created_at, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        mem_id,
                        cleaned["anniversary_date"],
                        cleaned["title"],
                        cleaned["story"],
                        cleaned["mood"],
                        cleaned["location"],
                        cleaned["cover_image_url"],
                        1 if cleaned["is_published"] else 0,
                        now,
                        now,
                    ),
                )
                for idx, item in enumerate(cleaned["media"]):
                    conn.execute(
                        """
                        INSERT INTO memory_media (id, memory_id, media_url, media_type, sort_order, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                        (str(uuid.uuid4()), mem_id, item["media_url"], item["media_type"], idx, now),
                    )
                conn.commit()
                row = conn.execute("SELECT * FROM memories WHERE id = ?", (mem_id,)).fetchone()
                result = serialize_memory(conn, row)
            self.send_json(201, result)
            return

        self.send_json(404, {"error": "Endpoint không tồn tại."})

    # -------------------- PUT / PATCH --------------------
    def do_PUT(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        if path == "/api/admin/settings":
            if not self.require_admin():
                return
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Dữ liệu không hợp lệ."})
                return
            couple_name = str(body.get("couple_name", "")).strip()
            start_date = str(body.get("start_date", "")).strip()
            hero_subtitle = str(body.get("hero_subtitle", "")).strip()
            hero_image_url = str(body.get("hero_image_url", "")).strip()
            passcode_enabled = 1 if body.get("passcode_enabled") else 0
            passcode = str(body.get("passcode", "")).strip()

            if not couple_name:
                self.send_json(400, {"error": "Tên cặp đôi không được để trống."})
                return
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", start_date):
                self.send_json(400, {"error": "Ngày bắt đầu yêu phải có định dạng YYYY-MM-DD."})
                return
            if passcode_enabled and len(passcode) < 4:
                self.send_json(400, {"error": "Mã PIN bảo vệ cần tối thiểu 4 ký tự."})
                return

            with get_db() as conn:
                conn.execute(
                    """
                    UPDATE site_settings
                    SET couple_name = ?, start_date = ?, hero_subtitle = ?, hero_image_url = ?, passcode_enabled = ?, passcode = ?
                    WHERE id = 1
                    """,
                    (couple_name, start_date, hero_subtitle, hero_image_url, passcode_enabled, passcode),
                )
                conn.commit()
                row = conn.execute("SELECT * FROM site_settings WHERE id = 1").fetchone()
                settings = serialize_settings(row, include_passcode=True)
            self.send_json(200, settings)
            return

        m_adm = re.fullmatch(r"/api/admin/memories/([a-zA-Z0-9_-]+)", path)
        if m_adm:
            if not self.require_admin():
                return
            mem_id = m_adm.group(1)
            body = self.read_json_body()
            if not body:
                self.send_json(400, {"error": "Thiếu dữ liệu cập nhật."})
                return
            err, cleaned = self.validate_memory_payload(body)
            if err:
                self.send_json(400, {"error": err})
                return

            now = utc_now_iso()
            with get_db() as conn:
                exists = conn.execute("SELECT id FROM memories WHERE id = ?", (mem_id,)).fetchone()
                if not exists:
                    self.send_json(404, {"error": "Không tìm thấy kỷ niệm để cập nhật."})
                    return
                conn.execute(
                    """
                    UPDATE memories
                    SET anniversary_date = ?, title = ?, story = ?, mood = ?, location = ?,
                        cover_image_url = ?, is_published = ?, updated_at = ?
                    WHERE id = ?
                    """,
                    (
                        cleaned["anniversary_date"],
                        cleaned["title"],
                        cleaned["story"],
                        cleaned["mood"],
                        cleaned["location"],
                        cleaned["cover_image_url"],
                        1 if cleaned["is_published"] else 0,
                        now,
                        mem_id,
                    ),
                )
                conn.execute("DELETE FROM memory_media WHERE memory_id = ?", (mem_id,))
                for idx, item in enumerate(cleaned["media"]):
                    conn.execute(
                        """
                        INSERT INTO memory_media (id, memory_id, media_url, media_type, sort_order, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)
                        """,
                        (str(uuid.uuid4()), mem_id, item["media_url"], item["media_type"], idx, now),
                    )
                conn.commit()
                row = conn.execute("SELECT * FROM memories WHERE id = ?", (mem_id,)).fetchone()
                result = serialize_memory(conn, row)
            self.send_json(200, result)
            return

        self.send_json(404, {"error": "Endpoint không tồn tại."})

    def do_PATCH(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        m_toggle = re.fullmatch(r"/api/admin/memories/([a-zA-Z0-9_-]+)/publish", path)
        if m_toggle:
            if not self.require_admin():
                return
            mem_id = m_toggle.group(1)
            body = self.read_json_body()
            if body is None or "is_published" not in body:
                self.send_json(400, {"error": "Thiếu trạng thái is_published."})
                return
            is_pub = 1 if body["is_published"] else 0
            with get_db() as conn:
                cur = conn.execute(
                    "UPDATE memories SET is_published = ?, updated_at = ? WHERE id = ?",
                    (is_pub, utc_now_iso(), mem_id),
                )
                if cur.rowcount == 0:
                    self.send_json(404, {"error": "Không tìm thấy kỷ niệm."})
                    return
                conn.commit()
                row = conn.execute("SELECT * FROM memories WHERE id = ?", (mem_id,)).fetchone()
                result = serialize_memory(conn, row)
            self.send_json(200, result)
            return

        self.send_json(404, {"error": "Endpoint không tồn tại."})

    # -------------------- DELETE --------------------
    def do_DELETE(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path

        m_adm = re.fullmatch(r"/api/admin/memories/([a-zA-Z0-9_-]+)", path)
        if m_adm:
            if not self.require_admin():
                return
            mem_id = m_adm.group(1)
            with get_db() as conn:
                cur = conn.execute("DELETE FROM memories WHERE id = ?", (mem_id,))
                if cur.rowcount == 0:
                    self.send_json(404, {"error": "Không tìm thấy kỷ niệm để xóa."})
                    return
                conn.commit()
            self.send_json(200, {"ok": True, "deleted_id": mem_id})
            return

        self.send_json(404, {"error": "Endpoint không tồn tại."})

    # -------------------- Helpers --------------------
    def validate_memory_payload(self, body: dict) -> tuple[str | None, dict]:
        anniversary_date = str(body.get("anniversary_date", "")).strip()
        title = str(body.get("title", "")).strip()
        story = str(body.get("story", "")).strip()
        mood = str(body.get("mood", "happy")).strip()
        location = str(body.get("location", "")).strip()
        cover_image_url = str(body.get("cover_image_url", "")).strip()
        is_published = bool(body.get("is_published", True))
        raw_media = body.get("media", [])

        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", anniversary_date):
            return "Ngày kỷ niệm không hợp lệ (YYYY-MM-DD).", {}
        if not title or len(title) > 200:
            return "Tiêu đề không được để trống (tối đa 200 ký tự).", {}
        if not story:
            return "Nội dung câu chuyện không được để trống.", {}
        if mood not in ALLOWED_MOODS:
            return "Tâm trạng không hợp lệ.", {}

        media_list: list[dict] = []
        if isinstance(raw_media, list):
            for item in raw_media:
                if not isinstance(item, dict):
                    continue
                url = str(item.get("media_url", "")).strip()
                mtype = str(item.get("media_type", "image")).strip()
                if url and mtype in ("image", "video"):
                    media_list.append({"media_url": url, "media_type": mtype})

        if not cover_image_url:
            for item in media_list:
                if item["media_type"] == "image":
                    cover_image_url = item["media_url"]
                    break

        return None, {
            "anniversary_date": anniversary_date,
            "title": title,
            "story": story,
            "mood": mood,
            "location": location,
            "cover_image_url": cover_image_url,
            "is_published": is_published,
            "media": media_list,
        }

    def handle_upload(self) -> None:
        content_type = self.headers.get("Content-Type", "")
        if "multipart/form-data" not in content_type:
            self.send_json(400, {"error": "Cần gửi dữ liệu dạng multipart/form-data."})
            return

        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            self.send_json(400, {"error": "File trống."})
            return
        if length > MAX_UPLOAD_BYTES * 3:
            self.send_json(413, {"error": "Tổng dung lượng tải lên vượt quá giới hạn."})
            return

        raw_body = self.rfile.read(length)
        header_bytes = f"Content-Type: {content_type}\r\nMIME-Version: 1.0\r\n\r\n".encode("utf-8")
        msg = BytesParser(policy=email_default_policy).parsebytes(header_bytes + raw_body)

        uploaded: list[dict] = []
        for part in msg.iter_parts():
            filename = part.get_filename()
            if not filename:
                continue
            ext = Path(filename).suffix.lower()
            if ext in IMAGE_EXTS:
                media_type = "image"
            elif ext in VIDEO_EXTS:
                media_type = "video"
            else:
                self.send_json(
                    400,
                    {"error": f"Định dạng file '{ext}' không được hỗ trợ. Hỗ trợ ảnh (.jpg, .png, .webp) và video (.mp4, .mov, .webm)."},
                )
                return

            payload = part.get_payload(decode=True)
            if not payload:
                continue
            if len(payload) > MAX_UPLOAD_BYTES:
                self.send_json(413, {"error": f"File '{filename}' vượt quá 50MB."})
                return

            safe_name = f"{uuid.uuid4().hex}{ext}"
            dest = UPLOADS_DIR / safe_name
            dest.write_bytes(payload)
            uploaded.append(
                {
                    "media_url": f"/uploads/{safe_name}",
                    "media_type": media_type,
                    "original_name": filename,
                }
            )

        if not uploaded:
            self.send_json(400, {"error": "Không tìm thấy file hợp lệ trong yêu cầu tải lên."})
            return

        self.send_json(201, {"files": uploaded})


def main() -> None:
    init_db()
    server = ThreadingHTTPServer(("127.0.0.1", PORT), LoveDiaryHandler)
    print(f"Love Diary Demo running at http://127.0.0.1:{PORT}")
    print(f"Admin Login: http://127.0.0.1:{PORT}/admin/login  ({ADMIN_EMAIL} / {ADMIN_PASSWORD})")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        server.server_close()


if __name__ == "__main__":
    main()
