# Notes API — Redis showcase

Минималистичный REST API заметок на Node.js + Express, демонстрирующий ключевые возможности Redis: кеширование с TTL, инвалидацию, Pub/Sub-уведомления и Streams.

## Что реализовано

- **Cache-aside паттерн** с TTL — данные читаются из Redis, при cache miss идут в "БД" с искусственной задержкой.
- **Инвалидация кеша** при `POST` и `DELETE`.
- **Graceful degradation** — при недоступности Redis сервер продолжает работать без кеша.
- **Pub/Sub** — отдельный сервис подписывается на события создания/удаления заметок и логирует их в реальном времени.
- **Redis Streams** — события дополнительно сохраняются в стрим, чтобы сервис, запущенный позже, мог дочитать историю.
- **Конфигурация через переменные окружения** (native `--env-file`).

## Стек

- Node.js 24
- Express
- Redis 7
- Docker Compose

## Быстрый старт

```bash
# 1. Клонируем
git clone https://github.com/maxxizup/redis-proj.git
cd redis-proj

# 2. Поднимаем Redis в Docker
docker compose up -d

# 3. Ставим зависимости
npm install

# 4. Копируем env (для дефолтных значений достаточно как есть)
cp .env.example .env

# 5. Запускаем API
npm run dev
```

Сервер будет доступен на `http://localhost:3000`.

### Дополнительные сервисы

В разных терминалах:

```bash
npm run notifications   # подписчик Pub/Sub
npm run stream          # ридер Streams
```

## API

| Метод | Путь | Описание |
|---|---|---|
| GET | `/notes` | Список всех заметок (кешируется на ~7 минут) |
| GET | `/notes/:id` | Одна заметка по id (кешируется на 1 минуту) |
| POST | `/notes` | Создать заметку из `{ "text": "..." }` |
| DELETE | `/notes/:id` | Удалить заметку по id |

### Примеры

```bash
# Список (первый запрос медленный, второй из кеша)
curl http://localhost:3000/notes

# Одна заметка
curl http://localhost:3000/notes/2

# Создать
curl -X POST http://localhost:3000/notes \
  -H "Content-Type: application/json" \
  -d '{"text":"new note"}'

# Удалить
curl -X DELETE http://localhost:3000/notes/3
```

## Как это работает

```
                                          ┌─────────────────────┐
                                          │ notification-service│
                                  ┌──────▶│  (Pub/Sub слушает)  │
                                  │       └─────────────────────┘
                                  │
┌────────┐    HTTP    ┌─────────┐ │       ┌─────────────────────┐
│ Client │◀─────────▶ │ app.js  │─┼──────▶│       Redis         │
└────────┘            └─────────┘ │       │ - cache (kv + TTL)  │
                                  │       │ - pub/sub channel   │
                                  │       │ - stream (event log)│
                                  │       └─────────────────────┘
                                  │                  ▲
                                  │                  │
                                  │       ┌──────────┴──────────┐
                                  └──────▶│   stream-reader     │
                                          │  (читает историю)   │
                                          └─────────────────────┘
```

### Cache-aside

1. `GET /notes/2` → cache miss → "БД" (1 сек задержки) → ответ + запись в кеш на 60 сек.
2. `GET /notes/2` повторно → cache hit → ответ за ~1 мс.
3. `DELETE /notes/2` → инвалидация ключей `notes:2` и `notes:all`.
4. `GET /notes/2` снова → cache miss → 404.
