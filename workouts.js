// WORKOUTS: the tab with fitness goals and, below them, the workout log.
// It borrows make(), makeButton(), makeEntry(), update() and the date helpers from app.js.
// A saved goal looks like:
//   { id: "...", name: "Bench press", type: "Lifting", unit: "lb", start: 135, target: 185,
//     by: "2027-03-01", entries: [{ date: "2026-12-14", value: 145 }] }
// by is "" if there's no deadline.
// A saved workout looks like:
//   { id: "...", date: "2026-12-14", type: "Strength", minutes: 45, notes: "Squats 3x8" }
// minutes is null if you left it blank.

const goalTools = document.querySelector("#goal-tools"); // these live in index.html
const goalDialog = document.querySelector("#goal-dialog");
const goalForm = document.querySelector("#goal-form");
const goalFields = goalForm.elements;
const workoutForm = document.querySelector("#workout-form");
const workoutFields = workoutForm.elements;

workoutFields.workoutType.replaceChildren(
  ...WORKOUTS.types.map((type) => new Option(type, type))
);

let editingGoalId = null; // the goal open in the pop-up, or null for a new one
const openHistories = new Set(); // ids of goals whose history is unfolded

// ---------- Working out progress ----------

// The goal's type from config.js. Goals whose type was removed go by their latest number.
function typeOfGoal(goal) {
  return (
    WORKOUTS.goalTypes.find((type) => type.name === goal.type) ?? { measure: "latest", units: [] }
  );
}

// Where you are now. "measure" in config.js decides how that's worked out.
function currentValue(goal) {
  const { measure } = typeOfGoal(goal);
  const values = goal.entries.map((entry) => entry.value);

  if (measure === "week") {
    return goal.entries
      .filter((entry) => entry.date >= daysAgo(6) && entry.date <= daysAgo(0))
      .reduce((total, entry) => total + entry.value, 0);
  }
  if (values.length === 0) return goal.start;
  if (measure === "best") {
    // For a faster time the best is the lowest number, for a heavier lift the highest.
    return goal.target < goal.start
      ? Math.min(goal.start, ...values)
      : Math.max(goal.start, ...values);
  }
  return goal.entries.toSorted((a, b) => a.date.localeCompare(b.date)).at(-1).value;
}

// 0 is the starting point and 1 is the target. Works for goals that go up or down.
function goalProgress(goal) {
  const progress = (currentValue(goal) - goal.start) / (goal.target - goal.start);
  return Math.min(1, Math.max(0, progress));
}

