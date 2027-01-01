
"use strict";

// ==========================================
// ПРОСТО ДЕЛО — версия с улучшениями
// ==========================================

const form = document.querySelector("#task-form");
const textInput = document.querySelector("#task-text");
const timeInput = document.querySelector("#task-time");
const list = document.querySelector("#task-list");
const empty = document.querySelector("#empty");
const clearDone = document.querySelector("#clear-done");

const STORAGE_KEY = "prosto-delo-tasks-v1";
const SOUND_KEY = "prosto-delo-sound-v1";
const APP_URL = "https://iucemburg1946.github.io/prosto-delo/";

if (!form || !textInput || !timeInput || !list || !empty || !clearDone) {
  throw new Error("Не найдены необходимые элементы приложения.");
}

// ==========================================
// ДАТЫ
// ==========================================

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

function formatDate(value) {
  if (!isValidDate(value)) return value;

  const [year, month, day] = value.split("-").map(Number);

  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date(year, month - 1, day));
}

function updateDateFields() {
  const today = localDateString();

  dateInput.min = today;

  if (!dateInput.value || dateInput.value < today) {
    dateInput.value = today;
  }
}

// ==========================================
// ХРАНЕНИЕ ЗАДАЧ
// ==========================================

function loadTasks() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const value = JSON.parse(stored || "[]");

    if (!Array.isArray(value)) return [];

    const usedIds = new Set();

    return value
      .filter(task => task && typeof task.text === "string")
      .map((task, index) => {
        let id = String(task.id || `old-${Date.now()}-${index}`);

        if (usedIds.has(id)) {
          id = `old-${Date.now()}-${index}-${Math.random().toString(16).slice(2)}`;
        }

        usedIds.add(id);

        return {
          id,
          text: task.text,
          time: typeof task.time === "string" && /^\d{2}:\d{2}$/.test(task.time)
            ? task.time
            : "",
          date: isValidDate(task.date)
            ? task.date
            : localDateString(),
          done: Boolean(task.done)
        };
      });
  } catch (error) {
    console.error("Ошибка загрузки задач:", error);
    return [];
  }
}

let tasks = loadTasks();

function saveTasks() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch (error) {
    console.error("Ошибка сохранения задач:", error);
    alert("Не удалось сохранить задачи. Проверьте свободную память устройства.");
    return false;
  }
}

// ==========================================
// ВЫБОР ДАТЫ
// ==========================================

const dateWrap = document.createElement("div");
const dateLabel = document.createElement("label");

dateLabel.textContent = "Дата";

const dateInput = document.createElement("input");

dateInput.type = "date";
dateInput.min = localDateString();
dateInput.value = localDateString();

dateLabel.append(dateInput);
dateWrap.append(dateLabel);

const formRow = form.querySelector(".form-row");

const submitButton =
  form.querySelector('button[type="submit"]') ||
  form.querySelector("button");

if (formRow && submitButton) {
  formRow.insertBefore(dateWrap, submitButton);
}

// ==========================================
// ПОИСК
// ==========================================

const searchInput = document.createElement("input");

searchInput.type = "search";
searchInput.placeholder = "Найти дело...";
searchInput.setAttribute("aria-label", "Поиск задач");
searchInput.style.marginTop = "18px";
searchInput.style.marginBottom = "4px";
searchInput.style.width = "100%";

if (list.parentElement) {
  list.parentElement.insertBefore(searchInput, list);
}

// ==========================================
// ВЫБОР ЗВУКА
// ==========================================

const allowedSounds = ["beep", "double", "melody"];

function loadSelectedSound() {
  try {
    const saved = localStorage.getItem(SOUND_KEY);
    return allowedSounds.includes(saved) ? saved : "beep";
  } catch (error) {
    console.warn("Не удалось прочитать настройку звука:", error);
    return "beep";
  }
}

let selectedSound = loadSelectedSound();

const soundBox = document.createElement("div");

soundBox.style.marginTop = "18px";
soundBox.style.display = "flex";
soundBox.style.flexWrap = "wrap";
soundBox.style.alignItems = "center";
soundBox.style.gap = "10px";

const soundLabel = document.createElement("label");
soundLabel.textContent = "Звук напоминания";

const soundSelect = document.createElement("select");

