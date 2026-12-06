/* Anteprima video: vedi anteprima-video.css. Ogni riga con data-anteprima="video.mp4"
   (e data-copertina="foto.jpg") mostra quel video accanto al mouse. Un solo riquadro per tutta
   la pagina: passando da una riga all'altra scivola e cambia video, senza sparire.
   Segue il puntatore al 20% della distanza a ogni fotogramma (~150 ms per arrivare) e si
   inclina fino a 6 gradi nella direzione in cui insegue. */
(function () {
  var righe = document.querySelectorAll('[data-anteprima]');
  if (!righe.length || !window.matchMedia || !window.requestAnimationFrame) return;
  var mouse = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 701px)');
  var fermo = matchMedia('(prefers-reduced-motion: reduce)');

  var box = document.createElement('div');
  box.className = 'anteprima';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<div class="anteprima__in"><video muted loop playsinline preload="none"></video></div>';
  document.body.appendChild(box);
  var video = box.querySelector('video');
  video.muted = true;

  var x = 0, y = 0, tx = 0, ty = 0, acceso = false, giro = 0, spegni = 0;

  function meta() {                       // dove deve stare: a destra del puntatore, dentro lo schermo
    var w = box.offsetWidth, h = box.offsetHeight;
    var px = tx + 28;
    if (px + w > innerWidth - 12) px = tx - w - 28;
    var py = Math.min(Math.max(ty - h * 0.6, 12), innerHeight - h - 12);
    return [px, py];
  }
  function disegna(inclina) {
    box.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) rotate(' + inclina.toFixed(2) + 'deg)';
  }
  function passo() {
    var m = meta(), dx = m[0] - x, dy = m[1] - y;
    if (fermo.matches || (Math.abs(dx) < 0.3 && Math.abs(dy) < 0.3)) {
      x = m[0]; y = m[1]; disegna(0); giro = 0; return;
    }
    x += dx * 0.2; y += dy * 0.2;
    disegna(Math.max(-6, Math.min(6, dx * 0.04)));
    giro = requestAnimationFrame(passo);
  }
  function muovi(e) {
    tx = e.clientX; ty = e.clientY;
    if (acceso && !giro) giro = requestAnimationFrame(passo);
  }

  function entra(e) {
    if (e.pointerType !== 'mouse' || !mouse.matches) return;
    clearTimeout(spegni);
    var riga = e.currentTarget;
    tx = e.clientX; ty = e.clientY;
    if (!acceso) {                        // se era spento compare li', non vola da dove era
      var m = meta(); x = m[0]; y = m[1]; disegna(0);
    }
    var file = riga.getAttribute('data-anteprima');
    var copertina = riga.getAttribute('data-copertina') || '';
    if (video.getAttribute('data-file') !== file) {
      video.setAttribute('data-file', file);
      video.poster = copertina;
      if (fermo.matches) video.removeAttribute('src');
      else video.src = file;
    }
    if (!fermo.matches) {
      var p = video.play();
      if (p && p.catch) p.catch(function () {});
    }
    acceso = true;
    box.classList.add('is-on');
  }
  function esce(e) {
    if (e.pointerType !== 'mouse') return;
    clearTimeout(spegni);
    spegni = setTimeout(function () {     // breve attesa: passando alla riga sotto non sparisce
      acceso = false;
      box.classList.remove('is-on');
      video.pause();
    }, 80);
  }

  Array.prototype.forEach.call(righe, function (riga) {
    riga.addEventListener('pointerenter', entra);
    riga.addEventListener('pointerleave', esce);
    riga.addEventListener('pointermove', muovi);
  });
})();
