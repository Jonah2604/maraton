/* ============================================================================
   plan-maraton/v1 — puente de datos del plan de entrenamiento
   ----------------------------------------------------------------------------
   Modulo desacoplado a proposito:
     - NO toca el DOM.
     - NO tiene dependencias.
     - NO sabe nada de la pantalla: la UI es un cliente mas, igual que un agente.

   Cualquier agente (otro Hermes, un GPT con navegador, un cron, n8n) puede:
     1. llamar estas funciones desde la consola de la pagina,
     2. exportar/importar el JSON que produce `exportar()`,
     3. abrir la app con  #agent=<base64url(json)>  para inyectar un plan,
     4. registrar un webhook y recibir el estado en cada cambio.

   Contrato completo: Agente.docs()
   ========================================================================= */
(function (global) {
  'use strict';

  var VERSION = 'plan-maraton/v1';
  var CLAVE = 'maraton.v1';           // sufijo de version: permite migrar sin romper
  var PLANES_BASE = {"api":"plan-maraton/v1","generado":"2026-11-11","origen":"Obsidian: 02 - Proyectos/Maraton - plan*.md","atletas":{"jonah":{"edad":42,"fcmax":178,"fc_reposo":54,"nombre":"Jonah","zonas":{"Z1":[128,135],"Z2":[135,147],"Z3":[147,156],"Z4":[157,163],"Z5":[164,169]},"carrera":"2027-04-04","meta":"A 4:45 / B 5:00","semanas":[{"n":1,"fechas":"9 al 15 Nov","km":16.0,"larga":8.0,"calidad":"4x(1' fuerte / 2' suave)","nota":"Arranque suave: solo trotar y caminar si hace falta"},{"n":2,"fechas":"16 al 22 Nov","km":18.0,"larga":9.0,"calidad":"5x(1' / 2')","nota":"**Ajuste 16 nov**: se mantiene 18 km (+12.5 %) y la calidad solo si la semana 1 cerro sin molestia; **sin datos de la semana 1** (Garmin rechazo las credenciales y no llego export). Si hubo futbol, el partido **es** la calidad."},{"n":3,"fechas":"23 al 29 Nov","km":20.0,"larga":10.0,"calidad":"6x(1' / 2')","nota":"**Ajuste 22 nov**: los 20 km se mantienen (la semana 2 cerro en 20.0). La larga sube a 10 solo si el pulso se queda **8-10 ppm bajo el techo** (132-137): la del 21 nov salio a 8:39/km con FC 144/163, pegada al techo de Z2. Calidad con piernas frescas; **segunda sesion de fuerza obligatoria** (la semana 2 tuvo una sola). Si hay futbol, el partido es la calidad."},{"n":4,"fechas":"30 al 6 Dec","km":15.0,"larga":8.0,"calidad":"sin calidad","nota":"**Ajuste 29 nov**: la semana 3 cierra **sin datos** (Garmin en 401 y sin export nuevo de la app; el webhook solo recibió pings de prueba con 0 sesiones), así que no hay nada que comparar. La descarga **se ejecuta tal cual** (15 km, larga 8, sin calidad) porque baja volumen, no sube: una sola sesión de fuerza suave. La larga de 10 condicionada al pulso **no se aplica**: quedó sin dato. Si en la larga aparece molestia o el pulso se va al techo de Z2, se corta en 6-8 km y se repite la descarga."},{"n":5,"fechas":"7 al 13 Dec","km":22.0,"larga":11.0,"calidad":"2x8' tempo a 6:10/km","nota":"**Ajuste 6 dic**: la semana 4 cerro en **0 km** (tormenta y estado de emergencia en la ciudad, anotado el 4 dic) y la 3 tampoco tiene datos: lo unico real es el trote de ~25 km del 28 nov marcando la ruta de la Backyard. Con dos semanas sin carga **no se ejecutan los 22 km ni el primer tempo**: la semana se corre en **16 km con larga de 8 y sin calidad**, reentrando con trote suave de 30-40 min. El tempo (2x8' a 6:10) pasa a la semana 6 **solo si esta cierra limpia**. Garmin sigue en 401, sin dato nuevo de reloj."},{"n":6,"fechas":"14 al 20 Dec","km":24.0,"larga":12.0,"calidad":"3x8' tempo","nota":"**Ajuste 13 dic**: la semana 5 cierra **sin datos** (Garmin en 401 con las credenciales del archivo y ningun export nuevo de la app desde el 4 dic; el webhook solo recibio pings de prueba con 0 sesiones). La 5 estaba condicionada a cerrar limpia para soltar el tempo y no hay con que confirmarlo, asi que **no se ejecutan los 24 km ni el 3x8' tempo**: se repite la reentrada de la 5, **16 km con larga de 8 y sin calidad**, trote suave de 30-40 min. Sumado a las semanas 3, 4 y 5 sin reloj, se trata como carga perdida, no como base hecha. Fuerza: una sesion suave de 15 min despues de una salida; la segunda **solo** si la semana cierra con sesiones registradas. Sin cuestas ni sprints: las valoraciones (columna, rodilla, tobillo, presion y glucosa) siguen vencidas desde antes de la semana 5. El tempo pasa a la semana 7 y solo si esta cierra con datos."},{"n":7,"fechas":"21 al 27 Dec","km":26.0,"larga":13.0,"calidad":"5x1000 a 5:40/km","nota":"Semana mas larga de la fase"},{"n":8,"fechas":"28 al 3 Jan","km":20.0,"larga":10.0,"calidad":"sin calidad","nota":"DESCARGA"},{"n":9,"fechas":"4 al 10 Jan","km":28.0,"larga":14.0,"calidad":"4x10' tempo","nota":"Comer antes de las largas de mas de 90 min"},{"n":10,"fechas":"11 al 17 Jan","km":30.0,"larga":15.0,"calidad":"6x1000","nota":"Cadencia: meta 165 pasos/min"},{"n":11,"fechas":"18 al 24 Jan","km":32.0,"larga":16.0,"calidad":"2x15' tempo","nota":"Larga con ultimos 3 km a ritmo meta"},{"n":12,"fechas":"25 al 31 Jan","km":25.0,"larga":12.0,"calidad":"sin calidad","nota":"DESCARGA"},{"n":13,"fechas":"1 al 7 Feb","km":34.0,"larga":17.0,"calidad":"8x1000 a 5:35/km","nota":"TEST de 10 km el sabado"},{"n":14,"fechas":"8 al 14 Feb","km":36.0,"larga":18.0,"calidad":"3x15' tempo","nota":"Con el test se decide meta A o B"},{"n":15,"fechas":"15 al 21 Feb","km":38.0,"larga":20.0,"calidad":"10x1000","nota":"Larga con 5 km finales a ritmo meta"},{"n":16,"fechas":"22 al 28 Feb","km":30.0,"larga":15.0,"calidad":"sin calidad","nota":"DESCARGA"},{"n":17,"fechas":"1 al 7 Mar","km":40.0,"larga":22.0,"calidad":"2x20' tempo","nota":"Pico de volumen (no mas con este peso)"},{"n":18,"fechas":"8 al 14 Mar","km":42.0,"larga":24.0,"calidad":"12x1000","nota":"Ultima larga grande. Si hay molestia, 20 km"},{"n":19,"fechas":"15 al 21 Mar","km":34.0,"larga":18.0,"calidad":"6x1000 suave","nota":"DESCARGA y bajar carga"},{"n":20,"fechas":"22 al 28 Mar","km":26.0,"larga":12.0,"calidad":"4x(1' / 2') suave","nota":"TAPER: nada nuevo"},{"n":21,"fechas":"29 al 4 Apr","km":42.2,"larga":42.2,"calidad":"--","nota":"CARRERA 42.2 km"}],"km_declarado":556.0,"notas":"Ciática, rodilla y tobillo con historial: dolor que irradia = se corta la sesión. El fútbol cuenta como calidad. Se entrena por pulso y conversación, no por ritmo."},"yuli":{"edad":39,"fcmax":181,"fc_reposo":null,"nombre":"Yuli","zonas":{"Z1":[109,118],"Z2":[118,136],"Z3":[136,148],"Z4":[150,159],"Z5":[161,168]},"carrera":"2027-04-04","meta":"A 5:15 / B 5:35 / C terminar","semanas":[{"n":1,"fechas":"9 - 15 nov","km":18.0,"larga":7.0,"calidad":"Intervalos 6x1' fuerte / 2' suave","nota":"Arranque recortado por anemia y fatiga: 18 km, no 20."},{"n":2,"fechas":"16 - 22 nov","km":22.0,"larga":8.0,"calidad":"Tempo 10' comodo-incomodo","nota":"**Freno 16 nov: el salto 18→22 km (+22.2 %) no se ejecuta** sin hemoglobina y ferritina (pendiente obligatorio antes de la semana 2) y sin confirmar que la semana 1 cerro sin fatiga. Si los estudios no llegan o la fatiga no cuadra con lo corrido, se repite la semana 1: **18 km, sin tempo**."},{"n":3,"fechas":"23 - 29 nov","km":24.0,"larga":9.0,"calidad":"Intervalos 7x1' / 2' suave","nota":"**Freno 22 nov: no se sube a 24 km.** Se sostiene en **18 km con larga de 8 y sin tempo**; los intervalos, **6x(1'/2') suaves**, solo si amanece descansada. Motivo: 16.6 de 22 km (75 %) y las tres salidas por arriba del techo de Z2 (144/146/152), con hemoglobina y ferritina aun sin reportar. Al llegar los estudios la subida se retoma desde ahi, no desde 24. **Segunda fuerza obligatoria.**"},{"n":4,"fechas":"30 nov - 6 dic","km":17.0,"larga":7.0,"calidad":"Sin calidad","nota":"Descarga: cae ~30 %. Aqui se absorbe el trabajo. **Ajuste 29 nov**: la semana 3 cierra **sin datos** (Garmin en 401 y sin export nuevo; el webhook solo recibió pings de prueba), así que no hay hecho que comparar. La descarga **sí corre** porque baja volumen, no sube: 17 km, larga 7, sin calidad, tres sesiones máximo y una sola fuerza suave. **Hemoglobina y ferritina siguen sin reportar**: si al abrir la semana 5 los estudios no llegaron o la fatiga no cuadra con lo corrido, la 5 **no sube a 26**: repite 18 km con larga de 8 y sin tempo."},{"n":5,"fechas":"7 - 13 dic","km":26.0,"larga":10.0,"calidad":"Tempo 12'","nota":"**Ajuste 6 dic**: la semana 4 (descarga de 17) cierra **sin datos**: Garmin en 401 y ningun export nuevo desde el 29 nov. Hemoglobina y ferritina siguen **sin reportar desde el 9 nov**, asi que se activa la condicion que ya estaba escrita: **no se sube a 26 ni entra el tempo**. La semana se corre en **18 km con larga de 8, sin calidad**, tres sesiones maximo y una sola fuerza. Si la fatiga no cuadra con lo corrido, esa semana se repite tal cual otra vez."},{"n":6,"fechas":"14 - 20 dic","km":28.0,"larga":11.0,"calidad":"Intervalos 8x1' / 90 s","nota":"Cadencia alta, zancada corta: no alargar el paso. **Ajuste 13 dic**: la semana 5 cierra **sin datos** (Garmin en 401 con las credenciales del archivo; su ultimo export de la app es del 29 nov) y **hemoglobina y ferritina siguen sin reportar desde el 9 nov**, un mes largo. Se activa la regla de anemia que ya estaba escrita: **no se sube a 28 ni entran los 8x1'**. La semana se corre igual que la 5: **18 km con larga de 8, sin calidad**, tres sesiones maximo, **una sola fuerza** de 20 min y caminata o trote-caminata si la fatiga aparece. Si la fatiga no cuadra con lo corrido, o llega hemoglobina baja, la semana se repite tal cual otra vez y se habla con su doctora antes de sumar. Cualquier palpitacion, mareo al ponerse de pie o falta de aire raro: se suspende la sesion y va a consulta."},{"n":7,"fechas":"21 - 27 dic","km":30.0,"larga":13.0,"calidad":"Tempo 15'","nota":"Primera larga de 90 min; llevar agua."},{"n":8,"fechas":"28 dic - 3 ene","km":21.0,"larga":9.0,"calidad":"Sin calidad","nota":"Descarga."},{"n":9,"fechas":"4 - 10 ene","km":32.0,"larga":14.0,"calidad":"Intervalos 5x3' / 2' suave","nota":"Bloques mas largos, ritmo controlado."},{"n":10,"fechas":"11 - 17 ene","km":33.0,"larga":15.0,"calidad":"Tempo 18'","nota":"Ultimos 10 min de la larga a ritmo de maraton."},{"n":11,"fechas":"18 - 24 ene","km":35.0,"larga":17.0,"calidad":"Intervalos 4x5' / 2' suave","nota":"Semana fuerte: nada de peso extra ni otra actividad dura."},{"n":12,"fechas":"25 - 31 ene","km":24.0,"larga":11.0,"calidad":"Sin calidad","nota":"Descarga."},{"n":13,"fechas":"1 - 7 feb","km":37.0,"larga":18.0,"calidad":"Tempo 20'","nota":"Simulacro: ropa y desayuno del dia de carrera."},{"n":14,"fechas":"8 - 14 feb","km":38.0,"larga":19.0,"calidad":"Test 10 km a tope controlado","nota":"Con el test se fijan las metas A y B."},{"n":15,"fechas":"15 - 21 feb","km":40.0,"larga":22.0,"calidad":"Intervalos 3x8' / 2' suave","nota":"Pico de volumen; vigilar planta del pie y rodilla."},{"n":16,"fechas":"22 - 28 feb","km":28.0,"larga":15.0,"calidad":"Sin calidad","nota":"Descarga antes del pico final."},{"n":17,"fechas":"1 - 7 mar","km":42.0,"larga":24.0,"calidad":"Tempo 25'","nota":"Larga mas larga del plan hasta ahora; nada nuevo."},{"n":18,"fechas":"8 - 14 mar","km":43.0,"larga":28.0,"calidad":"Intervalos 5x2' / 1' suave","nota":"Pico absoluto. Ultima subida de volumen."},{"n":19,"fechas":"15 - 21 mar","km":32.0,"larga":16.0,"calidad":"Sin calidad","nota":"Descarga; el cuerpo empieza a guardar."},{"n":20,"fechas":"22 - 28 mar","km":24.0,"larga":11.0,"calidad":"Tempo 10' suave","nota":"Taper; una sola sesion de fuerza."},{"n":21,"fechas":"29 mar - 4 abr","km":10.0,"larga":null,"calidad":"Sin calidad","nota":"2-3 salidas de 20-25 min y **maraton el domingo**."}],"km_declarado":604.0,"notas":"Anemia crónica en tratamiento (Autrin diario, Fisiofer en días de periodo). Se entrena por sensación, no por ritmo: fatiga que no cuadra = se repite la semana."}}};       // generado desde el vault

  /* ---------------------------------------------------------------- almacen */
  var memoria = null;                 // respaldo si no hay localStorage (pruebas)
  var _almacen = null;

  function almacen() {
    if (_almacen) return _almacen;
    try {
      if (typeof localStorage !== 'undefined' && localStorage) { _almacen = localStorage; return _almacen; }
    } catch (e) { /* modo privado o bloqueado */ }
    if (!memoria) {
      var datos = {};
      memoria = {
        getItem: function (k) { return Object.prototype.hasOwnProperty.call(datos, k) ? datos[k] : null; },
        setItem: function (k, v) { datos[k] = String(v); },
        removeItem: function (k) { delete datos[k]; }
      };
    }
    return memoria;
  }

  function vacio() {
    return { api: VERSION, registro: { jonah: [], yuli: [] }, ajustes: { jonah: [], yuli: [] },
             perfiles: {}, planes: {}, notas: {}, webhook: null, salida: null, ultimoAviso: null, pendientes: [] };   // salida=null -> lo de abajo no se toco nunca
  }

  // Lee el estado y descarta lo que no tenga forma valida: una fila mala no tumba la app.
  function cargar() {
    var crudo = null;
    try { crudo = almacen().getItem(CLAVE); } catch (e) { crudo = null; }
    if (!crudo) return vacio();
    var e;
    try { e = JSON.parse(crudo); } catch (err) { return vacio(); }
    if (!e || typeof e !== 'object') return vacio();
    var base = vacio();
    var ids = ['jonah', 'yuli'];
    if (e.planes && typeof e.planes === 'object') {
      for (var c in e.planes) if (e.planes.hasOwnProperty(c) && ids.indexOf(c) < 0) ids.push(c);
    }
    ids.forEach(function (id) {
      var r = e.registro && e.registro[id];
      if (Array.isArray(r)) base.registro[id] = r.filter(function (x) { return x && typeof x === 'object' && x.fecha; });
      var a = e.ajustes && e.ajustes[id];
      if (Array.isArray(a)) base.ajustes[id] = a.filter(function (x) { return x && typeof x === 'object'; });
    });
    if (typeof e.webhook === 'string' && /^https?:\/\//.test(e.webhook)) base.webhook = e.webhook;
    // Estado del aviso: sirve para saber desde el telefono si el agente se entero o no.
    if (e.ultimoAviso && typeof e.ultimoAviso === 'object') base.ultimoAviso = e.ultimoAviso;
    if (Array.isArray(e.pendientes)) base.pendientes = e.pendientes.slice(-30);
    // Si la plantilla (Jonah, Yuli) ya se quito de esta copia, no vuelve sola al recargar.
    if (e.salida && typeof e.salida === 'object') base.salida = e.salida;
    // Salida del registro: si se guardo (aunque sea con los dos apagados) mandan los dos campos.
    if (e.salida && typeof e.salida === 'object') {
      base.salida = { jonah: e.salida.jonah !== false, yuli: e.salida.yuli !== false };
    }
    if (e.planes && typeof e.planes === 'object') {
      for (var c in e.planes) if (e.planes.hasOwnProperty(c) && e.planes[c] &&
          Array.isArray(e.planes[c].semanas) && e.planes[c].semanas.length >= 4) {
        base.planes[c] = e.planes[c];
        if (!base.registro[c]) base.registro[c] = [];
        if (!base.ajustes[c]) base.ajustes[c] = [];
      }
    }
    if (e.notas && typeof e.notas === 'object') {
      for (var nn in e.notas) if (e.notas.hasOwnProperty(nn) && Array.isArray(e.notas[nn])) {
        base.notas[nn] = e.notas[nn].filter(function (x) { return x && typeof x === 'object' && typeof x.texto === 'string'; }).slice(-60);
      }
    }
    // El analisis que contesto la PC se conserva: sin esto, guardar cualquier otra cosa
    // (una sesion, el webhook) lo tiraba y la tarjeta del coach quedaba vacia hasta el
    // siguiente «Pedir analisis».
    if (e.ultimoFeedback && typeof e.ultimoFeedback === 'object') {
      base.ultimoFeedback = {};
      for (var f in e.ultimoFeedback) if (e.ultimoFeedback.hasOwnProperty(f) &&
          e.ultimoFeedback[f] && typeof e.ultimoFeedback[f] === 'object') {
        base.ultimoFeedback[f] = e.ultimoFeedback[f];
      }
    }
    if (e.perfiles && typeof e.perfiles === 'object') {
      ids.forEach(function (id) {
        var p = e.perfiles[id];
        if (p && typeof p === 'object') base.perfiles[id] = p;
      });
    }
    return base;
  }

  function guardar(estado) {
    try { almacen().setItem(CLAVE, JSON.stringify(estado)); return true; }
    catch (e) { return false; }
  }

  /* ------------------------------------------------------------------ utils */
  function esFecha(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var p = s.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    return d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2];
  }

  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }

  function hoyISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1), dia = String(d.getDate());
    return d.getFullYear() + '-' + (m.length < 2 ? '0' + m : m) + '-' + (dia.length < 2 ? '0' + dia : dia);
  }

  function zonaDe(id, fc) {
    var z = zonasDe(id), k;
    if (num(fc) === null) return null;
    for (k in z) { if (z.hasOwnProperty(k) && fc >= z[k][0] && fc <= z[k][1]) return k; }
    return fc < z.Z1[0] ? 'bajo Z1' : 'sobre Z5';
  }

  // Zonas por % de FC maxima. Si la persona cambio su FC maxima, se recalculan aqui
  // y la app no queda con las zonas de otra persona.
  var PCT = { Z1: [0.60, 0.65], Z2: [0.65, 0.75], Z3: [0.75, 0.82], Z4: [0.83, 0.88], Z5: [0.89, 0.93] };
  function zonasPorPct(fcmax) {
    var z = {}, k;
    for (k in PCT) z[k] = [Math.round(fcmax * PCT[k][0]), Math.round(fcmax * PCT[k][1])];
    return z;
  }

  // Karvonen: con FC de reposo medida, la zona se calcula sobre la reserva y no sobre el maximo.
  // Con 178 de maxima y 54 de reposo, el mismo esfuerzo cae ~13 ppm mas arriba que por % de FCmax.
  function zonasPorReserva(fcmax, freposo) {
    var r = fcmax - freposo, z = {}, k;
    if (!(r > 20)) return null;
    for (k in PCT) z[k] = [Math.round(freposo + r * PCT[k][0]), Math.round(freposo + r * PCT[k][1])];
    return z;
  }

  // Zonas del perfil efectivo: % de FCmax, o reserva (Karvonen) si hay FC de reposo valida.
  function zonasCalc(fcmax, freposo) {
    if (num(fcmax)) {
      if (num(freposo) && freposo >= 30 && freposo <= 110) {
        var k = zonasPorReserva(fcmax, freposo);
        if (k) { k.__modo = 'reserva'; return k; }
      }
      var p = zonasPorPct(fcmax);
      p.__modo = 'pct';
      return p;
    }
    return null;
  }

  function zonasDe(id) {
    var e = cargar();
    var b = PLANES_BASE.atletas[id] || e.planes[id] || PLANES_BASE.atletas.jonah;
    var p = e.perfiles[id] || {};
    var f = num(p.fcmax) ? p.fcmax : b.fcmax;
    var fr = num(p.fc_reposo) ? p.fc_reposo
      : (p.fc_reposo === null ? null : (num(b.fc_reposo) ? b.fc_reposo : null));
    var z = zonasCalc(f, fr);
    return z || b.zonas;
  }

  function idValido(id) {
    if (typeof id !== 'string') return false;
    if (PLANES_BASE.atletas.hasOwnProperty(id)) return true;
    var e = cargar();
    return !!(e.planes && e.planes.hasOwnProperty(id));
  }

