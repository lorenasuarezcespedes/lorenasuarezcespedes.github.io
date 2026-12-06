// Compartido por la portada (/) y la invitación (/invitacion/):
// galería, lightbox, carga con shimmer, partículas, animación al hacer scroll,
// barra de progreso y parallax del hero.
// La ruta base de las imágenes viene en <script data-base="../">.
const BASE = (document.currentScript && document.currentScript.dataset.base) || '';
const $ = (s) => document.querySelector(s);
const FOTOS = ['bambu-2', 'sendero-1', 'lago-1', 'arbol-1', 'bambu-3', 'sendero-2',
               'lago-2', 'bambu-4', 'arbol-2', 'lago-3', 'sendero-3'];
const GRANDES = [0, 5, 10];        // fotos destacadas (ocupan 2×2)
const DERECHA = [5];        // destacadas alineadas a la derecha
const ARCOS = [2, 7];          // fotos con borde en arco
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Marca una imagen como cargada (quita el shimmer). Si falla, prueba la versión grande.
function whenLoaded(img, box) {
  box.classList.add('ph');
  const done = () => box.classList.add('loaded');
  if (img.complete && img.naturalWidth) return done();
  img.addEventListener('load', done);
  img.addEventListener('error', () => {
    if (img.dataset.full && img.src.indexOf(img.dataset.full) === -1) img.src = img.dataset.full; else done();
  });
}

// Galería
const grid = $('#grid');
FOTOS.forEach((f, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tile reveal' + (GRANDES.includes(i) ? ' big' : '') + (ARCOS.includes(i) ? ' arch-t' : '') + (DERECHA.includes(i) ? ' right' : '');
  b.setAttribute('aria-label', `Ver foto ${i + 1}`);
  b.dataset.reveal = 'curtain';
  b.style.setProperty('--d', i % 4);
  const img = new Image();
  img.decoding = 'async';
  img.loading = i < 4 ? 'eager' : 'lazy';
  img.alt = 'Lorena';
  img.dataset.full = `${BASE}images/fotos/${f}.jpeg`;
  img.src = GRANDES.includes(i) ? img.dataset.full : `${BASE}images/fotos/min/${f}.jpeg`;
  b.appendChild(img);
  whenLoaded(img, b);
  b.onclick = () => openLb(i);
  grid.appendChild(b);
});
const nota = document.createElement('div');
nota.className = 'tile note-tile reveal';
nota.dataset.reveal = 'zoom';
nota.innerHTML = '<p class="kicker">Class of</p><b>2026</b><span class="script">gracias por acompañarme</span>';
grid.appendChild(nota);
document.querySelectorAll('.hero-arch, .hero-mini, .toga-frame').forEach((box) => whenLoaded(box.querySelector('img'), box));

// Lightbox con navegación (flechas, teclado y deslizamiento)
const lb = $('#lightbox'), lbImg = lb.querySelector('img');
let cur = 0;
function openLb(i, dir = 0) {
  cur = (i + FOTOS.length) % FOTOS.length;
  lbImg.style.opacity = 0;
  lbImg.src = `${BASE}images/fotos/${FOTOS[cur]}.jpeg`;
  lbImg.decode().catch(() => {}).then(() => {
    lbImg.style.opacity = '';
    if (!REDUCE) lbImg.animate([{ opacity: 0, transform: `translateX(${dir * 60}px) scale(.94)` }, { opacity: 1, transform: 'none' }],
      { duration: 500, easing: 'cubic-bezier(.22,.61,.36,1)' });
  });
  lb.querySelector('.lb-count').textContent = `${cur + 1} / ${FOTOS.length}`;
  lb.classList.remove('hidden');
  document.body.classList.add('locked');
  new Image().src = `${BASE}images/fotos/${FOTOS[(cur + 1) % FOTOS.length]}.jpeg`;
}
function closeLb() { lb.classList.add('hidden'); document.body.classList.remove('locked'); }
lb.querySelector('.lb-prev').onclick = (e) => { e.stopPropagation(); openLb(cur - 1, -1); };
lb.querySelector('.lb-next').onclick = (e) => { e.stopPropagation(); openLb(cur + 1, 1); };
lb.querySelector('.lb-close').onclick = closeLb;
lb.onclick = (e) => { if (e.target === lb) closeLb(); };
lbImg.onclick = (e) => e.stopPropagation();
document.addEventListener('keydown', (e) => {
  if (lb.classList.contains('hidden')) return;
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowLeft') openLb(cur - 1, -1);
  if (e.key === 'ArrowRight') openLb(cur + 1, 1);
});
let x0 = null;
lb.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
lb.addEventListener('touchend', (e) => {
  if (x0 === null) return;
  const dx = e.changedTouches[0].clientX - x0; x0 = null;
  if (Math.abs(dx) > 50) { const d = dx < 0 ? 1 : -1; openLb(cur + d, d); }
});

// Partículas doradas flotando (se pausan cuando no se ven)
function sparkles(cv) {
  if (REDUCE || !cv) return () => {};
  const ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
  let w = 0, h = 0, ps = [], visible = true, dead = false, raf = 0;
  const mk = (y) => ({ x: Math.random() * w, y: y ?? Math.random() * h, r: Math.random() * 1.8 + .6,
    v: Math.random() * .35 + .12, s: Math.random() * 6.3, a: Math.random() * .5 + .35 });
  const size = () => {
    w = cv.offsetWidth; h = cv.offsetHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(70, w * h / 16000));
    while (ps.length < n) ps.push(mk()); ps.length = n;
  };
  size(); addEventListener('resize', size);
  function frame(t) {
    raf = 0;
    if (dead || !visible) return;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#c9a86a';
    for (const p of ps) {
      p.y -= p.v; p.x += Math.sin(t / 1600 + p.s) * .25;
      if (p.y < -6) Object.assign(p, mk(h + 6));
      ctx.globalAlpha = p.a * (.55 + .45 * Math.sin(t / 500 + p.s * 3));
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    raf = requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(cv);
  return () => { dead = true; };
}

// Animación al hacer scroll: se observa cada elemento (no secciones enteras),
// con umbral 0, para que nada quede invisible aunque sea más alto que la pantalla.
function revelar(els) {
  if (!('IntersectionObserver' in window)) return els.forEach((el) => el.classList.add('in'));
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0, rootMargin: '0px 0px -40px 0px' });
  els.forEach((el) => io.observe(el));
}

// Barra de progreso y parallax del hero; cada página puede sumar su propio efecto.
const alScroll = [];
let ticking = false;
function onScroll() {
  ticking = false;
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  const prog = $('#progress'), hero = $('.hero');
  if (prog) prog.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  if (hero && !REDUCE && y < innerHeight * 1.3) hero.style.setProperty('--py', y.toFixed(1));
  alScroll.forEach((f) => f(y));
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });


// Puntos del carrusel en el celular
(() => {
  const dots = document.getElementById('gal-dots');
  if (!dots) return;
  const tiles = [...grid.children];
  dots.innerHTML = tiles.map(() => '<i></i>').join('');
  const marks = [...dots.children];
  const update = () => {
    const w = tiles[0].offsetWidth + 12;
    const i = Math.min(tiles.length - 1, Math.round(grid.scrollLeft / w));
    marks.forEach((m, k) => m.classList.toggle('on', k === i));
  };
  grid.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  update();
})();
