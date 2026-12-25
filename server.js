// Fitness Coach App - Express backend
// Built by MITHAIGHAR TOUFIQ
const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, "data.json");
const PROJECT = "180-fitness-coach-app";

const SEED = {
  "exercises": [
    {
      "id": "seed-ex-1",
      "name": "Push-Up",
      "muscleGroup": "Chest",
      "equipment": "Bodyweight",
      "level": "Beginner",
      "kcalPerMin": 7,
      "favorite": true,
      "createdAt": "2026-01-01T00:00:00.000Z"
    },
    {
      "id": "seed-ex-2",
      "name": "Goblet Squat",
      "muscleGroup": "Legs",
      "equipment": "Dumbbell",
      "level": "Intermediate",
      "kcalPerMin": 9,
      "favorite": false,
      "createdAt": "2026-01-01T00:00:00.000Z"
    },
    {
      "id": "seed-ex-3",
      "name": "Surya Namaskar",
      "muscleGroup": "Full Body",
      "equipment": "Bodyweight",
      "level": "Beginner",
      "kcalPerMin": 6,
      "favorite": false,
      "createdAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "plans": [
    {
      "id": "seed-plan-1",
      "name": "Sample Full Body",
      "items": [
        {
          "exerciseId": "seed-ex-1",
          "sets": 3,
          "reps": 12
        },
        {
          "exerciseId": "seed-ex-2",
          "sets": 3,
          "reps": 10
        }
      ],
      "createdAt": "2026-01-01T00:00:00.000Z",
      "updatedAt": "2026-01-01T00:00:00.000Z"
    }
  ],
  "workouts": []
};

function loadData() {
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
    return JSON.parse(JSON.stringify(SEED));
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    for (const key of Object.keys(SEED)) {
      if (!(key in parsed)) parsed[key] = JSON.parse(JSON.stringify(SEED[key]));
    }
    return parsed;
  } catch (err) {
    console.error("data.json is corrupt, reseeding:", err.message);
    fs.writeFileSync(DATA_FILE, JSON.stringify(SEED, null, 2));
    return JSON.parse(JSON.stringify(SEED));
  }
}

let db = loadData();
function save() { fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2)); }
function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 9); }
function now() { return new Date().toISOString(); }
function isStr(v) { return typeof v === "string" && v.trim().length > 0; }
function isNum(v) { return typeof v === "number" && Number.isFinite(v); }
function bad(res, msg) { return res.status(400).json({ error: msg }); }
function notFound(res, what) { return res.status(404).json({ error: (what || "Resource") + " not found" }); }
function conflict(res, msg) { return res.status(409).json({ error: msg }); }
function tagsOf(v) {
  if (Array.isArray(v)) return [...new Set(v.filter(isStr).map((t) => t.trim().toLowerCase()))];
  if (typeof v === "string") return [...new Set(v.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))];
  return [];
}

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.json({ status: "ok", project: PROJECT, uptimeSeconds: Math.round(process.uptime()), timestamp: now() });
});

const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const INTENSITIES = ["Low", "Moderate", "High"];

// ---- Exercises ----
app.get("/api/exercises", (req, res) => {
  let exercises = [...db.exercises];
  const { q, muscleGroup, equipment, level, favorite } = req.query;
  if (q) { const s = String(q).toLowerCase(); exercises = exercises.filter((e) => (e.name + " " + e.muscleGroup + " " + e.equipment).toLowerCase().includes(s)); }
  if (muscleGroup) exercises = exercises.filter((e) => e.muscleGroup === muscleGroup);
  if (equipment) exercises = exercises.filter((e) => e.equipment === equipment);
  if (level) exercises = exercises.filter((e) => e.level === level);
  if (favorite !== undefined) exercises = exercises.filter((e) => e.favorite === (favorite === "true"));
  res.json({ count: exercises.length, exercises });
});

app.get("/api/exercises/:id", (req, res) => {
  const exercise = db.exercises.find((e) => e.id === req.params.id);
  if (!exercise) return notFound(res, "Exercise");
  res.json(exercise);
});

function validateExercise(body, partial) {
  if ((!partial || body.name !== undefined) && !isStr(body.name)) return "name is required and must be a non-empty string";
  for (const f of ["muscleGroup", "equipment"]) {
    if (body[f] !== undefined && !isStr(body[f])) return f + " must be a non-empty string";
  }
  if (body.level !== undefined && !LEVELS.includes(body.level)) return "level must be one of: " + LEVELS.join(", ");
  if (body.kcalPerMin !== undefined && (!isNum(body.kcalPerMin) || body.kcalPerMin < 0 || body.kcalPerMin > 30)) {
    return "kcalPerMin must be a number between 0 and 30";
  }
  if (body.favorite !== undefined && typeof body.favorite !== "boolean") return "favorite must be a boolean";
  return null;
}

