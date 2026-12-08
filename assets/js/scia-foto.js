/* Scia di foto: vedi scia-foto.css. Montaggio:
     <div class="scia" data-scia="a.webp, b.webp, c.webp">
       ...titolo...
       <p data-scia-invito="mouse" hidden>Muovi il mouse qui sopra</p>
       <p data-scia-invito="tocco" hidden>Tocca per rivederla</p>
     </div>
     <script src="scia-foto.js" defer></script>
   Facoltativi: data-scia-telefono="..." (foto piu' leggere per gli schermi fino a 700 px),
   data-scia-misura="200" (lato medio di una foto in px; sul telefono 0,6 volte).
   Le foto si scaricano solo quando il riquadro e' a 600 px dallo schermo. Gli inviti restano
   nascosti se lo script non parte. Con prefers-reduced-motion niente scia: cinque foto ferme a
   ventaglio. window.Scia.giro(box) rifa' il giro automatico (serve alla demo).
   A ogni foto nuova il riquadro manda l'evento 'scia:foto' (detail.src): lo usa il nome a
   strati (../nome-strati) per scrivere di che sito e' la foto.

   Le foto stanno in uno strato sotto i testi del riquadro: il titolo resta leggibile.
   Numeri dai fotogrammi del reel: una foto ogni ~27% del suo lato (si sovrappongono), 5 grandi
   in testa, la coda arriva a ~5% della misura e sparisce in ~1,7 s. */
