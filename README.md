# Fitness Coach App - Backend

Exercise library, workout plans, workout log with stats, and BMI/BMR/TDEE calculator, backed by a real REST API.

Built by MITHAIGHAR TOUFIQ

## How to run

```bash
npm install
npm start
```

Then open http://localhost:3000 in your browser.
To use a different port: `PORT=4000 npm start` (on Windows cmd: `set PORT=4000 && npm start`).

## How it works

- `server.js` - Express server. Serves the frontend from `public/` and the REST API below.
- `data.json` - JSON file store. It is auto-created with seed data on first run and updated on every write. Delete it to reset to seed data. It is gitignored.
- `public/` - frontend (`index.html`, `style.css`, `script.js`) copied from the original project.
- Errors are JSON: `400` for invalid input, `404` for missing resources, `409` for duplicates/conflicts.

## API endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Server health check |
| GET | `/api/exercises?q=&muscleGroup=&equipment=&level=&favorite=` | List/search exercises |
| GET | `/api/exercises/:id` | Get one exercise |
| POST | `/api/exercises` | Create exercise {name, muscleGroup, equipment, level, kcalPerMin} |
| PUT | `/api/exercises/:id` | Update exercise (partial fields allowed) |
| DELETE | `/api/exercises/:id` | Delete exercise (also removed from plans) |
| GET | `/api/plans` | List plans with exercises and estimated kcal |
| GET | `/api/plans/:id` | Get one plan |
| POST | `/api/plans` | Create plan {name} |
| DELETE | `/api/plans/:id` | Delete plan |
| POST | `/api/plans/:id/items` | Add exercise to plan {exerciseId, sets, reps} |
| DELETE | `/api/plans/:id/items/:exerciseId` | Remove exercise from plan |
| GET | `/api/workouts` | Workout log, newest first |
| GET | `/api/workouts/:id` | Get one workout |
| POST | `/api/workouts` | Log workout {date, durationMinutes, intensity, planId, notes} |
| PUT | `/api/workouts/:id` | Update workout (partial fields allowed) |
| DELETE | `/api/workouts/:id` | Delete workout |
| GET | `/api/stats` | Totals, streak and last-7-days minutes |
| POST | `/api/calculate` | BMI/BMR/TDEE {sex, age, weightKg, heightCm, activityFactor} |

Example:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/exercises
```

Built by MITHAIGHAR TOUFIQ
