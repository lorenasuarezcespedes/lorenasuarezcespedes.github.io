/**
 * Backend de invitaciones — Graduación de Lorena Suárez Céspedes
 *
 * Instalación:
 * 1. Crea una Google Sheet nueva → Extensiones → Apps Script.
 * 2. Pega este archivo como Code.gs.
 * 3. Configuración del proyecto → Propiedades del script → agrega
 *      ADMIN_PASSWORD = (la contraseña del panel)
 * 4. Ejecuta una vez la función `setup` (autoriza los permisos).
 * 5. Implementar → Nueva implementación → Aplicación web
 *      Ejecutar como: Yo   |   Quién tiene acceso: Cualquier persona
 * 6. Copia la URL /exec y pégala en API_URL de config.js.
 */

const SHEET = 'Invitaciones';
const HEADERS = ['id', 'nombre', 'pases', 'creada', 'aperturas', 'primera_apertura',
                 'ultima_apertura', 'estado', 'asistentes', 'respondida', 'felicitacion'];

function setup() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SHEET) || ss.insertSheet(SHEET);
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sh.setFrozenRows(1);
}

function doGet(e) { return handle_(e.parameter || {}); }
function doPost(e) {
  let p = {};
  try { p = JSON.parse(e.postData.contents); } catch (_) {}
  return handle_(p);
}

function handle_(p) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    return json_(route_(p));
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

function route_(p) {
  switch (p.action) {
    case 'open':    return openInvite_(p.id);
    case 'respond': return respond_(p);
    case 'list':    auth_(p.password); return { ok: true, invites: all_() };
    case 'create':  auth_(p.password); return create_(p);
    case 'delete':  auth_(p.password); return remove_(p.id);
    case 'login':   auth_(p.password); return { ok: true };
    default: throw new Error('Acción no válida');
  }
}

function auth_(pw) {
  const real = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!real || pw !== real) throw new Error('Contraseña incorrecta');
}

function sheet_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET);
  if (sh) return sh;
  setup();
  return SpreadsheetApp.getActive().getSheetByName(SHEET);
}

function all_() {
  const v = sheet_().getDataRange().getValues();
  return v.slice(1).filter(r => r[0]).map(r => {
    const o = {};
    HEADERS.forEach((h, i) => o[h] = r[i] instanceof Date ? r[i].toISOString() : r[i]);
    return o;
  });
}

function findRow_(id) {
  if (!id) return -1;
  const ids = sheet_().getRange(2, 1, Math.max(sheet_().getLastRow() - 1, 1), 1).getValues();
  for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(id)) return i + 2;
  return -1;
}

function rowObj_(row) {
  const r = sheet_().getRange(row, 1, 1, HEADERS.length).getValues()[0];
  const o = {}; HEADERS.forEach((h, i) => o[h] = r[i]); return o;
}

function openInvite_(id) {
  const row = findRow_(id);
  if (row < 0) return { ok: false, error: 'Invitación no encontrada' };
  const sh = sheet_(), now = new Date();
  const count = Number(sh.getRange(row, 5).getValue() || 0) + 1;
  sh.getRange(row, 5).setValue(count);
  if (!sh.getRange(row, 6).getValue()) sh.getRange(row, 6).setValue(now);
  sh.getRange(row, 7).setValue(now);
  const o = rowObj_(row);
  return { ok: true, invite: { nombre: o.nombre, pases: o.pases, estado: o.estado,
                               asistentes: o.asistentes, felicitacion: o.felicitacion } };
}

function respond_(p) {
  const row = findRow_(p.id);
  if (row < 0) throw new Error('Invitación no encontrada');
  const sh = sheet_();
  const accept = p.accept === true || p.accept === 'true';
  const pases = Number(sh.getRange(row, 3).getValue() || 1);
  const asistentes = accept ? Math.min(Math.max(Number(p.asistentes) || 1, 1), pases) : 0;
  sh.getRange(row, 8, 1, 4).setValues([[
    accept ? 'Aceptada' : 'Rechazada', asistentes, new Date(),
    String(p.felicitacion || '').slice(0, 2000)
  ]]);
  return { ok: true };
}

function create_(p) {
  const nombre = String(p.nombre || '').trim();
  if (!nombre) throw new Error('Falta el nombre');
  const id = Utilities.getUuid().replace(/-/g, '').slice(0, 10);
  sheet_().appendRow([id, nombre, Math.max(Number(p.pases) || 1, 1), new Date(),
                      0, '', '', 'Pendiente', '', '', '']);
  return { ok: true, id: id };
}

function remove_(id) {
  const row = findRow_(id);
  if (row > 0) sheet_().deleteRow(row);
  return { ok: true };
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}
