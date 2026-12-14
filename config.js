// SETTINGS: the easiest file to edit. Save it, then refresh the page.

const APP_NAME = "Management Board"; // Appears in the browser tab and at the top of the page.

// How many days after a backup the reminder appears.
const BACKUP_REMINDER_DAYS = 7;

// The opening tab. daysAhead is how far ahead it looks for due dates.
const TODAY = {
  id: "today",
  name: "Today",
  daysAhead: 7,
};

// Each board becomes a tab at the top of the page.
//   id      = internal name used in saved data. Don't change it once you have cards.
//   name    = what you see on screen. Change it whenever you like.
//   columns = the columns, left to right. Same id/name rule as above.
//             Cards in the column with the id "done" count as finished.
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

// Used to guess the aisle for each ingredient when you paste a recipe. Use lowercase.
// The longest match wins, so "peanut butter" beats "butter". Anything not listed
// goes to Pantry. The aisle names must match the aisles list above.
const AISLE_WORDS = {
  Produce: [
    "apple", "apricot", "arugula", "asparagus", "avocado", "banana", "basil", "bean sprout",
    "beet", "bell pepper", "berry", "berries", "blueberries", "bok choy", "broccoli",
    "brussels sprout", "cabbage", "carrot", "cauliflower", "celery", "chive", "cilantro", "corn",
    "cucumber", "dill", "eggplant", "fresh oregano", "fresh rosemary", "fresh sage",
    "fresh thyme", "garlic", "ginger", "grape", "green bean", "green onion", "jalapeno",
    "jalapeño", "kale", "leek", "lemon", "lettuce", "lime", "mango", "mint", "mushroom", "onion",
    "orange", "parsley", "peach", "pear", "pineapple", "potato", "pumpkin", "radish",
    "raspberries", "red pepper", "romaine", "scallion", "shallot", "spinach", "squash",
    "strawberries", "sweet potato", "tomato", "zucchini",
  ],
  Dairy: [
    "butter", "buttermilk", "cheddar", "cheese", "cream", "cream cheese", "egg", "feta",
    "ghee", "half and half", "half-and-half", "heavy cream", "milk", "mozzarella", "parmesan",
    "ricotta", "sour cream", "whipping cream", "yogurt", "yoghurt",
  ],
  Meat: [
    "bacon", "beef", "chicken", "cod", "fish", "ground beef", "ground turkey", "ham", "lamb",
    "pancetta", "pork", "prawn", "prosciutto", "salmon", "sausage", "shrimp", "steak", "tilapia",
    "tuna steak", "turkey",
  ],
  Frozen: ["ice cream", "puff pastry", "sorbet"],
  Pantry: [
    "almond milk", "apple cider vinegar", "beef broth", "beef stock", "bouillon",
    "butter beans", "canned tomato", "chicken broth", "chicken stock", "coconut cream",
    "coconut milk", "corn starch", "corn syrup", "corn tortilla", "cornstarch",
    "cream of tartar", "crushed tomato", "diced tomato", "dried basil", "dried parsley",
    "fish sauce", "garlic powder", "ginger powder", "ground ginger", "lemon pepper",
    "oat milk", "onion powder", "orange juice", "oyster sauce", "peanut butter",
    "pumpkin puree", "pumpkin pie spice", "red pepper flake", "sun-dried tomato",
    "tomato paste", "tomato puree", "tomato sauce", "vegetable broth", "vegetable stock",
  ],
  Snacks: ["cracker", "popcorn", "potato chip", "pretzel", "tortilla chip"],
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

// The workout tab, which tracks goals and logs workouts.
//   types   = choices for the workout log. Past workouts keep the type they were saved with.
//   goalTypes are the kinds of goal you can set:
//   units   = the choices offered for that type of goal.
//   measure = how your progress is worked out from the numbers you log:
//             "latest" uses your newest number, "best" uses your best one,
//             and "week" adds up the last 7 days.
const WORKOUTS = {
  id: "workouts",
  name: "Workouts",
  types: ["Strength", "Cardio", "Stretching", "Sports"],
  goalTypes: [
    { name: "Body weight", measure: "latest", units: ["lb", "kg"] },
    { name: "Lifting", measure: "best", units: ["lb", "kg", "reps"] },
    { name: "Running: best time or distance", measure: "best", units: ["minutes", "miles", "km"] },
    { name: "Running: weekly total", measure: "week", units: ["miles", "km", "minutes"] },
  ],
};

// The spending tab. Past expenses keep the category they were saved with.
const SPENDING = {
  id: "spending",
  name: "Spending",
  currency: "USD", // a three-letter code, such as "CAD" or "EUR"
  categories: ["Food", "Transport", "School", "Bills", "Fun", "Other"],
};
