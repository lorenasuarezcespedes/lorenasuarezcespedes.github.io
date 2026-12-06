const $ = (s) => document.querySelector(s);
let password = sessionStorage.getItem('pw') || '';
let invites = [];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (d) => d ? new Date(d).toLocaleString('es-BO', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const link = (id) => new URL('../invitacion/?i=' + id, location.href).href;

async function login(pw) {
  await api({ action: 'login', password: pw });
  password = pw; sessionStorage.setItem('pw', pw);
  $('#login').classList.add('hidden'); $('#app').classList.remove('hidden');
  load();
}

$('#login').onsubmit = async (e) => {
  e.preventDefault(); $('#login-err').textContent = '';
  try { await login($('#pw').value); } catch (err) { $('#login-err').textContent = err.message; }
};
$('#logout').onclick = () => { sessionStorage.removeItem('pw'); location.reload(); };
$('#refresh').onclick = () => load();

async function load() {
  try {
    invites = (await api({ action: 'list', password })).invites;
    invites.sort((a, b) => new Date(b.ultima_apertura || 0) - new Date(a.ultima_apertura || 0));
    render();
  } catch (err) { alert(err.message); }
}

function render() {
  const n = (f) => invites.filter(f).length;
  const sum = (f, k) => invites.filter(f).reduce((s, i) => s + (Number(i[k]) || 0), 0);
  const stats = [
    ['Invitaciones', invites.length],
    ['Abiertas', n((i) => Number(i.aperturas) > 0)],
    ['Aceptadas', n((i) => i.estado === 'Aceptada')],
    ['Rechazadas', n((i) => i.estado === 'Rechazada')],
    ['Personas confirmadas', sum((i) => i.estado === 'Aceptada', 'asistentes')],
    ['Pases totales', sum(() => true, 'pases')],
  ];
  $('#stats').innerHTML = stats.map(([l, v]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');

  $('#tbody').innerHTML = invites.map((i) => `
    <tr>
      <td><b>${esc(i.nombre)}</b></td>
      <td>${esc(i.pases)}</td>
      <td><span class="tag ${esc(i.estado)}">${esc(i.estado)}</span></td>
      <td>${i.estado === 'Aceptada' ? esc(i.asistentes) : '—'}</td>
      <td>${Number(i.aperturas) || 0}</td>
      <td>${fmt(i.ultima_apertura)}</td>
      <td><button class="mini" data-copy="${esc(i.id)}">Copiar</button>
          <button class="mini" data-wa="${esc(i.id)}">WhatsApp</button></td>
      <td><button class="mini" data-del="${esc(i.id)}" title="Eliminar">🗑</button></td>
    </tr>`).join('') || '<tr><td colspan="8">Aún no hay invitaciones.</td></tr>';

  const notes = invites.filter((i) => i.felicitacion)
    .sort((a, b) => new Date(b.respondida) - new Date(a.respondida));
  $('#notes').innerHTML = notes.map((i) => `
    <div class="note"><p>“${esc(i.felicitacion)}”</p><b>— ${esc(i.nombre)}</b><small>${fmt(i.respondida)}</small></div>`).join('')
    || '<p>Todavía no hay felicitaciones.</p>';
}

document.addEventListener('click', async (e) => {
  const t = e.target;
  if (t.dataset.copy) { await navigator.clipboard.writeText(link(t.dataset.copy)); t.textContent = '¡Copiado!'; setTimeout(() => (t.textContent = 'Copiar'), 1500); }
  if (t.dataset.wa) {
    const inv = invites.find((i) => i.id === t.dataset.wa);
    const msg = `¡Hola ${inv.nombre}! 🎓 Te invito a celebrar mi graduación. Aquí está tu invitación: ${link(inv.id)}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
  }
  if (t.dataset.del) {
    const inv = invites.find((i) => i.id === t.dataset.del);
    if (!confirm(`¿Eliminar la invitación de ${inv.nombre}?`)) return;
    await api({ action: 'delete', password, id: inv.id }); load();
  }
  if (t.dataset.tab) {
    document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('btn-ghost', b !== t));
    ['t-list', 't-notes'].forEach((id) => $('#' + id).classList.toggle('hidden', id !== t.dataset.tab));
  }
});

$('#create').onsubmit = async (e) => {
  e.preventDefault();
  try {
    const nombre = $('#c-nombre').value.trim();
    const r = await api({ action: 'create', password, nombre, pases: $('#c-pases').value });
    const url = link(r.id);
    $('#newlink').innerHTML = `✅ Invitación para <b>${esc(nombre)}</b>: <a href="${url}" target="_blank">${url}</a>`;
    $('#newlink').classList.remove('hidden');
    $('#c-nombre').value = ''; $('#c-pases').value = 1;
    load();
  } catch (err) { alert(err.message); }
};

if (password) login(password).catch(() => sessionStorage.removeItem('pw'));
