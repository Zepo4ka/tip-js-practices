export default function TaskFilters({ filters, categories, onChange }) {
  function change(event) {
    const { name, value } = event.target;
    onChange({ ...filters, [name]: value });
  }

  return (
    <section aria-labelledby="filters-heading">
      <h2 id="filters-heading">Фильтры</h2>
      <div className="filter-grid">
        <div><label htmlFor="filter-query">Поиск по названию</label>
          <input id="filter-query" name="q" type="search" value={filters.q} onChange={change} /></div>
        <div><label htmlFor="filter-completed">Статус</label>
          <select id="filter-completed" name="completed" value={filters.completed} onChange={change}>
            <option value="">Все</option><option value="false">В работе</option><option value="true">Выполненные</option>
          </select></div>
        <div><label htmlFor="filter-priority">Приоритет</label>
          <select id="filter-priority" name="priority" value={filters.priority} onChange={change}>
            <option value="">Все</option><option value="low">Низкий</option>
            <option value="medium">Средний</option><option value="high">Высокий</option>
          </select></div>
        <div><label htmlFor="filter-category">Категория</label>
          <select id="filter-category" name="categoryId" value={filters.categoryId} onChange={change}>
            <option value="">Все</option>
            {categories.map(category => <option key={category.id} value={String(category.id)}>{category.name}</option>)}
          </select></div>
      </div>
      <div className="actions status-shortcuts" role="group" aria-label="Быстрый выбор статуса">
        {[['', 'Все'], ['false', 'В работе'], ['true', 'Выполненные']].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={filters.completed === value}
            onClick={() => onChange({ ...filters, completed: value })}>
            {label}
          </button>
        ))}
      </div>
      <button id="clear-filters" type="button" onClick={() => onChange({ q: '', completed: '', priority: '', categoryId: '' })}>
        Сбросить фильтры
      </button>
    </section>
  );
}
