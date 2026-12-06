const $ = (s) => document.querySelector(s);
const FOTOS = ['bambu-2', 'sendero-1', 'lago-1', 'arbol-1', 'bambu-3', 'sendero-2',
               'lago-2', 'bambu-4', 'arbol-2', 'lago-3', 'sendero-3'];
const GRANDES = [0, 5, 10];        // fotos destacadas (ocupan 2×2)
const DERECHA = [5];        // destacadas alineadas a la derecha
const ARCOS = [2, 7];          // fotos con borde en arco
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Datos del evento
$('#nombre-graduada').textContent = CONFIG.graduada;
$('#carrera').textContent = [CONFIG.carrera, CONFIG.universidad].filter(Boolean).join(' · ');
$('#fecha').textContent = CONFIG.fechaTexto;
$('#hora').textContent = CONFIG.hora + ' hrs';
$('#lugar').textContent = CONFIG.lugar;
$('#direccion').textContent = CONFIG.direccion;
$('#mapa').href = CONFIG.mapa;
$('#vestimenta').textContent = CONFIG.vestimenta;
const target = new Date(CONFIG.fecha);
$('#hero-fecha').textContent = target.toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, ' · ');

// Enlace "Agendar" (Google Calendar, 4 horas de duración)
const gcal = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
$('#calendario').href = 'https://calendar.google.com/calendar/render?action=TEMPLATE'
  + '&text=' + encodeURIComponent('Graduación de ' + CONFIG.graduada)
  + '&dates=' + gcal(target) + '/' + gcal(new Date(target.getTime() + 4 * 3600e3))
  + '&location=' + encodeURIComponent([CONFIG.lugar, CONFIG.direccion].join(', '));

// Cuenta regresiva
function tick() {
  let d = Math.max(0, target.getTime() - Date.now()) / 1000;
  const v = [86400, 3600, 60, 1].map((u) => { const n = Math.floor(d / u); d -= n * u; return n; });
  ['d', 'h', 'm', 's'].forEach((k, i) => {
    const el = $('#cd-' + k), t = i ? String(v[i]).padStart(2, '0') : String(v[i]);
    if (el.textContent === t) return;
    el.textContent = t;
    el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');   // reinicia la animación
  });
}
tick(); setInterval(tick, 1000);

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
  img.dataset.full = `images/fotos/${f}.jpeg`;
  img.src = GRANDES.includes(i) ? img.dataset.full : `images/fotos/min/${f}.jpeg`;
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
  lbImg.src = `images/fotos/${FOTOS[cur]}.jpeg`;
  lbImg.decode().catch(() => {}).then(() => {
    lbImg.style.opacity = '';
    if (!REDUCE) lbImg.animate([{ opacity: 0, transform: `translateX(${dir * 60}px) scale(.94)` }, { opacity: 1, transform: 'none' }],
      { duration: 500, easing: 'cubic-bezier(.22,.61,.36,1)' });
  });
  lb.querySelector('.lb-count').textContent = `${cur + 1} / ${FOTOS.length}`;
  lb.classList.remove('hidden');
  document.body.classList.add('locked');
  new Image().src = `images/fotos/${FOTOS[(cur + 1) % FOTOS.length]}.jpeg`;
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

// Animación al hacer scroll: se observa cada elemento (no secciones enteras),
// con umbral 0, para que nada quede invisible aunque sea más alto que la pantalla.
// Variantes: el hero entra escalonado al abrir el sobre; títulos con desenfoque;
// tarjetas con zoom; la cita aparece palabra por palabra.
const heroMedia = $('.hero-media');
heroMedia.classList.add('reveal'); heroMedia.dataset.reveal = 'left';
[...$('.hero-text').children].forEach((el, i) => { el.classList.add('reveal'); el.style.setProperty('--d', i * 1.6 + 2); });
$('.hero h1').dataset.reveal = 'blur';
document.querySelectorAll('h3.script.reveal').forEach((el) => (el.dataset.reveal = 'blur'));
document.querySelectorAll('.card.reveal').forEach((el, i) => { el.dataset.reveal = 'zoom'; el.style.setProperty('--d', i * 1.5); });
$('#countdown').dataset.reveal = 'zoom';
$('.toga-frame').dataset.reveal = 'zoom';
$('.rsvp-box').dataset.reveal = 'zoom';
document.querySelectorAll('.quote p').forEach((p) => {
  p.dataset.reveal = 'words';
  p.innerHTML = p.textContent.trim().split(/\s+/).map((w, i) => `<span class="w" style="--d:${i}">${w}</span>`).join(' ');
});
const reveals = document.querySelectorAll('.reveal:not(.hero .reveal)');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0, rootMargin: '0px 0px -40px 0px' });
  reveals.forEach((el) => io.observe(el));
} else {
  reveals.forEach((el) => el.classList.add('in'));
}

// Sobre de apertura
document.body.classList.add('locked');
$('#abrir').onclick = () => {
  $('#sobre').classList.add('open');
  setTimeout(() => confetti(), 700);
  setTimeout(() => {
    stopSobreFx();
    $('#sobre').classList.add('gone');
    document.body.classList.remove('locked');
    document.querySelectorAll('.hero .reveal').forEach((el) => el.classList.add('in'));
  }, 1500);
};

// ---- Invitación personal ----
const id = new URLSearchParams(location.search).get('i');
let accept = null, invite = null;

