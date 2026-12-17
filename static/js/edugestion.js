// EduGestión — pantallas, login, roles y acciones.
'use strict';

const ROLES = { admin: 'Administración', profesor: 'Profesor', alumno: 'Alumno' };
const MENU = {
  admin: ['panel', 'alumnos', 'profesores', 'materias', 'calificaciones', 'asistencias', 'usuarios', 'configuracion'],
  profesor: ['panel', 'alumnos', 'calificaciones', 'asistencias', 'configuracion'],
  alumno: ['mi_panel', 'configuracion'],
};
const TITULOS = {
  panel: 'Panel', mi_panel: 'Mi panel', alumnos: 'Alumnos', profesores: 'Profesores', materias: 'Materias',
  calificaciones: 'Calificaciones', asistencias: 'Asistencias', usuarios: 'Usuarios', configuracion: 'Configuración',
};
const CORTOS = { profesores: 'Profes', calificaciones: 'Notas', asistencias: 'Lista', configuracion: 'Ajustes' };
const PALETAS = [['Azul', '#1d5bd8'], ['Verde', '#0f8a5f'], ['Violeta', '#6d3fd1'], ['Bordó', '#a3213f'],
  ['Naranja', '#c75a12'], ['Celeste', '#0a7fb5'], ['Grafito', '#3b4452']];
const INSTANCIAS = ['1° trimestre', '2° trimestre', '3° trimestre', 'Recuperatorio', 'Final'];
const ESTADOS = { P: 'Presente', A: 'Ausente', T: 'Tarde' };
const ES_COLOR = /^#[0-9a-f]{6}$/i;

const PANEL_SVG = '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>';
const ICONOS = {
  panel: PANEL_SVG,
  mi_panel: PANEL_SVG,
  alumnos: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 14.8c1.8.8 3 2.5 3.5 5.2"/>',
  profesores: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21c.6-4 3.4-6.5 7-6.5s6.4 2.5 7 6.5"/><path d="M12 14.5v3"/>',
  materias: '<path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z"/><path d="M4 20.5A2.5 2.5 0 006.5 23H20v-5"/>',
  calificaciones: '<path d="M4 20h16"/><path d="M14.5 4.5l5 5L9 20H4v-5z"/>',
  asistencias: '<rect x="3" y="4.5" width="18" height="16.5" rx="2"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/><path d="M8.5 15l2.3 2.3 4.7-4.6"/>',
  usuarios: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 018 0v3"/><circle cx="12" cy="15.5" r="1.5"/>',
  configuracion: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/>',
};

// ------------------------------------------------------------ armado de HTML
// html`...` escapa todo lo que se inserta, así un nombre con < o " no rompe la página.
class Html { constructor(s) { this.s = s; } toString() { return this.s; } }
const crudo = (s) => new Html(s);
function escapar(v) {
  if (v === null || v === undefined || v === false || v === true) return '';
  if (v instanceof Html) return v.s;
  if (Array.isArray(v)) return v.map(escapar).join('');
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const html = (t, ...v) => crudo(t.reduce((r, s, i) => r + s + (i < v.length ? escapar(v[i]) : ''), ''));

// ------------------------------------------------------------ utilidades
const $ = (s) => document.querySelector(s);
const promedio = (v) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
const dec = (n) => (n === null ? '—' : n.toFixed(1).replace('.', ','));
const pct = (n) => (n === null ? '—' : `${n}%`);
const fechaLinda = (s) => (s ? s.split('-').reverse().join('/') : '');
const nombre = (p) => (p ? `${p.apellido}, ${p.nombre}` : '(eliminado)');
const bajo = (n) => (n !== null && n < 6 ? ' low' : '');
const comparar = new Intl.Collator('es', { numeric: true }).compare;
const ordenar = (lista, f) => lista.map((x) => [f(x), x]).sort((a, b) => comparar(a[0], b[0])).map((x) => x[1]);
const porcentajeAsistencia = (r) => (r.length ? Math.round(r.filter((x) => x.estado !== 'A').length / r.length * 100) : null);
const contar = (estados) => Object.fromEntries(['P', 'A', 'T'].map((k) => [k, estados.filter((e) => e === k).length]));

// ------------------------------------------------------------ sesión y alcance por rol
let db, yo;
const sesion = {
  leer() { try { return Number(sessionStorage.getItem('edugestion.sesion')) || this.id; } catch { return this.id; } },
  poner(id) {
    this.id = id;
    try { if (id) sessionStorage.setItem('edugestion.sesion', id); else sessionStorage.removeItem('edugestion.sesion'); } catch { /* queda en memoria */ }
  },
  id: 0,
};
function cargar() {
  db = leerDatos();
  yo = db.usuarios.find((u) => u.id === sesion.leer()) || null;
}
// Al dibujar se arma un índice para no recorrer todas las listas por cada fila.
// Las acciones, que modifican datos, buscan directo.
let indice = null;
function armarIndice() {
  const agrupar = (lista, f) => lista.reduce((m, x) => { const k = f(x); if (m.has(k)) m.get(k).push(x); else m.set(k, [x]); return m; }, new Map());
  const porId = (t) => new Map(db[t].map((x) => [x.id, x]));
  return {
    alumnos: porId('alumnos'), profesores: porId('profesores'), materias: porId('materias'), notas: porId('notas'), usuarios: porId('usuarios'),
    notasDe: agrupar(db.notas, (n) => n.alumno_id), asistenciasDe: agrupar(db.asistencias, (a) => a.alumno_id),
    accesos: new Map(db.usuarios.map((u) => [`${u.rol} ${u.ref_id}`, u])), cursos: null,
  };
}
const buscarId = (tabla, id) => (indice ? indice[tabla].get(id) : db[tabla].find((x) => x.id === id)) || null;
const esAdmin = () => yo?.rol === 'admin';
const accesoDe = (rol, id) => (indice ? indice.accesos.get(`${rol} ${id}`) : db.usuarios.find((u) => u.rol === rol && u.ref_id === id)) || null;
const notasDe = (id) => indice.notasDe.get(id) || [];
const asistenciasDe = (id) => indice.asistenciasDe.get(id) || [];
const inicio = () => (yo.rol === 'alumno' ? 'mi_panel' : 'panel');

function misCursos() {
  if (indice?.cursos) return indice.cursos;
  const cursos = esAdmin() ? [...db.alumnos, ...db.materias].map((x) => x.curso)
    : db.materias.filter((m) => m.profesor_id === yo.ref_id).map((m) => m.curso);
  const lista = [...new Set(cursos)].sort(comparar);
  if (indice) indice.cursos = lista;
  return lista;
}
function misAlumnos() {
  const cursos = misCursos();
  return ordenar(db.alumnos.filter((a) => cursos.includes(a.curso)), nombre);
}
function alumnoVisible(id) {
  const a = buscarId('alumnos', id);
  return a && misCursos().includes(a.curso) ? a : null;
}
const puedeEditarMateria = (m) => !!m && (esAdmin() || m.profesor_id === yo.ref_id);
const materiasOrdenadas = () => ordenar(db.materias, (m) => `${m.curso} ${m.nombre}`);
const notasRecientes = (ids) => db.notas.filter((n) => ids.has(n.alumno_id)).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));

// ------------------------------------------------------------ piezas reutilizables
const enlace = (ruta, params = {}) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
  return `#/${ruta}${q ? `?${q}` : ''}`;
};
const encabezado = (titulo, texto) => html`<div class="head"><div><h1>${titulo}</h1><p>${texto}</p></div></div>`;
const tarjetas = (lista) => html`<div class="stats">${lista.map(([v, t], i) =>
  html`<div class="stat${i ? '' : ' key'}"><b>${v}</b><span>${t}</span></div>`)}</div>`;
