// Reto de demostración (?demo=1) y los cálculos del reto que la pantalla necesita sin servidor.
// Las reglas son las mismas que usa el backend (backend/src/services/retoApp.js).
import { reactive } from 'vue';
import { hoyClub } from './datos.js';

const sumarDias = (fecha, dias) => {
  const dia = new Date(`${fecha}T12:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() + dias);
  return dia.toISOString().slice(0, 10);
};

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Lo que hizo la persona en la demo: se conserva al salir y volver a entrar al modo reto
export const estadoDemo = reactive({ inscrita: false, actividades: [] });

// Texto de la meta de un badge: «45 km», «8 sesiones», «4 semanas»…
export function textoMeta(badge, cantidad = badge.meta) {
  const n = Number.isInteger(cantidad) ? cantidad : Number(cantidad.toFixed(1));
  if (badge.tipo === 'numeric') return `${n} ${badge.unidad}`;
  if (badge.tipo === 'auto') return `${n} badges`;
  if (badge.tipo === 'weeks') return `${n} ${n === 1 ? 'semana' : 'semanas'}`;
  return `${n} ${n === 1 ? 'sesión' : 'sesiones'}`;
}

// Mismo cálculo que el servidor: cada badge con su acumulado, el maestro resuelto y el nivel alcanzado.
export function calcularProgreso(reto, actividades) {
  const redondo = (n) => Math.round(n * 100) / 100;
  const total = (codigo) => actividades.filter((a) => a.badge_codigo === codigo).reduce((s, a) => s + a.cantidad, 0);
  const normales = reto.badges.filter((b) => b.tipo !== 'auto').map((b) => {
    const t = total(b.codigo);
    return { ...b, acumulado: redondo(t), ratio: Math.min(t / b.meta, 1), completado: t >= b.meta };
  });
  const hechosNormales = normales.filter((b) => b.completado).length;
  const badges = reto.badges.map((b) => (b.tipo === 'auto'
    ? { ...b, acumulado: hechosNormales, ratio: Math.min(hechosNormales / b.meta, 1), completado: hechosNormales >= b.meta }
    : normales.find((n) => n.id === b.id)));
  const completados = badges.filter((b) => b.completado).length;
  let actual = null;
  for (const n of reto.niveles) if (completados >= n.min_badges) actual = n;
  const siguiente = reto.niveles.find((n) => completados < n.min_badges) ?? null;
  const de = (codigo) => badges.find((b) => b.codigo === codigo)?.acumulado ?? 0;
  return {
    badges,
    resumen: {
      badges_completados: completados, badges_totales: badges.length, nivel_actual: actual, nivel_siguiente: siguiente,
      faltan_para_siguiente: siguiente ? Math.max(0, siguiente.min_badges - completados) : 0,
      km: de('k25'), minutos: de('min180'), desnivel: de('climber'),
    },
  };
}

// En la demo, ?mes=1…12 muestra cómo se ve el reto de ese mes (colores, escena y frases)
function hoyDemo() {
  const real = hoyClub();
  const mes = Number(new URLSearchParams(window.location.search).get('mes'));
  return mes >= 1 && mes <= 12 ? `${real.slice(0, 5)}${String(mes).padStart(2, '0')}-15` : real;
}

export function retoDemo() {
  const hoy = hoyDemo();
  const inicio = `${hoy.slice(0, 8)}01`;
  const fin = sumarDias(`${hoy.slice(0, 8)}28`, 4).slice(0, 8) + '01';
  return {
    id: 1, codigo: hoy.slice(0, 7), nombre: 'Reto ActiVida', subtitulo: 'Un mes. Siete badges. Tu mejor versión.',
    mes: MESES[Number(hoy.slice(5, 7)) - 1].replace(/^./, (l) => l.toUpperCase()), anio: Number(hoy.slice(0, 4)),
    fecha_inicio: inicio, fecha_fin: fin, estado: 'en_curso', dias_restantes: 12, inscritas: 31,
    badges: [
      { id: 1, codigo: 'k25', nombre: 'K45', categoria: 'Kilómetros', emoji: '🏃', tipo: 'numeric', unidad: 'km', meta: 45, color: '#2ee56f', descripcion: 'Acumula 45 km corriendo durante el mes.', como_conseguir: 'Se suman todos tus kilómetros de carrera.' },
      { id: 2, codigo: 'min180', nombre: '900 Min', categoria: 'Tiempo', emoji: '⏱️', tipo: 'numeric', unidad: 'min', meta: 900, color: '#38bdf8', descripcion: 'Acumula 900 minutos corriendo.', como_conseguir: 'Cuenta el tiempo en movimiento de tus carreras.' },
      { id: 3, codigo: 'z2', nombre: 'Z2 Master', categoria: 'Base aeróbica', emoji: '🐢', tipo: 'count', unidad: null, meta: 8, color: '#a78bfa', descripcion: 'Completa 8 sesiones en zona 2.', como_conseguir: 'Registra una sesión cada vez que corras en zona 2.' },
      { id: 4, codigo: 'strong', nombre: 'Strong Runner', categoria: 'Fuerza', emoji: '💪', tipo: 'evidence', unidad: null, meta: 8, color: '#fb923c', descripcion: 'Haz 8 sesiones de fuerza.', como_conseguir: 'Registra cada sesión de fuerza que completes.' },
      { id: 5, codigo: 'climber', nombre: 'Climber', categoria: 'Desnivel', emoji: '🏔️', tipo: 'numeric', unidad: 'm', meta: 400, color: '#f472b6', descripcion: 'Acumula 400 m de desnivel.', como_conseguir: 'Suma el desnivel positivo de tus carreras.' },
      { id: 6, codigo: 'consistency', nombre: 'Consistency', categoria: 'Constancia', emoji: '🔄', tipo: 'weeks', unidad: null, meta: 4, color: '#facc15', descripcion: 'Cumple tus entrenamientos 4 semanas.', como_conseguir: 'Registra una semana cuando cumplas tu plan.' },
      { id: 7, codigo: 'master', nombre: 'ActiVida Complete', categoria: 'Reto maestro', emoji: '🏆', tipo: 'auto', unidad: null, meta: 5, color: '#ffd166', descripcion: 'Se desbloquea al completar 5 badges.', como_conseguir: 'No se registra: se desbloquea solo.' },
    ],
    niveles: [
      { codigo: 'bronce', nombre: 'Bronce', emoji: '🥉', min_badges: 2, color: '#cd7f32' },
      { codigo: 'plata', nombre: 'Plata', emoji: '🥈', min_badges: 4, color: '#aab4c2' },
      { codigo: 'oro', nombre: 'Oro', emoji: '🥇', min_badges: 6, color: '#f5c542' },
    ],
  };
}

export const rankingDemo = [
  { nombre: 'Mariana R.', dorsal: '105', badges_completados: 5, km: 61.2 },
  { nombre: 'Sofía L.', dorsal: '112', badges_completados: 4, km: 48.5 },
  { nombre: 'Daniela G.', dorsal: '103', badges_completados: 3, km: 52.1 },
  { nombre: 'Paola M.', dorsal: '120', badges_completados: 2, km: 30 },
];

// Lo mínimo para la tarjeta de «Hoy» en la demo (en producción lo manda /api/app/inicio)
export function resumenRetoDemo() {
  const reto = retoDemo();
  const base = {
    id: reto.id, nombre: reto.nombre, subtitulo: reto.subtitulo, mes: reto.mes, anio: reto.anio, fecha_inicio: reto.fecha_inicio,
    fecha_fin: reto.fecha_fin, estado: reto.estado, dias_restantes: reto.dias_restantes, inscritas: reto.inscritas, inscrita: estadoDemo.inscrita,
  };
  if (!estadoDemo.inscrita) return base;
  const { resumen } = calcularProgreso(reto, estadoDemo.actividades);
  return { ...base, badges_completados: resumen.badges_completados, badges_totales: resumen.badges_totales, nivel: resumen.nivel_actual };
}
