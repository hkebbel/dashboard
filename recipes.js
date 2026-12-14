// RECIPES: the recipe tab, the pop-up for reading a recipe, and the one for editing it.
// It borrows make(), update() and newId() from app.js.
// A saved recipe looks like:
//   { id: "...", name: "Pancakes", category: "Breakfast", steps: "Mix. Fry.",
//     ingredients: [{ amount: "2 cups", name: "Flour", aisle: "Pantry" }] }

// These all live in index.html.
const recipeSearch = document.querySelector("#recipe-search");
const recipeView = document.querySelector("#recipe-view");
const recipeDialog = document.querySelector("#recipe-dialog");
const recipeForm = document.querySelector("#recipe-form");
const recipeFields = recipeForm.elements;
const ingredientRows = document.querySelector("#ingredient-rows");

let viewedRecipe = null; // the recipe open for reading
let editingRecipeId = null; // the recipe open for editing, or null for a new one
let recipeBeforeEdit = ""; // used to notice unsaved changes

// ---------- The list ----------

function drawRecipes() {
  const search = recipeSearch.value.trim().toLowerCase();
  const matches = data.recipes.filter((recipe) =>
    [recipe.name, ...recipe.ingredients.map((ingredient) => ingredient.name)].some((text) =>
      text.toLowerCase().includes(search)
    )
  );

  // Recipes whose category was renamed or removed in config.js go under "Other".
  const known = RECIPES.categories;
  const groups = known.map((category) => [
    category,
    matches.filter((recipe) => recipe.category === category),
  ]);
  groups.push(["Other", matches.filter((recipe) => !known.includes(recipe.category))]);

  const sections = groups
    .filter(([, recipes]) => recipes.length > 0) // hide empty categories
    .map(([category, recipes]) => {
      const section = make("section", "aisle");
      section.append(make("h2", "", category), ...recipes.map(makeRecipeCard));
      return section;
    });

  if (sections.length === 0) {
    const message = data.recipes.length ? "No recipes match your search." : "No recipes yet.";
    sections.push(make("p", "grocery-summary", message));
  }
  find("#board").replaceChildren(...sections);
}

function makeRecipeCard(recipe) {
  const button = make("button", "card");
  button.type = "button";
  button.onclick = () => openRecipe(recipe);
  const count = recipe.ingredients.length;
  button.append(
    make("span", "title", recipe.name),
    make("span", "notes", `${count} ingredient${count === 1 ? "" : "s"}`)
  );
  return button;
}

recipeSearch.oninput = () => drawRecipes();
document.querySelector("#new-recipe-button").onclick = () => editRecipe(null);

// ---------- Reading a recipe ----------

function openRecipe(recipe) {
  viewedRecipe = recipe;
  find("#recipe-view-name").textContent = recipe.name;
  find("#recipe-view-steps").textContent = recipe.steps || "No steps written yet.";

  find("#recipe-view-ingredients").replaceChildren(
    ...recipe.ingredients.map((ingredient) => {
      const label = make("label", "ingredient-check");
      const checkbox = make("input");
      checkbox.type = "checkbox";
      checkbox.checked = true;
      checkbox.onchange = updateAddButton;
      label.append(checkbox, make("span", "", `${ingredient.amount} ${ingredient.name}`.trim()));
      return label;
    })
  );
  updateAddButton();
  recipeView.showModal();
}

// The ingredients that are still ticked. Checkboxes are in the same order as the recipe.
function tickedIngredients() {
  const checkboxes = [...recipeView.querySelectorAll("input")];
  return viewedRecipe.ingredients.filter((ingredient, index) => checkboxes[index].checked);
}

function updateAddButton() {
  const count = tickedIngredients().length;
  const button = find("#add-to-groceries-button");
  button.textContent = `Add ${count} to groceries`;
  button.disabled = count === 0;
}

document.querySelector("#add-to-groceries-button").onclick = async (event) => {
  const button = event.currentTarget;
  const items = tickedIngredients().map(({ amount, name, aisle }) => ({
    id: newId(),
    name: amount ? `${name} (${amount})` : name,
    aisle,
    checked: false,
  }));
  button.disabled = true; // stops a double tap adding everything twice
  if (await update({ groceries: [...data.groceries, ...items] })) {
    button.textContent = `Added ${items.length} ✓`;
  } else {
    button.disabled = false;
  }
};

document.querySelector("#close-recipe-button").onclick = () => recipeView.close();
document.querySelector("#edit-recipe-button").onclick = () => {
  recipeView.close();
  editRecipe(viewedRecipe);
};

// ---------- Adding and editing ----------