const campo = (id, etiqueta, valor = '', tipo = 'text', extra = '') =>
  html`<label>${etiqueta}<input name="${id}" type="${tipo}" value="${valor ?? ''}" ${crudo(extra)}></label>`;
const LETRAS = 'data-solo="letras" maxlength="40" autocomplete="off" required';
const CURSO = 'maxlength="6" autocomplete="off" required list="dl-cursos" placeholder="Ej: 1° A"';
// Un formulario conserva lo escrito mientras su clave no cambie; al guardar, "vez" aumenta y se limpia.
let vez = 0;
const formulario = (accion, id, contenido) => html`<form data-accion="${accion}" data-clave="${accion}-${id || 'nuevo'}-${vez}" novalidate>
  <input type="hidden" name="id" value="${id}">${contenido}</form>`;
const revisarFila = (accion, fila) => { const p = problemaDe(accion, fila); return p && html` <span class="revisar" title="${p}">Revisar</span>`; };
const opcion = (valor, texto, elegido) => html`<option value="${valor}"${crudo(valor === elegido ? ' selected' : '')}>${texto}</option>`;
const opcionesCurso = (cursos, elegido) => cursos.map((c) => opcion(c, c, elegido));
const acceso = (usuario) => html`<hr class="sep">
  <p class="hint">${usuario ? html`Usuario actual: <b>${usuario}</b>. Escribí una contraseña nueva solo si querés cambiarla.`
    : 'Acceso al sistema (opcional): usuario y contraseña para que pueda iniciar sesión.'}</p>
  <div class="row">${campo('usuario', 'Usuario', usuario, 'text', 'data-solo="usuario" maxlength="30" autocapitalize="none" autocomplete="off"')}
  ${campo('clave', usuario ? 'Nueva contraseña' : 'Contraseña', '', 'password', 'autocomplete="new-password"')}</div>`;
const eliminar = (accion, id, mensaje) => html`<form data-accion="${accion}" class="inline" data-confirm="${mensaje}">
  <input type="hidden" name="id" value="${id}"><button class="btn sm del">Eliminar</button></form>`;
const botones = (editar, textoNuevo, textoEditar = 'Guardar cambios') => html`<div class="btns">
  <button class="btn pri">${editar ? textoEditar : textoNuevo}</button>
  ${editar && html`<a class="btn" href="${volver()}">Cancelar</a>`}</div>`;
const vacio = (t) => html`<div class="empty">${t}</div>`;
const tabla = (columnas, filas) => html`<div class="scroll"><table class="stack"><thead><tr>${columnas.map((c) =>
  (c.startsWith('#') ? html`<th class="n">${c.slice(1)}</th>` : html`<th>${c}</th>`))}</tr></thead><tbody>${filas}</tbody></table></div>`;
// Las listas largas se muestran de a partes para que la pantalla no se ponga lenta
const POR_PARTE = 60;
function parte(lista, q) {
  const hasta = Math.max(POR_PARTE, Number(q.ver) || 0);
  return [lista.slice(0, hasta), lista.length > hasta && html`<a class="btn mas" href="${enlace(leerRuta()[0], { ...q, ver: hasta + POR_PARTE })}">Mostrar más (quedan ${lista.length - hasta})</a>`];
}
const logo = html`<div class="logo"><i><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/></svg></i><span>EduGestión</span></div>`;

