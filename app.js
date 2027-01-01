
const form = document.querySelector("#task-form");
const textInput = document.querySelector("#task-text");
const timeInput = document.querySelector("#task-time");
const list = document.querySelector("#task-list");
const empty = document.querySelector("#empty");
const clearDone = document.querySelector("#clear-done");
const STORAGE_KEY = "prosto-delo-tasks-v1";

let tasks = loadTasks();

const searchInput = document.createElement("input");
searchInput.type = "search";
searchInput.placeholder = "Найти дело...";
searchInput.setAttribute("aria-label", "Поиск задач");
searchInput.style.marginTop = "18px";
searchInput.style.marginBottom = "4px";
list.parentElement.insertBefore(searchInput, list);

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

  const query = searchInput.value.trim().toLocaleLowerCase("ru");

  const sortedTasks = [...tasks].sort((a, b) => {
    if (a.done !== b.done) return Number(a.done) - Number(b.done);
    if (!a.time && !b.time) return 0;
    if (!a.time) return 1;
    if (!b.time) return -1;
    return a.time.localeCompare(b.time);
  });

  const filteredTasks = sortedTasks.filter((task) =>
    task.text.toLocaleLowerCase("ru").includes(query)
  );

  empty.hidden = filteredTasks.length > 0;

  if (filteredTasks.length === 0) {
    empty.textContent = query
      ? "Ничего не найдено."
      : "Пока дел нет. Добавьте первое напоминание выше.";
  }

  filteredTasks.forEach((task) => {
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

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "edit";
    edit.textContent = "Редактировать";

    edit.addEventListener("click", () => {
      const editForm = document.createElement("div");
      editForm.className = "edit-form";

      const editText = document.createElement("input");
      editText.type = "text";
      editText.maxLength = 100;
      editText.value = task.text;
      editText.setAttribute("aria-label", "Название задачи");

      const editTime = document.createElement("input");
      editTime.type = "time";
      editTime.value = task.time || "";
      editTime.setAttribute("aria-label", "Время задачи");

      const save = document.createElement("button");
      save.type = "button";
      save.textContent = "Сохранить";

      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "secondary";
      cancel.textContent = "Отмена";

      save.addEventListener("click", () => {
        const newText = editText.value.trim();

        if (!newText) {
          editText.focus();
          return;
        }

        task.text = newText;
        task.time = editTime.value;
        saveTasks();
        render();
      });

      cancel.addEventListener("click", render);

      editForm.append(editText, editTime, save, cancel);
      details.replaceChildren(editForm);
      editText.focus();
    });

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

    actions.append(edit, remove);
    item.append(checkbox, details, actions);
    list.append(item);
  });
}

searchInput.addEventListener("input", render);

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

document.querySelector("#today").textContent =
  new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(now);

render();
