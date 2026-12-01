import assert from "node:assert/strict";
import { once } from "node:events";
import { createApiServer } from "../api/server.mjs";
import { ApiError, buildUrl, createApiClient } from "../src/api-client.js";
import { createTaskApi } from "../src/task-api.js";
import { variantFilters } from "../src/variant.js";

const server = createApiServer().listen(0, "127.0.0.1");
await once(server, "listening");
const baseUrl = `http://127.0.0.1:${server.address().port}/api`;
const client = createApiClient({ baseUrl });
const api = createTaskApi(client);

try {
  const { tasks, meta } = await api.getTasks(variantFilters);
  assert.deepEqual(tasks.map(task => task.id), [1, 7, 13]);
  assert.equal(meta.total, 3);
  assert.deepEqual(meta.filters, { completed: null, priority: null, categoryId: 1, q: "" });
  console.log("OK: вариант 5 возвращает id 1, 7, 13 и total 3.");

  const query = Object.freeze({ ...variantFilters, completed: false, q: "проект & учёба" });
  const url = new URL(buildUrl(baseUrl, "/tasks", query));
  assert.deepEqual(Object.fromEntries(url.searchParams), { categoryId: "1", completed: "false", q: "проект & учёба" });
  const empty = await api.getTasks(query);
  assert.deepEqual(empty.tasks, []);
  assert.deepEqual(empty.meta.filters, { ...query, priority: null });
  console.log("OK: совместный запрос сохранил кириллицу, &, false и числовой фильтр.");

  await assert.rejects(() => client.requestJson("/categories/999"), error =>
    error instanceof ApiError && error.kind === "http" && error.status === 404
    && error.code === "CATEGORY_NOT_FOUND" && error.details?.id === 999);
  console.log("OK: неизвестная категория даёт HTTP 404 CATEGORY_NOT_FOUND с id 999.");

  let sent = false;
  const controller = new AbortController();
  controller.abort();
  const fake = createApiClient({ baseUrl, fetchFn: () => { sent = true; } });
  await assert.rejects(() => fake.requestJson("/tasks", { signal: controller.signal }), error =>
    error instanceof ApiError && error.kind === "aborted");
  assert.equal(sent, false);
  console.log("OK: заранее отменённый запрос завершился с kind aborted до вызова fetch.");
} finally {
  await new Promise(resolve => server.close(resolve));
}
