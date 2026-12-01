import { ApiError } from './errors.js';

const priorities = new Set(['low', 'medium', 'high']);

// raw: строка; результат: безопасное положительное целое либо null.
export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

// URLSearchParams -> { completed: boolean|null, priority: string|null,
// categoryId: number|null, q: string }. Ошибка: ApiError(400, 'INVALID_QUERY', ...).
// Неизвестные и повторяющиеся параметры запрещены. Правила — в методичке.
export function parseFilters(searchParams) {
  const filters = { completed: null, priority: null, categoryId: null, q: '' };
  const seen = new Set();
  for (const [field, raw] of searchParams) {
    if (!Object.hasOwn(filters, field)) throw new ApiError(400, 'INVALID_QUERY', `Неизвестный параметр: ${field}.`);
    if (seen.has(field)) throw new ApiError(400, 'INVALID_QUERY', `Повтор параметра: ${field}.`);
    seen.add(field);

    switch (field) {
      case 'completed':
        if (raw !== 'true' && raw !== 'false') throw new ApiError(400, 'INVALID_QUERY', 'completed принимает true или false.');
        filters.completed = raw === 'true';
        break;
      case 'priority':
        if (!priorities.has(raw)) throw new ApiError(400, 'INVALID_QUERY', 'Неизвестный приоритет.');
        filters.priority = raw;
        break;
      case 'categoryId':
        filters.categoryId = parsePositiveId(raw);
        if (filters.categoryId === null) throw new ApiError(400, 'INVALID_QUERY', 'Некорректный categoryId.');
        break;
      case 'q':
        filters.q = raw.trim();
        if (filters.q.length > 100) throw new ApiError(400, 'INVALID_QUERY', 'Поисковый запрос длиннее 100 символов.');
        break;
    }
  }
  return filters;
}
