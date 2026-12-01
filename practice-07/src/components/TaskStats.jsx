export default function TaskStats({ stats }) {
  return (
    <section aria-labelledby="stats-heading">
      <h2 id="stats-heading">Статистика</h2>
      <dl className="stats">
        <div><dt>Всего</dt><dd id="total-count">{stats.total}</dd></div>
        <div><dt>Выполнено</dt><dd id="completed-count">{stats.completed}</dd></div>
        <div><dt>В работе</dt><dd id="active-count">{stats.active}</dd></div>
      </dl>
    </section>
  );
}
