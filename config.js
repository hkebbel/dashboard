// SETTINGS: the easiest file to edit. Save it, then refresh the page.

const APP_NAME = "Management Board"; // Appears in the browser tab and at the top of the page.

// Each board becomes a tab at the top of the page.
//   id      = internal name used in saved data. Don't change it once you have cards.
//   name    = what you see on screen. Change it whenever you like.
//   columns = the columns, left to right. Same id/name rule as above.
//   labels  = choices for the colored label on a card, with any CSS color.
const BOARDS = [
  {
    id: "school",
    name: "School",
    columns: [
      { id: "todo", name: "To do" },
      { id: "doing", name: "In progress" },
      { id: "done", name: "Done" },
      { id: "review", name: "Needs review" },
    ],
    labels: [
      { name: "Homework", color: "#2563eb" },
      { name: "Exam", color: "#dc2626" },
      { name: "Reading", color: "#15803d" },
      { name: "Lab", color: "#c2410c" },
    ],
  },
  {
    id: "projects",
    name: "Projects",
    columns: [
      { id: "ideas", name: "Ideas" },
      { id: "planned", name: "Planned" },
      { id: "doing", name: "Doing" },
      { id: "done", name: "Done" },
    ],
    labels: [
      { name: "Software", color: "#7c3aed" },
      { name: "Home", color: "#b45309" },
    ],
  },
];

// The grocery tab. Aisles appear in this order, so match your store's layout.
// If you rename an aisle, items already in it move to "Other".
const GROCERIES = {
  id: "groceries",
  name: "Groceries",
  aisles: ["Produce", "Dairy", "Meat", "Frozen", "Pantry", "Snacks"],
};

// The recipe tab. If you rename a category, recipes already in it move to "Other".
const RECIPES = {
  id: "recipes",
  name: "Recipes",
  categories: ["Breakfast", "Lunch", "Dinner", "Dessert", "Snacks"],
};

// The habit tab. If you rename a routine, habits already in it move to "Other".
const HABITS = {
  id: "habits",
  name: "Habits",
  routines: ["Morning routine", "During the day", "Evening routine"],
};

// The workout tab. Past workouts keep the type they were saved with.
const WORKOUTS = {
  id: "workouts",
  name: "Workouts",
  types: ["Strength", "Cardio", "Stretching", "Sports"],
};

// The spending tab. Past expenses keep the category they were saved with.
const SPENDING = {
  id: "spending",
  name: "Spending",
  currency: "USD", // a three-letter code, such as "CAD" or "EUR"
  categories: ["Food", "Transport", "School", "Bills", "Fun", "Other"],
};
