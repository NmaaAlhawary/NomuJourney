# Your Nomu Journey — Nomu AlGhurair for the South on HTUx

Landing page and 3-step application for the Nomu South programme, based on the
"Your Nomu Journey" application design (D.Learn Center, HTUx).

**Live:** https://nmaaalhawary.github.io/NomuJourney/

## The application
1. **Your details** — name, national ID (duplicate check), date of birth (18–35), WhatsApp, university, faculty, major, year, ambassador code.
2. **Find your pathway** — 8 interest questions → suggested pathway + second option with match %. The applicant can choose any of the 10 pathways instead.
3. **Review & submit** — summary, consents, reference number and next steps (Starter Sprint → review → result in 10 days).

Arabic-first (RTL) with English, and both colour schemes from the design: **HTUx** (red) and **AGF** (Nomu purple/orange).

## Run locally
```bash
npm install
npm run dev     # http://localhost:5224/NomuJourney/
npm run build
```

Pathways and quiz questions live in `src/data.js`.

> Prototype: submissions are stored in the browser (localStorage) only — no backend yet.