// ------------------------------------------------------------ pantallas
const pantallas = {
  panel() {
    const cursos = misCursos(), alumnos = misAlumnos(), ids = new Set(alumnos.map((a) => a.id));
    const notas = notasRecientes(ids);
    const asistenciaHoy = pct(porcentajeAsistencia(db.asistencias.filter((a) => a.fecha === hoy() && ids.has(a.alumno_id))));
    const general = dec(promedio(notas.map((n) => n.nota)));
    const admin = esAdmin();
    const accesos = admin
      ? [['alumnos', 'Registrar y buscar'], ['profesores', 'Altas y datos'], ['materias', 'Cursos y docentes'], ['calificaciones', 'Cargar notas'], ['asistencias', 'Tomar lista'], ['usuarios', 'Accesos y contraseñas']]
      : [['alumnos', 'Tus alumnos'], ['calificaciones', 'Cargar notas'], ['asistencias', 'Tomar lista']];
    return html`${admin
      ? [encabezado('Panel principal', 'Vista general de la escuela: totales, rendimiento por curso y accesos rápidos.'),
        tarjetas([[alumnos.length, 'Alumnos registrados'], [db.profesores.length, 'Profesores'], [db.materias.length, 'Materias'], [general, 'Promedio general'], [asistenciaHoy, 'Asistencia de hoy']])]
      : [encabezado('Panel del profesor', `Tus cursos: ${cursos.join(', ') || 'sin materias asignadas'}. Ves solo los alumnos y las notas de esos cursos.`),
        tarjetas([[alumnos.length, 'Alumnos en tus cursos'], [db.materias.filter(puedeEditarMateria).length, 'Tus materias'], [general, 'Promedio de tus cursos'], [asistenciaHoy, 'Asistencia de hoy']])]}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr))">
      <div class="card"><h2>Accesos rápidos</h2>
        <div class="quick">${accesos.map(([r, t]) => html`<a href="${enlace(r)}">${TITULOS[r]}<small>${t}</small></a>`)}</div></div>
      <div class="card"><h2>Promedio por curso</h2><div class="bars">${cursos.length ? cursos.map((c) => {
        const p = promedio(notas.filter((n) => buscarId('alumnos', n.alumno_id).curso === c).map((n) => n.nota));
        return html`<div class="bar"><span>${c}</span><i><em style="width:${(p || 0) * 10}%"></em></i><span class="n">${dec(p)}</span></div>`;
      }) : html`<p class="muted">Todavía no hay cursos.</p>`}</div></div>
      <div class="card"><h2>Últimas calificaciones</h2>${notas.length ? tabla(['Alumno', 'Materia', '#Nota'], notas.slice(0, 6).map((n) =>
        html`<tr><td>${nombre(buscarId('alumnos', n.alumno_id))}</td><td>${buscarId('materias', n.materia_id)?.nombre}</td><td class="n${bajo(n.nota)}">${dec(n.nota)}</td></tr>`))
        : html`<p class="muted">Sin notas cargadas.</p>`}</div>
    </div>`;
  },

  mi_panel() {
    const al = buscarId('alumnos', yo.ref_id);
    if (!al) return encabezado('Mi panel', 'Tu usuario no está vinculado a un alumno. Pedile a administración que lo revise.');
    const notas = db.notas.filter((n) => n.alumno_id === al.id).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const materias = materiasOrdenadas().filter((m) => m.curso === al.curso);
    const asis = db.asistencias.filter((a) => a.alumno_id === al.id).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const c = contar(asis.map((a) => a.estado));
    return html`${encabezado(`Hola, ${al.nombre}`, `${al.curso} · Legajo ${al.legajo}. Acá ves tus notas y tu asistencia.`)}
    ${tarjetas([[dec(promedio(notas.map((n) => n.nota))), 'Promedio general'], [pct(porcentajeAsistencia(asis)), 'Asistencia total'], [c.P, 'Presentes'], [c.A, 'Ausentes'], [c.T, 'Llegadas tarde']])}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr))">
      <div class="card"><h2>Mis notas por materia</h2>${materias.length ? tabla(['Materia', 'Notas', '#Promedio'], materias.map((m) => {
        const propias = notas.filter((n) => n.materia_id === m.id), p = promedio(propias.map((n) => n.nota));
        return html`<tr><td><b>${m.nombre}</b></td><td>${propias.length ? propias.map((n) =>
          html`<span class="tag">${n.instancia}: <span class="${bajo(n.nota)}">${dec(n.nota)}</span></span> `) : html`<span class="muted">Sin notas</span>`}</td>
          <td class="n${bajo(p)}">${dec(p)}</td></tr>`;
      })) : vacio('Tu curso todavía no tiene materias.')}<p class="note">Las notas menores a 6 aparecen en rojo.</p></div>
      <div class="card"><h2>Mi asistencia</h2>${asis.length ? tabla(['Fecha', 'Estado'], asis.slice(0, 12).map((a) =>
        html`<tr><td>${fechaLinda(a.fecha)}</td><td><span class="st ${a.estado}">${ESTADOS[a.estado]}</span></td></tr>`))
        : vacio('Todavía no hay registros de asistencia.')}<p class="note">La asistencia total cuenta presentes y llegadas tarde.</p></div>
    </div>`;
  },

  alumnos(q) {
    const admin = esAdmin(), cursos = misCursos(), e = alumnoVisible(q.editar);
    const lista = misAlumnos().filter((a) => (!q.curso || a.curso === q.curso) &&
      (!q.q || simple(`${a.nombre} ${a.apellido} ${a.legajo} ${a.curso}`).includes(simple(q.q))));
    const [visto, mas] = parte(lista, q);
    return html`${encabezado(admin ? 'Gestión de alumnos' : 'Alumnos de tus cursos', admin
      ? 'Registrá alumnos con su legajo, curso y acceso al sistema; buscalos, modificalos o eliminalos.'
      : 'Podés registrar alumnos en tus cursos y crearles usuario y contraseña.')}
    <div class="grid"><div class="card"><h2>${e ? 'Modificar alumno' : 'Nuevo alumno'}</h2>
      ${formulario('alumnos_guardar', e?.id, html`
        ${campo('nombre', 'Nombre', e?.nombre, 'text', LETRAS)}${campo('apellido', 'Apellido', e?.apellido, 'text', LETRAS)}
        <div class="row">${campo('legajo', 'Legajo', e?.legajo, 'text', 'data-solo="numeros" maxlength="8" inputmode="numeric" autocomplete="off" required')}
        ${admin ? html`${campo('curso', 'Curso', e?.curso, 'text', CURSO)}<datalist id="dl-cursos">${opcionesCurso(cursos)}</datalist>`
          : html`<label>Curso<select name="curso" required>${opcion('', 'Elegí un curso')}${opcionesCurso(cursos, e?.curso)}</select></label>`}</div>
        ${acceso(e && accesoDe('alumno', e.id)?.usuario)}${botones(e, 'Registrar alumno')}
      `)}</div>
    <div class="card"><h2>Alumnos (${lista.length})</h2>
      <form class="filtros" data-ir="alumnos"><input type="search" name="q" value="${q.q}" placeholder="Buscar por nombre, legajo o curso" aria-label="Buscar alumnos">
        <select name="curso" data-auto aria-label="Filtrar por curso">${opcion('', 'Todos los cursos')}${opcionesCurso(cursos, q.curso)}</select><button class="btn">Buscar</button></form>
      ${lista.length ? [tabla(['Legajo', 'Alumno', 'Curso', 'Usuario', '#Promedio', ''], visto.map((a) => {
        const p = promedio(notasDe(a.id).map((n) => n.nota));
        return html`<tr><td>${a.legajo}</td><td><b>${nombre(a)}</b>${revisarFila('alumnos_guardar', a)}</td><td><span class="tag">${a.curso}</span></td>
          <td>${accesoDe('alumno', a.id)?.usuario || html`<span class="muted">Sin acceso</span>`}</td><td class="n${bajo(p)}">${dec(p)}</td>
          <td class="act"><a class="btn sm" href="${enlace('alumnos', { ...q, editar: a.id })}">Editar</a>
          ${admin && eliminar('alumnos_eliminar', a.id, `Vas a eliminar a ${nombre(a)}. También se borran sus notas, asistencias y su usuario.`)}</td></tr>`;
      })), mas] : vacio('No hay alumnos para mostrar.')}</div></div>`;
  },

  profesores(q) {
    const e = buscarId('profesores', q.editar), materias = materiasOrdenadas();
    const lista = ordenar(db.profesores, nombre)
      .filter((p) => !q.q || simple(`${p.nombre} ${p.apellido} ${p.especialidad || ''}`).includes(simple(q.q)));
    return html`${encabezado('Profesores', 'Registrá a los docentes, sus datos y su usuario para ingresar al sistema.')}
    <div class="grid"><div class="card"><h2>${e ? 'Modificar profesor' : 'Nuevo profesor'}</h2>
      ${formulario('profesores_guardar', e?.id, html`
        ${campo('nombre', 'Nombre', e?.nombre, 'text', LETRAS)}${campo('apellido', 'Apellido', e?.apellido, 'text', LETRAS)}
        ${campo('email', 'Email', e?.email, 'text', 'data-solo="email" inputmode="email" autocapitalize="none" maxlength="80" autocomplete="off" placeholder="nombre@escuela.edu.ar"')}${campo('especialidad', 'Especialidad', e?.especialidad, 'text', 'maxlength="50" autocomplete="off" placeholder="Ej: Matemática"')}
        ${acceso(e && accesoDe('profesor', e.id)?.usuario)}${botones(e, 'Registrar profesor')}
      `)}</div>
    <div class="card"><h2>Profesores (${lista.length})</h2>
      <form class="filtros" data-ir="profesores"><input type="search" name="q" value="${q.q}" placeholder="Buscar profesor" aria-label="Buscar profesores"><button class="btn">Buscar</button></form>
      ${lista.length ? tabla(['Profesor', 'Usuario', 'Materias', ''], lista.map((p) => {
        const suyas = materias.filter((m) => m.profesor_id === p.id);
        return html`<tr><td><b>${nombre(p)}</b>${revisarFila('profesores_guardar', p)}<br><span class="muted">${p.especialidad}</span><br><span class="muted" style="overflow-wrap:anywhere;font-size:13px">${p.email}</span></td>
          <td>${accesoDe('profesor', p.id)?.usuario || html`<span class="muted">Sin acceso</span>`}</td>
          <td>${suyas.length ? suyas.map((m) => html`<span class="tag">${m.nombre} · ${m.curso}</span> `) : html`<span class="muted">Sin materias</span>`}</td>
          <td class="act"><a class="btn sm" href="${enlace('profesores', { ...q, editar: p.id })}">Editar</a>
          ${eliminar('profesores_eliminar', p.id, `Vas a eliminar a ${nombre(p)}. Sus materias quedan sin asignar y se borra su usuario.`)}</td></tr>`;
      })) : vacio('No hay profesores para mostrar.')}</div></div>`;
  },

  materias(q) {
    const e = buscarId('materias', q.editar), lista = materiasOrdenadas();
    return html`${encabezado('Materias', 'Agregá materias y relacionalas con un curso y el profesor a cargo. El curso de la materia define qué ve cada profesor.')}
    <div class="grid"><div class="card"><h2>${e ? 'Modificar materia' : 'Nueva materia'}</h2>
      ${formulario('materias_guardar', e?.id, html`
        ${campo('nombre', 'Materia', e?.nombre, 'text', 'required maxlength="50" autocomplete="off" placeholder="Ej: Geografía"')}
        ${campo('curso', 'Curso', e?.curso, 'text', CURSO)}<datalist id="dl-cursos">${opcionesCurso(misCursos())}</datalist>
        <label>Profesor a cargo<select name="profesor_id">${opcion('', 'Sin asignar')}${ordenar(db.profesores, nombre).map((p) => opcion(p.id, nombre(p), e?.profesor_id))}</select></label>
        ${botones(e, 'Agregar materia')}
      `)}</div>
    <div class="card"><h2>Materias por curso (${lista.length})</h2>${lista.length ? tabla(['Curso', 'Materia', 'Profesor', '#Alumnos', ''], lista.map((m) => {
      const p = buscarId('profesores', m.profesor_id);
      return html`<tr><td><span class="tag">${m.curso}</span></td><td><b>${m.nombre}</b>${revisarFila('materias_guardar', m)}</td><td>${p ? nombre(p) : html`<span class="muted">Sin asignar</span>`}</td>
        <td class="n">${db.alumnos.filter((a) => a.curso === m.curso).length}</td>
        <td class="act"><a class="btn sm" href="${enlace('materias', { ...q, editar: m.id })}">Editar</a>
        ${eliminar('materias_eliminar', m.id, `Vas a eliminar ${m.nombre} (${m.curso}). También se borran sus notas.`)}</td></tr>`;
    })) : vacio('Todavía no hay materias.')}</div></div>`;
  },

  calificaciones(q) {
    const admin = esAdmin(), cursos = misCursos(), visibles = misAlumnos();
    let e = buscarId('notas', q.editar);
    if (e && !puedeEditarMateria(buscarId('materias', e.materia_id))) e = null;
    const alumno = alumnoVisible(q.alumno || e?.alumno_id);
    const paraElegir = visibles.filter((a) => e || !q.curso || a.curso === q.curso);
    const materias = alumno ? materiasOrdenadas().filter((m) => puedeEditarMateria(m) && m.curso === alumno.curso) : [];
    const notas = notasRecientes(new Set(visibles.map((a) => a.id)))
      .filter((n) => (!q.fa || n.alumno_id === q.fa) && (!q.fm || n.materia_id === q.fm));
    const [visto, mas] = parte(notas, q);
    return html`${encabezado('Calificaciones', admin
      ? 'Elegí un alumno y una materia, ingresá la nota y guardala. Abajo podés consultar el rendimiento de cada alumno.'
      : 'Cargá notas en tus materias. Ves las notas de todos los alumnos de tus cursos.')}
    <div class="grid"><div class="card"><h2>${e ? 'Modificar nota' : 'Cargar nota'}</h2>
      ${formulario('calificaciones_guardar', e?.id, html`
        ${!e && html`<label>Curso<select data-recarga="curso">${opcion('', admin ? 'Todos los cursos' : 'Todos mis cursos')}${opcionesCurso(cursos, q.curso)}</select></label>`}
        <label>Alumno<select name="alumno_id" data-recarga="alumno" required>${opcion('', 'Elegí un alumno')}${paraElegir.map((a) => opcion(a.id, `${nombre(a)} · ${a.curso}`, alumno?.id))}</select></label>
        <label>Materia<select name="materia_id" required>${opcion('', !alumno ? 'Primero elegí un alumno' : materias.length ? 'Elegí una materia' : 'No tenés materias en ese curso')}
          ${materias.map((m) => opcion(m.id, `${m.nombre} · ${m.curso}`, e?.materia_id))}</select></label>
        <div class="row"><label>Instancia<select name="instancia">${INSTANCIAS.map((i) => opcion(i, i, e?.instancia))}</select></label>
          ${campo('nota', 'Nota (1 a 10)', e && String(e.nota).replace('.', ','), 'text', 'data-solo="nota" maxlength="4" inputmode="decimal" autocomplete="off" required placeholder="Ej: 7,5"')}</div>
        ${campo('fecha', 'Fecha', e?.fecha || hoy(), 'date', `required min="${primerDia()}" max="${hoy()}"`)}${botones(e, 'Guardar nota')}
      `)}</div>
    <div class="card"><h2>Notas (${notas.length}) · promedio ${dec(promedio(notas.map((n) => n.nota)))}</h2>
      <form class="filtros" data-ir="calificaciones"><select name="fa" data-auto aria-label="Filtrar por alumno">${opcion('', 'Todos los alumnos')}${visibles.map((a) => opcion(a.id, nombre(a), q.fa))}</select>
        <select name="fm" data-auto aria-label="Filtrar por materia">${opcion('', 'Todas las materias')}${materiasOrdenadas().filter((m) => cursos.includes(m.curso)).map((m) => opcion(m.id, `${m.nombre} · ${m.curso}`, q.fm))}</select></form>
      ${notas.length ? [tabla(['Fecha', 'Alumno', 'Materia', 'Instancia', '#Nota', ''], visto.map((n) => {
        const a = buscarId('alumnos', n.alumno_id), m = buscarId('materias', n.materia_id);
        return html`<tr><td>${fechaLinda(n.fecha)}</td><td><b>${nombre(a)}</b></td><td>${m?.nombre}</td><td>${n.instancia}</td><td class="n${bajo(n.nota)}">${dec(n.nota)}</td>
          <td class="act">${puedeEditarMateria(m) && html`<a class="btn sm" href="${enlace('calificaciones', { ...q, alumno: '', editar: n.id })}">Editar</a>
          ${eliminar('calificaciones_eliminar', n.id, `Vas a eliminar la nota de ${nombre(a)} en ${m.nombre}.`)}`}</td></tr>`;
      })), mas] : vacio('No hay notas con estos filtros.')}
      <p class="note">Las notas menores a 6 se marcan en rojo.${!admin && ' Solo podés editar las notas de tus materias.'}</p></div></div>`;
  },

  asistencias(q) {
    const cursos = misCursos(), curso = cursos.includes(q.curso) ? q.curso : cursos[0] || '', fecha = q.fecha >= primerDia() && q.fecha <= hoy() ? q.fecha : hoy();
    const lista = ordenar(db.alumnos.filter((a) => a.curso === curso), nombre);
    const estado = (a) => asistenciasDe(a.id).find((x) => x.fecha === fecha)?.estado;
    const c = contar(lista.map(estado));
    const fijos = html`<input type="hidden" name="curso" value="${curso}"><input type="hidden" name="fecha" value="${fecha}">`;
    return html`${encabezado('Asistencias', 'Tomá lista por curso y fecha: presente, ausente o tarde. Cada marca se guarda al instante.')}
    <div class="grid"><div class="card"><h2>Tomar lista</h2>
      <form data-ir="asistencias"><label>Curso<select name="curso" data-auto>${opcionesCurso(cursos, curso)}</select></label>${campo('fecha', 'Fecha', fecha, 'date', `data-auto min="${primerDia()}" max="${hoy()}"`)}</form>
      <div class="sum" style="margin-top:14px"><span class="tag">Presentes: ${c.P}</span><span class="tag">Ausentes: ${c.A}</span><span class="tag">Tarde: ${c.T}</span><span class="tag">Sin marcar: ${lista.length - c.P - c.A - c.T}</span></div>
      <form data-accion="asistencias_marcar">${fijos}<button class="btn" name="todos" value="1"${crudo(lista.length ? '' : ' disabled')}>Marcar a todos presentes</button></form></div>
    <div class="card"><h2>${curso || 'Sin cursos'} · ${fechaLinda(fecha)}</h2>${lista.length ? tabla(['Alumno', 'Estado', '#Asistencia total'], lista.map((a) =>
      html`<tr><td><b>${nombre(a)}</b></td><td><form data-accion="asistencias_marcar" class="seg" role="group" aria-label="Estado de ${nombre(a)}">${fijos}<input type="hidden" name="alumno_id" value="${a.id}">
        ${Object.entries(ESTADOS).map(([k, t]) => html`<button name="estado" value="${k}" data-v="${k}" aria-pressed="${String(estado(a) === k)}">${t}</button>`)}</form></td>
        <td class="n">${pct(porcentajeAsistencia(asistenciasDe(a.id)))}</td></tr>`)) : vacio('No hay alumnos en este curso.')}
      <p class="note">“Asistencia total” cuenta presentes y llegadas tarde sobre todas las fechas registradas.</p></div></div>`;
  },

  usuarios(q) {
    const rol = ROLES[q.rol] ? q.rol : 'profesor', cambiar = buscarId('usuarios', Number(q.cambiar));
    const tablaRol = { profesor: 'profesores', alumno: 'alumnos' }[rol];
    const libres = tablaRol ? ordenar(db[tablaRol].filter((p) => !accesoDe(rol, p.id)), nombre) : [];
    const lista = ordenar(db.usuarios.filter((u) => !q.filtro || u.rol === q.filtro), (u) => `${u.rol} ${u.usuario}`);
    const pertenece = (u) => (u.rol === 'admin' ? '—' : nombre(buscarId(u.rol === 'profesor' ? 'profesores' : 'alumnos', u.ref_id)));
    const [visto, mas] = parte(lista, q);
    return html`${encabezado('Usuarios y accesos', 'Creá usuarios y contraseñas para administración, profesores y alumnos. Cada rol ve solo lo que le corresponde.')}
    <div class="grid"><div><div class="card">${cambiar ? html`<h2>Cambiar contraseña</h2>
      <form data-accion="usuarios_clave" data-clave="usuarios_clave-${cambiar.id}-${vez}" novalidate><input type="hidden" name="id" value="${cambiar.id}"><p class="muted" style="margin:0">Usuario: <b>${cambiar.usuario}</b> · ${ROLES[cambiar.rol]}</p>
        ${campo('clave', 'Nueva contraseña', '', 'password', 'required minlength="4" autocomplete="new-password" autofocus')}${botones(true, '', 'Guardar contraseña')}</form>`
      : html`<h2>Nuevo usuario</h2><form data-accion="usuarios_crear" data-clave="usuarios_crear-${vez}" novalidate>
        <label>Rol<select name="rol" data-recarga="rol">${['profesor', 'alumno', 'admin'].map((r) => opcion(r, ROLES[r], rol))}</select></label>
        ${rol !== 'admin' && html`<label>${ROLES[rol]}<select name="ref_id" required>${opcion('', libres.length ? 'Elegí a quién pertenece' : 'Todos ya tienen usuario')}${libres.map((p) => opcion(p.id, nombre(p) + (p.curso ? ` · ${p.curso}` : '')))}</select></label>`}
        ${campo('usuario', 'Usuario', '', 'text', 'data-solo="usuario" maxlength="30" autocapitalize="none" required autocomplete="off" placeholder="Ej: nombre.apellido"')}${campo('clave', 'Contraseña', '', 'password', 'required minlength="4" autocomplete="new-password"')}
        <button class="btn pri">Crear usuario</button></form>`}</div>
      <div class="card" style="margin-top:14px;padding:14px;background:var(--side)"><p class="muted" style="margin:0"><b>Administración</b> ve y edita todo. <b>Profesor</b> crea alumnos y ve solo las notas de sus cursos. <b>Alumno</b> ve solo sus notas y su asistencia.</p></div></div>
    <div class="card"><h2>Usuarios (${lista.length})</h2>
      <form class="filtros" data-ir="usuarios"><select name="filtro" data-auto aria-label="Filtrar por rol">${opcion('', 'Todos los roles')}${Object.entries(ROLES).map(([k, v]) => opcion(k, v, q.filtro))}</select></form>
      ${tabla(['Usuario', 'Rol', 'Pertenece a', ''], visto.map((u) => html`<tr><td><b>${u.usuario}</b></td><td><span class="rol">${ROLES[u.rol]}</span></td><td>${pertenece(u)}</td>
        <td class="act"><a class="btn sm" href="${enlace('usuarios', { ...q, cambiar: u.id })}">Contraseña</a>
        ${u.id !== yo.id && eliminar('usuarios_eliminar', u.id, `Vas a eliminar el acceso de ${u.usuario}. Sus datos escolares no se borran.`)}</td></tr>`))}${mas}</div></div>`;
  },

  configuracion() {
    return html`${encabezado('Configuración', 'Elegí la paleta de colores y el modo de la pantalla. Se guarda en tu usuario.')}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))"><div class="card"><h2>Paleta de colores</h2>
      <form data-accion="apariencia"><div class="sw" style="margin:0">${PALETAS.map(([n, c]) => html`<button name="tema" value="${c}" aria-pressed="${String(yo.tema === c)}"><i style="background:${c}"></i>${n}</button>`)}</div></form>
      <form data-accion="apariencia" style="margin-top:14px">${campo('tema', 'Color personalizado', temaActual(), 'color', 'data-auto')}</form>
      <h2 style="margin-top:20px">Modo</h2><form data-accion="apariencia" class="seg" role="group" aria-label="Modo de color">${[['light', 'Claro'], ['dark', 'Oscuro'], ['auto', 'Automático']].map(([v, t]) => html`<button name="modo" value="${v}" aria-pressed="${String(yo.modo === v)}">${t}</button>`)}</form>
      <h2 style="margin-top:20px">Vista previa</h2><div class="prev"><div class="stat key" style="padding:14px"><b style="font-size:28px">8</b><span>Alumnos registrados</span></div>
        <div class="btns"><button class="btn pri" type="button">Botón principal</button><span class="rol" style="align-self:center">${ROLES[yo.rol]}</span></div>
        <div class="bar"><span>1° A</span><i><em style="width:72%"></em></i><span class="n">7,2</span></div></div></div>
    <div><div class="card"><h2>Cambiar mi contraseña</h2><form data-accion="mi_clave" data-clave="mi_clave-${vez}" novalidate>
      ${campo('actual', 'Contraseña actual', '', 'password', 'required autocomplete="current-password"')}${campo('nueva', 'Contraseña nueva', '', 'password', 'required minlength="4" autocomplete="new-password"')}
      ${campo('repite', 'Repetir contraseña nueva', '', 'password', 'required minlength="4" autocomplete="new-password"')}<button class="btn pri">Cambiar contraseña</button></form>
      <p class="note">Usuario: <b>${yo.usuario}</b> · ${ROLES[yo.rol]}</p></div>
    ${esAdmin() && html`<div class="card" style="margin-top:20px"><h2>Datos del sistema</h2>
      <p class="muted" style="margin:0 0 14px">Todo se guarda en este navegador. Para pasarlo a otra computadora, descargá una copia y restaurala allá.</p>
      <div class="btns"><button class="btn" data-boton="descargar">Descargar copia</button><button class="btn" data-boton="restaurar">Restaurar copia</button><button class="btn del" data-boton="ejemplo">Volver a los datos de ejemplo</button></div>
      <input type="file" id="archivo" accept=".json,application/json" hidden></div>`}</div></div>`;
  },
};

