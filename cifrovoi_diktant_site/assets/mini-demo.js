
(() => {
  const box = document.getElementById('miniDemo');
  if (!box || !window.SCENARIOS) return;
  const storyEl = document.getElementById('miniStory');
  const qEl = document.getElementById('miniQuestion');
  const pauseEl = document.getElementById('miniPause');
  const ansEl = document.getElementById('miniAnswers');
  const fbEl = document.getElementById('miniFeedback');
  const nextBtn = document.getElementById('miniNext');
  const letters = ['А', 'Б', 'В', 'Г'];
  let lastIdx = -1, timer = null, locked = false;

  function shuffled(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function render(randomize) {
    clearInterval(timer); locked = false;
    let idx = 12; // «СМС с кодом» — узнаваемый старт
    if (randomize) { do { idx = Math.floor(Math.random() * window.SCENARIOS.length); } while (idx === lastIdx); }
    lastIdx = idx;
    const s = window.SCENARIOS[idx];
    const answers = shuffled(s.answers.map((text, i) => ({ text, ok: i === s.correct })));
    storyEl.textContent = s.story;
    qEl.textContent = s.question;
    ansEl.innerHTML = ''; ansEl.classList.add('hidden');
    fbEl.classList.add('hidden'); nextBtn.classList.add('hidden');
    pauseEl.classList.remove('hidden');
    let sec = 3;
    pauseEl.querySelector('.countdown').textContent = sec;
    timer = setInterval(() => {
      sec--;
      pauseEl.querySelector('.countdown').textContent = sec;
      if (sec <= 0) {
        clearInterval(timer);
        pauseEl.classList.add('hidden');
        answers.forEach((a, i) => {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'answer';
          b.innerHTML = '<span class="letter"></span><span></span>';
          b.querySelector('.letter').textContent = letters[i];
          b.querySelectorAll('span')[1].textContent = a.text;
          b.addEventListener('click', () => {
            if (locked) return; locked = true;
            [...ansEl.querySelectorAll('button')].forEach((btn, j) => {
              btn.disabled = true;
              if (answers[j].ok) btn.classList.add('correct');
              if (j === i && !answers[j].ok) btn.classList.add('wrong');
            });
            fbEl.className = 'feedback' + (a.ok ? '' : ' bad');
            const strong = document.createElement('strong');
            strong.textContent = a.ok ? '✓ Верно! Ты заметил ловушку' : '↗ Мимо. Вот правильное правило:';
            const p = document.createElement('div'); p.textContent = s.explain;
            fbEl.replaceChildren(strong, p); fbEl.classList.remove('hidden');
            nextBtn.classList.remove('hidden');
          });
          ansEl.appendChild(b);
        });
        ansEl.classList.remove('hidden');
      }
    }, 1000);
  }
  nextBtn.addEventListener('click', () => render(true));
  render(false);
})();
