const storageKey = "taskManagerTasks";

const elements = {
  input: document.getElementById("task-input"),
  priority: document.getElementById("priority-select"),
  dueDate: document.getElementById("due-date"),
  addBtn: document.getElementById("add-task-btn"),
  search: document.getElementById("task-search"),
  clearSearch: document.getElementById("clear-search"),
  download: document.getElementById("download-tasks"),
  themeToggle: document.getElementById("theme-toggle"),
  category: document.getElementById("category-select"),
  categoryButtons: Array.from(document.querySelectorAll(".category-btn")),
  list: document.getElementById("task-list"),
  emptyState: document.getElementById("empty-state"),
  noMatchState: document.getElementById("no-match-state"),
  counter: document.getElementById("task-counter"),
  progress: document.getElementById("progress"),
  filterButtons: Array.from(document.querySelectorAll(".filter-btn")),
  clearCompleted: document.getElementById("clear-completed"),
};

const themeStorageKey = "taskManagerTheme";

let tasks = [];
let activeFilter = "all";
let categoryFilter = "all";
let searchQuery = "";
let currentTheme = "dark";

function saveTasks() {
  localStorage.setItem(storageKey, JSON.stringify(tasks));
}

function loadTasks() {
  try {
    const stored = localStorage.getItem(storageKey);
    tasks = stored ? JSON.parse(stored) : [];
  } catch (err) {
    console.warn("Failed to load tasks", err);
    tasks = [];
  }
}

function getFilteredTasks() {
  let filtered = tasks;

  if (activeFilter === "active")
    filtered = filtered.filter((t) => !t.completed);
  else if (activeFilter === "completed")
    filtered = filtered.filter((t) => t.completed);

  if (categoryFilter !== "all") {
    filtered = filtered.filter((t) => t.category === categoryFilter);
  }

  if (searchQuery) {
    const query = searchQuery.toLowerCase();
    filtered = filtered.filter((t) => t.text.toLowerCase().includes(query));
  }

  return filtered;
}

function updateCounter() {
  const remaining = tasks.filter((t) => !t.completed).length;
  const total = tasks.length;
  const perc =
    total === 0 ? 0 : Math.round((100 * (total - remaining)) / total);
  elements.counter.textContent = `${remaining} task${remaining === 1 ? "" : "s"} remaining`;
  elements.progress.textContent = `${perc}%`;
}

function getStatusIcon(completed) {
  return completed ? "✅" : "○";
}

function applyTheme(theme) {
  currentTheme = theme;
  document.documentElement.setAttribute("data-theme", theme);
  elements.themeToggle.textContent = theme === "dark" ? "☀️" : "🌙";
  localStorage.setItem(themeStorageKey, theme);
}

function toggleTheme() {
  applyTheme(currentTheme === "dark" ? "light" : "dark");
}

