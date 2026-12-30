import os
from pathlib import Path

# Load backend/.env without an extra dependency (KEY=VALUE lines; real env vars win).
_env = Path(__file__).resolve().parent.parent / ".env"
if _env.exists():
    for line in _env.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())

DATABASE_URL = os.environ.get("DATABASE_URL", "postgresql+psycopg://localhost:5432/nomu")
SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-secret")
STAFF_INITIAL_PASSWORD = os.environ.get("STAFF_INITIAL_PASSWORD", "nomu2026")
CORS_ORIGINS = [o.strip() for o in os.environ.get("CORS_ORIGINS", "http://localhost:5224").split(",") if o.strip()]

TOKEN_MAX_AGE = 60 * 60 * 12          # staff / ambassador sessions: 12 hours
MAX_UPLOAD = 60 * 1024 * 1024         # intro videos up to 60 MB; documents are checked smaller
ALLOWED_UPLOADS = {".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".mp4", ".mov", ".webm", ".m4v"}
