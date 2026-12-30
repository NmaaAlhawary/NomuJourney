"""Password hashing (stdlib scrypt) and signed session tokens (itsdangerous)."""
import base64
import hashlib
import hmac
import os
import re

from fastapi import Depends, Header, HTTPException
from itsdangerous import BadSignature, SignatureExpired, URLSafeTimedSerializer

from .config import SECRET_KEY, TOKEN_MAX_AGE

_tokens = URLSafeTimedSerializer(SECRET_KEY, salt="nomu-session")
AMBASSADOR_CODE = re.compile(r"^(TTU|MUT|AHU)-(0[1-9]|10)$")


def hash_password(pw: str) -> str:
    salt = os.urandom(16)
    h = hashlib.scrypt(pw.encode(), salt=salt, n=2**14, r=8, p=1)
    return "scrypt$" + base64.b64encode(salt).decode() + "$" + base64.b64encode(h).decode()


def check_password(pw: str, stored: str) -> bool:
    try:
        _, s, h = stored.split("$")
        got = hashlib.scrypt(pw.encode(), salt=base64.b64decode(s), n=2**14, r=8, p=1)
        return hmac.compare_digest(got, base64.b64decode(h))
    except (ValueError, TypeError):
        return False


def make_token(kind: str, sub: str, **extra) -> str:
    return _tokens.dumps({"k": kind, "s": sub, **extra})


def read_token(authorization: str | None, max_age: int = TOKEN_MAX_AGE) -> dict | None:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    try:
        return _tokens.loads(authorization[7:], max_age=max_age)
    except (BadSignature, SignatureExpired):
        return None


def staff_user(authorization: str | None = Header(None)) -> dict:
    t = read_token(authorization)
    if not t or t.get("k") != "staff":
        raise HTTPException(401, "Sign in as selection staff")
    return t


def staff_editor(t: dict = Depends(staff_user)) -> dict:
    if t.get("role") == "viewer":
        raise HTTPException(403, "Viewers can't change anything")
    return t


def staff_admin(t: dict = Depends(staff_user)) -> dict:
    if t.get("role") != "admin":
        raise HTTPException(403, "Admins only")
    return t


def ambassador_user(authorization: str | None = Header(None)) -> dict:
    t = read_token(authorization)
    if not t or t.get("k") != "amb":
        raise HTTPException(401, "Sign in with your ambassador code")
    return t
