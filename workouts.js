// WORKOUTS: the workout log tab.
// It borrows make(), makeEntry(), update() and the date helpers from app.js.
// A saved workout looks like:
//   { id: "...", date: "2026-12-14", type: "Strength", minutes: 45, notes: "Squats 3x8" }
// minutes is null if you left it blank.

const workoutForm = document.querySelector("#workout-form"); // lives in index.html
const workoutFields = workoutForm.elements;

workoutFields.workoutType.replaceChildren(
  ...WORKOUTS.types.map((type) => new Option(type, type))
);

function drawWorkouts() {
  fillInToday(workoutFields.workoutDate);

  // Dates saved as year-month-day sort correctly as plain text. Newest first.
  const workouts = data.workouts.toSorted((a, b) => b.date.localeCompare(a.date));

  const recent = workouts.filter(
    (workout) => workout.date >= daysAgo(6) && workout.date <= daysAgo(0)
  );
  const minutes = recent.reduce((total, workout) => total + (workout.minutes ?? 0), 0);

  const summary = make("section", "aisle");
  summary.append(
    make("h2", "", "Last 7 days"),
    make("p", "big-number", `${recent.length} workout${recent.length === 1 ? "" : "s"}`),
    make("p", "entry-detail", `${minutes} minutes`)
  );

  const log = make("section", "aisle");
  log.append(make("h2", "", "Log"));
  if (workouts.length === 0) log.append(make("p", "entry-detail", "No workouts yet."));
  log.append(
    ...workouts.map((workout) => {
      const length = workout.minutes === null ? "" : `, ${workout.minutes} min`;
      return makeEntry({
        title: workout.type + length,
        details: [showDate(workout.date), workout.notes],
        onRemove: () =>
          update({ workouts: data.workouts.filter((old) => old.id !== workout.id) }),
      });
    })
  );

  find("#board").replaceChildren(summary, log);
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
