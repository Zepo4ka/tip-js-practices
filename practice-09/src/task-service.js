// Все фильтры объединяются через И. Исходный массив не изменяется.
export function selectTasks(tasks, filters) {
  const { completed, priority, categoryId, q } = filters;
  const needle = q.toLocaleLowerCase('ru-RU');
  return tasks.filter(task =>
    (completed === null || task.completed === completed) &&
    (priority === null || task.priority === priority) &&
    (categoryId === null || task.categoryId === categoryId) &&
    (!needle || task.title.toLocaleLowerCase('ru-RU').includes(needle)),
  );
}

// Поиск по полю id, не по индексу. Возвращает задачу или null.
export function findTask(tasks, id) {
  return tasks.find(task => task.id === id) ?? null;
}
