"use strict";

/**
 * Bolívar Study & Focus Hub - V2 Actions
 * Configurable Pomodoro timer with progress bar, Web Audio API alert,
 * and study task list management.
 */

const TASKS_STORAGE_KEY = "bolivar_focus_hub_tasks";

const TIMER_MODES = {
  "deep-focus": { label: "Deep Focus", durationSeconds: 25 * 60 },
  "short-break": { label: "Short Break", durationSeconds: 5 * 60 },
  "long-break": { label: "Long Break", durationSeconds: 15 * 60 },
  "quick-demo": { label: "Quick Demo", durationSeconds: 10 },
};

const state = {
  currentMode: "deep-focus",
  totalSeconds: TIMER_MODES["deep-focus"].durationSeconds,
  remainingSeconds: TIMER_MODES["deep-focus"].durationSeconds,
  timerId: null,
  audioCtx: null,
  tasks: [],
};

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function getAudioContext() {
  if (!state.audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) {
      state.audioCtx = new AudioCtx();
    }
  }
  if (state.audioCtx && state.audioCtx.state === "suspended") {
    state.audioCtx.resume().catch(() => {});
  }
  return state.audioCtx;
}

/**
 * Plays a gentle 3-note chime using the Web Audio API when a timer finishes.
 */
function playCompletionAlert() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
  const now = ctx.currentTime;

  notes.forEach((frequency, index) => {
    const startTime = now + index * 0.18;
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, startTime);

    gainNode.gain.setValueAtTime(0.001, startTime);
    gainNode.gain.exponentialRampToValueAtTime(0.25, startTime + 0.03);
    gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + 0.45);

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start(startTime);
    oscillator.stop(startTime + 0.46);
  });
}

function updateTimerView(elements, statusText) {
  const { timerDisplay, sessionStatus, progressFill, progressTrack } = elements;
  timerDisplay.textContent = formatTime(state.remainingSeconds);

  const elapsed = state.totalSeconds - state.remainingSeconds;
  const percent = state.totalSeconds > 0
    ? Math.min(100, Math.max(0, Math.round((elapsed / state.totalSeconds) * 100)))
    : 0;

  progressFill.style.width = `${percent}%`;
  progressTrack.setAttribute("aria-valuenow", String(percent));

  if (statusText) {
    sessionStatus.textContent = statusText;
  }
}

function initTimer(elements) {
  const { startBtn, pauseBtn, resetBtn, modeButtons } = elements;

  const stopInterval = () => {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  };

  const selectMode = (modeKey) => {
    const mode = TIMER_MODES[modeKey];
    if (!mode) return;

    stopInterval();
    state.currentMode = modeKey;
    state.totalSeconds = mode.durationSeconds;
    state.remainingSeconds = mode.durationSeconds;

    modeButtons.forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.mode === modeKey);
    });

    updateTimerView(elements, `Ready: ${mode.label}`);
  };

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => selectMode(btn.dataset.mode));
  });

  startBtn.addEventListener("click", () => {
    if (state.timerId !== null) return;
    getAudioContext();

    if (state.remainingSeconds <= 0) {
      state.remainingSeconds = state.totalSeconds;
    }

    const modeLabel = TIMER_MODES[state.currentMode].label;
    updateTimerView(elements, `${modeLabel} active`);

    state.timerId = setInterval(() => {
      if (state.remainingSeconds > 0) {
        state.remainingSeconds -= 1;
        updateTimerView(elements);
      }

      if (state.remainingSeconds <= 0) {
        stopInterval();
        updateTimerView(elements, `${modeLabel} complete!`);
        playCompletionAlert();
      }
    }, 1000);
  });

  pauseBtn.addEventListener("click", () => {
    if (state.timerId === null) return;
    stopInterval();
    updateTimerView(elements, `${TIMER_MODES[state.currentMode].label} paused`);
  });

  resetBtn.addEventListener("click", () => {
    stopInterval();
    state.remainingSeconds = state.totalSeconds;
    updateTimerView(elements, `Ready: ${TIMER_MODES[state.currentMode].label}`);
  });

  selectMode("deep-focus");
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify(state.tasks));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function renderTasks(taskList) {
  taskList.innerHTML = "";

  state.tasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " completed" : ""}`;

    const main = document.createElement("div");
    main.className = "task-main";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = Boolean(task.completed);
    checkbox.setAttribute("aria-label", `Mark "${task.title}" as completed`);

    const toggleCompleted = () => {
      task.completed = !task.completed;
      saveTasks();
      renderTasks(taskList);
    };

    checkbox.addEventListener("change", toggleCompleted);

    const badge = document.createElement("span");
    badge.className = "subject-badge";
    badge.dataset.subject = task.subject;
    badge.textContent = task.subject;

    const label = document.createElement("span");
    label.className = "task-title";
    label.textContent = task.title;
    label.addEventListener("click", toggleCompleted);

    main.append(checkbox, badge, label);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => {
      state.tasks = state.tasks.filter((t) => t.id !== task.id);
      saveTasks();
      renderTasks(taskList);
    });

    item.append(main, removeBtn);
    taskList.appendChild(item);
  });
}

function initTaskList(elements) {
  const { taskForm, taskInput, taskSubject, taskList } = elements;

  state.tasks = loadTasks();
  renderTasks(taskList);

  taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = taskInput.value.trim();
    if (!title) return;

    state.tasks.push({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      subject: taskSubject.value || "Math",
      completed: false,
    });

    saveTasks();
    renderTasks(taskList);
    taskInput.value = "";
    taskInput.focus();
  });
}

function initFocusHub() {
  const elements = {
    timerDisplay: document.getElementById("timer-display"),
    sessionStatus: document.getElementById("session-status"),
    progressTrack: document.getElementById("timer-progress-track"),
    progressFill: document.getElementById("timer-progress-fill"),
    startBtn: document.getElementById("start-timer-btn"),
    pauseBtn: document.getElementById("pause-timer-btn"),
    resetBtn: document.getElementById("reset-timer-btn"),
    modeButtons: Array.from(document.querySelectorAll(".mode-btn")),
    taskForm: document.getElementById("task-form"),
    taskInput: document.getElementById("task-input"),
    taskSubject: document.getElementById("task-subject"),
    taskList: document.getElementById("task-list"),
  };

  initTimer(elements);
  initTaskList(elements);
}

document.addEventListener("DOMContentLoaded", initFocusHub);
