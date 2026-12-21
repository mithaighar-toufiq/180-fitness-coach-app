"use strict";
/* PulseForge - #180 Fitness Coach App (Advanced)
   Offline, no APIs. General fitness info only, not medical advice. */

var STORAGE_KEY = "tousi180.pulseforge.v1";
var INTENSITY_KCAL = { low: 5, moderate: 8, high: 11 };

function uid() { return "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function todayStr(d) {
  d = d || new Date();
  var m = String(d.getMonth() + 1).padStart(2, "0");
  var day = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + m + "-" + day;
}
function addDays(dateStr, n) {
  var d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + n);
  return todayStr(d);
}

/* ---------- pure calculators (estimates) ---------- */
function calcBMI(weightKg, heightCm) {
  var m = heightCm / 100;
  return weightKg / (m * m);
}
function bmiCategory(bmi) {
  if (bmi < 18.5) return "Underweight range";
  if (bmi < 25) return "Healthy weight range";
  if (bmi < 30) return "Overweight range";
  return "Obesity range";
}
function calcBMR(weightKg, heightCm, age, sex) {
  var base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return sex === "female" ? base - 161 : base + 5;
}
function calcTDEE(bmr, activityFactor) { return bmr * activityFactor; }
function estimateKcal(minutes, intensity) {
  return Math.round(minutes * (INTENSITY_KCAL[intensity] || 8));
}
function computeStreak(logs, today) {
  var days = {};
  logs.forEach(function (l) { days[l.date] = true; });
  var cursor = today;
  if (!days[cursor]) cursor = addDays(today, -1);
  var streak = 0;
  while (days[cursor]) { streak++; cursor = addDays(cursor, -1); }
  return streak;
}