function pantallaLogin() {
  return html`<div class="login" data-clave="login"><div class="lcard">${logo}<h1>Iniciar sesión</h1><p>Ingresá con tu usuario y contraseña.</p>
    <form data-accion="entrar" data-clave="entrar" novalidate>${campo('usuario', 'Usuario', '', 'text', 'autocomplete="username" autocapitalize="none" required autofocus')}
      ${campo('clave', 'Contraseña', '', 'password', 'autocomplete="current-password" required')}<button class="btn pri">Ingresar</button></form>
    <div class="demo">Usuarios de prueba:<br><b>admin</b> / admin123 · administración<br><b>diego.herrera</b> / profe123 · profesor de 1° A<br><b>martina.lopez</b> / alumno123 · alumna de 1° A</div></div></div>`;
}

function estructura(ruta, contenido) {
  const quien = esAdmin() ? 'Administración' : nombre(buscarId(yo.rol === 'profesor' ? 'profesores' : 'alumnos', yo.ref_id));
  return html`<div class="app" data-clave="app"><aside>${logo}<nav>${MENU[yo.rol].map((r) => html`<a href="${enlace(r)}" title="${TITULOS[r]}"${crudo(r === ruta ? ' aria-current="page"' : '')}>
      <svg viewBox="0 0 24 24">${crudo(ICONOS[r])}</svg><span class="lg">${TITULOS[r]}</span><span class="sh">${CORTOS[r] || TITULOS[r]}</span></a>`)}</nav>
    <div class="me"><b>${quien}</b><span class="rol">${ROLES[yo.rol]}</span>
      <form data-accion="salir"><button class="out" title="Cerrar sesión"><svg viewBox="0 0 24 24"><path d="M15 4h4a1 1 0 011 1v14a1 1 0 01-1 1h-4M10 17l5-5-5-5M15 12H3"/></svg>Cerrar sesión</button></form>
      <span class="mode">HTML · JavaScript</span></div></aside><main data-clave="${ruta}">${contenido}</main></div>`;
}

