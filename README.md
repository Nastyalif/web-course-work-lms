# Платформа онлайн-курсів (LMS)

Курсовий проєкт: платформа для онлайн-курсів із записом на потік з обмеженою кількістю місць.
Ключова конкурентна операція - запис на потік: остання вільна позиція дістається рівно одному
студенту навіть під навантаженням паралельних запитів.

Робоча версія: [https://REPLACE-WITH-NETLIFY-URL.netlify.app](https://REPLACE-WITH-NETLIFY-URL.netlify.app)

## Стек

- Клієнт: React 18, Vite, React Router, TanStack Query, `openapi-fetch`, SCSS (BEM)
- Сервер: Express 4, Zod, Prisma ORM, PostgreSQL 16, Argon2id, JWT, Pino, Multer
- Контракт: OpenAPI 3.1 (`openapi/openapi.yaml`), типи генеруються `openapi-typescript`
- Тести: Vitest, Supertest, `@testing-library/react`
- Контейнери: Docker, Docker Compose
- Деплой: Netlify (клієнт), Render (сервер і база)

## Запуск локально без Docker

```bash
cp .env.example .env
npm ci
npm ci --prefix backend
npm run db:migrate:deploy --prefix backend
npm run db:seed --prefix backend
npm run dev
```

Клієнт буде доступний на `http://localhost:5173`, сервер - на `http://localhost:3000`.
Vite проксіює `/api` на сервер у dev-режимі.

## Запуск через Docker Compose

```bash
cp .env.example .env
docker compose up --build
docker compose exec api npm run db:seed
```

Клієнт: `http://localhost:8080`. Сервер: `http://localhost:3000`. Health-check:
`GET /api/health` повертає `{"status":"ok","db":"up"}`.

## Демо-облікові записи

Усі облікові записи із сиду мають пароль `Demo12345!`.

| Роль     | Email              |
| -------- | ------------------ |
| Студент  | `student@lms.test` |
| Викладач | `teacher@lms.test` |
| Адмін    | `admin@lms.test`   |

## Сценарій демонстрації

1. Гість переглядає каталог курсів і безкоштовний вступний урок без авторизації.
2. Студент (`student@lms.test`) записується на потік, де залишилося останнє вільне місце -
   запис проходить успішно.
3. Повторна спроба іншого студента записатися на той самий потік отримує
   `409 /problems/seats-full`.
4. Викладач (`teacher@lms.test`) перевіряє домашню роботу й виставляє оцінку.
5. Адмін (`admin@lms.test`) відкриває звіт успішності потоку з прогресом і середньою оцінкою.

## Відновлення бази даних

Резервна копія: `scripts/backup.sh` (`pg_dump --format=custom` у `backups/lms-<дата>.dump`).
Відновлення: `scripts/restore.sh <DATABASE_URL> <шлях-до-dump>` (`pg_restore --clean --if-exists`).

Відновлення перевірено на тимчасовій базі: після `pg_dump` поточної бази (40 курсів,
209 користувачів) та `pg_restore` у чисту тестову базу всі рядки відновились коректно
(кількість курсів і користувачів співпала з оригіналом).

Безкоштовний план Render видаляє базу даних через 30 днів неактивності, тому перед захистом
курсової роботи необхідно зробити свіжу резервну копію через `scripts/backup.sh`.

## Вибір HTTP-кодів помилок (problem+json)

| `type`                           | Код | Чому саме цей код                                                                            |
| -------------------------------- | --- | -------------------------------------------------------------------------------------------- |
| `/problems/validation-error`     | 400 | Запит синтаксично невалідний (не проходить схему Zod) - клієнт має виправити дані.           |
| `/problems/unauthorized`         | 401 | Відсутній або недійсний токен - клієнт не підтвердив особу.                                  |
| `/problems/forbidden`            | 403 | Особа підтверджена, але роль не має права на дію.                                            |
| `/problems/lesson-locked`        | 403 | Доступ заблоковано бізнес-правилом порядку уроків, а не браком прав ролі загалом.            |
| `/problems/not-found`            | 404 | Ресурс не існує або належить іншому користувачу - наявність чужого ресурсу не розкривається. |
| `/problems/seats-full`           | 409 | Запит коректний, але суперечить поточному стану ресурсу (місць немає).                       |
| `/problems/already-enrolled`     | 409 | Конфлікт з унікальним обмеженням: повторний запис на той самий потік.                        |
| `/problems/idempotency-conflict` | 409 | Той самий ключ ідемпотентності використано з іншим тілом запиту.                             |
| `/problems/payload-too-large`    | 413 | Файл перевищує дозволений розмір (2 МБ) ще до обробки бізнес-логікою.                        |
| `/problems/too-many-requests`    | 429 | Перевищено ліміт запитів до `/auth/*` - захист від брутфорсу.                                |
| `/problems/internal-error`       | 500 | Непередбачена помилка; клієнту без деталей і стектрейсу, повний стек лише в логах.           |

## Нотатки для пояснювальної записки

- Таблиця вибору HTTP-кодів вище переноситься до записки без змін.
- План виконання запиту каталогу до і після індексу: `docs/explain.md`.
- Кандидати діаграм для записки: ER-діаграма моделі даних Prisma
  (`backend/prisma/schema.prisma`) та діаграма послідовності конкурентного запису на потік
  (`docs/adr/0003-atomic-seat-reservation.md`).
- Архітектурні рішення: `docs/adr/`.

## Команди

| Скрипт                                                              | Призначення                                    |
| ------------------------------------------------------------------- | ---------------------------------------------- |
| `npm run dev`                                                       | клієнт і сервер разом (`concurrently`)         |
| `npm run check`                                                     | format:check, lint, typecheck, lint:spec, test |
| `npm run format` / `format:check`                                   | Prettier                                       |
| `npm run lint`                                                      | ESLint                                         |
| `npm run typecheck`                                                 | `tsc --noEmit` у корені та в `backend`         |
| `npm run lint:spec`                                                 | Redocly                                        |
| `npm run gen:types`                                                 | типи з OpenAPI                                 |
| `npm test`                                                          | Vitest                                         |
| `npm run db:migrate` / `db:migrate:deploy` / `db:seed` / `db:reset` | база (виконуються з `backend/`)                |
| `npm run build`                                                     | збірка клієнта і сервера                       |