function show(el) {
  ['#rsvp-loading', '#rsvp-none', '#rsvp-form', '#rsvp-done'].forEach((s) => $(s).classList.add('hidden'));
  $(el).classList.remove('hidden');
}

function showDone() {
  fabOn = false; $('#fab').classList.remove('show');
  const ok = invite.estado === 'Aceptada';
  $('#rsvp-done').innerHTML = '';
  const h = document.createElement('p');
  h.className = 'done-title';
  h.textContent = ok ? `¡Gracias ${invite.nombre}! Te espero 💛` : `Gracias por avisar, ${invite.nombre}. ¡Te extrañaré!`;
  $('#rsvp-done').appendChild(h);
  if (invite.felicitacion) {
    const q = document.createElement('blockquote');
    q.textContent = invite.felicitacion;
    $('#rsvp-done').appendChild(q);
  }
  show('#rsvp-done');
}

async function loadInvite() {
  if (!id) return show('#rsvp-none');
  try {
    const r = await api({ action: 'open', id });
    invite = r.invite;
    const s = $('#saludo');
    s.textContent = `Querido(a) ${invite.nombre}`;
    s.classList.remove('hidden');
    $('#sobre-nombre').textContent = invite.nombre;
    const p = Number(invite.pases) || 1;
    $('#pases-text').textContent = `${invite.nombre}, esta invitación es válida para ${p} ${p === 1 ? 'persona' : 'personas'}.`;
    $('#asistentes').innerHTML = Array.from({ length: p }, (_, i) => `<option>${i + 1}</option>`).join('');
    $('#asistentes').value = p;
    if (invite.estado === 'Aceptada' || invite.estado === 'Rechazada') showDone();
    else { show('#rsvp-form'); fabOn = true; onScroll(); }
  } catch (e) {
    $('#rsvp-none').innerHTML = '<p>No encontramos esta invitación. Verifica el enlace.</p>';
    show('#rsvp-none');
  }
}

document.querySelectorAll('[data-accept]').forEach((b) => b.addEventListener('click', () => {
  accept = b.dataset.accept === 'true';
  document.querySelectorAll('[data-accept]').forEach((x) => x.classList.toggle('active', x === b));
  $('#asis-wrap').classList.toggle('hidden', !accept);
  $('#felicitacion').required = accept;
  $('#felicitacion').placeholder = accept ? 'Escribe tu mensaje…' : 'Un mensaje para Lorena (opcional)…';
  $('#rsvp-step2').classList.remove('hidden');
  $('#felicitacion').focus();
}));

$('#rsvp-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#enviar');
  btn.disabled = true; btn.textContent = 'Enviando…';
  try {
    const felicitacion = $('#felicitacion').value.trim();
    await api({ action: 'respond', id, accept, asistentes: $('#asistentes').value, felicitacion });
    invite.estado = accept ? 'Aceptada' : 'Rechazada';
    invite.felicitacion = felicitacion;
    showDone();
    if (accept) confetti();
  } catch (err) {
    alert('No se pudo enviar: ' + err.message);
  } finally {
    btn.disabled = false; btn.textContent = 'Enviar';
  }
});


// ---- Efectos ----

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
const stopSobreFx = sparkles($('#fx-sobre'));
sparkles($('#fx-hero'));

// Lluvia de confeti (al abrir el sobre y al confirmar)
function confetti(n = 150) {
  if (REDUCE) return;
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
  const w = innerWidth, h = innerHeight;
  cv.className = 'confetti'; cv.width = w * dpr; cv.height = h * dpr; ctx.scale(dpr, dpr);
  document.body.appendChild(cv);
  const cols = ['#b08d57', '#e4cfa4', '#b77c77', '#f4e4df', '#8e5558', '#ffffff'];
  const ps = Array.from({ length: n }, () => ({ x: w / 2 + (Math.random() - .5) * 120, y: h * .55,
    vx: (Math.random() - .5) * 16, vy: -Math.random() * 17 - 6, r: Math.random() * 6.3, vr: (Math.random() - .5) * .3,
    s: Math.random() * 7 + 5, c: cols[Math.random() * cols.length | 0] }));
  const t0 = performance.now();
  (function f(t) {
    const life = (t - t0) / 1000;
    ctx.clearRect(0, 0, w, h);
    for (const p of ps) {
      p.vy += .35; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r);
      ctx.globalAlpha = Math.max(0, 1 - life / 3.4); ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, (p.s / 2) * Math.abs(Math.cos(p.r * 2)) + 1);
      ctx.restore();
    }
    if (life < 3.5) requestAnimationFrame(f); else cv.remove();
  })(t0);
}

// Barra de progreso, parallax del hero y botón flotante "Confirmar"
const hero = $('.hero'), prog = $('#progress'), fab = $('#fab');
let fabOn = false, rsvpVisible = false, ticking = false;
function onScroll() {
  ticking = false;
  const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
  prog.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max) : 0})`;
  if (!REDUCE && y < innerHeight * 1.3) hero.style.setProperty('--py', y.toFixed(1));
  fab.classList.toggle('show', fabOn && y > innerHeight * .8 && !rsvpVisible);
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { rsvpVisible = e.isIntersecting; onScroll(); }).observe($('#rsvp'));
onScroll();

// Inclinación 3D de las tarjetas (solo con mouse)
if (!REDUCE && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.card').forEach((c) => {
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.setProperty('--rx', ((.5 - y) * 10).toFixed(2) + 'deg');
      c.style.setProperty('--ry', ((x - .5) * 12).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
}

loadInvite();
