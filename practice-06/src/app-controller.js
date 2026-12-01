import { ApiError } from "./api-client.js";
import { validateTaskDraft } from "./form-validation.js";

export function messageForError(error) {
  if (!(error instanceof ApiError)) return "Не удалось выполнить операцию.";
  if (error.kind === "timeout") return "Сервер не ответил вовремя. Попробуйте ещё раз.";
  if (error.kind === "network") return "Нет соединения с учебным API. Проверьте, запущен ли npm start.";
  if (error.kind === "invalid-response") return "Сервер вернул ответ неожиданного формата.";
  if (error.kind === "http" && error.status === 404) return "Запись уже отсутствует на сервере. Обновите список.";
  if (error.kind === "http") return error.message || `Сервер вернул ошибку ${error.status}.`;
  return "Не удалось выполнить операцию.";
}

export function createAppController({ api, view, validateDraft = validateTaskDraft } = {}) {
  const apiMethods = ["loadInitialData", "getTasks", "createTask", "updateTask", "setTaskCompleted", "deleteTask", "resetDemoData"];
  const viewMethods = ["setListState", "setTasks", "setCategories", "setTotal", "setFormTask", "showFormErrors", "setMutationPending", "notify"];
  if (!apiMethods.every(key => typeof api?.[key] === "function")
      || !viewMethods.every(key => typeof view?.[key] === "function") || typeof validateDraft !== "function") {
    throw new TypeError("Контроллеру нужны предметный API, представление и валидатор.");
  }

  let tasks = [];
  let categories = null;
  let filters = {};
  let editingId = null;
  let activeLoad = null;
  let loadNumber = 0;
  let activeMutation = null;
  let destroyed = false;

  async function refresh() {
    if (destroyed) return;
    activeLoad?.abort();
    const controller = new AbortController();
    const currentLoad = ++loadNumber;
    activeLoad = controller;
    const { signal } = controller;

    view.setListState("loading");
    try {
      const result = categories === null
        ? await api.loadInitialData(filters, { signal })
        : await api.getTasks(filters, { signal });
      if (currentLoad !== loadNumber || signal.aborted) return;

      if (categories === null) {
        categories = result.categories;
        view.setCategories(categories);
      }
      tasks = result.tasks;
      view.setTasks(tasks, categories);
      view.setTotal(result.meta.total);
      view.setListState(tasks.length ? "ready" : "empty");
    } catch (error) {
      if (currentLoad === loadNumber && !signal.aborted && error?.kind !== "aborted") {
        view.setListState("error", messageForError(error));
      }
    } finally {
      if (activeLoad === controller) activeLoad = null;
    }
  }

  function applyFilters(nextFilters = {}) {
    filters = { ...nextFilters };
    return refresh();
  }

  function resetForm() {
    editingId = null;
    view.setFormTask(null);
    view.showFormErrors({});
  }

  function beginEdit(id) {
    if (destroyed || activeMutation) return;
    const task = tasks.find(candidate => candidate.id === id);
    if (!task) return;
    editingId = id;
    view.setFormTask(task);
    view.showFormErrors({});
    view.notify();
  }

  function cancelEdit() {
    if (destroyed || activeMutation) return;
    resetForm();
    view.notify();
  }

  async function mutate(operation, successMessage, afterSuccess = () => {}, handleError = () => {}) {
    if (destroyed || activeMutation) return;
    const controller = new AbortController();
    activeMutation = controller;
    view.notify();
    view.setMutationPending(true);
    try {
      await operation({ signal: controller.signal });
      if (destroyed) return;
      afterSuccess();
      view.notify(successMessage, "success");
      await refresh();
    } catch (error) {
      if (!destroyed && error?.kind !== "aborted") {
        handleError(error);
        view.notify(messageForError(error), "error");
      }
    } finally {
      activeMutation = null;
      if (!destroyed) view.setMutationPending(false);
    }
  }

  function submit(draft) {
    if (destroyed || activeMutation) return;
    const result = validateDraft(draft, categories ?? []);
    view.showFormErrors(result.errors);
    if (!result.valid) {
      view.notify("Исправьте ошибки в форме.", "error");
      return;
    }
    const id = editingId;
    return mutate(
      options => id === null ? api.createTask(result.value, options) : api.updateTask(id, result.value, options),
      id === null ? "Задача добавлена." : "Изменения сохранены.",
      resetForm,
      (error) => {
        if (error instanceof ApiError && error.status === 400 && error.details) {
          const fieldErrors = {};
          for (const field of ["title", "priority", "categoryId"]) {
            if (typeof error.details[field] === "string") fieldErrors[field] = error.details[field];
          }
          view.showFormErrors(fieldErrors);
        }
      },
    );
  }

  function toggleTask(id) {
    const task = tasks.find(candidate => candidate.id === id);
    if (!task) return;
    return mutate(options => api.setTaskCompleted(id, !task.completed, options), "Статус задачи обновлён.");
  }

  function deleteTask(id) {
    if (!tasks.some(task => task.id === id)) return;
    return mutate(options => api.deleteTask(id, options), "Задача удалена.", () => {
      if (editingId === id) resetForm();
    });
  }

  function resetData() {
    return mutate(options => api.resetDemoData(options), "Учебный набор восстановлен.", resetForm);
  }

  function destroy() {
    destroyed = true;
    activeLoad?.abort();
    activeMutation?.abort();
  }

  return { start: applyFilters, applyFilters, refresh, submit, beginEdit, cancelEdit,
    toggleTask, deleteTask, resetData, destroy };
}
