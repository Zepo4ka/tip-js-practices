const PRIORITY_LABELS = Object.freeze({ low: "Низкий", medium: "Средний", high: "Высокий" });

function textElement(tag, className, value) {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = value;
  return node;
}

function actionButton(action, label) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.action = action;
  button.append(textElement("span", "action-label", label));
  return button;
}

export function createTaskElement(task, category) {
  const card = document.createElement("li");
  card.className = "task-card";
  card.classList.toggle("is-completed", task.completed);
  card.dataset.taskId = String(task.id);

  const metadata = document.createElement("div");
  metadata.className = "task-meta";
  metadata.append(
    textElement("span", "task-status", task.completed ? "Выполнена" : "В работе"),
    textElement("span", "task-priority", `Приоритет: ${PRIORITY_LABELS[task.priority]}`),
    textElement("span", "task-category", category?.name ?? "Неизвестная категория"),
  );
  const actions = document.createElement("div");
  actions.className = "task-actions";
  actions.append(
    actionButton("toggle", task.completed ? "Вернуть в работу" : "Выполнить"),
    actionButton("edit", "Изменить"),
    actionButton("delete", "Удалить"),
  );
  card.append(textElement("h3", "task-title", task.title), metadata, actions);
  return card;
}

export function renderTaskList(list, tasks, categories) {
  const categoryById = new Map(categories.map(category => [category.id, category]));
  const cards = tasks.map(task => createTaskElement(task, categoryById.get(task.categoryId)));
  list.replaceChildren(...cards);
}
