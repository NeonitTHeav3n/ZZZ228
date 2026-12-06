// Авторизация (демо): ребёнок — только ник, взрослый — email + пароль.
// Маршруты: POST /api/auth/kid | /api/auth/adult/register | /api/auth/adult/login
//           GET  /api/auth/me    | POST /api/auth/logout
const enc = new TextEncoder();

function hex(bytes) {
  return [...bytes].map(b => b.toString(16).padStart(2, '0')).join('');
}
async function sha256Hex(str) {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(str));
  return hex(new Uint8Array(digest));
}
async function hashPassword(password, saltBytes) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' }, key, 256);
  return hex(new Uint8Array(bits));
}
function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status, headers: { 'Content-Type': 'application/json', ...headers }
  });
}
function cookieToken(request) {
  const cookie = request.headers.get('Cookie') || '';
  const m = cookie.match(/(?:^|;\s*)session=([^;]+)/);
  return m ? m[1] : null;
}
async function getUser(request, env) {
  const token = cookieToken(request);
  if (!token || !env.DB) return null;
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare(
    'SELECT u.id, u.role, u.nickname, u.email, u.avatar FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?'
  ).bind(hash).first();
  return row || null;
}
async function createSession(env, userId) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const hash = await sha256Hex(token);
  const expires = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  await env.DB.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(hash, userId, expires).run();
  return `session=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${30 * 24 * 3600}`;
}
function publicUser(row) {
  return row ? { id: row.id, role: row.role, nickname: row.nickname, email: row.email, avatar: row.avatar || '🛡️' } : null;
}
const SELECT_USER = 'SELECT id, role, nickname, email, avatar FROM users';

export async function onRequest(context) {
  const { request, env } = context;
  if (!env.DB) return json({ error: 'База данных не подключена (нет binding DB)' }, 500);
  const url = new URL(request.url);
  const action = url.pathname.split('/').filter(Boolean).slice(2).join('/');
  try {
    if (request.method === 'GET' && action === 'me') {
      return json({ user: publicUser(await getUser(request, env)) });
    }
    if (request.method === 'POST' && action === 'logout') {
      const token = cookieToken(request);
      if (token) {
        const hash = await sha256Hex(token);
        await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(hash).run();
      }
      return json({ ok: true }, 200, { 'Set-Cookie': 'session=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' });
    }
    if (request.method === 'POST' && action === 'kid') {
      const body = await request.json().catch(() => ({}));
      const nickname = String(body.nickname || '').trim().toLowerCase();
      const avatar = String(body.avatar || '🛡️').slice(0, 8);
      if (!/^[\p{L}\p{N}_-]{2,24}$/u.test(nickname)) {
        return json({ error: 'Ник: 2–24 символа (буквы, цифры, _ и -)' }, 400);
      }
      let user = await env.DB.prepare(SELECT_USER + ' WHERE lower(nickname) = ?').bind(nickname).first();
      if (!user) {
        await env.DB.prepare('INSERT INTO users (role, nickname, avatar) VALUES (?, ?, ?)')
          .bind('kid', nickname, avatar).run();
        user = await env.DB.prepare(SELECT_USER + ' WHERE lower(nickname) = ?').bind(nickname).first();
      }
      return json({ user: publicUser(user) }, 200, { 'Set-Cookie': await createSession(env, user.id) });
    }
    if (request.method === 'POST' && (action === 'adult/register' || action === 'adult/login')) {
      const body = await request.json().catch(() => ({}));
      const email = String(body.email || '').trim().toLowerCase();
      const password = String(body.password || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'Некорректный email' }, 400);
      if (action === 'adult/register') {
        if (password.length < 8) return json({ error: 'Пароль: минимум 8 символов' }, 400);
        const exists = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
        if (exists) return json({ error: 'Такой email уже зарегистрирован' }, 409);
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const hash = await hashPassword(password, salt);
        await env.DB.prepare('INSERT INTO users (role, email, password_hash, password_salt) VALUES (?, ?, ?, ?)')
          .bind('adult', email, hash, hex(salt)).run();
        const user = await env.DB.prepare(SELECT_USER + ' WHERE email = ?').bind(email).first();
        return json({ user: publicUser(user) }, 200, { 'Set-Cookie': await createSession(env, user.id) });
      }
      const user = await env.DB.prepare(
        'SELECT id, role, nickname, email, avatar, password_hash, password_salt FROM users WHERE email = ?'
      ).bind(email).first();
      if (!user || !user.password_hash || !user.password_salt) return json({ error: 'Неверный email или пароль' }, 401);
      const saltBytes = Uint8Array.from(user.password_salt.match(/../g).map(h => parseInt(h, 16)));
      const hash = await hashPassword(password, saltBytes);
      if (hash !== user.password_hash) return json({ error: 'Неверный email или пароль' }, 401);
      return json({ user: publicUser(user) }, 200, { 'Set-Cookie': await createSession(env, user.id) });
    }
    return json({ error: 'Не найден маршрут' }, 404);
  } catch (e) {
    return json({ error: 'Ошибка сервера', detail: String((e && e.message) || e) }, 500);
  }
}
