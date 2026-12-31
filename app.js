const form = document.querySelector("#task-form");
const textInput = document.querySelector("#task-text");
const timeInput = document.querySelector("#task-time");
const list = document.querySelector("#task-list");
const empty = document.querySelector("#empty");
const clearDone = document.querySelector("#clear-done");
const STORAGE_KEY = "prosto-delo-tasks-v1";

let tasks = loadTasks();

function loadTasks() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function render() {
  list.replaceChildren();
  empty.hidden = tasks.length > 0;

  tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task${task.done ? " done" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", `Выполнено: ${task.text}`);
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveTasks();
      render();
    });

    const details = document.createElement("div");
    const title = document.createElement("div");
    title.className = "task-text";
    title.textContent = task.text;
    details.append(title);

    if (task.time) {
      const time = document.createElement("span");
      time.className = "task-time";
      time.textContent = `Время: ${task.time}`;
      details.append(time);
    }

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete";
    remove.textContent = "Удалить";
    remove.setAttribute("aria-label", `Удалить: ${task.text}`);
    remove.addEventListener("click", () => {
      tasks = tasks.filter((entry) => entry.id !== task.id);
      saveTasks();
      render();
    });

    item.append(checkbox, details, remove);
    list.append(item);
  });
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = textInput.value.trim();
  if (!text) return;

  tasks.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text,
    time: timeInput.value,
    done: false
  });
  saveTasks();
  render();
  form.reset();
  textInput.focus();
});

clearDone.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.done);
  saveTasks();
  render();
});

const now = new Date();
document.querySelector("#today").textContent = new Intl.DateTimeFormat("ru-RU", {
  weekday: "long", day: "numeric", month: "long", year: "numeric"
}).format(now);

render();
