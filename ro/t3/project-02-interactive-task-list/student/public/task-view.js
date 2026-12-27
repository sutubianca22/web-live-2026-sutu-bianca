export function renderTasks(tasks, { document, list }) {
  list.replaceChildren();

  if (tasks.length === 0) {
    const empty = document.createElement("li");
    empty.className = "empty";
    empty.textContent = "Nu există sarcini.";
    list.append(empty);
    return;
  }

  for (const task of tasks) {
    const row = document.createElement("li");
    row.dataset.taskId = task.id;
    if (task.completed) row.classList.add("completed");

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.dataset.action = "toggle";

    const title = document.createElement("span");
    title.textContent = task.title;

    const button = document.createElement("button");
    button.type = "button";
    button.dataset.action = "delete";
    button.textContent = "Șterge";

    row.append(checkbox, title, button);
    list.append(row);
  }
}

export function bindTaskEvents({ form, list, onAdd, onToggle, onDelete }) {
  function handleSubmit(event) {
    event.preventDefault();
    const title = form.elements.title.value.trim();
    if (!title) return;
    onAdd(title);
    form.reset();
  }

  function handleClick(event) {
    const control = event.target.closest("[data-action]");
    if (!control) return;

    const id = control.closest("[data-task-id]").dataset.taskId;
    if (control.dataset.action === "toggle") onToggle(id);
    if (control.dataset.action === "delete") onDelete(id);
  }

  form.addEventListener("submit", handleSubmit);
  list.addEventListener("click", handleClick);

  return function unbind() {
    form.removeEventListener("submit", handleSubmit);
    list.removeEventListener("click", handleClick);
  };
}