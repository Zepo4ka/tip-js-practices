import { json, Router } from 'express';
import { ApiError } from './errors.js';
import { parsePositiveId, parseFilters } from './validation.js';
import { parseTaskDraft } from './control-validation.js';

export function createRouter(store, { allowCreate = false } = {}) {
  const router = Router({ caseSensitive: true });
  router.get('/health', (req, res) => res.json({ data: { status: 'ok' } }));

  router.get('/categories', (req, res) => {
    const data = store.listCategories();
    res.json({ data, meta: { total: data.length } });
  });
  router.get('/tasks', (req, res) => {
    const { searchParams } = new URL(req.originalUrl, 'http://localhost');
    const filters = parseFilters(searchParams);
    const data = store.listTasks(filters);
    res.json({ data, meta: { total: data.length, filters } });
  });
  router.get('/tasks/:id', (req, res) => {
    const id = parsePositiveId(req.params.id);
    if (id === null) throw new ApiError(400, 'INVALID_ID', 'Некорректный идентификатор задачи.');
    const data = store.getTask(id);
    if (!data) throw new ApiError(404, 'TASK_NOT_FOUND', 'Задача не найдена.', { id });
    res.json({ data });
  });

  if (allowCreate) {
    router.post('/tasks', json({ limit: '16kb' }), (req, res) => {
      const draft = parseTaskDraft(req.body, store.listCategories());
      const data = store.createTask(draft);
      res.location(`/api/tasks/${data.id}`).status(201).json({ data });
    });
  }

  function methodNotAllowed(allow) {
    return (req, res) => {
      res.set('Allow', allow);
      throw new ApiError(405, 'METHOD_NOT_ALLOWED', 'Метод не поддерживается для этого маршрута.');
    };
  }
  const readOnly = 'GET, HEAD, OPTIONS';
  router.all('/tasks', methodNotAllowed(allowCreate ? 'GET, HEAD, POST, OPTIONS' : readOnly));
  router.all(['/health', '/categories', '/tasks/:id'], methodNotAllowed(readOnly));
  return router;
}
