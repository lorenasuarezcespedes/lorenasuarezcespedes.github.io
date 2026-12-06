// Datos del evento
$('#nombre-graduada').textContent = CONFIG.graduada;
$('#carrera').textContent = [CONFIG.carrera, CONFIG.universidad].filter(Boolean).join(' · ');
$('#fecha').textContent = CONFIG.fechaTexto;
$('#hora').textContent = CONFIG.hora + ' hrs';
$('#lugar').textContent = CONFIG.lugar;
$('#direccion').textContent = CONFIG.direccion;
$('#mapa').href = CONFIG.mapa;
$('#vestimenta').textContent = CONFIG.vestimenta;
$('#mensaje').textContent = CONFIG.mensaje || '';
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

// Animaciones de entrada. Variantes: el hero entra escalonado al abrir el sobre; títulos con desenfoque;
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
document.querySelectorAll('.carta-texto').forEach((p) => {
  p.classList.add('reveal');
  p.dataset.reveal = 'words';
  const words = p.textContent.trim().split(/\s+/);
  p.textContent = '';
  words.forEach((w, i) => {
    const sp = document.createElement('span');
    sp.className = 'w'; sp.style.setProperty('--d', (i * 0.45).toFixed(2)); sp.textContent = w;
    p.append(sp, ' ');
  });
});
revelar(document.querySelectorAll('.reveal:not(.hero .reveal)'));

// Sobre de apertura
document.body.classList.add('locked');
let abierto = false;
function abrirSobre() {
  if (abierto) return;
  abierto = true;
  const sobre = $('#sobre');
  if (navigator.vibrate) navigator.vibrate(25);
  sobre.classList.add('open');                                  // se desata el moño
  setTimeout(() => sobre.classList.add('unfold'), 450);         // se abre la solapa
  setTimeout(() => sobre.classList.add('lift'), 1550);           // la carta sale del sobre
  setTimeout(() => { sobre.classList.add('expand'); confetti(); }, 2650); // la carta crece y llena la pantalla
  setTimeout(() => {
    stopSobreFx();
    sobre.classList.add('gone');
    document.body.classList.remove('locked');
    document.querySelectorAll('.hero .reveal').forEach((el) => el.classList.add('in'));
  }, 3450);
}
$('#abrir').onclick = abrirSobre;
document.querySelector('.envelope').addEventListener('click', abrirSobre);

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
    $('#carta-nombre').textContent = invite.nombre;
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

// Botón flotante "Confirmar asistencia"
const fab = $('#fab');
let fabOn = false, rsvpVisible = false;
alScroll.push((y) => fab.classList.toggle('show', fabOn && y > innerHeight * .8 && !rsvpVisible));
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
