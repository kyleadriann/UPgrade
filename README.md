# UPgrade

UPgrade is a client-side web application for computing University of the Philippines (UP) semestral General Weighted Average (GWA), cumulative Weighted Average Grade (CWAG), academic standing, and Latin Honors targets. All calculations and transcript data stay locally in your browser.

## Features

- **UP Grading and Course Rules**
  - Supports UP numerical grades (`1.00` to `5.00`) and non-numeric marks (`P`, `S`, `INC`, `U`, `F`, `DRP`, and `Planned`).
  - Supports all 8 course classifications (`GE Course`, `GE Elective`, `Elective`, `Major/Core`, `SP/Thesis`, `HK/PE`, `NSTP`, and `Residency`), automatically excluding `HK/PE`, `NSTP`, `Residency`, and non-numeric marks from GWA and CWAG calculations.
  - Applies SP/Thesis `S` unit carry-over when a prior `S` enrollment is followed by a passing numerical grade.
  - Flags underloaded regular semesters against the 15-unit standard (or 12 units for AY 2020-2021 and AY 2021-2022 per OVPAA Memorandum No. 2022-09).
- **Academic Standing and Latin Honors**
  - Evaluates semestral standing (`University Scholar`, `College Scholar`, `Honor Roll`, `Good Standing`, `Needs Improvement`) and graduation Latin Honors (`Summa Cum Laude`, `Magna Cum Laude`, `Cum Laude`).
  - Tracks total degree units with an editable Sablay Progress bar synced across both Remaining Units and Total Curriculum Units views.
  - Includes a Planned-Course Target Solver to calculate the grade average needed across planned subjects or isolate a single planned course.
- **What-If Sandbox and Workspace Tools**
  - Test hypothetical grade edits and planned terms without altering your saved official grades.
  - Import courses via Smart Paste (from CRS, AMIS, SAIS, or spreadsheets) and back up or restore transcripts as JSON or CSV.
  - Export a shareable standing summary card as a PNG (`1:1` or `9:16`) with an optional privacy toggle to hide semester details.
  - Includes Undo/Redo history (`Ctrl+Z` / `Ctrl+Y`), drag-and-drop course reordering across semesters, Compact Dense table mode, Collapse/Expand All, Light/Dark themes, and a December-only seasonal theme.

## Tech Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS v4
- Vitest
- Lucide React icons

## Getting Started

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

Run unit tests:

```bash
npm run test -- --run
```

## Privacy and Disclaimer

- Transcript records and preferences are stored locally in browser `localStorage` and are never sent to an external server.
- Independent project - not affiliated with or endorsed by the University of the Philippines. Verify official academic standing and graduation honor eligibility with your College Secretary or Office of the University Registrar (OUR).
