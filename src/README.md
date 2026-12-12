# VinylVault

Навчальний вебсервіс інвентаризації вінілових платівок.

## Технології

- Node.js
- Express.js 5
- PostgreSQL
- Docker Compose
- Swagger
- Postman

## Запуск

1. Встановити Docker та Docker Compose.
2. Створити файл `.env` на основі `.env.sample`.
3. Встановити власний локальний пароль до бази даних.
4. Виконати:

```sh
docker compose up --build
```

## Перевірка сервера

http://localhost:3000/health

## Зупинка

```sh
docker compose down
```

Не використовуйте параметр `-v`, якщо потрібно
зберегти дані та фотографії.