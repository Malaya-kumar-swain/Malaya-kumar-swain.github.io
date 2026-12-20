/* Runs before the page paints: applies the saved theme and motion choice so nothing flashes. */
(function () {
  try {
    var d = document.documentElement;
    var t = localStorage.getItem('theme');
    if (t) d.setAttribute('data-theme', t);
    var m = localStorage.getItem('motion');
    if (m === 'off' || (!m && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) d.classList.add('motion-off');
    d.classList.add('js');
  } catch (e) {}
})();