// ------------------------------------------------------------ acciones (lo que antes hacía el servidor)
const soloRol = (...roles) => exigir(yo && roles.includes(yo.rol), 'No tenés permiso para hacer eso.');
const quitar = (t, condicion) => { db[t] = db[t].filter((x) => !condicion(x)); };
const unico = (t, id, campos, datos, mensaje) => exigir(
  !db[t].some((x) => x.id !== id && campos.every((c) => simple(x[c] ?? '') === simple(datos[c]))), mensaje, campos[0]);
const usuarioLibre = (id, usuario) => unico('usuarios', id, ['usuario'], { usuario }, 'Ese usuario ya existe. Probá con otro.');
// Vuelve a la misma lista, con sus filtros, cerrando lo que se estaba editando
const volver = () => { const [ruta, { editar, cambiar, alumno, ...q }] = leerRuta(); return enlace(ruta, q); };

function guardarFila(t, id, datos) {
  if (id) {
    const fila = buscarId(t, id);
    exigir(fila, 'Ese registro ya no existe.');
    Object.assign(fila, datos);
    return id;
  }
  const nuevo = nuevoId();
  db[t].push({ id: nuevo, ...datos });
  return nuevo;
}
function crearUsuario(usuario, clave, rol, ref_id) {
  usuarioLibre(null, usuario);
  db.ultimoUsuario = Math.max(db.ultimoUsuario || 0, ...db.usuarios.map((u) => u.id)) + 1;
  db.usuarios.push({ id: db.ultimoUsuario, usuario, hash: crearHash(clave), rol, ref_id, tema: '#1d5bd8', modo: 'auto' });
}
function guardarAcceso(rol, ref_id, f) {
  const { usuario } = f, actual = accesoDe(rol, ref_id);
  if (!usuario && !f.clave) return;
  if (!actual) {
    exigir(usuario && f.clave, 'Para crear el acceso completá usuario y contraseña.', usuario ? 'clave' : 'usuario');
    crearUsuario(usuario, f.clave, rol, ref_id);
    return;
  }
  if (usuario) { usuarioLibre(actual.id, usuario); actual.usuario = usuario; }
  if (f.clave) actual.hash = crearHash(f.clave);
}

