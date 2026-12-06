// Cada mes del reto tiene su propio «mundo»: temporada, clima y lo que se celebra en México ese mes.
// Un tema son sólo siete colores; el CSS (style.css) deriva de ellos toda la paleta del modo reto y de la tarjeta.
//   h1 base oscura · h2 tono medio · h3 tono final del degradado · ac acento (botones, anillo) · ac2 acento secundario
//   tinta texto sobre el acento · atx acento legible sobre fondo claro
// `escena` es el número de la ilustración en PortadaReto.vue y `particulas` lo que cae o flota por la pantalla.

export const TEMAS = {
  1: {
    etiqueta: 'Año nuevo', emoji: '🎆', escena: 1, particulas: null,
    frase: 'Empieza el año con el pie derecho: cada kilómetro de enero es un propósito cumplido.',
    colores: { h1: '#08293a', h2: '#17607e', h3: '#2f93b5', ac: '#6fd8f5', ac2: '#ffffff', tinta: '#06303f', atx: '#0b6a8a' },
  },
  2: {
    etiqueta: 'Amor y amistad', emoji: '💘', escena: 2, particulas: { tipo: 'corazones', cantidad: 14, color: '#ffb3c7' },
    frase: 'Corre por amor a ti y con tus amigas y amigos del club: febrero se disfruta en compañía.',
    colores: { h1: '#3a0620', h2: '#9b1448', h3: '#e2557f', ac: '#ff8fb1', ac2: '#ff6b8f', tinta: '#4a0620', atx: '#b0143f' },
  },
  3: {
    etiqueta: 'Primavera', emoji: '🌷', escena: 3, particulas: { tipo: 'petalos', cantidad: 16, color: '#ffc2dc' },
    frase: 'Llega la primavera: todo florece, el clima invita a salir y tu ritmo también.',
    colores: { h1: '#12351a', h2: '#2f7a3a', h3: '#4a9a3e', ac: '#ffd93d', ac2: '#f9a8d4', tinta: '#3a2a00', atx: '#2f6b1e' },
  },
  4: {
    etiqueta: 'Aguas de abril', emoji: '🌈', escena: 4, particulas: { tipo: 'lluvia', cantidad: 16, color: '#cfe8ff' },
    frase: 'Aguas de abril y Día del Niño: brinca los charcos, juega y corre como en la infancia.',
    colores: { h1: '#101e3d', h2: '#2a5192', h3: '#4f86cc', ac: '#ffe066', ac2: '#7dd3fc', tinta: '#3d2f00', atx: '#7a5d00' },
  },
  5: {
    etiqueta: 'Sol de mayo', emoji: '☀️', escena: 5, particulas: null,
    frase: 'Calor de mayo y Día de las Madres: sal temprano, hidrátate y dedícale tus kilómetros a mamá.',
    colores: { h1: '#3d1008', h2: '#b5390e', h3: '#d9601a', ac: '#ffc857', ac2: '#ffb347', tinta: '#4a1a00', atx: '#9a3a00' },
  },
  6: {
    etiqueta: 'Verano', emoji: '🌴', escena: 6, particulas: null,
    frase: 'Entra el verano y con él las vacaciones y las primeras lluvias: días largos para entrenar a gusto.',
    colores: { h1: '#04302a', h2: '#0a7c68', h3: '#17a58b', ac: '#ffe14d', ac2: '#7ef0c5', tinta: '#3f3200', atx: '#7a5f00' },
  },
  7: {
    etiqueta: 'Vacaciones', emoji: '🏖️', escena: 7, particulas: null,
    frase: 'Vacaciones de verano: corre al amanecer o al atardecer y deja que el mar haga lo suyo.',
    colores: { h1: '#06303f', h2: '#0f7490', h3: '#e0614f', ac: '#ffd27a', ac2: '#ff9a8a', tinta: '#4a2a00', atx: '#a3391f' },
  },
  8: {
    etiqueta: 'Tormentas de verano', emoji: '⛈️', escena: 8, particulas: { tipo: 'lluvia', cantidad: 30, color: '#bfe0f5' },
    frase: 'Temporada de lluvias y regreso a clases: aprovecha cada tregua del cielo y no dejes de moverte.',
    colores: { h1: '#0d151c', h2: '#27404a', h3: '#46706a', ac: '#ffe45e', ac2: '#9be7ff', tinta: '#3a3000', atx: '#7a6400' },
  },
  9: {
    etiqueta: 'Fiestas patrias', emoji: '🔔', escena: 9, particulas: { tipo: 'confeti', cantidad: 18, color: '#e03a4a' },
    frase: 'Mes patrio: verde, blanco y rojo en cada zancada. ¡Que viva el club!',
    colores: { h1: '#06331f', h2: '#0f6a3e', h3: '#c42b3d', ac: '#ffd23f', ac2: '#e8394a', tinta: '#3a2a00', atx: '#8a6400' },
  },
  10: {
    etiqueta: 'Otoño', emoji: '🎃', escena: 10, particulas: { tipo: 'hojas', cantidad: 14, color: '#e8862a' },
    frase: 'Llega el otoño: hojas secas, tardes frescas y una luna de Halloween para correr con ganas.',
    colores: { h1: '#1a0e08', h2: '#68300c', h3: '#c9601a', ac: '#ffa62b', ac2: '#a78bfa', tinta: '#2b1400', atx: '#a24800' },
  },
  11: {
    etiqueta: 'Día de Muertos', emoji: '💀', escena: 11, particulas: { tipo: 'petalos', cantidad: 16, color: '#ffa920' },
    frase: 'Cempasúchil, papel picado y velas: corre en honor a quienes te enseñaron a no rendirte.',
    colores: { h1: '#2a0620', h2: '#7e1a58', h3: '#c93a62', ac: '#ffb703', ac2: '#ff7b2e', tinta: '#3a2400', atx: '#a86a00' },
  },
  12: {
    etiqueta: 'Navidad', emoji: '🎄', escena: 12, particulas: { tipo: 'nieve', cantidad: 22, color: '#ffffff' },
    frase: 'Posadas, frío y luces de Navidad: cierra el año corriendo y llega a enero en forma.',
    colores: { h1: '#170f45', h2: '#33196f', h3: '#6b3392', ac: '#ffc93c', ac2: '#c084fc', tinta: '#3b2600', atx: '#8a5a00' },
  },
};

// Mes (1-12) de un reto: el de su fecha de inicio («2026-12-01»), o el mes de hoy si aún no se sabe
export function numeroDeMes(reto, hoy) {
  const n = Number(String(reto?.fecha_inicio ?? hoy ?? '').slice(5, 7));
  return n >= 1 && n <= 12 ? n : 12;
}

export function temaDelMes(numero) {
  return { numero, ...TEMAS[numero] };
}

// Variables CSS del tema (--h1, --ac…) listas para un `:style` o para <html>
export function varsDelTema(tema) {
  return Object.fromEntries(Object.entries(tema.colores).map(([nombre, valor]) => [`--${nombre}`, valor]));
}