function downloadTasks() {
  const now = new Date();
  const exportDate = now.toLocaleDateString();
  const lines = [];

  lines.push(`📋 My Tasks - Exported on ${exportDate}`);
  lines.push("================================");
  lines.push("");

  const allTasks = tasks;
  const completedCount = allTasks.filter((t) => t.completed).length;

  allTasks.forEach((task) => {
    const statusLabel = task.completed ? "COMPLETED" : "ACTIVE";
    const statusIcon = getStatusIcon(task.completed);
    const priorityLabel = task.priority
      ? task.priority.charAt(0).toUpperCase() + task.priority.slice(1)
      : "Medium";
    const duePart = task.dueDate ? `, Due: ${task.dueDate}` : "";
    const categoryPart =
      task.category && task.category !== "none"
        ? `, Category: ${task.category}`
        : "";

    const isOverdue =
      task.dueDate &&
      !task.completed &&
      new Date(task.dueDate + "T23:59:59").getTime() < Date.now();

    const overdueTag = isOverdue ? " ⚠️ OVERDUE" : "";

    lines.push(
      `${statusIcon} [${statusLabel}] ${task.text} (Priority: ${priorityLabel}${categoryPart}${duePart})${overdueTag}`,
    );
  });

  lines.push("");
  lines.push(
    `Summary: ${completedCount} of ${allTasks.length} tasks completed`,
  );

  const blob = new Blob([lines.join("\n")], {
    type: "text/plain;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tasks-export-${now.toISOString().slice(0, 10)}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

let draggedTaskId = null;

function renderTasks() {
  const visibleTasks = getFilteredTasks();
  elements.list.innerHTML = "";

  const hasAnyTask = tasks.length > 0;
  const hasVisible = visibleTasks.length > 0;

  elements.emptyState.hidden = true;
  elements.noMatchState.hidden = true;

  if (!hasAnyTask) {
    elements.emptyState.hidden = false;
    elements.list.setAttribute("aria-hidden", "true");
  } else if (hasAnyTask && !hasVisible) {
    elements.noMatchState.hidden = false;
    elements.list.setAttribute("aria-hidden", "true");
  } else {
    elements.list.removeAttribute("aria-hidden");
  }

  visibleTasks.forEach((task) => {
    const item = document.createElement("li");
    const isOverdue =
      task.dueDate &&
      !task.completed &&
      new Date(task.dueDate + "T23:59:59").getTime() < Date.now();

    item.className = `task-item${task.completed ? " completed" : ""}${
      isOverdue ? " overdue" : ""
    }`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-checkbox";
    checkbox.checked = task.completed;
    checkbox.setAttribute(
      "aria-label",
      `Mark '${task.text}' as ${task.completed ? "incomplete" : "complete"}`,
    );
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      saveTasks();
      updateCounter();
      renderTasks();
    });

    const text = document.createElement("span");
    text.className = "task-text";
    text.textContent = task.text;

    const meta = document.createElement("div");
    meta.className = "task-meta";

    if (task.category && task.category !== "none") {
      const categoryBadge = document.createElement("span");
      categoryBadge.className = `task-category task-category--${task.category.toLowerCase()}`;
      categoryBadge.textContent = task.category;
      meta.appendChild(categoryBadge);
    }

    const priorityBadge = document.createElement("span");
    priorityBadge.className = `task-priority task-priority--${task.priority || "medium"}`;
    priorityBadge.textContent = `${(task.priority || "medium").toUpperCase()}`;
    meta.appendChild(priorityBadge);

    if (task.dueDate) {
      const dueDateEl = document.createElement("span");
      dueDateEl.className = "task-due";
      dueDateEl.textContent = `Due ${new Date(task.dueDate).toLocaleDateString()}`;
      meta.appendChild(dueDateEl);
    }

    if (isOverdue) {
      const overdueLabel = document.createElement("span");
      overdueLabel.className = "overdue-label";
      overdueLabel.textContent = "Overdue!";
      meta.appendChild(overdueLabel);
    }

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.type = "button";
    deleteBtn.textContent = "×";
    deleteBtn.title = "Delete task";
    deleteBtn.addEventListener("click", () => {
      item.classList.add("removing");
      setTimeout(() => {
        tasks = tasks.filter((t) => t.id !== task.id);
        saveTasks();
        updateCounter();
        renderTasks();
      }, 220);
    });

    const contentWrapper = document.createElement("div");
    contentWrapper.className = "task-content";
    contentWrapper.append(text, meta);

    item.setAttribute("draggable", "true");
    item.dataset.taskId = task.id;

    item.addEventListener("dragstart", (e) => {
      draggedTaskId = task.id;
      item.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
      e.dataTransfer.setData("text/plain", task.id);
    });

    item.addEventListener("dragend", () => {
      draggedTaskId = null;
      item.classList.remove("dragging");
      const otherItems = elements.list.querySelectorAll(".drag-over");
      otherItems.forEach((it) => it.classList.remove("drag-over"));
    });

    item.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (task.id !== draggedTaskId) item.classList.add("drag-over");
    });

    item.addEventListener("dragleave", () => {
      item.classList.remove("drag-over");
    });

    item.addEventListener("drop", (e) => {
      e.preventDefault();
      item.classList.remove("drag-over");
      const droppedId = e.dataTransfer.getData("text/plain") || draggedTaskId;
      if (!droppedId || droppedId === task.id) return;

      const draggedIndex = tasks.findIndex((t) => t.id === droppedId);
      if (draggedIndex === -1) return;

      const [movedTask] = tasks.splice(draggedIndex, 1);
      const referenceIndex = tasks.findIndex((t) => t.id === task.id);
      if (referenceIndex === -1) return;

      tasks.splice(referenceIndex, 0, movedTask);

      saveTasks();
      renderTasks();
    });

    item.append(checkbox, contentWrapper, deleteBtn);
    elements.list.appendChild(item);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => item.classList.add("visible"));
    });
  });
}

function addTask() {
  const rawValue = elements.input.value.trim();
  if (!rawValue) return;

  const dueDateValue = elements.dueDate.value ? elements.dueDate.value : null;
  const priorityValue = elements.priority.value || "medium";
  const categoryValue = elements.category.value || "none";

  tasks.push({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    text: rawValue,
    completed: false,
    priority: priorityValue,
    category: categoryValue,
    dueDate: dueDateValue,
  });

  elements.input.value = "";
  elements.category.value = "none";
  elements.priority.value = "medium";
  elements.dueDate.value = "";

  saveTasks();
  updateCounter();
  renderTasks();
}

function setFilter(nextFilter) {
  activeFilter = nextFilter;
  elements.filterButtons.forEach((btn) => {
    const isActive = btn.dataset.filter === nextFilter;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
  renderTasks();
}

function setCategoryFilter(nextCategory) {
  categoryFilter = nextCategory;
  elements.categoryButtons.forEach((btn) => {
    const isActive = btn.dataset.category === nextCategory;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", String(isActive));
  });
  renderTasks();
}

function clearCompletedTasks() {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  updateCounter();
  renderTasks();
}

function setupEventListeners() {
  elements.addBtn.addEventListener("click", addTask);

  elements.input.addEventListener("keyup", (e) => {
    if (e.key === "Enter") addTask();
  });

  elements.filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => setFilter(btn.dataset.filter));
  });

  elements.categoryButtons.forEach((btn) => {
    btn.addEventListener("click", () =>
      setCategoryFilter(btn.dataset.category),
    );
  });

  elements.search.addEventListener("input", (e) => {
    searchQuery = e.target.value.trim();
    elements.clearSearch.hidden = searchQuery.length === 0;
    renderTasks();
  });

  elements.clearSearch.addEventListener("click", () => {
    searchQuery = "";
    elements.search.value = "";
    elements.clearSearch.hidden = true;
    renderTasks();
  });

  elements.download.addEventListener("click", downloadTasks);
  elements.themeToggle.addEventListener("click", toggleTheme);

  elements.clearCompleted.addEventListener("click", clearCompletedTasks);
}

function initialize() {
  loadTasks();

  const savedTheme = localStorage.getItem(themeStorageKey);
  applyTheme(savedTheme === "light" ? "light" : "dark");

  setupEventListeners();
  updateCounter();
  renderTasks();
}

document.addEventListener("DOMContentLoaded", initialize);
