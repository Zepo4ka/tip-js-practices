const PRIORITY_LABELS = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  return (
    <li className={task.completed ? 'task-card is-completed' : 'task-card'} data-task-id={task.id}>
      <h3 className="task-title">{task.title}</h3>
      <p className="task-meta">
        <span className="task-status">{task.completed ? 'Выполнена' : 'В работе'}</span>
        <span>Приоритет: {PRIORITY_LABELS[task.priority]}</span>
        <span className="task-category">Категория: {categoryName}</span>
      </p>
      <div className="actions">
        <button type="button" data-action="toggle" onClick={() => onToggle(task.id)}>{task.completed ? 'Вернуть в работу' : 'Выполнить'}</button>
        <button type="button" data-action="edit" onClick={() => onEdit(task.id)}>Редактировать</button>
        <button type="button" data-action="delete" onClick={() => onDelete(task.id)}>Удалить</button>
      </div>
    </li>
  );
}