/* ------------------------------------------------------------------ meta puesta por el corredor
   Base sacada de running-coach/references/planes-otras-distancias.md. Duraciones historicas,
   no promesas: el plan pone la distancia y el tiempo de cada sesion, el reloj pone el ritmo. */
var METAS = {
  base: { clave: 'base', nombre: 'Base: correr 20 minutos seguidos', km: 0, semanas: 6, dias: 3 },
  '5k':  { clave: '5k',  nombre: '5 km',           km: 5,    semanas: 10, dias: 3, largaMax: 7 },
  '10k': { clave: '10k', nombre: '10 km',          km: 10,   semanas: 12, dias: 4, largaMax: 12 },
  '21k': { clave: '21k', nombre: 'medio maraton',  km: 21.1, semanas: 16, dias: 4, largaMax: 20 },
  '42k': { clave: '42k', nombre: 'maraton',        km: 42.2, semanas: 20, dias: 5, largaMax: 34 }
};

// Cuanto aguanta de entrada. Lo que no se sabe se pregunta; no se inventa.
// El techo real lo pone el IMC y la experiencia, no la meta que eligio.
function perfilDe(o) {
  o = o || {};
  var p = { faltan: [], estimado: false };
  var kg = num(o.kg), cm = num(o.cm), fcmax = num(o.fcmax), reposo = num(o.fc_reposo);
  p.kg = kg; p.cm = cm;
  p.imc = (kg && cm) ? Math.round(kg / ((cm / 100) * (cm / 100)) * 10) / 10 : null;
  if (fcmax) { p.fcmax = Math.round(fcmax); }
  else {
    var edad = num(o.edad);
    if (edad) { p.fcmax = Math.round(208 - 0.7 * edad); p.estimado = true; }
    else { p.fcmax = null; p.faltan.push('fcmax'); }
  }
  // el reposo mejora las zonas (Karvonen) pero no es requisito para armar un plan;
  // sin el se prescribe por % de FCmax, que es lo que ya hace la ficha
  if (reposo >= 30 && reposo <= 110) p.fc_reposo = Math.round(reposo);
  else p.fc_reposo = null;
  p.hist = String(o.historial || '').trim().toLowerCase();   // ninguno | algo | constante
  if (['ninguno', 'algo', 'constante', 'nada', 'poco', 'seguido'].indexOf(p.hist) < 0) {
    p.hist = null; p.faltan.push('historial');
  } else if (p.hist === 'nada') p.hist = 'ninguno';
  else if (p.hist === 'poco') p.hist = 'algo';
  else if (p.hist === 'seguido') p.hist = 'constante';
  // conversacion: true -> aguanta 20 min corriendo; false -> no; null -> no se sabe
  var c = o.conversacion;
  if (c === true || c === 'si' || c === 1) p.corrio20 = true;
  else if (c === false || c === 'no' || c === 0) p.corrio20 = false;
  else { p.corrio20 = null; p.faltan.push('nivel'); }
  var d = num(o.dias);
  if (d >= 2 && d <= 6) p.dias = Math.round(d); else { p.dias = null; p.faltan.push('dias'); }
  p.min = num(o.min) || 40;
  p.molestias = String(o.molestias || '').trim();
  p.caminata = !!(p.imc && p.imc >= 30) || p.hist === 'ninguno' || !!p.molestias;
  p.notas = [];
  if (p.imc && p.imc >= 30) p.notas.push('IMC ' + p.imc + ': misma duracion, con pausas de caminata; nada de series');
  if (p.molestias) p.notas.push('molestias previas: se sube volumen solo si la semana queda limpia');
  return p;
}

// Techo de volumen semanal y km de arranque (historial x IMC x molestias).
// Sin historial no hay plan magico: el techo baja y el plan se arma con tiempo, no con km.
function techoDe(p, meta) {
  var k = { ninguno: 0.6, algo: 1, constante: 1.25 }[p.hist] || 0.6;

  if (p.molestias) k *= 0.85;
  // el IMC no recorta volumen: recorta el paso (mas caminata, menos km por sesion)
  var punta = { '5k': 20, '10k': 32, '21k': 48, '42k': 62 }[meta.clave] || 10;
  var ini = { '5k': 8, '10k': 12, '21k': 18, '42k': 24 }[meta.clave] || 6;
  var techo = Math.round(punta * k * 10) / 10;
  // km de la PRIMERA semana: el techo de la semana punta, con lo que se aguanta de entrada.
  var arranque = Math.round(Math.max(10, ini * Math.min(1, k + 0.15)) * 10) / 10;
  if (techo < arranque) techo = arranque;
  return { techo: techo, arranque: arranque };
}

function planPorMeta(clave) {
  var c = String(clave || '').trim().toLowerCase().replace(/km$/, 'k');
  if (c === '21.1k' || c === '21.1') c = '21k';
  if (c === '42.2k' || c === '42.2') c = '42k';
  if (c === 'medio' || c === 'medio maraton' || c === 'media') c = '21k';
  if (c === 'maraton') c = '42k';
  if (c === '5' || c === '5km') c = '5k';
  if (c === '10' || c === '10km') c = '10k';
  return METAS[c] || null;
}

// Plan completo: perfil -> techo -> semanas con rampa, descarga, una calidad y la larga.
// Se pide lo minimo para prescribir con criterio; lo que falte se dice, no se adivina.
// Campo libre: el corredor cuenta lo que la app no sabe (futbol el jueves, lluvia, quiere un dia mas).
// Se guarda por semana y el coach lo tiene que leer antes de decidir la siguiente.
  var TIPOS_NOTA = ['evento', 'faltante', 'sobrecarga', 'otro'];

  function notaValida(t) {
    t = String(t == null ? '' : t).trim();
    if (!t) return { ok: false, error: 'la nota esta vacia' };
    return { ok: true, texto: t.slice(0, 500) };
  }

  // Interpreta el texto libre: que dia/semana y que implica, para no pedirle eso al coach por su cuenta.
  function interpretarNota(texto) {
    var t = ' ' + String(texto || '').toLowerCase() + ' ', out = { dias_bloqueados: [], quiere_mas_dias: null, motivo: '' };
    var dias = { lunes: 1, martes: 2, miercoles: 3, 'miércoles': 3, jueves: 4, viernes: 5, sabado: 6, 'sábado': 6, domingo: 7 };
    for (var k in dias) {
      if (dias.hasOwnProperty(k) && t.indexOf(k) >= 0) out.dias_bloqueados.push(dias[k]);
    }
    if (/\b(lluvia|llover|tormenta|calor|frio|frío|nieve|aire|humo)\b/.test(t)) out.motivo = 'clima';
    if (/\b(viaje|viajo|fuera|trabajo|turno|escuela)\b/.test(t)) out.motivo = out.motivo || 'agenda';
    if (/\b(futbol|fútbol|tenis|basquet|basket|voleibol|natacion|natación|ciclismo|bici)\b/.test(t)) out.motivo = out.motivo || 'otro deporte';
    if (/\b(enferm|gripe|fiebre|gastritis|dolor|lesion|lesión|molestia)\b/.test(t)) out.motivo = out.motivo || 'salud';
    var mas = t.match(/\b(un|1)\s+(dia|día)\s+mas\b|\bcuarto dia\b|\botro dia\b|\bdia extra\b/);
    if (mas) out.quiere_mas_dias = 1;
    // si el motivo es clima o agenda, el dia nombrado es contexto: no se bloquea solo por nombrarlo
    if (out.motivo === 'clima' || out.motivo === 'agenda') out.dias_contexto = out.dias_bloqueados.slice();
    return out;
  }

  function notasDe(id) {
    var e = cargar();
    var arr = (e.notas && e.notas[id]) || [];
    return arr.slice(-30).map(function (x) { return {
      fecha: x.fecha, semana: x.semana, texto: x.texto, tipo: x.tipo,
      dias_bloqueados: x.dias_bloqueados || [], quiere_mas_dias: x.quiere_mas_dias || null
    }; });
  }

function preparar(clave, o) {
  var meta = planPorMeta(clave);
  if (!meta) return { ok: false, error: 'meta invalida: usa 5k, 10k, 21k, 42k o base', faltan: [], base: false };
  var p = perfilDe(o);
  p.metaClave = meta.clave;
  var faltan = p.faltan.slice();
  if (p.corrio20 === false || p.hist === 'ninguno') {
    // no aguanta 20 minutos seguidos: primero base, despues la meta elegida
    var b = JSON.parse(JSON.stringify(METAS.base));
    b.elegida = meta.clave;
    return { ok: true, meta: b, perfil: p, base: true,
             plan: armarBase(p, techoDe(p, b)) };
  }
  if (faltan.length) return { ok: false, error: 'faltan datos', faltan: faltan, perfil: p };
  return { ok: true, meta: meta, perfil: p, base: false, plan: armar(meta, p, techoDe(p, meta)) };
}

// Semanas de puro trote-caminata, sin km prescritos.
function armarBase(p, t) {
  var dias = Math.max(2, Math.min(3, p.dias || 3));
  var semanas = [], n, i, j;
  // 6 semanas de trote-caminata: el tiempo total sube, el km no se prescribe.
  // Escalones de trote / caminata por semana; el ultimo todavia lleva caminata a proposito.
  var esc = { 1: [1, 2, 6], 2: [2, 2, 6], 3: [3, 2, 6], 4: [5, 2, 6], 5: [6, 2, 5], 6: [8, 2, 5] };
  for (n = 1; n <= 6; n++) {
    var e = esc[n], filas = [], totalMin = 0;
    for (i = 1; i <= dias; i++) {
      var esLarga = (i === dias);
      var bloques = e[2] + (esLarga ? 2 : 0);
      var minT = e[0] * bloques, minC = e[1] * bloques;
      if (minT > (p.min || 40) && !esLarga) {   // respeta el tiempo que la persona tiene al dia
        bloques = Math.max(3, Math.floor((p.min || 40) / (e[0] + e[1])));
        minT = e[0] * bloques; minC = e[1] * bloques;
      }
      filas.push({ i: i, tipo: esLarga ? 'larga' : 'facil', min: minT + minC, km: null,
                   nota: 'trote ' + e[0] + ' min / caminata ' + e[1] + ' min x ' + bloques +
                         ' (' + minT + ' min trotando)' });
      totalMin += minT + minC;
    }
    semanas.push({ n: n, km: null, totalMin: totalMin, filas: filas });
  }
  return { semanas: semanas, total: null, base: true, techo: t.techo };
}

// Peso de cada tipo de sesion dentro de la semana: la larga manda, la calidad no se pasa de 15 %.
var PESO = { larga: 0.30, calidad: 0.18, facil: 0.26, regenerativo: 0.22 };

