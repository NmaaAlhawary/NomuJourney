# Your Nomu Journey — Nomu AlGhurair for the South on HTUx

Landing page and 3-step application for the Nomu South programme, based on the
"Your Nomu Journey" application design (D.Learn Center, HTUx).

**Live:** https://nmaaalhawary.github.io/NomuJourney/

Landing content follows the official page: https://htux.org/product-category/uncategorized/nomu/
(intro, initiative stages, steps to join, Nomu Start requirements, the 10 free pathways, partners).

## The application
1. **Your details** — **scan the ID card** (back: MRZ → English name, national ID, birth date, sex, nationality; front: Arabic name) with on-device OCR (Tesseract.js, the photo is never uploaded), or fill in manually: name, national ID (duplicate check), date of birth (18–35), WhatsApp, university, faculty, major, year, ambassador code (`#/apply/1?ref=TTU-07` pre-fills it).
2. **Find your pathway** — 8 interest questions → suggested pathway + second option with match %. The applicant can choose any of the 10 pathways instead.
3. **Review & submit** — summary, consents, reference number and next steps (Starter Sprint → review → result in 10 days).

Arabic-first (RTL) with English, and both colour schemes from the design: **HTUx** (red) and **AGF** (Nomu purple/orange).

## Staff dashboards (demo)
- **Selection team** — `#/admin`: KPIs, seats per university, Starter Sprint funnel, ranked queue with rubric breakdown (Commitment 30 · Motivation 25 · Pathway fit 20 · Career need 15 · Priorities 10), flags, accept / waitlist / not-now decisions, fairness check, CSV export.
- **Ambassador (سفير)** — `#/ambassador` (e.g. code `TTU-07`): referral link, applicants via the code, sprint day-by-day, who has gone quiet + WhatsApp nudge, leaderboard.

Dashboards use seeded **example data** plus any applications submitted in the same browser. There is no real authentication or backend yet.

## Run locally
```bash
npm install
npm run dev     # http://localhost:5224/NomuJourney/
npm run build
```

Pathways and quiz questions live in `src/data.js`.

> Prototype: submissions are stored in the browser (localStorage) only — no backend yet.