/* ---------- seed data (sample) ---------- */
function seedState() {
  var ex = [
    ["Push-Up", "Chest", "Bodyweight", "Beginner", 8, "Hands under shoulders, body in one line, lower chest near floor, press up."],
    ["Bodyweight Squat", "Legs", "Bodyweight", "Beginner", 7, "Feet shoulder width, sit hips back and down, knees track over toes, stand tall."],
    ["Glute Bridge", "Glutes", "Bodyweight", "Beginner", 5, "Lie on back, feet flat, lift hips until knees-hips-shoulders form a line."],
    ["Plank", "Core", "Bodyweight", "Beginner", 4, "Forearms down, body straight, brace abs, breathe steadily."],
    ["Dumbbell Row", "Back", "Dumbbell", "Beginner", 7, "Hinge at hips, pull dumbbell to ribs, squeeze shoulder blade."],
    ["Goblet Squat", "Legs", "Dumbbell", "Intermediate", 9, "Hold one dumbbell at chest, squat deep with upright torso."],
    ["Overhead Press", "Shoulders", "Dumbbell", "Intermediate", 7, "Press dumbbells overhead without arching the lower back."],
    ["Romanian Deadlift", "Hamstrings", "Dumbbell", "Intermediate", 8, "Soft knees, push hips back, weights slide down thighs, flat back."],
    ["Barbell Bench Press", "Chest", "Barbell", "Intermediate", 8, "Bar to mid-chest, feet planted, press up and slightly back. Use a spotter."],
    ["Barbell Deadlift", "Back", "Barbell", "Advanced", 10, "Bar close to shins, flat back, push the floor away. Learn form first."],
    ["Pull-Up", "Back", "Pull-up Bar", "Advanced", 10, "Full hang, pull chin over bar, lower under control."],
    ["Burpee", "Full Body", "Bodyweight", "Advanced", 12, "Squat, hands down, jump back to plank, return and jump up."],
    ["Mountain Climber", "Core", "Bodyweight", "Intermediate", 11, "Plank position, drive knees to chest alternately, hips level."],
    ["Walking Lunge", "Legs", "Bodyweight", "Beginner", 7, "Step forward, lower until both knees bend near 90 degrees, push through front foot."],
    ["Bicep Curl", "Arms", "Dumbbell", "Beginner", 5, "Elbows pinned, curl up, lower slowly without swinging."],
    ["Tricep Dip (Chair)", "Arms", "Chair", "Intermediate", 7, "Hands on chair edge, lower until upper arms are near parallel, press up."],
    ["Surya Namaskar Round", "Full Body", "Bodyweight", "Beginner", 6, "One full sun-salutation sequence at a steady pace, breathing with movement."],
    ["Brisk Walk", "Cardio", "None", "Beginner", 5, "Fast enough that talking takes effort but is still possible."]
  ].map(function (r) {
    return { id: uid(), name: r[0], muscle: r[1], equip: r[2], level: r[3], kcal: r[4], desc: r[5], custom: false, fav: false };
  });
  function find(name) { return ex.filter(function (e) { return e.name === name; })[0].id; }
  var plans = [
    { id: uid(), name: "Full Body Starter (sample)", goal: "General fitness, 3 days a week", items: [
      { exId: find("Bodyweight Squat"), sets: 3, reps: "12" },
      { exId: find("Push-Up"), sets: 3, reps: "8-12" },
      { exId: find("Dumbbell Row"), sets: 3, reps: "10 each side" },
      { exId: find("Glute Bridge"), sets: 3, reps: "15" },
      { exId: find("Plank"), sets: 3, reps: "30 sec" }
    ]},
    { id: uid(), name: "Home No-Equipment (sample)", goal: "Fat loss support, at home", items: [
      { exId: find("Surya Namaskar Round"), sets: 4, reps: "1 round" },
      { exId: find("Walking Lunge"), sets: 3, reps: "10 each leg" },
      { exId: find("Mountain Climber"), sets: 3, reps: "30 sec" },
      { exId: find("Brisk Walk"), sets: 1, reps: "20 min" }
    ]},
    { id: uid(), name: "Push Day (sample)", goal: "Chest, shoulders, triceps", items: [
      { exId: find("Barbell Bench Press"), sets: 4, reps: "6-8" },
      { exId: find("Overhead Press"), sets: 3, reps: "8-10" },
      { exId: find("Tricep Dip (Chair)"), sets: 3, reps: "10-12" },
      { exId: find("Push-Up"), sets: 2, reps: "to near failure" }
    ]}
  ];
  var today = todayStr();
  var logs = [
    { id: uid(), date: addDays(today, -2), title: "Full Body Starter (sample log)", minutes: 40, intensity: "moderate", kcal: estimateKcal(40, "moderate"), notes: "Sample entry - delete me." },
    { id: uid(), date: addDays(today, -1), title: "Brisk walk (sample log)", minutes: 30, intensity: "low", kcal: estimateKcal(30, "low"), notes: "Sample entry - delete me." }
  ];
  return { exercises: ex, plans: plans, logs: logs, profile: null, selectedPlanId: plans[0].id };
}

/* ---------- persistence (guarded for local file use) ---------- */
var state = null;
function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.exercises) && Array.isArray(parsed.plans) && Array.isArray(parsed.logs)) return parsed;
    }
  } catch (e) { /* storage unavailable - fall through to seed */ }
  return seedState();
}
function saveState() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

/* ---------- DOM helpers ---------- */
function $(id) { return document.getElementById(id); }
var editingExId = null;
var editingLogId = null;

function exerciseById(id) {
  return state.exercises.filter(function (e) { return e.id === id; })[0] || null;
}
function selectedPlan() {
  return state.plans.filter(function (p) { return p.id === state.selectedPlanId; })[0] || state.plans[0] || null;
}

/* ---------- header stats ---------- */
function renderStats() {
  var today = todayStr();
  var weekStart = addDays(today, -6);
  var week = state.logs.filter(function (l) { return l.date >= weekStart && l.date <= today; }).length;
  var minutes = state.logs.reduce(function (s, l) { return s + l.minutes; }, 0);
  $("statWeek").textContent = week;
  $("statStreak").textContent = computeStreak(state.logs, today);
  $("statMinutes").textContent = minutes;
}

