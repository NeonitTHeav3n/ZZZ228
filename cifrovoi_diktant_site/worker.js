import { onRequest as auth } from './functions/api/auth/[[path]].js';
import { onRequest as attempts } from './functions/api/attempts.js';
import { onRequest as leaderboard } from './functions/api/leaderboard.js';

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (path === '/api' || path.startsWith('/api/')) {
      let response;
      try {
        const context = { request, env, waitUntil: ctx.waitUntil.bind(ctx) };
        if (path.startsWith('/api/auth/')) response = await auth(context);
        else if (path === '/api/attempts') response = await attempts(context);
        else if (path === '/api/leaderboard') response = await leaderboard(context);
        else response = Response.json({ error: 'Маршрут не найден' }, { status: 404 });
      } catch (error) {
        console.error('API error', error);
        response = Response.json({ error: 'Ошибка сервера. Проверьте binding DB и таблицы D1.' }, { status: 500 });
      }
      const result = new Response(response.body, response);
      result.headers.set('Cache-Control', 'no-store');
      return result;
    }
    return env.ASSETS.fetch(request);
  }
};
