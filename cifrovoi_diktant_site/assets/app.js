
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('menuBtn'), nav = document.getElementById('navLinks');
  if (btn && nav) btn.addEventListener('click', () => nav.classList.toggle('open'));

  // Плавное появление блоков при скролле (не трогаем игровую карточку тренажёра)
  const targets = document.querySelectorAll('.card:not(.start-card), .step, .banner, .listitem, .faq details, .mini-card');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('visible'); io.unobserve(en.target); } });
    }, { threshold: 0.12 });
    targets.forEach(el => { el.classList.add('reveal'); io.observe(el); });
  }
});