// Cada acción recibe los datos del formulario y devuelve { msj, ir }.
const acciones = {
  entrar(f) {
    const u = db.usuarios.find((x) => x.usuario === f.usuario.toLowerCase());
    exigir(u && claveCorrecta(f.clave, u.hash), 'Usuario o contraseña incorrectos.');
    sesion.poner(u.id);
    yo = u;
    return { ir: enlace(inicio()) };
  },
  salir() { sesion.poner(0); return { ir: '#/login' }; },

  alumnos_guardar(f) {
    soloRol('admin', 'profesor');
    const datos = { nombre: f.nombre, apellido: f.apellido, legajo: f.legajo, curso: f.curso };
    exigir(esAdmin() || misCursos().includes(f.curso), 'Solo podés registrar alumnos en tus cursos.', 'curso');
    exigir(!f.id || alumnoVisible(f.id), 'No podés modificar ese alumno.');
    unico('alumnos', f.id, ['legajo'], datos, 'Ya hay un alumno con ese legajo.');
    guardarAcceso('alumno', guardarFila('alumnos', f.id, datos), f);
    return { msj: f.id ? 'Cambios guardados.' : 'Alumno registrado.', ir: volver() };
  },
  alumnos_eliminar(f) {
    soloRol('admin');
    quitar('notas', (n) => n.alumno_id === f.id);
    quitar('asistencias', (a) => a.alumno_id === f.id);
    quitar('usuarios', (u) => u.rol === 'alumno' && u.ref_id === f.id);
    quitar('alumnos', (a) => a.id === f.id);
    return { msj: 'Alumno eliminado.' };
  },
  profesores_guardar(f) {
    soloRol('admin');
    if (f.email) unico('profesores', f.id, ['email'], f, 'Ya hay un profesor con ese email.');
    const id = guardarFila('profesores', f.id, { nombre: f.nombre, apellido: f.apellido, email: f.email, especialidad: f.especialidad });
    guardarAcceso('profesor', id, f);
    return { msj: f.id ? 'Cambios guardados.' : 'Profesor registrado.', ir: volver() };
  },
  profesores_eliminar(f) {
    soloRol('admin');
    db.materias.forEach((m) => { if (m.profesor_id === f.id) m.profesor_id = null; });
    quitar('usuarios', (u) => u.rol === 'profesor' && u.ref_id === f.id);
    quitar('profesores', (p) => p.id === f.id);
    return { msj: 'Profesor eliminado.' };
  },
  materias_guardar(f) {
    soloRol('admin');
    const datos = { nombre: f.nombre, curso: f.curso, profesor_id: f.profesor_id || null };
    unico('materias', f.id, ['nombre', 'curso'], datos, 'Esa materia ya existe en ese curso.');
    const antes = f.id && buscarId('materias', f.id);
    exigir(!antes || antes.curso === f.curso || !db.notas.some((n) => n.materia_id === f.id), 'Esta materia ya tiene notas: no se puede pasar a otro curso.', 'curso');
    guardarFila('materias', f.id, datos);
    return { msj: f.id ? 'Cambios guardados.' : 'Materia agregada.', ir: volver() };
  },
  materias_eliminar(f) {
    soloRol('admin');
    quitar('notas', (n) => n.materia_id === f.id);
    quitar('materias', (m) => m.id === f.id);
    return { msj: 'Materia eliminada.' };
  },
  calificaciones_guardar(f) {
    soloRol('admin', 'profesor');
    const al = alumnoVisible(f.alumno_id), m = buscarId('materias', f.materia_id);
    exigir(al && puedeEditarMateria(m) && m.curso === al.curso, 'Solo podés cargar notas de tus materias y de alumnos de tus cursos.');
    const anterior = f.id && buscarId('notas', f.id);
    exigir(!anterior || puedeEditarMateria(buscarId('materias', anterior.materia_id)), 'No podés modificar esa nota.');
    exigir(INSTANCIAS.includes(f.instancia), 'Elegí la instancia.', 'instancia');
    const datos = { alumno_id: al.id, materia_id: m.id, instancia: f.instancia, nota: f.nota, fecha: f.fecha };
    unico('notas', f.id, ['instancia', 'alumno_id', 'materia_id'], datos, `${al.nombre} ya tiene nota de ${f.instancia} en ${m.nombre}. Editá esa nota.`);
    guardarFila('notas', f.id, datos);
    return { msj: f.id ? 'Cambios guardados.' : 'Nota guardada.', ir: volver() };
  },
  calificaciones_eliminar(f) {
    soloRol('admin', 'profesor');
    exigir(puedeEditarMateria(buscarId('materias', buscarId('notas', f.id)?.materia_id)), 'No podés eliminar esa nota.');
    quitar('notas', (n) => n.id === f.id);
    return { msj: 'Nota eliminada.' };
  },
  asistencias_marcar(f) {
    soloRol('admin', 'profesor');
    exigir(misCursos().includes(f.curso), 'Ese curso no es tuyo.');
    const marcar = (alumno_id, estado) => {
      quitar('asistencias', (a) => a.alumno_id === alumno_id && a.fecha === f.fecha);
      db.asistencias.push({ alumno_id, fecha: f.fecha, estado });
    };
    if (f.todos) {
      db.alumnos.filter((a) => a.curso === f.curso).forEach((a) => marcar(a.id, 'P'));
      return { msj: 'Todos marcados presentes.' };
    }
    exigir(alumnoVisible(f.alumno_id) && ESTADOS[f.estado], 'No se pudo marcar la asistencia.');
    marcar(f.alumno_id, f.estado);
    return {};
  },
  usuarios_crear(f) {
    soloRol('admin');
    exigir(ROLES[f.rol], 'Elegí un rol.', 'rol');
    exigir(f.rol === 'admin' || (buscarId(f.rol === 'alumno' ? 'alumnos' : 'profesores', f.ref_id) && !accesoDe(f.rol, f.ref_id)), 'Esa persona ya tiene usuario.', 'ref_id');
    crearUsuario(f.usuario, f.clave, f.rol, f.rol === 'admin' ? null : f.ref_id);
    return { msj: 'Usuario creado.', ir: volver() };
  },
  usuarios_clave(f) {
    soloRol('admin');
    exigir(buscarId('usuarios', Number(f.id)), 'Ese usuario ya no existe.');
    buscarId('usuarios', Number(f.id)).hash = crearHash(f.clave);
    return { msj: 'Contraseña cambiada.', ir: volver() };
  },
  usuarios_eliminar(f) {
    soloRol('admin');
    exigir(Number(f.id) !== yo.id, 'No podés eliminar tu propio usuario.');
    quitar('usuarios', (u) => u.id === Number(f.id));
    return { msj: 'Usuario eliminado.' };
  },
  apariencia(f) {
    soloRol('admin', 'profesor', 'alumno');
    if (ES_COLOR.test(f.tema || '')) yo.tema = f.tema.toLowerCase();
    if (['light', 'dark', 'auto'].includes(f.modo)) yo.modo = f.modo;
    return { msj: 'Preferencia guardada.' };
  },
  mi_clave(f) {
    soloRol('admin', 'profesor', 'alumno');
    exigir(claveCorrecta(f.actual, yo.hash), 'La contraseña actual no es correcta.', 'actual');
    exigir(f.nueva === f.repite, 'Las contraseñas nuevas no coinciden.', 'repite');
    yo.hash = crearHash(f.nueva);
    return { msj: 'Contraseña cambiada.' };
  },
};

