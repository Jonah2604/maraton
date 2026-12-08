// El dia de calidad son tres grabaciones del Garmin: calidad, fuerza y enfriamiento.
// La app tiene que guardar las tres, contar el dia como UNA sesion de calidad y dejar
// los km del enfriamiento fuera del volumen de carrera. Los registros viejos se leen igual.
const fs = require('fs');
const path = require('path');
const RAIZ = __dirname;
const store = {};
const g = { document: { dispatchEvent() {} }, location: { href: 'https://x/' }, history: { replaceState() {} },
  addEventListener() {}, localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
  setTimeout, clearTimeout, console, JSON, Math, Date, Error, String, Object, Number, isFinite };
g.window = g;
const srcAgente = fs.readFileSync(path.join(RAIZ, 'agente.js'), 'utf8');
new Function('window', 'document', 'location', 'history', 'localStorage', 'fetch', 'CustomEvent', 'console', 'setTimeout', 'clearTimeout', srcAgente)(
  g, g.document, g.location, g.history, g.localStorage, () => Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve('ok') }),
  function () {}, console, setTimeout, clearTimeout);
const A = g.Agente;
const srcHtml = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
const srcSw = fs.readFileSync(path.join(RAIZ, 'sw.js'), 'utf8');

let f = 0;
const ok = (c, m) => { if (!c) { f++; console.log('FALLA: ' + m); } else console.log('ok: ' + m); };

// ---------------------------------------------------------------- 1) registrar
// Las tres de un dia de calidad entran; el segundo enfriamiento es duplicado.
const F = '2026-12-08';
const r1 = A.registrar('jonah', { fecha: F, tipo: 'calidad', km: 8, min: 50, fc_media: 152 });
ok(r1.ok, 'registrar calidad: ' + (r1.error || 'ok'));
const r2 = A.registrar('jonah', { fecha: F, tipo: 'fuerza', min: 25, esf: 6 });
ok(r2.ok, 'registrar fuerza el mismo dia: ' + (r2.error || 'ok'));
const r3 = A.registrar('jonah', { fecha: F, tipo: 'enfriamiento', km: 2, min: 15, fc_media: 128 });
ok(r3.ok, 'registrar enfriamiento el mismo dia que calidad y fuerza: ' + (r3.error || 'ok'));
const r4 = A.registrar('jonah', { fecha: F, tipo: 'enfriamiento', km: 1, min: 8 });
ok(!r4.ok && /enfriamiento/.test(r4.error || ''), 'segundo enfriamiento del mismo dia se rechaza por duplicado: ' + (r4.error || 'ENTRO'));
const r5 = A.registrar('jonah', { fecha: F, tipo: 'calidad', km: 5, min: 30 });
ok(!r5.ok && /corrida|ya hay una sesion/.test(r5.error || ''), 'segunda calidad del mismo dia sigue rechazada: ' + (r5.error || 'ENTRO'));
// enfriamiento primero en el dia no bloquea la calidad despues
const r6 = A.registrar('jonah', { fecha: '2026-12-09', tipo: 'enfriamiento', km: 2, min: 14 });
ok(r6.ok, 'enfriamiento en un dia sin otra sesion se guarda: ' + (r6.error || 'ok'));
const r7 = A.registrar('jonah', { fecha: '2026-12-09', tipo: 'calidad', km: 7, min: 45, fc_media: 150 });
ok(r7.ok, 'la calidad entra despues del enfriamiento: ' + (r7.error || 'ok'));

// ------------------------------------------------------- 2) balance de la semana
// Semana 4 (30 nov - 6 dic): calidad + fuerza + enfriamiento en un mismo dia.
const S4 = '2026-12-02';
A.registrar('jonah', { fecha: S4, tipo: 'calidad', km: 7, min: 44, fc_media: 150 });
A.registrar('jonah', { fecha: S4, tipo: 'fuerza', min: 20, esf: 5 });
A.registrar('jonah', { fecha: S4, tipo: 'enfriamiento', km: 2.5, min: 16, fc_media: 126 });
// Semana 6 (14 - 20 dic): un dia de calidad con su enfriamiento, sin fuerza, para mirar el ritmo.
A.registrar('jonah', { fecha: '2026-12-15', tipo: 'calidad', km: 8, min: 48, fc_media: 151 });
A.registrar('jonah', { fecha: '2026-12-15', tipo: 'enfriamiento', km: 2, min: 20, fc_media: 124 });

const b = A.balance('jonah', F);
ok(b.ok, 'balance responde: ' + (b.error || 'ok'));
ok(Math.abs(b.kmHechos - 15) < 0.001, 'km de la semana sin el enfriamiento: esperado 15 (8+7), vino ' + b.kmHechos);
ok(b.sesiones === 2, 'dos dias con sesion en la semana 5 (8 y 9 dic): esperado 2, vino ' + b.sesiones);
const sinFrio = (b.esta || []).filter(r => r.tipo !== 'enfriamiento').length;
ok(sinFrio === 3, 'la semana 5 guarda 5 grabaciones, 3 sin enfriamiento: vino ' + sinFrio);

