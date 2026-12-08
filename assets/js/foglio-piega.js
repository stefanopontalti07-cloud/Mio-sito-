/* Foglio che si piega: vedi foglio-piega.css. Montaggio:
     <span class="piega" data-piega>
       <img src="sito-computer.webp" alt="...">        prima faccia: quella che si vede subito
       <span aria-hidden="true">...</span>             seconda faccia
     </span>
   Col mouse: passando sopra al link (o al riquadro) che contiene il foglio sale la seconda
   faccia, uscendo torna la prima. Anche da tastiera, quando il link prende il fuoco.
   Dal telefono: quando il riquadro e' sullo schermo, dopo 1,2 s sale la seconda e dopo altri
   2,6 s torna la prima; si rifa' ogni volta che ci si torna (non prima di 4 s).
   Con prefers-reduced-motion la faccia nuova compare in dissolvenza, senza piega.
   Tempi dai fotogrammi del reel: il lembo sale in ~0,35-0,4 s, all'inizio e' quasi bianco e
   torna al suo colore mentre arriva in cima. */
(function () {
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tocco = matchMedia('(hover: none)').matches;

  function monta(box) {
    const facce = [...box.children];
    if (facce.length < 2) return;
    let ora = 0, z = 1;

    function vai(i) {
      if (i === ora) return;
      const f = facce[i];
      ora = i;
      f.style.zIndex = ++z;
      f.style.visibility = 'visible';
      const a = ridotto
        ? f.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 })
        : f.animate([
            { transform: 'perspective(900px) rotateX(-84deg)', filter: 'brightness(2.4) contrast(0.55)',
              easing: 'cubic-bezier(0.3, 0.6, 0.35, 1)' },
            { transform: 'perspective(900px) rotateX(0deg)', filter: 'brightness(1.3) contrast(0.85)', offset: 0.7,
              easing: 'ease-out' },
            { transform: 'perspective(900px) rotateX(0deg)', filter: 'none' }
          ], { duration: 600 });
      a.onfinish = () => {
        if (ora !== i) return;
        facce.forEach((x, k) => { if (k !== i) x.style.visibility = 'hidden'; });
      };
    }

    if (!tocco) {
      const chi = box.closest('a, button') || box;
      chi.addEventListener('pointerenter', (ev) => { if (ev.pointerType === 'mouse') vai(1); });
      chi.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') vai(0); });
      chi.addEventListener('focusin', () => vai(1));
      chi.addEventListener('focusout', () => vai(0));
      return;
    }
    if (!('IntersectionObserver' in window)) return;
    let visto = -Infinity, t1 = 0, t2 = 0;
    new IntersectionObserver((v) => {
      if (!v[0].isIntersecting) { clearTimeout(t1); clearTimeout(t2); vai(0); return; }
      if (performance.now() - visto < 4000) return;
      visto = performance.now();
      t1 = setTimeout(() => { vai(1); t2 = setTimeout(() => vai(0), 2600); }, 1200);
    }, { threshold: 0.6 }).observe(box);
  }

  document.querySelectorAll('[data-piega]').forEach(monta);
})();
