<script setup>
// «Mi evaluación»: la evaluación ATP 360 del corredor, tal como la guardó la coach en el Monitor.
// Solo llegan las que la coach ya mostró (botón «Mostrar en su app»), la más reciente primero.
// Cada sección se oculta si no tiene datos.
import { computed, ref, watch } from 'vue';
import GraficaLactato from './GraficaLactato.vue';
import { fechaCorta, fechaLarga, mayuscula } from './datos.js';
import {
  CUALIDADES, MOMENTOS, PERFILES, PRUEBAS_FUERZA,
  colorNivelGeneral, dentroDelRango, ritmoATexto, tiempoDistancia, zonasDeUmbral,
} from './evaluacion.js';

const props = defineProps({
  evaluaciones: { type: Array, required: true },
});

const elegidaId = ref(props.evaluaciones[0]?.id);
watch(() => props.evaluaciones, (lista) => {
  if (!lista.some((e) => e.id === elegidaId.value)) elegidaId.value = lista[0]?.id;
});
const opciones = computed(() => props.evaluaciones.map((e) => ({
  id: e.id, etiqueta: `${MOMENTOS[e.momento] ?? 'Evaluación'} · ${fechaCorta(e.fecha)}`,
})));
const ev = computed(() => props.evaluaciones.find((e) => e.id === elegidaId.value) ?? props.evaluaciones[0]);

const r = computed(() => ev.value.resultado ?? {});
const cualidades = computed(() => CUALIDADES.filter((c) => Number.isFinite(r.value[c.clave])));
const umbral = computed(() => ev.value.lactato?.umbral_seg ?? null);
const zonas = computed(() => zonasDeUmbral(umbral.value));
const prioridades = computed(() => (ev.value.prioridades ?? []).filter((p) => p?.trim()));
const pista = computed(() => (ev.value.pista ?? []).filter((p) => p.distancia_m && p.min_seg));
const tecnica = computed(() => (ev.value.tecnica ?? []).filter((t) => t.variable && t.valor !== null && t.valor !== undefined));

// Solo las pruebas de fuerza que tienen algún dato, con sus valores capturados
const fuerza = computed(() => PRUEBAS_FUERZA.map((p) => {
  const guardada = ev.value.fuerza?.[p.clave] ?? {};
  const valores = p.campos.filter((c) => Number.isFinite(guardada.valores?.[c.clave]))
    .map((c) => ({ ...c, valor: guardada.valores[c.clave] }));
  return { ...p, valores, perfil: PERFILES[guardada.perfil], recomendacion: guardada.recomendacion?.trim() };
}).filter((p) => p.valores.length || p.perfil || p.recomendacion));

const ritmoPista = (p) => (p.max_seg ? `${ritmoATexto(p.min_seg)}–${ritmoATexto(p.max_seg)}` : ritmoATexto(p.min_seg));
const tiempoPista = (p) => (p.max_seg
  ? `${tiempoDistancia(p.distancia_m, p.min_seg)}–${tiempoDistancia(p.distancia_m, p.max_seg)}`
  : tiempoDistancia(p.distancia_m, p.min_seg));
function rangoIdeal(t) {
  const u = t.unidad ?? '';
  if (t.ideal_min !== null && t.ideal_min !== undefined && t.ideal_max !== null && t.ideal_max !== undefined) {
    return `${t.ideal_min} a ${t.ideal_max}${u}`;
  }
  if (t.ideal_min !== null && t.ideal_min !== undefined) return `desde ${t.ideal_min}${u}`;
  if (t.ideal_max !== null && t.ideal_max !== undefined) return `hasta ${t.ideal_max}${u}`;
  return '';
}
</script>