function armar(meta, p, t) {
  var n = meta.semanas, dias = Math.max(2, Math.min(5, p.dias || meta.dias));
  var arranque = t.arranque, techo = t.techo, tope = p.min || 40;
  var semanas = [], w, j;
  // 1) volumen de cada semana: arranca en lo que aguanta, +10 % si la anterior fue normal,
  //    descarga cada 4 a ~70 %, la semana previa a la carrera baja y la de la carrera es minima.
  var vol = [], previo = arranque;
  var descLen = 0.45 + 0.20 * Math.min(1, n / 16);   // mas largo el plan, mas suave la bajada
  for (w = 1; w <= n; w++) {
    var km;
    if (w === 1) km = arranque;
    else if (w === n) km = previo * 0.55;
    else if (w === n - 1) km = previo * 0.55;
    else if (w % 4 === 0) km = previo * descLen;
    else km = previo * 1.10;
    km = Math.round(Math.min(techo, Math.max(arranque * 0.85, km)) * 10) / 10;
    vol.push(km); previo = km;
  }
  // 2) sesiones: el tiempo manda. La larga no pasa del 30 % de la semana (ni de su tope por meta);
  //    las cortas se reparten lo que queda y nunca comen mas minutos que la larga.
  for (w = 1; w <= n; w++) {
    var paso = Math.min(9, Math.floor((w - 1) * 9 / Math.max(1, n - 1)));
    var esCarrera = (w === n);
    var hayCalidad = (dias >= 3 && w > 2 && !esCarrera && w !== n - 1);
    var volKm = vol[w - 1];
    // 1) que sesiones lleva la semana. La larga siempre va al final; la calidad, 48 h antes.
    var fila0 = [];
    for (j = 1; j <= dias; j++) {
      if (j === dias) fila0.push('larga');
      else if (hayCalidad && j === dias - 1) fila0.push('calidad');
      else fila0.push((w % 4 === 0 || w === n - 1) ? 'regenerativo' : 'facil');
    }
    // 2) minutos de cada sesion: manda el tiempo que la persona tiene al dia y el paso de la semana
    var cortas = [];
    for (j = 0; j < fila0.length; j++) {
      var tipo = fila0[j];
      var min = minDeSesion(tipo, paso);
      if (p.caminata) min = Math.round(min * 0.9);   // mismo rato, con pausas
      if (tipo !== 'larga' && min > tope) min = Math.max(20, tope);
      cortas.push({ tipo: tipo, min: Math.max(15, min) });
    }
    // 3) km: la larga es el 27 % del volumen (o la carrera el dia que toca); el resto se reparte
    //    sobre lo que queda, sin romper el ritmo de cada tipo de sesion.
    var esSemanaDescarga = (w % 4 === 0) || w === n - 1;
    // la ultima semana normal no trae la larga mas larga del plan: 20 % por debajo del pico
    var picoLarga = 0;
    semanas.forEach(function (sw) { if (sw.larga > picoLarga) picoLarga = sw.larga; });
    var kmLarga;
    if (esCarrera) {
      // la carrera es la distancia meta, aunque pase el tope de larga: es el dia de la prueba
      kmLarga = meta.km;
      cortas.forEach(function (c) { if (c.tipo !== 'larga') c.min = Math.max(10, Math.round(minDeSesion('regenerativo', 0) * 0.5)); });
    } else {
      // la larga crece con la semana y no se estira para cuadrar numeros: el 32 % es su techo
      var fracLarga = 0.22 + 0.06 * Math.min(1, w / Math.max(2, n - 2));
      if (esSemanaDescarga) fracLarga = 0.22;
      // la larga se mueve entre su minimo semanal y su techo del 32 % (36 % con el volumen bajo)
      var techoLarga = volKm * (w <= 2 ? 0.36 : 0.32);
      var pisoLarga = Math.min(techoLarga, volKm * 0.24 * (1 + 0.25 * Math.min(1, w / 6)));
      kmLarga = Math.round(Math.min(meta.largaMax, techoLarga, Math.max(pisoLarga, volKm * fracLarga)) * 10) / 10;
      if (w === n - 2 && picoLarga > 0) kmLarga = Math.min(kmLarga, Math.round(picoLarga * 0.85 * 10) / 10);
      if (kmLarga < 2) kmLarga = 2;
    }
    var minLarga = Math.round(kmLarga * ritmoDe(p, 'larga'));
    if (tipo === 'larga') { }   // la larga no la topa el minuto diario
    var minCortas = 0;
    cortas.forEach(function (c) { if (c.tipo !== 'larga') minCortas += c.min; });
    // el volumen lo manda la semana: la larga se lleva su parte y las cortas el resto.
    // El tiempo se recalcula despues con el ritmo de cada tipo; si sale fuera de rango,
    // se ajusta el km, no se inventa un ritmo.
    var presupuesto = Math.round((volKm - kmLarga) * 10) / 10;
    cortas.forEach(function (c) {
      if (c.tipo === 'larga') { c.km = kmLarga; c.min = minLarga; return; }
      var r = ritmoDe(p, c.tipo);
      if (esCarrera) {   // calentamiento suelto antes de la carrera
        c.km = Math.max(1.5, Math.round(c.min / r * 10) / 10);
        return;
      }
      var parte = (minCortas > 0) ? presupuesto * (c.min / minCortas) : presupuesto / Math.max(1, dias - 1);
      // el tiempo manda: el km sale de los minutos que la persona tiene ese dia
      // el km del reparto manda; los minutos salen de ese km y se topan al tiempo del dia
      var mn = Math.min(tope, Math.max(15, Math.round(Math.max(1.5, Math.round(parte * 10) / 10) * r)));
      c.min = mn;
      c.km = Math.max(1.5, Math.round(mn / r * 10) / 10);
      // y si de ahi sale mas km del que toca, se queda el del reparto
      var kmParte = Math.max(1.5, Math.round(parte * 10) / 10);
      if (c.km > kmParte * 1.8) { c.km = Math.round(kmParte * 1.8 * 10) / 10; c.min = Math.max(15, Math.round(c.km * r)); }
    });
    var sumKm = 0, sumMin = 0;
    cortas.forEach(function (c) { if (c.tipo !== 'larga') { sumKm += c.km; sumMin += c.min; } });
    var totalKm;
    if (esCarrera) {
      // la semana de la carrera no suma entrenamiento: el km de la semana es la carrera
      // el km de la semana es la distancia de la carrera; las cortas son trote aparte
      totalKm = meta.km + Math.round(sumKm * 10) / 10;
    } else {
      sumKm += kmLarga;
      totalKm = Math.round(sumKm * 10) / 10;
    }
    var filas = cortas.map(function (c, ix) { return { i: ix + 1, tipo: c.tipo, km: c.km, min: c.min }; });
    var largoKm = kmLarga;
    // la semana de la carrera se cuenta como SU distancia mas los trotes de calentamiento
    semanas.push({ n: w, km: totalKm, larga: largoKm, filas: filas, descarga: (w % 4 === 0),
                   carrera: esCarrera ? meta.km : null });
  }
  var pico = 0;
  semanas.forEach(function (s) { if (s.km > pico) pico = s.km; });
  return { semanas: semanas, total: Math.round(pico * 10) / 10, techo: techo };
}

function diaTotal(tipos) { return tipos; }

// Minutos por km de referencia solo para prescribir tiempo; el ritmo real lo manda la FC.
// Se parte de un ritmo conservador por meta y se ajusta por nivel y por meta.
// El entrenamiento se prescribe en TIEMPO. Los minutos se eligen para que el km que salga de ahi
// no rebase lo que su cuerpo aguanta; nunca al reves.
function minDeSesion(tipo, largo) {
  var t = { larga: [30, 40, 50, 60, 75, 90, 105, 120, 135, 150],
            facil: [20, 25, 30, 35, 40, 45, 50, 55, 60, 65],
            regenerativo: [20, 25, 30, 30, 35, 35, 40, 40, 45, 45],
            calidad: [25, 28, 30, 32, 34, 36, 38, 40, 42, 45] }[tipo];
  return t[Math.max(0, Math.min(t.length - 1, largo))];
}

// Minutos por km de referencia: solo para saber si el tiempo propuesto es realista. El ritmo de la
// calle manda la FC (zona), no este numero.
function ritmoDe(p, tipo) {
  var base = { '5k': 7.4, '10k': 7.7, '21k': 8.1, '42k': 8.5 }[p.metaClave || '10k'] || 7.7;
  if (p.hist === 'constante') base -= 0.9;
  else if (p.hist === 'algo') base -= 0.3;
  if (p.imc && p.imc >= 30) base += 1.0;
  else if (p.imc && p.imc >= 27) base += 0.5;
  // la calidad se prescribe por FC y tiempo (series con trote entre medias): el ritmo
  // medio de esa sesion es el del rodaje, no el de una carrera
  if (tipo === 'larga') base += 0.4;
  else if (tipo === 'calidad') base -= 0.2;
  else if (tipo === 'regenerativo') base += 0.6;
  return Math.max(3.5, Math.round(base * 10) / 10);
}

function num(v) {
  if (v === null || v === undefined || v === '') return null;
  var x = parseFloat(String(v).replace(',', '.'));
  return isFinite(x) ? x : null;
}

function lunesDe(fecha) {
  var d = fecha instanceof Date ? fecha : desFecha(fecha);
  if (!d) d = new Date();
  var dow = d.getUTCDay();                 // 0 dom .. 6 sab
  var back = (dow + 6) % 7;                // dias desde el lunes
  return isoFecha(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - back)));
}

function esFecha(f) { return /^\d{4}-\d{2}-\d{2}$/.test(String(f || '')); }
function desFecha(f) {
  if (!esFecha(f)) return null;
  var q = String(f).split('-').map(Number);
  return new Date(Date.UTC(q[0], q[1] - 1, q[2]));
}
function isoFecha(d) { return d.toISOString().slice(0, 10); }
function hoyISO() {
  var d = new Date();
  return isoFecha(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())));
}

