// ⚙️ Configuración — edita estos datos
const CONFIG = {
  // URL de la aplicación web de Apps Script (termina en /exec)
  API_URL: 'https://script.google.com/macros/s/AKfycby9syzMOtrelVzzQx7gwhi-2DLatLWZrUrvKrgpLWZnXP18OkXdiXEcnvChCLwh4846/exec',

  graduada: 'Lorena Suárez Céspedes',
  carrera: 'Licenciatura en ________',
  universidad: 'Universidad ________',
  fecha: '2026-12-20T19:00:00',          // fecha y hora del evento (para la cuenta regresiva)
  fechaTexto: 'Sábado 20 de diciembre de 2026',
  hora: '19:00',
  lugar: 'Salón ________',
  direccion: 'Dirección ________',
  mapa: 'https://maps.google.com/?q=Santa+Cruz+Bolivia',
  vestimenta: 'Formal',
  // Mensaje personal de Lorena (se muestra después de la portada)
  mensaje: 'Después de años de esfuerzo, desvelos y sueños, hoy cierro una de las etapas más importantes de mi vida. Nada de esto habría sido posible sin las personas que me acompañaron en el camino, y tú eres una de ellas. Me encantaría que celebres conmigo este logro.',
};

// Llamada al backend. text/plain evita el preflight CORS de Apps Script.
async function api(data) {
  const res = await fetch(CONFIG.API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!json.ok) throw new Error(json.error || 'Error');
  return json;
}
