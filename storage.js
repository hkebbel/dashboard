// STORAGE: the only file that knows where your data is saved.
// To sync between devices later, we replace the insides of load() and save().
// They are "async" because an online database takes time to answer.

const STORAGE_KEY = "my-dashboard-data";

// What a brand new dashboard starts with: one empty list per kind of thing.
const EMPTY_DATA = {
  cards: [],
  groceries: [],
  recipes: [],
  habits: [],
  nights: [], // sleep
  workouts: [],
  goals: [],
  expenses: [],
};

const storage = {
  async load() {
    const text = localStorage.getItem(STORAGE_KEY);
    if (text === null) return EMPTY_DATA; // first visit
    return storage.parse(text);
  },

  async save(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  },

  // When this device last made a backup, like "2026-12-14", or null if it never has.
  // Kept apart from your data, so importing a backup doesn't change it.
  getLastBackup() {
    return localStorage.getItem(STORAGE_KEY + "-last-backup");
  },

  setLastBackup(date) {
    localStorage.setItem(STORAGE_KEY + "-last-backup", date);
  },

  // Turns saved text back into data, and stops if it isn't from this app.
  parse(text) {
    const saved = JSON.parse(text);
    // Older data won't have the newer lists yet, so those start out empty.
    const data = { ...EMPTY_DATA, ...saved };

    // True if `list` is a list where every entry has text in each of these fields.
    const isListOf = (list, ...keys) =>
      Array.isArray(list) &&
      list.every((entry) => entry && keys.every((key) => typeof entry[key] === "string"));

    const valid =
      Array.isArray(saved?.cards) &&
      isListOf(data.cards, "id", "board", "column", "title") &&
      isListOf(data.groceries, "id", "name", "aisle") &&
      isListOf(data.recipes, "id", "name", "category", "steps") &&
      data.recipes.every((recipe) => isListOf(recipe.ingredients, "amount", "name", "aisle")) &&
      isListOf(data.habits, "id", "name", "routine") &&
      data.habits.every((habit) => Array.isArray(habit.days)) &&
      isListOf(data.nights, "date", "bed", "wake") &&
      isListOf(data.workouts, "id", "date", "type", "notes") &&
      data.workouts.every(({ minutes }) => minutes === null || Number.isFinite(minutes)) &&
      isListOf(data.goals, "id", "name", "type", "unit", "by") &&
      data.goals.every(
        (goal) =>
          Number.isFinite(goal.start) &&
          Number.isFinite(goal.target) &&
          isListOf(goal.entries, "date") &&
          goal.entries.every((entry) => Number.isFinite(entry.value))
      ) &&
      isListOf(data.expenses, "id", "date", "category", "description") &&
      data.expenses.every((expense) => Number.isInteger(expense.cents));

    if (!valid) throw new Error("This is not a dashboard backup.");
    return data;
  },
};
