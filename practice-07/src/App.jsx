import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters, variant } from './variant.js';
import { addTask, getTaskStats, removeTask, selectTasks, toggleTask, updateTask } from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState('');
  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;

  function save(value) {
    if (editingId !== null) {
      if (!editingTask) return false;
      setTasks(previous => updateTask(previous, editingId, value));
      setEditingId(null);
      setNotice('Изменения сохранены.');
    } else {
      setTasks(previous => {
        const id = previous.reduce((max, task) => Math.max(max, task.id), 0) + 1;
        return addTask(previous, value, id);
      });
      setNotice('Задача добавлена.');
    }
    return true;
  }

  function toggle(id) {
    setTasks(previous => toggleTask(previous, id));
    setNotice('Статус задачи обновлён.');
  }

  function remove(id) {
    if (!window.confirm('Удалить задачу?')) return;
    setTasks(previous => removeTask(previous, id));
    if (editingId === id) setEditingId(null);
    setNotice('Задача удалена.');
  }

  return (
    <main>
      <h1>Задачи на React</h1>
      <p>ПР7, вариант {variant}. При обновлении страницы восстанавливаются исходные задачи.</p>
      <p id="operation-message" role="status">{notice}</p>
      <TaskStats stats={stats} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm
        key={editingId ?? 'create'}
        categories={categories}
        initialTask={editingTask}
        onSave={save}
        onCancel={() => setEditingId(null)}
      />
      <TaskList tasks={visibleTasks} categories={categories} onToggle={toggle} onEdit={setEditingId} onDelete={remove} />
    </main>
  );
}
