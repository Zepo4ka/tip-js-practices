export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

const patchColumns = [
  ['title', 'title'],
  ['completed', 'completed'],
  ['priority', 'priority'],
  ['categoryId', 'category_id'],
];

export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery({ completed = null, priority = null, categoryId = null, q = '' } = {}) {
  const values = [];
  const conditions = [];
  const add = (value, condition) => {
    values.push(value);
    conditions.push(condition(values.length));
  };

  if (completed !== null) add(completed, n => `completed = $${n}`);
  if (priority !== null) add(priority, n => `priority = $${n}`);
  if (categoryId !== null) add(categoryId, n => `category_id = $${n}`);
  if (q) add(`%${escapeLikePattern(q)}%`, n => `title ILIKE $${n} ESCAPE '\\'`);

  const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
  return { text: `SELECT ${taskColumns} FROM public.tasks${where} ORDER BY id`, values };
}

export function buildUpdateTaskQuery(id, changes) {
  const fields = Object.keys(changes);
  if (!fields.length) throw new TypeError('Нужно хотя бы одно поле для изменения.');
  for (const field of fields) {
    if (!patchColumns.some(([key]) => key === field)) throw new TypeError('Неизвестное поле обновления.');
  }

  const values = [];
  const assignments = [];
  for (const [field, column] of patchColumns) {
    if (Object.hasOwn(changes, field)) {
      values.push(changes[field]);
      assignments.push(`${column} = $${values.length}`);
    }
  }
  values.push(id);
  return {
    text: `UPDATE public.tasks SET ${assignments.join(', ')} WHERE id = $${values.length} RETURNING ${taskColumns}`,
    values,
  };
}
