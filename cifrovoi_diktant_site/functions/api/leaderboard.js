// GET /api/leaderboard — серверный рейтинг из D1 (если пуст, клиент откатывается на localStorage)
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!env.DB) return json({ error: 'База данных не подключена (нет binding DB)' }, 500);
  if (request.method !== 'GET') return json({ error: 'Метод не поддерживается' }, 405);
  const { results } = await env.DB.prepare(
    `SELECT COALESCE(u.nickname, u.email) AS name, u.avatar AS avatar, u.role AS role,
            a.score AS score, a.max_score AS maxScore, a.correct AS correct, a.total AS total,
            a.accuracy AS accuracy, a.best_streak AS bestStreak, a.created_at AS date
     FROM attempts a JOIN users u ON u.id = a.user_id
     ORDER BY a.score DESC, a.accuracy DESC, a.created_at DESC
     LIMIT 100`
  ).all();
  return json({ rows: results || [] });
}
