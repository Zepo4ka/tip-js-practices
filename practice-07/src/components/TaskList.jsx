import TaskItem from './TaskItem.jsx';

export default function TaskList({ tasks, categories, onToggle, onEdit, onDelete }) {
  const names = new Map(categories.map(category => [category.id, category.name]));
  return (
    <section aria-labelledby="list-heading">
      <h2 id="list-heading">Список задач</h2>
      <p>Показано: <strong id="task-total">{tasks.length}</strong></p>
      {tasks.length === 0
        ? <p id="empty-list">Список задач пуст. Добавьте задачу или сбросьте фильтры.</p>
        : (
          <ul id="task-list" aria-label="Задачи">
            {tasks.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                categoryName={names.get(task.categoryId) ?? 'Неизвестная категория'}
                onToggle={onToggle}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </ul>
        )}
    </section>
  );
}
