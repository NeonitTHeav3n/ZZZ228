(() => {
  const $ = id => document.getElementById(id);
  if (!$('kidForm')) return;
  let kidAvatar = '🛡️';
  let adultMode = 'register';

  function showMsg(text, ok) {
    const box = $('authMsg'); if (!box) return;
    box.className = 'feedback' + (ok ? '' : ' bad');
    const strong = document.createElement('strong');
    strong.textContent = ok ? 'Готово!' : 'Не получилось';
    const p = document.createElement('div'); p.textContent = text;
    box.replaceChildren(strong, p); box.classList.remove('hidden');
  }
  async function postJson(url, data) {
    const r = await fetch(url, {
      method: 'POST', credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || ('Ошибка сервера (' + r.status + ')'));
    return j;
  }
  function describe(user) {
    return `${user.avatar || '🛡️'} ${user.nickname || user.email} (${user.role === 'kid' ? 'ребёнок' : 'взрослый'})`;
  }
  async function loadMe() {
    const text = $('authStateText'), actions = $('authStateActions');
    try {
      const r = await fetch('/api/auth/me', { credentials: 'same-origin' });
      if (!r.ok) throw new Error('unavailable');
      const j = await r.json();
      if (j.user) {
        text.textContent = 'Вы вошли как ' + describe(j.user) + '. Тренажёр подхватит аккаунт автоматически.';
        actions.innerHTML = '';
        const a = document.createElement('a');
        a.className = 'btn primary'; a.href = 'trainer.html'; a.textContent = 'К тренажёру →';
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'btn secondary'; b.textContent = 'Выйти';
        b.addEventListener('click', async () => {
          await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => {});
          loadMe();
        });
        actions.append(a, b);
      } else {
        text.textContent = 'Сейчас никто не вошёл. Заполни форму ниже.';
        actions.innerHTML = '';
      }
    } catch (e) {
      text.textContent = 'Сервер авторизации недоступен (нужен деплой на Cloudflare с D1). Формы ниже — демо-интерфейс.';
      actions.innerHTML = '';
    }
  }

  const picker = $('kidAvatarPicker');
  if (picker) picker.addEventListener('click', e => {
    const b = e.target.closest('.avatar-opt'); if (!b) return;
    picker.querySelectorAll('.avatar-opt').forEach(x => x.classList.toggle('selected', x === b));
    kidAvatar = b.dataset.emoji;
  });

  $('kidForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const j = await postJson('/api/auth/kid', { nickname: $('kidNickname').value, avatar: kidAvatar });
      showMsg('Вход выполнен: ' + describe(j.user), true);
      loadMe();
    } catch (err) { showMsg(err.message, false); }
  });

  function setAdultMode(mode) {
    adultMode = mode;
    $('adultModeLogin').className = 'btn ' + (mode === 'login' ? 'primary' : 'secondary');
    $('adultModeRegister').className = 'btn ' + (mode === 'register' ? 'primary' : 'secondary');
    $('adultSubmit').textContent = mode === 'register' ? 'Зарегистрироваться →' : 'Войти →';
    $('adultPassword').autocomplete = mode === 'register' ? 'new-password' : 'current-password';
  }
  $('adultModeLogin').addEventListener('click', () => setAdultMode('login'));
  $('adultModeRegister').addEventListener('click', () => setAdultMode('register'));

  $('adultForm').addEventListener('submit', async e => {
    e.preventDefault();
    try {
      const j = await postJson('/api/auth/adult/' + adultMode, {
        email: $('adultEmail').value, password: $('adultPassword').value
      });
      showMsg('Вход выполнен: ' + describe(j.user), true);
      loadMe();
    } catch (err) { showMsg(err.message, false); }
  });

  setAdultMode('register');
  loadMe();
})();
