// SLEEP: the bedtime and wake-up section at the top of the Habits tab.
// It borrows make(), makeEntry(), update() and the date helpers from app.js.
// A saved night uses the date you woke up, and 24-hour times:
//   { date: "2026-12-14", bed: "23:15", wake: "07:00" }
// Either time is "" if you left it blank.

const sleepForm = document.querySelector("#sleep-form"); // lives in index.html
const sleepFields = sleepForm.elements;

let sleepDay = ""; // the day the form is filled in for
let sleepShown = ""; // what was last filled in, so redrawing doesn't erase unsaved times
let sleepListOpen = false; // whether "Last 7 nights" is unfolded

// ---------- Working out sleep ----------

// How long you slept, in minutes, or null if a time is missing.
function minutesSlept(night) {
  if (!night?.bed || !night.wake) return null;
  const toMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };
  const day = 24 * 60;
  return (toMinutes(night.wake) - toMinutes(night.bed) + day) % day; // handles passing midnight
}

function showDuration(minutes) {
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
}

// "23:15" becomes "11:15 PM", or whatever your device normally uses.
function showTime(time) {
  if (!time) return "?";
  const [hours, minutes] = time.split(":").map(Number);
  const format = { hour: "numeric", minute: "2-digit" };
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString(undefined, format);
}

// ---------- Drawing the section ----------

function makeSleepSection(day) {
  const night = data.nights.find((other) => other.date === day);

  const saved = JSON.stringify([day, night]);
  if (saved !== sleepShown) {
    sleepFields.bed.value = night?.bed ?? "";
    sleepFields.wake.value = night?.wake ?? "";
    sleepShown = saved;
    checkSleepTimes();
  }
  sleepDay = day;
  sleepForm.hidden = false;

  const section = make("section", "aisle");
  const slept = minutesSlept(night);
  section.append(make("h2", "", "Sleep"));
  if (slept !== null) section.append(make("p", "big-number", showDuration(slept)));
  section.append(sleepForm);

  const recent = data.nights
    .filter((other) => other.date >= daysAgo(6) && other.date <= daysAgo(0))
    .toSorted((a, b) => b.date.localeCompare(a.date)); // newest first
  if (recent.length > 0) section.append(makeRecentNights(recent));
  return section;
}

function makeRecentNights(nights) {
  const lengths = nights.map(minutesSlept).filter((minutes) => minutes !== null);
  const total = lengths.reduce((sum, minutes) => sum + minutes, 0);
  const average = lengths.length
    ? `, average ${showDuration(Math.round(total / lengths.length))}`
    : "";

  const list = make("details");
  list.open = sleepListOpen;
  list.ontoggle = () => (sleepListOpen = list.open);
  list.append(
    make("summary", "", `Last 7 nights${average}`),
    ...nights.map((night) => {
      const slept = minutesSlept(night);
      return makeEntry({
        title: showDate(night.date),
        details: [`${showTime(night.bed)} to ${showTime(night.wake)}`],
        amount: slept === null ? "" : showDuration(slept),
        onRemove: () =>
          update({ nights: data.nights.filter((other) => other.date !== night.date) }),
      });
    })
  );
  return list;
}

// ---------- Saving ----------

function checkSleepTimes() {
  const isSame = sleepFields.bed.value !== "" && sleepFields.bed.value === sleepFields.wake.value;
  sleepFields.wake.setCustomValidity(isSame ? "Both times are the same." : "");
}

sleepFields.bed.oninput = checkSleepTimes;
sleepFields.wake.oninput = checkSleepTimes;

sleepForm.onsubmit = async (event) => {
  event.preventDefault();
  const night = { date: sleepDay, bed: sleepFields.bed.value, wake: sleepFields.wake.value };
  const otherNights = data.nights.filter((other) => other.date !== sleepDay);
  // Saving with both boxes empty clears that night.
  const isEmpty = !night.bed && !night.wake;
  await update({ nights: isEmpty ? otherNights : [...otherNights, night] });
};
