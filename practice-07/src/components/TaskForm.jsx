import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

function createDraft(task, categories) {
  return {
    title: task?.title ?? '',
    priority: task?.priority ?? 'medium',
    categoryId: String(task?.categoryId ?? categories[0]?.id ?? ''),
  };
}

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => createDraft(initialTask, categories));
  const [errors, setErrors] = useState({});
  const [saveError, setSaveError] = useState('');

  function change(event) {
    const { name, value } = event.target;
    setDraft(previous => ({ ...previous, [name]: value }));
    setErrors(previous => ({ ...previous, [name]: '' }));
    setSaveError('');
  }

  function submit(event) {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);
    setSaveError('');
    if (!result.valid) return;
    if (onSave(result.value)) setDraft(createDraft(null, categories));
    else setSaveError('Не удалось сохранить задачу. Введённые данные сохранены в форме.');
  }

  return (
    <section aria-labelledby="form-heading">
      <h2 id="form-heading">{initialTask ? 'Редактирование задачи' : 'Добавление задачи'}</h2>
      <form id="task-form" noValidate onSubmit={submit}>
        <label htmlFor="task-title">Название</label>
        <input id="task-title" name="title" value={draft.title} onChange={change} required
          aria-describedby="task-title-error" aria-invalid={Boolean(errors.title)} />
        <p id="task-title-error" className="error">{errors.title}</p>

        <label htmlFor="task-priority">Приоритет</label>
        <select id="task-priority" name="priority" value={draft.priority} onChange={change}
          aria-describedby="task-priority-error" aria-invalid={Boolean(errors.priority)}>
          <option value="low">Низкий</option><option value="medium">Средний</option><option value="high">Высокий</option>
        </select>
        <p id="task-priority-error" className="error">{errors.priority}</p>

        <label htmlFor="task-category">Категория</label>
        <select id="task-category" name="categoryId" value={draft.categoryId} onChange={change}
          aria-describedby="task-category-error" aria-invalid={Boolean(errors.categoryId)}>
          <option value="">Выберите категорию</option>
          {categories.map(category => <option key={category.id} value={String(category.id)}>{category.name}</option>)}
        </select>
        <p id="task-category-error" className="error">{errors.categoryId}</p>

        <div className="actions">
          <button id="form-submit" type="submit">{initialTask ? 'Сохранить изменения' : 'Добавить задачу'}</button>
          {initialTask && <button id="cancel-edit" type="button" onClick={onCancel}>Отменить редактирование</button>}
        </div>
        {saveError && <p role="alert">{saveError}</p>}
      </form>
    </section>
  );
}