const b4 = A.balance('jonah', S4);
ok(b4.sesiones === 1, 'calidad+fuerza+enfriamiento en un dia cuentan como 1 sesion, vino ' + b4.sesiones);
ok(Math.abs(b4.kmHechos - 7) < 0.001, 'los km del enfriamiento NO suman al volumen de la semana: esperado 7, vino ' + b4.kmHechos);
const b6 = A.balance('jonah', '2026-12-16');
ok(b6.sesiones === 1 && Math.abs(b6.kmHechos - 8) < 0.001, 'semana 6: 1 sesion y 8 km, vino ' + b6.sesiones + '/' + b6.kmHechos);
ok(Math.abs(b6.ritmo - 48 / 8) < 0.001, 'el ritmo de la semana no incluye los minutos del trote de cierre: esperado 6:00/km, vino ' + b6.ritmo);
ok(b.sesionesPrev === 1, 'la semana previa (calidad+fuerza+enfriamiento) cuenta como 1 sesion: vino ' + b.sesionesPrev);
ok(Math.abs(b.kmPrevios - 7) < 0.001, 'los km de la semana previa no llevan el enfriamiento: esperado 7, vino ' + b.kmPrevios);

// un dia que solo tiene enfriamiento no es una sesion de la semana
A.registrar('jonah', { fecha: '2026-12-31', tipo: 'enfriamiento', km: 2, min: 15 });
const b8 = A.balance('jonah', '2026-12-31');
ok(b8.ok && b8.sesiones === 0 && b8.kmHechos === 0, 'semana con solo enfriamiento: 0 sesiones y 0 km, vino ' + b8.sesiones + '/' + b8.kmHechos);
const rev8 = A.revisarSemana('jonah', 8);
ok(rev8.cambios.includes('esperar'), 'semana con solo enfriamiento no cuenta como semana corrida: ' + rev8.cambios.join('+'));

// ------------------------------------------------------- 3) registros viejos
// Un dia viejo con solo calidad (dato ya guardado) se lee igual.
A.registrar('jonah', { fecha: '2026-11-11', tipo: 'calidad', km: 6, min: 48, fc_media: 148 });
const soloCal = A.balance('jonah', '2026-11-13');
ok(soloCal.sesiones === 1, 'dia viejo con una sola calidad cuenta 1 sesion: vino ' + soloCal.sesiones);
ok(Math.abs(soloCal.kmHechos - 6) < 0.001, 'dia viejo con una sola calidad: 6 km, vino ' + soloCal.kmHechos);
ok(soloCal.pendientes.indexOf('calidad') < 0, 'la calidad del dia viejo sigue contando como hecha');

// revisarSemana no infla el volumen con el enfriamiento
const rev4 = A.revisarSemana('jonah', 4);
ok(Math.abs(rev4.hecho_km - 7) < 0.001, 'revisarSemana no suma los km del enfriamiento: esperado 7, vino ' + rev4.hecho_km);
ok(rev4.sesiones === 1, 'revisarSemana cuenta el dia como 1 sesion, vino ' + rev4.sesiones);

// ------------------------------------------------------- 4) la pantalla (index.html)
function paresTipos() {
  const m = /var TIPOS_ARCHIVO = \[([\s\S]*?)\];/.exec(srcHtml);
  if (!m) return null;
  const out = [];
  const re = /\['([^']*)',\s*'([^']*)'\]/g;
  let x;
  while ((x = re.exec(m[1]))) out.push(x[1] + '|' + x[2]);
  return out;
}
const tipos = paresTipos();
ok(!!tipos, 'TIPOS_ARCHIVO se puede leer');
const viejos = ['facil|Fácil', 'calidad|Calidad', 'larga|Larga', 'fuerza|Fuerza', 'carrera|Carrera', 'otro|Otro'];
ok(tipos && tipos.slice(0, 6).join(',') === viejos.join(','), 'los seis tipos de antes quedan iguales y en el mismo orden: ' + (tipos || []).join(','));
ok(tipos && tipos[6] === 'enfriamiento|Enfriamiento', 'TIPOS_ARCHIVO trae enfriamiento al final: ' + (tipos || [])[6]);
ok(/<option value="enfriamiento">Enfriamiento<\/option>/.test(srcHtml), 'el selector de tipo ofrece Enfriamiento');

