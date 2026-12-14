// SPENDING: the expenses tab, shown one month at a time.
// It borrows make(), makeEntry(), makeStepper(), update() and the date helpers from app.js.
// A saved expense looks like:
//   { id: "...", date: "2026-12-14", cents: 1250, category: "Food", description: "Lunch" }
// Amounts are saved in whole cents, because adding decimals like 0.1 + 0.2 goes slightly wrong.

const spendingForm = document.querySelector("#spending-form"); // lives in index.html
const spendingFields = spendingForm.elements;

let spendingMonthsAgo = 0; // which month you're looking at: 0 is this month

spendingFields.category.replaceChildren(
  ...SPENDING.categories.map((category) => new Option(category, category))
);

function showMoney(cents) {
  // narrowSymbol shows "$" instead of "CA$" on devices set to another country.
  const format = {
    style: "currency",
    currency: SPENDING.currency,
    currencyDisplay: "narrowSymbol",
  };
  return (cents / 100).toLocaleString(undefined, format);
}

function addUp(expenses) {
  return expenses.reduce((total, expense) => total + expense.cents, 0);
}

// month looks like "2026-12"
function expensesInMonth(month) {
  return data.expenses.filter((expense) => expense.date.startsWith(month));
}

// ---------- Drawing the month ----------

function drawSpending() {
  fillInToday(spendingFields.spentOn);

  const now = new Date();
  const firstDay = new Date(now.getFullYear(), now.getMonth() - spendingMonthsAgo, 1);
  const expenses = expensesInMonth(toDateText(firstDay).slice(0, 7)).toSorted((a, b) =>
    b.date.localeCompare(a.date) // newest first
  );

  const monthName = firstDay.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const stepper = makeStepper(monthName, {
    back: () => spendingMonthsAgo++,
    forward: () => spendingMonthsAgo--,
    canGoForward: true, // so you can see bills you entered ahead of time
  });

  const summary = make("section", "aisle");
  summary.append(
    make("h2", "", "Total spent"),
    make("p", "big-number", showMoney(addUp(expenses))),
    ...makeCategoryBars(expenses)
  );

  const log = make("section", "aisle");
  log.append(make("h2", "", "Expenses"));
  if (expenses.length === 0) log.append(make("p", "entry-detail", "Nothing this month."));
  log.append(
    ...expenses.map((expense) =>
      makeEntry({
        title: expense.description || expense.category,
        details: [`${showDate(expense.date)}, ${expense.category}`],
        amount: showMoney(expense.cents),
        onRemove: () =>
          update({ expenses: data.expenses.filter((old) => old.id !== expense.id) }),
      })
    )
  );

  find("#board").replaceChildren(stepper, summary, log);
}

// One bar per category, biggest first. The biggest fills the full width.
function makeCategoryBars(expenses) {
  const categories = [...new Set(expenses.map((expense) => expense.category))];
  const totals = categories
    .map((name) => [name, addUp(expenses.filter((expense) => expense.category === name))])
    .sort((a, b) => b[1] - a[1]);

  return totals.map(([name, cents]) => {
    const row = make("div", "bar-row");
    const bar = make("div", "bar");
    bar.style.width = `${(cents / totals[0][1]) * 100}%`;
    row.append(make("span", "", name), make("span", "amount-text", showMoney(cents)), bar);
    return row;
  });
}

// ---------- Adding an expense ----------

spendingForm.onsubmit = async (event) => {
  event.preventDefault();
  const date = spendingFields.spentOn.value;
  const expense = {
    id: newId(),
    date,
    cents: Math.round(Number(spendingFields.amount.value) * 100),
    category: spendingFields.category.value,
    description: spendingFields.description.value.trim(),
  };

  // Jump to the month the expense belongs to, so you can see it was added.
  const previousMonth = spendingMonthsAgo;
  const now = new Date();
  const [year, month] = date.split("-").map(Number);
  spendingMonthsAgo = (now.getFullYear() - year) * 12 + (now.getMonth() + 1 - month);

  if (await update({ expenses: [...data.expenses, expense] })) {
    spendingFields.amount.value = "";
    spendingFields.description.value = "";
    spendingFields.amount.focus();
  } else {
    spendingMonthsAgo = previousMonth;
  }
};
