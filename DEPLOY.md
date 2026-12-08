# Публикация сайта на своём домене

Инструкция для варианта с бэкендом: Node.js на сервере (VPS) + nginx + HTTPS.
Данные, заказы, пользователи и чат живут в базе на сервере, а не в браузере.

---

## 0. Что понадобится

| Что | Где взять | Стоимость |
|---|---|---|
| Домен (`owtoys.uz`, `.com` — любой) | reg.uz, namecheap, cloudflare | ~$10–15/год |
| VPS с Ubuntu 22.04/24.04, 1–2 ГБ RAM | timeweb, hetzner, digitalocean, aeza | ~$5–10/мес |
| Доступ по SSH | выдаёт хостинг | — |

Минимум для старта: 1 ядро, 1 ГБ RAM, 20 ГБ SSD.

---

## 1. Домен: DNS

В панели регистратора создайте записи:

| Тип | Имя | Значение |
|---|---|---|
| A | `@` | IP вашего VPS |
| A | `www` | IP вашего VPS |

Проверка (обычно 5–30 минут):

```bash
dig +short owtoys.uz
dig +short www.owtoys.uz
```

Оба должны вернуть IP сервера.

---

## 2. Сервер: подготовка

```bash
ssh root@ВАШ_IP

# обновление и базовые пакеты
apt update && apt upgrade -y
apt install -y curl git ufw nginx

# Node.js 22
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
node -v   # v22.x

# файрвол
ufw allow OpenSSH
ufw allow 'Nginx Full'
ufw --force enable
```

**Пользователь для приложения** (не работаем под root):

```bash
adduser --disabled-password --gecos "" owtoys
mkdir -p /opt/owtoys /var/lib/owtoys /opt/owtoys/backups
chown -R owtoys:owtoys /opt/owtoys /var/lib/owtoys
```

---

## 3. Код и сборка

Вариант А — из GitHub:

```bash
su - owtoys
git clone https://github.com/ВАШ_ЛОГИН/owshop-1.0-server.git /opt/owtoys/app
cd /opt/owtoys/app
corepack enable
pnpm install --frozen-lockfile
pnpm build
```

Вариант Б — загрузить архив с компьютера:

```bash
# на локальной машине
scp OWTOYS-1.0-сервер.zip owtoys@ВАШ_IP:/opt/owtoys/app

# на сервере
cd /opt/owtoys/app && unzip -o OWTOYS-1.0-сервер.zip
pnpm install --frozen-lockfile && pnpm build
```

---

## 4. Настройки: `.env`

```bash
cd /opt/owtoys/app
cp .env.example .env
nano .env
```

Обязательно поменяйте:

```ini
PORT=4000
NODE_ENV=production
OWTOYS_ADMIN_PASSWORD=длинный-пароль-минимум-16-символов
OWTOYS_DATA_DIR=/var/lib/owtoys
TRUST_PROXY=1
LOG_LEVEL=info
```

Права на файл:

```bash
chmod 600 .env
```

> Сервер читает `.env`? Нет — он берёт переменные из окружения. Их задаёт
> systemd через `EnvironmentFile` (шаг 5) или Docker Compose (шаг 8).

---

## 5. Автозапуск: systemd

```bash
sudo cp deploy/owtoys.service /etc/systemd/system/owtoys.service
sudo systemctl daemon-reload
sudo systemctl enable --now owtoys
sudo systemctl status owtoys --no-pager
```

Проверка:

```bash
curl -s localhost:4000/api/health
# {"ok":true,...}
```

Логи:

```bash
journalctl -u owtoys -f
```

---

## 6. nginx и HTTPS

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/owtoys
sudo ln -s /etc/nginx/sites-available/owtoys /etc/nginx/sites-enabled/owtoys
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
```

Сертификат Let's Encrypt (бесплатно, автопродление):

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d owtoys.uz -d www.owtoys.uz --agree-tos -m ВАШ_EMAIL --redirect
```

