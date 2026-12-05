import { evaluacionDemo } from './evaluacion.js';

const zona = 'America/Mexico_City';
const fechaClub = new Intl.DateTimeFormat('en-CA', { timeZone: zona });
const formatoCorto = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const formatoDia = new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' });

const comoFecha = (fecha) => new Date(`${fecha}T12:00:00Z`);
export const fechaCorta = (fecha) => fecha ? formatoCorto.format(comoFecha(fecha)) : '';
export const fechaLarga = (fecha) => fecha ? formatoDia.format(comoFecha(fecha)) : '';
export const mayuscula = (texto) => texto ? texto[0].toUpperCase() + texto.slice(1) : '';
export const hoyClub = () => fechaClub.format(new Date());
const sumar = (fecha, dias) => {
  const dia = comoFecha(fecha);
  dia.setUTCDate(dia.getUTCDate() + dias);
  return dia.toISOString().slice(0, 10);
};
export const niveles = { principiante: 'Principiante', intermedio: 'Intermedio', avanzado: 'Avanzado' };
export const actividades = { carrera: 'Carrera', fuerza: 'Fuerza', movilidad: 'Movilidad', flexibilidad: 'Flexibilidad', descanso: 'Descanso', otro: 'Entrenamiento' };

export function duracion(segundos) {
  if (!segundos) return '';
  const minutos = Math.floor(segundos / 60);
  const restantes = segundos % 60;
  return [minutos ? `${minutos} min` : '', restantes ? `${restantes} s` : ''].filter(Boolean).join(' ');
}

export function objetivoBloque(bloque) {
  const { duracion_seg, distancia_km, zona, fc_min, fc_max } = bloque;
  let frecuencia = '';
  if (fc_min && fc_max) frecuencia = fc_min === fc_max ? `${fc_min} ppm` : `${fc_min}–${fc_max} ppm`;
  else if (fc_min) frecuencia = `Desde ${fc_min} ppm`;
  else if (fc_max) frecuencia = `Hasta ${fc_max} ppm`;
  return [duracion(duracion_seg), distancia_km && `${distancia_km} km`, zona, frecuencia].filter(Boolean).join(' · ');
}

export function datosDemo() {
  const hoy = hoyClub();
  return {
    hoy,
    corredor: { nombre: 'Corredora', nivel: 'principiante' },
    rutinas: [
      {
        id: 1, fecha: hoy, titulo: 'Trote suave y movilidad', actividad: 'carrera', estado: null,
        descripcion: 'Encuentra un ritmo en el que puedas conversar. Dedica los primeros minutos a soltar las piernas.',
        bloques: [
          { id: 11, nombre: 'Calentamiento dinámico', duracion_seg: 480, notas: 'Camina y mueve tobillos y caderas.' },
          { id: 12, nombre: 'Trote a ritmo cómodo', duracion_seg: 1200, zona: 'Z2', notas: 'Mantén la respiración tranquila.' },
          { id: 13, nombre: 'Vuelta a la calma', duracion_seg: 300, notas: 'Camina suave al terminar.' },
        ],
        videos: [{ titulo: 'Calentamiento dinámico · University of Iowa Health Care', tipo: 'youtube', url: 'https://www.youtube-nocookie.com/embed/8UTPZ2wJ0QM' }],
      },
      {
        id: 2, fecha: sumar(hoy, 2), titulo: 'Fuerza para corredores', actividad: 'fuerza', estado: null,
        descripcion: 'Una sesión corta de estabilidad y fuerza.',
        bloques: [{ id: 21, nombre: 'Circuito de fuerza', duracion_seg: 900 }],
        videos: [],
      },
    ],
    evaluaciones: [evaluacionDemo(sumar(hoy, -10))],
    retos: [{ id: 1, titulo: 'Tres entrenamientos esta semana', descripcion: 'Completa tres sesiones a tu ritmo.', desde: sumar(hoy, -2), hasta: sumar(hoy, 4), meta: 3, progreso: 1 }],
    encuestas: [{
      id: 1, titulo: '¿Cómo te sentiste hoy?', descripcion: 'Ayuda a la coach a ajustar tus próximos entrenamientos.',
      respondida: false,
      preguntas: [
        { id: 'esfuerzo', titulo: '¿Cómo sentiste el esfuerzo?', tipo: 'opcion', obligatoria: true, opciones: ['Suave', 'Moderado', 'Intenso'] },
        { id: 'comentario', titulo: '¿Algo que quieras compartir?', tipo: 'texto', obligatoria: false },
      ],
    }],
  };
}
