// EduGestión — reglas de los formularios: qué se acepta en cada campo.
// Se usan al salir de un campo y otra vez al guardar, así nada las saltea.
'use strict';

// Mensaje para la persona; "campos" indica qué casillero está mal: { legajo: 'Solo números.' }
class Aviso extends Error {
  constructor(mensaje, campos = {}) { super(mensaje); this.campos = campos; }
}
const exigir = (ok, mensaje, campo) => { if (!ok) throw new Aviso(mensaje, campo ? { [campo]: mensaje } : {}); };

const simple = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const hoy = () => {
  const d = new Date(), dos = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
};
const primerDia = () => `${new Date().getFullYear() - 1}-01-01`;
const sinEspaciosDeMas = (s) => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

// ------------------------------------------------------------ palabras ofensivas
// Para bloquear otra palabra, agregala a esta lista (en minúscula y sin tildes).
// (a|o) significa "termina en a o en o". El plural se controla solo.
// No están apellidos reales que suenan mal, como Concha, Gil o Negro.
const OFENSIVAS = [
  'put(o|a|azo|ito|ita|on|ona)', 'hdp', 'lpm', 'ptm', 'ctm', 'pelotud(o|a|ez)', 'bolud(o|a|ez)', 'forr(o|a)',
  'mierd(a|oso|osa)', 'caca', 'cag(on|ona|ada|ar)', 'culo', 'culiad(o|a)', 'culead(o|a)', 'orto', 'conchud(o|a)',
  'pij(a|on|ota)', 'chot(o|a)', 'verga', 'poronga', 'garch(a|ar)', 'coj(er|ida|udo)', 'cog(er|ida)', 'trol(o|a)',
  'marica', 'maric(on|ona)', 'sidos(o|a)', 'mogolic(o|a)', 'mongolic(o|a)', 'retrasad(o|a)', 'tarad(o|a)', 'idiota',
  'imbecil', 'estupid(o|a)', 'pendej(o|a)', 'cabron', 'mam(on|ona|ada)', 'malparid(o|a)', 'zorra', 'perra', 'sorete',
  'cornud(o|a)', 'bastard(o|a)', 'prostitut(o|a)', 'violador', 'violad(o|a)', 'asesin(o|a)', 'pedofil(o|a)',
  'pajer(o|a)', 'paja', 'tet(a|ona)', 'pene', 'vagina', 'chup(ala|amela|apija|ame)', 'nazi', 'hitler', 'porn(o)?',
  'fuck(er|ing)?', 'shit', 'bitch', 'asshole', 'nigg(a|er)', 'pussy', 'sexo', 'sexy',
];
// Estas se buscan también pegadas a otras letras ("elpelotudo")
const OFENSIVAS_PEGADAS = /pelotud|mierda|poronga|hitler|hijodeput|hijaput|chupapij|conchadetu|conchatumadre|malparid/;
// "put(o|a)" → "p+u+t+(o+|a+)(e?s)?": también atrapa "puuuto"
const RE_OFENSIVAS = new RegExp(`^(${OFENSIVAS.map((p) => p.replace(/[a-z]/g, '$&+')).join('|')})(e?s+)?$`);
const DISFRAZ = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };

function esOfensivo(texto) {
  const base = simple(texto);
  return [base, base.replace(/[013457@$!]/g, (c) => DISFRAZ[c])].some((t) => {   // p0to → poto, put0 → puto
    const palabras = t.split(/[^a-z]+/).filter(Boolean);
    const sueltas = palabras.filter((p) => p.length === 1).join('');             // "p u t o"
    return [...palabras, sueltas].some((p) => RE_OFENSIVAS.test(p)) || OFENSIVAS_PEGADAS.test(palabras.join(''));
  });
}
const decente = (v) => exigir(!esOfensivo(v), 'No se permiten palabras ofensivas.');

// ------------------------------------------------------------ textos inventados
const TECLADO = /asdf|sdfg|qwer|wert|zxcv|xcvb|hjkl|^(asd|qwe|zxc|ja|je|bla)+$/;
function pareceInventado(texto) {
  return simple(texto).split(/[^a-z]+/).filter(Boolean).some((p) =>
    /(.)\1\1/.test(p) || TECLADO.test(p) || (p.length > 3 && !/[aeiouy]/.test(p)) || /[^aeiouy]{6}/.test(p));
}