soundSelect.setAttribute("aria-label", "Выбор звука");

[
  { value: "beep", label: "Короткий гудок" },
  { value: "double", label: "Двойной звонок" },
  { value: "melody", label: "Мелодия" }
].forEach(option => {
  const item = document.createElement("option");

  item.value = option.value;
  item.textContent = option.label;

  soundSelect.append(item);
});

soundSelect.value = selectedSound;

const previewButton = document.createElement("button");

previewButton.type = "button";
previewButton.textContent = "Прослушать";

soundLabel.append(soundSelect);
soundBox.append(soundLabel, previewButton);

if (form.parentElement) {
  form.parentElement.append(soundBox);
}

soundSelect.addEventListener("change", () => {
  const value = soundSelect.value;

  if (!allowedSounds.includes(value)) return;

  selectedSound = value;

  try {
    localStorage.setItem(SOUND_KEY, selectedSound);
  } catch (error) {
    console.warn("Не удалось сохранить настройку звука:", error);
  }
});

// ==========================================
// ЗВУКОВОЙ ДВИЖОК
// ==========================================

let audioContext = null;

function unlockSound() {
  try {
    if (!audioContext) {
      const AudioContextClass =
        window.AudioContext || window.webkitAudioContext;

      if (AudioContextClass) {
        audioContext = new AudioContextClass();
      }
    }

    if (audioContext && audioContext.state === "suspended") {
      audioContext.resume().catch(error => {
        console.warn("Не удалось включить звук:", error);
      });
    }
  } catch (error) {
    console.warn("Звуковой движок недоступен:", error);
  }
}

document.addEventListener("pointerdown", unlockSound);

function playNotes(notes) {
  if (!audioContext || audioContext.state !== "running") {
    return false;
  }

  try {
    const start = audioContext.currentTime;

    notes.forEach(note => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();

      const when = start + note.delay;

      oscillator.type = "sine";
      oscillator.frequency.value = note.frequency;

      gain.gain.setValueAtTime(0.001, when);
      gain.gain.linearRampToValueAtTime(0.22, when + 0.02);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        when + note.duration
      );

      oscillator.connect(gain);
      gain.connect(audioContext.destination);

      oscillator.start(when);
      oscillator.stop(when + note.duration + 0.03);
    });

    return true;
  } catch (error) {
    console.warn("Ошибка воспроизведения:", error);
    return false;
  }
}

function playSelectedSound() {
  if (selectedSound === "double") {
    return playNotes([
      { frequency: 880, delay: 0, duration: 0.22 },
      { frequency: 880, delay: 0.38, duration: 0.22 }
    ]);
  }

  if (selectedSound === "melody") {
    return playNotes([
      { frequency: 659, delay: 0, duration: 0.25 },
      { frequency: 784, delay: 0.3, duration: 0.25 },
      { frequency: 988, delay: 0.6, duration: 0.3 },
      { frequency: 784, delay: 0.95, duration: 0.4 }
    ]);
  }

  return playNotes([
    { frequency: 880, delay: 0, duration: 0.25 }
  ]);
}

previewButton.addEventListener("click", async () => {
  unlockSound();

  if (audioContext && audioContext.state === "suspended") {
    try {
      await audioContext.resume();
    } catch (error) {
      console.warn("Не удалось включить звук:", error);
    }
  }

  if (!playSelectedSound()) {
    previewButton.textContent = "Нажмите ещё раз";
    return;
  }

  previewButton.textContent = "Прослушать";
});

