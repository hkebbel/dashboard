// RECIPE IMPORT: turns recipe text copied from a website into a filled-in recipe form.
// Nothing is saved until you check it and press Save.
// It borrows editRecipe() from recipes.js. The words it uses to pick aisles are in config.js.

const pasteDialog = document.querySelector("#paste-dialog"); // lives in index.html
const pasteForm = document.querySelector("#paste-form");
const pasteMessage = document.querySelector("#paste-message");

// ---------- Patterns: what recipe text looks like ----------

const FRACTIONS = "¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞";

// "1 1/2", "1/2", "1 ½", "2.5", "3" or "½"
const NUMBER =
  `(?:\\d+\\s+(?:and\\s+)?\\d+[/⁄]\\d+|\\d+[/⁄]\\d+|\\d+(?:\\.\\d+)?\\s*[${FRACTIONS}]` +
  `|\\d+(?:\\.\\d+)?|[${FRACTIONS}])`;
// "2", "2-3" or "2 to 3"
const AMOUNT = `${NUMBER}(?:\\s*(?:-|–|—|to|or)\\s*${NUMBER})?`;

const UNIT =
  "(?:" +
  [
    "cups?", "tablespoons?", "tbsps?", "tbs", "teaspoons?", "tsps?",
    "fluid ounces?", "fl\\.? oz", "ounces?", "oz", "pounds?", "lbs?",
    "grams?", "g", "kilograms?", "kg", "millilit(?:er|re)s?", "ml", "lit(?:er|re)s?", "l",
    "pints?", "quarts?", "gallons?", "cloves?", "cans?", "jars?", "packages?", "pkgs?",
    "packets?", "sticks?", "slices?", "pinch(?:es)?", "dash(?:es)?", "handfuls?",
    "bunch(?:es)?", "sprigs?", "stalks?", "heads?", "pieces?", "bottles?", "bags?",
    "boxe?s?", "containers?",
  ].join("|") +
  ")(?![a-z])\\.?";

// An amount, maybe a size like "(14 oz)", a unit, then extras like "(240 ml)" or "plus 2 tbsp".
const MEASURED = new RegExp(
  `^(${AMOUNT})(?![\\d${FRACTIONS}/⁄–-])` +
    `((?:\\s*\\([^)]*\\))?\\s*${UNIT}` +
    `(?:\\s*\\([^)]*\\)|\\s*(?:/|plus|\\+)\\s*${NUMBER}\\s*${UNIT})*)?\\s*(.*)$`,
  "i"
);
// "a pinch of salt", "pinch of salt"
const LOOSELY_MEASURED = new RegExp(
  `^((?:an?|one|half an?)\\s+${UNIT}|(?:pinch|dash|handful)(?![a-z]))\\s+(.*)$`,
  "i"
);
const ONLY_AMOUNT = new RegExp(`^${AMOUNT}\\s*(?:${UNIT})?$`, "i");

const INGREDIENTS_HEADING = /^(?:the )?ingredients?\b.{0,25}$/i;
const STEPS_HEADING =
  /^(?:(?:cooking |step[- ]by[- ]step )?(?:instructions?|directions?|method|preparation|steps)|how to make\b.{0,60})\s*:?$/i;
const END_HEADING =
  /^(?:(?:recipe |cook'?s? |chef'?s? )?(?:notes?|tips?)|nutrition\b.{0,40}|equipment|video|(?:reviews?|comments?|faqs?)\b.{0,20}|storage|did you make this\b.*|leave a (?:comment|reply|review).*|you may also like.*|more recipes.*)\s*:?$/i;
const NUMBERED_STEP = /^(?:step\s*\d+\s*[.):-]?|\d+\s*[.):](?=\s))\s*/i;

