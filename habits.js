// HABITS: the daily checklist tab, grouped into routines.
// It borrows make(), makeButton(), makeStepper(), update() and the date helpers from app.js.
// A saved habit remembers every day you did it:
//   { id: "...", name: "Make bed", routine: "Morning routine", days: ["2026-12-14"] }

const habitForm = document.querySelector("#habit-form"); // lives in index.html
const habitFields = habitForm.elements;

let habitDaysAgo = 0; // which day you're looking at: 0 is today, 1 is yesterday

habitFields.routine.replaceChildren(
  ...HABITS.routines.map((routine) => new Option(routine, routine))
);

// ---------- Drawing the list ----------

function drawHabits() {
  const day = daysAgo(habitDaysAgo);
  const names = { 0: "Today", 1: "Yesterday" };
  const stepper = makeStepper(names[habitDaysAgo] ?? showDate(day), {
    back: () => habitDaysAgo++,
    forward: () => habitDaysAgo--,
    canGoForward: habitDaysAgo > 0, // no ticking off the future
  });

  // Habits whose routine was renamed or removed in config.js go under "Other".
  const known = HABITS.routines;
  const groups = known.map((routine) => [
    routine,
    data.habits.filter((habit) => habit.routine === routine),
  ]);
  groups.push(["Other", data.habits.filter((habit) => !known.includes(habit.routine))]);

  const sections = groups
    .filter(([, habits]) => habits.length > 0) // hide empty routines
    .map(([routine, habits]) => {
      const done = habits.filter((habit) => habit.days.includes(day)).length;
      const section = make("section", "aisle");
      section.append(
        make("h2", "", `${routine} (${done} of ${habits.length})`),
        ...habits.map((habit) => makeHabitRow(habit, day))
      );
      return section;
    });

  if (sections.length === 0) {
    sections.push(make("p", "grocery-summary", "No habits yet. Add your first one above."));
  }
  // makeSleepSection() is in sleep.js
  find("#board").replaceChildren(stepper, makeSleepSection(day), ...sections);
}

// canEdit is false on the Today tab, which leaves out the rename and delete buttons.
function makeHabitRow(habit, day, canEdit = true) {
  const row = make("div", "grocery-item");

  const label = make("label");
  const checkbox = make("input");
  checkbox.type = "checkbox";
  checkbox.id = "habit-" + habit.id;
  checkbox.checked = habit.days.includes(day);
  checkbox.onchange = async () => {
    const checked = checkbox.checked;
    const otherDays = habit.days.filter((other) => other !== day);
    const saved = await changeHabit(habit, { days: checked ? [...otherDays, day] : otherDays });
    if (!saved) checkbox.checked = !checked;
    document.getElementById(checkbox.id)?.focus();
  };

  const text = make("span", "entry-text");
  text.append(make("span", "", habit.name), make("span", "entry-detail", describeProgress(habit)));
  label.append(checkbox, text);
  row.append(label);
  if (!canEdit) return row;

  const renameButton = makeButton("✎", () => {
    const name = prompt("Rename this habit:", habit.name)?.trim();
    if (name) changeHabit(habit, { name });
  }, "Rename " + habit.name);

  const removeButton = makeButton("✕", () => {
    if (!confirm(`Delete "${habit.name}" and its history?`)) return;
    update({ habits: data.habits.filter((old) => old.id !== habit.id) });
  }, "Delete " + habit.name);

  row.append(renameButton, removeButton);
  return row;
}

function changeHabit(habit, changes) {
  return update({
    habits: data.habits.map((old) => (old.id === habit.id ? { ...old, ...changes } : old)),
  });
}

// ---------- Streaks ----------

function describeProgress(habit) {
  let week = 0;
  for (let ago = 0; ago < 7; ago++) {
    if (habit.days.includes(daysAgo(ago))) week++;
  }
  return `${streakOf(habit)}-day streak, ${week} of the last 7 days`;
}

// Counts back from today. If today isn't ticked yet, it counts back from
// yesterday, so your streak doesn't look lost before the day is over.
function streakOf(habit) {
  const start = habit.days.includes(daysAgo(0)) ? 0 : 1;
  let streak = 0;
  while (habit.days.includes(daysAgo(start + streak))) streak++;
  return streak;
}

// ---------- Adding a habit ----------

habitForm.onsubmit = async (event) => {
  event.preventDefault();
  const name = habitFields.habitName.value.trim();
  if (!name) return;

  const habit = { id: newId(), name, routine: habitFields.routine.value, days: [] };
  if (await update({ habits: [...data.habits, habit] })) {
    habitFields.habitName.value = ""; // the routine stays put, ready for the next habit
    habitFields.habitName.focus();
  }
};