// ------------------------------------------------------------ una regla por tipo de dato
// Cada regla devuelve el valor prolijo o lanza un Aviso.
const PALABRAS = /^\p{Script=Latin}+(?:['’ -]\p{Script=Latin}+)*$/u;
const ENLACES = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'e']);
const mayusculas = (v) => (v !== v.toLowerCase() && v !== v.toUpperCase() ? v       // McDonald queda como está
  : v.toLowerCase().split(' ').map((p, i) => (i && ENLACES.has(p) ? p : p.replace(/(^|['’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()))).join(' '));

// ------------------------------------------------------------ nombres y apellidos que existen
// La lista grande está en nombres.js. Si a alguien real no se lo acepta, agregalo acá, entre comillas:
const AGREGADOS = {
  nombres: [],        // por ejemplo: ['Aukán', 'Lihuén']
  apellidos: [],
};
const letras = (s) => simple(String(s).replace(/ø/gi, 'o').replace(/ł/gi, 'l').replace(/ß/g, 'ss').replace(/đ/gi, 'd').replace(/ı/g, 'i')
  .replace(/æ/gi, 'ae').replace(/œ/gi, 'oe')).replace(/[^a-z]/g, '');
const listas = {};
function existe(tipo, palabra) {
  if (!listas[tipo]) {                                              // se descomprime una sola vez
    const lista = new Set(AGREGADOS[tipo].flatMap((x) => x.split(/[\s-]+/)).map(letras));
    const texto = tipo === 'nombres' ? LISTA_NOMBRES : LISTA_APELLIDOS;
    let anterior = '', desde = 0;
    for (let i = 1; i <= texto.length; i++) {
      if (i < texto.length && texto.charCodeAt(i) > 96) continue;   // minúscula: sigue la misma palabra
      const n = texto.charCodeAt(desde);
      anterior = anterior.slice(0, n < 65 ? n - 48 : n - 55) + texto.slice(desde + 1, i);
      lista.add(anterior);
      desde = i;
    }
    listas[tipo] = lista;
  }
  return listas[tipo].has(palabra);
}
// Palabritas que acompañan: "María de los Ángeles", "De la Cruz", "San Martín", "Mac Allister"
const UNEN_NOMBRES = new Set(['de', 'del', 'la', 'las', 'los']);
const UNEN_APELLIDOS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'i', 'da', 'das', 'do', 'dos', 'di', 'du', 'den', 'der', 'van', 'von', 'zu',
  'san', 'santa', 'saint', 'mac', 'mc', 'ben', 'bin', 'al', 'lo', 'le', 'dal', 'della', 'dello', 'st']);
const DEVOCIONES = new Set(['valle', 'dios', 'corazon', 'carmen', 'nino', 'pilar', 'transito', 'huerto', 'socorro', 'refugio', 'cielo', 'mar']);

function queNoExiste(tipo, texto) {
  const esNombre = tipo === 'nombres', unen = esNombre ? UNEN_NOMBRES : UNEN_APELLIDOS;
  const palabras = texto.split(/[\s-]+/), claves = palabras.map(letras);
  const mala = palabras.findIndex((_, i) => {
    const enElMedio = i < claves.length - 1 && (i > 0 || !esNombre);
    if (unen.has(claves[i]) && enElMedio && (claves[i] !== 'el' || claves.length === 2)) return false;   // "El Hage" sí, "El Más Lindo" no
    if (esNombre && i > 1 && DEVOCIONES.has(claves[i]) && unen.has(claves[i - 1])) return false;
    return !existe(tipo, claves[i]);
  });
  return mala < 0 ? '' : palabras[mala];
}

const persona = (que) => (valor) => {
  const v = sinEspaciosDeMas(valor);
  exigir(v, `Completá el ${que}.`);
  exigir(PALABRAS.test(v), `El ${que} lleva solo letras, sin números ni símbolos.`);
  exigir(v.length >= 2 && v.length <= 40 && v.split(' ').length <= 5, `El ${que} debe tener entre 2 y 40 letras.`);
  decente(v);
  const mala = queNoExiste(`${que}s`, v);
  exigir(!mala, `“${mala}” no figura como ${que} real. Revisá cómo está escrito.`);
  return mayusculas(v);
};

function legajo(valor) {
  const v = sinEspaciosDeMas(valor);
  exigir(v, 'Completá el legajo.');
  exigir(/^\d+$/.test(v), 'El legajo lleva solo números.');
  exigir(/^[1-9]\d{3,7}$/.test(v), 'El legajo debe tener entre 4 y 8 números y no empezar con 0.');
  return v;
}

function curso(valor) {
  const v = sinEspaciosDeMas(valor);
  exigir(v, 'Completá el curso.');
  const m = /^([1-7])\s*[°ºo]?\s*([a-z])$/i.exec(v);              // "1a", "1 A" o "1ºa" quedan como "1° A"
  exigir(m, 'Escribí año y división, por ejemplo 1° A.');
  return `${m[1]}° ${m[2].toUpperCase()}`;
}

const asignatura = (que, obligatoria) => (valor) => {
  const v = sinEspaciosDeMas(valor);
  if (!v && !obligatoria) return '';
  exigir(v, `Completá la ${que}.`);
  exigir(/^\p{Script=Latin}+(?:(?:, |[ -])\p{Script=Latin}+)*(?: [1-7])?$/u.test(v), `La ${que} lleva letras y, si hace falta, un número al final (ej: Matemática 2).`);
  exigir(v.length >= 3 && v.length <= 50, `La ${que} debe tener entre 3 y 50 letras.`);
  decente(v);
  exigir(!pareceInventado(v) && !['prueba', 'test', 'materia', 'nada'].includes(simple(v)), `Eso no parece una ${que} real.`);
  return v[0].toUpperCase() + v.slice(1);
};

// Dominios conocidos: evita "gmail.con", "gmial.com", etc.
const PAISES = /^(com(\.[a-z]{2})?|(?!co$|cm$|om$)[a-z]{2}(\.[a-z]{2})?)$/;
const CORREOS = { gmail: /^com$/, hotmail: PAISES, outlook: PAISES, yahoo: PAISES };
const MAL_ESCRITOS = { gmial: 'gmail', gmal: 'gmail', gmai: 'gmail', gamil: 'gmail', gnail: 'gmail', gmaill: 'gmail', hotmial: 'hotmail', hotmal: 'hotmail', hotmai: 'hotmail', homail: 'hotmail', hotmil: 'hotmail', outlok: 'outlook', outloock: 'outlook', yaho: 'yahoo', yahooo: 'yahoo' };
function email(valor) {
  const v = sinEspaciosDeMas(valor).toLowerCase();
  if (!v) return '';
  const m = /^([a-z0-9]+(?:[._+-][a-z0-9]+)*)@((?:[a-z0-9]+(?:-[a-z0-9]+)*\.)+[a-z]{2,10})$/.exec(v);
  exigir(m && v.length <= 80, 'Escribí un email completo, por ejemplo ana.paz@gmail.com.');
  const [, cuenta, dominio] = m, marca = dominio.split('.')[0], conocido = MAL_ESCRITOS[marca] || marca;
  if (CORREOS[conocido]) exigir(marca === conocido && CORREOS[conocido].test(dominio.slice(marca.length + 1)), `Revisá el email: ¿quisiste poner @${conocido}.com?`);
  exigir(!/\.(con|cmo|ocm|cpm|comm|coom)$/.test(dominio), 'Revisá el final del email: ¿quisiste poner .com?');
  if (conocido === 'gmail') {
    exigir(/^[a-z0-9.]+(\+[a-z0-9]+)?$/.test(cuenta) && cuenta.split('+')[0].replace(/\./g, '').length >= 6, 'En Gmail, antes del @ van al menos 6 letras o números (puede llevar puntos).');
  }
  decente(v);
  exigir(/[a-z]/.test(cuenta) && !/(.)\1{3}/.test(cuenta) && !/asdf|qwer|zxcv|^(asd|qwe|zxc)+\d*$/.test(cuenta), 'Ese email no parece real.');
  return v;
}

const nombreUsuario = (obligatorio) => (valor) => {
  const v = simple(sinEspaciosDeMas(valor));
  if (!v && !obligatorio) return '';
  exigir(v, 'Completá el usuario.');
  exigir(/^[a-z][a-z0-9]*(\.[a-z0-9]+)*$/.test(v), 'El usuario lleva letras, números y puntos, y empieza con una letra (ej: ana.paz).');
  exigir(v.length >= 4 && v.length <= 30, 'El usuario debe tener entre 4 y 30 caracteres.');
  decente(v);
  return v;
};
const contrasena = (obligatoria) => (valor) => {
  const v = String(valor ?? '');
  if (!v && !obligatoria) return '';
  exigir(v, 'Completá la contraseña.');
  exigir(v.length >= 4 && v.length <= 60 && v.trim() === v, 'La contraseña debe tener al menos 4 caracteres, sin espacios en las puntas.');
  return v;
};

function nota(valor) {
  const t = sinEspaciosDeMas(valor).replace(',', '.'), n = Number(t);
  exigir(t, 'Completá la nota.');
  exigir(/^\d+(\.\d+)?$/.test(t) && n >= 1 && n <= 10, 'La nota va de 1 a 10.');
  exigir(Number.isInteger(n * 2), 'La nota puede ser entera o con medio punto (ej: 7 o 7,5).');
  return n;
}
function fechaPasada(v) {
  exigir(/^\d{4}-\d{2}-\d{2}$/.test(v || '') && new Date(`${v}T00:00:00Z`).toJSON()?.slice(0, 10) === v, 'Elegí una fecha válida.');
  exigir(v <= hoy(), 'La fecha no puede ser futura.');
  exigir(v >= primerDia(), 'La fecha es demasiado vieja.');
  return v;
}
const elegido = (mensaje) => (v) => { exigir(v, mensaje); return v; };

// ------------------------------------------------------------ qué regla usa cada formulario
const accesoOpcional = { usuario: nombreUsuario(false), clave: contrasena(false) };
const REGLAS = {
  alumnos_guardar: { nombre: persona('nombre'), apellido: persona('apellido'), legajo, curso, ...accesoOpcional },
  profesores_guardar: { nombre: persona('nombre'), apellido: persona('apellido'), email, especialidad: asignatura('especialidad', false), ...accesoOpcional },
  materias_guardar: { nombre: asignatura('materia', true), curso },
  calificaciones_guardar: { alumno_id: elegido('Elegí un alumno.'), materia_id: elegido('Elegí una materia.'), nota, fecha: fechaPasada },
  asistencias_marcar: { fecha: fechaPasada },
  usuarios_crear: { ref_id: elegido('Elegí a quién pertenece.'), usuario: nombreUsuario(true), clave: contrasena(true) },
  usuarios_clave: { clave: contrasena(true) },
  mi_clave: { actual: elegido('Escribí tu contraseña actual.'), nueva: contrasena(true), repite: elegido('Repetí la contraseña nueva.') },
  entrar: { usuario: elegido('Escribí tu usuario.'), clave: elegido('Escribí tu contraseña.') },
};

// Revisa el formulario entero y devuelve los datos prolijos; si algo está mal, avisa todo junto.
function revisar(accion, f) {
  const datos = { ...f }, campos = {};
  for (const [campo, regla] of Object.entries(REGLAS[accion] || {})) {
    if (campo === 'ref_id' && f.rol === 'admin') continue;
    try { datos[campo] = regla(f[campo]); } catch (e) {
      if (!(e instanceof Aviso)) throw e;
      campos[campo] = e.message;
    }
  }
  const mal = Object.values(campos);
  if (mal.length) throw new Aviso(mal.length === 1 ? mal[0] : `Revisá los ${mal.length} campos marcados.`, campos);
  return datos;
}

// Datos cargados antes de que existieran estas reglas: dice qué tienen mal (o '' si están bien).
const yaRevisados = new Map();
function problemaDe(accion, fila) {
  const campos = Object.keys(REGLAS[accion]).filter((c) => c !== 'usuario' && c !== 'clave');
  const clave = accion + campos.map((c) => fila[c]).join('|');
  if (!yaRevisados.has(clave)) {
    const mal = campos.map((c) => { try { REGLAS[accion][c](fila[c]); return ''; } catch (e) { return e.message; } }).filter(Boolean);
    yaRevisados.set(clave, mal.join(' '));
  }
  return yaRevisados.get(clave);
}

// ------------------------------------------------------------ lo que no corresponde ni se escribe
const FILTROS = {
  letras: [/[^\p{Script=Latin}\p{M}\s'’-]/gu, 'Acá van solo letras.'],
  numeros: [/\D/g, 'Acá van solo números.'],
  nota: [/[^\d.,]/g, 'Acá va un número del 1 al 10.'],
  usuario: [/[^a-z0-9.]/g, 'Solo letras, números y puntos.'],
  email: [/[^a-z0-9@._+-]/g, 'Ese símbolo no va en un email.'],
};