// ==========================================
// ОТОБРАЖЕНИЕ ЗАДАЧ
// ==========================================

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

    if (dateA !== dateB) {
      return dateA.localeCompare(dateB);
    }

    if (a.done !== b.done) {
      return Number(a.done) - Number(b.done);
    }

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
    task => (task.date || today) <= today
  );

  const futureTasks = sortedTasks.filter(
    task => (task.date || today) > today
  );

  function addHeading(titleText) {
    const heading = document.createElement("li");

    heading.className = "section-title";
    heading.textContent = titleText;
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
      const previous = task.done;

      task.done = checkbox.checked;

      if (!saveTasks()) {
        task.done = previous;
      }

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
      const dateText = document.createElement("span");

      dateText.className = "task-time";
      dateText.textContent = formatDate(taskDate);

      details.append(dateText);
    }

    const actions = document.createElement("div");

    actions.className = "task-actions";

    // РЕДАКТИРОВАНИЕ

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
      editText.setAttribute("aria-label", "Название дела");

      const editTime = document.createElement("input");

      editTime.type = "time";
      editTime.value = task.time || "";
      editTime.setAttribute("aria-label", "Время");

      const editDate = document.createElement("input");

      editDate.type = "date";
      editDate.min = today;
      editDate.value = task.date || today;
      editDate.setAttribute("aria-label", "Дата");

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

        const previous = {
          text: task.text,
          time: task.time,
          date: task.date
        };

        task.text = newText;
        task.time = editTime.value;
        task.date = isValidDate(editDate.value)
          ? editDate.value
          : today;

        if (!saveTasks()) {
          task.text = previous.text;
          task.time = previous.time;
          task.date = previous.date;
        }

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

    // УДАЛЕНИЕ

    const remove = document.createElement("button");

    remove.type = "button";
    remove.className = "delete";
    remove.textContent = "Удалить";

    remove.addEventListener("click", () => {
      const previous = tasks;

      tasks = tasks.filter(entry => entry.id !== task.id);

      if (!saveTasks()) {
        tasks = previous;
      }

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

// ==========================================
// ДОБАВЛЕНИЕ ДЕЛ
// ==========================================

form.addEventListener("submit", event => {
  event.preventDefault();

  const text = textInput.value.trim();

  if (!text) {
    textInput.focus();
    return;
  }

  const newTask = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    text: text.slice(0, 100),
    time: timeInput.value,
    date: isValidDate(dateInput.value)
      ? dateInput.value
      : localDateString(),
    done: false
  };

  tasks.push(newTask);

  if (!saveTasks()) {
    tasks = tasks.filter(task => task.id !== newTask.id);
    return;
  }

  render();

  form.reset();
  dateInput.value = localDateString();

  textInput.focus();
});

searchInput.addEventListener("input", render);

// ==========================================
// УДАЛЕНИЕ ВЫПОЛНЕННЫХ
// ==========================================

clearDone.addEventListener("click", () => {
  const previous = tasks;

  tasks = tasks.filter(task => !task.done);

  if (!saveTasks()) {
    tasks = previous;
  }

  render();
});

// ==========================================
// ЗВУКОВЫЕ НАПОМИНАНИЯ
// ==========================================

const alertedTasks = new Set();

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
      if (playSelectedSound()) {
        alertedTasks.add(task.id);
      }
    }
  });
}

setInterval(checkReminders, 1000);

// ==========================================
// ОБНОВЛЕНИЕ ДАТЫ
// ==========================================

function refreshDates() {
  updateDateFields();
}

setInterval(refreshDates, 30000);

// ==========================================
// ПОДЕЛИТЬСЯ ПРИЛОЖЕНИЕМ
// ==========================================

const shareButton = document.createElement("button");

shareButton.type = "button";
shareButton.textContent = "Поделиться приложением";
shareButton.style.marginTop = "18px";
shareButton.style.width = "100%";

shareButton.addEventListener("click", async () => {
  const shareData = {
    title: "Просто дело",
    text: "Попробуй бесплатное приложение для планирования дел!",
    url: APP_URL
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
    } catch (error) {
      if (error.name !== "AbortError") {
        alert("Не удалось открыть меню отправки.");
      }
    }
  } else {
    try {
      await navigator.clipboard.writeText(APP_URL);

      shareButton.textContent = "Ссылка скопирована!";

      setTimeout(() => {
        shareButton.textContent = "Поделиться приложением";
      }, 2500);
    } catch (error) {
      alert("Ссылка на приложение:\n" + APP_URL);
    }
  }
});

if (form.parentElement) {
  form.parentElement.append(shareButton);
}

// ==========================================
// ДАТА НА СТРАНИЦЕ
// ==========================================

const todayElement = document.querySelector("#today");

function updateTodayLabel() {
  if (!todayElement) return;

  todayElement.textContent = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }).format(new Date());
}

updateTodayLabel();

setInterval(updateTodayLabel, 60000);

// ==========================================
// ЗАПУСК
// ==========================================

updateDateFields();
render();
