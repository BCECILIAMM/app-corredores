<script setup>
// Curva de lactato del corredor: velocidad (km/h) contra lactato (mmol/L), con su umbral marcado.
// Copia de la gráfica del Monitor (administracion/src/components/evaluaciones/GraficaLactato.vue)
// con los colores de esta app.
import { computed } from 'vue';

const props = defineProps({
  escalones: { type: Array, default: () => [] },
  umbralSeg: { type: Number, default: null }, // ritmo del umbral en segundos por km
});

const ANCHO = 340;
const ALTO = 240;
const M = { izq: 30, der: 12, arriba: 18, abajo: 34 };

const puntos = computed(() =>
  props.escalones
    .filter((e) => Number.isFinite(e.kmh) && Number.isFinite(e.mmol))
    .toSorted((a, b) => a.kmh - b.kmh)
);

const escala = computed(() => {
  const v = puntos.value.map((p) => p.kmh);
  const umbralKmh = props.umbralSeg ? 3600 / props.umbralSeg : null;
  if (umbralKmh) v.push(umbralKmh);
  const minX = Math.floor(Math.min(...v) - 0.5);
  const maxX = Math.ceil(Math.max(...v) + 0.5);
  const maxY = Math.max(6, Math.ceil(Math.max(...puntos.value.map((p) => p.mmol)) + 0.5));
  const x = (kmh) => M.izq + ((kmh - minX) / (maxX - minX || 1)) * (ANCHO - M.izq - M.der);
  const y = (mmol) => ALTO - M.abajo - (mmol / maxY) * (ALTO - M.arriba - M.abajo);
  const marcasX = [];
  for (let k = minX; k <= maxX; k++) marcasX.push(k);
  const marcasY = [];
  for (let m = 0; m <= maxY; m += maxY > 8 ? 2 : 1) marcasY.push(m);
  return { x, y, marcasX, marcasY, umbralKmh };
});

const linea = computed(() => puntos.value.map((p) => `${escala.value.x(p.kmh)},${escala.value.y(p.mmol)}`).join(' '));
</script>

<template>
  <figure v-if="puntos.length >= 2" class="grafica-lactato">
    <svg
      :viewBox="`0 0 ${ANCHO} ${ALTO}`"
      role="img"
      :aria-label="`Tu curva de lactato: ${puntos.map((p) => `${p.kmh} km/h ${p.mmol} mmol/L`).join(', ')}`"
    >
      <g class="ejes">
        <g v-for="m in escala.marcasY" :key="'y' + m">
          <line :x1="M.izq" :x2="ANCHO - M.der" :y1="escala.y(m)" :y2="escala.y(m)" />
          <text :x="M.izq - 8" :y="escala.y(m) + 4" text-anchor="end">{{ m }}</text>
        </g>
        <text v-for="k in escala.marcasX" :key="'x' + k" :x="escala.x(k)" :y="ALTO - M.abajo + 18" text-anchor="middle">{{ k }}</text>
        <text :x="ANCHO - M.der" :y="ALTO - 2" text-anchor="end">km/h</text>
        <text :x="4" :y="12">mmol/L</text>
      </g>
      <g v-if="escala.umbralKmh" class="umbral">
        <line :x1="escala.x(escala.umbralKmh)" :x2="escala.x(escala.umbralKmh)" :y1="M.arriba" :y2="ALTO - M.abajo" />
        <text :x="escala.x(escala.umbralKmh) - 5" :y="M.arriba + 10" text-anchor="end">tu umbral</text>
      </g>
      <polyline :points="linea" class="curva" />
      <g v-for="p in puntos" :key="p.kmh + '-' + p.mmol">
        <circle :cx="escala.x(p.kmh)" :cy="escala.y(p.mmol)" r="5" class="punto" />
        <text :x="escala.x(p.kmh)" :y="escala.y(p.mmol) - 10" text-anchor="middle" class="valor">{{ p.mmol }}</text>
      </g>
    </svg>
  </figure>
</template>

<style scoped>
.grafica-lactato { margin: 0; }
svg { width: 100%; height: auto; display: block; }
.ejes line { stroke: var(--borde); }
.ejes text { font-size: 11px; fill: var(--tenue); }
.umbral line { stroke: var(--acento); stroke-width: 2; stroke-dasharray: 5 4; }
.umbral text { font-size: 11px; font-weight: 700; fill: var(--acento); }
.curva { fill: none; stroke: var(--curva); stroke-width: 3; stroke-linejoin: round; }
.punto { fill: var(--curva); stroke: var(--superficie); stroke-width: 2; }
.valor { font-size: 12px; font-weight: 700; fill: var(--texto); }
</style>
