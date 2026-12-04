# Платформа онлайн-курсів (LMS)

Курсовий проєкт: платформа для онлайн-курсів із записом на потік з обмеженою кількістю місць.
Ключова конкурентна операція - запис на потік: остання вільна позиція дістається рівно одному
студенту навіть під навантаженням паралельних запитів.

Робоча версія: WIP

## Стек

- Клієнт: React 18, Vite, React Router, TanStack Query, `openapi-fetch`, SCSS (BEM)
- Сервер: Express 4, Zod, Prisma ORM, PostgreSQL 16, Argon2id, JWT, Pino, Multer
- Контракт: OpenAPI 3.1 (`openapi/openapi.yaml`), типи генеруються `openapi-typescript`
- Тести: Vitest, Supertest, `@testing-library/react`
- Контейнери: Docker, Docker Compose
- Деплой: Netlify (клієнт), Render (сервер і база)

## Запуск локально

```bash
docker start lms-postgres-dev
npm ci
npm ci --prefix backend
npm run db:migrate:deploy --prefix backend
npm run db:seed --prefix backend
npm run dev
```

## Демо-облікові записи

Усі облікові записи із сиду мають пароль `Demo12345!`.

| Роль     | Email              |
| -------- | ------------------ |
| Студент  | `student@lms.test` |
| Викладач | `teacher@lms.test` |
| Адмін    | `admin@lms.test`   |
