// TODAY: the opening tab. It stores nothing itself, it just gathers from the other tabs.
// It borrows from app.js (cards and dates), habits.js and spending.js.

function drawToday() {
  const today = daysAgo(0);
  const lastDay = daysAgo(-TODAY.daysAhead); // a negative number looks ahead

  // Every unfinished card with a due date, from every board, earliest first.
  const dueCards = BOARDS.flatMap((board) =>
    data.cards
      .filter((card) => card.board === board.id && card.due && !isFinished(card, board))
      .map((card) => ({ card, board }))
  ).sort((a, b) => a.card.due.localeCompare(b.card.due));

  const dueNow = dueCards.filter(({ card }) => card.due <= today);
  const comingUp = dueCards.filter(({ card }) => card.due > today && card.due <= lastDay);

  find("#board").replaceChildren(
    make("p", "grocery-summary", showDate(today)),
    makeDueSection("Due today or overdue", dueNow, "Nothing due. Nice!"),
    makeDueSection(`Next ${TODAY.daysAhead} days`, comingUp, "Nothing coming up."),
    makeTodaysHabits(today),
    makeSpendingSummary()
  );
}

function makeDueSection(title, dueCards, emptyMessage) {
  const section = make("section", "aisle");
  section.append(make("h2", "", `${title} (${dueCards.length})`));
  if (dueCards.length === 0) section.append(make("p", "entry-detail", emptyMessage));
  section.append(
    ...dueCards.map(({ card, board }) => {
      const button = makeCard(card, board);
      const column = board.columns.find((item) => item.id === columnOf(card, board));
      button.append(make("span", "notes", `${board.name}: ${column.name}`));
      return button;
    })
  );
  return section;
}

function makeTodaysHabits(today) {
  const section = make("section", "aisle");
  const done = data.habits.filter((habit) => habit.days.includes(today)).length;
  section.append(make("h2", "", `Habits (${done} of ${data.habits.length})`));

  if (data.habits.length === 0) {
    section.append(make("p", "entry-detail", "Add habits on the Habits tab."));
  }
  // Same order as the Habits tab, with any unknown routines last.
  const position = (habit) => {
    const index = HABITS.routines.indexOf(habit.routine);
    return index === -1 ? HABITS.routines.length : index;
  };
  const habits = data.habits.toSorted((a, b) => position(a) - position(b));
  section.append(...habits.map((habit) => makeHabitRow(habit, today, false)));
  return section;
}

function makeSpendingSummary() {
  const section = make("section", "aisle");
  const openButton = makeButton("See spending", () => {
    spendingMonthsAgo = 0;
    openTab(SPENDING);
  });
  section.append(
    make("h2", "", "Spent this month"),
    make("p", "big-number", showMoney(addUp(expensesInMonth(daysAgo(0).slice(0, 7))))),
    openButton
  );
  return section;
}
