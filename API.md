# VinylVault REST API

Базова адреса: http://localhost:3000

## Маршрути

| Метод | Шлях | Вхідні дані | Успіх | Помилки |
|---|---|---|---|---|
| GET | /health | — | 200 | 500 |
| POST | /records | multipart/form-data | 201 | 400, 413, 415, 500 |
| GET | /records | — | 200 | 500 |
| GET | /records/{id} | id | 200 | 400, 404, 500 |
| PATCH | /records/{id} | JSON | 200 | 400, 404, 413, 415, 500 |
| GET | /records/{id}/photo | id | 200 | 400, 404, 500 |
| PUT | /records/{id}/photo | multipart/form-data | 200 | 400, 404, 413, 415, 500 |
| DELETE | /records/{id} | id | 204 | 400, 404, 500 |
| GET | /register | — | 200 | 500 |
| GET | /search | — | 200 | 500 |
| POST | /search/result | x-www-form-urlencoded | 200 | 400, 404, 413, 415, 500 |
| GET | /api-docs | — | 302 | — |
| GET | /api-docs/ | — | 200 | — |

## Поля платівки

- id: integer, генерується сервером.
- name: string, обов'язкове, 1–255 символів.
- artist: string, обов'язкове, 1–255 символів.
- description: string, необов'язкове, до 2000 символів.
- photo_url: string або null, формується сервером.

## Правила запитів

POST /records:
- name та artist обов'язкові.
- description і photo необов'язкові.
- Відповідь 201 містить JSON платівки.
- Заголовок Location: /records/{id}.

PATCH /records/{id}:
- application/json.
- name, artist, description — необов'язкові.
- Потрібно передати хоча б одне поле.
- Відповідь 200 містить оновлений запис.

PUT /records/{id}/photo:
- multipart/form-data.
- photo обов'язкове.
- Відповідь 200 містить оновлений запис.

GET /records/{id}/photo:
- Повертає image/jpeg, image/png або image/webp.
- Content-Disposition: inline.
- За відсутності фото повертає 404.

POST /search/result:
- application/x-www-form-urlencoded.
- id обов'язковий.
- includePhoto має значення on або відсутній.
- Без прапорця поле photo_url не повертається.

## Обмеження

- ID: ціле число від 1 до 2147483647.
- Фото: JPEG, PNG або WebP, до 5 MiB.
- Тип фото перевіряється за сигнатурою.
- JSON та URL-encoded тіла: до 100 KiB.
- Невідомі поля запиту не допускаються.
- Непідтримуваний тип вмісту: 415.
- Некоректні вхідні дані: 400.
- Завелике тіло запиту або файл: 413.

## Формати відповідей

- Інформація про платівки та помилки: application/json.
- Форми та Swagger UI: text/html.
- Список платівок: JSON-масив.
- Видалення: 204, без тіла відповіді.
- /health: JSON з полями status і database.
- /api-docs: 302, Location: /api-docs/.

## Обробка помилок

Усі помилки мають формат:

{"error": "Error message"}

Невідомий маршрут повертає 404.

Непідтримуваний метод відомого маршруту повертає
405 із заголовком Allow.

GET-маршрути також підтримують HEAD:
ті самі статуси й заголовки, але без тіла відповіді.

Swagger UI має службові GET/HEAD-ресурси
під шляхом /api-docs/.