const form = document.getElementById("add-habit-form");
const nameInput = document.getElementById("habit-name");
const formError = document.getElementById("form-error");
const habitList = document.getElementById("habit-list");
const emptyState = document.getElementById("empty-state");

function showFormError(message) {
  formError.textContent = message;
  formError.hidden = !message;
}

async function loadStats(habitId, streakBadge, totalCheckins) {
  const res = await fetch(`/api/habits/${habitId}/stats`);
  if (!res.ok) return;
  const stats = await res.json();
  streakBadge.textContent = `\u{1F525} ${stats.current_streak}`;
  streakBadge.title = `Longest streak: ${stats.longest_streak}`;
  const count = stats.total_checkins;
  totalCheckins.textContent = `${count} check-in${count === 1 ? "" : "s"}`;
}

function renderHabit(habit) {
  const item = document.createElement("li");
  item.className = "habit";
  item.dataset.id = habit.id;

  const stats = document.createElement("span");
  stats.className = "habit-stats";
  const streakBadge = document.createElement("span");
  streakBadge.className = "streak-badge";
  const totalCheckins = document.createElement("span");
  totalCheckins.className = "total-checkins";
  stats.append(streakBadge, totalCheckins);
  loadStats(habit.id, streakBadge, totalCheckins).catch(() => {});

  const toggle = document.createElement("label");
  toggle.className = "done-toggle";
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.checked = habit.checked_today;
  checkbox.disabled = habit.checked_today;
  checkbox.addEventListener("change", async () => {
    checkbox.disabled = true;
    try {
      await fetch(`/api/habits/${habit.id}/checkins`, { method: "POST" });
    } finally {
      // Re-render from server state whether or not the request succeeded.
      await loadHabits();
    }
  });
  toggle.append(checkbox, document.createTextNode("Done today"));

  const name = document.createElement("span");
  name.className = "habit-name";
  name.textContent = habit.name;

  const archiveButton = document.createElement("button");
  archiveButton.className = "archive-button";
  archiveButton.type = "button";
  archiveButton.textContent = "Archive";
  archiveButton.addEventListener("click", async () => {
    try {
      await fetch(`/api/habits/${habit.id}/archive`, { method: "POST" });
    } finally {
      await loadHabits();
    }
  });

  item.append(name, stats, toggle, archiveButton);
  return item;
}

async function loadHabits() {
  const res = await fetch("/api/habits");
  const habits = await res.json();
  habitList.replaceChildren(...habits.map(renderHabit));
  emptyState.hidden = habits.length > 0;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  showFormError("");
  const res = await fetch("/api/habits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: nameInput.value }),
  });
  if (!res.ok) {
    const body = await res.json();
    showFormError(body.error ?? "Something went wrong");
    return;
  }
  nameInput.value = "";
  await loadHabits();
});

loadHabits().catch(() => {
  showFormError("Could not load habits. Is the server running?");
});
