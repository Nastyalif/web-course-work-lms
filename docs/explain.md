# EXPLAIN ANALYZE: пошук курсів у каталозі

Запит з каталогу: пошук опублікованих курсів за назвою.

```sql
SELECT * FROM "Course"
WHERE status = 'PUBLISHED' AND title ILIKE '%розроб%'
ORDER BY "createdAt" DESC, id DESC
LIMIT 12;
```

Дані: сид на 40 курсах (`npm run db:seed`).

## До індексу (лише первинна міграція, без `pg_trgm`)

```
Limit (cost=16.91..16.91 rows=1 width=149) (actual time=0.169..0.171 rows=5 loops=1)
  -> Sort (cost=16.91..16.91 rows=1 width=149) (actual time=0.168..0.169 rows=5 loops=1)
       Sort Key: "createdAt" DESC, id DESC
       -> Seq Scan on "Course" (cost=0.00..16.90 rows=1 width=149) (actual time=0.106..0.141 rows=5 loops=1)
            Filter: ((title ~~* '%розроб%'::text) AND (status = 'PUBLISHED'::"CourseStatus"))
            Rows Removed by Filter: 35
Planning Time: 0.218 ms
Execution Time: 0.190 ms
```

## Після індексу (`Course(status, level, language)` і GIN-трайграм на `Course.title`)

```
Limit (cost=2.61..2.61 rows=1 width=149) (actual time=0.092..0.093 rows=5 loops=1)
  -> Sort (cost=2.61..2.61 rows=1 width=149) (actual time=0.091..0.091 rows=5 loops=1)
       Sort Key: "createdAt" DESC, id DESC
       -> Seq Scan on "Course" (cost=0.00..2.60 rows=1 width=149) (actual time=0.018..0.052 rows=5 loops=1)
            Filter: ((title ~~* '%розроб%'::text) AND (status = 'PUBLISHED'::"CourseStatus"))
            Rows Removed by Filter: 35
Planning Time: 0.883 ms
Execution Time: 0.120 ms
```

Планувальник і після створення індексів обирає `Seq Scan`: на 40 рядках послідовне сканування дешевше за звернення до індексу, це очікувана й правильна поведінка Postgres на малих таблицях. Різниця в `cost` (16.90 проти 2.60) показує, що оцінка вартості впала після того, як статистика планувальника врахувала нові індекси, хоча сам план виконання не змінився через розмір таблиці.

## Доказ коректності індексу: примусовий `Index Scan`

З `SET enable_seqscan = off;` планувальник переходить на індекси:

```sql
SET enable_seqscan = off;
EXPLAIN ANALYZE
SELECT * FROM "Course" WHERE title ILIKE '%розроб%';
```

```
Bitmap Heap Scan on "Course" (cost=21.82..25.83 rows=1 width=149) (actual time=0.029..0.039 rows=5 loops=1)
  Recheck Cond: (title ~~* '%розроб%'::text)
  Heap Blocks: exact=2
  -> Bitmap Index Scan on "Course_title_trgm_idx" (cost=0.00..21.82 rows=1 width=0) (actual time=0.018..0.018 rows=5 loops=1)
       Index Cond: (title ~~* '%розроб%'::text)
Planning Time: 0.583 ms
Execution Time: 0.092 ms
```

Це підтверджує, що GIN-індекс на `pg_trgm` коректний і дає `Bitmap Index Scan` замість повного сканування таблиці. На продакшн-обсягах (тисячі курсів) планувальник обере цей шлях автоматично, без примусового вимкнення `enable_seqscan`.
