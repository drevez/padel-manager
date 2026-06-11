# Padel Coach Manager

A single-file web app for padel coaches to manage students, weekly schedule, attendance, session notes, exercise drills, and live Google Sheets integration.

## What this app does

- Displays a coaching dashboard with student/attendance/session metrics.
- Shows today’s classes and level distribution.
- Lets coaches browse students, schedules, attendance records, session logs, and exercises.
- Supports English and Portuguese UI via a language toggle.
- Connects to a Google Sheets backend for live data.
- Includes built-in AI prompt panels for coaching guidance.

## Files

- `padel_coach_app.html` — the entire app, including HTML, CSS, and JavaScript.
- `README.md` — documentation for the app.
- `docs/google-sheets-setup.md` — recommended Google Sheets setup and Apps Script schema.

## App structure

### UI sections

- **Topbar** — app title, Sheets connection status, language switch.
- **Tabs** — Dashboard, Students, Schedule, Attendance, Sessions, Exercises, Google Sheets setup.
- **Panels** — each tab has a single panel that becomes visible when selected.

### Core features

- **Dashboard**: summary stats, classes today, level overview, AI coaching assistant.
- **Students**: student cards with attendance progress and filtering by level.
- **Schedule**: weekly schedule by day with class capacity and court details.
- **Attendance**: interactive attendance table with toggleable present/absent/late markers.
- **Sessions**: session log entries with date, class, theme, exercises, and notes.
- **Exercises**: drill library by level with duration, description, and focus tags.
- **Google Sheets setup**: step-by-step connection guide and Apps Script URL configuration.

## Data flow

The app can run with sample data embedded in `padel_coach_app.html` or connect to live Google Sheets.

### Embedded sample data

The file contains default records for:
- `STUDENTS`
- `SCHEDULE`
- `EXERCISES`
- `SESSIONS`
- `ATT` attendance data derived from students

These sample records allow you to open the app immediately and verify functionality.

### Live Sheets data

When a valid Google Apps Script URL is provided, the app fetches these tabs:
- `Alunos`
- `Turmas`
- `Presenças`
- `Sessões`

The app normalizes sheet rows from either Portuguese or English headers.

## Google Sheets integration

Read `docs/google-sheets-setup.md` for the full setup guide.

### What the app expects

- A Google Apps Script Web App returning JSON for the requested sheet.
- A `sheet` query parameter to select the tab.
- One row of headers followed by data rows in each sheet.
- Case-insensitive normalization of common column names.

## Localization

The app supports:
- Portuguese (`pt`)
- English (`en`)

The selected language is stored in `localStorage` so it persists between visits.

## Important functions inside the app

- `renderAll()` — updates UI text and re-renders each panel.
- `renderDashboard()` — rebuilds the dashboard and class summary.
- `renderStudents()` — displays the student list filtered by level.
- `renderSchedule()` — renders the schedule with daily class cards.
- `renderAttendance()` — draws the attendance table and at-risk alert.
- `renderSessions()` — lists session log cards.
- `renderExercises()` — displays the exercise library for a selected level.
- `loadFromSheets()` — loads data from Google Sheets when configured.
- `fetchSheet(tab)` — fetches JSON from the Apps Script endpoint.
- `normaliseStudents()`, `normaliseClasses()`, `normaliseAttendance()`, `normaliseSessions()` — adapt sheet rows into app data.
- `askAI(ctx)` — sends AI prompts to an external API endpoint.

## Running locally

1. Open `padel_coach_app.html` directly in a browser.
2. Use the default sample data immediately.
3. To use live data, set up the Google Sheets Apps Script and paste the deployment URL into the setup tab.

## Notes

- The app uses `localStorage` for language preference and saved Sheets URL.
- The built-in AI feature uses an external API endpoint; a valid service and access method are required for it to work.
- Because the current workspace directory is not a Git repository, this documentation has been added locally but cannot be committed or pushed from this environment.

