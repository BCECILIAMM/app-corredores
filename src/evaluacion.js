// Lo necesario para mostrar una evaluación ATP 360 al corredor.
// Es una copia de lo que usa el Monitor en
// 1-plataforma/administracion/src/components/evaluaciones/catalogos.js:
// si allá cambian las zonas, las pruebas de fuerza o los perfiles, cámbialos aquí también.

export const MOMENTOS = { inicio: 'Inicio', mitad: 'Mitad', final: 'Final', extra: 'Extra' };

// Las 4 cualidades que califica ATP con estrellas (0 a 5)
export const CUALIDADES = [
  { clave: 'base_aerobica', titulo: 'Base aeróbica' },
  { clave: 'tolerancia', titulo: 'Tolerancia al lactato' },
  { clave: 'vo2max', titulo: 'VO₂máx' },
  { clave: 'hyrox', titulo: 'Adaptación para HYROX' },
];

export function colorNivelGeneral(nivel) {
  if (['Excelente', 'Muy alto', 'Muy bueno'].includes(nivel)) return 'success';
  if (['Bueno', 'En desarrollo'].includes(nivel)) return 'warn';
  if (nivel === 'Test no válido') return 'danger';
  return 'secondary';
}

// Semáforo de cada prueba de fuerza
export const PERFILES = {
  bien: { etiqueta: 'Bien entrenado', color: 'success' },
  desarrollo: { etiqueta: 'En desarrollo', color: 'warn' },
  atencion: { etiqueta: 'Atención', color: 'danger' },
};

export const PRUEBAS_FUERZA = [
  {
    clave: 'cmj',
    titulo: 'Salto · potencia de piernas',
    campos: [
      { clave: 'altura_cm', etiqueta: 'Altura', unidad: 'cm' },
      { clave: 'rsi', etiqueta: 'RSI modificado', unidad: 'm/s' },
      { clave: 'potencia', etiqueta: 'Potencia pico', unidad: 'W' },
    ],
  },
  {
    clave: 'imtp',
    titulo: 'Cadena posterior',
    campos: [
      { clave: 'fuerza_n', etiqueta: 'Fuerza pico', unidad: 'N' },
      { clave: 'tiempo_s', etiqueta: 'Tiempo a fuerza pico', unidad: 's' },
      { clave: 'rfd', etiqueta: 'RFD 200 ms', unidad: 'N/s' },
    ],
  },
  {
    clave: 'pantorrilla',
    titulo: 'Pantorrilla',
    campos: [
      { clave: 'fuerza_n', etiqueta: 'Fuerza pico', unidad: 'N' },
      { clave: 'tiempo_s', etiqueta: 'Tiempo a fuerza pico', unidad: 's' },
      { clave: 'rfd', etiqueta: 'RFD 200 ms', unidad: 'N/s' },
    ],
  },
  {
    clave: 'agarre',
    titulo: 'Agarre',
    campos: [
      { clave: 'izq_n', etiqueta: 'Izquierda', unidad: 'N' },
      { clave: 'der_n', etiqueta: 'Derecha', unidad: 'N' },
      { clave: 'asimetria', etiqueta: 'Asimetría', unidad: '%' },
    ],
  },
];

// ¿El valor quedó dentro del rango ideal? null si falta algún dato.
export function dentroDelRango({ valor, ideal_min: min, ideal_max: max }) {
  if (valor === null || valor === undefined) return null;
  if (min !== null && min !== undefined && valor < min) return false;
  if (max !== null && max !== undefined && valor > max) return false;
  return min !== null || max !== null ? true : null;
}

// Ritmos en segundos por km: 275 -> "4:35"
export function ritmoATexto(segundos) {
  if (!Number.isFinite(segundos)) return '';
  const s = Math.round(segundos);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
// Tiempo de una distancia a un ritmo: 1000 m a 4:20 -> "4:20"; 200 m -> "52 s"
export function tiempoDistancia(metros, segundosKm) {
  if (!metros || !segundosKm) return '';
  const total = Math.round((metros / 1000) * segundosKm);
  return total < 60 ? `${total} s` : ritmoATexto(total);
}

// Las 5 zonas: cada una es un % de la velocidad del umbral (Z4 = 95–100 %)
const ZONAS_RITMO = [
  { zona: 'Z1', nombre: 'Recuperación', desde: 0.75, hasta: 0.8, color: '#cfe0f5' },
  { zona: 'Z2', nombre: 'Aeróbico', desde: 0.8, hasta: 0.9, color: '#86b6ef' },
  { zona: 'Z3', nombre: 'Tempo', desde: 0.9, hasta: 0.95, color: '#2a78d6' },
  { zona: 'Z4', nombre: 'Umbral', desde: 0.95, hasta: 1, color: '#104281' },
  { zona: 'Z5', nombre: 'Intenso', desde: 1, hasta: null, color: '#0b0c0e' },
];
export function zonasDeUmbral(umbralSeg) {
  if (!umbralSeg) return [];
  return ZONAS_RITMO.map((z) => ({
    ...z,
    texto: z.hasta === null
      ? `más rápido de ${ritmoATexto(umbralSeg)}`
      : `${ritmoATexto(umbralSeg / z.hasta)}–${ritmoATexto(umbralSeg / z.desde)}`,
  }));
}

// Evaluación de ejemplo para la demostración (?demo=1)
export function evaluacionDemo(fecha) {
  return {
    id: 1,
    fecha,
    momento: 'inicio',
    objetivo: 'Terminar mi primer HYROX',
    lactato: {
      umbral_seg: 300,
      escalones: [
        { kmh: 9, mmol: 1.4 }, { kmh: 10, mmol: 1.6 }, { kmh: 11, mmol: 2.1 },
        { kmh: 12, mmol: 3.2 }, { kmh: 13, mmol: 5.1 },
      ],
      interpretacion: 'Tu umbral está en 5:00 min/km. La mayor parte de tus rodajes debe ir en Z2 para seguir construyendo tu base.',
    },
    resultado: {
      base_aerobica: 3, tolerancia: 4, vo2max: 3, hyrox: 2,
      nivel_umbral: 'Medio', nivel_general: 'Bueno', area_mejora: 'Adaptación específica para HYROX',
    },
    pista: [
      { distancia_m: 400, min_seg: 275, max_seg: 280 },
      { distancia_m: 1000, min_seg: 285, max_seg: null },
    ],
    fuerza: {
      cmj: { valores: { altura_cm: 28, rsi: null, potencia: null }, perfil: 'bien', recomendacion: '' },
      imtp: { valores: { fuerza_n: 1650 }, perfil: 'desarrollo', recomendacion: 'Peso muerto rumano 2 veces por semana.' },
    },
    tecnica: [
      { variable: 'Sobrezancada', valor: 14, unidad: '°', ideal_min: -10, ideal_max: 10, nota: 'Acorta un poco el paso y sube la cadencia.' },
    ],
    prioridades: ['Adaptación específica para HYROX', 'Mejorar la base aeróbica', 'Fuerza en cadena posterior'],
  };
}