/* ---------- library ---------- */
function fillFilterOptions() {
  var muscles = [], equips = [];
  state.exercises.forEach(function (e) {
    if (muscles.indexOf(e.muscle) < 0) muscles.push(e.muscle);
    if (equips.indexOf(e.equip) < 0) equips.push(e.equip);
  });
  muscles.sort(); equips.sort();
  var mSel = $("exMuscle"), eSel = $("exEquip");
  var mVal = mSel.value, eVal = eSel.value;
  mSel.innerHTML = '<option value="">All muscles</option>' + muscles.map(function (m) {
    return '<option value="' + esc(m) + '">' + esc(m) + "</option>";
  }).join("");
  eSel.innerHTML = '<option value="">All equipment</option>' + equips.map(function (m) {
    return '<option value="' + esc(m) + '">' + esc(m) + "</option>";
  }).join("");
  mSel.value = mVal; eSel.value = eVal;
}
function filteredExercises() {
  var q = $("exSearch").value.trim().toLowerCase();
  var muscle = $("exMuscle").value, equip = $("exEquip").value, level = $("exLevel").value;
  var favOnly = $("exFavOnly").checked, sort = $("exSort").value;
  var list = state.exercises.filter(function (e) {
    if (muscle && e.muscle !== muscle) return false;
    if (equip && e.equip !== equip) return false;
    if (level && e.level !== level) return false;
    if (favOnly && !e.fav) return false;
    if (q && (e.name + " " + e.muscle + " " + e.equip).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
  if (sort === "kcal-desc") list.sort(function (a, b) { return b.kcal - a.kcal; });
  else if (sort === "kcal-asc") list.sort(function (a, b) { return a.kcal - b.kcal; });
  else list.sort(function (a, b) { return a.name.localeCompare(b.name); });
  return list;
}
function renderLibrary() {
  fillFilterOptions();
  var list = filteredExercises();
  $("exCount").textContent = "Showing " + list.length + " of " + state.exercises.length + " exercises. Kcal/min is a rough estimate.";
  $("exEmpty").hidden = list.length > 0;
  $("exGrid").innerHTML = list.map(function (e) {
    return '<article class="card">' +
      "<h3>" + esc(e.name) + "</h3>" +
      '<div class="tags"><span class="tag">' + esc(e.muscle) + '</span><span class="tag">' + esc(e.equip) +
      '</span><span class="tag orange">' + esc(e.level) + '</span><span class="tag">~' + e.kcal + " kcal/min</span>" +
      (e.custom ? '<span class="tag orange">Custom</span>' : "") + "</div>" +
      "<p>" + esc(e.desc || "No description.") + "</p>" +
      '<div class="row">' +
      '<button type="button" class="btn mini" data-fav="' + e.id + '">' + (e.fav ? "Remove favourite" : "Mark favourite") + "</button>" +
      '<button type="button" class="btn mini" data-edit-ex="' + e.id + '">Edit</button>' +
      '<button type="button" class="btn mini danger" data-del-ex="' + e.id + '">Delete</button>' +
      "</div></article>";
  }).join("");
}

/* ---------- plans ---------- */
function renderPlans() {
  var plan = selectedPlan();
  $("planList").innerHTML = state.plans.map(function (p) {
    return '<div class="list-item' + (plan && p.id === plan.id ? " selected" : "") + '">' +
      "<h4>" + esc(p.name) + "</h4><p>" + esc(p.goal || "No goal set") + " · " + p.items.length + " exercises</p>" +
      '<div class="row" style="margin-top:8px">' +
      '<button type="button" class="btn mini" data-open-plan="' + p.id + '">Open</button>' +
      '<button type="button" class="btn mini danger" data-del-plan="' + p.id + '">Delete</button></div></div>';
  }).join("") || '<p class="muted">No plans yet. Create one below.</p>';

  var detail = $("planDetail");
  if (!plan) { detail.innerHTML = "<h2>Plan detail</h2><p class='muted'>Create a plan to start adding exercises.</p>"; return; }
  var rows = plan.items.map(function (item, idx) {
    var e = exerciseById(item.exId);
    var name = e ? e.name : "(exercise deleted)";
    var kcal = e ? Math.round(e.kcal * item.sets * 2) : 0;
    return "<tr><td>" + (idx + 1) + "</td><td>" + esc(name) + "</td><td>" + item.sets + "</td><td>" +
      esc(item.reps) + "</td><td>~" + kcal + '</td><td><button type="button" class="btn mini danger" data-remove-item="' +
      idx + '">Remove</button></td></tr>';
  }).join("");
  var options = state.exercises.slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
    .map(function (e) { return '<option value="' + e.id + '">' + esc(e.name) + "</option>"; }).join("");
  detail.innerHTML =
    "<h2>" + esc(plan.name) + "</h2><p class='muted'>" + esc(plan.goal || "") + "</p>" +
    (plan.items.length
      ? "<table><thead><tr><th>#</th><th>Exercise</th><th>Sets</th><th>Reps / time</th><th>Est. kcal</th><th></th></tr></thead><tbody>" + rows + "</tbody></table>" +
        "<p class='muted small'>Estimated kcal assumes about 2 active minutes per set. Rough estimate only.</p>"
      : "<p class='muted'>No exercises in this plan yet. Add one below.</p>") +
    '<form id="addItemForm"><h3>Add exercise to plan</h3><div class="grid-form">' +
    '<label>Exercise<select id="fItemEx">' + options + "</select></label>" +
    '<label>Sets *<input id="fItemSets" type="number" min="1" max="20" step="1" value="3"></label>' +
    '<label>Reps / time *<input id="fItemReps" type="text" maxlength="30" placeholder="e.g. 12 or 40 sec"></label></div>' +
    '<p class="error" id="itemError" role="alert"></p>' +
    '<div class="row"><button type="submit" class="btn primary">Add to plan</button>' +
    '<button type="button" class="btn" id="btnLogPlan">Log this plan as workout</button></div></form>';
  $("addItemForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var sets = parseInt($("fItemSets").value, 10);
    var reps = $("fItemReps").value.trim();
    if (!exerciseById($("fItemEx").value)) { $("itemError").textContent = "Pick an exercise from the library first."; return; }
    if (isNaN(sets) || sets < 1 || sets > 20) { $("itemError").textContent = "Sets must be between 1 and 20."; return; }
    if (!reps) { $("itemError").textContent = "Enter reps or time, for example 12 or 40 sec."; return; }
    plan.items.push({ exId: $("fItemEx").value, sets: sets, reps: reps });
    saveState(); renderPlans();
  });
  $("btnLogPlan").addEventListener("click", function () {
    switchTab("log");
    $("fLogTitle").value = plan.name.replace(" (sample)", "");
    $("fLogDate").value = todayStr();
    var totalSets = plan.items.reduce(function (s, i) { return s + i.sets; }, 0);
    $("fLogMinutes").value = Math.max(10, totalSets * 3);
    $("fLogTitle").focus();
  });
}

/* ---------- log ---------- */
function renderLog() {
  var logs = state.logs.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  $("logEmpty").hidden = logs.length > 0;
  $("logList").innerHTML = logs.map(function (l) {
    return '<div class="list-item"><h4>' + esc(l.title) + "</h4><p>" + esc(l.date) + " · " + l.minutes +
      " min · " + esc(l.intensity) + " · ~" + l.kcal + " kcal (est.)</p>" +
      (l.notes ? "<p>" + esc(l.notes) + "</p>" : "") +
      '<div class="row" style="margin-top:8px"><button type="button" class="btn mini" data-edit-log="' + l.id +
      '">Edit</button><button type="button" class="btn mini danger" data-del-log="' + l.id + '">Delete</button></div></div>';
  }).join("");

  var today = todayStr();
  var totalMin = state.logs.reduce(function (s, l) { return s + l.minutes; }, 0);
  var totalKcal = state.logs.reduce(function (s, l) { return s + l.kcal; }, 0);
  var weekMin = state.logs.filter(function (l) { return l.date >= addDays(today, -6) && l.date <= today; })
    .reduce(function (s, l) { return s + l.minutes; }, 0);
  $("logStats").innerHTML =
    '<div class="stat-box"><strong>' + state.logs.length + "</strong><span>Total sessions</span></div>" +
    '<div class="stat-box"><strong>' + computeStreak(state.logs, today) + "</strong><span>Day streak</span></div>" +
    '<div class="stat-box"><strong>' + weekMin + "</strong><span>Minutes, last 7 days</span></div>" +
    '<div class="stat-box"><strong>~' + totalKcal + "</strong><span>Est. kcal burned total</span></div>";

  var days = [];
  for (var i = 6; i >= 0; i--) {
    var d = addDays(today, -i);
    var mins = state.logs.filter(function (l) { return l.date === d; })
      .reduce(function (s, l) { return s + l.minutes; }, 0);
    days.push({ date: d, mins: mins });
  }
  var max = Math.max(30, Math.max.apply(null, days.map(function (d) { return d.mins; })));
  var barW = 38, gap = 10, chartH = 120;
  var svg = '<svg viewBox="0 0 ' + (days.length * (barW + gap)) + ' ' + (chartH + 34) + '" width="100%" role="img" aria-label="Minutes per day, last 7 days">';
  days.forEach(function (d, idx) {
    var h = Math.round((d.mins / max) * chartH);
    var x = idx * (barW + gap);
    svg += '<rect x="' + x + '" y="' + (chartH - h) + '" width="' + barW + '" height="' + Math.max(h, 2) +
      '" rx="5" fill="' + (d.date === today ? "#ff7a45" : "#b7e33c") + '"></rect>' +
      '<text x="' + (x + barW / 2) + '" y="' + (chartH - h - 5) + '" fill="#eef3e6" font-size="11" text-anchor="middle">' + d.mins + "</text>" +
      '<text x="' + (x + barW / 2) + '" y="' + (chartH + 16) + '" fill="#a7b39c" font-size="10.5" text-anchor="middle">' + d.date.slice(5) + "</text>";
  });
  svg += "</svg>";
  $("weekChart").innerHTML = svg;
  renderStats();
}

/* ---------- calculator ---------- */
function renderCalcResult(p) {
  var bmi = calcBMI(p.weight, p.height);
  var bmr = calcBMR(p.weight, p.height, p.age, p.sex);
  var tdee = calcTDEE(bmr, p.activity);
  var marker = Math.min(100, Math.max(0, ((bmi - 14) / (40 - 14)) * 100));
  $("calcResult").innerHTML =
    "<h2>Your estimates</h2>" +
    '<p class="muted" style="margin:0">Body Mass Index (BMI)</p>' +
    '<p class="result-big">' + bmi.toFixed(1) + "</p>" +
    "<p><strong>" + bmiCategory(bmi) + "</strong> — general category only; BMI does not measure body fat or fitness.</p>" +
    '<div class="bmi-scale"><div style="width:17.3%;background:#5aa9e6"></div><div style="width:25%;background:#b7e33c"></div>' +
    '<div style="width:19.2%;background:#e8b64c"></div><div style="width:38.5%;background:#ff7a45"></div></div>' +
    '<p class="muted small">Scale 14 to 40. Your BMI sits at about ' + marker.toFixed(0) + "% of this scale. Healthy range on this scale is 18.5 to 24.9.</p>" +
    '<div class="stat-grid">' +
    '<div class="stat-box"><strong>' + Math.round(bmr) + "</strong><span>BMR kcal/day (est.)</span></div>" +
    '<div class="stat-box"><strong>' + Math.round(tdee) + "</strong><span>TDEE kcal/day (est.)</span></div>" +
    '<div class="stat-box"><strong>' + Math.round(tdee - 400) + "</strong><span>Mild deficit -400 (est.)</span></div>" +
    '<div class="stat-box"><strong>' + Math.round(tdee + 300) + "</strong><span>Mild surplus +300 (est.)</span></div></div>" +
    '<p class="muted small">Estimates only, not medical or diet advice. Very low calorie targets can be unsafe — ' +
    "if the deficit figure is below 1,200 kcal/day, do not follow it without a doctor or registered dietitian.</p>";
}

/* ---------- tabs ---------- */
function switchTab(name) {
  document.querySelectorAll(".tab").forEach(function (t) {
    t.classList.toggle("active", t.getAttribute("data-tab") === name);
  });
  document.querySelectorAll(".tabpage").forEach(function (p) {
    p.classList.toggle("active", p.id === "tab-" + name);
  });
}

/* ---------- events ---------- */
function init() {
  state = loadState();
  saveState();
  document.querySelectorAll(".tab").forEach(function (t) {
    t.addEventListener("click", function () { switchTab(t.getAttribute("data-tab")); });
  });
  ["exSearch", "exMuscle", "exEquip", "exLevel", "exSort", "exFavOnly"].forEach(function (id) {
    $(id).addEventListener("input", renderLibrary);
    $(id).addEventListener("change", renderLibrary);
  });

  $("btnToggleExForm").addEventListener("click", function () {
    editingExId = null;
    $("exForm").reset();
    $("exFormTitle").textContent = "Add custom exercise";
    $("exError").textContent = "";
    $("exForm").hidden = !$("exForm").hidden;
  });
  $("btnCancelEx").addEventListener("click", function () { $("exForm").hidden = true; editingExId = null; });

  $("exForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = $("fExName").value.trim();
    var muscle = $("fExMuscle").value.trim();
    var equip = $("fExEquip").value.trim();
    var kcal = parseFloat($("fExKcal").value);
    if (name.length < 2) { $("exError").textContent = "Exercise name must be at least 2 characters."; return; }
    if (!muscle) { $("exError").textContent = "Enter the muscle group."; return; }
    if (!equip) { $("exError").textContent = "Enter the equipment (write Bodyweight if none)."; return; }
    if (isNaN(kcal) || kcal < 1 || kcal > 30) { $("exError").textContent = "Estimated kcal per minute must be between 1 and 30."; return; }
    var dup = state.exercises.some(function (e) {
      return e.name.toLowerCase() === name.toLowerCase() && e.id !== editingExId;
    });
    if (dup) { $("exError").textContent = "An exercise with this name already exists."; return; }
    var data = { name: name, muscle: muscle, equip: equip, level: $("fExLevel").value, kcal: kcal, desc: $("fExDesc").value.trim() };
    if (editingExId) {
      var target = exerciseById(editingExId);
      if (target) Object.assign(target, data);
    } else {
      state.exercises.push(Object.assign({ id: uid(), custom: true, fav: false }, data));
    }
    editingExId = null;
    $("exForm").hidden = true;
    saveState(); renderLibrary(); renderPlans();
  });

  $("exGrid").addEventListener("click", function (ev) {
    var fav = ev.target.getAttribute("data-fav");
    var edit = ev.target.getAttribute("data-edit-ex");
    var del = ev.target.getAttribute("data-del-ex");
    if (fav) {
      var e1 = exerciseById(fav);
      if (e1) { e1.fav = !e1.fav; saveState(); renderLibrary(); }
    } else if (edit) {
      var e2 = exerciseById(edit);
      if (!e2) return;
      editingExId = edit;
      $("fExName").value = e2.name; $("fExMuscle").value = e2.muscle; $("fExEquip").value = e2.equip;
      $("fExLevel").value = e2.level; $("fExKcal").value = e2.kcal; $("fExDesc").value = e2.desc || "";
      $("exFormTitle").textContent = "Edit exercise";
      $("exError").textContent = "";
      $("exForm").hidden = false;
    } else if (del) {
      state.exercises = state.exercises.filter(function (e) { return e.id !== del; });
      state.plans.forEach(function (p) { p.items = p.items.filter(function (i) { return i.exId !== del; }); });
      saveState(); renderLibrary(); renderPlans();
    }
  });

  $("planForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var name = $("fPlanName").value.trim();
    if (name.length < 2) { $("planError").textContent = "Plan name must be at least 2 characters."; return; }
    var plan = { id: uid(), name: name, goal: $("fPlanGoal").value.trim(), items: [] };
    state.plans.push(plan);
    state.selectedPlanId = plan.id;
    $("planForm").reset();
    $("planError").textContent = "";
    saveState(); renderPlans();
  });

  $("tab-plans").addEventListener("click", function (ev) {
    var open = ev.target.getAttribute("data-open-plan");
    var delPlan = ev.target.getAttribute("data-del-plan");
    var removeItem = ev.target.getAttribute("data-remove-item");
    if (open) { state.selectedPlanId = open; saveState(); renderPlans(); }
    else if (delPlan) {
      state.plans = state.plans.filter(function (p) { return p.id !== delPlan; });
      if (state.selectedPlanId === delPlan) state.selectedPlanId = state.plans.length ? state.plans[0].id : null;
      saveState(); renderPlans();
    } else if (removeItem !== null && removeItem !== undefined) {
      var plan = selectedPlan();
      if (plan) { plan.items.splice(parseInt(removeItem, 10), 1); saveState(); renderPlans(); }
    }
  });

  $("fLogDate").value = todayStr();
  $("logForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var date = $("fLogDate").value;
    var title = $("fLogTitle").value.trim();
    var minutes = parseInt($("fLogMinutes").value, 10);
    var intensity = $("fLogIntensity").value;
    if (!date || isNaN(new Date(date + "T00:00:00").getTime())) { $("logError").textContent = "Pick a valid date."; return; }
    if (date > todayStr()) { $("logError").textContent = "Date cannot be in the future."; return; }
    if (title.length < 2) { $("logError").textContent = "Title must be at least 2 characters."; return; }
    if (isNaN(minutes) || minutes < 1 || minutes > 600) { $("logError").textContent = "Duration must be between 1 and 600 minutes."; return; }
    var data = { date: date, title: title, minutes: minutes, intensity: intensity,
      kcal: estimateKcal(minutes, intensity), notes: $("fLogNotes").value.trim() };
    if (editingLogId) {
      var target = state.logs.filter(function (l) { return l.id === editingLogId; })[0];
      if (target) Object.assign(target, data);
    } else {
      state.logs.push(Object.assign({ id: uid() }, data));
    }
    editingLogId = null;
    $("logFormTitle").textContent = "Log a workout";
    $("btnCancelLog").hidden = true;
    $("logForm").reset();
    $("fLogDate").value = todayStr();
    $("logError").textContent = "";
    saveState(); renderLog();
  });
  $("btnCancelLog").addEventListener("click", function () {
    editingLogId = null;
    $("logFormTitle").textContent = "Log a workout";
    $("btnCancelLog").hidden = true;
    $("logForm").reset();
    $("fLogDate").value = todayStr();
  });
  $("logList").addEventListener("click", function (ev) {
    var edit = ev.target.getAttribute("data-edit-log");
    var del = ev.target.getAttribute("data-del-log");
    if (edit) {
      var l = state.logs.filter(function (x) { return x.id === edit; })[0];
      if (!l) return;
      editingLogId = edit;
      $("fLogDate").value = l.date; $("fLogTitle").value = l.title; $("fLogMinutes").value = l.minutes;
      $("fLogIntensity").value = l.intensity; $("fLogNotes").value = l.notes || "";
      $("logFormTitle").textContent = "Edit workout";
      $("btnCancelLog").hidden = false;
    } else if (del) {
      state.logs = state.logs.filter(function (x) { return x.id !== del; });
      saveState(); renderLog();
    }
  });

  $("calcForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var height = parseFloat($("fHeight").value);
    var weight = parseFloat($("fWeight").value);
    var age = parseInt($("fAge").value, 10);
    if (isNaN(height) || height < 100 || height > 250) { $("calcError").textContent = "Height must be between 100 and 250 cm."; return; }
    if (isNaN(weight) || weight < 25 || weight > 350) { $("calcError").textContent = "Weight must be between 25 and 350 kg."; return; }
    if (isNaN(age) || age < 10 || age > 100) { $("calcError").textContent = "Age must be between 10 and 100 years."; return; }
    $("calcError").textContent = "";
    var profile = { height: height, weight: weight, age: age, sex: $("fSex").value, activity: parseFloat($("fActivity").value) };
    state.profile = profile;
    saveState();
    renderCalcResult(profile);
  });

  if (state.profile) {
    $("fHeight").value = state.profile.height;
    $("fWeight").value = state.profile.weight;
    $("fAge").value = state.profile.age;
    $("fSex").value = state.profile.sex;
    $("fActivity").value = String(state.profile.activity);
    renderCalcResult(state.profile);
  }

  renderLibrary();
  renderPlans();
  renderLog();
  renderStats();
}

document.addEventListener("DOMContentLoaded", init);

/* exposed for automated checks */
window.FitnessApp = {
  calcBMI: calcBMI, bmiCategory: bmiCategory, calcBMR: calcBMR, calcTDEE: calcTDEE,
  estimateKcal: estimateKcal, computeStreak: computeStreak,
  getState: function () { return state; }
};
