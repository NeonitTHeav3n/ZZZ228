// POST /api/attempts — сохранить прохождение (требуется сессия: ребёнок или взрослый)
const enc = new TextEncoder();
function hex(bytes) { return [...bytes].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function sha256Hex(str) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(str));
  return hex(new Uint8Array(digest));
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
}
async function getUser(request, env) {
  const cookie = request.headers.get('Cookie') || '';
  const m = cookie.match(/(?:^|;\s*)session=([^;]+)/);
  if (!m || !env.DB) return null;
  const hash = await sha256Hex(m[1]);
  const row = await env.DB.prepare(
    'SELECT u.id, u.role, u.nickname, u.email, u.avatar FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?'
  ).bind(hash).first();
  return row || null;
}
function intInRange(value, min, max) {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!env.DB) return json({ error: 'База данных не подключена (нет binding DB)' }, 500);
  if (request.method !== 'POST') return json({ error: 'Метод не поддерживается' }, 405);
  const user = await getUser(request, env);
  if (!user) return json({ error: 'Требуется вход' }, 401);
  const body = await request.json().catch(() => ({}));
  const total = intInRange(body.total, 1, 1000);
  const correct = intInRange(body.correct, 0, 1000);
  const bestStreak = intInRange(body.bestStreak ?? 0, 0, 1000);
  if (total === null || correct === null || bestStreak === null || correct > total) {
    return json({ error: 'Некорректные данные результата' }, 400);
  }
  const score = intInRange(body.score, 0, total * 10) ?? correct * 10;
  const accuracy = Math.round(correct / total * 100);
  const res = await env.DB.prepare(
    'INSERT INTO attempts (user_id, score, max_score, correct, total, accuracy, best_streak) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).bind(user.id, score, total * 10, correct, total, accuracy, bestStreak).run();
  return json({ ok: true, id: res.meta && res.meta.last_row_id ? res.meta.last_row_id : null });
}
