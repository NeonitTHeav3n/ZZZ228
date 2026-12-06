document.addEventListener('DOMContentLoaded', async () => {
  const link = document.getElementById('authLink');
  if (!link) return;
  try {
    const r = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (!r.ok) return;
    const j = await r.json();
    if (!j.user) return;
    link.textContent = `${j.user.avatar || ''} ${j.user.nickname || j.user.email} · выйти`;
    link.href = '#';
    link.title = 'Нажми, чтобы выйти';
    link.addEventListener('click', async e => {
      e.preventDefault();
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
      location.reload();
    });
  } catch (e) { /* статика без API — оставляем ссылку «Войти» */ }
});
