// GROCERIES: the checklist tab.
// It borrows make(), update() and newId() from app.js.
// A saved item looks like: { id: "...", name: "Milk", aisle: "Dairy", checked: false }

const groceryForm = document.querySelector("#grocery-form"); // lives in index.html
const groceryFields = groceryForm.elements;

groceryFields.aisle.replaceChildren(
  ...GROCERIES.aisles.map((aisle) => new Option(aisle, aisle))
);

// ---------- Drawing the list ----------

function drawGroceries() {
  const items = data.groceries;
  const checkedCount = items.filter((item) => item.checked).length;

  // Items whose aisle was renamed or removed in config.js go under "Other".
  const known = GROCERIES.aisles;
  const groups = known.map((aisle) => [aisle, items.filter((item) => item.aisle === aisle)]);
  groups.push(["Other", items.filter((item) => !known.includes(item.aisle))]);

  const summary = make(
    "p",
    "grocery-summary",
    items.length ? `${checkedCount} of ${items.length} in the cart` : "Your list is empty."
  );

  const clearButton = make("button", "", "Remove checked items");
  clearButton.type = "button";
  clearButton.hidden = checkedCount === 0;
  clearButton.onclick = () => {
    if (!confirm(`Remove ${checkedCount} checked item(s)?`)) return;
    update({ groceries: data.groceries.filter((item) => !item.checked) });
  };

  find("#board").replaceChildren(
    summary,
    ...groups
      .filter(([, aisleItems]) => aisleItems.length > 0) // hide empty aisles
      .map(([aisle, aisleItems]) => makeAisle(aisle, aisleItems)),
    clearButton
  );
}

function makeAisle(aisle, items) {
  const section = make("section", "aisle");
  section.append(make("h2", "", aisle), ...items.map(makeGroceryItem));
  return section;
}

function makeGroceryItem(item) {
  const row = make("div", "grocery-item");

  // The checkbox sits inside the label, so tapping the name also checks it.
  const label = make("label");
  const checkbox = make("input");
  checkbox.type = "checkbox";
  checkbox.id = "grocery-" + item.id;
  checkbox.checked = item.checked;
  checkbox.onchange = async () => {
    const checked = checkbox.checked;
    const saved = await update({
      groceries: data.groceries.map((old) => (old.id === item.id ? { ...old, checked } : old)),
    });
    if (!saved) checkbox.checked = !checked;
    // The list was redrawn, so put keyboard users back where they were.
    document.getElementById(checkbox.id)?.focus();
  };
  label.append(checkbox, make("span", "", item.name));

  const removeButton = make("button", "", "✕");
  removeButton.type = "button";
  removeButton.setAttribute("aria-label", "Remove " + item.name);
  removeButton.onclick = () =>
    update({ groceries: data.groceries.filter((old) => old.id !== item.id) });

  row.append(label, removeButton);
  return row;
}

// ---------- Adding an item ----------

groceryForm.onsubmit = async (event) => {
  event.preventDefault();
  const name = groceryFields.itemName.value.trim();
  if (!name) return;

  const item = { id: newId(), name, aisle: groceryFields.aisle.value, checked: false };
  if (await update({ groceries: [...data.groceries, item] })) {
    groceryFields.itemName.value = ""; // the aisle stays put, ready for the next item
    groceryFields.itemName.focus();
  }
};