// Pone fecha a cada semana y a cada sesion (la larga cae en el ultimo dia de la semana).
function rellenar(plan, inicio) {
  var base = desFecha(inicio), out = [], w;
  for (w = 0; w < plan.semanas.length; w++) {
    var s = plan.semanas[w], o = {};
    for (var kk in s) if (s.hasOwnProperty(kk)) o[kk] = s[kk];
    o.fin = isoFecha(new Date(base.getTime() + (w * 7 + 6) * 86400000));
    o.filas = s.filas.map(function (f, idx) {
      var oo = {};
      for (var k2 in f) if (f.hasOwnProperty(k2)) oo[k2] = f[k2];
      oo.fecha = isoFecha(new Date(base.getTime() + (w * 7 + (idx === f.i - 1 ? f.i - 1 : idx)) * 86400000));
      return oo;
    });
    out.push(o);
  }
  return out;
}

  // Semana del plan que corresponde a una fecha. La semana 1 arranca el 9 nov 2026 (el plan del dueno);
  // un corredor creado despues arranca el lunes de la semana en que se dio de alta.
  var INICIO = Date.UTC(2026, 10, 9);
  function inicioDe(id) {
    var e = cargar(), pl = e.planes[id];
    if (pl && pl.inicio && esFecha(pl.inicio)) {
      var q = pl.inicio.split('-').map(Number);
      return Date.UTC(q[0], q[1] - 1, q[2]);
    }
    return INICIO;
  }
  function semanaDe(fecha, id) {
    if (!esFecha(fecha)) return null;
    var ini = id ? inicioDe(id) : INICIO;
    var p = fecha.split('-').map(Number);
    var dias = Math.floor((Date.UTC(p[0], p[1] - 1, p[2]) - ini) / 86400000);
    var n = Math.floor(dias / 7) + 1;
    var tope = 21;
    if (id) { var a = atleta(id); if (a && a.semanas && a.semanas.length) tope = a.semanas.length; }
    if (n < 1) return 1;
    return n > tope ? tope : n;
  }

  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  // Texto de la semana con el estilo que ya traia el plan: "9 al 15 Nov" o "9 - 15 nov".
  function rangoSemana(lunesISO, estilo) {
    var a = desFecha(lunesISO), b = new Date(a.getTime() + 6 * 86400000);
    var d1 = a.getUTCDate(), d2 = b.getUTCDate();
    var m1 = MESES[a.getUTCMonth()], m2 = MESES[b.getUTCMonth()];
    if (estilo === 'al') return d1 + ' al ' + d2 + ' ' + m2.charAt(0).toUpperCase() + m2.slice(1);
    return d1 + (m1 !== m2 ? ' ' + m1 : '') + ' - ' + d2 + ' ' + m2;
  }

  /* Mueve el plan al calendario de la carrera nueva SIN tocar lo que ya se corrio.
     Si sobran semanas hasta la carrera, se mete mantenimiento despues de cada descarga
     (mismo volumen que la semana previa, sin subir). Si faltan, se quitan semanas de
     construccion, nunca descargas ni taper. Las fechas de las semanas se reescriben. */
  function reajustarCarrera(id, carrera) {
    var a = atleta(id);
    if (!a) return { ok: false, error: 'atleta desconocido: ' + id };
    if (!esFecha(carrera)) return { ok: false, error: 'fecha de carrera invalida' };
    var lunes1 = isoFecha(new Date(inicioDe(id)));
    var dias = Math.floor((desFecha(carrera) - desFecha(lunes1)) / 86400000);
    if (dias < 0) return { ok: false, error: 'la carrera quedaria antes del arranque (' + lunes1 + ')' };
    var disp = Math.floor(dias / 7) + 1;
    var plantilla = a.semanas.map(function (s) {
      var o = {}; for (var k in s) if (s.hasOwnProperty(k)) o[k] = s[k]; return o;
    });
    var n = plantilla.length, hoy = semanaDe(hoyISO(), id) || 1, i, ss = plantilla.slice(), extra = 0, quitadas = 0;

    if (disp > n) {
      extra = disp - n;
      var puntos = [];
      plantilla.forEach(function (s, j) {
        if (j < 2 || j >= n - 3) return;                       // solo dentro de la construccion
        var k = Number(s.km) || 0, a1 = Number(plantilla[j - 1] && plantilla[j - 1].km) || 0;
        // descarga = la semana baja mas de 12 % contra la anterior (no basta la palabra en la nota)
        if (a1 && k && k < a1 * 0.88) puntos.push(j);
      });
      if (!puntos.length) puntos = [Math.max(1, Math.floor(n / 3))];
      var cola = {}, cuotaBase = Math.floor(extra / puntos.length), resto = extra % puntos.length;
      puntos.forEach(function (j, k) { cola[j] = cuotaBase + (k < resto ? 1 : 0); });
      ss = [];
      plantilla.forEach(function (s, j) {
        ss.push(s);
        var q = cola[j] || 0, prev = plantilla[j - 1] || s;
        for (var t = 0; t < q; t++) {
          ss.push({ n: 0, km: prev.km, larga: prev.larga, calidad: 'sin calidad',
                    nota: 'Mantenimiento: repite el volumen de la semana anterior sin subir; nada nuevo.' });
        }
      });
    } else if (disp < n) {
      quitadas = n - disp;
      // candidatas: construccion sin descargas, despues de la semana en curso y antes del taper
      var cand = [];
      ss.forEach(function (s, j) {
        if (j < hoy || j >= n - 3) return;          // no se toca lo corrido, ni el taper, ni la carrera
        var k = Number(s.km) || 0, a1 = Number(ss[j - 1] && ss[j - 1].km) || 0;
        if (a1 && k && k < a1 * 0.88) return;       // las descargas se respetan
        cand.push(j);
      });
      if (cand.length < quitadas) {
        return { ok: false, error: 'no caben: con la carrera el ' + carrera + ' sobran ' + (n - disp) +
                 ' semanas y solo hay ' + cand.length + ' de construccion que se puedan quitar sin romper descargas ni taper' };
      }
      var fuera = cand.slice(cand.length - quitadas);
      ss = plantilla.filter(function (s, j) { return fuera.indexOf(j) < 0; });
    }

    var estilo = / al /i.test(String(plantilla[0].fechas || '')) ? 'al' : 'dash';
    var nuevas = ss.map(function (s, j) {
      var o = {}; for (var k in s) if (s.hasOwnProperty(k)) o[k] = s[k];
      o.n = j + 1;
      o.fechas = rangoSemana(isoFecha(new Date(desFecha(lunes1).getTime() + j * 7 * 86400000)), estilo);
      return o;
    });
    // la carrera queda en la ultima semana, con su nota y su fecha
    var ult = nuevas[nuevas.length - 1];
    if (/carrera/i.test(String(ult.nota || ''))) ult.nota = 'CARRERA ' + carrera;

    var e = cargar();
    e.planes[id] = e.planes[id] || {};
    e.planes[id].inicio = lunes1;
    e.planes[id].semanas = nuevas;
    e.planes[id].reajuste = { cuando: new Date().toISOString(), carrera: carrera,
                              antes: a.carrera || null, extra: extra, quitadas: quitadas };
    if (!guardar(e)) return { ok: false, error: 'no se pudo guardar' };
    var riesgo = null;
    if (nuevas.length < 14) {
      riesgo = 'Con ' + nuevas.length + ' semanas no alcanza para preparar un maraton completo: ' +
               'o mueves la carrera mas lejos, o la corres con meta de terminarla caminando.';
    }
    return { ok: true, carrera: carrera, inicio: lunes1, semanas: nuevas.length,
             extra: extra, quitadas: quitadas, semana_hoy: hoy, riesgo: riesgo,
             primera: nuevas[0].fechas, ultima: nuevas[nuevas.length - 1].fechas };
  }

  // La fecha guardada en el perfil y el calendario del plan tienen que cuadrar. Si el usuario
  // cambio la carrera en otro telefono, o entro antes de que existiera el reajuste, aqui se
  // pone al dia una sola vez. Sin esto la app sigue contando la semana 1 para siempre.
  var _reconciliando = {};
  function reconciliaCarrera(id) {
    if (_reconciliando[id]) return null;
    var e = cargar(), p = e.perfiles && e.perfiles[id];
    if (!p || !p.carrera || !esFecha(p.carrera)) return null;
    var a = atleta(id);
    if (!a || !a.semanas || !a.semanas.length) return null;
    var lunes1 = desFecha(isoFecha(new Date(inicioDe(id))));
    var desde = lunes1.getTime() + (a.semanas.length - 1) * 7 * 86400000;
    var hasta = desde + 6 * 86400000;
    var t = desFecha(p.carrera).getTime();
    if (t >= desde && t <= hasta) return null;      // ya cae en la ultima semana: nada que hacer
    _reconciliando[id] = 1;
    try { return reajustarCarrera(id, p.carrera); }
    finally { delete _reconciliando[id]; }
  }

  // Perfil efectivo: lo del vault, con encima lo que la persona haya ajustado en su telefono.
  // Asi la app se puede pasar a otra persona sin heredar el nombre ni la FC de quien la copio.
  function atleta(id) {
    var e = cargar();
    var b = PLANES_BASE.atletas[id] || e.planes[id], p = e.perfiles[id];
    if (!b) return null;
    var o = {}, k;
    for (k in b) if (b.hasOwnProperty(k)) o[k] = b[k];
    // El plan puede haberse reajustado a otra fecha de carrera: esas semanas mandan
    // sobre la plantilla del vault, porque llevan el calendario y los n ya reordenados.
    var pl = e.planes[id];
    if (PLANES_BASE.atletas[id] && pl && pl.semanas && pl.semanas.length) o.semanas = pl.semanas;
    if (pl && pl.inicio) o.inicio = pl.inicio;
    if (p) {
      ['nombre', 'edad', 'fcmax', 'fc_reposo', 'meta', 'carrera', 'notas'].forEach(function (c) {
        if (p[c] !== undefined && p[c] !== null && p[c] !== '') o[c] = p[c];
      });
      // Vaciado a proposito: carrera, meta y notas se pueden dejar en blanco y no deben volver al plan base.
      ['carrera', 'meta', 'notas', 'fc_reposo'].forEach(function (c) {
        if (p[c] === null || p[c] === '') o[c] = null;
      });
    }
    o.zonas = zonasDe(id);
    return o;
  }

  function filaSemana(id, n) {
    var ss = atleta(id).semanas, i;
    for (i = 0; i < ss.length; i++) if (ss[i].n === n) return ss[i];
    return null;
  }

  /* -------------------------------------------------------------- arranque */
  // Puerta 3: #agent=<base64url del JSON exportado>
  function leerHash() {
    try {
      var h = (global.location && global.location.hash) || '';
      var m = /(?:^#|[#&])agent=([A-Za-z0-9\-_]+)/.exec(h);
      if (!m) return null;
      var b = m[1].replace(/-/g, '+').replace(/_/g, '/');
      while (b.length % 4) b += '=';
      var txt = decodeURIComponent(escape(atob(b)));
      var obj = JSON.parse(txt);
      return obj;
    } catch (e) { return null; }
  }



  /* ==================================================== revisar la semana
     Jonah pidio que el coach revise si hay que reajustar. Esta funcion SOLO calcula que cambiar
     y por que, a partir de lo que de verdad se corrio. No mueve el plan: para eso se pide aparte.
     Criterios (los mismos del club, para que un corredor de 10 km no entrene como uno de maraton):
       - si cerro la semana, la siguiente se queda como esta;
       - si falto mas de la mitad del volume, no se sube aunque tocara subir;
       - si encadeno dos semanas cortas, se baja ~10 % y se deja explicado;
       - si ya trae una molestia anotada o un pulso alto de mas, se quita la calidad y se cambia por suave;
       - en la semana de la carrera no se toca nada;
       - si venia cumpliendo y la siguiente era descarga, se respeta la descarga.
     Todo con numeros que existen: sin % de cumplimiento inventado ni promesas de tiempo. */

  function tiposDeSemana(id, n) {
    var a = atleta(id), out = {};
    if (!a || !a.semanas) return out;
    for (var i = 0; i < a.semanas.length; i++) {
      if (a.semanas[i].n !== n || !a.semanas[i].filas) continue;
      a.semanas[i].filas.forEach(function (f) { out[f.tipo] = 1; });
    }
    return out;
  }

  function revisarSemana(id, n) {
    var a = atleta(id), e = cargar();
    if (!a || !a.semanas) return { ok: false, error: 'ese corredor no tiene plan' };
    var sem = null;
    a.semanas.forEach(function (s) { if (s.n === n) sem = s; });
    if (!sem) return { ok: false, error: 'esa semana no esta en el plan' };
    var reg = (e.registro[id] || []).filter(function (s) { return semanaDe(s.fecha, id) === n; });
    var km = 0, tipos = {}, fc = [], dolores = [], dias = {};
    reg.forEach(function (s) {
      // El enfriamiento se guarda, pero no es volumen de carrera ni una sesion mas del dia.
      if (s.tipo !== 'enfriamiento') { km += parseFloat(s.km) || 0; dias[s.fecha] = 1; }
      tipos[s.tipo] = (tipos[s.tipo] || 0) + 1;
      if (s.fc_media) fc.push(parseFloat(s.fc_media));
      if (s.molestia) dolores.push(s.molestia);
    });
    var pct = sem.km ? Math.round(km / sem.km * 100) : 0;
    var sig = null;
    a.semanas.forEach(function (s) { if (s.n === n + 1) sig = s; });

    var cambios = [], razones = [];
    if (sem.carrera) {
      razones.push('Es la semana de la carrera: no se mueve.');
      cambios.push('dejar');
    } else if (!Object.keys(dias).length) {
      razones.push('No hay sesiones anotadas de esa semana.');
      cambios.push('esperar');
    } else if (dolores.length) {
      razones.push('Hay una molestia anotada (' + dolores[0] + '): primero se cuida eso.');
      cambios.push('quitar_calidad');
      cambios.push('bajar_volumen');
    } else if (pct < 50) {
      razones.push('Se corrieron ' + Math.round(km * 10) / 10 + ' de ' + sem.km + ' km (' + pct + ' %): no se sube.');
      cambios.push('repetir');
    } else if (pct < 80) {
      razones.push('Se corrio el ' + pct + ' % de la semana: la siguiente no sube, se queda igual.');
      cambios.push('igual');
    } else if (sig && sig.descarga) {
      razones.push('Se cerro la semana (' + pct + ' %) y la siguiente es descarga: se respeta la descarga.');
      cambios.push('dejar');
    } else if (sig && !sig.carrera) {
      razones.push('Se cerro la semana (' + pct + ' %): la siguiente sube como estaba previsto.');
      cambios.push('subir');
    } else if (sig && sig.carrera) {
      razones.push('Sigue la semana de la carrera: se llega descansado, sin meter carga.');
      cambios.push('dejar');
    } else {
      razones.push('Era la ultima semana del plan.');
      cambios.push('dejar');
    }
    if (fc.length && a.fcmax) {
      var tope = Math.round(a.fcmax * 0.9), alta = Math.max.apply(null, fc);
      if (alta > tope) {
        razones.push('Hubo un dia a ' + alta + ' ppm, arriba del ' + tope + ': lo suave tiene que ir suave.');
        if (cambios.indexOf('quitar_calidad') < 0 && !sem.carrera) cambios.push('quitar_calidad');
      }
    }
    return {
      ok: true, semana: n, plan_km: sem.km, hecho_km: Math.round(km * 10) / 10, pct: pct,
      sesiones: Object.keys(dias).length, tipos: tipos, cambios: cambios, razones: razones,
      siguiente: sig ? { semana: sig.n, km: sig.km, descarga: !!sig.descarga, carrera: !!sig.carrera } : null
    };
  }

  // Como se reparte una semana que se queda igual: si la larga no se hizo, el peso vuelve ahi.
  function repartirSemana(id, n) {
    var r = revisarSemana(id, n);
    if (!r.ok) return r;
    var a = atleta(id), sem = null;
    a.semanas.forEach(function (s) { if (s.n === n) sem = s; });
    var filas = (sem.filas || []).map(function (f) { return { tipo: f.tipo, km: f.km, min: f.min }; });
    if (r.cambios.indexOf('quitar_calidad') >= 0) {
      filas = filas.map(function (f) {
        return f.tipo === 'calidad' ? { tipo: 'facil', km: f.km, min: f.min } : f;
      });
    }
    if (r.cambios.indexOf('bajar_volumen') >= 0 || r.cambios.indexOf('repetir') >= 0) {
      filas = filas.map(function (f) {
        return { tipo: f.tipo, km: Math.round(f.km * 0.9 * 10) / 10, min: Math.max(15, Math.round(f.min * 0.9)) };
      });
    }
    var total = 0;
    filas.forEach(function (f) { total += f.km; });
    return { ok: true, semana: n, cambios: r.cambios, razones: r.razones,
             filas: filas, km: Math.round(total * 10) / 10 };
  }


  /* ==================================================== plan con un modelo en la nube
     Para quien abre esta app sin coach en casa: el plan lo ajusta un modelo al que la persona
     le pone su cuenta y su llave. La app NO manda el nombre ni el historial completo: manda la
     semana que corrio y el plan resumido. Y no le cree: lo que regrese se filtra con las mismas
     reglas de `revisarSemana`, que son las que mandan.

     Lo que esta funcion nunca hace: cambiar el plan guardado por su cuenta. Devuelve la propuesta
     y quien la ve decide guardarla. */

  var API_LLAVE = 'maraton.ia.llave';
  var API_MODELO = 'maraton.ia.modelo';

  function iaLlave(v) {
    if (v === undefined) return leerLlave();
    var k = String(v || '').trim();
    try { k ? localStorage.setItem(API_LLAVE, k) : localStorage.removeItem(API_LLAVE); } catch (e) { }
    return !!k;
  }
  function leerLlave() {
    try { return localStorage.getItem(API_LLAVE) || ''; } catch (e) { return ''; }
  }
  function iaModelo(v) {
    if (v === undefined) { try { return localStorage.getItem(API_MODELO) || ''; } catch (e) { return ''; } }
    var m = String(v || '').trim();
    try { m ? localStorage.setItem(API_MODELO, m) : localStorage.removeItem(API_MODELO); } catch (e) { }
    return !!m;
  }

  // Lo que sale del telefono: lo justo para que el modelo entienda la semana. Sin nombre, sin correo.
  function cargaParaModelo(id, n) {
    var e = cargar(), a = atleta(id) || e.planes[id] || null;
    if (!a || !a.semanas) return null;
    var sem = null, sig = null;
    a.semanas.forEach(function (s) {
      if (s.n === n) sem = s;
      if (s.n === n + 1) sig = s;
    });
    if (!sem) return null;
    var reg = (e.registro[id] || []).filter(function (s) { return semanaDe(s.fecha, id) === n; })
      .map(function (s) {
        return { tipo: s.tipo, km: parseFloat(s.km) || 0, min: parseFloat(s.min) || 0,
                 fc_media: s.fc_media || null, fc_max: s.fc_max || null,
                 molestia: s.molestia || null };
      });
    return {
      meta: { distancia_km: (a.semanas[a.semanas.length - 1] || {}).km || null, semanas_plan: a.semanas.length,
              fcmax: a.fcmax || null, fc_reposo: a.fc_reposo || null, dias_por_semana: a.dias || 4 },
      semana: n, plan_km: sem.km, larga: sem.larga,
      filas: (sem.filas || []).map(function (f) { return { tipo: f.tipo, km: f.km, min: f.min }; }),
      corrido: reg,
      siguiente: sig ? { semana: sig.n, km: sig.km, larga: sig.larga, descarga: !!sig.descarga, carrera: !!sig.carrera,
                         filas: (sig.filas || []).map(function (f) { return { tipo: f.tipo, km: f.km, min: f.min }; }) } : null,
      reglas: ['no mas de 20 % arriba de la semana anterior', 'si el maximo paso del 90 % de la FC maxima, no sube',
               'con molestia, se queda igual o baja y sin calidad', 'la semana de la carrera no se toca',
               'la larga no pasa del tope de la distancia']
    };
  }

  function promptDePlan(carga) {
    return 'Eres entrenador de carrera. Con estos datos, di si la semana siguiente se queda igual, sube ' +
      'o baja, y devuelve SOLO el JSON con las filas de esa semana: ' +
      '{"semana":N,"km":X,"larga":Y,"filas":[{"tipo":"facil|calidad|larga|regenerativo|fuerza","km":X,"min":M}],"nota":"una frase"}. ' +
      'La nota va dirigida al corredor, en segunda persona, sin prometer tiempos. Datos: ' + JSON.stringify(carga);
  }

  var PROVEEDOR = 'maraton.ia.proveedor';

  // Quien no paga un plan tampoco tiene por que pelear con esto: se elige el proveedor y ya.
  // Gemini y Groq dan llave gratis sin tarjeta, y son los dos que se ofrecen.
  var PROVEEDORES = {
    openai: { nombre: 'OpenAI', url: 'https://api.openai.com/v1/chat/completions', modelo: 'gpt-4o-mini', llave: 'sk-…' },
    gemini: { nombre: 'Google Gemini (gratis)', url: 'https://generativelanguage.googleapis.com/v1beta', modelo: 'gemini-3.6-flash', llave: 'AIza…' },
    groq: { nombre: 'Groq (gratis)', url: 'https://api.groq.com/openai/v1/chat/completions', modelo: 'openai/gpt-oss-20b', llave: 'gsk_…' },
    otro: { nombre: 'Otro (compatible con OpenAI)', url: '', modelo: '', llave: '…' }
  };

  function iaProveedor(v) {
    if (v === undefined) {
      try {
        var g = localStorage.getItem(PROVEEDOR);
        if (g && PROVEEDORES[g]) return g;
        // sin nada guardado: si la llave parece de Google, es Gemini
        var k = leerLlave();
        if (/^AIza/.test(k)) return 'gemini';
        if (/^gsk_/.test(k)) return 'groq';
        return 'openai';
      } catch (e) { return 'openai'; }
    }
    if (!PROVEEDORES[v]) return false;
    try { localStorage.setItem(PROVEEDOR, v); } catch (e) { }
    return true;
  }

  // Gemini tiene su propio formato: no es compatible con OpenAI y hay que hablarle como es.
  function pedirGemini(llave, url, modelo, prompt) {
    var cuerpo = {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' }
    };
    return fetch(String(url).replace(/\/$/, '') + '/models/' + encodeURIComponent(modelo) + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': llave },
      body: JSON.stringify(cuerpo)
    }).then(function (r) {
      if (r.status === 400 || r.status === 403) return { ok: false, error: 'la llave de Google no sirve o no tiene permiso (revisa que sea de AI Studio)' };
      if (r.status === 429) return { ok: false, error: 'se acabo la cuota gratis por hoy; prueba mañana o pon otra llave' };
      if (!r.ok) return { ok: false, error: 'Google respondio ' + r.status };
      return r.json();
    }).then(function (j) {
      if (!j) return { ok: false, error: 'Google no contesto' };
      if (j.ok === false) return j;
      var partes = ((((j.candidates || [])[0] || {}).content) || {}).parts || [];
      var txt = partes.map(function (p) { return p.text || ''; }).join('');
      if (!txt) return { ok: false, error: 'Google no devolvio texto' };
      return txt;
    });
  }

  function pedirCompatible(llave, url, modelo, prompt) {
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + llave },
      body: JSON.stringify({
        model: modelo, temperature: 0.2,
        messages: [{ role: 'user', content: prompt }]
      })
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) return { ok: false, error: 'la llave no sirve para ese proveedor' };
      if (r.status === 429) return { ok: false, error: 'se acabo la cuota gratis por hoy; prueba mañana o pon otra llave' };
      if (!r.ok) return { ok: false, error: 'el modelo respondio ' + r.status };
      return r.json();
    }).then(function (j) {
      if (!j || j.ok === false) return j;
      var txt = ((((j.choices || [])[0] || {}).message) || {}).content || '';
      if (!txt) return { ok: false, error: 'el modelo no devolvio texto' };
      return txt;
    });
  }

  // Llama a un endpoint compatible con OpenAI (OpenAI, Groq, DeepSeek, un Ollama local...) o a Gemini.
  function pedirPlanIA(id, n, o) {
    o = o || {};
    var carga = cargaParaModelo(id, n);
    if (!carga) return Promise.resolve({ ok: false, error: 'esa semana no esta en el plan' });
    var prov = o.proveedor || iaProveedor();
    var P = PROVEEDORES[prov] || PROVEEDORES.openai;
    var llave = o.llave || leerLlave();
    var url = String(o.url || P.url);
    var modelo = o.modelo || iaModelo() || P.modelo;
    if (!llave && !/127\.0\.0\.1|localhost/.test(url)) {
      return Promise.resolve({ ok: false, error: 'falta la llave del modelo' });
    }
    var esGemini = prov === 'gemini' || /generativelanguage\.googleapis\.com/.test(url);
    if (esGemini) {
      return pedirGemini(llave, url, modelo, promptDePlan(carga)).then(function (r) {
        if (r && r.ok === false) return r;            // el que fallo ya trae su error
        if (typeof r !== 'string') return { ok: false, error: 'Google devolvio algo que no es texto' };
        return filtrarPlanIA(r, id, n);
      }).catch(function () { return { ok: false, error: 'no se pudo preguntar al modelo' }; });
    }
    var cuerpo = {
      model: modelo, temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: promptDePlan(carga) }]
    };
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + llave },
      body: JSON.stringify(cuerpo)
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) return { ok: false, error: 'la llave no sirve para ese proveedor' };
      if (r.status === 429) return { ok: false, error: 'se acabo la cuota gratis por hoy; prueba mañana o pon otra llave' };
      if (!r.ok) return { ok: false, error: 'el modelo respondio ' + r.status };
      return r.json();
    }).then(function (j) {
      if (!j) return { ok: false, error: 'el modelo no contesto' };
      if (j.ok === false) return j;
      var txt = ((((j.choices || [])[0] || {}).message) || {}).content || '';
      if (!txt) return { ok: false, error: 'el modelo no devolvio texto' };
      return filtrarPlanIA(txt, id, n);
    }).catch(function (e) { return { ok: false, error: 'no se pudo preguntar al modelo' }; });
  }

  // Nada del modelo entra sin pasar por aqui. Si no cuadra, se descarta entero.
  function filtrarPlanIA(respuesta, id, n) {
    var j = respuesta;
    if (typeof respuesta === 'string') {
      var txt = respuesta.trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
      try { j = JSON.parse(txt); } catch (e) { return { ok: false, error: 'el modelo no devolvio JSON' }; }
    }
    if (!j || typeof j !== 'object') return { ok: false, error: 'el modelo no devolvio JSON' };
    var filas = j.filas || j.semanas && j.semanas[0] && j.semanas[0].filas;
    if (!filas || !filas.length) return { ok: false, error: 'el modelo no devolvio sesiones' };
    var a = atleta(id) || cargar().planes[id] || { semanas: [] }, sem = null;
    (a.semanas || []).forEach(function (s) { if (s.n === n) sem = s; });
    if (!sem) return { ok: false, error: 'esa semana no esta en el plan' };
    var TIPOS_OK = ['facil', 'calidad', 'larga', 'regenerativo', 'fuerza', 'carrera', 'otro'];
    var limpio = [], total = 0, largas = 0;
    for (var i = 0; i < filas.length; i++) {
      var f = filas[i] || {}, km = parseFloat(f.km), min = parseFloat(f.min);
      if (!(km > 0) || km > 60 || !(min > 0) || min > 400) return { ok: false, error: 'el modelo devolvio km o minutos imposibles' };
      var tipo = String(f.tipo || 'facil').toLowerCase();
      if (TIPOS_OK.indexOf(tipo) < 0) tipo = 'facil';
      if (tipo === 'larga') largas++;
      limpio.push({ tipo: tipo, km: Math.round(km * 10) / 10, min: Math.round(min) });
      total += km;
    }
    if (largas > 1) return { ok: false, error: 'el modelo puso mas de una tirada larga' };
    // el tope de volumen es un numero, no una opinion: si lo pasa, no se usa
    var tope = sem.km * 1.2;
    if (total > tope + 0.05) return { ok: false, error: 'el modelo subio el volumen arriba del 20 %' };
    if (total < sem.km * 0.4) return { ok: false, error: 'el modelo recorto la semana de mas' };
    return { ok: true, semana: n, km: Math.round(total * 10) / 10,
             larga: (function () { var l = 0; limpio.forEach(function (f) { if (f.tipo === 'larga') l = f.km; }); return l; })(),
             filas: limpio, nota: String(j.nota || '').slice(0, 220), fuente: 'modelo' };
  }


  /* ------------------------------------------------------------------- API */
  var Agente = {

    version: VERSION,

    /* ---------------------------------------------------------------- corredores
       El plan es de cada quien. `PLANES_BASE` es la plantilla que genera el vault
       (jonah, yuli) y encima viven los corredores creados aqui, cada uno con sus
       21 semanas, su registro y su perfil. Un lugar puede estar vacio («Atleta»). */
    corredores: function () {
      var e = cargar(), out = [], k;
      for (k in PLANES_BASE.atletas) if (PLANES_BASE.atletas.hasOwnProperty(k)) {
        if (e.salida && e.salida[k] === false) continue;   // se quito de la barra a proposito
        var a = atleta(k);
        out.push({ id: k, nombre: a.nombre, fcmax: a.fcmax, fc_reposo: a.fc_reposo, zonas: a.zonas,
                   carrera: a.carrera, meta: a.meta, base: true, plantilla: true, registros: e.registro[k].length,
                   semanas: a.semanas.length, oculto: false });
      }
      for (k in e.planes) if (e.planes.hasOwnProperty(k)) {
        // `planes` tambien guarda el plan reajustado de la plantilla (jonah, yuli). Esos
        // ya salieron arriba: sin este salto la barra mostraba a Jonah dos veces.
        if (PLANES_BASE.atletas.hasOwnProperty(k)) continue;
        var b = atleta(k);
        out.push({ id: k, nombre: b.nombre || k, fcmax: b.fcmax || null, fc_reposo: b.fc_reposo, zonas: b.zonas,
                   carrera: b.carrera, meta: b.meta, base: false, plantilla: false, registros: e.registro[k].length,
                   semanas: b.semanas.length, oculto: false });
      }
      return { ok: true, corredores: out, salida: e.salida };
    },

    // ¿Este lugar sale en la barra? Sirve para poder elegir a los dos aunque uno este oculto.
    salida: function (id) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var e = cargar();
      return { ok: true, id: id, visible: !(e.salida && e.salida[id] === false), salida: e.salida };
    },

    // Muestra u oculta un lugar en la barra sin borrarle nada: el plan, el perfil y el registro siguen.
    // Se guarda explicito porque si el dueño apaga los dos para prestar el telefono, la plantilla no
    // debe reaparecer sola al recargar.
    mostrar: function (id, visible) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var e = cargar();
      var s = e.salida || { jonah: true, yuli: true };
      s[id] = !(visible === false || visible === 0 || visible === 'no');
      e.salida = s;
      if (!guardar(e)) return { ok: false, error: 'no se pudo guardar' };
      avisar();
      return { ok: true, id: id, visible: s[id], salida: s };
    },

    // Alta de un corredor propio. Sin `id` se arma con el nombre; sin plan copia el de `copiarDe`.
    // Alta de corredor. Dos caminos:
    //   - con objetivo: el plan se ARMA con sus datos (semilla), no se copia el del dueno;
    //   - sin objetivo: se copia un plan de 21 semanas existente (compatibilidad con lo de antes).
    crearCorredor: function (o) {
      o = o || {};
      var nombre = String(o.nombre || '').trim();
      if (nombre.length < 2) return { ok: false, error: 'el nombre necesita al menos 2 letras' };
      var id = (o.id || nombre).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
                 .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
      if (!id) return { ok: false, error: 'no se pudo armar el id con ese nombre' };
      var e = cargar();
      if (idValido(id)) return { ok: false, error: 'ya existe el corredor ' + id };
      var plan, semanas, total, objetivo = null, base = false;
      if (o.objetivo) {
        var sem = Agente.semilla({
          id: id, nombre: nombre, objetivo: o.objetivo, inicio: o.inicio,
          kg: o.kg, cm: o.cm, edad: o.edad, fcmax: o.fcmax, fc_reposo: o.fc_reposo,
          historial: o.historial, conversacion: o.conversacion, dias: o.dias, min: o.min,
          molestias: o.molestias
        });
        if (!sem.ok) return { ok: false, error: sem.error, faltan: sem.faltan || [] };
        semanas = sem.semanas; total = sem.km_declarado; objetivo = sem.objetivo;
        base = !!sem.base;
      } else {
        var origen = null;
        if (o.copiarDe) {
          origen = e.planes[o.copiarDe] || PLANES_BASE.atletas[o.copiarDe];
          if (!origen) return { ok: false, error: 'no existe el plan a copiar: ' + o.copiarDe };
        } else origen = PLANES_BASE.atletas.jonah;
        semanas = JSON.parse(JSON.stringify(origen.semanas || []));
        if (semanas.length !== 21) return { ok: false, error: 'el plan a copiar no tiene 21 semanas' };
        total = origen.km_declarado || null;
      }
      plan = {
        nombre: nombre, edad: num(o.edad) ? Math.round(o.edad) : null,
        fcmax: num(o.fcmax) ? Math.round(o.fcmax) : (num(o.edad) ? Math.round(208 - 0.7 * num(o.edad)) : null),
        fc_reposo: num(o.fc_reposo) ? Math.round(o.fc_reposo) : null,
        kg: num(o.kg), cm: num(o.cm),
        carrera: o.carrera || null, meta: o.meta || null, notas: o.notas || /^\s*$/.test(String(o.molestias || '')) === false ? o.molestias : (o.notas || null),
        objetivo: objetivo, base: base,
        dias: num(o.dias) ? Math.round(o.dias) : null, min: num(o.min) ? Math.round(o.min) : null,
        inicio: o.inicio || semanas[0] && semanas[0].fin ? (semanas[0].fecha || null) : null,
        semanas_total: semanas.length,
        semanas: semanas, km_declarado: total
      };
      if (!plan.inicio) {
        // el plan trae fecha en las filas; si no, arranca el lunes de esta semana
        var primera = semanas[0] && semanas[0].filas && semanas[0].filas[0];
        plan.inicio = (primera && primera.fecha) || lunesDe(hoyISO());
      }
      e.planes[id] = plan;
      e.registro[id] = []; e.ajustes[id] = [];
      if (o.perfil !== false) e.perfiles[id] = { nombre: nombre };
      // La plantilla (Jonah, Yuli) es de quien compro la app; en una copia que se presta o se empieza
      // de cero, se apaga sola la primera vez que aparece un corredor propio. No se borra nada: se
      // puede volver a encender en Ajustes.
      var suyos = Object.keys(e.planes).filter(function (k) { return !PLANES_BASE.atletas[k]; });
      if (suyos.length === 1) e.salida = { jonah: false, yuli: false };
      if (!guardar(e)) return { ok: false, error: 'no se pudo guardar' };
      avisar();
      return { ok: true, id: id, nombre: nombre, objetivo: objetivo, base: base,
               inicio: plan.inicio, semanas_total: semanas.length, km_declarado: total,
               corredor: Agente.leer(id).atleta };
    },

    // Guarda el plan de un corredor (las 21 semanas) para que no se pierda al recargar.
    // El vault sigue siendo la fuente de verdad del plan de Jonah y de Yuli.
    guardarPlan: function (id, semanas) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      if (!Array.isArray(semanas) || semanas.length !== 21) return { ok: false, error: 'faltan semanas: se esperan 21' };
      var e = cargar();
      if (!e.planes[id]) return { ok: false, error: 'ese corredor no tiene plan propio (es plantilla del vault)' };
      e.planes[id].semanas = semanas.slice();
      guardar(e); avisar();
      return { ok: true, semanas: e.planes[id].semanas.length };
    },

    borrarCorredor: function (id) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var e = cargar();
      if (!e.planes[id]) return { ok: false, error: 'ese corredor es plantilla del vault: no se borra desde la app' };
      delete e.planes[id]; delete e.perfiles[id];
      e.registro[id] = []; e.ajustes[id] = [];
      guardar(e); avisar();
      return { ok: true, borrado: id };
    },

    atletas: function () {
      var out = [], k;
      for (k in PLANES_BASE.atletas) if (PLANES_BASE.atletas.hasOwnProperty(k)) {
        var a = atleta(k);
        out.push({ id: k, nombre: a.nombre, fcmax: a.fcmax, edad: a.edad, meta: a.meta });
      }
      return { ok: true, atletas: out };
    },

    // Estado completo de un atleta: lo que un agente necesita para decidir.
    leer: function (id) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      reconciliaCarrera(id);
      var a = atleta(id), e = cargar();
      return {
        ok: true,
        atleta: { id: id, nombre: a.nombre, edad: a.edad, fcmax: a.fcmax, fc_reposo: a.fc_reposo,
                  zonas: a.zonas, carrera: a.carrera, meta: a.meta },
        semanas: a.semanas,
        registro: e.registro[id].slice().sort(function (x, y) { return x.fecha < y.fecha ? -1 : 1; }),
        ajustes: e.ajustes[id].slice(),
        km_declarado: a.km_declarado
      };
    },

    zonas: function (id) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var a = atleta(id);
      return { ok: true, fcmax: a.fcmax, fc_reposo: a.fc_reposo, modo: a.zonas.__modo || 'pct', zonas: a.zonas };
    },

    revisarSemana: revisarSemana,
    pedirPlanIA: pedirPlanIA,
    // La carga que saldria al modelo, para poder revisarla sin llamar a nadie.
    _carga: cargaParaModelo,
    filtrarPlanIA: filtrarPlanIA,
    iaLlave: iaLlave,
    iaModelo: iaModelo,
    iaProveedor: iaProveedor,
    proveedores: PROVEEDORES,
    repartirSemana: repartirSemana,

    // Fuerza paso a paso: lo que la ficha resume en una linea y aqui se explica.
    // Dos sesiones alternas (A piernas, B estabilidad y core) y el aviso de cuando no se hace.
    fuerzaPlan: function (dia) {
      var d = num(dia) ? 'A' : (String(dia || '').toUpperCase() === 'B' ? 'B' : 'A');
      var A = [
        ['Sentadilla', '3x8-10', 'Pies al ancho de hombros, espalda recta, baja hasta que el muslo quede paralelo al piso. Rodilla en línea con el pie, no hacia dentro. Peso: mancuerna al pecho o solo el cuerpo.'],
        ['Peso muerto rumano', '3x8', 'Piernas casi rectas, cadera atrás, la barra o mancuernas rozan el muslo. Sientes el estirón en el corva, no en la espalda baja.'],
        ['Zancada', '2x10 por pierna', 'Paso largo, rodilla de atrás baja al piso sin tocar. Torso erguido; si se va hacia adelante, el paso es corto.'],
        ['Puente de glúteo', '3x12', 'Tumbado, talones cerca del glúteo, sube la cadera hasta una línea recta hombro-cadera-rodilla. Aprieta el glúteo arriba, no arquear la espalda.'],
        ['Subida al cajón', '2x8 por pierna', 'Cajón o escalón fijo a la altura de la rodilla. Sube empujando con la pierna de arriba; baja controlado, sin dejarse caer.'],
        ['Elevación de talón', '3x15', 'De pie en el borde de un escalón, sube los talones despacio, aguanta 1 s arriba, baja hasta sentir el estirón.']
      ];
      var B = [
        ['Plancha frontal', '3x30-45 s', 'Codos bajo los hombros, cuerpo en línea recta, glúteo y abdomen apretados. Si se hunde la cadera, se corta el tiempo: cuenta la forma, no el reloj.'],
        ['Plancha lateral', '2x20-30 s por lado', 'De costado sobre el antebrazo, cadera arriba. Si se cae la cadera, baja a rodillas apoyadas.'],
        ['Pájaro-perro', '2x10 por lado', 'Cuatro puntos, extiende brazo y pierna contrarios sin arquear la espalda. Lento; el punto es no moverse del eje.'],
        ['Trabajo en un pie', '2x30 s por lado', 'De pie, un pie en el aire, mirada al frente; si es fácil, con ojos cerrados. Es lo que protege el tobillo en las cuestas.'],
        ['Movilidad de tobillo', '2x10 por lado', 'Rodilla hacia la pared con el talón pegado al piso; la distancia al muro marca tu movilidad real.'],
        ['Movilidad de cadera', '2x8 por lado', 'Zancada con rodilla en el piso, empuja la cadera hacia adelante y aguanta 5 s sin girar la pelvis.']
      ];
      var e = d === 'A' ? A : B;
      return {
        ok: true, dia: d,
        titulo: d === 'A' ? 'Fuerza A · piernas y cadera' : 'Fuerza B · estabilidad y core',
        resumen: d === 'A' ? '20-30 min después de correr, nunca antes' : '15-20 min después de correr, nunca antes',
        reglas: [
          'Va AL FINAL de una salida, no como día aparte.',
          'Nunca el día antes de la tirada larga ni en la semana de la carrera (ahí baja a una sesión suave).',
          'Empieza con peso que te deje 2-3 repeticiones en reserva; sube la carga antes que las repeticiones.',
          'Dolor que irradia, pinchazo o que despierta de noche: se suspende y se consulta, no se aguanta.'
        ],
        ejercicios: e.map(function (x) { return { nombre: x[0], dosis: x[1], como: x[2] }; })
      };
    },

    // Personaliza el lugar 1 o 2 para otra persona (el caso "le paso la app a mi hermano").
    // Cambiar la FC maxima recalcula las cinco zonas; cambiar el nombre no toca nada mas.
    perfil: function (id, campos) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      if (!campos || typeof campos !== 'object') return { ok: false, error: 'falta el perfil' };
      var e = cargar();
      var p = e.perfiles[id] || {};
      var carreraAntes = p.carrera || null;   // para deshacer si el plan no cabe con la nueva
      if (campos.nombre !== undefined) {
        var n = String(campos.nombre).trim().slice(0, 40);
        if (n.length < 2) return { ok: false, error: 'el nombre necesita al menos 2 letras' };
        p.nombre = n;
      }
      if (campos.edad !== undefined && campos.edad !== '') {
        var ed = Number(campos.edad);
        if (!isFinite(ed) || ed < 10 || ed > 100) return { ok: false, error: 'edad fuera de rango (10-100)' };
        p.edad = Math.round(ed);
      }
      if (campos.fcmax !== undefined && campos.fcmax !== '') {
        var f = Number(campos.fcmax);
        if (!isFinite(f) || f < 120 || f > 220) return { ok: false, error: 'FC máxima fuera de rango (120-220)' };
        p.fcmax = Math.round(f);
      }
      if (campos.fc_reposo !== undefined) {
        if (campos.fc_reposo === '' || campos.fc_reposo === null) p.fc_reposo = null;  // vaciado explicito
        else {
          var fr = Number(campos.fc_reposo);
          if (!isFinite(fr) || fr < 30 || fr > 110) return { ok: false, error: 'FC de reposo fuera de rango (30-110)' };
          p.fc_reposo = Math.round(fr);
        }
      }
      if (campos.meta !== undefined) p.meta = String(campos.meta).slice(0, 80);
      // "Tu caso": lesiones, condiciones o medicamentos que deben salir en la ficha de cada sesion.
      if (campos.notas !== undefined) {
        var nt = String(campos.notas).replace(/\s+/g, ' ').trim().slice(0, 300);
        p.notas = nt || null;
      }
      if (campos.carrera !== undefined) {
        if (campos.carrera && !esFecha(campos.carrera)) return { ok: false, error: 'fecha de carrera invalida' };
        p.carrera = campos.carrera || null;
      }
      e.perfiles[id] = p;
      if (!guardar(e)) return { ok: false, error: 'no se pudo guardar' };
      avisar(id);
      // Cambiar la fecha de la carrera mueve el calendario del plan: si no, las semanas
      // se quedan ancladas a la fecha vieja y la app sigue contando la semana por el 9 nov.
      var reajuste = null;
      if (campos.carrera !== undefined && p.carrera) {
        reajuste = reajustarCarrera(id, p.carrera);
        // Si el plan no cabe con esa fecha se deshace el cambio: no se deja un perfil con una
        // carrera que el calendario del plan no puede cumplir.
        if (!reajuste.ok) {
          p.carrera = carreraAntes;
          e = cargar(); e.perfiles[id] = p; guardar(e);
        }
      }
      var a = atleta(id);
      return { ok: true, perfil: p, zonas: a.zonas, fcmax: a.fcmax, reajuste: reajuste };
    },

    // Devuelve las zonas que fijó el coach en el plan: se usa cuando la copia de otra
    // persona se quedo con una FC calculada por edad y el pulso de trabajo salio alto.
    // No toca sesiones ni el calendario: solo la FC y las zonas.
    zonasPlan: function (id) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var e = cargar();
      var b = PLANES_BASE.atletas[id] || e.planes[id];
      if (!b) return { ok: false, error: 'ese corredor no tiene plan base' };
      var p = e.perfiles[id] || {};
      if (num(b.fcmax)) p.fcmax = b.fcmax;
      p.fc_reposo = num(b.fc_reposo) ? b.fc_reposo : null;
      e.perfiles[id] = p;
      if (!guardar(e)) return { ok: false, error: 'no se pudo guardar' };
      avisar(id);
      var a = atleta(id);
      return { ok: true, zonas: a.zonas, fcmax: a.fcmax, fc_reposo: a.fc_reposo };
    },

    // Deja el lugar en blanco para entregarlo a otra persona: borra registro, ajustes y perfil.
    reiniciar: function (id) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var e = cargar();
      e.registro[id] = []; e.ajustes[id] = []; delete e.perfiles[id];
      guardar(e);
      return { ok: true, atleta: id };
    },

    // Que toca hoy: la semana del plan, sus tres sesiones y cuales ya estan registradas.
    sesionDeHoy: function (id, fecha) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      fecha = fecha || hoyISO();
      if (!esFecha(fecha)) return { ok: false, error: 'fecha invalida: ' + fecha };
      var n = semanaDe(fecha, id), f = filaSemana(id, n);
      var e = cargar();
      var yaEnSemana = e.registro[id].filter(function (r) { return semanaDe(r.fecha, id) === n; });
      var hechas = {};
      yaEnSemana.forEach(function (r) { hechas[r.tipo] = true; });
      var pendientes = ['calidad', 'facil', 'larga'].filter(function (t) { return !hechas[t]; });
      return {
        ok: true, fecha: fecha, semana: n, fila: f,
        pendientes: pendientes,
        sugerida: pendientes.length ? pendientes[0] : null,
        registradas: yaEnSemana
      };
    },

    // Lectura del registro para el feedback: ritmo, comparacion con la semana previa
    // y si la sesion cabe en el plan (km de la semana, techo de pulso).
    balance: function (id, fecha) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      fecha = fecha || hoyISO();
      if (!esFecha(fecha)) return { ok: false, error: 'fecha invalida: ' + fecha };
      var a = atleta(id), e = cargar(), n = semanaDe(fecha, id), f = filaSemana(id, n);
      var reg = e.registro[id];
      function norm(r) {
        var k = Number(r.km) || 0, m = Number(r.min) || 0;
        return { fecha: r.fecha, tipo: r.tipo, km: k, min: m, ritmo: k > 0 && m > 0 ? m / k : null,
                 fc_media: r.fc_media == null ? null : Number(r.fc_media),
                 fc_max: r.fc_max == null ? null : Number(r.fc_max), zona: r.zona || '',
                 temp: r.temp == null || r.temp === '' ? null : Number(r.temp) };
      }
      var esta = reg.filter(function (r) { return semanaDe(r.fecha, id) === n; }).map(norm);
      var prev = reg.filter(function (r) { return semanaDe(r.fecha, id) === n - 1; }).map(norm);
      function suma(xs, k) { return xs.reduce(function (s, x) { return s + (Number(x[k]) || 0); }, 0); }
      // El enfriamiento es el trote de cierre del dia de calidad: se guarda y se ve en su sesion,
      // pero no es volumen de carrera ni una sesion mas del dia (calidad + fuerza + enfriamiento
      // son un solo dia de calidad). Los tipos de antes no se tocan.
      function sinFrio(xs) { return xs.filter(function (r) { return r.tipo !== 'enfriamiento'; }); }
      function diasCon(xs) {
        var vistos = {}, c = 0;
        xs.forEach(function (r) { if (!vistos[r.fecha]) { vistos[r.fecha] = 1; c++; } });
        return c;
      }
      var car = sinFrio(esta), carPrev = sinFrio(prev);
      var sesiones = diasCon(car), sesionesPrev = diasCon(carPrev);
      function ritmoMed(xs) {
        var k = suma(xs, 'km'), m = suma(xs, 'min');
        return k > 0 && m > 0 ? m / k : null;
      }
      function fmtRitmo(m) {
        if (!m) return '—';
        var sg = Math.round(m * 60);
        return Math.floor(sg / 60) + ':' + (sg % 60 < 10 ? '0' : '') + (sg % 60);
      }
      // Un tipo cuenta solo si la sesion parece de ese tipo: 4 km en 44 min con FC 90 es
      // una caminata, y si se marca como "calidad" la app diria que la semana esta hecha.
      var LIM = { calidad: 8.5, facil: 9.5, larga: 10.5 };   // min/km maximos creibles
      var dudosas = esta.filter(function (r) {
        return LIM[r.tipo] && r.ritmo && r.ritmo > LIM[r.tipo];
      });
      var hechas = {};
      esta.forEach(function (r) { if (dudosas.indexOf(r) < 0) hechas[r.tipo] = r; });
      var pendientes = ['calidad', 'facil', 'larga'].filter(function (t) { return !hechas[t]; });
      var techo = a.zonas && a.zonas.Z2 ? a.zonas.Z2[1] : null;
      var kmHechos = suma(car, 'km'), pct = f && f.km ? Math.round(kmHechos / f.km * 100) : null;
      // El aviso cambia con el dia: el lunes decir "faltan" hace creer que la semana
      // ya se cerro incompleta, cuando apenas empieza.
      var dia = new Date(fecha + 'T12:00:00').getDay();   // 0 dom, 1 lun ... 6 sab
      var temprana = dia >= 1 && dia <= 3;
      var NOMBRE = { calidad: 'calidad', facil: 'fácil', larga: 'larga' };
      var lista = pendientes.map(function (t) { return NOMBRE[t] || t; }).join(', ');
      var pendientesTexto = !pendientes.length ? null
        : (temprana ? 'esta semana toca: ' + lista
                    : 'faltan: ' + lista);
      var avisos = [];
      if (f) {
        if (kmHechos > f.km * 1.15) avisos.push('la semana va por ' + kmHechos.toFixed(1) + ' km contra ' + f.km + ' del plan: si te sientes cargado, baja la siguiente');
        else if (pct != null && sesiones >= 2 && pct < 50 && pendientes.length === 0) avisos.push('quedaste corto: ' + kmHechos.toFixed(1) + ' de ' + f.km + ' km, la siguiente no se sube');
        if (pendientesTexto) avisos.push(pendientesTexto + ' (si el día ya pasó, se camina o se mueve, no se pega al siguiente)');
      }
      dudosas.forEach(function (r) {
        avisos.push('la del ' + r.fecha + ' marcada como ' + r.tipo + ' fue caminata (' +
                    fmtRitmo(r.ritmo) + '/km, FC ' + (r.fc_media == null ? '—' : r.fc_media) +
                    '): no cuenta como ' + r.tipo + ' de la semana');
      });
      var altas = esta.filter(function (r) { return techo && r.fc_max && r.fc_max > techo; });
      if (altas.length) avisos.push(altas.length + ' sesion(es) pasaron el techo de Z2 (' + techo + '): esas son las que piden mas recuperacion');
      var rEsta = ritmoMed(car), rPrev = ritmoMed(carPrev);
      var delta = rEsta && rPrev ? Math.round((rEsta - rPrev) * 60) : null;   // seg/km, negativo = mas rapido
      if (delta != null && delta <= -15 && sesiones >= 2) avisos.push('vas ' + Math.abs(delta) + ' s/km mas rapido que la semana pasada con ' + sesiones + ' sesiones: bien, pero sin subir km a la vez');
      return { ok: true, semana: n, fila: f, esta: esta, previa: prev, kmHechos: kmHechos, kmPrevios: suma(carPrev, 'km'),
        sesiones: sesiones, sesionesPrev: sesionesPrev,
        horasHechas: Math.round(suma(esta, 'min') / 6) / 10, horasPrevias: Math.round(suma(prev, 'min') / 6) / 10,
        pct: pct, ritmo: rEsta, ritmoPrev: rPrev, deltaSeg: delta, pendientes: pendientes, pendientesTexto: pendientesTexto, avisos: avisos,
        total: a.semanas.length,
        dudosas: dudosas.map(function (r) { return { fecha: r.fecha, tipo: r.tipo, ritmo: r.ritmo }; }),
        proxima: filaSemana(id, Math.min(a.semanas.length, n + 1)) };
    },

    // Guarda una sesion hecha. Valida todo antes de escribir: si algo no cuadra, no entra nada.
    registrar: function (id, s) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      if (!s || typeof s !== 'object') return { ok: false, error: 'falta la sesion' };
      var fecha = s.fecha || hoyISO();
      if (!esFecha(fecha)) return { ok: false, error: 'fecha invalida (usa AAAA-MM-DD)' };
      var tipo = String(s.tipo || '').toLowerCase();
      if (['calidad', 'facil', 'larga', 'fuerza', 'carrera', 'otro', 'enfriamiento'].indexOf(tipo) < 0) {
        return { ok: false, error: 'tipo invalido: usa calidad, facil, larga, fuerza, carrera, otro o enfriamiento' };
      }
      var km = s.km === undefined || s.km === null || s.km === '' ? null : Number(s.km);
      var min = s.min === undefined || s.min === null || s.min === '' ? null : Number(s.min);
      var fcm = s.fc_media === undefined || s.fc_media === '' ? null : Number(s.fc_media);
      var fcx = s.fc_max === undefined || s.fc_max === '' ? null : Number(s.fc_max);
      var esf = s.esf === undefined || s.esf === '' ? null : Number(s.esf);
      // temperatura del dia (Garmin la trae por actividad): sirve para leer el pulso sin culpar al corredor
      var temp = s.temp === undefined || s.temp === null || s.temp === '' ? null : Number(s.temp);
      if (km !== null && (!isFinite(km) || km < 0 || km > 120)) return { ok: false, error: 'km fuera de rango (0-120)' };
      if (min !== null && (!isFinite(min) || min <= 0 || min > 1440)) return { ok: false, error: 'min fuera de rango (1-1440)' };
      if (fcm !== null && (!isFinite(fcm) || fcm < 30 || fcm > 230)) return { ok: false, error: 'fc_media fuera de rango (30-230)' };
      if (fcx !== null && (!isFinite(fcx) || fcx < 30 || fcx > 230)) return { ok: false, error: 'fc_max fuera de rango (30-230)' };
      if (fcm !== null && fcx !== null && fcx < fcm) return { ok: false, error: 'fc_max no puede ser menor que fc_media' };
      if (esf !== null && (!isFinite(esf) || esf < 1 || esf > 10)) return { ok: false, error: 'esfuerzo fuera de rango (1-10)' };
      if (temp !== null && (!isFinite(temp) || temp < -20 || temp > 55)) return { ok: false, error: 'temperatura fuera de rango (-20 a 55)' };

      var e = cargar();
      // El mismo dia puede tener la corrida Y la fuerza: son dos estimulos, no un duplicado.
      // La fuerza solo se rechaza contra otra fuerza; las carreras entre si, como siempre.
      var dup = e.registro[id].some(function (r) { return r.fecha === fecha && r.tipo === tipo; });
      if (dup) return { ok: false, error: 'ya hay una sesion de ' + tipo + ' el ' + fecha };
      // Una corrida y la fuerza del mismo dia conviven: solo se estorban los del mismo tipo
      // (salvo dos 'otro', que si son cosas distintas). Una segunda corrida el dia que ya
      // tiene fuerza se permite porque la fuerza no cubre el estimulo del plan.
      // El enfriamiento tambien convive: es el trote de cierre de la misma sesion del dia,
      // y el duplicado por fecha+tipo de arriba ya impide que se guarde dos veces.
      if (tipo !== 'fuerza' && tipo !== 'otro' && tipo !== 'enfriamiento') {
        var yaCorrio = e.registro[id].some(function (r) {
          return r.fecha === fecha && ['calidad', 'facil', 'larga', 'carrera', 'otro'].indexOf(r.tipo) >= 0;
        });
        if (yaCorrio) return { ok: false, error: 'ya hay una corrida ese dia (' + fecha + ')' };
      }

      var fila = {
        fecha: fecha, tipo: tipo, km: km, min: min,
        fc_media: fcm, fc_max: fcx,
        zona: s.zona || zonaDe(id, fcm),
        esf: esf, temp: temp, molestia: String(s.molestia || '').slice(0, 300),
        nota: String(s.nota || '').slice(0, 500),
        semana: semanaDe(fecha, id),
        creado: new Date().toISOString()
      };
      e.registro[id].push(fila);
      if (!guardar(e)) return { ok: false, error: 'no se pudo guardar (almacen lleno o bloqueado)' };
      avisar(id, 'sesion');
      return { ok: true, sesion: fila, total: e.registro[id].length };
    },

    // Borra una sesion por fecha y tipo (para corregir un error de dedo).
    borrar: function (id, fecha, tipo) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var e = cargar(), antes = e.registro[id].length;
      e.registro[id] = e.registro[id].filter(function (r) { return !(r.fecha === fecha && r.tipo === tipo); });
      if (e.registro[id].length === antes) return { ok: false, error: 'no existe esa sesion' };
      guardar(e); avisar(id);
      return { ok: true, quedan: e.registro[id].length };
    },

    // Ajusta una fila del plan y deja la razon escrita: el plan cambia, el historial no se pierde.
    // Campo libre del corredor: futbol el jueves, lluvia, quiere un dia mas.
    nota: function (id, texto, tipo, semana) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var v = notaValida(texto);
      if (!v.ok) return v;
      var e = cargar();
      if (!e.notas) e.notas = {};
      if (!e.notas[id]) e.notas[id] = [];
      var inf = interpretarNota(v.texto);
      var reg = {
        fecha: hoyISO(), semana: Number(semana) || semanaDe(hoyISO(), id),
        texto: v.texto, tipo: (tipo && TIPOS_NOTA.indexOf(tipo) >= 0) ? tipo : 'otro',
        dias_bloqueados: inf.dias_bloqueados, quiere_mas_dias: inf.quiere_mas_dias,
        motivo: inf.motivo, creado: new Date().toISOString()
      };
      e.notas[id].push(reg);
      if (e.notas[id].length > 60) e.notas[id] = e.notas[id].slice(-60);
      guardar(e); avisar(id);
      // lo que la app deduce sola, para que el coach no tenga que adivinarlo
      var r = { ok: true, nota: reg, leida: inf };
      if (reg.quiere_mas_dias) {
        var a = atleta(id), d = Number(a.dias) || 0;
        if (d >= 6) {
          r.sugerencia = 'ya entrena 6 dias: no se sube mas; si pide otra sesion, se cambia calidad por volumen suave';
        } else if (!d) {
          r.sugerencia = 'no consta cuantos dias entrena: preguntale antes de sumar uno';
        } else {
          var n2 = d + 1;
          r.sugerencia = 'la siguiente semana con ' + n2 + ' ' + (n2 === 1 ? 'dia' : 'dias') +
            ' (traia ' + d + '): rearma con Agente.semilla({dias:' + n2 + '}) o reparte el volumen en ' + n2 + ' sesiones con Agente.guardarPlan';
        }
      }
      if (reg.dias_bloqueados.length) {
        r.sugerencia_dias = 'esos dias no se programan: mueve la sesion, no la borres';
      }
      return r;
    },

    // Para pruebas: de que atleta son las notas guardadas y cuantas hay.
    // El boton «Pedir analisis»: reenvia el estado completo a la PC.
    pedirAnalisis: function () { return reenviarPendientes(true); },

    estadoGuardado: function () {
      var e = cargar(); var o = {};
      for (var k in (e.notas || {})) if (e.notas.hasOwnProperty(k)) o[k] = e.notas[k].length;
      return o;
    },

    leerNotas: function (id) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      return { ok: true, notas: notasDe(id) };
    },

    borrarNota: function (id, fecha) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var e = cargar();
      if (!e.notas || !e.notas[id]) return { ok: false, error: 'sin notas' };
      var n0 = e.notas[id].length;
      e.notas[id] = e.notas[id].filter(function (x) { return x.fecha !== fecha; });
      guardar(e); avisar(id);
      return { ok: n0 !== e.notas[id].length, quedan: e.notas[id].length };
    },

    ajustarSemana: function (id, n, campos, razon) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      n = Number(n);
      if (!(n >= 1 && n <= 21)) return { ok: false, error: 'semana fuera de rango (1-21)' };
      if (!razon || String(razon).length < 3) return { ok: false, error: 'falta la razon del ajuste' };
      var e = cargar();
      var cambio = { semana: n, razon: String(razon).slice(0, 300), cuando: new Date().toISOString(), campos: {} };
      ['km', 'larga', 'calidad', 'nota'].forEach(function (k) {
        if (campos && campos[k] !== undefined) {
          if (k === 'km' || k === 'larga') {
            var v = Number(campos[k]);
            if (!isFinite(v) || v < 0) return;
            PLANES_BASE.atletas[id].semanas.forEach(function (s) { if (s.n === n) s[k] = v; });
            cambio.campos[k] = v;
          } else {
            PLANES_BASE.atletas[id].semanas.forEach(function (s) { if (s.n === n) s[k] = String(campos[k]); });
            cambio.campos[k] = String(campos[k]);
          }
        }
      });
      e.ajustes[id].push(cambio);
      guardar(e); avisar(id);
      return { ok: true, ajuste: cambio, fila: filaSemana(id, n) };
    },

    exportar: function (id) {
      var e = cargar();
      if (id) {
        if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
        var a = atleta(id);
        return { ok: true, json: JSON.stringify({
          api: VERSION, exportado: new Date().toISOString(),
          atleta: { id: id, nombre: a.nombre, edad: a.edad, fcmax: a.fcmax, fc_reposo: a.fc_reposo,
                    zonas: a.zonas, carrera: a.carrera, meta: a.meta, inicio: a.inicio || null },
          inicio: a.inicio || null,
          semanas: a.semanas, registro: e.registro[id], ajustes: e.ajustes[id],
          notas: notasDe(id)          // lo que el corredor escribio: el analisis tiene que leerlo
        }) };
      }
      return { ok: true, json: JSON.stringify({ api: VERSION, exportado: new Date().toISOString(),
        atletas: PLANES_BASE.atletas, perfiles: e.perfiles, registro: e.registro, ajustes: e.ajustes }) };
    },

    // Importa un JSON exportado. Sin id, importa todo el paquete (un atleta por bloque).
    importar: function (texto) {
      var obj = typeof texto === 'string' ? JSON.parse(texto) : texto;
      var entraron = 0, k;
      if (obj && obj.atletas) {
        for (k in obj.atletas) {
          if (!idValido(k)) continue;
          if (obj.perfiles && obj.perfiles[k]) Agente.perfil(k, obj.perfiles[k]);
          var r = Array.isArray(obj.registro) ? obj.registro : (obj.registro && obj.registro[k]);
          if (Array.isArray(r)) {
            r.forEach(function (s) { if (Agente.registrar(k, s).ok) entraron++; });
          }
        }
      } else if (obj && obj.atleta && idValido(obj.atleta.id) && Array.isArray(obj.registro)) {
        var id = obj.atleta.id;
        var per = {};
        ['nombre', 'edad', 'fcmax', 'fc_reposo', 'meta', 'carrera'].forEach(function (c) {
          if (obj.atleta[c] !== undefined && obj.atleta[c] !== null) per[c] = obj.atleta[c];
        });
        if (per.nombre || per.fcmax) Agente.perfil(id, per);
        obj.registro.forEach(function (s) { if (Agente.registrar(id, s).ok) entraron++; });
      } else {
        return { ok: false, error: 'el JSON no tiene la forma plan-maraton/v1' };
      }
      return { ok: true, importadas: entraron };
    },

    webhook: function (url) {
      var e = cargar();
      // Sin argumento solo consulta: antes borraba la direccion guardada, y cualquier
      // lectura descuidada (por ejemplo al pintar el aviso) dejaba la app sin receptor.
      if (url === undefined) return e.webhook || '';
      if (url === null || url === '') { e.webhook = null; guardar(e); return { ok: true, webhook: null }; }
      if (!/^https:\/\/[^\s]+$/.test(url) && !/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//.test(url)) {
        return { ok: false, error: 'la URL debe empezar con https:// (o http://127.0.0.1 para pruebas)' };
      }
      e.webhook = url; guardar(e);
      return { ok: true, webhook: e.webhook };
    },

    // Aviso al agente externo. Nunca bloquea ni rompe: si el endpoint esta caido, la app sigue.
    // Manda SOLO el atleta que cambio (no todo el archivo) para que el agente sepa a quien reaccionar.
    avisar: function (id, motivo) { avisar(id, motivo || 'manual'); return { ok: true }; },

    // Estado del ultimo aviso y cuantos quedaron en cola (para el boton Probar).
    estadoAviso: function () { var e = cargar(); return { ultimoAviso: e.ultimoAviso || null, pendientes: (e.pendientes || []).length }; },

    // Al abrir la app: si hubo avisos que no salieron, se reenvian. Devuelve cuantos.
    reenviar: function (forzar) { return reenviarPendientes(forzar === true); },

    feedback: feedback,

    // Lo ultimo que contesto la PC, para pintarlo al abrir sin esperar la red.
    feedbackGuardado: function (id) {
      var e = cargar();
      return (e.ultimoFeedback || {})[id] || null;
    },

    // Aplica un #agent=<json> si viene en la URL. Devuelve que hizo, para poder probarlo.
    aplicarHash: function () {
      var obj = leerHash();
      if (!obj) return { ok: false, error: 'sin #agent valido' };
      var r = Agente.importar(obj);
      try { global.history.replaceState(null, '', (global.location.pathname || '') + (global.location.search || '')); } catch (x) {}
      return r;
    },

    limpiar: function (id) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      var e = cargar(); e.registro[id] = []; guardar(e);
      return { ok: true };
    },

    hoy: hoyISO,
    semanaDe: semanaDe,
    reajustarCarrera: reajustarCarrera,
    iso: function (d) {
      var m = d.getMonth() + 1, dd = d.getDate();
      return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
    },
    fechasDeSemana: function (n) {
      var ini = new Date(INICIO + (n - 1) * 7 * 86400000);
      var fin = new Date(ini.getTime() + 6 * 86400000);
      function f(x) { var y = x.getDate(); return (y < 10 ? '0' : '') + y; }
      return f(ini) + '-' + f(fin);
    },

    // Ficha de una sesion: que se hace, en que pulso, cuando se corta y que se anota.
    // Es dato puro, sin pantalla: la app y el agente leen lo mismo.
    ficha: function (id, tipo, fecha) {
      if (!idValido(id)) return { ok: false, error: 'atleta desconocido: ' + id };
      fecha = fecha || hoyISO();
      if (!esFecha(fecha)) return { ok: false, error: 'fecha invalida: ' + fecha };
      tipo = String(tipo || '').toLowerCase();
      if (['calidad', 'facil', 'larga'].indexOf(tipo) < 0) {
        return { ok: false, error: 'tipo invalido: usa calidad, facil o larga' };
      }
      var a = atleta(id), n = semanaDe(fecha, id), f = filaSemana(id, n);
      if (!f) return { ok: false, error: 'semana fuera del plan' };
      var z = a.zonas, z2 = z.Z2, z5 = z.Z5;
      var etq = z.__modo === 'reserva' ? 'reserva' : '% FC máx';
      var e = cargar();
      var hecha = e.registro[id].filter(function (r) {
        return semanaDe(r.fecha, id) === n && r.tipo === tipo;
      })[0] || null;
      var quedan = Math.round((f.km - f.larga) * 10) / 10;   // km fuera de la larga
      var pasos = [];

      if (tipo === 'calidad') {
        var trabajo = String(f.calidad || '');
        pasos = [
          ['Objetivo', 'ganar velocidad sin sumar volumen: es la sesión que más se nota y la que más se paga si se hace de más.'],
          ['Calentamiento', '10-15 min en Z2 (' + z2[0] + '-' + z2[1] + ') y 4 rectas de 20 s con 40 s de pausa.'],
          ['Trabajo', trabajo.charAt(0).toUpperCase() + trabajo.slice(1) + '.'],
          ['Pulso', 'los tramos fuertes hasta ' + z5[1] + ' (Z5); la recuperación suave, hasta bajar de ' + z2[1] + '.'],
          ['Fuerza', '15-20 min al final: sentadilla, puente de glúteo, plancha lateral y elevación de talones. Sin peso nuevo.'],
          ['Después', '5-10 min muy suave. Nada de calidad en las 48 h siguientes ni el día antes de la larga.'],
          ['Se corta si', 'duele la rodilla o el tobillo, o aparece el dolor que irradia: se suspende la sesión, no se aguanta.']
        ];
      } else if (tipo === 'facil') {
        pasos = [
          ['Objetivo', 'sumar kilómetros sin quitarte las piernas para la larga ni para la calidad.'],
          ['Duración', '45-60 min; si el día viene cargado, 30 min ya cuentan.'],
          ['Pulso', 'Z2: ' + z2[0] + '-' + z2[1] + ' por ' + etq + ', techo ' + z2[1] + '. Si se pasa por calor o por la cuesta, se baja el ritmo antes que la duración.'],
          ['Ritmo', 'da igual. Tiene que salir la conversación en frases completas; si no sale, vas fuerte.'],
          ['Cuándo', 'el día que quede libre, nunca el día antes de la larga ni pegado a la calidad.'],
          ['Cuenta como', 'de los ' + f.km + ' km de la semana, ' + f.larga + ' son la larga: el resto' +
            (quedan > 0 ? ' (unos ' + quedan + ' km)' : '') + ' se reparte entre este fácil y la calidad.'],
          ['Se corta si', 'molestia que va a más: se cambia por caminata y se anota la molestia.']
        ];
      } else {
        pasos = [
          ['Objetivo', 'acostumbrar músculo, tendón y cabeza al tiempo encima, no a la velocidad.'],
          ['Distancia', f.larga + ' km, en una sola salida.'],
          ['Pulso', 'Z2: ' + z2[0] + '-' + z2[1] + ' por ' + etq + ', techo ' + z2[1] + '. En subida manda el pulso: si se pasa del techo, se camina.'],
          ['Ritmo', 'sin objetivo. Se corre a conversación y el último km puede salir algo más vivo, nunca al revés.'],
          ['Antes / después', 'el día anterior, descanso o fácil corto; al día siguiente, nada de calidad.'],
          ['Agua y comida', 'si pasa de 75 min, agua cada 20 min; la comida se prueba en las largas largas, no el día de la carrera.'],
          ['Se corta si', 'dolor que irradia o pinchazo en la rodilla o el tobillo: se camina de vuelta y se anota dónde y en qué minuto.']
        ];
      }

      // Lo que es de esta semana y de este corredor, no del plan generico.
      if (f.nota) pasos.push(['Esta semana', String(f.nota)]);
      if (a.notas) pasos.push(['Tu caso', String(a.notas)]);
      if (!num(a.fc_reposo)) {
        pasos.push(['Para afinar', 'falta tu FC en reposo: 3 mañanas tumbado al despertar, sin moverte. Mientras tanto las zonas van por % de FC máxima.']);
      }

      var avisos = [];
      if (hecha) {
        var kmH = Number(hecha.km) || 0, minH = Number(hecha.min) || 0;
        avisos.push('Ya registrada el ' + hecha.fecha + ': ' + (kmH ? kmH + ' km' : '') +
          (minH ? (kmH ? ' en ' : '') + minH + ' min' : '') +
          (hecha.fc_media ? ' · FC media ' + hecha.fc_media : '') +
          (hecha.temp !== null && hecha.temp !== undefined ? ' · ' + Math.round(hecha.temp) + ' °C' : '') + '.');
        // Con calor el pulso sube sin correr mas rapido: se dice, no se regaña.
        if (hecha.temp !== null && hecha.temp !== undefined && hecha.temp >= 27 && hecha.fc_media) {
          avisos.push('A ' + Math.round(hecha.temp) + ' °C el pulso sube solo: ese ' + hecha.fc_media +
            ' no significa que ibas rápido.');
        }
        if (tipo === 'larga' && kmH && Math.abs(kmH - f.larga) >= 0.5) {
          avisos.push(kmH > f.larga ? 'Salieron ' + (Math.round((kmH - f.larga) * 10) / 10) +
            ' km de más: la siguiente no sube.' : 'Faltaron ' + (Math.round((f.larga - kmH) * 10) / 10) +
            ' km de la larga: se repite la distancia antes de subir.');
        }
        if (hecha.molestia) avisos.push('Anotaste molestia: «' + hecha.molestia + '» — si repite, se baja la semana.');
      } else {
        avisos.push('Sin registrar en la semana ' + n + '. Al guardarla se compara sola con lo pedido.');
      }

      return {
        ok: true, semana: n, total: a.semanas.length, tipo: tipo, fecha: fecha, fila: f, hecha: hecha,
        titulo: tipo === 'calidad' ? 'Calidad' : tipo === 'facil' ? 'Fácil' : 'Larga · ' + f.larga + ' km',
        resumen: tipo === 'calidad' ? String(f.calidad) + ' · con fuerza 15-20 min al final'
          : tipo === 'facil' ? '45-60 min en Z2 · suma volumen'
          : f.larga + ' km en Z2 · cuestas caminando',
        pasos: pasos.map(function (p) { return { k: p[0], v: p[1] }; }),
        avisos: avisos
      };
    },

    contrato: function () {
      return {
        api: VERSION,
        almacen: CLAVE,
        funciones: ['atletas', 'corredores', 'crearCorredor', 'guardarPlan', 'borrarCorredor',
                    'leer', 'zonas', 'sesionDeHoy', 'ficha', 'balance', 'registrar', 'borrar',
                    'ajustarSemana', 'perfil', 'reiniciar', 'exportar', 'importar',
                    'webhook', 'docs', 'aplicarHash'],
        sesion: ['fecha AAAA-MM-DD', 'tipo: calidad|facil|larga|fuerza|carrera|otro', 'km', 'min',
                 'fc_media', 'fc_max', 'zona (se calcula)', 'esf 1-10', 'molestia', 'nota'],
        limites: { fc: '30-230', km: '0-120', min: '1-1440', esf: '1-10' }
      };
    },

    docs: function () {
      return [
        'CONTRATO ' + VERSION,
        '',
        'La app es local-first: el estado vive en localStorage del telefono, clave "' + CLAVE + '".',
        'Todo pasa por window.Agente, que no depende de la pantalla.',
        '',
        'LECTURA',
        '  Agente.atletas()                  -> { ok, atletas:[{id,nombre,fcmax}] }',
        '  Agente.leer("jonah")              -> { ok, atleta, semanas[N], registro[], ajustes[] }',
        '  Agente.zonas("jonah")             -> { ok, fcmax, zonas:{Z1:[lo,hi],...} }',
        '  Agente.sesionDeHoy("jonah")       -> { ok, semana, fila, pendientes[], sugerida }',
        '  Agente.ficha("jonah","larga")     -> { ok, titulo, resumen, pasos:[{k,v}], hecha, avisos[] }',
        '  Agente.balance("jonah")           -> { ok, kmHechos, pct, ritmo, deltaSeg, pendientes[], avisos[] }',
        '  Agente.leerNotas("jonah")         -> { ok, notas:[{fecha,semana,texto,tipo,dias_bloqueados[],quiere_mas_dias}] }',
        '',
        'ESCRITURA',
        '  Agente.registrar("jonah", {fecha:"2026-11-11", tipo:"facil", km:4, min:32,',
        '                            fc_media:128, fc_max:140, esf:4, molestia:""})',
        '  Agente.borrar("jonah","2026-11-11","facil")',
        '  Agente.ajustarSemana("jonah", 5, {km:24}, "se subio por semana limpia")',
        '  Agente.nota("jonah","El jueves juego futbol y el sabado llueve","evento")',
        '     -> guarda lo que la app no sabe; devuelve { nota, leida:{dias_bloqueados,quiere_mas_dias,motivo}, sugerencia }',
        '        OBLIGATORIO antes de mover una semana: leer notas() y respetar dias_bloqueados.',
        '  Agente.borrarNota("jonah","2026-11-12")',
        '',
        'CORREDORES (cada quien con su plan)',
        '  Agente.corredores()               -> { ok, corredores:[{id,nombre,base,semanas,registros}] }',
        '  Agente.semilla(o)                 -> arma un plan NUEVO desde los datos, sin copiar a nadie:',
        '    o = {nombre, objetivo:"5k|10k|21k|42k|base", inicio:"AAAA-MM-DD", edad, kg, cm, fcmax,',
        '         fc_reposo, dias:3, min:45, corre20:true, historial:"algo|poco|ninguno", molestias:""}',
        '    -> { ok, id, objetivo, inicio, semanas_total, km_declarado, imc, nivel, plan }',
        '       o { ok:false, error, faltan:[...] }  (lo que falta se dice, no se adivina)',
        '  Agente.crearCorredor({...o})      -> lo mismo que semilla, ya guardado en localStorage',
        '  Agente.objetivos()                -> { ok, metas:[{clave,km,semanas,dias,largaMax,nota}] }',
        '  Agente.guardarPlan("ana", semanas)  -> reemplaza el plan completo de un corredor propio',
        '  Agente.borrarCorredor("ana")        -> solo para corredores propios, no la plantilla',
        '',
        'PERFIL (para usar la app con otra persona)',
        '  Agente.perfil("jonah", {nombre:"Ana", edad:35, fcmax:190, meta:"terminar"})',
        '    -> recalcula las 5 zonas por % de FC maxima; no toca el plan ni el registro',
        '  Agente.reiniciar("jonah")   -> deja el lugar en blanco (borra registro, ajustes y perfil)',
        '',
        'DATOS',
        '  Agente.exportar()        -> { ok, json }     (paquete completo)',
        '  Agente.exportar("jonah") -> { ok, json }     (un atleta)',
        '  Agente.importar(json)    -> { ok, importadas }',
        '',
        'PUERTAS PARA OTRO AGENTE',
        '  1. JS:      llamar las funciones de arriba (consola del navegador o computer use).',
        '  2. Archivo: boton Exportar/Importar; el JSON viaja por WhatsApp o correo.',
        '  3. URL:     abrir  https://.../maraton/#agent=<base64url(JSON exportado)>',
        '              El base64url se arma asi en Python:',
        '                base64.urlsafe_b64encode(json.dumps(obj).encode()).decode().rstrip("=")',
        '  4. Webhook: Agente.webhook("https://mi-agente/maraton") recibe un POST con',
        '              {api, atleta, registro, ajustes} en cada cambio. No espera respuesta.',
        ''
      ].join('\n');
    },
    // ------------------------------------------------------------- el plan vive aqui
    // Un corredor nuevo no hereda las 21 semanas de otro: se arma desde sus datos y su meta.
    // Reglas (running-coach + references/planes-otras-distancias.md):
    //   - rampa +10 % por semana y solo si la anterior quedo limpia, descarga ~30 % cada 4;
    //   - una sola calidad por semana, 48 h antes de la larga;
    //   - la larga nunca pasa de 30 % del volumen semanal;
    //   - el techo lo pone el punto de partida (IMC, historial, nivel de partida), no la meta que elige;
    //   - sin historial: no se le manda a la calle sin antes poder correr 20 min seguido.
    // Nada de esto adivina un ritmo: se prescribe por zona de FC + tiempo.
    // Que metas ofrece la app, para que un agente ajeno sepa que puede pedirle al corredor.
    objetivos: function () {
      return { ok: true, metas: Object.keys(METAS).map(function (k) {
        var m = METAS[k];
        return { clave: m.clave, nombre: m.nombre, km: m.km, semanas: m.semanas,
                 dias: m.dias, largaMax: m.largaMax || null };
      }) };
    },

    semilla: function (o) {
      o = o || {};
      var meta = String(o.objetivo || o.meta || '').trim();
      var r = preparar(meta, o);
      if (!r.ok) return r;
      var id = String(o.id || o.nombre || 'corredor').toLowerCase().normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '').slice(0, 24);
      var inicio = o.inicio || lunesDe(hoyISO());
      if (!esFecha(inicio)) return { ok: false, error: 'fecha de inicio invalida' };
      var semanas = rellenar(r.plan, inicio);
      return { ok: true, id: id, objetivo: r.meta.clave, inicio: inicio,
               semanas_total: semanas.length, km_declarado: r.plan.total,
               imc: r.perfil.imc, nivel: r.perfil.hist, fcmax: r.perfil.fcmax,
               faltan: r.perfil.faltan, base: r.base, caminata: r.perfil.caminata, notas: r.perfil.notas, semanas: semanas };
    },

    // Siguiente paso cuando faltan datos: pocos y en orden. No se pide todo de golpe.
    semillaPasos: function (faltan, base) {
      var f = faltan || [];
      if (base) {
        return ['Primero las 4-6 semanas para poder correr 20 minutos seguidos (3 salidas: trote-caminata, ' +
                'la mas larga 30 min). Despues de esa base se arma el plan de la meta que elijas.'];
      }
      var pasos = [];
      if (f.indexOf('fc_reposo') >= 0) {
        pasos.push('FC en reposo: 3 mananas seguidas, tumbado al despertar, antes de levantarte y sin hablar.');
      }
      if (f.indexOf('fcmax') >= 0) {
        pasos.push('FC maxima: la del reloj en los ultimos 30 s de una salida fuerte; si no la hay, se estima ' +
                   '(Tanaka, marcada como estimacion) y las zonas se usan como techo.');
      }
      if (f.indexOf('historial') >= 0) {
        pasos.push('Si hay reloj, 2-3 capturas de Garmin (Informes -> Progreso, filtrado a Carrera): ' +
                   'salidas y km de los ultimos 2 anos, la salida mas larga y el ritmo medio. Cambian el techo.');
      }
      if (f.indexOf('nivel') >= 0) {
        pasos.push('Prueba de conversacion: correr 20 minutos y decir una frase completa. Si se puede, el plan ' +
                   'arranca corriendo; si no, trote-caminata.');
      }
      if (f.indexOf('dias') >= 0) pasos.push('Dias reales por semana y minutos por sesion.');
      if (f.indexOf('molestias') >= 0) pasos.push('Molestias o lesiones previas (rodilla, planta del pie, espalda, cadera).');
      if (f.indexOf('tenis') >= 0) pasos.push('Tenis de correr (no de gimnasio) y por donde va a correr.');
      return pasos;
    },
  };

  // Deja el aviso en la cola local. Si el celular no tiene salida al agente en ese momento,
  // al abrir la app otra vez se reenvia: una sesion registrada no se pierde por falta de red.
  function encolar(e, cuerpo, motivo) {
    e.pendientes = (e.pendientes || []).concat([{ cuando: cuerpo.cuando, atleta: cuerpo.atleta, motivo: motivo || 'cambio' }]).slice(-30);
    guardar(e);
  }

  function avisar(id, motivo) {
    var e = cargar();
    if (!e.webhook) return;
    try {
      var quien = (id && e.registro[id]) ? id : null;
      var cuerpo = { api: VERSION, cuando: new Date().toISOString(), motivo: motivo || 'cambio',
        atleta: quien, registro: e.registro, ajustes: e.ajustes };
      // Las notas viajan con CADA aviso. Antes solo iban en el export a mano, asi que el
      // analisis que pedia desde el telefono nunca las veia por mucho que las escribiera.
      if (quien) cuerpo.notas = notasDe(quien);
      if (quien) {
        cuerpo.sesiones = e.registro[quien].slice();
        cuerpo.perfil = e.perfiles[quien] || null;
        // El plan viaja con el aviso: la PC necesita las semanas para poder contestar
        // el analisis solo, sin depender de que el agente este despierto.
        var ac = atleta(quien);
        cuerpo.plan = { inicio: ac.inicio || null, semanas: ac.semanas };
      }
      // Se apunta ANTES de intentar: si el telefono no tiene salida al agente ahora (Tailscale
      // apagado, PC dormida), la sesion queda en la cola y se reenvia al abrir la app.
      e.ultimoAtleta = quien;
      // sesiones nuevas desde el ultimo aviso bueno: si no entro, se reenvia al abrir
      e.sesionesDesdeAviso = (motivo === 'reenvio') ? Number(e.sesionesDesdeAviso || 0)
                                                   : Number(e.sesionesDesdeAviso || 0) + 1;
      encolar(e, cuerpo, motivo);
      enviar(e.webhook, JSON.stringify(cuerpo));
    } catch (x) {}
  }

  // Manda un cuerpo al webhook y deja anotado si entro. Devuelve inmediatamente.
  function enviar(url, txt) {
    if (typeof fetch !== 'function') return;
    // mode:'cors' a proposito: el receptor contesta CORS y asi se sabe si entro o no.
    // Con 'no-cors' el fallo es invisible (asi se perdieron avisos con la URL sin /maraton).
    var opciones = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: txt };
    var apuntar = function (ok, codigo, fallo) {
      try {
        var e2 = cargar();
        e2.ultimoAviso = { cuando: new Date().toISOString(), ok: ok, codigo: codigo || 0, fallo: fallo || null };
        if (ok) { e2.pendientes = []; e2.sesionesDesdeAviso = 0; }
        guardar(e2);
        if (global.document && typeof CustomEvent === 'function') {
          try { global.document.dispatchEvent(new CustomEvent('agente:aviso')); } catch (x) {}
        }
      } catch (x) {}
    };
    // Segundo intento sin CORS: sirve cuando el receptor no contesta las cabeceras de permiso.
    // Se le pega el .catch() porque si no, un rechazo suelta un error sin dueño.
    var respaldo = function () {
      try {
        fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true, body: txt,
                     headers: { 'Content-Type': 'text/plain' } }).catch(function () {});
      } catch (x) {}
    };
    // El envio va dentro de su propio try: si algo de esto truena, el aviso ya quedo en cola.
    // Si el navegador no deja leer la respuesta del POST (CORS, proxy, keepalive) el aviso
    // puede haber entrado igual: se pregunta al receptor cuando recibio el ultimo aviso y se
    // compara con la hora a la que salio este. Sin esto la app decia "no llego" con el aviso ya
    // guardado en la PC, y el corredor veia un analisis viejo sin saber por que.
    var sello = new Date().toISOString();
    var comprobar = function (status) {
      var m = /\/hook\/([^\/?#]+)/.exec(url);
      if (!m) return apuntar(false, status || 0, 'la URL no tiene /hook/<secreto>');
      var base = url.slice(0, url.indexOf('/hook/'));
      var quien = 'jonah';
      try {
        var ec = cargar();
        quien = (ec.ultimoAtleta) || (ec.pendientes && ec.pendientes.length
                 ? ec.pendientes[ec.pendientes.length - 1].atleta : 'jonah');
      } catch (x) {}
      var destino = base + '/feedback/' + m[1] + '/' + encodeURIComponent(quien) + '?t=' + Date.now();
      fetch(destino, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
        var recibido = j && j.recibido ? new Date(j.recibido).getTime() : 0;
        var salio = new Date(sello).getTime();
        if (recibido && salio && recibido >= salio - 90000) return apuntar(true, status || 200);
        apuntar(false, status || 0, 'la PC no registro el aviso');
      }).catch(function () {
        apuntar(false, status || 0, 'sin salida al agente');
      });
    };
    var intento = function () {
      fetch(url, opciones).then(function (r) {
        if (r && r.ok) { apuntar(true, r.status); return; }
        respaldo();
        comprobar(r ? r.status : 0);
      }).catch(function (err) {
        respaldo();
        comprobar(0);
      });
    };
    try { intento(); } catch (x) {}
  }

  // Lo que la PC ya analizo. La app lo pinta en su pantalla: el feedback se lee aqui,
  // no en el chat del agente.
  function feedback(id) {
    var e = cargar();
    if (!e.webhook) return Promise.resolve({ ok: false, error: 'sin receptor configurado' });
    var m = /\/hook\/([^\/?#]+)/.exec(e.webhook);
    if (!m) return Promise.resolve({ ok: false, error: 'la URL no tiene /hook/<secreto>' });
    var base = e.webhook.slice(0, e.webhook.indexOf('/hook/'));
    var url = base + '/feedback/' + m[1] + '/' + encodeURIComponent(id) + '?t=' + Date.now();
    if (typeof fetch !== 'function') return Promise.resolve({ ok: false, error: 'sin fetch' });
    return fetch(url).then(function (r) { return r.json(); }).then(function (j) {
      try {
        var e2 = cargar();
        e2.ultimoFeedback = e2.ultimoFeedback || {};
        e2.ultimoFeedback[id] = j;
        guardar(e2);
      } catch (x) {}
      return j;
    }).catch(function (err) {
      return { ok: false, error: 'sin salida al receptor (' + ((err && err.message) || 'red') + ')' };
    });
  }

  // Reenvia lo que quedo pendiente de avisos anteriores. Se llama al abrir la app.
  // Si la ultima vez que la app hablo con el receptor fue bien, no hay nada que reenviar.
  // Si la cola trae algo, o si el ultimo intento fallo, o si se anotaron sesiones despues del
  // ultimo aviso bueno, se manda el registro completo otra vez.
  // Con forzar=true se manda siempre: es lo que hace el boton «Pedir analisis», porque ahi el
  // corredor esta pidiendo que se recalcule con lo que tiene ahora, no que se revise la cola.
  function reenviarPendientes(forzar) {
    var e = cargar();
    if (!e.webhook) return 0;
    var cola = (e.pendientes || []).length;
    var ultimo = e.ultimoAviso || null;
    var crecio = Number(e.sesionesDesdeAviso || 0) > 0;
    if (!forzar && !cola && ultimo && ultimo.ok && !crecio) return 0;
    var quien = cola ? e.pendientes[cola - 1].atleta : (e.ultimoAtleta || null);
    if (!quien || !e.registro[quien]) quien = Object.keys(e.registro || {})[0];
    if (!quien || !e.registro[quien]) return 0;
    var ap = atleta(quien);
    var cuerpo = { api: VERSION, cuando: new Date().toISOString(), motivo: 'reenvio',
      atleta: quien, sesiones: e.registro[quien].slice(), perfil: e.perfiles[quien] || null,
      plan: { inicio: ap.inicio || null, semanas: ap.semanas },
      registro: e.registro, ajustes: e.ajustes, pendientes: e.pendientes.length,
      // El reenvio tambien lleva las notas: es el camino del boton «Pedir analisis».
      notas: notasDe(quien) };  // el reenvio es el camino del boton «Pedir analisis»
    enviar(e.webhook, JSON.stringify(cuerpo));
    return e.pendientes.length || 1;
  }

  // Recoge un #agent=... al cargar, sin depender de que la UI exista.
  function arrancar() {
    try {
      var r = Agente.aplicarHash();
      if (r && r.ok) { Agente._hashAplicado = r; }
    } catch (e) {}
    // Si la interfaz ya esta montada, que se repinte con lo que acaba de entrar.
    if (typeof global.__refrescar === 'function') { try { global.__refrescar(); } catch (e) {} }
    try {
      global.addEventListener('hashchange', function () {
        try {
          var r2 = Agente.aplicarHash();
          if (r2 && r2.ok && global.document && typeof CustomEvent === 'function') {
            global.document.dispatchEvent(new CustomEvent('agente:cambio'));
          }
        } catch (x) {}
      });
    } catch (e) {}
    if (global.document && global.document.dispatchEvent && typeof CustomEvent === 'function') {
      try { global.document.dispatchEvent(new CustomEvent('agente:listo')); } catch (x) {}
    }
  }

  global.Agente = Agente;
  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', arrancar);
    } else { arrancar(); }
  }
})(typeof window !== 'undefined' ? window : this);
