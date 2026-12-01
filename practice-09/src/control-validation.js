import { ApiError } from './errors.js';

const priorities = new Set(['low', 'medium', 'high']);
const fields = new Set(['title', 'priority', 'categoryId']);

// Дополнительный POST включается только в режиме контрольной работы.
export function parseTaskDraft(body, categories) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Ожидается объект JSON.', { body: 'Формат тела: JSON-объект.' });
  }
  const details = {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (title.length < 1 || title.length > 100) details.title = 'Введите от 1 до 100 символов после trim.';
  if (!priorities.has(body.priority)) details.priority = 'Укажите low, medium или high.';
  if (!Number.isSafeInteger(body.categoryId) || !categories.some(category => category.id === body.categoryId)) {
    details.categoryId = 'Укажите числовой id существующей категории.';
  }
  if (Object.keys(body).some(field => !fields.has(field))) {
    details.fields = 'Разрешены только title, priority и categoryId.';
  }
  if (Object.keys(details).length) throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте поля задачи.', details);
  return { title, priority: body.priority, categoryId: body.categoryId };
}