<template>
  <div class="evaluacion pila">
    <div v-if="opciones.length > 1" class="fichas" role="group" aria-label="Elige una evaluación">
      <button v-for="o in opciones" :key="o.id" type="button" class="ficha" :aria-pressed="elegidaId === o.id" @click="elegidaId = o.id">{{ o.etiqueta }}</button>
    </div>

    <section class="tarjeta ev-resumen">
      <p class="tenue">{{ mayuscula(fechaLarga(ev.fecha)) }} · {{ MOMENTOS[ev.momento] ?? '' }} del programa</p>
      <p v-if="ev.objetivo" class="ev-objetivo"><i class="pi pi-flag-fill" aria-hidden="true" /> {{ ev.objetivo }}</p>
    </section>

    <div class="pila">
      <div class="pila">
        <!-- Resultado general -->
        <section v-if="cualidades.length || r.nivel_general || r.area_mejora" class="tarjeta animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-backwards">
          <header class="cabecera-seccion">
            <h2><i class="pi pi-star" aria-hidden="true" /> Tu resultado</h2>
            <span v-if="r.nivel_general" class="chip" :class="`chip-${colorNivelGeneral(r.nivel_general)}`">{{ r.nivel_general }}</span>
          </header>
          <ul v-if="cualidades.length" class="cualidades">
            <li v-for="c in cualidades" :key="c.clave">
              <span>{{ c.titulo }}</span>
              <strong>{{ r[c.clave] }}<small>/5</small></strong>
              <span class="barras" role="img" :aria-label="`${c.titulo}: ${r[c.clave]} de 5`">
                <span v-for="n in 5" :key="n" :class="n <= r[c.clave] ? 'llena animate-in fade-in slide-in-from-left-4 duration-500 fill-mode-backwards' : ''" :style="{ animationDelay: `${n * 90}ms` }" />
              </span>
            </li>
            <li v-if="r.nivel_umbral">
              <span>Umbral</span>
              <strong>{{ r.nivel_umbral }}</strong>
            </li>
          </ul>
          <div v-if="r.area_mejora" class="area-mejora">
            <small>Tu principal área de mejora</small>
            <strong>{{ r.area_mejora }}</strong>
          </div>
        </section>

        <!-- Zonas y lactato -->
        <section v-if="umbral || ev.lactato?.interpretacion" class="tarjeta animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-backwards">
          <header class="cabecera-seccion"><h2><i class="pi pi-heart" aria-hidden="true" /> Tus zonas de entrenamiento</h2></header>
          <p v-if="umbral" class="umbral">
            <small>Tu umbral</small>
            <strong>{{ ritmoATexto(umbral) }}</strong> min/km
          </p>
          <ul v-if="zonas.length" class="zonas">
            <li v-for="z in zonas" :key="z.zona" :style="{ '--zona': z.color }">
              <strong>{{ z.zona }}</strong>
              <span>{{ z.nombre }}</span>
              <span class="zona-ritmo">{{ z.texto }}</span>
            </li>
          </ul>
          <p v-if="zonas.length" class="nota">Ritmos en min/km.</p>
          <GraficaLactato :escalones="ev.lactato?.escalones ?? []" :umbral-seg="umbral" class="ev-grafica" />
          <p v-if="ev.lactato?.interpretacion" class="descripcion interpretacion">{{ ev.lactato.interpretacion }}</p>
        </section>

      </div>

      <div class="pila">
        <!-- Prioridades -->
        <section v-if="prioridades.length" class="tarjeta animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-backwards">
          <header class="cabecera-seccion"><h2><i class="pi pi-list" aria-hidden="true" /> Lo que vas a trabajar</h2></header>
          <ol class="recorrido">
            <li v-for="(p, i) in prioridades" :key="i">
              <span class="paso">{{ i + 1 }}</span>
              <div><strong>{{ p }}</strong></div>
            </li>
          </ol>
        </section>

        <!-- Pista -->
        <section v-if="pista.length" class="tarjeta animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-backwards">
          <header class="cabecera-seccion"><h2><i class="pi pi-stopwatch" aria-hidden="true" /> Tus ritmos para la pista</h2></header>
          <table class="tabla-pista">
            <thead><tr><th scope="col">Distancia</th><th scope="col">Ritmo</th><th scope="col">Tiempo</th></tr></thead>
            <tbody>
              <tr v-for="p in pista" :key="p.distancia_m">
                <th scope="row">{{ p.distancia_m }} m</th>
                <td>{{ ritmoPista(p) }}</td>
                <td>{{ tiempoPista(p) }}</td>
              </tr>
            </tbody>
          </table>
          <p class="nota">Ritmo en min/km; tiempo de cada repetición.</p>
        </section>

        <!-- Fuerza -->
        <section v-if="fuerza.length" class="tarjeta animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-backwards">
          <header class="cabecera-seccion"><h2><i class="pi pi-bolt" aria-hidden="true" /> Tu fuerza</h2></header>
          <div class="pila compacta">
            <article v-for="p in fuerza" :key="p.clave" class="ev-caja">
              <div class="ev-caja-arriba">
                <strong>{{ p.titulo }}</strong>
                <span v-if="p.perfil" class="chip" :class="`chip-${p.perfil.color}`">{{ p.perfil.etiqueta }}</span>
              </div>
              <dl v-if="p.valores.length" class="valores">
                <div v-for="v in p.valores" :key="v.clave">
                  <dt>{{ v.etiqueta }}</dt>
                  <dd>{{ v.valor }} <small>{{ v.unidad }}</small></dd>
                </div>
              </dl>
              <p v-if="p.recomendacion" class="descripcion">{{ p.recomendacion }}</p>
            </article>
          </div>
        </section>
        <!-- Técnica -->
        <section v-if="tecnica.length" class="tarjeta animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-backwards">
          <header class="cabecera-seccion"><h2><i class="pi pi-eye" aria-hidden="true" /> Tu técnica de carrera</h2></header>
          <div class="pila compacta">
            <article v-for="(t, i) in tecnica" :key="i" class="ev-caja">
              <div class="ev-caja-arriba">
                <strong>{{ t.variable }}</strong>
                <span v-if="dentroDelRango(t) !== null" class="chip" :class="dentroDelRango(t) ? 'chip-success' : 'chip-warn'">
                {{ dentroDelRango(t) ? 'En rango' : 'Por mejorar' }}
              </span>
              </div>
              <p class="tecnica-valor">
                {{ t.valor }}{{ t.unidad ?? '' }}
                <small v-if="rangoIdeal(t)"> · ideal {{ rangoIdeal(t) }}</small>
              </p>
              <p v-if="t.nota" class="descripcion">{{ t.nota }}</p>
            </article>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.ev-resumen { display: grid; gap: 0.5rem; }
