/**
 * Servidor de acceso por teléfono — Calculadora Comisiones y Préstamos (Mr. Lana)
 * Se instala en Google Apps Script, dentro de una hoja de cálculo PRIVADA tuya.
 * La contraseña de administrador NO existe aquí: administras entrando a tu cuenta de Google y abriendo la hoja.
 * Interruptores (hoja «Config», solo tú los ves): acceso_activo, cobro_activo, prueba_dias, retencion_meses, whatsapp_admin, aviso_version.
 * Hoja «Usuarios», columna «Estado»: tu panel de control manual. Cambia la celda a activo, suspendido, bloqueado o baja y el celular
 * lo aplica solo (consulta la acción «estado» antes de entrar). No necesitas tocar código para bloquear a nadie.
 */
const COLS = {
  Usuarios: ['celular','nombre','alta','ultimo_acceso','accesos','minutos_total','aviso_version','aviso_fecha','token_hash','token_vence','pagado_hasta','estado','pais','ciudad'],
  Accesos:  ['fecha','hora','celular','nombre','minutos','motivo'],
  Eventos:  ['fecha','hora','id','evento','detalle'],
  Codigos:  ['celular','codigo','creado','vence','intentos','usado','enviar_por_whatsapp'],
  Sugerencias: ['fecha','hora','celular','nombre','clase','texto','calculo','version','estado'],
  Config:   ['clave','valor']
};
const CONFIG_INICIAL = [
  ['acceso_activo','NO'], ['cobro_activo','NO'], ['prueba_dias','7'], ['retencion_meses','12'],
  ['whatsapp_admin',''], ['aviso_version','1'], ['precio','5']
];

function instalar() {            // Ejecutar una vez desde el editor
  hojas_();
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('limpieza').timeBased().everyDays(1).atHour(3).create();
}
const HOJA_ID = '1JSPX9G2vJGBHNVOeQ2UgUq2rp-DGYdbF4yGxVZXg2FI';  // tu hoja; se usa solo si el proyecto no está ligado a ella (lo normal al crearlo desde script.google.com)
function hoja_() {
  try { const a = SpreadsheetApp.getActive(); if (a) return a; } catch (e) {}
  return SpreadsheetApp.openById(HOJA_ID);
}
function hojas_() {
  const ss = hoja_();
  Object.keys(COLS).forEach(n => {
    let h = ss.getSheetByName(n);
    if (!h) {
      h = ss.insertSheet(n); h.appendRow(COLS[n]); h.setFrozenRows(1);
      if (n === 'Usuarios') {                      // columna Estado: menú desplegable, para bloquear/suspender/dar de baja a mano
        const col = COLS.Usuarios.indexOf('estado') + 1;
        const regla = SpreadsheetApp.newDataValidation().requireValueInList(['activo', 'suspendido', 'bloqueado', 'baja'], true).setAllowInvalid(false).build();
        h.getRange(2, col, 2000, 1).setDataValidation(regla);
      }
    }
  });
  const c = ss.getSheetByName('Config');
  if (c.getLastRow() < 2) CONFIG_INICIAL.forEach(r => c.appendRow(r));
  resumen_(ss);
  return ss;
}
// Hoja «Resumen»: métricas de uso con fórmulas. Solo la ve el administrador (la app nunca las consulta).
function resumen_(ss) {
  if (ss.getSheetByName('Resumen')) return;
  const h = ss.insertSheet('Resumen');
  const f = [
    ['Métrica', 'Valor'],
    ['Usuarios registrados', '=COUNTA(Usuarios!A2:A)'],
    ['Usaron la calculadora una sola vez', '=COUNTIF(Usuarios!E2:E,1)'],
    ['Sesiones totales', '=COUNTA(Accesos!A2:A)'],
    ['Minutos por sesión (promedio)', '=IFERROR(ROUND(AVERAGE(Accesos!E2:E),1),0)'],
    ['Usuarios activos hoy', '=IFERROR(COUNTUNIQUE(FILTER(Accesos!C2:C,ARRAYFORMULA(TEXT(Accesos!A2:A,"yyyy-mm-dd"))=TEXT(TODAY(),"yyyy-mm-dd"))),0)'],
    ['Cierres por inactividad (3 min)', '=COUNTIF(Accesos!F2:F,"inactividad")'],
    ['Cierres por tope (20 min)', '=COUNTIF(Accesos!F2:F,"tope")'],
    ['Códigos pedidos', '=COUNTA(Codigos!A2:A)'],
    ['Códigos usados', '=COUNTIF(Codigos!F2:F,"SI")'],
    ['Sugerencias nuevas', '=COUNTIF(Sugerencias!I2:I,"nuevo")'],
    ['Fallas de cálculo reportadas', '=COUNTIF(Sugerencias!E2:E,"falla")']
  ];
  f.forEach((r, i) => { h.getRange(i + 1, 1).setValue(r[0]); if (i === 0) h.getRange(1, 2).setValue(r[1]); else h.getRange(i + 1, 2).setFormula(r[1]); });
  h.getRange(1, 4).setFormula('=IFERROR(QUERY(Eventos!D2:E,"select D, E, count(D) where D is not null group by D, E order by count(D) desc label count(D) \'veces\'",0),"Sin eventos todavía")');
}
function doGet(e) { return salida_(manejar_((e && e.parameter) || {})); }
function salida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

