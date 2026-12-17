// EduGestión — datos: se guardan en el navegador (localStorage).
'use strict';

const CLAVE_DATOS = 'edugestion.v1';
const TABLAS = ['usuarios', 'alumnos', 'profesores', 'materias', 'notas', 'asistencias'];

// ------------------------------------------------------------ contraseñas
// SHA-256 escrito a mano para que funcione abriendo el archivo con doble clic.
const SHA_K = [], SHA_H = [];
for (let n = 2; SHA_K.length < 64; n++) {
  let primo = true;
  for (let d = 2; d * d <= n; d++) if (n % d === 0) { primo = false; break; }
  if (!primo) continue;
  const frac = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
  if (SHA_H.length < 8) SHA_H.push(frac(Math.sqrt(n)));
  SHA_K.push(frac(Math.cbrt(n)));
}

function sha256(texto) {
  const b = [...new TextEncoder().encode(texto)];
  const largo = b.length * 8;
  b.push(0x80);
  while (b.length % 64 !== 56) b.push(0);
  b.push(0, 0, 0, 0, (largo >>> 24) & 255, (largo >>> 16) & 255, (largo >>> 8) & 255, largo & 255);
  const h = [...SHA_H], w = new Int32Array(64);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let i = 0; i < b.length; i += 64) {
    for (let t = 0; t < 64; t++) {
      if (t < 16) {
        w[t] = (b[i + t * 4] << 24) | (b[i + t * 4 + 1] << 16) | (b[i + t * 4 + 2] << 8) | b[i + t * 4 + 3];
      } else {
        const x = w[t - 15], y = w[t - 2];
        w[t] = w[t - 16] + w[t - 7] + (rot(x, 7) ^ rot(x, 18) ^ (x >>> 3)) + (rot(y, 17) ^ rot(y, 19) ^ (y >>> 10));
      }
    }
    let [a, c, d, e, f, g, j, k] = h;
    for (let t = 0; t < 64; t++) {
      const t1 = (k + (rot(f, 6) ^ rot(f, 11) ^ rot(f, 25)) + ((f & g) ^ (~f & j)) + SHA_K[t] + w[t]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
      k = j; j = g; g = f; f = (e + t1) | 0; e = d; d = c; c = a; a = (t1 + t2) | 0;
    }
    [a, c, d, e, f, g, j, k].forEach((v, n) => { h[n] = (h[n] + v) | 0; });
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, '0')).join('');
}

const nuevoId = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => x.toString(16).padStart(2, '0')).join('');

function crearHash(clave, sal = nuevoId()) {
  let r = sal + clave;
  for (let i = 0; i < 200; i++) r = sha256(sal + r);
  return `${sal}$${r}`;
}
const claveCorrecta = (clave, hash) => crearHash(clave, hash.split('$')[0]) === hash;

