import { ApiError } from './errors.js';
import { jsonBody } from './json-body.js';
import { requireTask } from './task-resource.js';
import { validateTaskInput } from './task-validation.js';

function getCategoryIds(store) {
  return new Set(store.listCategories().map(category => category.id));
}

function missingTask(id) {
  return new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id });
}

export function registerWriteRoutes(router, store) {
  router.post('/tasks', ...jsonBody, (req, res) => {
    const value = validateTaskInput(req.body, { categoryIds: getCategoryIds(store) });
    const task = store.createTask(value);
    res.location(`/api/tasks/${task.id}`).status(201).json({ data: task });
  });

  router.patch('/tasks/:id', requireTask(store), ...jsonBody, (req, res) => {
    const { id } = req.task;
    const changes = validateTaskInput(req.body, { partial: true, categoryIds: getCategoryIds(store) });
    const task = store.updateTask(id, changes);
    if (!task) throw missingTask(id);
    res.json({ data: task });
  });

  router.delete('/tasks/:id', requireTask(store), (req, res) => {
    const { id } = req.task;
    if (!store.deleteTask(id)) throw missingTask(id);
    res.status(204).end();
  });
}
