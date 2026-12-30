"""Shared helpers: JSON shapes the frontend expects, logging, settings and first-run seeding."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from .config import STAFF_INITIAL_PASSWORD
from .models import Application, Decision, LogEntry, Message, Setting, Staff
from .security import hash_password

SEED_STAFF = [
    ("selection@htux.org", "Selection lead", "admin", "all"),
    ("ttu@htux.org", "TTU activation team", "reviewer", "ttu"),
    ("mutah@htux.org", "Mutah activation team", "reviewer", "mutah"),
    ("ahu@htux.org", "AHU activation team", "reviewer", "ahu"),
]


def iso(d):
    return d.isoformat().replace("+00:00", "Z") if d else None


def app_json(a: Application) -> dict:
    return {
        "id": a.ref, "ref": a.ref, "nid": a.nid, "submittedAt": iso(a.submitted_at), "updatedAt": iso(a.updated_at),
        "info": a.info, "quiz": a.quiz, "pathway": a.pathway, "consents": a.consents, "submission": a.submission,
        "sprint": a.sprint, "lastActive": a.last_active,
    }


def decision_json(d: Decision | None) -> dict | None:
    if not d:
        return None
    out = {"decision": d.decision, "note": d.note, "by": d.by, "at": iso(d.at)}
    if d.fields:
        out["fields"] = d.fields
    return out


def message_json(m: Message) -> dict:
    return {"id": m.id, "from": m.from_role, "by": m.by, "text": m.text, "at": iso(m.at), "read": m.read}


def staff_json(s: Staff) -> dict:
    return {"email": s.email, "name": s.name, "role": s.role, "uni": s.uni}


def log(db: Session, type_: str, app_id: str | None, detail: str, by: str):
    db.add(LogEntry(type=type_, app_id=app_id, detail=detail or "", by=by))


def get_setting(db: Session, key: str, default=None):
    s = db.get(Setting, key)
    return s.value if s else default


def put_setting(db: Session, key: str, value):
    s = db.get(Setting, key)
    if value is None:
        if s:
            db.delete(s)
    elif s:
        s.value = value
    else:
        db.add(Setting(key=key, value=value))


def seed(db: Session):
    if db.scalar(select(Staff).limit(1)) is None:
        for email, name, role, uni in SEED_STAFF:
            db.add(Staff(email=email, name=name, role=role, uni=uni, password_hash=hash_password(STAFF_INITIAL_PASSWORD)))
        db.commit()