// ------------------------------------------------------------ datos de ejemplo
function datosDeEjemplo() {
  const persona = (id, nombre, apellido, resto) => ({ id, nombre, apellido, ...resto });
  const alumnos = [
    ['a1', 'Martina', 'López', '1001', '1° A'], ['a2', 'Tomás', 'Fernández', '1002', '1° A'],
    ['a3', 'Valentina', 'Gómez', '1003', '1° A'], ['a4', 'Santiago', 'Díaz', '1004', '1° A'],
    ['a5', 'Camila', 'Romero', '2001', '2° A'], ['a6', 'Benjamín', 'Sosa', '2002', '2° A'],
    ['a7', 'Lucía', 'Álvarez', '2003', '2° A'], ['a8', 'Mateo', 'Torres', '2004', '2° A'],
  ].map(([id, n, a, legajo, curso]) => persona(id, n, a, { legajo, curso }));
  const profesores = [
    ['p1', 'Laura', 'Benítez', 'laura.benitez@escuela.edu.ar', 'Matemática'],
    ['p2', 'Diego', 'Herrera', 'diego.herrera@escuela.edu.ar', 'Lengua y Literatura'],
    ['p3', 'Silvia', 'Acosta', 'silvia.acosta@escuela.edu.ar', 'Historia'],
    ['p4', 'Pablo', 'Medina', 'pablo.medina@escuela.edu.ar', 'Ciencias Naturales'],
  ].map(([id, n, a, email, especialidad]) => persona(id, n, a, { email, especialidad }));
  const materias = [
    ['m1', 'Matemática', '1° A', 'p1'], ['m2', 'Lengua', '1° A', 'p2'], ['m3', 'Ciencias Naturales', '1° A', 'p4'],
    ['m4', 'Matemática', '2° A', 'p1'], ['m5', 'Historia', '2° A', 'p3'],
  ].map(([id, nombre, curso, profesor_id]) => ({ id, nombre, curso, profesor_id }));
  const notas = [
    ['a1', 'm1', 8], ['a1', 'm2', 9], ['a2', 'm1', 5], ['a2', 'm2', 7], ['a3', 'm1', 9.5], ['a3', 'm3', 8],
    ['a4', 'm1', 6], ['a4', 'm2', 4], ['a5', 'm4', 7], ['a5', 'm5', 8], ['a6', 'm4', 6.5], ['a7', 'm4', 10],
    ['a7', 'm5', 9], ['a8', 'm5', 5.5], ['a1', 'm3', 7],
  ].map(([alumno_id, materia_id, nota], i) => (
    { id: `n${i + 1}`, alumno_id, materia_id, instancia: '1° trimestre', nota, fecha: `2026-11-${10 + i}` }));
  const asistencias = [];
  ['2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08'].forEach((fecha, j) =>
    ['a1', 'a2', 'a3', 'a4'].forEach((alumno_id, i) => {
      const estado = i === 1 && j % 2 === 0 ? 'A' : (i === 3 && j === 3) || (i === 0 && j === 1) ? 'T' : 'P';
      asistencias.push({ alumno_id, fecha, estado });
    }));

  // Las tres contraseñas de prueba se calculan una sola vez
  const usuarios = [], hash = { admin: crearHash('admin123'), profesor: crearHash('profe123'), alumno: crearHash('alumno123') };
  const agregar = (usuario, rol, ref_id) => usuarios.push(
    { id: usuarios.length + 1, usuario, hash: hash[rol], rol, ref_id, tema: '#1d5bd8', modo: 'auto' });
  const comoUsuario = (p) => `${p.nombre}.${p.apellido}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  agregar('admin', 'admin', null);
  profesores.forEach((p) => agregar(comoUsuario(p), 'profesor', p.id));
  alumnos.forEach((a) => agregar(comoUsuario(a), 'alumno', a.id));
  return { usuarios, alumnos, profesores, materias, notas, asistencias };
}

// ------------------------------------------------------------ leer y guardar
let memoria = null;          // respaldo por si el navegador bloquea localStorage
let guardadoBloqueado = false;
let ultimoTexto = null, ultimosDatos = null;   // evita volver a interpretar datos que no cambiaron
const olvidarLectura = () => { ultimoTexto = null; };

function datosValidos(d) {
  return !!d && TABLAS.every((t) => Array.isArray(d[t]) && d[t].every((f) => f && typeof f === 'object')) &&
    d.usuarios.some((u) => u.rol === 'admin') &&
    d.usuarios.every((u) => ['admin', 'profesor', 'alumno'].includes(u.rol) && typeof u.usuario === 'string' && typeof u.hash === 'string') &&
    [...d.alumnos, ...d.profesores].every((p) => typeof p.nombre === 'string' && typeof p.apellido === 'string') &&
    [...d.alumnos, ...d.materias].every((x) => typeof x.curso === 'string' && typeof x.nombre === 'string') &&
    d.notas.every((n) => typeof n.nota === 'number' && typeof n.fecha === 'string') &&
    d.asistencias.every((a) => ['P', 'A', 'T'].includes(a.estado) && typeof a.fecha === 'string');
}

function leerDatos() {
  if (!guardadoBloqueado) {
    try {
      const texto = localStorage.getItem(CLAVE_DATOS);
      if (texto) {
        if (texto === ultimoTexto) return ultimosDatos;
        const d = JSON.parse(texto);
        if (datosValidos(d)) { ultimoTexto = texto; ultimosDatos = d; return d; }
        localStorage.setItem(`${CLAVE_DATOS}.roto`, texto);   // no se pierde: queda aparte
      }
    } catch (e) { if (!(e instanceof SyntaxError)) guardadoBloqueado = true; }
  }
  if (memoria) return structuredClone(memoria);
  const d = datosDeEjemplo();
  guardarDatos(d);
  return d;
}

function guardarDatos(d) {
  try {
    const texto = JSON.stringify(d);
    localStorage.setItem(CLAVE_DATOS, texto);
    ultimoTexto = texto;
    ultimosDatos = d;
    memoria = null;
    guardadoBloqueado = false;
  } catch {
    memoria = structuredClone(d);
    guardadoBloqueado = true;
  }
}
