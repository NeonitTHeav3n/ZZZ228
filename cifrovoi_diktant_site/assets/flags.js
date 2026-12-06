
(() => {
  const $ = id => document.getElementById(id);
  if (!$('flagsApp')) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let audioCtx = null;
  function tone(freq, t0, dur) {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      const s = audioCtx.currentTime + t0;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.16, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.connect(g).connect(audioCtx.destination); o.start(s); o.stop(s + dur + 0.05);
    } catch (e) { /* звук не обязателен */ }
  }
  const sndGood = () => { tone(880, 0, .15); tone(1318, .08, .22); };
  const sndSoft = () => tone(440, 0, .18);

  function confettiBurst(count) {
    if (reducedMotion) return;
    let canvas = $('confettiCanvas');
    if (!canvas) { canvas = document.createElement('canvas'); canvas.id = 'confettiCanvas'; document.body.appendChild(canvas); }
    canvas.width = innerWidth; canvas.height = innerHeight;
    const ctx = canvas.getContext('2d');
    const colors = ['#5ee7f5', '#76f0c2', '#ffd36e', '#ff8db2', '#6c8cff'];
    const parts = Array.from({ length: count }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * innerWidth * .5, y: innerHeight * .35,
      vx: (Math.random() - .5) * 11, vy: -Math.random() * 11 - 4,
      size: Math.random() * 7 + 4, color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI, vr: (Math.random() - .5) * .3
    }));
    const t0 = performance.now();
    (function frame(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      parts.forEach(p => {
        p.x += p.vx; p.y += p.vy; p.vy += .28; p.rot += p.vr;
        if (p.y < canvas.height + 30) alive = true;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, 1 - (now - t0) / 2600);
        ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * .62);
        ctx.restore();
      });
      if (alive && now - t0 < 2800) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    })(t0);
  }

  const H = (flag, why, inner) =>
    `<button type="button" class="hotspot" data-flag="${flag}" data-why="${why}">${inner}</button>`;

  const CASES = [
    {
      tag: 'Игровой чат', title: '«Приз» в игре',
      html: `<div class="mock-phone"><div class="mock-head">🎮 Игра · чат игроков</div>
        <div class="bubble">${H(0, 'Это обычное приветствие — само по себе оно безопасно. Опасность дальше.', 'Привет!')} У нас акция для игроков.</div>
        <div class="bubble">${H(1, 'Имя похоже на официальное, но это обычный аккаунт игрока. Настоящая игра не раздаёт призы через личные сообщения.', '🎁 Ты выиграл 10 000 монет!')} Забери награду по ссылке: ${H(1, 'Ссылка ведёт не в официальную игру, а на чужой сайт. Никогда не переходи по таким ссылкам.', 'game-priz-2026.xyz')}</div>
        <div class="bubble">${H(1, 'Срочность — главный приём мошенников: тебя торопят, чтобы ты не успел подумать.', 'Успей за 5 минут, потом акция сгорит!')}</div>
        <div class="bubble-time">${H(0, 'Время сообщения — обычная деталь, оно ни о чём не говорит.', '12:03')}</div></div>`
    },
    {
      tag: 'СМС', title: 'Код из СМС',
      html: `<div class="mock-phone"><div class="mock-head">📩 Сообщения · СМС</div>
        <div class="bubble">${H(0, 'Верно: настоящие сервисы так и пишут. Код никому нельзя сообщать — и это предупреждение правильное.', 'Ваш код: 4815. Никому не сообщайте этот код.')}</div>
        <div class="bubble warn">⚠️ Новое сообщение с незнакомого номера ${H(1, 'Настоящий банк пишет с официального имени отправителя, а не с случайного номера.', '+7 900 123-45-67')}:
        ${H(1, 'Просят назвать код из СМС. Это классическое мошенничество: код — это ключ от аккаунта.', '«Это служба безопасности. Срочно продиктуйте код из СМС!')} ${H(1, 'Угроза и спешка — чтобы ты испугался и не подумал.', 'Иначе карту заблокируют!»')}</div></div>`
    },
    {
      tag: 'Поддельный сайт', title: 'Сайт «выигрыша»',
      html: `<div class="mock-browser"><div class="addr-bar">🔒 ${H(1, 'Адрес сайта не совпадает с официальным. Буквы могут быть похожи, но сайт чужой.', 'game-bonus-win.xyz')}</div>
        <div class="mock-page"><div class="mock-h">${H(1, 'Невероятный приз просто так — приманка. Честные магазины не дарят дорогие телефоны случайным посетителям.', 'ВЫ ВЫИГРАЛИ IPHONE 17!!! 🎉')}</div>
        <p>${H(0, 'Обычный текст про доставку — он не опасен сам по себе. Проверять надо адрес сайта и просьбы.', 'Доставка по всей стране за 1 день')}</p>
        <div>${H(1, 'Пароль вводят только на настоящем сайте игры. На чужом сайте пароль уйдёт мошенникам.', '<span class="mock-btn">Введи пароль, чтобы забрать приз →</span>')}</div></div></div>`
    },
    {
      tag: 'Переписка', title: 'Новый «друг» в игре',
      html: `<div class="mock-phone"><div class="mock-head">💬 Игра · личные сообщения</div>
        <div class="bubble">${H(0, 'Обычное дружелюбное сообщение. Подозрительным оно станет, когда начнутся вопросы про личное.', 'Привет! Давай дружить, я тоже играю в эту игру 🙂')}</div>
        <div class="bubble">${H(1, 'Школа, адрес и район — личные данные. Незнакомцам их не сообщают.', 'А сколько тебе лет? В какой школе ты учишься?')}</div>
        <div class="bubble">${H(1, 'Просьба прислать фото дома или места, где ты бываешь, — опасный красный флаг.', 'Скинь фото, где ты живёшь, я тоже скину своё')}</div>
        <div class="bubble warn">${H(1, 'Секрет от взрослых — главный тревожный сигнал. О таком надо сразу рассказать взрослому.', 'Только родителям не рассказывай про меня, это наш секрет 🤫')}</div></div>`
    },
    {
      tag: 'Файл и загрузки', title: '«Бесплатная» программа',
      html: `<div class="mock-window"><div class="mock-titlebar">⬇️ Загрузка файла</div>
        <div class="mock-page"><p>Скачан файл: ${H(1, 'Программа с непонятного сайта с расширением .exe — это не официальный магазин приложений. Так прячут вирусы.', '<b>free_game_bonus.exe</b>')}</p>
        <p>${H(1, 'Просят отключить защиту перед запуском файла. Защиту никогда не отключают ради неизвестной программы.', 'Внимание: перед запуском отключи антивирус!')}</p>
        <p>${H(1, 'Настоящие программы не просят пароль от игры при установке. Это попытка украсть аккаунт.', 'Введи пароль от своей игры, чтобы продолжить')}</p>
        <p>${H(0, 'Кнопка отмены — обычная и безопасная деталь окна.', '<span class="mock-btn ghost">Отмена</span>')}</p></div></div>`
    },
    {
      tag: 'Фейковые новости', title: 'Сенсация в чате',
      html: `<div class="mock-phone"><div class="mock-head">💬 Школьный чат</div>
        <div class="bubble">${H(1, 'Громкий заголовок без подробностей — приём фейков, чтобы сообщение пересылали не думая.', '🚨 ВСЕ ШКОЛЫ ЗАКРЫВАЮТ ЗАВТРА!!!')}</div>
        <div class="bubble">${H(1, 'Нет источника: ни сайта школы, ни имени учителя. Новостям без источника верить нельзя.', 'Источник: переслали мне в другом чате')}</div>
        <div class="bubble">${H(1, 'Просьба «срочно переслать» — ещё один признак фейка. Проверяй новости на официальном сайте школы.', 'Перешли всем срочно, пока не удалили!!')}</div>
        <div class="bubble-time">${H(0, 'Дата и время есть у любого сообщения — это не признак правды.', 'Сегодня, 21:47')}</div></div>`
    }
  ];

  const totalFlags = CASES.reduce((n, c) => n + (c.html.match(/data-flag="1"/g) || []).length, 0);
  let idx = 0, foundTotal = 0, foundCase = 0, goalCase = 0;

  function renderCase() {
    const c = CASES[idx];
    foundCase = 0;
    goalCase = (c.html.match(/data-flag="1"/g) || []).length;
    $('flagsNum').textContent = `${idx + 1} / ${CASES.length}`;
    $('flagsTag').textContent = c.tag;
    $('flagsGoal').textContent = `Флагов: ${goalCase}`;
    $('flagsTitle').textContent = c.title;
    $('flagsFound').textContent = `${foundCase} / ${goalCase}`;
    $('flagsScore').textContent = `${foundTotal} / ${totalFlags}`;
    $('flagsProgress').style.width = (idx / CASES.length * 100) + '%';
    $('flagsStage').innerHTML = c.html;
    $('flagsWhy').innerHTML = '';
    $('flagsFeedback').classList.add('hidden');
    $('flagsNext').classList.add('hidden');
    $('flagsHint').textContent = 'Ищи: странные ссылки, срочность, просьбы пароля или секрета…';
    document.querySelectorAll('#flagsStage .hotspot').forEach(btn => {
      btn.addEventListener('click', () => onTap(btn));
    });
  }
  function onTap(btn) {
    if (btn.disabled) return;
    const why = btn.getAttribute('data-why');
    if (btn.getAttribute('data-flag') === '1') {
      btn.disabled = true;
      btn.classList.add('flagged');
      foundCase++; foundTotal++;
      sndGood();
      $('flagsFound').textContent = `${foundCase} / ${goalCase}`;
      $('flagsScore').textContent = `${foundTotal} / ${totalFlags}`;
      const item = document.createElement('div');
      item.className = 'why-item';
      item.textContent = '🚩 ' + why;
      $('flagsWhy').prepend(item);
      if (foundCase >= goalCase) {
        const fb = $('flagsFeedback');
        fb.className = 'feedback';
        const strong = document.createElement('strong');
        strong.textContent = '🎉 Все флаги найдены! Ты заметил ловушку.';
        fb.replaceChildren(strong); fb.classList.remove('hidden');
        $('flagsHint').textContent = 'Отлично! Жми дальше — там ещё ситуации.';
        $('flagsNext').textContent = idx === CASES.length - 1 ? 'Посмотреть результат →' : 'Следующая ситуация →';
        $('flagsNext').classList.remove('hidden');
        $('flagsProgress').style.width = ((idx + 1) / CASES.length * 100) + '%';
        confettiBurst(70);
      } else {
        $('flagsHint').textContent = `Верно! Осталось найти: ${goalCase - foundCase}.`;
      }
    } else {
      btn.disabled = true;
      btn.classList.add('decoy-checked');
      if (!reducedMotion) { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 450); }
      sndSoft();
      const fb = $('flagsFeedback');
      fb.className = 'feedback';
      const strong = document.createElement('strong');
      strong.textContent = 'Это место обычное — но ты прав, что проверил!';
      const p = document.createElement('div'); p.textContent = why;
      fb.replaceChildren(strong, p); fb.classList.remove('hidden');
    }
  }
  function finish() {
    $('flagsCard').classList.add('hidden');
    $('flagsResult').classList.remove('hidden');
    $('flagsProgress').style.width = '100%';
    const pct = Math.round(foundTotal / totalFlags * 100);
    $('flagsRing').style.setProperty('--score', pct + '%');
    $('flagsFinal').textContent = foundTotal;
    $('flagsFinal').nextElementSibling.textContent = `ИЗ ${totalFlags} ФЛАГОВ`;
    $('flagsResultTitle').textContent = foundTotal >= totalFlags - 2 ? 'Охотник за флагами! 🚩' : foundTotal >= totalFlags * 2 / 3 ? 'Внимательный глаз!' : foundTotal >= totalFlags / 2 ? 'Хороший старт!' : 'Тренировка продолжается!';
    $('flagsResultText').textContent = `Ты нашёл ${foundTotal} из ${totalFlags} красных флагов. Главное правило: спешка, секрет и просьба пароля или кода — стоп-сигналы. Нашёл что-то такое — сделай паузу и расскажи взрослому.`;
    tone(523, 0, .3); tone(659, .12, .3); tone(784, .24, .4);
    confettiBurst(150);
  }
  $('flagsNext').addEventListener('click', () => {
    if (idx < CASES.length - 1) { idx++; renderCase(); window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' }); }
    else finish();
  });
  $('flagsRestart').addEventListener('click', () => {
    idx = 0; foundTotal = 0;
    $('flagsResult').classList.add('hidden');
    $('flagsCard').classList.remove('hidden');
    renderCase();
  });
  renderCase();
})();