Проверка автопродления:

```bash
sudo certbot renew --dry-run
```

Готово: **https://owtoys.uz** и **https://owtoys.uz/admin.html**.

---

## 7. Проверка после деплоя

```bash
cd /opt/owtoys/app
SMOKE_ADMIN_PASSWORD='ваш-пароль' node scripts/smoke.mjs https://owtoys.uz
```

Скрипт проверяет: сервер отвечает, главная отдаётся, CSP и `X-Frame-Options` на месте,
каталог приходит, админка без входа закрыта, неверный пароль отклоняется, вход с паролем работает.

Затем вручную: зарегистрируйтесь на сайте, сделайте тестовый заказ, зайдите в админку —
заказ должен быть виден.

---

## 8. Вариант с Docker (вместо systemd)

```bash
cd /opt/owtoys/app
cp .env.example .env && nano .env      # задайте OWTOYS_ADMIN_PASSWORD
docker compose up -d --build
docker compose logs -f
```

Порт слушается только на `127.0.0.1:4000`, наружу — через nginx (шаг 6).
База лежит в томе `owtoys-data`.

---

## 9. Обновление сайта

```bash
su - owtoys
cd /opt/owtoys/app
node scripts/backup.mjs            # сначала копия базы
git pull
pnpm install --frozen-lockfile
pnpm build
exit
sudo systemctl restart owtoys
curl -s localhost:4000/api/health
```

Простой на 2–3 секунды. База и пользователи не теряются.

---

## 10. Резервные копии

```bash
# раз в сутки в 03:30
sudo crontab -u owtoys -e
```

```cron
30 3 * * * cd /opt/owtoys/app && OWTOYS_DATA_DIR=/var/lib/owtoys /usr/bin/node scripts/backup.mjs /opt/owtoys/backups >> /var/log/owtoys-backup.log 2>&1
```

Раз в неделю скачивайте копии к себе:

```bash
scp owtoys@ВАШ_IP:/opt/owtoys/backups/db-*.json ./
```

Восстановление:

```bash
sudo systemctl stop owtoys
node scripts/restore.mjs backups/db-2026-12-08T03-30-00.json
sudo systemctl start owtoys
```

---

## 11. Уведомления о заказах в Telegram

1. Напишите `@BotFather` → `/newbot` → получите токен.
2. Напишите своему боту любое сообщение, затем откройте
   `https://api.telegram.org/bot<ТОКЕН>/getUpdates` и найдите `chat.id`.
3. Добавьте в `.env`:

```ini
TELEGRAM_BOT_TOKEN=123456:AA...
TELEGRAM_CHAT_ID=123456789
```

4. `sudo systemctl restart owtoys` — на каждый заказ, заявку и сообщение в чат придёт уведомление.

---

## 12. Чек-лист перед запуском

- [ ] Домен указывает на сервер, HTTPS работает без предупреждений
- [ ] `OWTOYS_ADMIN_PASSWORD` сменён, старый пароль не используется
- [ ] `NODE_ENV=production`, `TRUST_PROXY=1`
- [ ] `node scripts/smoke.mjs https://домен` — все галочки
- [ ] Тестовый заказ виден в админке, уведомление пришло
- [ ] Cron с бэкапами настроен, копия скачана к себе
- [ ] `ufw status` — открыты только 22, 80, 443
- [ ] Логи пишутся: `journalctl -u owtoys -n 50`

---

## 13. Альтернативы VPS

| Платформа | Как | Особенность |
|---|---|---|
| **Railway / Render** | подключить репозиторий, команда `node server/index.mjs`, переменные из `.env` | база должна жить на постоянном диске (volume) |
| **Fly.io** | `fly launch` + `fly volumes create` | ближе к пользователю, есть бесплатный лимит |
| **Docker где угодно** | `docker compose up -d` | тот же образ, что собирает `Dockerfile` |

На всех этих платформах HTTPS и домен настраиваются в панели, nginx не нужен.
