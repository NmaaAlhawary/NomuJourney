"""Applicant-facing endpoints: config, uploads, submitting / updating an application, status, sign-in."""
import secrets
import string
import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, Header, HTTPException, Response, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from ..common import app_json, decision_json, get_setting, iso, log, message_json, staff_json
from ..config import ALLOWED_UPLOADS, MAX_UPLOAD
from ..db import get_db
from ..models import Ambassador, Application, Decision, Message, Staff, StoredFile
from ..security import check_password, make_token, read_token

router = APIRouter(prefix="/api")


@router.get("/health")
def health():
    return {"ok": True}


@router.get("/config")
def config(db: Session = Depends(get_db)):
    """Public config the apply site needs (the editable interest quiz)."""
    return {"quiz": get_setting(db, "quiz")}


# ---------- sign-in ----------
class StaffLogin(BaseModel):
    email: str
    password: str


@router.post("/auth/staff")
def staff_login(body: StaffLogin, db: Session = Depends(get_db)):
    s = db.get(Staff, body.email.strip().lower())
    if not s or not check_password(body.password, s.password_hash):
        raise HTTPException(401, "Wrong email or password")
    return {"token": make_token("staff", s.email, role=s.role, uni=s.uni), "staff": staff_json(s)}


class AmbLogin(BaseModel):
    code: str


@router.post("/auth/ambassador")
def ambassador_login(body: AmbLogin, db: Session = Depends(get_db)):
    a = db.get(Ambassador, body.code.strip().upper())
    if not a or not a.active:
        raise HTTPException(401, "Unknown ambassador code")
    return {"token": make_token("amb", a.code)}


# ---------- uploads ----------
@router.post("/uploads")
async def upload(file: UploadFile = File(...), db: Session = Depends(get_db)):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_UPLOADS:
        raise HTTPException(415, "File type not allowed")
    data = await file.read()
    limit = MAX_UPLOAD if ext in {".mp4", ".mov", ".webm", ".m4v"} else 5 * 1024 * 1024
    if len(data) > limit:
        raise HTTPException(413, "File too large")
    key = f"tmp/{uuid.uuid4().hex}"
    db.add(StoredFile(key=key, name=file.filename or "file", content_type=file.content_type or "application/octet-stream", size=len(data), data=data))
    db.commit()
    return {"key": key, "name": file.filename, "size": len(data), "type": file.content_type}


def _claim(db: Session, ref: str, f: dict | None) -> dict | None:
    """Move a just-uploaded file (tmp/…) under the application's reference."""
    if not f or not isinstance(f, dict) or not str(f.get("key", "")).startswith("tmp/"):
        return f
    row = db.get(StoredFile, f["key"])
    if not row:
        return f
    new = f"{ref}/{f['key'][4:]}"
    db.execute(update(StoredFile).where(StoredFile.key == f["key"]).values(key=new))
    return {**f, "key": new}


def _claim_all(db: Session, ref: str, info: dict, submission: dict | None):
    info = dict(info)
    info["cv"] = _claim(db, ref, info.get("cv"))
    info["certs"] = [_claim(db, ref, c) for c in info.get("certs") or []]
    if submission and submission.get("kind") == "video":
        submission = {**submission, "file": _claim(db, ref, submission.get("file"))}
    return info, submission


@router.get("/files/{key:path}")
def get_file(key: str, authorization: str | None = Header(None), db: Session = Depends(get_db)):
    """Staff can open any file; an applicant (token from /status) only their own."""
    t = read_token(authorization)
    allowed = t and (t.get("k") == "staff" or (t.get("k") == "applicant" and key.startswith(t.get("s", "") + "/")))
    if not allowed:
        raise HTTPException(401, "Not allowed")
    f = db.get(StoredFile, key)
    if not f:
        raise HTTPException(404, "File not found")
    return Response(f.data, media_type=f.content_type, headers={"Content-Disposition": f'inline; filename="{f.name}"'})


# ---------- applications ----------
class AppIn(BaseModel):
    nid: str = Field(pattern=r"^\d{10}$")
    info: dict
    quiz: dict | None = None
    pathway: str
    consents: dict | None = None
    submission: dict | None = None


def _new_ref(db: Session) -> str:
    while True:
        ref = "NOMU-26-" + "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(5))
        if not db.get(Application, ref):
            return ref


@router.get("/applications/nid-exists")
def nid_exists(nid: str, except_ref: str | None = None, db: Session = Depends(get_db)):
    q = select(Application.ref).where(Application.nid == nid)
    if except_ref:
        q = q.where(Application.ref != except_ref)
    return {"exists": db.scalar(q.limit(1)) is not None}


@router.post("/applications", status_code=201)
def create_application(body: AppIn, db: Session = Depends(get_db)):
    if db.scalar(select(Application.ref).where(Application.nid == body.nid).limit(1)):
        raise HTTPException(409, "This national ID has already applied")
    ref = _new_ref(db)
    info, submission = _claim_all(db, ref, body.info, body.submission)
    a = Application(ref=ref, nid=body.nid, info=info, quiz=body.quiz, pathway=body.pathway, consents=body.consents,
                    submission=submission, referral=(info.get("referral") or "").upper() or None)
    db.add(a)
    log(db, "applied", ref, "", "applicant")
    db.commit()
    return app_json(a)


@router.put("/applications/{ref}")
def resubmit(ref: str, body: AppIn, db: Session = Depends(get_db)):
    """The applicant re-sends after the team asked for an update: replace, clear the request, log it."""
    a = db.get(Application, ref)
    if not a or a.nid != body.nid:
        raise HTTPException(404, "No application matches this reference and national ID")
    info, submission = _claim_all(db, ref, body.info, body.submission)
    a.info, a.quiz, a.pathway, a.consents = info, body.quiz, body.pathway, body.consents
    a.submission = submission or a.submission
    a.referral = (info.get("referral") or "").upper() or None
    a.updated_at = datetime.now(timezone.utc)
    db.execute(delete(Decision).where(Decision.app_id == ref))
    log(db, "updated", ref, "", "applicant")
    db.commit()
    return app_json(a)


class StatusIn(BaseModel):
    ref: str
    nid: str
    demo_id: str | None = None  # example applicants live in the browser; their staff data lives here


@router.post("/status")
def status(body: StatusIn, db: Session = Depends(get_db)):
    ref = body.ref.strip().upper()
    a = db.get(Application, ref)
    if a and a.nid == body.nid.strip():
        app_id, out_app = ref, app_json(a)
    elif not a and body.demo_id and body.demo_id.startswith("D"):
        app_id, out_app = body.demo_id, None
    else:
        raise HTTPException(404, "No application matches this reference and national ID")
    msgs = db.scalars(select(Message).where(Message.ref == ref).order_by(Message.at)).all()
    out = {"application": out_app, "decision": decision_json(db.get(Decision, app_id)), "messages": [message_json(m) for m in msgs],
           "token": make_token("applicant", ref)}
    db.execute(update(Message).where(Message.ref == ref, Message.read.is_(False)).values(read=True))
    db.commit()
    return out