// Pass a saved recipe to edit it, null for a blank form, or a recipe without an id
// (from recipe-import.js) to check it before it is saved for the first time.
function editRecipe(recipe) {
  const isPasted = Boolean(recipe && !recipe.id);
  editingRecipeId = recipe?.id ?? null;
  find("#recipe-dialog-title").textContent = isPasted
    ? "Check your recipe"
    : recipe ? "Edit recipe" : "New recipe";
  find("#delete-recipe-button").hidden = !editingRecipeId;

  fillSelect(recipeFields.category, RECIPES.categories, recipe?.category);
  recipeFields.recipeName.value = recipe?.name ?? "";
  recipeFields.steps.value = recipe?.steps ?? "";
  ingredientRows.replaceChildren();
  recipe?.ingredients.forEach(addIngredientRow);
  if (!recipe?.ingredients.length) addIngredientRow();

  // A pasted recipe is unsaved from the start, so Cancel always asks first.
  recipeBeforeEdit = isPasted ? "" : JSON.stringify(readRecipeForm());
  recipeDialog.showModal();
}

// Fills a drop-down. Keeps an old choice even if it was removed from config.js.
function fillSelect(select, choices, selected) {
  const names = selected && !choices.includes(selected) ? [...choices, selected] : choices;
  select.replaceChildren(...names.map((name) => new Option(name, name)));
  select.value = selected || names[0];
}

function addIngredientRow(ingredient) {
  const row = make("div", "ingredient-row");

  const amount = make("input", "amount");
  amount.placeholder = "Amount";
  amount.setAttribute("aria-label", "Amount");
  amount.value = ingredient?.amount ?? "";

  const name = make("input", "name");
  name.placeholder = "Ingredient";
  name.setAttribute("aria-label", "Ingredient");
  name.value = ingredient?.name ?? "";

  // A new row starts on the same aisle as the row above it.
  const aisle = make("select", "aisle-choice");
  aisle.setAttribute("aria-label", "Aisle");
  const previous = ingredientRows.lastElementChild?.querySelector("select").value;
  fillSelect(aisle, GROCERIES.aisles, ingredient?.aisle ?? previous);

  const removeButton = make("button", "", "✕");
  removeButton.type = "button";
  removeButton.setAttribute("aria-label", "Remove ingredient");
  removeButton.onclick = () => row.remove();

  // An amount needs an ingredient to go with it. Completely blank rows are ignored.
  amount.oninput = () => (name.required = amount.value.trim() !== "");
  amount.oninput();

  // Enter starts the next ingredient instead of saving the whole recipe.
  row.onkeydown = (event) => {
    if (event.key !== "Enter" || event.target.tagName !== "INPUT") return;
    event.preventDefault();
    addIngredientRow().querySelector(".amount").focus();
  };

  row.append(amount, name, removeButton, aisle);
  ingredientRows.append(row);
  return row;
}

function readRecipeForm() {
  const ingredients = [...ingredientRows.children].map((row) => ({
    amount: row.querySelector(".amount").value.trim(),
    name: row.querySelector(".name").value.trim(),
    aisle: row.querySelector("select").value,
  }));
  return {
    name: recipeFields.recipeName.value.trim(),
    category: recipeFields.category.value,
    steps: recipeFields.steps.value.trim(),
    ingredients: ingredients.filter((ingredient) => ingredient.name),
  };
}

document.querySelector("#add-ingredient-button").onclick = () =>
  addIngredientRow().querySelector(".amount").focus();

recipeForm.onsubmit = async (event) => {
  event.preventDefault();
  const recipe = { id: editingRecipeId ?? newId(), ...readRecipeForm() };
  if (!recipe.name) return;

  const recipes = editingRecipeId
    ? data.recipes.map((old) => (old.id === editingRecipeId ? { ...old, ...recipe } : old))
    : [...data.recipes, recipe];
  if (await update({ recipes })) recipeDialog.close();
};

// Recipes take a while to type, so check before throwing changes away.
function okToDiscard() {
  const unchanged = JSON.stringify(readRecipeForm()) === recipeBeforeEdit;
  return unchanged || confirm("Discard your changes to this recipe?");
}

document.querySelector("#cancel-recipe-button").onclick = () => {
  if (okToDiscard()) recipeDialog.close();
};

// "cancel" is the Escape key, or the back gesture on some phones.
recipeDialog.oncancel = (event) => {
  if (!okToDiscard()) event.preventDefault();
};

document.querySelector("#delete-recipe-button").onclick = async () => {
  if (!confirm("Delete this recipe?")) return;
  const recipes = data.recipes.filter((recipe) => recipe.id !== editingRecipeId);
  if (await update({ recipes })) recipeDialog.close();
};