function showAmount(value, goal) {
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} ${goal.unit}`;
}

// ---------- Drawing the goals ----------

function drawWorkouts() {
  const sections = data.goals.map(makeGoal);
  if (sections.length === 0) {
    sections.push(make("p", "grocery-summary", "No goals yet. Add your first one above."));
  }
  find("#board").replaceChildren(...sections, makeWorkoutLog());
}

function makeGoal(goal) {
  const { measure } = typeOfGoal(goal);
  const current = currentValue(goal);
  const progress = goalProgress(goal);
  const percent = Math.floor(progress * 100);

  const heading = make("div", "goal-heading");
  heading.append(
    make("h2", "", goal.name),
    makeButton("Edit", () => editGoal(goal), "Edit " + goal.name)
  );

  const meaning = { week: "in the last 7 days", best: "best so far", latest: "now" }[measure];
  const deadline = goal.by ? ` by ${showGoalDate(goal.by)}` : "";
  const left = progress >= 1
    ? "Goal reached!"
    : `${showAmount(Math.abs(goal.target - current), goal)} to go`;

  const track = make("div", "progress");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-label", goal.name + " progress");
  track.setAttribute("aria-valuenow", percent);
  const bar = make("div", "bar");
  bar.style.width = `${progress * 100}%`;
  track.append(bar);

  const section = make("section", "aisle");
  section.append(
    heading,
    make("p", "big-number", showAmount(current, goal)),
    make("p", "entry-detail", `${meaning}, goal is ${showAmount(goal.target, goal)}${deadline}`),
    track,
    make("p", "entry-detail", `${percent}%, ${left}`),
    makeLogForm(goal)
  );
  if (goal.entries.length > 0) section.append(makeHistory(goal));
  return section;
}

// Goals can be a long way off, so include the year.
function showGoalDate(text) {
  const format = { month: "short", day: "numeric", year: "numeric" };
  return fromDateText(text).toLocaleDateString(undefined, format);
}

// The small "number, date, Log" form on each goal.
function makeLogForm(goal) {
  const form = make("form", "log-form");

  const value = make("input");
  value.id = "log-" + goal.id;
  value.type = "number";
  value.inputMode = "decimal";
  value.step = "any";
  value.min = "0";
  value.required = true;
  value.placeholder = goal.unit;
  value.setAttribute("aria-label", `New number for ${goal.name}, in ${goal.unit}`);

  const date = make("input");
  date.type = "date";
  date.required = true;
  date.max = daysAgo(0);
  date.value = daysAgo(0);
  date.setAttribute("aria-label", "Date");

  const button = make("button", "primary", "Log");
  form.append(value, date, button);

  form.onsubmit = async (event) => {
    event.preventDefault();
    const entry = { date: date.value, value: Number(value.value) };
    if (await changeGoal(goal.id, { entries: [...goal.entries, entry] })) {
      document.getElementById(value.id)?.focus(); // the form was redrawn
    }
  };
  return form;
}

function makeHistory(goal) {
  const history = make("details");
  history.open = openHistories.has(goal.id);
  history.ontoggle = () => {
    if (history.open) openHistories.add(goal.id);
    else openHistories.delete(goal.id);
  };
  history.append(
    make("summary", "", `History (${goal.entries.length})`),
    ...goal.entries
      .toSorted((a, b) => b.date.localeCompare(a.date)) // newest first
      .map((entry) =>
        makeEntry({
          title: showAmount(entry.value, goal),
          details: [showDate(entry.date)],
          onRemove: () =>
            changeGoal(goal.id, { entries: goal.entries.filter((old) => old !== entry) }),
        })
      )
  );
  return history;
}

function changeGoal(id, changes) {
  return update({
    goals: data.goals.map((old) => (old.id === id ? { ...old, ...changes } : old)),
  });
}

// ---------- The workout log ----------

function makeWorkoutLog() {
  fillInToday(workoutFields.workoutDate);
  workoutForm.hidden = false;

  const isRecent = ({ date }) => date >= daysAgo(6) && date <= daysAgo(0);
  const recent = data.workouts.filter(isRecent);
  const minutes = recent.reduce((total, workout) => total + (workout.minutes ?? 0), 0);
  const count = `${recent.length} workout${recent.length === 1 ? "" : "s"}`;

  const section = make("section", "aisle");
  section.append(
    make("h2", "", "Workout log"),
    workoutForm,
    make("p", "entry-detail", `Last 7 days: ${count}, ${minutes} minutes`),
    ...data.workouts
      .toSorted((a, b) => b.date.localeCompare(a.date)) // newest first
      .map((workout) =>
        makeEntry({
          title: workout.type + (workout.minutes === null ? "" : `, ${workout.minutes} min`),
          details: [showDate(workout.date), workout.notes],
          onRepeat: () => repeatWorkout(workout),
          onRemove: () =>
            update({ workouts: data.workouts.filter((old) => old.id !== workout.id) }),
        })
      )
  );
  return section;
}

// Copies an old workout into the form with today's date. It isn't saved until you press Add.
function repeatWorkout(workout) {
  fillSelect(workoutFields.workoutType, WORKOUTS.types, workout.type); // in recipes.js
  workoutFields.workoutDate.value = daysAgo(0);
  workoutFields.minutes.value = workout.minutes ?? "";
  workoutFields.workoutNotes.value = workout.notes;
  workoutForm.scrollIntoView({ block: "center" });
  workoutForm.querySelector(".primary").focus();
}

workoutForm.onsubmit = async (event) => {
  event.preventDefault();
  const minutes = workoutFields.minutes.value;
  const workout = {
    id: newId(),
    date: workoutFields.workoutDate.value,
    type: workoutFields.workoutType.value,
    minutes: minutes === "" ? null : Number(minutes),
    notes: workoutFields.workoutNotes.value.trim(),
  };
  if (await update({ workouts: [...data.workouts, workout] })) {
    workoutFields.minutes.value = "";
    workoutFields.workoutNotes.value = "";
  }
};

// ---------- Adding and editing a goal ----------

goalTools.querySelector("button").onclick = () => editGoal(null);

function editGoal(goal) {
  editingGoalId = goal ? goal.id : null;
  document.querySelector("#goal-dialog-title").textContent = goal ? "Edit goal" : "New goal";
  document.querySelector("#delete-goal-button").hidden = !goal;

  const typeNames = WORKOUTS.goalTypes.map((type) => type.name);
  fillSelect(goalFields.goalType, typeNames, goal?.type); // fillSelect() is in recipes.js
  showTypeOptions(goal?.unit);

  goalFields.goalName.value = goal?.name ?? "";
  goalFields.start.value = goal?.start ?? "";
  goalFields.target.value = goal?.target ?? "";
  goalFields.by.value = goal?.by ?? "";
  checkTarget();
  goalDialog.showModal();
}

// Each type has its own units. Weekly goals always count up from 0, so they have no start.
function showTypeOptions(unit) {
  const type = typeOfGoal({ type: goalFields.goalType.value });
  const units = type.units.length ? type.units : [unit];
  fillSelect(goalFields.unit, units, unit);

  const isWeekly = type.measure === "week";
  document.querySelector("#goal-start-label").hidden = isWeekly;
  goalFields.start.disabled = isWeekly; // a disabled box isn't required
  checkTarget();
}

goalFields.goalType.onchange = () => showTypeOptions();

// Progress can't be measured if the start and the target are the same.
function checkTarget() {
  const start = goalFields.start.disabled ? 0 : Number(goalFields.start.value);
  const isSame = goalFields.target.value !== "" && Number(goalFields.target.value) === start;
  goalFields.target.setCustomValidity(
    isSame ? "The target needs to be different from the starting point." : ""
  );
}

goalFields.start.oninput = checkTarget;
goalFields.target.oninput = checkTarget;

goalForm.onsubmit = async (event) => {
  event.preventDefault();
  const name = goalFields.goalName.value.trim();
  if (!name) return;

  const details = {
    name,
    type: goalFields.goalType.value,
    unit: goalFields.unit.value,
    start: goalFields.start.disabled ? 0 : Number(goalFields.start.value),
    target: Number(goalFields.target.value),
    by: goalFields.by.value,
  };
  const saved = editingGoalId
    ? await changeGoal(editingGoalId, details)
    : await update({ goals: [...data.goals, { id: newId(), ...details, entries: [] }] });
  if (saved) goalDialog.close();
};

document.querySelector("#cancel-goal-button").onclick = () => goalDialog.close();

document.querySelector("#delete-goal-button").onclick = async () => {
  if (!confirm("Delete this goal and its history?")) return;
  const goals = data.goals.filter((goal) => goal.id !== editingGoalId);
  if (await update({ goals })) goalDialog.close();
};
