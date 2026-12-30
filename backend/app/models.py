"""Tables. `app_id` is the application reference for real applications (NOMU-26-XXXXX) and the
seeded id (D001…) for the example applicants the dashboard generates, so staff actions on both persist."""
from datetime import datetime, timezone

from sqlalchemy import Boolean, DateTime, Integer, LargeBinary, String, Text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.orm import Mapped, mapped_column

from .db import Base


def now():
    return datetime.now(timezone.utc)


class Application(Base):
    __tablename__ = "applications"
    ref: Mapped[str] = mapped_column(String(32), primary_key=True)
    nid: Mapped[str] = mapped_column(String(10), index=True)
    submitted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    updated_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    info: Mapped[dict] = mapped_column(JSONB)
    quiz: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    pathway: Mapped[str] = mapped_column(String(64))
    consents: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    submission: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    sprint: Mapped[int] = mapped_column(Integer, default=0)
    last_active: Mapped[int] = mapped_column(Integer, default=0)
    referral: Mapped[str | None] = mapped_column(String(16), index=True, nullable=True)


class Decision(Base):
    __tablename__ = "decisions"
    app_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    decision: Mapped[str] = mapped_column(String(16))
    note: Mapped[str] = mapped_column(Text, default="")
    fields: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    by: Mapped[str] = mapped_column(String(120))
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Note(Base):
    __tablename__ = "notes"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    app_id: Mapped[str] = mapped_column(String(32), index=True)
    text: Mapped[str] = mapped_column(Text)
    by: Mapped[str] = mapped_column(String(120))
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class Rating(Base):
    __tablename__ = "ratings"
    app_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    v: Mapped[int] = mapped_column(Integer)
    by: Mapped[str] = mapped_column(String(120))
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class AppTags(Base):
    __tablename__ = "app_tags"
    app_id: Mapped[str] = mapped_column(String(32), primary_key=True)
    tags: Mapped[list[str]] = mapped_column(ARRAY(String(24)), default=list)


class LogEntry(Base):
    __tablename__ = "activity_log"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    type: Mapped[str] = mapped_column(String(32))
    app_id: Mapped[str | None] = mapped_column(String(32), nullable=True)
    detail: Mapped[str] = mapped_column(Text, default="")
    by: Mapped[str] = mapped_column(String(120))
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now, index=True)


class Message(Base):
    """System messages to an applicant (from an ambassador or the selection team), read on the status page."""
    __tablename__ = "messages"
    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    ref: Mapped[str] = mapped_column(String(32), index=True)
    from_role: Mapped[str] = mapped_column(String(16))
    by: Mapped[str] = mapped_column(String(120))
    text: Mapped[str] = mapped_column(Text)
    at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
    read: Mapped[bool] = mapped_column(Boolean, default=False)


class Setting(Base):
    """Key/value JSON: 'settings' (seats, thresholds, dates, reach targets), 'quiz', 'templates'."""
    __tablename__ = "settings"
    key: Mapped[str] = mapped_column(String(32), primary_key=True)
    value: Mapped[dict | list] = mapped_column(JSONB)


class Staff(Base):
    __tablename__ = "staff"
    email: Mapped[str] = mapped_column(String(120), primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(16), default="reviewer")  # admin | reviewer | viewer
    uni: Mapped[str] = mapped_column(String(16), default="all")
    password_hash: Mapped[str] = mapped_column(String(256))


class Ambassador(Base):
    """Student ambassadors: a referral code per person, assigned to one university."""
    __tablename__ = "ambassadors"
    code: Mapped[str] = mapped_column(String(16), primary_key=True)
    name_ar: Mapped[str] = mapped_column(String(120))
    name_en: Mapped[str] = mapped_column(String(120))
    gender: Mapped[str] = mapped_column(String(1), default="f")
    uni: Mapped[str] = mapped_column(String(16), index=True)
    active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)


class StoredFile(Base):
    __tablename__ = "files"
    key: Mapped[str] = mapped_column(String(80), primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    content_type: Mapped[str] = mapped_column(String(120))
    size: Mapped[int] = mapped_column(Integer)
    data: Mapped[bytes] = mapped_column(LargeBinary)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=now)
