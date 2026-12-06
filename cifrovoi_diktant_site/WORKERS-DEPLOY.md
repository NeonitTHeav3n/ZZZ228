# Развёртывание на текущем Workers

Проект: cifrovo9idiktant9site. D1: cifrovoi-diktant, binding DB.
SQL уже применён пользователем. Повторно создавать базу не нужно.

Cloudflare → проект → Settings → Build configuration:
- Root directory: cifrovoi_diktant_site
- Build command: npm run build
- Deploy command: npx wrangler deploy

Если есть отдельное поле deploy command для non-production branches:
npx wrangler versions upload

После push в main проверить успешный deployment и адрес /api/auth/me:
ожидается {"user":null} без активной сессии.
Далее /auth → вход ребёнка с вымышленным ником → тренажёр → рейтинг.
После прохождения в D1 таблице attempts должна появиться запись.

worker.js маршрутизирует API в существующие обработчики functions/.
Остальные запросы идут в ASSETS. build.mjs собирает в public только HTML
и assets; SQL, исходники API и конфигурация туда не попадают.
public генерируется заново при каждой сборке.

Проверено локально: 16 тестов обработчиков, 4 проверки Worker-маршрутизации,
wrangler deploy --dry-run (без публикации в аккаунт).

Примечание: старые инструкции про Pages в README устарели для этого проекта.
Демо-ограничение: вход ребёнка только по нику, без защиты от входа чужим ником.
