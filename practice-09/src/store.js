import { categories as seedCategories, tasks as seedTasks } from './data.js';
import { selectTasks, findTask } from './task-service.js';

// Для каждого приложения собственные копии данных, без открытия порта.
export function createStore({ allowCreate = false } = {}) {
  const tasks = seedTasks.map(task => ({ ...task }));
  const categories = seedCategories.map(category => ({ ...category }));
  const store = {
    listTasks: filters => selectTasks(tasks, filters),
    getTask: id => findTask(tasks, id),
    listCategories: () => categories.map(category => ({ ...category })),
  };
  if (allowCreate) {
    let nextId = Math.max(...tasks.map(task => task.id)) + 1;
    store.createTask = draft => {
      const task = { id: nextId++, ...draft, completed: false };
      tasks.push(task);
      return { ...task };
    };
  }
  return store;
}
