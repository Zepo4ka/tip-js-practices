import { buildListTasksQuery, buildUpdateTaskQuery, taskColumns } from './query-builders.js';
import { categories, tasks } from './seed-data.js';

function insertSeedRows(client, table, columns, rows) {
  const values = rows.flat();
  const tuples = rows.map((row, i) => {
    const params = row.map((_, j) => `$${i * columns.length + j + 1}`);
    return `(${params.join(', ')})`;
  });
  return client.query(
    `INSERT INTO public.${table} (${columns.join(', ')}) VALUES ${tuples.join(', ')}`,
    values,
  );
}

export function createPostgresStore(pool) {
  if (!pool || typeof pool.query !== 'function') throw new TypeError('Требуется пул PostgreSQL.');

  return {
    async ping() {
      const result = await pool.query('SELECT 1 AS ok');
      return result.rows[0]?.ok === 1;
    },

    async listCategories() {
      const result = await pool.query('SELECT id, name FROM public.categories ORDER BY id');
      return result.rows;
    },

    async listTasks(filters) {
      const result = await pool.query(buildListTasksQuery(filters));
      return result.rows;
    },

    async getTask(id) {
      const result = await pool.query(`SELECT ${taskColumns} FROM public.tasks WHERE id = $1`, [id]);
      return result.rows[0] ?? null;
    },

    async createTask({ title, priority, categoryId }) {
      const result = await pool.query(
        `INSERT INTO public.tasks (title, priority, category_id) VALUES ($1, $2, $3) RETURNING ${taskColumns}`,
        [title, priority, categoryId],
      );
      return result.rows[0];
    },

    async updateTask(id, changes) {
      const result = await pool.query(buildUpdateTaskQuery(id, changes));
      return result.rows[0] ?? null;
    },

    async deleteTask(id) {
      const result = await pool.query('DELETE FROM public.tasks WHERE id = $1', [id]);
      return result.rowCount === 1;
    },

    async reset() {
      const client = await pool.connect();
      let connectionError;
      try {
        await client.query('BEGIN');
        await client.query('LOCK TABLE public.tasks, public.categories IN SHARE ROW EXCLUSIVE MODE');
        await client.query('DELETE FROM public.tasks');
        await client.query('DELETE FROM public.categories');
        await insertSeedRows(client, 'categories', ['id', 'name'],
          categories.map(({ id, name }) => [id, name]));
        await insertSeedRows(client, 'tasks', ['id', 'title', 'completed', 'priority', 'category_id'],
          tasks.map(({ id, title, completed, priority, categoryId }) => [id, title, completed, priority, categoryId]));
        await client.query("SELECT setval(pg_get_serial_sequence('public.categories', 'id'), (SELECT max(id) FROM public.categories), true)");
        await client.query("SELECT setval(pg_get_serial_sequence('public.tasks', 'id'), (SELECT max(id) FROM public.tasks), true)");
        await client.query('COMMIT');
        return { reset: true, total: tasks.length };
      } catch (error) {
        try {
          await client.query('ROLLBACK');
        } catch (rollbackError) {
          connectionError = rollbackError;
        }
        throw error;
      } finally {
        client.release(connectionError);
      }
    },
  };
}
