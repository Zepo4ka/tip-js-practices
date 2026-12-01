import { ApiError } from "./api-client.js";

const ALLOWED_PRIORITIES = new Set(["low", "medium", "high"]);
const ALLOWED_FILTERS = new Set(["completed", "priority", "categoryId", "q"]);

function invalidResponse(message) {
  return new ApiError(message, { kind: "invalid-response" });
}

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isText(value) {
  return typeof value === "string" && value.trim().length >= 1 && value.trim().length <= 100;
}

export function isTask(value) {
  return isRecord(value)
    && isPositiveSafeInteger(value.id)
    && isText(value.title)
    && typeof value.completed === "boolean"
    && ALLOWED_PRIORITIES.has(value.priority)
    && isPositiveSafeInteger(value.categoryId);
}

export function isCategory(value) {
  return isRecord(value) && isPositiveSafeInteger(value.id) && isText(value.name);
}

function normalizeFilters(filters) {
  if (!isRecord(filters) || ![Object.prototype, null].includes(Object.getPrototypeOf(filters))) {
    throw new TypeError("Фильтры должны быть обычным объектом.");
  }

  const query = {};
  for (const [key, value] of Object.entries(filters)) {
    if (!ALLOWED_FILTERS.has(key)) throw new TypeError(`Неизвестный фильтр: ${key}.`);
    if (value === undefined) continue;
    if (key === "completed" && typeof value !== "boolean"
        || key === "priority" && !ALLOWED_PRIORITIES.has(value)
        || key === "categoryId" && !isPositiveSafeInteger(value)
        || key === "q" && (typeof value !== "string" || value.trim().length > 100)) {
      throw new TypeError(`Неверное значение фильтра: ${key}.`);
    }
    if (key === "q") {
      const q = value.trim();
      if (q) query.q = q;
    } else {
      query[key] = value;
    }
  }
  return query;
}

function readCollection(payload, isItem) {
  const items = payload?.data;
  if (!Array.isArray(items) || !items.every(isItem)
      || new Set(items.map(item => item.id)).size !== items.length
      || payload.meta?.total !== items.length) {
    throw invalidResponse("Некорректная коллекция: проверьте записи, уникальность id и meta.total.");
  }
  return items;
}

function taskPath(id) {
  if (!isPositiveSafeInteger(id)) throw new TypeError("Идентификатор должен быть положительным целым числом.");
  return `/tasks/${id}`;
}

function readTask(payload, expectedId) {
  if (!isTask(payload?.data) || (expectedId !== undefined && payload.data.id !== expectedId)) {
    throw invalidResponse("Некорректная задача в ответе.");
  }
  return payload.data;
}

export function createTaskApi(client) {
  if (typeof client?.requestJson !== "function") {
    throw new TypeError("Клиент должен предоставлять requestJson.");
  }

  async function getTasks(filters = {}, { signal } = {}) {
    const payload = await client.requestJson("/tasks", { query: normalizeFilters(filters), signal });
    const tasks = readCollection(payload, isTask);
    if (!isRecord(payload.meta.filters)) throw invalidResponse("Отсутствует объект meta.filters.");
    return { tasks, meta: payload.meta };
  }

  async function getTaskById(id, { signal } = {}) {
    return readTask(await client.requestJson(taskPath(id), { signal }), id);
  }

  async function getCategories({ signal } = {}) {
    return readCollection(await client.requestJson("/categories", { signal }), isCategory);
  }

  async function loadInitialData(filters = {}, options = {}) {
    const [{ tasks, meta }, categories] = await Promise.all([
      getTasks(filters, options), getCategories(options),
    ]);
    return { tasks, categories, meta };
  }

  async function createTask(draft, { signal } = {}) {
    return readTask(await client.requestJson("/tasks", { method: "POST", body: draft, signal }));
  }

  async function updateTask(id, changes, { signal } = {}) {
    return readTask(await client.requestJson(taskPath(id), { method: "PATCH", body: changes, signal }), id);
  }

  async function setTaskCompleted(id, completed, options) {
    if (typeof completed !== "boolean") throw new TypeError("Статус должен быть boolean.");
    return updateTask(id, { completed }, options);
  }

  async function deleteTask(id, { signal } = {}) {
    if (await client.requestJson(taskPath(id), { method: "DELETE", signal }) !== null) {
      throw invalidResponse("Сервер должен подтвердить удаление пустым ответом 204.");
    }
    return null;
  }

  async function resetDemoData({ signal } = {}) {
    const { data } = (await client.requestJson("/debug/reset", { method: "POST", signal })) ?? {};
    if (data?.reset !== true || !Number.isSafeInteger(data.total) || data.total < 0) {
      throw invalidResponse("Сервер не подтвердил сброс данных.");
    }
    return data;
  }

  return { getTasks, getTaskById, getCategories, loadInitialData, createTask, updateTask,
    setTaskCompleted, deleteTask, resetDemoData };
}
