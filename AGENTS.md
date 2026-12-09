AGENTS.md

Стек: Node.js 22, NestJS 12, TypeScript, Handlebars (hbs), Knex, PostgreSQL 16, Docker Compose. Запуск: docker compose up -d, адрес http://localhost:8080 Сборка: npm run build; образ: docker build -t grffarch/qrmatrix:dev . Проверка: после изменения кода пройти сценарий docs/testing.md; npm run build должен проходить без ошибок. Структура: src/ — код (src/codes — контроллер и сервис), views/ — шаблоны .hbs, migrations/ — миграции Knex, docs/ — документация, backup/ — копии базы (не в репозитории).

Правила:

структуру базы меняют только новой миграцией в migrations/, старые миграции не правят;
теги опубликованных образов не перезаписывают;
папку backup и пароли в репозиторий не добавляют;
после изменения кода проходят сценарий docs/testing.md, при изменении поведения обновляют docs/testing.md и CHANGELOG.md;
работают в ветке feature/…, fix/… или docs/…, изменения вносят через Pull Request в main;
сообщения коммитов: feat: …, fix: …, docs: …, chore: …;
платформа образа linux/amd64.

Подробнее: docs/development.md.