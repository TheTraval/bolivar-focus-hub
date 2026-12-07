"use strict";

/**
 * Bolívar Study & Focus Hub - V1 Base Actions
 * Modular client-side initialization for timer, tasks, and session notes.
 */

const DEFAULT_FOCUS_SECONDS = 25 * 60;

const state = {
  remainingSeconds: DEFAULT_FOCUS_SECONDS,
  timerId: null,
};

function formatTime(totalSeconds) {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function updateTimerView(displayEl, statusEl, statusText) {
  displayEl.textContent = formatTime(state.remainingSeconds);
  if (statusText) {
    statusEl.textContent = statusText;
  }
}

function initTimer(elements) {
  const { timerDisplay, sessionStatus, startBtn, pauseBtn, resetBtn } = elements;

  const stopInterval = () => {
    if (state.timerId !== null) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  };

  startBtn.addEventListener("click", () => {
    if (state.timerId !== null) return;
    sessionStatus.textContent = "Focus session active";
    state.timerId = setInterval(() => {
      if (state.remainingSeconds > 0) {
        state.remainingSeconds -= 1;
        updateTimerView(timerDisplay, sessionStatus);
      } else {
        stopInterval();
        updateTimerView(timerDisplay, sessionStatus, "Session complete");
      }
    }, 1000);
  });

  pauseBtn.addEventListener("click", () => {
    stopInterval();
    sessionStatus.textContent = "Session paused";
  });

  resetBtn.addEventListener("click", () => {
    stopInterval();
    state.remainingSeconds = DEFAULT_FOCUS_SECONDS;
    updateTimerView(timerDisplay, sessionStatus, "Ready to focus");
  });

  updateTimerView(timerDisplay, sessionStatus, "Ready to focus");
}

function initTaskList(elements) {
  const { taskForm, taskInput, taskList } = elements;

  taskForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = taskInput.value.trim();
    if (!text) return;

    const item = document.createElement("li");
    item.className = "task-item";

    const label = document.createElement("span");
    label.textContent = text;
    label.addEventListener("click", () => {
      item.classList.toggle("completed");
    });

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "btn";
    removeBtn.textContent = "Remove";
    removeBtn.addEventListener("click", () => item.remove());

    item.append(label, removeBtn);
    taskList.appendChild(item);
    taskInput.value = "";
    taskInput.focus();
  });
}

function initFocusHub() {
  const elements = {
    timerDisplay: document.getElementById("timer-display"),
    sessionStatus: document.getElementById("session-status"),
    startBtn: document.getElementById("start-timer-btn"),
    pauseBtn: document.getElementById("pause-timer-btn"),
    resetBtn: document.getElementById("reset-timer-btn"),
    taskForm: document.getElementById("task-form"),
    taskInput: document.getElementById("task-input"),
    taskList: document.getElementById("task-list"),
  };

  initTimer(elements);
  initTaskList(elements);
}

document.addEventListener("DOMContentLoaded", initFocusHub);
