/* Numeri prima/dopo (pagina Lavori): quando un riquadro arriva sullo schermo il numero grande
   parte dal valore di prima (data-da) e arriva a quello di dopo in 1,2 s, curva ease-out-quart.
   Senza JS o con prefers-reduced-motion resta fermo sul valore di dopo, gia' scritto nell'HTML. */
(function () {
  var numeri = document.querySelectorAll('[data-da]');
  if (!numeri.length || !('IntersectionObserver' in window) || !window.requestAnimationFrame) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var DURATA = 1200;

  function parti(el, ritardo) {
    var da = +el.getAttribute('data-da'), a = +el.textContent.replace(/\D/g, '');
    el.textContent = da.toLocaleString('it-IT');
    setTimeout(function () {
      var t0 = performance.now();
      requestAnimationFrame(function giro(t) {
        var e = Math.min(1, (t - t0) / DURATA);
        el.textContent = Math.round(da + (a - da) * (1 - Math.pow(1 - e, 4))).toLocaleString('it-IT');
        if (e < 1) requestAnimationFrame(giro);
      });
    }, ritardo);
  }

  var obs = new IntersectionObserver(function (voci) {
    var n = 0;
    voci.forEach(function (v) {
      if (!v.isIntersecting) return;
      obs.unobserve(v.target);
      parti(v.target, 150 * n++);          // sfalsati: uno dopo l'altro, non tutti insieme
    });
  }, { threshold: 0.6 });
  Array.prototype.forEach.call(numeri, function (el) { obs.observe(el); });
})();
