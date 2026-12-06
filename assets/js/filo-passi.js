/* Filo dei passi: vedi filo-passi.css. Sulla lista: data-filo; su ogni numero: data-filo-n.
   Il disegno sta in un SVG dentro la sezione che contiene la lista (che diventa position:
   relative). Avanzamento: numeri in riga → da 0 a 1 mentre la riga sale dall'80% al 40%
   dell'altezza dello schermo; numeri in colonna → il filo arriva dove sta il 65% dello schermo,
   cioe' piu' o meno dove si sta leggendo. Ogni tratto ha un'onda leggera (8 px), come a mano. */
(function () {
  var liste = document.querySelectorAll('[data-filo]');
  if (!liste.length || !window.requestAnimationFrame || !document.createRange) return;
  var fermo = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  function testo(el) {                    // il riquadro del numero scritto, non della riga intera
    var r = document.createRange();
    r.selectNodeContents(el);
    return r.getBoundingClientRect();
  }

  Array.prototype.forEach.call(liste, function (lista) {
    var numeri = lista.querySelectorAll('[data-filo-n]');
    var k = numeri.length - 1;
    if (k < 1) return;
    var casa = lista.parentNode;
    if (getComputedStyle(casa).position === 'static') casa.style.position = 'relative';

    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'filo');
    svg.setAttribute('aria-hidden', 'true');
    var tratti = [];
    for (var i = 0; i < k; i++) {
      var g = document.createElementNS(NS, 'path'), p = document.createElementNS(NS, 'path');
      g.setAttribute('class', 'filo__guida');
      p.setAttribute('class', 'filo__inchiostro');
      svg.appendChild(g); svg.appendChild(p);
      tratti.push({ guida: g, linea: p });
    }
    casa.insertBefore(svg, casa.firstChild);
    if (!fermo) lista.classList.add('is-filo');

    var riga = true, giro = 0;

    function disegna() {
      giro = 0;
      var b = casa.getBoundingClientRect();
      svg.setAttribute('width', b.width);
      svg.setAttribute('height', b.height);
      var r = Array.prototype.map.call(numeri, testo);
      riga = Math.abs(r[k].top - r[0].top) < r[0].height / 2;

      var avanti;
      if (fermo) avanti = 1;
      else if (riga) avanti = (innerHeight * 0.8 - r[0].top) / (innerHeight * 0.4);
      else {
        var y0 = r[0].top + r[0].height / 2, y1 = r[k].top + r[k].height / 2;
        avanti = (innerHeight * 0.65 - y0) / (y1 - y0);
      }
      avanti = Math.max(0, Math.min(1, avanti));

      tratti.forEach(function (t, i) {
        var a = r[i], c = r[i + 1], d;
        if (riga) {
          var y = a.top + a.height / 2 - b.top, x0 = a.right + 18 - b.left, x1 = c.left - 18 - b.left;
          var l = (x1 - x0) / 3;
          d = 'M' + x0 + ' ' + y + 'C' + (x0 + l) + ' ' + (y - 8) + ' ' + (x1 - l) + ' ' + (y + 8) + ' ' + x1 + ' ' + y;
        } else {
          var x = a.left + a.width / 2 - b.left, y0 = a.bottom + 12 - b.top, y1 = c.top - 12 - b.top;
          var h = (y1 - y0) / 3;
          d = 'M' + x + ' ' + y0 + 'C' + (x + 8) + ' ' + (y0 + h) + ' ' + (x - 8) + ' ' + (y1 - h) + ' ' + x + ' ' + y1;
        }
        t.guida.setAttribute('d', d);
        t.linea.setAttribute('d', d);
        var lung = t.linea.getTotalLength();
        var quanto = Math.max(0, Math.min(1, avanti * k - i));
        t.linea.style.strokeDasharray = lung + ' ' + lung;
        t.linea.style.strokeDashoffset = lung * (1 - quanto);
      });
      Array.prototype.forEach.call(numeri, function (n, j) {
        n.classList.toggle('is-acceso', fermo || (avanti > 0 && avanti * k >= j - 0.001));
      });
    }
    function chiedi() { if (!giro) giro = requestAnimationFrame(disegna); }

    disegna();
    addEventListener('resize', chiedi);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(chiedi);
    if (fermo) return;
    addEventListener('scroll', chiedi, { passive: true });
    // i passi che compaiono scorrendo (data-reveal) si spostano ancora per 0,7 s: il filo li segue
    lista.addEventListener('transitionend', chiedi);
  });
})();
