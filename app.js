// APP: draws the page and reacts to taps.
// The pattern throughout: change `data`, save it, then redraw the board.

// The tabs, left to right. Reorder this list to reorder them.
const TABS = [TODAY, ...BOARDS, GROCERIES, RECIPES, HABITS, WORKOUTS, SPENDING];

// Tabs that aren't boards each have their own file with a function that draws them.
const LIST_TABS = {
  today: drawToday,
  groceries: drawGroceries,
  recipes: drawRecipes,
  habits: drawHabits,
  workouts: drawWorkouts,
  spending: drawSpending,
};

let data = EMPTY_DATA; // from storage.js
let currentBoard = TABS[0]; // the tab you are looking at
let editingBoard = null; // the board that card belongs to
let editingId = null; // id of the card open in the pop-up, or null for a new one

const find = (selector) => document.querySelector(selector);
const dialog = find("#card-dialog");
const form = find("#card-form");
const fields = form.elements; // e.g. fields.title is the Title box

// Small helper that creates an element. textContent keeps typed text as plain text.
function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function makeButton(text, onClick, description) {
  const button = make("button", "", text);
  button.type = "button";
  button.onclick = onClick;
  if (description) button.setAttribute("aria-label", description); // for screen readers
  return button;
}

// The "< Today >" bar used to move between days and months.
function makeStepper(title, { back, forward, canGoForward }) {
  const step = (id, change) => () => {
    change();
    draw();
    document.getElementById(id)?.focus();
  };
  const backButton = makeButton("‹", step("step-back", back), "Earlier");
  backButton.id = "step-back";
  const forwardButton = makeButton("›", step("step-forward", forward), "Later");
  forwardButton.id = "step-forward";
  forwardButton.disabled = !canGoForward;

  const stepper = make("div", "stepper");
  stepper.append(backButton, make("strong", "", title), forwardButton);
  return stepper;
}

// One line in a log or history. amount and onRepeat are optional.
function makeEntry({ title, details, amount, onRepeat, onRemove }) {
  const row = make("div", "entry");
  const text = make("div", "entry-text");
  text.append(
    make("span", "", title),
    ...details.filter(Boolean).map((detail) => make("span", "entry-detail", detail))
  );
  row.append(text);
  if (amount) row.append(make("span", "amount-text", amount));
  if (onRepeat) {
    const repeatButton = makeButton("Log again", onRepeat, "Log again: " + title);
    repeatButton.className = "repeat";
    row.append(repeatButton);
  }
  const remove = () => {
    if (confirm(`Delete "${title}"?`)) onRemove();
  };
  row.append(makeButton("✕", remove, "Delete " + title));
  return row;
}

// ---------- Dates ----------
// Dates are saved as text like "2026-12-14", in your own time zone.

