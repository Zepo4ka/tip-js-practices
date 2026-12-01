-- Вариант 5: категории с двумя и более выполненными задачами.
SELECT c.id, c.name, count(t.id) AS completed_count
FROM public.categories AS c
JOIN public.tasks AS t ON t.category_id = c.id
WHERE t.completed
GROUP BY c.id, c.name
HAVING count(t.id) >= 2
ORDER BY c.id;