.ev-objetivo { display: flex; gap: 0.55rem; align-items: baseline; font-size: 1.15rem; font-weight: 800; }
.ev-objetivo .pi { color: var(--acento); }
.compacta { gap: 0.6rem; }

.cualidades { display: grid; gap: 1rem; margin: 0; padding: 0; list-style: none; }
.cualidades li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: baseline; gap: 0.4rem 0.8rem; font-weight: 600; }
.cualidades strong { font-size: 1.1rem; font-variant-numeric: tabular-nums; }
.cualidades small { color: var(--tenue); font-size: 0.75rem; font-weight: 600; }
.barras { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(5, 1fr); gap: 0.25rem; }
.barras span { height: 0.5rem; border-radius: 99px; background: var(--riel); }
.barras .llena { background: linear-gradient(90deg, #12b76a, #3ee68a); }
.area-mejora { display: grid; gap: 0.2rem; margin-top: 1.2rem; padding: 1rem; border-radius: 18px; background: var(--acento-suave); }
.area-mejora small { color: var(--acento); font-weight: 750; }

.umbral { display: flex; align-items: baseline; gap: 0.45rem; flex-wrap: wrap; color: var(--tenue); }
.umbral small { width: 100%; font-weight: 650; }
.umbral strong { font-size: 3.4rem; line-height: 1; font-style: italic; font-weight: 850; color: var(--texto); letter-spacing: -0.04em; }
.zonas { display: grid; gap: 0.4rem; margin: 1rem 0 0; padding: 0; list-style: none; }
.zonas li {
  display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 0.65rem;
  min-height: 48px; padding: 0.55rem 0.8rem; border-radius: 14px; background: var(--suave);
  box-shadow: inset 5px 0 var(--zona); font-size: 0.92rem;
}
.zonas li > strong { margin-left: 0.2rem; font-style: italic; }
.zona-ritmo { font-weight: 750; font-variant-numeric: tabular-nums; text-align: right; }
.nota { margin-top: 0.5rem; color: var(--tenue); font-size: 0.8rem; }
.ev-grafica { margin-top: 1rem; }
.interpretacion { white-space: pre-line; }

.tabla-pista { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
.tabla-pista th, .tabla-pista td { padding: 0.75rem 0.3rem; text-align: left; border-bottom: 1px solid var(--borde); }
.tabla-pista thead th { color: var(--tenue); font-size: 0.75rem; font-weight: 750; text-transform: uppercase; letter-spacing: 0.06em; }

.ev-caja { padding: 0.9rem; border-radius: 16px; background: var(--suave); }
.ev-caja-arriba { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.4rem 0.7rem; }
.valores { display: grid; grid-template-columns: repeat(auto-fit, minmax(6.5rem, 1fr)); gap: 0.6rem; margin: 0.7rem 0 0; }
.valores dt { color: var(--tenue); font-size: 0.76rem; }
.valores dd { margin: 0; font-size: 1.2rem; font-weight: 800; font-variant-numeric: tabular-nums; }
.valores small { color: var(--tenue); font-size: 0.75rem; font-weight: 600; }
.tecnica-valor { margin-top: 0.4rem; font-size: 1.4rem; font-weight: 800; }
.tecnica-valor small { color: var(--tenue); font-size: 0.82rem; font-weight: 550; }
</style>
