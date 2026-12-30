# Nomu Journey API (FastAPI + Postgres)

Port **8794**. The frontend (port 5224) talks to it through `src/api.js` (`VITE_API_URL` overrides the URL).

## Run
```bash
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt   # first time
cp .env.example .env                                                  # first time — set SECRET_KEY
createdb nomu                                                         # first time
.venv/bin/uvicorn app.main:app --port 8794 --reload
```
Tables are created on start-up and four staff accounts are seeded with `STAFF_INITIAL_PASSWORD`
(selection@htux.org is the admin). API docs: http://localhost:8794/docs

## Tests
```bash
createdb nomu_test   # first time
.venv/bin/python -m pytest -q
```

## What lives where
| Table | Holds |
|---|---|
| applications | submitted applications (info, quiz, pathway, intro video/letter) |
| decisions, notes, ratings, app_tags | the selection team's work, keyed by application ref (or D001… for example applicants) |
| messages | system messages to applicants (team + ambassador nudges), read on the status page |
| activity_log | who did what and when |
| settings | dashboard settings, edited quiz, message templates |
| staff | team accounts (scrypt-hashed passwords, roles admin / reviewer / viewer) |
| files | uploaded CVs, certificates, intro videos |
