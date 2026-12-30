"""Selection-team endpoints. `by` always comes from the signed token, never from the request body."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from ..common import UNI_PREFIX, amb_json, app_json, decision_json, get_setting, iso, log, message_json, put_setting, staff_json
from ..db import get_db
from ..models import Ambassador, Application, AppTags, Decision, LogEntry, Message, Note, Rating, Staff
from ..security import hash_password, staff_admin, staff_editor, staff_user

router = APIRouter(prefix="/api/admin")
DECISIONS = {"accept", "waitlist", "notnow", "update"}


@router.get("/bootstrap")
def bootstrap(t: dict = Depends(staff_user), db: Session = Depends(get_db)):
    """Everything the dashboard reads, in one round trip."""
    notes: dict[str, list] = {}
    for n in db.scalars(select(Note).order_by(Note.at)):
        notes.setdefault(n.app_id, []).append({"text": n.text, "by": n.by, "at": iso(n.at)})
    inbox: dict[str, list] = {}
    for m in db.scalars(select(Message).order_by(Message.at)):
        inbox.setdefault(m.ref, []).append(message_json(m))
    return {
        "me": {"email": t["s"], "role": t.get("role"), "uni": t.get("uni")},
        "applications": [app_json(a) for a in db.scalars(select(Application).order_by(Application.submitted_at))],
        "decisions": {d.app_id: decision_json(d) for d in db.scalars(select(Decision))},
        "notes": notes,
        "ratings": {r.app_id: {"v": r.v, "by": r.by, "at": iso(r.at)} for r in db.scalars(select(Rating))},
        "tags": {x.app_id: x.tags for x in db.scalars(select(AppTags)) if x.tags},
        "log": [{"type": e.type, "id": e.app_id, "detail": e.detail, "by": e.by, "at": iso(e.at)}
                for e in db.scalars(select(LogEntry).order_by(LogEntry.at.desc()).limit(500))],
        "inbox": inbox,
        "settings": get_setting(db, "settings", {}),
        "templates": get_setting(db, "templates", {}),
        "quiz": get_setting(db, "quiz"),
        "staff": [staff_json(s) for s in db.scalars(select(Staff).order_by(Staff.email))],
        "ambassadors": [amb_json(a) for a in db.scalars(select(Ambassador).order_by(Ambassador.code))],
    }


# ---------- decisions ----------
class DecisionIn(BaseModel):
    decision: str | None
    note: str = ""
    fields: list[str] | None = None
    silent: bool = False


def _decide(db: Session, app_id: str, body: DecisionIn, by: str):
    if body.decision and body.decision not in DECISIONS:
        raise HTTPException(422, "Unknown decision")
    d = db.get(Decision, app_id)
    if body.decision:
        if not d:
            d = Decision(app_id=app_id)
            db.add(d)
        d.decision, d.note, d.fields, d.by, d.at = body.decision, body.note, body.fields, by, datetime.now(timezone.utc)
    elif d:
        db.delete(d)
    return d


@router.put("/decisions/{app_id}")
def decide(app_id: str, body: DecisionIn, t: dict = Depends(staff_editor), db: Session = Depends(get_db)):
    d = _decide(db, app_id, body, t["s"])
    if not body.silent:
        log(db, "decision" if body.decision else "clear", app_id, body.decision or "", t["s"])
    db.commit()
    return decision_json(d) if body.decision else None


class BulkDecision(BaseModel):
    ids: list[str]
    decision: str | None
    note: str = ""
    log_type: str = "bulk"


@router.post("/decisions/bulk")
def decide_bulk(body: BulkDecision, t: dict = Depends(staff_editor), db: Session = Depends(get_db)):
    for i in body.ids:
        _decide(db, i, DecisionIn(decision=body.decision, note=body.note), t["s"])
    log(db, body.log_type if body.log_type in {"bulk", "waitlist"} else "bulk", None, f"{body.decision} × {len(body.ids)}", t["s"])
    db.commit()
    return {"ok": True}


# ---------- notes, ratings, tags ----------
class NoteIn(BaseModel):
    text: str


@router.post("/notes/{app_id}")
def add_note(app_id: str, body: NoteIn, t: dict = Depends(staff_editor), db: Session = Depends(get_db)):
    if not body.text.strip():
        raise HTTPException(422, "Empty note")
    n = Note(app_id=app_id, text=body.text.strip(), by=t["s"])
    db.add(n)
    log(db, "note", app_id, "", t["s"])
    db.commit()
    return {"text": n.text, "by": n.by, "at": iso(n.at)}


class RatingIn(BaseModel):
    v: int | None


@router.put("/ratings/{app_id}")
def rate(app_id: str, body: RatingIn, t: dict = Depends(staff_editor), db: Session = Depends(get_db)):
    r = db.get(Rating, app_id)
    if body.v:
        if not 1 <= body.v <= 5:
            raise HTTPException(422, "Rating is 1–5")
        if not r:
            r = Rating(app_id=app_id)
            db.add(r)
        r.v, r.by, r.at = body.v, t["s"], datetime.now(timezone.utc)
    elif r:
        db.delete(r)
    log(db, "rating", app_id, f"{body.v}/5" if body.v else "", t["s"])
    db.commit()
    return {"v": r.v, "by": r.by, "at": iso(r.at)} if body.v else None


class TagsIn(BaseModel):
    tags: list[str]


@router.put("/tags/{app_id}")
def set_tags(app_id: str, body: TagsIn, t: dict = Depends(staff_editor), db: Session = Depends(get_db)):
    row = db.get(AppTags, app_id)
    if not row:
        row = AppTags(app_id=app_id, tags=[])
        db.add(row)
    row.tags = list(dict.fromkeys(body.tags))
    log(db, "tag", app_id, ", ".join(row.tags), t["s"])
    db.commit()
    return row.tags


class BulkTag(BaseModel):
    ids: list[str]
    tag: str


@router.post("/tags/bulk")
def bulk_tag(body: BulkTag, t: dict = Depends(staff_editor), db: Session = Depends(get_db)):
    for i in body.ids:
        row = db.get(AppTags, i)
        if not row:
            db.add(AppTags(app_id=i, tags=[body.tag]))
        elif body.tag not in row.tags:
            row.tags = [*row.tags, body.tag]
    log(db, "tag", None, f"{body.tag} × {len(body.ids)}", t["s"])
    db.commit()
    return {"ok": True}


# ---------- system messages & free-form log events ----------
class OutMsg(BaseModel):
    ref: str
    text: str


class MessagesIn(BaseModel):
    items: list[OutMsg]


@router.post("/messages")
def send_messages(body: MessagesIn, t: dict = Depends(staff_editor), db: Session = Depends(get_db)):
    rows = [Message(ref=m.ref, from_role="team", by=t["s"], text=m.text) for m in body.items if m.text.strip()]
    db.add_all(rows)
    log(db, "message", body.items[0].ref if len(body.items) == 1 else None, f"system × {len(rows)}", t["s"])
    db.commit()
    return [dict(message_json(m), ref=m.ref) for m in rows]


class LogIn(BaseModel):
    type: str
    id: str | None = None
    detail: str = ""


@router.post("/log")
def add_log(body: LogIn, t: dict = Depends(staff_user), db: Session = Depends(get_db)):
    log(db, body.type[:32], body.id, body.detail, t["s"])
    db.commit()
    return {"ok": True}


# ---------- settings, quiz, templates, team ----------
@router.put("/settings")
def save_settings(body: dict, t: dict = Depends(staff_admin), db: Session = Depends(get_db)):
    body.pop("team", None)
    put_setting(db, "settings", body)
    log(db, "settings", None, ", ".join(sorted(body)), t["s"])
    db.commit()
    return body


@router.put("/quiz")
def save_quiz(body: dict, t: dict = Depends(staff_admin), db: Session = Depends(get_db)):
    put_setting(db, "quiz", body.get("quiz"))
    log(db, "questions", None, "reset" if body.get("quiz") is None else "edited", t["s"])
    db.commit()
    return {"ok": True}


@router.put("/templates")
def save_templates(body: dict, t: dict = Depends(staff_editor), db: Session = Depends(get_db)):
    put_setting(db, "templates", body)
    db.commit()
    return body


class StaffIn(BaseModel):
    email: str
    name: str
    role: str = "reviewer"
    uni: str = "all"
    password: str | None = None


@router.put("/staff")
def save_staff(body: list[StaffIn], t: dict = Depends(staff_admin), db: Session = Depends(get_db)):
    """Replace the team list. New members need a password; existing ones keep theirs unless one is given."""
    wanted = {s.email.strip().lower(): s for s in body}
    if not any(s.role == "admin" for s in wanted.values()):
        raise HTTPException(422, "Keep at least one admin")
    current = {s.email: s for s in db.scalars(select(Staff))}
    for email, s in wanted.items():
        row = current.get(email)
        if not row:
            if not s.password or len(s.password) < 8:
                raise HTTPException(422, f"Set a password of 8+ characters for {email}")
            db.add(Staff(email=email, name=s.name, role=s.role, uni=s.uni, password_hash=hash_password(s.password)))
        else:
            row.name, row.role, row.uni = s.name, s.role, s.uni
            if s.password:
                row.password_hash = hash_password(s.password)
    for email, row in current.items():
        if email not in wanted:
            db.delete(row)
    log(db, "settings", None, "team", t["s"])
    db.commit()
    return [staff_json(s) for s in db.scalars(select(Staff).order_by(Staff.email))]


# ---------- ambassadors: add, move to another university, deactivate ----------
class AmbIn(BaseModel):
    nameAr: str
    nameEn: str = ""
    gender: str = "f"
    uni: str


def _next_code(db: Session, uni: str) -> str:
    prefix = UNI_PREFIX[uni]
    nums = [int(c.split("-")[1]) for c in db.scalars(select(Ambassador.code).where(Ambassador.code.like(f"{prefix}-%"))) if c.split("-")[1].isdigit()]
    return f"{prefix}-{(max(nums) if nums else 0) + 1:02d}"


@router.post("/ambassadors", status_code=201)
def add_ambassador(body: AmbIn, t: dict = Depends(staff_admin), db: Session = Depends(get_db)):
    if body.uni not in UNI_PREFIX or not body.nameAr.strip():
        raise HTTPException(422, "Name and university are required")
    a = Ambassador(code=_next_code(db, body.uni), name_ar=body.nameAr.strip(), name_en=body.nameEn.strip() or body.nameAr.strip(),
                   gender=body.gender if body.gender in ("f", "m") else "f", uni=body.uni)
    db.add(a)
    log(db, "ambassador", None, f"added {a.code}", t["s"])
    db.commit()
    return amb_json(a)


class AmbPatch(BaseModel):
    nameAr: str | None = None
    nameEn: str | None = None
    uni: str | None = None
    active: bool | None = None


@router.patch("/ambassadors/{code}")
def update_ambassador(code: str, body: AmbPatch, t: dict = Depends(staff_admin), db: Session = Depends(get_db)):
    a = db.get(Ambassador, code)
    if not a:
        raise HTTPException(404, "No such ambassador")
    if body.uni is not None:
        if body.uni not in UNI_PREFIX:
            raise HTTPException(422, "Unknown university")
        if body.uni != a.uni:
            log(db, "ambassador", None, f"{code} → {body.uni}", t["s"])
        a.uni = body.uni
    if body.nameAr is not None and body.nameAr.strip():
        a.name_ar = body.nameAr.strip()
    if body.nameEn is not None and body.nameEn.strip():
        a.name_en = body.nameEn.strip()
    if body.active is not None and body.active != a.active:
        a.active = body.active
        log(db, "ambassador", None, f"{code} {'on' if a.active else 'off'}", t["s"])
    db.commit()
    return amb_json(a)


@router.post("/reset")
def reset(t: dict = Depends(staff_admin), db: Session = Depends(get_db)):
    """Clear staff work (decisions, notes, ratings, tags, messages, log). Applications stay."""
    for m in (Decision, Note, Rating, AppTags, Message, LogEntry):
        db.execute(delete(m))
    db.commit()
    return {"ok": True}
