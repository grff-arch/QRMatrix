# Запуск и обслуживание

Для того, кто разворачивает и поддерживает систему.

## Требования

Git и Docker с Compose v2. Свободные порты 8080 (приложение) и 5432 (база).

## Развёртывание

```
git clone -b lab7 https://github.com/grff-arch/QRMatrix
cd QRMatrix
docker compose up -d
docker compose ps
```

В `docker compose ps` сервисы `app` и `db` должны быть Up. Приложение само дожидается базы и при старте применяет миграции. Адрес: http://localhost:8080, на главной «Версия 0.0.7».

Настройки задаются в `docker-compose.yml`:

| Переменная | Значение | Что задаёт |
|---|---|---|
| PORT | 8080 | Порт приложения |
| DATABASE_URL | postgres://app:app@db:5432/app | Адрес и пароль базы |

Данные базы хранятся в томе `dbdata` и переживают перезапуск контейнеров. Команда `docker compose down -v` удаляет том вместе с данными.

Логи: `docker compose logs app`. Остановка: `docker compose down`.

## Резервная копия и восстановление

Копия: файл `backup/app.sql` (папка в репозиторий не попадает).

```
docker compose --profile tools run --rm backup
```

Восстановление (текущие данные заменяются данными из копии):

```
docker compose --profile tools run --rm restore
```

Копию храните не только на этом сервере: скопируйте `backup/app.sql` в другое место с датой в имени.

## Обновление версии

1. Сделайте копию: `docker compose --profile tools run --rm backup`.
2. В `docker-compose.yml` замените тег образа `app` на новый, например `grffarch/qrmatrix:0.0.8`.
3. Выполните `docker compose pull` и `docker compose up -d`.
4. Откройте http://localhost:8080 и проверьте версию на главной. Новые миграции применятся сами.

## План восстановления после сбоя

| Сбой | Как заметить | Что делать | Время | Потеря данных |
|---|---|---|---|---|
| Упало приложение | Страница не открывается, `docker compose ps` показывает `app` не Up | `docker compose logs app` — найти причину; `docker compose up -d` | 2 минуты | Нет, данные в базе |
| Повреждена база | Ошибки базы в `docker compose logs app`, страницы отдают ошибку 500 | `docker compose down -v`; `docker compose --profile tools run --rm restore`; `docker compose up -d` | 10 минут | С момента последней копии |
| Неудачное обновление | После `up -d` страница не открывается или работает неверно | Вернуть в `docker-compose.yml` прошлый тег (например `0.0.7`); `docker compose up -d`; если обновление меняло базу, выполнить restore из копии, сделанной перед обновлением | 10 минут | С момента копии перед обновлением |
| Потерян сервер | Сервер недоступен | На новом сервере: клонировать репозиторий, положить сохранённый `app.sql` в `backup/`; `docker compose --profile tools run --rm restore`; `docker compose up -d` | 30 минут | С момента последней копии, вынесенной с сервера |