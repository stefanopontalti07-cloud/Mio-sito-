/* Nome a strati: vedi nome-strati.css. Tre modi di comandarlo:
     <p class="strati" data-strati="Pizza|Pinsa|Calzone" aria-hidden="true"></p>
       cambia da sola ogni 2,6 s (data-strati-ogni="ms") finche' e' sullo schermo;
     <p class="strati" data-strati-scia="valeroad=Valeroad, panorama=Panorama" aria-hidden="true"></p>
       dentro una scia di foto (../scia-foto): mostra il nome del sito della foto appena nata,
       riconosciuto dall'inizio del nome del file;
     window.Strati.mostra(el, 'Testo') da un altro script.
   La parola e' decorazione: aria-hidden, e il nome vero deve stare scritto anche altrove.
   Se arriva un nome nuovo mentre cambia, aspetta la fine e poi mostra l'ultimo arrivato.
   Con prefers-reduced-motion la parola cambia di colpo, senza strisce.
   Tempi dai fotogrammi del reel: la lettera scende in ~0,15 s e risale in ~0,22 s, le strisce
   sfasate di ~35 ms, le lettere partono non in fila ma mescolate. */
(function () {
  const GIU = 150, SU = 230, SFASA = 35, PASSO = 24, FERMO = 450;
  const ridotto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const entra = 'cubic-bezier(0.5, 0, 0.75, 0)', esce = 'cubic-bezier(0.22, 1, 0.36, 1)';

  function lettera(box) {
    const l = document.createElement('span');
    l.className = 'strati__l';
    l.strisce = [0, 1, 2].map((k) => {
      const s = document.createElement('span');
      s.className = 'strati__s strati__s--' + k;
      return s;
    });
    l.append(l.strisce[2], l.strisce[1], l.strisce[0]);   // la lettera vera per ultima, davanti
    box.appendChild(l);
    return l;
  }
  function scrivi(l, c) { l.strisce.forEach((s) => { s.textContent = c; }); }

  function mostra(box, testo) {
    const st = box._strati || (box._strati = { ora: null, occupato: false, dopo: null });
    if (st.occupato) { st.dopo = testo; return; }
    if (testo === st.ora) return;
    st.ora = testo;
    const nuove = [...testo].map((c) => (c === ' ' ? ' ' : c));
    while (box.children.length < nuove.length) scrivi(lettera(box), '');
    const ls = [...box.children];

    if (ridotto) {
      ls.forEach((l, i) => scrivi(l, nuove[i] || ''));
      while (box.children.length > nuove.length) box.lastChild.remove();
      return;
    }

    st.occupato = true;
    let fine = 0;
    // a fine animazione la posizione passa nello stile della striscia e l'animazione si chiude:
    // nessuna animazione resta appesa tra un cambio e l'altro
    const muovi = (s, da, a, tempi) => {
      const an = s.animate([{ transform: da }, { transform: a }], { ...tempi, fill: 'both' });
      an.onfinish = () => { s.style.transform = a === 'scaleY(1)' ? '' : a; an.cancel(); };
    };
    ls.forEach((l, i) => {
      const parte = ((i * 7 + 3) % 11) * PASSO;          // mescolate, non da sinistra a destra
      const vuota = !l.strisce[0].textContent;
      const scende = vuota ? 0 : GIU + 2 * SFASA;
      if (vuota) l.strisce.forEach((s) => { s.style.transform = 'scaleY(0)'; });
      else l.strisce.forEach((s, k) => muovi(s, 'scaleY(1)', 'scaleY(0)',
        { duration: GIU, delay: parte + k * SFASA, easing: entra }));
      setTimeout(() => {
        scrivi(l, nuove[i] || '');
        l.strisce.forEach((s, k) => muovi(s, 'scaleY(0)', 'scaleY(1)',
          { duration: SU, delay: (2 - k) * SFASA, easing: esce }));
      }, parte + scende);
      fine = Math.max(fine, parte + scende + SU + 2 * SFASA);
    });
    setTimeout(() => {
      while (box.children.length > nuove.length) box.lastChild.remove();
      setTimeout(() => {
        st.occupato = false;
        if (st.dopo !== null) { const t = st.dopo; st.dopo = null; mostra(box, t); }
      }, FERMO);
    }, fine);
  }

  // da sola: una parola dopo l'altra finche' si vede
  document.querySelectorAll('[data-strati]').forEach((box) => {
    const parole = box.dataset.strati.split('|').map((s) => s.trim()).filter(Boolean);
    const ogni = +box.dataset.stratiOgni || 2600;
    let i = 0, timer = null;
    const giro = () => { mostra(box, parole[i++ % parole.length]); };
    if (!('IntersectionObserver' in window)) { giro(); return; }
    new IntersectionObserver((v) => {
      if (v[0].isIntersecting && !timer) { giro(); if (!ridotto) timer = setInterval(giro, ogni); }
      if (!v[0].isIntersecting && timer) { clearInterval(timer); timer = null; }
    }, { threshold: 0.3 }).observe(box);
  });

  // dentro una scia di foto: il nome del sito della foto appena nata
  document.querySelectorAll('[data-strati-scia]').forEach((box) => {
    const nomi = box.dataset.stratiScia.split(',').map((s) => s.split('=').map((x) => x.trim()))
      .filter((c) => c.length === 2);
    (box.closest('.scia') || document).addEventListener('scia:foto', (ev) => {
      const file = ev.detail.src.split('/').pop();
      const c = nomi.find(([chiave]) => file.startsWith(chiave));
      if (c) mostra(box, c[1]);
    });
  });

  window.Strati = { mostra };
})();