// Buttons, ratings and times that get copied along with a recipe.
const CLUTTER =
  /^(?:jump to|skip to|(?:print|pin|save|share|rate)(?: (?:it|recipe|(?:this|the) recipe))?$|home$|by\s[^.]{0,40}$|author|published|updated|advertisement|(?:prep|cook|total|active|chill|rest|additional)\s*time|servings?\b|serves\b|yields?\b|course\b|cuisine\b|calories|keyword|cook mode|prevent your screen|keep screen|us customary|metric$|(?:de)?select all|scale$|(?:[½\d]+x\s*)+$|[★☆\d.\s/]+(?:stars?|reviews?|ratings?|votes?|from)\b.*|[★☆\d.\s/]+\(\d+\)$|[★☆\s]+$)/i;
const PHOTO_CREDIT = /(?:food studios|getty images|photo(?:graph)? by|photo credit)/i;

// ---------- Reading the text ----------

function readRecipeText(text) {
  const lines = text
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/\s+/g, " ")
        .replace(/^[\s▢☐□✓✔•·●○◦▪*–—-]+/, "") // bullets and checkboxes
        .trim()
    )
    .filter(Boolean);

  const { before, ingredientLines, stepLines } = splitIntoSections(lines);
  const course = lines.find((line) => /^course\b/i.test(line))?.toLowerCase() ?? "";

  return {
    name: (before.find((line) => !CLUTTER.test(line)) ?? "").slice(0, 200),
    category: RECIPES.categories.find((category) => course.includes(category.toLowerCase())),
    ingredients: readIngredients(ingredientLines),
    steps: readSteps(stepLines),
  };
}

function splitIntoSections(lines) {
  // A blog post can say "Ingredients" several times. The real list is the one
  // followed by the most lines that start with an amount.
  let best = null;
  lines.forEach((line, start) => {
    if (!INGREDIENTS_HEADING.test(line)) return;
    const length = lines
      .slice(start + 1)
      .findIndex((next) => STEPS_HEADING.test(next) || END_HEADING.test(next));
    const end = length === -1 ? lines.length : start + 1 + length;
    const score = lines.slice(start + 1, end).filter(startsWithAmount).length;
    if (score > 0 && (!best || score >= best.score)) best = { start, end, score };
  });
  if (!best) return splitWithoutHeadings(lines);

  // With no steps heading, the list may run straight into the steps.
  const stepsHeading = lines.findIndex(
    (line, index) => index >= best.end && STEPS_HEADING.test(line)
  );
  if (stepsHeading === -1) {
    const rest = splitWithoutHeadings(lines.slice(best.start + 1, best.end));
    return {
      before: lines.slice(0, best.start),
      ingredientLines: [...rest.before, ...rest.ingredientLines],
      stepLines: rest.stepLines,
    };
  }

  const afterHeading = lines.slice(stepsHeading + 1);
  const stepsEnd = afterHeading.findIndex((line) => END_HEADING.test(line));
  return {
    before: lines.slice(0, best.start),
    ingredientLines: lines.slice(best.start + 1, best.end),
    stepLines: stepsEnd === -1 ? afterHeading : afterHeading.slice(0, stepsEnd),
  };
}

// Used when the copied text has no "Ingredients" heading: goes by how each line looks.
function splitWithoutHeadings(lines) {
  const first = lines.findIndex((line) => startsWithAmount(line) && !CLUTTER.test(line));
  if (first === -1) return { before: lines, ingredientLines: [], stepLines: [] };

  const looksLikeStep = (line) =>
    STEPS_HEADING.test(line) ||
    NUMBERED_STEP.test(line) ||
    (!startsWithAmount(line) && (line.length > 60 || /[.!]$/.test(line)));
  const length = lines.slice(first).findIndex(looksLikeStep);
  const end = length === -1 ? lines.length : first + length;

  const steps = lines.slice(end).filter((line) => !STEPS_HEADING.test(line));
  const stepsEnd = steps.findIndex((line) => END_HEADING.test(line));
  return {
    before: lines.slice(0, first),
    ingredientLines: lines.slice(first, end),
    stepLines: stepsEnd === -1 ? steps : steps.slice(0, stepsEnd),
  };
}

