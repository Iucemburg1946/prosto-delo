const form = document.querySelector("#task-form");
const textInput = document.querySelector("#task-text");
const timeInput = document.querySelector("#task-time");
const list = document.querySelector("#task-list");
const empty = document.querySelector("#empty");
const clearDone = document.querySelector("#clear-done");

const STORAGE_KEY = "prosto-delo-tasks-v1";

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(year, month - 1, day));
}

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

// Поле даты при добавлении дела
const dateWrap = document.createElement("div");
const dateLabel = document.createElement("label");
dateLabel.textContent = "Дата";

const dateInput = document.createElement("input");
dateInput.type = "date";
dateInput.min = localDateString();
dateInput.value = localDateString();

dateLabel.append(dateInput);
dateWrap.append(dateLabel);

form.querySelector(".form-row").insertBefore(
  dateWrap,
  form.querySelector("button")
);

// Поиск
const searchInput = document.createElement("input");
searchInput.type = "search";
searchInput.placeholder = "Найти дело...";
searchInput.setAttribute("aria-label", "Поиск задач");
searchInput.style.marginTop = "18px";
searchInput.style.marginBottom = "4px";

list.parentElement.insertBefore(searchInput, list);

function render() {
  list.replaceChildren();

  const today = localDateString();
  const query = searchInput.value.trim().toLocaleLowerCase("ru");

  const filteredTasks = tasks.filter(task =>
    task.text.toLocaleLowerCase("ru").includes(query)
  );

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const dateA = a.date || today;
    const dateB = b.date || today;

    if (dateA !== dateB) return dateA.localeCompare(dateB);
    if (a.done !== b.done) return Number(a.done) - Number(b.done);
    if (!a.time && !b.time) return 0;
    if (!a.time) return 1;
    if (!b.time) return -1;

    return a.time.localeCompare(b.time);
  });

  empty.hidden = sortedTasks.length > 0;

  if (sortedTasks.length === 0) {
    empty.textContent = query
      ? "Ничего не найдено."
      : "Пока дел нет. Добавьте первое напоминание выше.";
  }

  const todayTasks = sortedTasks.filter(
    task => (task.date || today) === today
  );

  const futureTasks = sortedTasks.filter(
    task => (task.date || today) > today
  );

  function addHeading(title) {
    const heading = document.createElement("li");
    heading.className = "section-title";
    heading.textContent = title;
    heading.style.listStyle = "none";
    heading.style.fontWeight = "bold";
    heading.style.margin = "18px 0 10px";
    list.append(heading);
  }

  function addTask(task) {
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

    const taskDate = task.date || today;

    if (taskDate > today) {
      const dateLabel = document.createElement("span");
      dateLabel.className = "task-time";
      dateLabel.textContent = formatDate(taskDate);
      details.append(dateLabel);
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

      const editDate = document.createElement("input");
      editDate.type = "date";
      editDate.min = today;
      editDate.value = task.date || today;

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
        task.date = editDate.value || today;

        saveTasks();
        render();
      });

      cancel.addEventListener("click", render);

      editForm.append(
        editText,
        editTime,
        editDate,
        save,
        cancel
      );

      details.replaceChildren(editForm);
      editText.focus();
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete";
    remove.textContent = "Удалить";

    remove.addEventListener("click", () => {
      tasks = tasks.filter(entry => entry.id !== task.id);
      saveTasks();
      render();
    });

    actions.append(edit, remove);
    item.append(checkbox, details, actions);
    list.append(item);
  }

  if (todayTasks.length > 0) {
    addHeading("Сегодня");
    todayTasks.forEach(addTask);
  }

  if (futureTasks.length > 0) {
    addHeading("Будущие дни");
    futureTasks.forEach(addTask);
  }
}

// Добавление дела
form.addEventListener("submit", event => {
  event.preventDefault();

  const text = textInput.value.trim();
  if (!text) return;

  tasks.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text,
    time: timeInput.value,
    date: dateInput.value || localDateString(),
    done: false
  });

  saveTasks();
  render();
  form.reset();
  dateInput.value = localDateString();
  textInput.focus();
});

// Поиск
searchInput.addEventListener("input", render);

// Очистка выполненных
clearDone.addEventListener("click", () => {
  tasks = tasks.filter(task => !task.done);
  saveTasks();
  render();
});

// Звуковое напоминание
let audioContext = null;
const alertedTasks = new Set();

function unlockSound() {
  if (!audioContext) {
    const Audio = window.AudioContext || window.webkitAudioContext;

    if (Audio) {
      audioContext = new Audio();
    }
  }

  if (audioContext && audioContext.state === "suspended") {
    audioContext.resume();
  }
}

document.addEventListener("pointerdown", unlockSound);

function playSound() {
  if (!audioContext || audioContext.state !== "running") {
    return false;
  }

  const start = audioContext.currentTime;

  for (let i = 0; i < 3; i++) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.value = 880;

    gain.gain.setValueAtTime(0.25, start + i * 0.35);
    gain.gain.exponentialRampToValueAtTime(
      0.001,
      start + i * 0.35 + 0.2
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start(start + i * 0.35);
    oscillator.stop(start + i * 0.35 + 0.2);
  }

  return true;
}

function checkReminders() {
  const now = new Date();
  const today = localDateString(now);

  const currentTime =
    String(now.getHours()).padStart(2, "0") +
    ":" +
    String(now.getMinutes()).padStart(2, "0");

  tasks.forEach(task => {
    const taskDate = task.date || today;

    if (
      !task.done &&
      taskDate === today &&
      task.time === currentTime &&
      !alertedTasks.has(task.id)
    ) {
      if (playSound()) {
        alertedTasks.add(task.id);
      }
    }
  });
}

setInterval(checkReminders, 1000);

// Дата на странице
document.querySelector("#today").textContent =
  new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date());

render();
