# OWTOYS 1.0 — витрина, админка и сервер

Полный комплект: React-витрина, админка и **собственный бэкенд** на Node.js без внешних
зависимостей. Данные (каталог, заказы, заявки, пользователи, чат, аналитика) хранятся
в базе на сервере, а не в браузере — их видят все посетители и админ.

## Быстрый старт

`ash
pnpm install && pnpm build     # фронтенд
cp .env.example .env           # пароль админки и настройки
node server/index.mjs          # сайт и API на http://localhost:4000
`

Проверка после запуска: 
ode scripts/smoke.mjs http://localhost:4000

Документация: [DEPLOY.md](DEPLOY.md) — публикация на своём домене (VPS, Docker, Railway),
[SELLING.md](SELLING.md) — как продавать, принимать заказы и оплату.

## Запуск

```bash
pnpm install          # только для фронтенда
pnpm build            # собирает dist/
node server/index.mjs # сервер: API + раздача dist
```

Открыть:

- сайт — http://localhost:4000
- админка — http://localhost:4000/admin.html (или `/#/admin`)

Пароль админки: **`OwT!2026#Shop-9xK4q`**, меняется переменной окружения
`OWTOYS_ADMIN_PASSWORD` (хеш создаётся при первом запуске на пустой базе).

### Режим разработки

```bash
node server/index.mjs   # терминал 1: API на 4000
pnpm dev                # терминал 2: vite на 3002, проксирует /api → 4000
```

## Переменные окружения

| Переменная | По умолчанию | Назначение |
|---|---|---|
| `PORT` | `4000` | порт сервера |
| `HOST` | `0.0.0.0` | адрес прослушивания |
| `OWTOYS_DATA_DIR` | `server/data` | папка базы (`db.json`) |
| `OWTOYS_DIST` | `./dist` | папка собранного фронтенда |
| `OWTOYS_ADMIN_PASSWORD` | `OwT!2026#Shop-9xK4q` | пароль админки при создании базы |

## API

Публичные:

| Метод | Путь | Что делает |
|---|---|---|
| GET | `/api/health` | проверка живости |
| GET | `/api/bootstrap` | всё для первого рендера: пользователь, каталог, настройки, заказы, заявки, чат |
| GET | `/api/catalog` | каталог и настройки |
| POST | `/api/auth/register` | регистрация (scrypt-хеш пароля) |
| POST | `/api/auth/login` | вход по логину или телефону |
| POST | `/api/auth/logout` | выход |
| POST | `/api/orders` | заказ из корзины |
| POST | `/api/requests` | заявка «найдите мне товар» |
| POST | `/api/events` | событие аналитики |
| GET/POST | `/api/chat` | переписка покупателя |

Админские (нужна сессия администратора):

| Метод | Путь | Что делает |
|---|---|---|
| POST | `/api/admin/login`, `/api/admin/logout` | вход и выход |
| PUT | `/api/admin/catalog` | заменить каталог |
| PUT | `/api/admin/settings` | товар на первом экране, объявление |
| GET/PATCH | `/api/admin/orders`, `/api/admin/orders/:id` | список и этап доставки |
| GET/PATCH | `/api/admin/requests`, `/api/admin/requests/:id` | список и отметка «обработана» |
| GET | `/api/admin/analytics?days=14` | сводка по дням |
| GET/POST | `/api/admin/users` | список и создание покупателей |
| PATCH/DELETE | `/api/admin/users/:id` | пароль, карта, удаление |
| POST | `/api/admin/chat` | ответ покупателю |
| GET | `/api/admin/export` | резервная копия базы |

## Безопасность

- Пароли: scrypt с индивидуальной солью (`node:crypto`), в ответах API хешей нет.
- Сессии: случайный 32-байтный токен в httpOnly-cookie (`SameSite=Lax`), срок 7 дней у покупателя и 8 часов у админа.
- Ограничение частоты: вход 10 попыток / 15 минут, регистрация 10 / час, чат 30 сообщений / минуту.
- Тело запроса ограничено 4 МБ, все строки обрезаются по длине, каталог — не больше 500 товаров.
- Заголовки: CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
- Карты: только последние 4 цифры, срок, держатель и банк; CVV не запрашивается.
- Раздача статики защищена от выхода за пределы `dist`.

Ограничения демо: база — JSON-файл (без конкурентных транзакций), чат обновляется опросом
раз в 4–5 секунд (без WebSocket), почта не отправляется. Для нагрузки — PostgreSQL и
WebSocket, точки замены: `server/db.mjs` и `server/api.mjs`.

## Структура

```
server/
  index.mjs     HTTP-сервер: API + статика + заголовки безопасности
  api.mjs       маршруты, проверка прав, валидация
  db.mjs        хранилище JSON с атомарной записью, аналитика
  security.mjs  scrypt, сессии, cookie, лимиты, валидаторы
  seed.json     стартовый каталог
src/            фронтенд (React + Vite), данные берёт из API
```

## Переход на этот вариант

Статическая версия без сервера осталась в репозитории `owshop-1.0` (GitHub Pages).
Эта версия требует Node.js на хостинге: VPS, Railway, Render, Fly.io, Docker.