// ------------------------------------------------------------ copia de los datos (solo administración)
const botonesDatos = {
  descargar() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' }));
    a.download = `edugestion ${hoy()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    avisar('Copia descargada.');
  },
  restaurar() { $('#archivo').click(); },
  ejemplo() {
    confirmar('¿Volver a los datos de ejemplo?', 'Se borra todo lo que cargaste en este navegador.', 'Borrar y volver', () => reemplazar(datosDeEjemplo(), 'Datos de ejemplo cargados.'));
  },
};
function reemplazar(datos, mensaje) {
  guardarDatos(datos);
  sesion.poner(0);
  navegar('#/login');
  avisar(`${mensaje} Iniciá sesión de nuevo.`);
}
async function restaurarDesde(archivo) {
  let d = null;
  try { d = JSON.parse(await archivo.text()); } catch { /* se avisa abajo */ }
  if (!datosValidos(d)) { avisar('Ese archivo no es una copia de EduGestión.'); return; }
  confirmar('¿Restaurar esta copia?', `Reemplaza todo lo que hay en este navegador por “${archivo.name}” (${d.alumnos.length} alumnos, ${d.notas.length} notas).`, 'Restaurar', () => reemplazar(d, 'Copia restaurada.'));
}

// ------------------------------------------------------------ navegación y dibujo
const temaActual = () => (yo && ES_COLOR.test(yo.tema || '') ? yo.tema : '#1d5bd8');
let vistaDibujada = '';

// Compara lo que hay en pantalla con lo nuevo y cambia solo las diferencias.
// Así los botones no desaparecen mientras se hace clic y no se pierde lo escrito.
function igualar(viejo, nuevo) {
  if (viejo.nodeName !== nuevo.nodeName || viejo.dataset?.clave !== nuevo.dataset?.clave) { viejo.replaceWith(nuevo); return; }
  if (viejo.nodeType !== 1) { if (viejo.data !== nuevo.data) viejo.data = nuevo.data; return; }
  for (const { name } of [...viejo.attributes]) if (!nuevo.hasAttribute(name) && name !== 'data-l') viejo.removeAttribute(name);
  for (const { name, value } of nuevo.attributes) if (viejo.getAttribute(name) !== value) viejo.setAttribute(name, value);
  const a = [...viejo.childNodes], b = [...nuevo.childNodes];
  b.forEach((n, i) => { if (a[i]) igualar(a[i], n); else viejo.append(n); });
  a.slice(b.length).forEach((n) => n.remove());
}
function actualizar(contenido) {
  const raiz = $('#raiz'), molde = document.createElement('template');
  molde.innerHTML = `<div id="raiz">${contenido}</div>`;
  const escrito = new Map([...raiz.querySelectorAll('form[data-clave]')].map((f) =>
    [f.dataset.clave, [...f.elements].filter((c) => c.name && c.type !== 'hidden' && !c.dataset.recarga).map((c) => [c.name, c.value])]));
  igualar(raiz, molde.content.firstChild);
  raiz.querySelectorAll('select').forEach((c) => { c.value = ([...c.options].find((o) => o.hasAttribute('selected')) || c.options[0])?.value ?? ''; });
  raiz.querySelectorAll('input:not([type=hidden]):not([type=file])').forEach((c) => { const v = c.getAttribute('value') || ''; if (c.value !== v) c.value = v; });
  raiz.querySelectorAll('form[data-clave]').forEach((f) => (escrito.get(f.dataset.clave) || []).forEach(([k, v]) => {
    const c = f.elements[k];
    if (c && c.value !== v && (c.tagName !== 'SELECT' || [...c.options].some((o) => o.value === v))) c.value = v;
  }));
}

function leerRuta() {
  const [ruta, q = ''] = location.hash.replace(/^#\/?/, '').split('?');
  return [ruta, Object.fromEntries(new URLSearchParams(q))];
}
function dibujar() {
  cargar();
  indice = armarIndice();
  let [ruta, q] = leerRuta();
  if (!yo) ruta = 'login';
  else if (!MENU[yo.rol].includes(ruta)) {
    if (pantallas[ruta]) avisar('No tenés permiso para entrar a esa sección.');
    ruta = inicio();
    q = {};
  }
  if (leerRuta()[0] !== ruta) history.replaceState(null, '', enlace(ruta));
  const raiz = document.documentElement;
  raiz.style.setProperty('--acc', temaActual());
  if (yo && ['light', 'dark'].includes(yo.modo)) raiz.dataset.modo = yo.modo; else delete raiz.dataset.modo;
  document.title = `EduGestión · ${TITULOS[ruta] || 'Iniciar sesión'}`;
  actualizar(escapar(yo ? estructura(ruta, pantallas[ruta](q)) : pantallaLogin()));
  indice = null;

  // En el celular, cada celda muestra el nombre de su columna
  document.querySelectorAll('table.stack').forEach((t) => {
    const titulos = [...t.rows[0].cells].map((c) => c.textContent);
    for (const fila of t.tBodies[0].rows) for (const c of fila.cells) if (c.dataset.l !== titulos[c.cellIndex]) c.dataset.l = titulos[c.cellIndex];
  });
  const vista = [ruta, q.editar, q.cambiar].join(' ');
  if (vista === vistaDibujada) return;
  const otraPantalla = ruta !== vistaDibujada.split(' ')[0];
  vistaDibujada = vista;
  const nav = $('nav'), activo = nav?.querySelector('[aria-current=page]');
  if (activo && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = activo.offsetLeft - (nav.clientWidth - activo.offsetWidth) / 2;
  if (otraPantalla || q.editar || q.cambiar) scrollTo(0, 0);
  if (otraPantalla || q.cambiar) $('#raiz [autofocus]')?.focus();
}
// Cambia de dirección y dibuja una sola vez, también si la dirección es la misma.
function navegar(destino) {
  if (destino && destino !== location.hash) history.pushState(null, '', destino);
  dibujar();
}

// Muestra u oculta el error debajo de un casillero
function marcar(campo, mensaje) {
  if (!campo) return;
  const caja = campo.closest('label');
  let error = caja?.querySelector('.falla');
  if (!mensaje) { error?.remove(); campo.removeAttribute('aria-invalid'); campo.removeAttribute('aria-describedby'); return; }
  if (!error && caja) {
    error = document.createElement('small');
    error.className = 'falla';
    error.id = `falla-${campo.name}`;
    caja.append(error);
  }
  if (error) error.textContent = mensaje;
  campo.setAttribute('aria-invalid', 'true');
  campo.setAttribute('aria-describedby', `falla-${campo.name}`);
}

function ejecutar(accion, f, form) {
  cargar();
  try {
    const { msj, ir } = acciones[accion](revisar(accion, f));
    if (accion !== 'entrar' && accion !== 'salir') guardarDatos(db);
    if (form?.dataset.clave) vez++;
    $('#toast').classList.remove('on');
    navegar(ir);
    if (msj) avisar(guardadoBloqueado ? `${msj} Ojo: este navegador no deja guardar, se pierde al cerrar.` : msj);
  } catch (e) {
    olvidarLectura();                               // se descartan los cambios a medias
    if (!(e instanceof Aviso)) throw e;
    if (form) [...form.elements].forEach((c) => c.name && c.type !== 'hidden' && marcar(c, e.campos[c.name]));
    form?.querySelector('[aria-invalid]')?.focus();
    avisar(e.message);                              // el formulario queda como estaba, para corregir
  }
}

let relojAviso;
function avisar(texto) {
  $('#toast').textContent = texto;
  $('#toast').classList.add('on');
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => $('#toast').classList.remove('on'), 3200);
}

let alConfirmar = null, volverFoco = null;
function confirmar(titulo, texto, boton, hacer) {
  volverFoco = document.activeElement;
  alConfirmar = hacer;
  $('#mt').textContent = titulo;
  $('#mm').textContent = `${texto} Esta acción no se puede deshacer.`;
  $('#mok').textContent = boton;
  $('#modal').classList.add('on');
  $('#mno').focus();
}
function cerrarModal() { $('#modal').classList.remove('on'); alConfirmar = null; volverFoco?.focus?.(); }

// ------------------------------------------------------------ eventos
// Las contraseñas se toman tal cual; el resto, sin espacios en las puntas.
const datosDe = (form, boton) => Object.fromEntries([...new FormData(form, boton)]
  .map(([k, v]) => [k, ['clave', 'actual', 'nueva', 'repite'].includes(k) ? v : v.trim()]));

document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target, f = datosDe(form, e.submitter);
  if (form.dataset.ir) navegar(enlace(form.dataset.ir, { ...leerRuta()[1], ver: '', ...f }));
  else if (form.dataset.confirm) confirmar('¿Eliminar?', form.dataset.confirm, 'Eliminar', () => ejecutar(form.dataset.accion, f));
  else if (form.dataset.accion) ejecutar(form.dataset.accion, f, form);
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'archivo') {
    if (el.files[0]) restaurarDesde(el.files[0]);
    el.value = '';
  } else if (el.matches('[data-auto]')) {
    if (el.type === 'date') {
      if (!el.value || el.value < '1900') return;   // todavía está escribiendo el año
      try { fechaPasada(el.value); marcar(el); } catch (e2) { marcar(el, e2.message); return; }
    }
    el.form.requestSubmit();
  } else if (el.matches('[data-recarga]')) {
    // Elegir curso, alumno o rol cambia las opciones; lo demás ya escrito se conserva
    const [ruta, q] = leerRuta(), clave = el.dataset.recarga;
    q[clave] = el.value;
    if (clave === 'curso') delete q.alumno;
    history.replaceState(null, '', enlace(ruta, q));
    dibujar();
  }
});

// Mientras se escribe: lo que no corresponde (letras en el legajo, números en el nombre) no entra
function filtrar(campo) {
  const [prohibido, mensaje] = FILTROS[campo.dataset.solo];
  const limpiar = (t) => (['usuario', 'email'].includes(campo.dataset.solo) ? simple(t).replace(/\s/g, '') : t);
  const antes = limpiar(campo.value), limpio = antes.replace(prohibido, '');
  if (limpio !== campo.value) {
    const cursor = limpiar(campo.value.slice(0, campo.selectionStart)).replace(prohibido, '').length;
    campo.value = limpio;
    campo.setSelectionRange(cursor, cursor);
  }
  marcar(campo, limpio !== antes ? mensaje : '');
}
document.addEventListener('input', (e) => {
  if (e.target.dataset.solo) { if (!e.isComposing) filtrar(e.target); } else if (e.target.hasAttribute?.('aria-invalid')) marcar(e.target);
});
document.addEventListener('compositionend', (e) => { if (e.target.dataset?.solo) filtrar(e.target); });

// Al pasar a otro casillero se revisa el que se dejó y se acomoda (juan pérez → Juan Pérez)
document.addEventListener('focusout', (e) => {
  const c = e.target, regla = REGLAS[c.form?.dataset.accion]?.[c.name];
  if (!regla || c.tagName !== 'INPUT' || c.type === 'hidden' || !c.value || c.form.dataset.accion === 'entrar' || e.relatedTarget?.closest('button, a')) return;
  try {
    const v = regla(c.value);
    if (typeof v === 'string' && v !== c.value) c.value = v;
    marcar(c);
  } catch (e2) { if (!(e2 instanceof Aviso)) throw e2; marcar(c, e2.message); }
});

document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-boton]');
  if (b) { cargar(); if (esAdmin()) botonesDatos[b.dataset.boton](); }
});
$('#mok').addEventListener('click', () => { const hacer = alConfirmar; cerrarModal(); hacer?.(); });
$('#mno').addEventListener('click', cerrarModal);
$('#modal').addEventListener('click', (e) => { if (e.target === e.currentTarget) cerrarModal(); });
document.addEventListener('keydown', (e) => {
  if (!$('#modal').classList.contains('on')) return;
  if (e.key === 'Escape') cerrarModal();
  if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === $('#mno') ? $('#mok') : $('#mno')).focus(); }
});
addEventListener('storage', (e) => { if (e.key === CLAVE_DATOS) dibujar(); });   // cambios hechos en otra pestaña
addEventListener('popstate', dibujar);             // atrás, adelante y enlaces del menú

dibujar();
// Con la página ya visible, se preparan las listas para que el primer guardado no espere
setTimeout(() => { existe('nombres', ''); setTimeout(() => existe('apellidos', ''), 50); }, 300);