function startsWithAmount(line) {
  if (NUMBERED_STEP.test(line)) return false;
  return MEASURED.test(line) || LOOSELY_MEASURED.test(line);
}

// ---------- Ingredients ----------

function readIngredients(lines) {
  const ingredients = [];
  let waiting = ""; // some sites put the amount on its own line, above the name
  for (const line of lines) {
    const isSubheading = /:$/.test(line) || /^for (?:the|serving)\b/i.test(line);
    if (CLUTTER.test(line) || isSubheading) continue;

    const whole = `${waiting} ${line}`.trim();
    if (ONLY_AMOUNT.test(whole)) {
      waiting = whole;
      continue;
    }
    waiting = "";
    ingredients.push(readIngredient(whole));
  }
  return ingredients;
}

function readIngredient(line) {
  let amount = "";
  let name = line;

  const measured = line.match(MEASURED);
  const loose = line.match(LOOSELY_MEASURED);
  if (measured && measured[3]) {
    amount = measured[1] + (measured[2] ?? "");
    // "200g" reads better as "200 g"
    amount = amount.replace(new RegExp(`([\\d${FRACTIONS}])([a-z])`, "gi"), "$1 $2");
    name = measured[3];
  } else if (loose) {
    [, amount, name] = loose;
  }

  name = name.replace(/^of\s+/i, "").replace(/^[,\s]+|[*\s]+$/g, "") || line;
  name = name[0].toUpperCase() + name.slice(1);
  return { amount: amount.trim(), name, aisle: guessAisle(name) };
}

function guessAisle(name) {
  const text = name.toLowerCase();

  // If you've used this ingredient before, put it where you put it last time.
  const known = data.recipes
    .flatMap((recipe) => recipe.ingredients)
    .findLast((ingredient) => ingredient.name.toLowerCase() === text);
  if (known) return known.aisle;

  if (/\bfrozen\b/.test(text) && GROCERIES.aisles.includes("Frozen")) return "Frozen";

  // The longest matching word wins, so "peanut butter" beats "butter".
  let best = { aisle: GROCERIES.aisles.includes("Pantry") ? "Pantry" : GROCERIES.aisles[0], length: 0 };
  for (const [aisle, words] of Object.entries(AISLE_WORDS)) {
    if (!GROCERIES.aisles.includes(aisle)) continue;
    for (const word of words) {
      const found = new RegExp(`\\b${word}(?:e?s)?\\b`).test(text);
      if (found && word.length > best.length) best = { aisle, length: word.length };
    }
  }
  return best.aisle;
}

// ---------- Steps ----------

function readSteps(lines) {
  let number = 0;
  return lines
    .filter((line) => !CLUTTER.test(line) && !PHOTO_CREDIT.test(line))
    .map((line) => line.replace(NUMBERED_STEP, ""))
    .filter((line) => line && !/^\d+$/.test(line)) // leftover "Step 1" or "1" lines
    .map((line) => (/:$/.test(line) ? line : `${++number}. ${line}`)) // "For the sauce:" isn't a step
    .join("\n");
}

// ---------- The paste pop-up ----------

document.querySelector("#paste-recipe-button").onclick = () => {
  pasteForm.reset();
  pasteMessage.textContent = "";
  pasteDialog.showModal();
};

document.querySelector("#cancel-paste-button").onclick = () => pasteDialog.close();

pasteForm.onsubmit = (event) => {
  event.preventDefault();
  const recipe = readRecipeText(pasteForm.elements.recipeText.value);
  if (recipe.ingredients.length === 0) {
    pasteMessage.textContent =
      "I couldn't find any ingredients. Copy the ingredient list and steps, not just the link.";
    return;
  }
  pasteDialog.close();
  editRecipe(recipe); // it has no id yet, so it's treated as new
};