const seguro_ = t => { t = String(t || ''); return /^[=+\-@\t\r]/.test(t) ? "'" + t : t; };   // evita fórmulas inyectadas en tu hoja
const cel10 = v => String(v || '').replace(/\D/g, '').slice(-10);
const ahora = () => Date.now();
function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))
    .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');
}
function cfg_(k) {
  const f = hojas_().getSheetByName('Config').getDataRange().getValues().find(r => r[0] === k);
  return f ? String(f[1]) : '';
}
function filas_(nombre) {
  const h = hojas_().getSheetByName(nombre), v = h.getDataRange().getValues();
  return { h, cab: v[0], filas: v.slice(1).map((r, i) => ({ fila: i + 2, d: Object.fromEntries(v[0].map((c, j) => [c, r[j]])) })) };
}
function guardar_(h, cab, fila, d) { h.getRange(fila, 1, 1, cab.length).setValues([cab.map(c => d[c] === undefined ? '' : d[c])]); }
function usuario_(cel) { const t = filas_('Usuarios'); return Object.assign({ t }, t.filas.find(f => String(f.d.celular) === cel) || {}); }

function manejar_(p) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    switch (p.a) {
      case 'config':     return config_();
      case 'registro':   return registro_(p);
      case 'verificar':  return verificar_(p);
      case 'sesion':     return sesion_(p);
      case 'cierre':     return cierre_(p);
      case 'evento':     return evento_(p);
      case 'actualizar': return actualizar_(p);
      case 'reportar':   return reportar_(p);
      case 'estado':     return estado_(p);
      default:           return { ok: false, error: 'accion' };
    }
  } catch (err) { return { ok: false, error: 'servidor' }; }
  finally { try { lock.releaseLock(); } catch (e) {} }
}
function config_() {
  return { ok: true, acceso: cfg_('acceso_activo') === 'SI', cobro: cfg_('cobro_activo') === 'SI',
           avisoV: cfg_('aviso_version'), whatsapp: cfg_('whatsapp_admin'), precio: Number(cfg_('precio')) || 0 };
}
function generarCodigo_(cel) {
  const t = filas_('Codigos'), previos = t.filas.filter(f => String(f.d.celular) === cel);
  if (previos.some(f => ahora() - Number(f.d.creado) < 60000)) return { ok: false, error: 'espera' };
  const codigo = String(parseInt(hash_(Utilities.getUuid()).slice(0, 8), 16) % 900000 + 100000);
  const msg = 'Tu código de acceso a la Calculadora es ' + codigo + '. Vale 15 minutos. No lo compartas.';
  const url = 'https://wa.me/52' + cel + '?text=' + encodeURIComponent(msg);
  t.h.appendRow([cel, codigo, ahora(), ahora() + 15 * 60000, 0, 'NO', '=HYPERLINK("' + url + '","Enviar por WhatsApp")']);
  return { ok: true, paso: 'codigo' };
}
function registro_(p) {
  const cel = cel10(p.cel), nombre = String(p.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (cel.length !== 10) return { ok: false, error: 'celular' };
  if (nombre.split(' ').length < 2 || nombre.length < 6) return { ok: false, error: 'nombre' };
  if (p.aviso !== '1' || p.avisoV !== cfg_('aviso_version')) return { ok: false, error: 'aviso' };
  const r = generarCodigo_(cel); if (!r.ok) return r;
  const u = usuario_(cel), d = u.d || { celular: cel, alta: ahora(), accesos: 0, minutos_total: 0, estado: 'activo' };
  Object.assign(d, { celular: cel, nombre: seguro_(nombre), aviso_version: p.avisoV, aviso_fecha: ahora() });
  if (!d.estado) d.estado = 'activo';
  if (p.pais) d.pais = seguro_(String(p.pais).slice(0, 40));
  if (p.ciudad) d.ciudad = seguro_(String(p.ciudad).slice(0, 60));
  if (u.fila) guardar_(u.t.h, u.t.cab, u.fila, d); else u.t.h.appendRow(COLS.Usuarios.map(c => d[c] === undefined ? '' : d[c]));
  return r;
}
function verificar_(p) {
  const cel = cel10(p.cel), t = filas_('Codigos');
  const f = t.filas.filter(x => String(x.d.celular) === cel && x.d.usado === 'NO').pop();
  if (!f) return { ok: false, error: 'sin_codigo' };
  if (ahora() > Number(f.d.vence)) return { ok: false, error: 'expirado' };
  if (Number(f.d.intentos) >= 5) return { ok: false, error: 'bloqueado' };
  if (String(p.codigo).trim() !== String(f.d.codigo)) {
    f.d.intentos = Number(f.d.intentos) + 1; t.h.getRange(f.fila, 5).setValue(f.d.intentos);
    return { ok: false, error: 'codigo' };
  }
  t.h.getRange(f.fila, 6).setValue('SI');
  const u = usuario_(cel); if (!u.fila) return { ok: false, error: 'usuario' };
  const token = Utilities.getUuid();
  Object.assign(u.d, { token_hash: hash_(token), token_vence: ahora() + 24 * 3600000 });
  guardar_(u.t.h, u.t.cab, u.fila, u.d);
  return { ok: true, token };
}
function validar_(p) {
  const cel = cel10(p.cel), u = usuario_(cel);
  if (!u.fila || !p.token || hash_(p.token) !== u.d.token_hash || ahora() > Number(u.d.token_vence)) return null;
  return u;
}
function sesion_(p) {
  const u = validar_(p); if (!u) return { ok: false, error: 'token' };
  const est = u.d.estado || 'activo';
  if (est !== 'activo') return { ok: false, error: 'estado', estado: est };
  const cobro = cfg_('cobro_activo') === 'SI', dias = Number(cfg_('prueba_dias')) || 0;
  const enPrueba = ahora() < Number(u.d.alta) + dias * 864e5, pagado = ahora() < Number(u.d.pagado_hasta || 0);
  u.d.ultimo_acceso = ahora(); u.d.accesos = Number(u.d.accesos) + 1;
  guardar_(u.t.h, u.t.cab, u.fila, u.d);
  return { ok: true, nombre: u.d.nombre, avisoOk: String(u.d.aviso_version) === cfg_('aviso_version'),
           pago: cobro && !enPrueba && !pagado, whatsapp: cfg_('whatsapp_admin'), precio: Number(cfg_('precio')) || 0 };
}
function cierre_(p) {
  const u = validar_(p); if (!u) return { ok: false, error: 'token' };
  const min = Math.max(0, Math.min(20, Math.round(Number(p.min) * 10) / 10 || 0)), d = new Date();
  hojas_().getSheetByName('Accesos').appendRow([Utilities.formatDate(d, 'America/Mexico_City', 'yyyy-MM-dd'),
    Utilities.formatDate(d, 'America/Mexico_City', 'HH:mm:ss'), u.d.celular, u.d.nombre, min, ['inactividad', 'tope', 'manual'].indexOf(p.motivo) >= 0 ? p.motivo : '']);
  u.d.minutos_total = Math.round((Number(u.d.minutos_total) + min) * 10) / 10;
  guardar_(u.t.h, u.t.cab, u.fila, u.d);
  return { ok: true };
}
const EVENTOS_OK = ['vista', 'producto', 'recalcular', 'prestamo_guardado', 'sugerencia'];
function evento_(p) {   // uso de funciones; nunca montos ni nombres de clientes
  const u = validar_(p); if (!u) return { ok: false, error: 'token' };
  const ev = String(p.ev || ''), det = String(p.det || '').trim().slice(0, 20);
  if (EVENTOS_OK.indexOf(ev) < 0 || !/^[A-Za-z0-9\/ ._-]{0,20}$/.test(det)) return { ok: false, error: 'evento' };
  const d = new Date();
  hojas_().getSheetByName('Eventos').appendRow([Utilities.formatDate(d, 'America/Mexico_City', 'yyyy-MM-dd'),
    Utilities.formatDate(d, 'America/Mexico_City', 'HH:mm:ss'), hash_(u.d.celular).slice(0, 10), ev, det]);
  return { ok: true };
}
function actualizar_(p) {     // cambio de nombre o de celular: pide aviso otra vez y, si cambia el celular, código nuevo
  const u = validar_(p); if (!u) return { ok: false, error: 'token' };
  const ncel = cel10(p.ncel || p.cel), nombre = String(p.nombre || u.d.nombre).trim().replace(/\s+/g, ' ').slice(0, 80);
  if (ncel.length !== 10) return { ok: false, error: 'celular' };
  if (nombre.split(' ').length < 2) return { ok: false, error: 'nombre' };
  if (p.aviso !== '1' || p.avisoV !== cfg_('aviso_version')) return { ok: false, error: 'aviso' };
  const cambia = ncel !== String(u.d.celular);
  if (cambia) {
    const r = generarCodigo_(ncel); if (!r.ok) return r;
    const ac = filas_('Accesos');             // el historial sigue al usuario con su celular nuevo
    ac.filas.filter(f => String(f.d.celular) === String(u.d.celular)).forEach(f => ac.h.getRange(f.fila, 3).setValue(ncel));
  }
  Object.assign(u.d, { nombre, celular: ncel, aviso_version: p.avisoV, aviso_fecha: ahora() });
  if (cambia) Object.assign(u.d, { token_hash: '', token_vence: 0 });
  guardar_(u.t.h, u.t.cab, u.fila, u.d);
  return cambia ? { ok: true, paso: 'codigo', cel: ncel } : { ok: true, paso: 'listo' };
}
function estado_(p) {    // consulta de solo lectura: ¿puede este celular seguir usando la calculadora?
  const cel = cel10(p.cel); if (cel.length !== 10) return { ok: false, error: 'celular' };
  if (!limite_(cel)) return { ok: false, error: 'limite' };
  const u = usuario_(cel);
  return { ok: true, estado: (u.fila ? (u.d.estado || 'activo') : 'activo') };
}
function limite_(cel) {       // freno anti-abuso: máximo 200 avisos por celular cada hora
  const c = CacheService.getScriptCache(), k = 'r' + cel, n = Number(c.get(k) || 0);
  if (n >= 200) return false;
  c.put(k, String(n + 1), 3600); return true;
}
// Modo autónomo con registro para el administrador: el equipo del usuario avisa su registro, sus accesos y su uso.
// Solo envía datos tras aceptar el aviso vigente. Nunca recibe montos ni nombres de clientes.
function reportar_(p) {
  const cel = cel10(p.cel); if (cel.length !== 10) return { ok: false, error: 'celular' };
  if (!limite_(cel)) return { ok: false, error: 'limite' };
  const tipo = String(p.tipo || ''), nombre = String(p.nombre || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  let u = usuario_(cel);
  if (tipo === 'alta' || tipo === 'acceso') {
    if (nombre.split(' ').length < 2 || nombre.length < 6) return { ok: false, error: 'nombre' };
    if (String(p.avisoV) !== cfg_('aviso_version')) return { ok: false, error: 'aviso' };
    if (tipo === 'alta' && p.aviso !== '1') return { ok: false, error: 'aviso' };
    const ant = cel10(p.ant);
    if (!u.fila && ant.length === 10 && ant !== cel) {          // cambió de celular: el historial lo sigue
      const v = usuario_(ant);
      if (v.fila) {
        v.d.celular = cel; guardar_(v.t.h, v.t.cab, v.fila, v.d);
        const ac = filas_('Accesos'); ac.filas.filter(f => String(f.d.celular) === ant).forEach(f => ac.h.getRange(f.fila, 3).setValue(cel));
        u = usuario_(cel);
      }
    }
    const d = u.d || { celular: cel, alta: Number(p.desde) || ahora(), accesos: 0, minutos_total: 0, estado: 'activo' };
    Object.assign(d, { celular: cel, nombre: seguro_(nombre), aviso_version: String(p.avisoV) });
    if (!d.estado) d.estado = 'activo';
    if (p.pais) d.pais = seguro_(String(p.pais).slice(0, 40));
    if (p.ciudad) d.ciudad = seguro_(String(p.ciudad).slice(0, 60));
    if (tipo === 'alta') d.aviso_fecha = ahora();
    if (tipo === 'acceso') { d.ultimo_acceso = ahora(); d.accesos = Number(d.accesos) + 1; }
    if (u.fila) guardar_(u.t.h, u.t.cab, u.fila, d); else u.t.h.appendRow(COLS.Usuarios.map(c => d[c] === undefined ? '' : d[c]));
    return { ok: true };
  }
  if (!u.fila) return { ok: false, error: 'usuario' };
  const dt = new Date(), fecha = Utilities.formatDate(dt, 'America/Mexico_City', 'yyyy-MM-dd'), hora = Utilities.formatDate(dt, 'America/Mexico_City', 'HH:mm:ss');
  if (tipo === 'cierre') {
    const min = Math.max(0, Math.min(20, Math.round(Number(p.min) * 10) / 10 || 0));
    hojas_().getSheetByName('Accesos').appendRow([fecha, hora, u.d.celular, u.d.nombre, min, ['inactividad', 'tope', 'manual'].indexOf(p.motivo) >= 0 ? p.motivo : '']);
    u.d.minutos_total = Math.round((Number(u.d.minutos_total) + min) * 10) / 10;
    guardar_(u.t.h, u.t.cab, u.fila, u.d);
    return { ok: true };
  }
  if (tipo === 'evento') {
    const ev = String(p.ev || ''), det = String(p.det || '').trim().slice(0, 20);
    if (EVENTOS_OK.indexOf(ev) < 0 || !/^[A-Za-z0-9\/ ._-]{0,20}$/.test(det)) return { ok: false, error: 'evento' };
    hojas_().getSheetByName('Eventos').appendRow([fecha, hora, hash_(u.d.celular).slice(0, 10), ev, det]);
    return { ok: true };
  }
  if (tipo === 'sugerencia') {
    const clase = p.clase === 'falla' ? 'falla' : 'mejora', texto = String(p.txt || '').trim().slice(0, 600);
    if (!texto) return { ok: false, error: 'texto' };
    hojas_().getSheetByName('Sugerencias').appendRow([fecha, hora, u.d.celular, seguro_(u.d.nombre), clase, seguro_(texto), seguro_(String(p.calc || '').slice(0, 200)), String(p.v || '').slice(0, 30), 'nuevo']);
    return { ok: true };
  }
  return { ok: false, error: 'tipo' };
}
function limpieza() {          // diario: borra usuarios sin acceso en «retencion_meses» y códigos viejos
  const meses = Number(cfg_('retencion_meses')) || 12, limite = ahora() - meses * 30 * 864e5;
  const u = filas_('Usuarios'), fuera = new Set();
  u.filas.filter(f => Number(f.d.ultimo_acceso || f.d.alta) < limite).reverse().forEach(f => { fuera.add(String(f.d.celular)); u.h.deleteRow(f.fila); });
  [['Accesos', 'celular'], ['Codigos', 'celular']].forEach(([n, c]) => {
    const t = filas_(n);
    t.filas.filter(f => fuera.has(String(f.d[c])) || (n === 'Codigos' && ahora() > Number(f.d.vence) + 864e5)).reverse().forEach(f => t.h.deleteRow(f.fila));
  });
}
