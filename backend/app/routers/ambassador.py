"""Ambassador endpoints: own referrals (no contact details), anonymous leaderboard counts, system nudges."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..common import amb_json, get_setting, iso
from ..db import get_db
from ..models import Ambassador, Application, Message
from ..security import ambassador_user

router = APIRouter(prefix="/api/ambassador")


def _mine(a: Application) -> dict:
    i = a.info
    return {"id": a.ref, "ref": a.ref, "submittedAt": iso(a.submitted_at), "pathway": a.pathway, "sprint": a.sprint,
            "lastActive": a.last_active, "info": {"nameAr": i.get("nameAr"), "nameEn": i.get("nameEn"), "gender": i.get("gender"), "referral": a.referral}}


@router.get("/bootstrap")
def bootstrap(t: dict = Depends(ambassador_user), db: Session = Depends(get_db)):
    code = t["s"]
    apps = db.scalars(select(Application).where(Application.referral.is_not(None))).all()
    sent: dict[str, str] = {}
    nudge_days: set[str] = set()
    for m in db.scalars(select(Message).where(Message.from_role == "ambassador", Message.by == code).order_by(Message.at)):
        sent[m.ref] = iso(m.at)
        nudge_days.add(m.at.date().isoformat())
    return {
        "code": code,
        "mine": [_mine(a) for a in apps if a.referral == code],
        # other ambassadors' referrals: only what the leaderboard needs
        "board": [{"referral": a.referral, "sprint": a.sprint, "day": a.submitted_at.date().isoformat()} for a in apps if a.referral != code],
        "sent": sent,
        "nudgeDays": sorted(nudge_days),
        "ambassadors": [amb_json(a) for a in db.scalars(select(Ambassador).where(Ambassador.active.is_(True)).order_by(Ambassador.code))],
        "showDemo": get_setting(db, "settings", {}).get("showDemo", True),
    }


class Nudge(BaseModel):
    ref: str
    text: str


class NudgeIn(BaseModel):
    items: list[Nudge]


@router.post("/nudge")
def nudge(body: NudgeIn, t: dict = Depends(ambassador_user), db: Session = Depends(get_db)):
    code, sent = t["s"], []
    if not db.get(Ambassador, code):
        return {"sent": []}
    for n in body.items:
        a = db.get(Application, n.ref)
        if a and a.referral != code:
            continue  # only your own applicants
        db.add(Message(ref=n.ref, from_role="ambassador", by=code, text=n.text))
        sent.append(n.ref)
    db.commit()
    return {"sent": sent}