app.post("/api/exercises", (req, res) => {
  const err = validateExercise(req.body || {}, false);
  if (err) return bad(res, err);
  const name = req.body.name.trim();
  if (db.exercises.some((e) => e.name.toLowerCase() === name.toLowerCase())) return conflict(res, "Exercise '" + name + "' already exists");
  const exercise = { id: uid(), name, muscleGroup: req.body.muscleGroup || "Full Body",
    equipment: req.body.equipment || "Bodyweight", level: req.body.level || "Beginner",
    kcalPerMin: req.body.kcalPerMin !== undefined ? req.body.kcalPerMin : 6,
    favorite: !!req.body.favorite, createdAt: now() };
  db.exercises.push(exercise); save();
  res.status(201).json(exercise);
});

app.put("/api/exercises/:id", (req, res) => {
  const exercise = db.exercises.find((e) => e.id === req.params.id);
  if (!exercise) return notFound(res, "Exercise");
  const err = validateExercise(req.body || {}, true);
  if (err) return bad(res, err);
  if (req.body.name !== undefined) {
    const name = req.body.name.trim();
    if (db.exercises.some((e) => e.id !== exercise.id && e.name.toLowerCase() === name.toLowerCase())) {
      return conflict(res, "Exercise '" + name + "' already exists");
    }
    exercise.name = name;
  }
  for (const f of ["muscleGroup", "equipment", "level", "kcalPerMin", "favorite"]) {
    if (req.body[f] !== undefined) exercise[f] = req.body[f];
  }
  save();
  res.json(exercise);
});

app.delete("/api/exercises/:id", (req, res) => {
  const i = db.exercises.findIndex((e) => e.id === req.params.id);
  if (i === -1) return notFound(res, "Exercise");
  const [removed] = db.exercises.splice(i, 1);
  for (const p of db.plans) p.items = p.items.filter((it) => it.exerciseId !== removed.id);
  save();
  res.json({ deleted: true, exercise: removed });
});

// ---- Workout plans ----
function planView(p) {
  const items = p.items.map((it) => ({ ...it, exercise: db.exercises.find((e) => e.id === it.exerciseId) || null }));
  const estimatedKcal = Math.round(items.reduce((sum, it) => sum + (it.exercise ? it.exercise.kcalPerMin * it.sets * 2 : 0), 0));
  return { ...p, items, estimatedKcal };
}

app.get("/api/plans", (req, res) => res.json({ count: db.plans.length, plans: db.plans.map(planView) }));

app.get("/api/plans/:id", (req, res) => {
  const plan = db.plans.find((p) => p.id === req.params.id);
  if (!plan) return notFound(res, "Plan");
  res.json(planView(plan));
});

app.post("/api/plans", (req, res) => {
  if (!isStr((req.body || {}).name)) return bad(res, "name is required and must be a non-empty string");
  const name = req.body.name.trim();
  if (db.plans.some((p) => p.name.toLowerCase() === name.toLowerCase())) return conflict(res, "Plan '" + name + "' already exists");
  const plan = { id: uid(), name, items: [], createdAt: now(), updatedAt: now() };
  db.plans.push(plan); save();
  res.status(201).json(planView(plan));
});

app.delete("/api/plans/:id", (req, res) => {
  const i = db.plans.findIndex((p) => p.id === req.params.id);
  if (i === -1) return notFound(res, "Plan");
  const [removed] = db.plans.splice(i, 1); save();
  res.json({ deleted: true, plan: removed });
});

app.post("/api/plans/:id/items", (req, res) => {
  const plan = db.plans.find((p) => p.id === req.params.id);
  if (!plan) return notFound(res, "Plan");
  const { exerciseId, sets, reps } = req.body || {};
  if (!isStr(exerciseId)) return bad(res, "exerciseId is required");
  if (!db.exercises.some((e) => e.id === exerciseId)) return notFound(res, "Exercise");
  if (!Number.isInteger(sets) || sets < 1 || sets > 20) return bad(res, "sets must be an integer between 1 and 20");
  if (!Number.isInteger(reps) || reps < 1 || reps > 500) return bad(res, "reps must be an integer between 1 and 500");
  if (plan.items.some((it) => it.exerciseId === exerciseId)) return conflict(res, "Exercise is already in this plan");
  plan.items.push({ exerciseId, sets, reps });
  plan.updatedAt = now(); save();
  res.status(201).json(planView(plan));
});

app.delete("/api/plans/:id/items/:exerciseId", (req, res) => {
  const plan = db.plans.find((p) => p.id === req.params.id);
  if (!plan) return notFound(res, "Plan");
  if (!plan.items.some((it) => it.exerciseId === req.params.exerciseId)) return notFound(res, "Plan item");
  plan.items = plan.items.filter((it) => it.exerciseId !== req.params.exerciseId);
  plan.updatedAt = now(); save();
  res.json(planView(plan));
});

