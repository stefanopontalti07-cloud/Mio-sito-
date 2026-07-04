// Reveal on scroll — puro enhance: senza JS il contenuto è già visibile.
const reveals = document.querySelectorAll('[data-reveal]');

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    }
  }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });

  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('in'));
}

// Menù mobile.
const siteHeader = document.querySelector('.top');
const burger = document.querySelector('.top__burger');
if (siteHeader && burger) {
  burger.addEventListener('click', () => {
    const open = siteHeader.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Chiudi il menu' : 'Apri il menu');
  });
  siteHeader.querySelectorAll('.top__nav a').forEach((a) => {
    a.addEventListener('click', () => {
      siteHeader.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    });
  });
}

// Anno corrente nel footer.
document.getElementById('year').textContent = new Date().getFullYear();