// nombreTipo se prueba ejecutando el codigo real de la pantalla
function extraerFuncion(src, nombre) {
  const i = src.indexOf('function ' + nombre + '(');
  if (i < 0) return null;
  let j = src.indexOf('{', i), d = 0, k = j, comilla = null, linea = false, bloque = false;
  for (; k < src.length; k++) {
    const c = src[k], n = src[k + 1];
    if (linea) { if (c === '\n') linea = false; continue; }
    if (bloque) { if (c === '*' && n === '/') { bloque = false; k++; } continue; }
    if (comilla) { if (c === '\\') { k++; continue; } if (c === comilla) comilla = null; continue; }
    if (c === '/' && n === '/') { linea = true; continue; }
    if (c === '/' && n === '*') { bloque = true; k++; continue; }
    if (c === "'" || c === '"' || c === '`') { comilla = c; continue; }
    if (c === '{') d++;
    else if (c === '}') { d--; if (d === 0) break; }
  }
  return src.slice(i, k + 1);
}
const srcNombre = extraerFuncion(srcHtml, 'nombreTipo');
ok(!!srcNombre, 'nombreTipo() se puede leer de index.html');
if (srcNombre) {
  const nombreTipo = new Function(srcNombre + '\nreturn nombreTipo;')();
  ok(nombreTipo('enfriamiento') === 'Enfriamiento', 'nombreTipo(enfriamiento) = Enfriamiento, vino ' + nombreTipo('enfriamiento'));
  const iguales = { larga: 'Larga', calidad: 'Calidad', facil: 'Fácil', regenerativo: 'Regenerativo',
                    fuerza: 'Fuerza', descanso: 'Descanso', carrera: 'Carrera', bici: 'Bici' };
  const malos = Object.keys(iguales).filter(t => nombreTipo(t) !== iguales[t]);
  ok(malos.length === 0, 'nombreTipo sigue igual para los tipos de antes: ' + (malos.join(',') || 'todos bien'));
  ok(nombreTipo('raro') === 'raro', 'nombreTipo no inventa nombres para tipos desconocidos');
}

// guardarActividad (el camino de importar) se prueba ejecutando el codigo real de la pantalla
const srcGuardar = extraerFuncion(srcHtml, 'guardarActividad');
ok(!!srcGuardar, 'guardarActividad() se puede leer de index.html');
if (srcGuardar) {
  function banco(registro) {
    const reg = registro || [];
    const A2 = {
      leer: () => ({ registro: reg }),
      registrar: (id, s) => {
        if (reg.some(x => x.fecha === s.fecha && x.tipo === s.tipo)) return { ok: false, error: 'duplicado' };
        reg.push(s);
        return { ok: true, sesion: s };
      }
    };
    const fn = new Function('A', 'atleta', srcGuardar + '\nreturn guardarActividad;')(A2, 'jonah');
    return { fn: fn, reg: reg };
  }
  const d = banco([]);
  const i1 = d.fn({ fecha: F, tipo: 'calidad', km: 8, min: 50 }, false);
  const i2 = d.fn({ fecha: F, tipo: 'fuerza', min: 25 }, false);
  const i3 = d.fn({ fecha: F, tipo: 'enfriamiento', km: 2, min: 15 }, false);
  ok(i1.ok && i2.ok && i3.ok, 'importar calidad, fuerza y enfriamiento del mismo dia: ' +
    [i1, i2, i3].map(x => x.error || 'ok').join(' / '));
  const i4 = d.fn({ fecha: F, tipo: 'enfriamiento', km: 1, min: 8 }, false);
  ok(!i4.ok, 'importar un segundo enfriamiento del mismo dia se rechaza: ' + (i4.error || 'ENTRO'));
  const i5 = d.fn({ fecha: F, tipo: 'facil', km: 5, min: 30 }, false);
  ok(!i5.ok && /corrida/.test(i5.error || ''), 'importar una segunda corrida del mismo dia sigue rechazada: ' + (i5.error || 'ENTRO'));
  const e = banco([{ fecha: F, tipo: 'enfriamiento', km: 2, min: 15 }]);
  const i6 = e.fn({ fecha: F, tipo: 'calidad', km: 8, min: 50 }, false);
  ok(i6.ok, 'la calidad entra el dia que ya trae un enfriamiento: ' + (i6.error || 'ok'));
}

// ------------------------------------------------------- 5) version de la PWA
const appv = (/var APP_V = '([^']+)'/.exec(srcHtml) || [])[1];
const swv = (/var VERSION = '([^']+)'/.exec(srcSw) || [])[1];
ok(!!appv && !!swv, 'se leen APP_V y VERSION: ' + appv + ' / ' + swv);
ok(appv !== 'v75' && swv !== 'maraton-v75', 'la version sube respecto de v75: ' + appv + ' / ' + swv);
ok(appv && swv === 'maraton-' + appv, 'APP_V y VERSION suben juntos: ' + appv + ' / ' + swv);

console.log(f === 0 ? 'TODO OK' : 'FALLOS: ' + f);
process.exit(f ? 1 : 0);
