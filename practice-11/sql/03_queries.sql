-- Q1: задачи и название категории.
SELECT t.id, t.title, t.completed, t.priority, t.category_id, c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
ORDER BY t.id;

-- Q2: невыполненные задачи высокого приоритета в категории 2.
SELECT id, title, completed, priority, category_id
FROM public.tasks
WHERE NOT completed AND priority = 'high' AND category_id = 2
ORDER BY id;

-- Q3: регистронезависимый поиск по названию.
SELECT id, title, completed, priority, category_id
FROM public.tasks
WHERE title ILIKE '%ПРОВЕР%'
ORDER BY id;

-- Q4: общее количество задач, включая ноль для пустой категории.
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q5: счётчики выполненных и невыполненных задач.
SELECT c.id, c.name,
       count(t.id) FILTER (WHERE t.completed) AS completed_count,
       count(t.id) FILTER (WHERE NOT t.completed) AS pending_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
ORDER BY c.id;

-- Q6: категории с четырьмя и более задачами.
SELECT c.id, c.name, count(t.id) AS task_count
FROM public.categories AS c
LEFT JOIN public.tasks AS t ON t.category_id = c.id
GROUP BY c.id, c.name
HAVING count(t.id) >= 4
ORDER BY c.id;

-- Q7: имена колонок как в JSON API.
SELECT id, title, completed, priority, category_id AS "categoryId"
FROM public.tasks
WHERE id = 4
ORDER BY id;

-- Дополнительная выборка для КР4: сначала новые, при совпадении времени — по id.
SELECT id, title, completed, priority, category_id, created_at
FROM public.tasks
WHERE NOT completed AND priority = 'high'
ORDER BY created_at DESC, id;
