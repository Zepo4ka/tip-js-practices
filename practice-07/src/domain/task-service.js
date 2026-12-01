const PRIORITIES = new Set(['low', 'medium', 'high']);

export function validateTaskDraft(draft, categories) {
  const title = typeof draft?.title === 'string' ? draft.title.trim() : '';
  const priority = draft?.priority;
  const rawCategory = draft?.categoryId;
  const categoryId = typeof rawCategory === 'number' || (typeof rawCategory === 'string' && /^\d+$/.test(rawCategory.trim()))
    ? Number(rawCategory) : NaN;
  const errors = {};

  if (title.length < 1 || title.length > 100) {
    errors.title = 'Введите название от 1 до 100 символов после удаления пробелов по краям.';
  }
  if (!PRIORITIES.has(priority)) errors.priority = 'Выберите допустимый приоритет.';
  if (!Number.isSafeInteger(categoryId) || categoryId <= 0 || !categories.some(category => category.id === categoryId)) {
    errors.categoryId = 'Выберите категорию из списка.';
  }

  return Object.keys(errors).length === 0
    ? { valid: true, value: { title, priority, categoryId }, errors }
    : { valid: false, value: null, errors };
}

export function selectTasks(tasks, filters) {
  const query = filters.q.trim().toLowerCase();
  const completed = filters.completed === 'true';
  const categoryId = Number(filters.categoryId);

  return tasks.filter(task =>
    (!query || task.title.toLowerCase().includes(query))
    && (!filters.completed || task.completed === completed)
    && (!filters.priority || task.priority === filters.priority)
    && (!filters.categoryId || task.categoryId === categoryId));
}

export function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter(task => task.completed).length;
  return { total, completed, active: total - completed };
}

export function addTask(tasks, value, id) {
  if (!Number.isSafeInteger(id) || id <= 0 || tasks.some(task => task.id === id)) {
    throw new RangeError('Идентификатор должен быть положительным целым числом и не должен повторяться.');
  }
  const { title, priority, categoryId } = value;
  return [...tasks, { id, title, priority, categoryId, completed: false }];
}

export function updateTask(tasks, id, { title, priority, categoryId }) {
  return tasks.map(task => task.id === id ? { ...task, title, priority, categoryId } : task);
}

export function toggleTask(tasks, id) {
  return tasks.map(task => task.id === id ? { ...task, completed: !task.completed } : task);
}

export function removeTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}
