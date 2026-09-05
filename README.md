# Studify — flashcards study API

REST API for a flashcards study app. Mobile client: [Studify-App](https://github.com/3efirok/Studify-App) (Expo / React Native).

**What it does**

- JWT authentication (register / login, bcrypt password hashing, auth middleware on protected routes)
- Decks, cards and test questions — full CRUD, scoped to the owner
- Deck sharing: generate a share code, open a shared deck by code, copy it into your own account
- Study sessions in three modes — `CARD` (flip cards), `TEST` (the deck's own test questions), `TEST_FLASH` (a test generated from the deck's cards) — with per-answer tracking, per-card progress and a result summary
- Swagger UI at `/api-docs`

**Stack:** Node.js, TypeScript, Express, Prisma + PostgreSQL (migrations included), swagger-jsdoc.
**Structure:** `routes → controllers → services`, Prisma client in `src/prisma`, shared access checks in `services/access.service.ts`, central error middleware.

---
# Studify

REST API для навчального застосунку з колодами (decks), картками (flashcards), питаннями для тестів та навчальними сесіями.

## Можливості

- JWT-автентифікація (реєстрація/логін)
- CRUD для колод, карток і питань
- Навчальні сесії в різних режимах (`CARD`, `TEST`, `TEST_FLASH`)
- Swagger UI документація на `/api-docs`

## Технології

- Node.js + TypeScript
- Express
- Prisma + PostgreSQL
- Swagger (`swagger-jsdoc`, `swagger-ui-express`)

## Вимоги

- Node.js (рекомендовано LTS)
- PostgreSQL

## Налаштування

1) Встановити залежності:

```bash
npm install
```

2) Створити файл `.env` в корені проєкту:

```env
PORT=4000
JWT_SECRET=change_me
DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/studify_db?schema=public
```

3) Накотити міграції Prisma:

```bash
npx prisma migrate dev
```

## Запуск

```bash
npm run dev
```

- Swagger UI: `http://localhost:4000/api-docs`
- Healthcheck: `GET http://localhost:4000/api/health`

## Prisma

- Згенерувати клієнт (якщо потрібно вручну):

```bash
npx prisma generate
```

- Відкрити Prisma Studio:

```bash
npx prisma studio
```

