import { ApiError } from './errors.js';

const priorities = new Set(['low', 'medium', 'high']);
const createFields = new Set(['title', 'priority', 'categoryId']);
const patchFields = new Set([...createFields, 'completed']);

export function validateTaskInput(value, { partial = false, categoryIds } = {}) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте данные задачи.', {
      body: 'Тело запроса должно быть JSON-объектом.',
    });
  }

  const allowedFields = partial ? patchFields : createFields;
  const details = Object.create(null);
  const fields = Object.keys(value);
  for (const field of fields) {
    if (!allowedFields.has(field)) details[field] = 'Неизвестное или запрещённое поле.';
  }
  if (partial && fields.length === 0) details.body = 'Передайте хотя бы одно изменение.';
  if (!partial) {
    for (const field of createFields) {
      if (!Object.hasOwn(value, field)) details[field] = 'Обязательное поле.';
    }
  }

  const result = {};
  if (Object.hasOwn(value, 'title')) {
    const title = typeof value.title === 'string' ? value.title.trim() : '';
    if (title.length < 1 || title.length > 100) {
      details.title = 'Название должно содержать от 1 до 100 символов после trim.';
    } else {
      result.title = title;
    }
  }
  if (Object.hasOwn(value, 'priority')) {
    if (!priorities.has(value.priority)) details.priority = 'Выберите low, medium или high.';
    else result.priority = value.priority;
  }
  if (Object.hasOwn(value, 'categoryId')) {
    const id = value.categoryId;
    if (!Number.isSafeInteger(id) || id < 1 || !categoryIds?.has(id)) {
      details.categoryId = 'Укажите числовой id существующей категории.';
    } else {
      result.categoryId = id;
    }
  }
  if (partial && Object.hasOwn(value, 'completed')) {
    if (typeof value.completed !== 'boolean') details.completed = 'Нужно значение true или false.';
    else result.completed = value.completed;
  }

  if (Object.keys(details).length) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Проверьте данные задачи.', details);
  }
  return result;
}