(function () {
  const RESTANO = 5;          // foto grandi che restano ferme quando il puntatore si ferma
  const DURATA = 1700;        // ms per rimpicciolirsi e sparire, da quando vengono spinte via
  const MASSIMO = 80;         // foto vive insieme, tetto per i telefoni deboli
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const telefono = matchMedia('(max-width: 700px)').matches;
  const tocco = matchMedia('(hover: none)').matches;

  function monta(box) {
    const lista = (telefono && box.dataset.sciaTelefono) || box.dataset.scia;
    const fonti = lista.split(',').map((s) => s.trim()).filter(Boolean);
    const misura = (+box.dataset.sciaMisura || 200) * (telefono ? 0.6 : 1);
    const passo = misura * 0.27;
    const strato = document.createElement('div');
    strato.className = 'scia__strato';
    strato.setAttribute('aria-hidden', 'true');
    box.prepend(strato);
    const pronte = [];
    const grandi = [];
    let caricate = null, prossima = 0, z = 2, vive = 0, ultimo = null, giroN = 0;

    function carica() {
      if (!caricate) caricate = Promise.all(fonti.map((src) => new Promise((fatto) => {
        const im = new Image();
        im.decoding = 'async';
        im.onload = () => { pronte.push(im); fatto(); };
        im.onerror = fatto;
        im.src = src;
      })));
      return caricate;
    }

    function posa(x, y) {
      if (!pronte.length || vive >= MASSIMO) return;
      const im = pronte[prossima++ % pronte.length];
      const r = Math.sqrt(im.naturalWidth / im.naturalHeight);   // stessa area, verticali o no
      const w = Math.round(misura * r), h = Math.round(misura / r);
      const pos = (giu, s) => `translate(${x - w / 2}px, ${y - h / 2 + giu}px) scale(${s})`;
      const el = document.createElement('img');
      el.src = im.src;
      el.alt = '';
      el.width = w;
      el.height = h;
      el.className = 'scia__foto';
      el.style.zIndex = z++;
      el.style.transform = pos(0, 1);
      strato.appendChild(el);
      vive++;
      if (!ridotto) el.animate([{ opacity: 0, transform: pos(0, 0.9) }, { opacity: 1, transform: pos(0, 1) }],
                               { duration: 160, easing: 'ease-out' });
      grandi.push({ el, pos });
      if (grandi.length > RESTANO) spingi(grandi.shift());
      box.dispatchEvent(new CustomEvent('scia:foto', { detail: { src: im.src } }));
    }

    // la foto spinta via: cala in fretta, poi resta piccola un attimo e sparisce
    function spingi(f) {
      f.el.animate([
        { transform: f.pos(0, 1), easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        { transform: f.pos(10, 0.14), offset: 0.35 },
        { transform: f.pos(28, 0.07), opacity: 1, offset: 0.85 },
        { transform: f.pos(32, 0.05), opacity: 0 }
      ], { duration: DURATA, fill: 'forwards' }).onfinish = () => { f.el.remove(); vive--; };
    }

    // una foto ogni `passo` px lungo il tragitto, anche se il mouse corre
    function verso(x, y) {
      if (!ultimo || Math.hypot(x - ultimo.x, y - ultimo.y) > passo * 12) {
        posa(x, y);                                // inizio o salto: si riparte da qui
        ultimo = { x, y };
        return;
      }
      const dx = x - ultimo.x, dy = y - ultimo.y, d = Math.hypot(dx, dy);
      const n = Math.floor(d / passo);
      for (let k = 1; k <= n; k++) posa(ultimo.x + dx / d * passo * k, ultimo.y + dy / d * passo * k);
      if (n) ultimo = { x: ultimo.x + dx / d * passo * n, y: ultimo.y + dy / d * passo * n };
    }

    // giro automatico: un'onda da sinistra fino a tre quarti, si ferma in alto a destra
    function giro() {
      if (ridotto) return;
      const questo = ++giroN;
      carica().then(() => {
        const W = box.clientWidth, H = box.clientHeight, T = 2200;
        let t0 = null;
        ultimo = null;
        requestAnimationFrame(function fotogramma(t) {
          if (questo !== giroN) return;
          if (t0 === null) t0 = t;
          const p = Math.min((t - t0) / T, 1);
          const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2;
          verso(W * (-0.06 + 0.8 * e), H * (0.38 + 0.2 * Math.sin(Math.PI * 3 * e)));
          if (p < 1) requestAnimationFrame(fotogramma); else ultimo = null;
        });
      });
    }
    box._sciaGiro = giro;

    if (ridotto) {
      // niente movimento: cinque foto ferme a ventaglio sulla destra
      carica().then(() => {
        const W = box.clientWidth, H = box.clientHeight;
        for (let k = 0; k < RESTANO; k++) posa(W * (0.55 + 0.07 * k), H * (0.28 + 0.05 * k));
      });
      return;
    }

    box.querySelectorAll('[data-scia-invito]').forEach((el) => {
      el.hidden = el.dataset.sciaInvito !== (tocco ? 'tocco' : 'mouse');
    });

    box.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch' && !ev.isPrimary) return;
      giroN++;                                    // chi muove il mouse ferma il giro automatico
      const r = box.getBoundingClientRect();
      verso(ev.clientX - r.left, ev.clientY - r.top);
    });
    box.addEventListener('pointerleave', () => { ultimo = null; });
    if (tocco) box.addEventListener('click', giro);

    if (!('IntersectionObserver' in window)) { carica(); return; }
    new IntersectionObserver((v, o) => {
      if (v[0].isIntersecting) { o.disconnect(); carica(); }
    }, { rootMargin: '600px 0px' }).observe(box);
    // il giro parte quando il riquadro e' sullo schermo: da computer una volta, poi comanda il
    // mouse; dal telefono ogni volta che ci si torna (non prima di 4 s dall'ultimo)
    let visto = -Infinity;
    new IntersectionObserver((v) => {
      if (!v[0].isIntersecting) return;
      if (visto > -Infinity && !tocco) return;
      if (performance.now() - visto < 4000) return;
      visto = performance.now();
      giro();
    }, { threshold: 0.6 }).observe(box);
  }

  document.querySelectorAll('[data-scia]').forEach(monta);
  window.Scia = { giro: (box) => box._sciaGiro && box._sciaGiro() };
})();
