# #180 Fitness Coach App — Advanced

**PulseForge** — an offline fitness planner with an exercise library, workout
plans, a workout log with streaks and a 7-day chart, and BMI / BMR / TDEE
estimate calculators.

Built by MITHAIGHAR TOUFIQ

## How to run

Double-click `index.html`. It works fully offline via `file://` — no server,
no internet, no CDN, no external fonts or images. Your data is stored in your
browser's localStorage on this device only.

## Features

- **Exercise library** — 18 seeded exercises (bodyweight, dumbbell, barbell,
  home-friendly options like Surya Namaskar and brisk walking) with muscle
  group, equipment, level, rough kcal/min estimate and form cues. Search,
  filter by muscle / equipment / level, favourites-only toggle, sort by name
  or kcal/min. Full CRUD: add custom exercises, edit, delete (deleting also
  removes the exercise from plans), mark favourites. Duplicate names are
  rejected with a clear error.
- **Workout plans** — 3 sample plans (labelled sample), create/delete plans,
  add exercises with sets and reps/time, remove items, per-plan estimated
  kcal, and "Log this plan as workout" which pre-fills the log form.
- **Workout log** — log/edit/delete sessions with date, duration, intensity
  and notes; future dates and invalid durations are rejected. Dashboard:
  sessions this week, day streak (counts back from today or yesterday),
  total minutes, estimated kcal, and an inline SVG bar chart of minutes for
  the last 7 days.
- **BMI / BMR / TDEE calculator** — BMI with general category and scale,
  BMR via the Mifflin-St Jeor equation, TDEE via activity factor, plus mild
  deficit/surplus figures. Inputs are range-validated; profile is saved and
  restored on reload.
- All user text is HTML-escaped before rendering (XSS-safe). localStorage
  access is guarded with try/catch so the app still runs where storage is
  unavailable.

## Architecture

- `index.html` — structure, inline SVG logo, disclaimer banner, tab layout.
- `style.css` — dark charcoal + lime design, responsive grid, no frameworks.
- `script.js` — single-file app: seed data, guarded persistence, pure
  calculator functions (BMI/BMR/TDEE/streak), render functions per tab,
  event delegation for list actions. `window.FitnessApp` exposes the pure
  functions for automated checks.

## Honest limits

- **Not medical advice.** This app gives general fitness information only and
  is not a substitute for a doctor, physiotherapist or certified trainer.
  Consult a professional before starting a new exercise programme, especially
  with any health condition.
- BMI, BMR, TDEE and kcal figures are population estimates; individual values
  can differ by 10% or more. BMI does not measure body fat or fitness.
- Sample plans and sample log entries are labelled "(sample)" — delete them
  and add your own.
- No accounts, no sync, no wearable integration; data lives in one browser's
  localStorage and is lost if site data is cleared.