function toDateText(date) {
  const twoDigits = (number) => String(number).padStart(2, "0");
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

function fromDateText(text) {
  const [year, month, day] = text.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// daysAgo(0) is today, daysAgo(1) is yesterday.
function daysAgo(count) {
  const now = new Date();
  return toDateText(new Date(now.getFullYear(), now.getMonth(), now.getDate() - count));
}

function showDate(text) {
  const format = { weekday: "short", month: "short", day: "numeric" };
  return fromDateText(text).toLocaleDateString(undefined, format);
}

// Sets a date box to today, unless you picked a different date yourself.
function fillInToday(input) {
  if (input.value && input.value !== input.dataset.filledIn) return;
  input.value = input.dataset.filledIn = daysAgo(0);
}

// ---------- Drawing the page ----------

function draw() {
  const drawList = LIST_TABS[currentBoard.id]; // undefined on a Kanban board
  // Show only the form that belongs to this tab.
  document.querySelectorAll("[data-tab]").forEach((element) => {
    element.hidden = element.dataset.tab !== currentBoard.id;
  });
  // Lets styles.css use a simple list layout instead of side-by-side columns.
  find("#board").classList.toggle("list", Boolean(drawList));
  drawTabs();
  drawBackupReminder();
  if (drawList) drawList();
  else drawBoard();
}

function drawTabs() {
  find("#tabs").replaceChildren(
    ...TABS.map((board) => {
      const button = make("button", "", board.name);
      button.type = "button";
      if (board === currentBoard) button.setAttribute("aria-current", "page");
      button.onclick = () => openTab(board);
      return button;
    })
  );
}

function openTab(tab) {
  currentBoard = tab;
  draw();
  find("#board").scrollLeft = 0;
}

function drawBoard() {
  find("#board").replaceChildren(
    ...currentBoard.columns.map((column) => {
      const cards = data.cards.filter(
        (card) => card.board === currentBoard.id && columnOf(card, currentBoard) === column.id
      );
      const section = make("section", "column");
      const addButton = make("button", "", "+ Add card");
      addButton.type = "button";
      addButton.onclick = () => openDialog(null, column.id, currentBoard);
      section.append(
        make("h2", "", `${column.name} (${cards.length})`),
        ...cards.map((card) => makeCard(card, currentBoard)),
        addButton
      );
      return section;
    })
  );
}

// If you remove a column from config.js, its cards show up in the first column.
function columnOf(card, board) {
  const exists = board.columns.some((column) => column.id === card.column);
  return exists ? card.column : board.columns[0].id;
}

// Finished means the column with the id "done", or the last column if there isn't one.
function isFinished(card, board) {
  const doneColumn = board.columns.find((column) => column.id === "done") ?? board.columns.at(-1);
  return columnOf(card, board) === doneColumn.id;
}

function makeCard(card, board) {
  const button = make("button", "card");
  button.type = "button";
  button.onclick = () => openDialog(card, columnOf(card, board), board);

  if (card.label) {
    const label = make("span", "label", card.label);
    const match = board.labels.find((item) => item.name === card.label);
    label.style.background = match ? match.color : "#4b5563";
    button.append(label);
  }
  button.append(make("span", "title", card.title));
  if (card.notes) button.append(make("span", "notes", card.notes));
  if (card.due) button.append(makeDueDate(card, board));
  return button;
}

function makeDueDate(card, board) {
  const overdue = card.due < daysAgo(0) && !isFinished(card, board);
  const text = fromDateText(card.due).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return make("span", overdue ? "due overdue" : "due", (overdue ? "Overdue: " : "Due ") + text);
}

// ---------- Saving ----------

// Saves first and only then updates the screen, so you never see unsaved changes.
// Pass only the part that changed, e.g. update({ cards: newCards }).
async function update(changes) {
  const newData = { ...data, ...changes };
  try {
    await storage.save(newData);
  } catch (error) {
    alert("Could not save: " + error.message);
    return false;
  }
  data = newData;
  draw();
  return true;
}

// ---------- The add/edit pop-up ----------

function openDialog(card, columnId, board) {
  editingBoard = board;
  editingId = card ? card.id : null;
  find("#dialog-title").textContent = card ? "Edit card" : "New card";
  find("#delete-button").hidden = !card;

  const labelNames = board.labels.map((label) => label.name);
  // Keep a card's old label as a choice even if it was removed from config.js.
  if (card?.label && !labelNames.includes(card.label)) labelNames.push(card.label);
  fields.label.replaceChildren(
    new Option("None", ""),
    ...labelNames.map((name) => new Option(name, name))
  );
  fields.column.replaceChildren(
    ...board.columns.map((column) => new Option(column.name, column.id))
  );

  fields.title.value = card?.title ?? "";
  fields.notes.value = card?.notes ?? "";
  fields.due.value = card?.due ?? "";
  fields.label.value = card?.label ?? "";
  fields.column.value = columnId;
  dialog.showModal();
}

form.onsubmit = async (event) => {
  event.preventDefault(); // stop the browser reloading the page
  const title = fields.title.value.trim();
  if (!title) return;

  const card = {
    id: editingId ?? newId(),
    board: editingBoard.id,
    column: fields.column.value,
    title,
    notes: fields.notes.value.trim(),
    due: fields.due.value,
    label: fields.label.value,
  };
  const newCards = editingId
    ? data.cards.map((old) => (old.id === editingId ? { ...old, ...card } : old))
    : [...data.cards, card];
  if (await update({ cards: newCards })) dialog.close();
};

find("#cancel-button").onclick = () => dialog.close();

find("#delete-button").onclick = async () => {
  if (!confirm("Delete this card?")) return;
  const newCards = data.cards.filter((card) => card.id !== editingId);
  if (await update({ cards: newCards })) dialog.close();
};

// ---------- Backups ----------

async function exportBackup() {
  const name = `dashboard-backup-${daysAgo(0)}.json`;
  const file = new File([JSON.stringify(data, null, 2)], name, { type: "application/json" });

  // Phones get the share menu, where you can pick "Save to Files". Computers download it.
  const onPhone = matchMedia("(pointer: coarse)").matches;
  if (onPhone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch (error) {
      if (error.name !== "AbortError") alert("Could not export: " + error.message);
      return; // closed the menu or it failed, so this doesn't count as a backup
    }
  } else {
    const link = make("a");
    link.href = URL.createObjectURL(file);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }
  storage.setLastBackup(daysAgo(0));
  drawBackupReminder();
}

find("#export-button").onclick = exportBackup;
find("#backup-now-button").onclick = exportBackup;

function drawBackupReminder() {
  const hasData = Object.keys(EMPTY_DATA).some((kind) => data[kind].length > 0);
  const lastBackup = storage.getLastBackup();
  const due = lastBackup === null || lastBackup <= daysAgo(BACKUP_REMINDER_DAYS);

  find("#backup-reminder").hidden = !(hasData && due);
  if (lastBackup === null) {
    find("#backup-message").textContent = "You haven't backed up this device yet.";
  } else {
    // Rounding covers the days that are 23 or 25 hours long when clocks change.
    const milliseconds = fromDateText(daysAgo(0)) - fromDateText(lastBackup);
    const days = Math.round(milliseconds / (24 * 60 * 60 * 1000));
    find("#backup-message").textContent = `Last backup: ${days} day${days === 1 ? "" : "s"} ago.`;
  }
}

find("#import-button").onclick = () => find("#import-file").click();

find("#import-file").onchange = async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const imported = storage.parse(await file.text());
    // e.g. "4 cards, 12 groceries, 3 recipes, ..."
    const count = (d) =>
      Object.keys(EMPTY_DATA).map((kind) => `${d[kind].length} ${kind}`).join(", ");
    const question = `Replace everything here:\n${count(data)}\n\nWith this backup:\n${count(imported)}`;
    if (confirm(question)) await update(imported);
  } catch (error) {
    alert("Could not import that file: " + error.message);
  }
  event.target.value = ""; // lets you pick the same file again
};

// ---------- Start ----------

async function start() {
  document.title = APP_NAME;
  find("#app-name").textContent = APP_NAME;
  try {
    data = await storage.load();
  } catch (error) {
    // Don't draw the board: saving now would overwrite data we couldn't read.
    find("#board").textContent = "Your saved data could not be read: " + error.message;
    find("#export-button").disabled = true;
    find("#import-button").disabled = true;
    return;
  }
  draw();

  // If the page was left open overnight, catch up with the new day when you return.
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) draw();
  });
}

start();