// ---- Workout log ----
function validateWorkout(body, partial) {
  if (!partial || body.date !== undefined) {
    if (!isStr(body.date) || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) return "date is required in YYYY-MM-DD format";
    if (body.date > new Date().toISOString().slice(0, 10)) return "date cannot be in the future";
  }
  if (!partial || body.durationMinutes !== undefined) {
    if (!isNum(body.durationMinutes) || body.durationMinutes <= 0 || body.durationMinutes > 600) {
      return "durationMinutes must be a number between 1 and 600";
    }
  }
  if (body.intensity !== undefined && !INTENSITIES.includes(body.intensity)) return "intensity must be one of: " + INTENSITIES.join(", ");
  if (body.notes !== undefined && typeof body.notes !== "string") return "notes must be a string";
  if (body.planId !== undefined && body.planId !== null && !db.plans.some((p) => p.id === body.planId)) return "planId does not match an existing plan";
  return null;
}

app.get("/api/workouts", (req, res) => {
  const workouts = [...db.workouts].sort((a, b) => b.date.localeCompare(a.date));
  res.json({ count: workouts.length, workouts });
});

app.get("/api/workouts/:id", (req, res) => {
  const workout = db.workouts.find((w) => w.id === req.params.id);
  if (!workout) return notFound(res, "Workout");
  res.json(workout);
});

app.post("/api/workouts", (req, res) => {
  const err = validateWorkout(req.body || {}, false);
  if (err) return bad(res, err);
  const workout = { id: uid(), date: req.body.date, durationMinutes: req.body.durationMinutes,
    intensity: req.body.intensity || "Moderate", planId: req.body.planId || null,
    notes: req.body.notes || "", createdAt: now() };
  db.workouts.push(workout); save();
  res.status(201).json(workout);
});

app.put("/api/workouts/:id", (req, res) => {
  const workout = db.workouts.find((w) => w.id === req.params.id);
  if (!workout) return notFound(res, "Workout");
  const err = validateWorkout(req.body || {}, true);
  if (err) return bad(res, err);
  for (const f of ["date", "durationMinutes", "intensity", "planId", "notes"]) {
    if (req.body[f] !== undefined) workout[f] = req.body[f];
  }
  save();
  res.json(workout);
});

app.delete("/api/workouts/:id", (req, res) => {
  const i = db.workouts.findIndex((w) => w.id === req.params.id);
  if (i === -1) return notFound(res, "Workout");
  const [removed] = db.workouts.splice(i, 1); save();
  res.json({ deleted: true, workout: removed });
});

app.get("/api/stats", (req, res) => {
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const dayKey = (d) => d.toISOString().slice(0, 10);
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getTime() - i * 86400000);
    const key = dayKey(d);
    last7Days.push({ date: key, minutes: db.workouts.filter((w) => w.date === key).reduce((s, w) => s + w.durationMinutes, 0) });
  }
  const workoutDays = new Set(db.workouts.map((w) => w.date));
  let streak = 0;
  let cursor = workoutDays.has(dayKey(today)) ? today : new Date(today.getTime() - 86400000);
  while (workoutDays.has(dayKey(cursor))) { streak++; cursor = new Date(cursor.getTime() - 86400000); }
  res.json({
    totalWorkouts: db.workouts.length,
    totalMinutes: db.workouts.reduce((s, w) => s + w.durationMinutes, 0),
    sessionsLast7Days: last7Days.filter((d) => d.minutes > 0).length,
    currentStreakDays: streak,
    last7Days,
  });
});

// ---- BMI / BMR / TDEE calculator ----
app.post("/api/calculate", (req, res) => {
  const { sex, age, weightKg, heightCm, activityFactor } = req.body || {};
  if (!["male", "female"].includes(sex)) return bad(res, "sex must be 'male' or 'female'");
  if (!isNum(age) || age < 5 || age > 120) return bad(res, "age must be a number between 5 and 120");
  if (!isNum(weightKg) || weightKg < 20 || weightKg > 400) return bad(res, "weightKg must be a number between 20 and 400");
  if (!isNum(heightCm) || heightCm < 80 || heightCm > 260) return bad(res, "heightCm must be a number between 80 and 260");
  const factor = activityFactor === undefined ? 1.55 : activityFactor;
  if (!isNum(factor) || factor < 1.1 || factor > 2.2) return bad(res, "activityFactor must be a number between 1.1 and 2.2");
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  const bmr = 10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);
  const tdee = bmr * factor;
  const category = bmi < 18.5 ? "Underweight" : bmi < 25 ? "Normal" : bmi < 30 ? "Overweight" : "Obese";
  res.json({
    bmi: Math.round(bmi * 10) / 10, bmiCategory: category,
    bmr: Math.round(bmr), tdee: Math.round(tdee),
    mildDeficitKcal: Math.round(tdee - 400), mildSurplusKcal: Math.round(tdee + 300),
    note: "General estimates only (Mifflin-St Jeor), not medical advice.",
  });
});

app.use("/api", (req, res) => notFound(res, "API route"));
app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") return bad(res, "Invalid JSON body");
  console.error(err);
  return res.status(500).json({ error: "Internal server error" });
});

app.listen(PORT, () => console.log(PROJECT + " listening on http://localhost:" + PORT));
