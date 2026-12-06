
(() => {
  const $ = id => document.getElementById(id);
  if (!$('trainerApp')) return;
  const letters = ['А', 'Б', 'В', 'Г'];
  const STORAGE_KEY = 'cifrovoi_diktant_attempts_v1';
  let order = [], index = 0, score = 0, correct = 0, streak = 0, bestStreak = 0, locked = false, pauseTimer = null;
  let child = { surname: '', name: '' }, saved = false;
  let currentAnswers = [], mistakes = [], catStats = {};
  let soundOn = true, audioCtx = null;
  let total = window.SCENARIOS.length;
  const FULL_TOTAL = window.SCENARIOS.length;
  let retryMode = false;
  let selectedAvatar = '🛡️';
  let currentSpeech = '';
  const XP_KEY = 'cifrovoi_diktant_xp_v1';
  const RANKS = ['Новичок', 'Исследователь', 'Собиратель щита', 'Страж сети', 'Защитник сети', 'Цифровой супергерой', 'Легенда щита'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- helpers ---------- */
  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function getAttempts() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch (e) { return []; } }
  function saveAttempt() {
    if (saved) return;
    saved = true;
    if (child.name === 'Гость' || retryMode) return; // гость и повтор ошибок не пишем в рейтинг
    const attempts = getAttempts();
    attempts.push({
      id: (Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)),
      surname: child.surname, name: child.name, avatar: child.avatar || '🛡️',
      score, maxScore: total * 10, correct, total,
      accuracy: Math.round(correct / total * 100), bestStreak,
      date: new Date().toISOString()
    });
    localStorage.setItem(STORAGE_KEY, JSON.stringify(attempts));
    // серверное сохранение (если выполнен вход; гости/повтор сюда не доходят из-за guard выше)
    try {
      fetch('/api/attempts', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ score, correct, total, bestStreak })
      }).catch(() => {});
    } catch (e) {}
  }
  function tierOf(s) { return s >= 180 ? 'S' : s >= 150 ? 'A' : s >= 100 ? 'B' : 'C'; }
  function getXP() { try { return Number(localStorage.getItem(XP_KEY) || 0) || 0; } catch (e) { return 0; } }
  function addXP(n) { try { localStorage.setItem(XP_KEY, String(getXP() + n)); } catch (e) {} }
  function xpInfo(xp) { const level = Math.floor(xp / 100) + 1; return { level, rank: RANKS[Math.min(level - 1, RANKS.length - 1)], into: xp % 100 }; }
  function renderXP() {
    const box = $('xpBox'); if (!box) return;
    const xp = getXP(); const info = xpInfo(xp);
    box.innerHTML = '⭐ Твой уровень: <b></b> · звание «<b></b>» · опыта: <b></b> / 100 до следующего уровня';
    const bs = box.querySelectorAll('b');
    bs[0].textContent = info.level; bs[1].textContent = info.rank; bs[2].textContent = info.into;
  }

  /* ---------- sound (WebAudio, без файлов) ---------- */
  function tone(freq, t0, dur, type) {
    if (!soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      const start = audioCtx.currentTime + t0;
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      o.connect(g).connect(audioCtx.destination);
      o.start(start); o.stop(start + dur + 0.05);
    } catch (e) { /* звук — не обязателен */ }
  }
  const playCorrect = () => { tone(659, 0, .15); tone(880, .09, .18); tone(1318, .18, .28); };
  const playWrong = () => { tone(220, 0, .2, 'triangle'); tone(185, .12, .3, 'triangle'); };
  const playFinish = () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * .12, .35)); };

  /* ---------- confetti (canvas, без библиотек) ---------- */
  function confettiBurst(count) {
    if (reducedMotion) return;
    let canvas = $('confettiCanvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'confettiCanvas';
      document.body.appendChild(canvas);
    }
    canvas.width = innerWidth; canvas.height = innerHeight;
    const ctx = canvas.getContext('2d');
    const colors = ['#5ee7f5', '#76f0c2', '#ffd36e', '#ff8db2', '#6c8cff'];
    const parts = Array.from({ length: count }, () => ({
      x: innerWidth / 2 + (Math.random() - .5) * innerWidth * .5,
      y: innerHeight * .35,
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

  /* ---------- mascot / щит ---------- */
  function setMascot(emoji, text) {
    const e = $('mascotEmoji'), t = $('mascotText');
    if (e) e.textContent = emoji;
    if (t) t.textContent = text;
  }
  function setShield(pct) { const b = $('shieldBar'); if (b) b.style.width = pct + '%'; }
  function floatScore() {
    const wrap = $('scoreStat'); if (!wrap || reducedMotion) return;
    const el = document.createElement('span');
    el.className = 'float-score'; el.textContent = '+10';
    wrap.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }
  function showToast(text) {
    const t = $('streakToast'); if (!t) return;
    t.textContent = text; t.classList.add('show');
    clearTimeout(t._hide);
    t._hide = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ---------- game flow ---------- */
  function render() {
    clearInterval(pauseTimer); locked = false;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    $('result').classList.add('hidden'); $('gameCard').classList.remove('hidden');
    $('currentNum').textContent = `${index + 1} / ${total}`;
    $('score').textContent = score; $('streak').textContent = streak;
    $('progressBar').style.width = `${index / total * 100}%`;
    setShield(Math.round(index / total * 100));
    const s = window.SCENARIOS[order[index]];
    // ГЛАВНЫЙ ФИКС: перемешиваем варианты ответов (раньше правильный всегда был Б или В)
    currentAnswers = shuffled(s.answers.map((text, i) => ({ text, ok: i === s.correct })));
    currentSpeech = `${s.title}. ${s.story} ${s.question}`;
    const sb0 = $('speakBtn'); if (sb0) sb0.textContent = '🔊 Слушать ситуацию';
    const ma = $('mascotAvatar'); if (ma) ma.textContent = child.avatar || selectedAvatar;
    $('category').textContent = s.category; $('tag').textContent = s.tag; $('scenarioTitle').textContent = s.title;
    $('story').textContent = s.story; $('question').textContent = s.question;
    $('answers').innerHTML = ''; $('answers').classList.add('hidden'); $('feedback').classList.add('hidden');
    $('nextBtn').classList.add('hidden'); $('pauseBox').classList.remove('hidden');
    $('hintText').textContent = 'Выбери самый безопасный вариант. Подсказка: клавиши 1–4 тоже работают ⌨️';
    setMascot('🤔', 'Сначала пауза! Прочитай ситуацию и подумай…');
    let seconds = 3;
    const cd = $('countdown');
    cd.textContent = seconds; cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop');
    $('pauseText').textContent = 'Пауза перед ответом — внимательно прочитай ситуацию';
    pauseTimer = setInterval(() => {
      seconds--; cd.textContent = seconds;
      cd.classList.remove('pop'); void cd.offsetWidth; cd.classList.add('pop');
      if (seconds <= 0) {
        clearInterval(pauseTimer);
        $('pauseBox').classList.add('hidden');
        setMascot('😲', 'Пауза окончена! Что выберешь?');
        showAnswers(s);
      }
    }, 1000);
  }
  function showAnswers(s) {
    const box = $('answers'); box.innerHTML = '';
    currentAnswers.forEach((answer, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'answer';
      const letter = document.createElement('span'); letter.className = 'letter'; letter.textContent = letters[i];
      const txt = document.createElement('span'); txt.textContent = answer.text;
      b.append(letter, txt); b.addEventListener('click', () => choose(i, s)); box.appendChild(b);
    });
    box.classList.remove('hidden');
  }
  function choose(choice, s) {
    if (locked) return; locked = true;
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    const ok = currentAnswers[choice].ok;
    const buttons = [...$('answers').querySelectorAll('button')];
    buttons.forEach((b, i) => { b.disabled = true; if (currentAnswers[i].ok) b.classList.add('correct'); if (i === choice && !currentAnswers[i].ok) b.classList.add('wrong'); });
    if (!catStats[s.category]) catStats[s.category] = { ok: 0, total: 0 };
    catStats[s.category].total++;
    if (ok) {
      correct++; streak++; bestStreak = Math.max(bestStreak, streak); score += 10;
      catStats[s.category].ok++;
      playCorrect(); floatScore(); confettiBurst(28);
      setMascot('😄', streak >= 5 ? `Серия ${streak}! Ты как цифровой щит!` : 'Верно! Так держать!');
      if (streak === 3 || streak === 5 || streak === 10) { showToast(`🔥 Серия ${streak}! Продолжай!`); confettiBurst(60); }
    } else {
      streak = 0; playWrong();
      mistakes.push({ idx: order[index], title: s.title, category: s.category, explain: s.explain, your: currentAnswers[choice].text, right: currentAnswers.find(a => a.ok).text });
      setMascot('💪', 'Ошибка — это тренировка! Разберём правило ниже.');
    }
    $('score').textContent = score; $('streak').textContent = streak;
    const fb = $('feedback'); fb.className = 'feedback' + (ok ? '' : ' bad');
    const title = document.createElement('strong'); title.textContent = ok ? '✓ Отлично! +10 баллов' : '↗ Есть над чем подумать';
    const p = document.createElement('div'); p.textContent = s.explain; fb.replaceChildren(title, p); fb.classList.remove('hidden');
    $('hintText').textContent = ok ? '+10 баллов за верное решение. Продолжай!' : 'Ошибка — это тоже опыт. Главное запомнить правило.';
    $('nextBtn').textContent = index === total - 1 ? 'Посмотреть результат →' : 'Следующая ситуация →';
    $('nextBtn').classList.remove('hidden');
    $('progressBar').style.width = `${(index + 1) / total * 100}%`;
    setShield(Math.round((index + 1) / total * 100));
  }
  function buildBreakdown() {
    const box = $('catBreakdown'); if (!box) return;
    box.innerHTML = '';
    Object.keys(catStats).sort().forEach(cat => {
      const st = catStats[cat];
      const row = document.createElement('div'); row.className = 'cat-row';
      const label = document.createElement('div'); label.className = 'cat-label';
      label.innerHTML = `<span>${cat}</span><b>${st.ok} / ${st.total}</b>`;
      const bar = document.createElement('div'); bar.className = 'cat-bar';
      const fill = document.createElement('div'); fill.className = 'cat-fill' + (st.ok === st.total ? ' full' : st.ok === 0 ? ' zero' : '');
      fill.style.width = (st.total ? st.ok / st.total * 100 : 0) + '%';
      bar.appendChild(fill); row.append(label, bar); box.appendChild(row);
    });
  }
  function buildMistakes() {
    const box = $('mistakeList'); if (!box) return;
    box.innerHTML = '';
    const head = document.createElement('h3');
    if (!mistakes.length) { head.textContent = '🎉 Разбор ошибок: ошибок нет!'; box.appendChild(head); return; }
    head.textContent = `🔍 Разбор ошибок (${mistakes.length}) — повтори эти правила`;
    box.appendChild(head);
    mistakes.forEach(m => {
      const item = document.createElement('div'); item.className = 'mistake-item';
      const t = document.createElement('b'); t.textContent = `${m.category}: ${m.title}`;
      const y = document.createElement('p'); y.innerHTML = `Твой ответ: <s></s><br>Правильно: <b></b>`;
      y.querySelector('s').textContent = m.your; y.querySelector('b').textContent = m.right;
      const e = document.createElement('p'); e.className = 'muted'; e.textContent = m.explain;
      item.append(t, y, e); box.appendChild(item);
    });
  }
  function buildCertificate() {
    const nameEl = $('certName'), scoreEl = $('certScore'), tierEl = $('certTier'), dateEl = $('certDate');
    if (!nameEl) return;
    nameEl.textContent = (child.avatar || '🛡️') + ' ' + (child.name === 'Гость' ? 'Юный защитник сети' : `${child.name} ${child.surname}`);
    scoreEl.textContent = `${score} / ${total * 10}`;
    tierEl.textContent = `Уровень ${tierOf(score)} · верно ${correct} из ${total}`;
    dateEl.textContent = new Date().toLocaleString('ru-RU', { day: '2-digit', month: 'long', year: 'numeric' });
  }
  function finish() {
    saveAttempt();
    if (!retryMode) { addXP(score); renderXP(); }
    $('gameCard').classList.add('hidden'); $('result').classList.remove('hidden');
    $('finalScore').textContent = score; $('scoreRing').style.setProperty('--score', `${score / 200 * 100}%`);
    $('correctCount').textContent = `${correct} / ${total}`; $('accuracy').textContent = `${Math.round(correct / total * 100)}%`; $('bestStreak').textContent = bestStreak;
    const pctScore = total ? correct / total * 100 : 0;
    $('resultTitle').textContent = pctScore >= 90 ? 'Цифровой супергерой!' : pctScore >= 70 ? 'Классный результат!' : pctScore >= 50 ? 'Хорошее начало!' : 'Тренировка продолжается!';
    const guestNote = retryMode ? ' Это была повторная тренировка ошибок — в рейтинг она не записывается.' : child.name === 'Гость' ? ' Это гостевая игра — результат не сохранён в рейтинг. Хочешь в таблицу? Пройди с именем и согласием взрослого.' : ' Результат сохранён в рейтинг на этом устройстве.';
    $('resultText').textContent = `${child.name}${child.surname ? ' ' + child.surname : ''}, ты набрал ${score} из 200 баллов.${guestNote} ` + (pctScore >= 90 ? 'Ты отлично замечаешь опасные ситуации. Продолжай применять правило паузы в реальной жизни.' : pctScore >= 70 ? 'Ты уже умеешь распознавать многие ловушки. Повтори объяснения и закрепи навыки.' : 'Теперь ты знаешь, на что обращать внимание. Попробуй ещё раз и потренируй безопасные решения.');
    const ach = $('achievement'); ach.innerHTML = '';
    const badges = []; if (correct === total) badges.push('🏆 Безошибочная миссия'); if (bestStreak >= 5) badges.push('🔥 Серия из пяти'); if (pctScore >= 70) badges.push('🛡️ Защитник сети');
    if (correct >= 10) badges.push('⏸️ Мастер паузы');
    if (!badges.length) badges.push('🌱 Первый шаг к цифровой безопасности');
    badges.forEach(t => { const span = document.createElement('span'); span.className = 'achievement'; span.textContent = t; ach.appendChild(span); });
    $('progressBar').style.width = '100%';
    setShield(100); setMascot('🏆', correct >= 14 ? 'Миссия выполнена на отлично!' : 'Хорошая тренировка! Попробуй ещё раз!');
    const retryBtn = $('retryBtn');
    if (retryBtn) { retryBtn.classList.toggle('hidden', !mistakes.length); retryBtn.textContent = `🔁 Повторить только ошибки (${mistakes.length})`; }
    buildBreakdown(); buildMistakes(); buildCertificate();
    playFinish();
    if (pctScore >= 70) confettiBurst(160);
  }

  /* ---------- events ---------- */
  function beginGame() {
    $('startScreen').classList.add('hidden'); $('activeGame').classList.remove('hidden');
    start();
  }
  $('childForm').addEventListener('submit', e => {
    e.preventDefault();
    const surname = $('childSurname').value.trim().replace(/\s+/g, ' ');
    const name = $('childName').value.trim().replace(/\s+/g, ' ');
    if (!surname || !name || !$('adultConfirm').checked) return;
    child = { surname, name, avatar: selectedAvatar };
    beginGame();
  });
  const guestBtn = $('guestBtn');
  if (guestBtn) guestBtn.addEventListener('click', () => { child = { surname: '', name: 'Гость', avatar: selectedAvatar }; beginGame(); });
  // если выполнен вход — подхватываем аккаунт и пропускаем форму имени
  fetch('/api/auth/me', { credentials: 'same-origin' })
    .then(r => r.ok ? r.json() : null)
    .then(j => {
      if (!j || !j.user) return;
      const block = $('loggedBlock'), form = $('childForm');
      if (block) {
        block.classList.remove('hidden');
        const lt = $('loggedText');
        if (lt) lt.textContent = `Вы вошли как ${j.user.avatar || '🛡️'} ${j.user.nickname || j.user.email} (${j.user.role === 'kid' ? 'ребёнок' : 'взрослый'}). Результат сохранится в серверный рейтинг.`;
      }
      if (form) form.style.display = 'none';
      const btn = $('loggedStartBtn');
      if (btn) btn.addEventListener('click', () => {
        child = { surname: '', name: j.user.nickname || j.user.email, avatar: j.user.avatar || '🛡️' };
        beginGame();
      });
    }).catch(() => {});
  const picker = $('avatarPicker');
  if (picker) picker.addEventListener('click', e => {
    const b = e.target.closest('.avatar-opt'); if (!b) return;
    picker.querySelectorAll('.avatar-opt').forEach(x => x.classList.toggle('selected', x === b));
    selectedAvatar = b.dataset.emoji;
  });
  const speakBtn = $('speakBtn');
  if (speakBtn) speakBtn.addEventListener('click', () => {
    if (!('speechSynthesis' in window)) { $('hintText').textContent = 'Озвучка не поддерживается в этом браузере.'; return; }
    if (speechSynthesis.speaking) { speechSynthesis.cancel(); speakBtn.textContent = '🔊 Слушать ситуацию'; return; }
    const u = new SpeechSynthesisUtterance(currentSpeech);
    u.lang = 'ru-RU'; u.rate = 1.05;
    u.onend = () => { speakBtn.textContent = '🔊 Слушать ситуацию'; };
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
    speakBtn.textContent = '⏹️ Стоп';
  });
  const soundBtn = $('soundToggle');
  if (soundBtn) soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.textContent = soundOn ? '🔊 Звук вкл' : '🔇 Звук выкл';
    soundBtn.setAttribute('aria-pressed', String(soundOn));
    if (soundOn) playCorrect();
  });
  $('nextBtn').addEventListener('click', () => { if (!locked) return; if (index < total - 1) { index++; render(); } else finish(); });
  $('restartBtn').addEventListener('click', () => {
    $('result').classList.add('hidden'); $('activeGame').classList.add('hidden'); $('startScreen').classList.remove('hidden');
    $('childSurname').value = child.surname; $('childName').value = child.name; $('adultConfirm').checked = false;
  });
  const printBtn = $('printCertBtn');
  if (printBtn) printBtn.addEventListener('click', () => {
    const cert = $('certificate'); if (!cert) return;
    const root = document.createElement('div'); root.id = 'printRoot'; root.appendChild(cert.cloneNode(true));
    document.body.appendChild(root);
    const cleanup = () => root.remove();
    addEventListener('afterprint', cleanup, { once: true });
    setTimeout(() => { window.print(); setTimeout(cleanup, 500); }, 50);
  });
  document.addEventListener('keydown', e => {
    const answersBox = $('answers');
    if (answersBox && !answersBox.classList.contains('hidden') && !locked) {
      const map = { '1': 0, '2': 1, '3': 2, '4': 3, 'а': 0, 'б': 1, 'в': 2, 'г': 3 };
      const i = map[e.key.toLowerCase()];
      if (i !== undefined) { const btn = answersBox.querySelectorAll('button')[i]; if (btn) btn.click(); }
    } else if (e.key === 'Enter' && locked && !$('nextBtn').classList.contains('hidden')) {
      $('nextBtn').click();
    }
  });
  const retryBtnEl = $('retryBtn');
  if (retryBtnEl) retryBtnEl.addEventListener('click', startRetry);
  renderXP();
  function startRetry() {
    if (!mistakes.length) return;
    const idxs = mistakes.map(m => m.idx).filter(i => i !== undefined);
    if (!idxs.length) return;
    retryMode = true;
    total = idxs.length;
    saved = false;
    mistakes = []; catStats = {};
    order = shuffled(idxs);
    index = 0; score = 0; correct = 0; streak = 0; bestStreak = 0;
    render();
  }
  function start() {
    clearInterval(pauseTimer); saved = false;
    retryMode = false; total = FULL_TOTAL;
    mistakes = []; catStats = {};
    order = shuffled(Array.from({ length: total }, (_, i) => i));
    index = 0; score = 0; correct = 0; streak = 0; bestStreak = 0;
    render();
  }
})();
