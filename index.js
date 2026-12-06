const $ = (s) => document.querySelector(s);
const FOTOS = ['bambu-2', 'sendero-1', 'lago-1', 'arbol-1', 'bambu-3', 'sendero-2',
               'lago-2', 'bambu-4', 'arbol-2', 'lago-3', 'sendero-3'];

// Datos del evento
$('#nombre-graduada').textContent = CONFIG.graduada;
$('#carrera').textContent = [CONFIG.carrera, CONFIG.universidad].filter(Boolean).join(' · ');
$('#fecha').textContent = CONFIG.fechaTexto;
$('#hora').textContent = CONFIG.hora + ' hrs';
$('#lugar').textContent = CONFIG.lugar;
$('#direccion').textContent = CONFIG.direccion;
$('#mapa').href = CONFIG.mapa;
$('#vestimenta').textContent = CONFIG.vestimenta;

// Cuenta regresiva
const target = new Date(CONFIG.fecha).getTime();
function tick() {
  let d = Math.max(0, target - Date.now()) / 1000;
  const v = [86400, 3600, 60, 1].map((u) => { const n = Math.floor(d / u); d -= n * u; return n; });
  ['d', 'h', 'm', 's'].forEach((k, i) => ($('#cd-' + k).textContent = v[i]));
}
tick(); setInterval(tick, 1000);

// Galería + lightbox
const grid = $('#grid'), lb = $('#lightbox');
FOTOS.forEach((f) => {
  const img = new Image();
  img.src = `images/fotos/${f}.jpeg`; img.alt = 'Lorena';
  img.loading = 'lazy'; img.decoding = 'async'; img.width = 960; img.height = 1280;
  img.onclick = () => { lb.querySelector('img').src = img.src; lb.classList.remove('hidden'); };
  grid.appendChild(img);
});
lb.onclick = () => lb.classList.add('hidden');

// Animación al hacer scroll (las fotos de la galería no se ocultan: en móviles podían quedar invisibles)
const revealEls = document.querySelectorAll('section, .hero-text, .hero-arch');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0, rootMargin: '0px 0px -10% 0px' });
  revealEls.forEach((el) => { el.classList.add('reveal'); io.observe(el); });
}

// Sobre de apertura
document.body.classList.add('locked');
$('#abrir').onclick = () => {
  $('#sobre').classList.add('open');
  setTimeout(() => { $('#sobre').classList.add('gone'); document.body.classList.remove('locked'); }, 1400);
};

// ---- Invitación personal ----
const id = new URLSearchParams(location.search).get('i');
let accept = null, invite = null;

function show(el) {
  ['#rsvp-loading', '#rsvp-none', '#rsvp-form', '#rsvp-done'].forEach((s) => $(s).classList.add('hidden'));
  $(el).classList.remove('hidden');
}

function showDone() {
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
    else show('#rsvp-form');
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
  } catch (err) {
    alert('No se pudo enviar: ' + err.message);
  } finally {
    btn.disabled = false; btn.textContent = 'Enviar';
  }
});

loadInvite();
