<script setup>
// «Modo reto»: la pantalla completa del reto mensual (como la app del reto de septiembre).
// Reemplaza el menú principal mientras el corredor está dentro; siempre hay una salida a «Hoy».
//   - Sin inscribirse: invitación con lo que se puede hacer en el reto (badges, niveles, cómo funciona).
//   - Inscrito: su progreso, los badges, el registro de actividades y el ranking.
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputNumber from 'primevue/inputnumber';
import Textarea from 'primevue/textarea';
import PortadaReto from './PortadaReto.vue';
import { pedir } from './api.js';
import { fechaCorta, hoyClub } from './datos.js';
import { numeroDeMes, temaDelMes, varsDelTema } from './temasMes.js';
import { calcularProgreso, estadoDemo, rankingDemo, retoDemo, textoMeta } from './retoDemo.js';

const props = defineProps({ token: { type: String, default: '' }, demo: Boolean });
const emit = defineEmits(['salir', 'cambio', 'sesion-vencida']);

const estado = ref(null);          // respuesta de /reto: { reto, inscripcion, progreso, historial, ranking }
const cargando = ref(true);
const enviando = ref(false);
const error = ref('');
const aviso = ref('');
const pestaña = ref('mi');         // mi | badges | ranking
const entrada = 'animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-backwards';

// Registro de una actividad
const hojaRegistro = ref(false);
const badgeElegido = ref(null);
const cantidad = ref(null);
const notas = ref('');
const errorRegistro = ref('');
const quitando = ref(null);        // id de la actividad que espera confirmación para deshacerse
// Celebración al desbloquear un badge o subir de nivel
const celebracion = ref(null);
const festejo = ref(false);
let relojAviso;
let relojFestejo;

// ───────── Demostración (sin servidor): todo se calcula aquí ─────────
const demoReto = props.demo ? retoDemo() : null;
function armarDemo() {
  if (!estadoDemo.inscrita) return { reto: demoReto, inscripcion: null, progreso: null, historial: [], ranking: null };
  const progreso = calcularProgreso(demoReto, estadoDemo.actividades);
  const yo = { nombre: 'Corredora', dorsal: '121', badges_completados: progreso.resumen.badges_completados, km: progreso.resumen.km, es_tu: true };
  const posiciones = [...rankingDemo.map((p) => ({ ...p, es_tu: false })), yo]
    .sort((a, b) => b.badges_completados - a.badges_completados || b.km - a.km)
    .map((p, i) => ({ ...p, posicion: i + 1 }));
  return {
    reto: demoReto, inscripcion: { id: 1, dorsal: '121' }, progreso,
    historial: [...estadoDemo.actividades].reverse(),
    ranking: { total: posiciones.length, mi_posicion: posiciones.find((p) => p.es_tu).posicion, posiciones },
  };
}

// ───────── Datos ─────────
const reto = computed(() => estado.value?.reto);
const inscrito = computed(() => Boolean(estado.value?.inscripcion));
const progreso = computed(() => estado.value?.progreso);
const resumen = computed(() => progreso.value?.resumen);
const registrables = computed(() => (progreso.value?.badges ?? []).filter((b) => b.tipo !== 'auto'));
const badgesInfo = computed(() => reto.value?.badges ?? []);
const porcentaje = computed(() => (resumen.value ? Math.round(resumen.value.badges_completados / resumen.value.badges_totales * 100) : 0));
const ultimoDia = computed(() => {
  const dia = new Date(`${reto.value.fecha_fin}T12:00:00Z`);
  dia.setUTCDate(dia.getUTCDate() - 1);
  return dia.toISOString().slice(0, 10);
});
const plazo = computed(() => {
  if (reto.value.estado === 'proximo') return `Empieza el ${fechaCorta(reto.value.fecha_inicio)}`;
  return reto.value.dias_restantes <= 1 ? 'Último día' : `Quedan ${reto.value.dias_restantes} días`;
});
const cifras = computed(() => [
  ['k25', 'Kilómetros', 'km'], ['min180', 'Minutos', 'min'], ['climber', 'Desnivel', 'm'],
].flatMap(([codigo, titulo, unidad]) => {
  const badge = progreso.value?.badges.find((b) => b.codigo === codigo);
  return badge ? [{ titulo, valor: `${Number(badge.acumulado.toFixed(1))} ${unidad}` }] : [];
}));
const enCurso = computed(() => reto.value?.estado === 'en_curso');
const atajos = { km: [3, 5, 8, 10], min: [20, 30, 45, 60], m: [25, 50, 100, 150] };
const medalla = (posicion) => ({ 1: '🥇', 2: '🥈', 3: '🥉' })[posicion] ?? posicion;
// Podio visual (2.º, 1.º, 3.º) cuando ya hay al menos tres corredores; el resto va en lista
const podio = computed(() => {
  const lista = estado.value?.ranking?.posiciones ?? [];
  return lista.length >= 3 ? [lista[1], lista[0], lista[2]] : [];
});
const restoRanking = computed(() => (estado.value?.ranking?.posiciones ?? []).slice(podio.value.length ? 3 : 0));
// Cada nivel: logrado, el actual (resaltado) o por alcanzar (con cuántos badges faltan)
const nivelesEstado = computed(() => (reto.value?.niveles ?? []).map((n) => ({
  ...n,
  logrado: (resumen.value?.badges_completados ?? 0) >= n.min_badges,
  actual: resumen.value?.nivel_actual?.codigo === n.codigo,
  faltan: Math.max(0, n.min_badges - (resumen.value?.badges_completados ?? 0)),
})));

const faltante = (badge) => {
  const falta = Math.max(0, badge.meta - badge.acumulado);
  return badge.tipo === 'numeric' ? Number(falta.toFixed(1)) : Math.ceil(falta);
};

function mostrarAviso(texto) {
  aviso.value = texto;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => { aviso.value = ''; }, 4500);
}
function fallo(e) {
  if (e.status === 401) { emit('sesion-vencida', e); return; }
  error.value = e.message;
}

async function cargar() {
  error.value = '';
  try {
    estado.value = props.demo ? armarDemo() : await pedir('/reto', { token: props.token });
    // Si la coach cerró el reto mientras lo tenías abierto, regresa al menú
    if (!estado.value.reto) emit('salir');
  } catch (e) {
    fallo(e);
  } finally {
    cargando.value = false;
  }
}

async function inscribirme() {
  if (enviando.value) return;
  enviando.value = true;
  error.value = '';
  try {
    if (props.demo) {
      estadoDemo.inscrita = true;
      estado.value = armarDemo();
    } else {
      estado.value = await pedir('/reto/inscripcion', { token: props.token, metodo: 'POST' });
    }
    pestaña.value = 'mi';
    window.scrollTo({ top: 0 });
    celebrar();
    mostrarAviso('¡Listo! Ya estás inscrito en el reto.');
  } catch (e) {
    fallo(e);
  } finally {
    enviando.value = false;
  }
}

function celebrar() {
  festejo.value = true;
  clearTimeout(relojFestejo);
  relojFestejo = setTimeout(() => { festejo.value = false; }, 1800);
  navigator.vibrate?.([30, 50, 60]);
}

// ───────── Registrar actividades ─────────
function abrirRegistro(badge = null) {
  if (!enCurso.value) { error.value = 'El reto todavía no empieza. ¡Pronto podrás registrar actividades!'; return; }
  badgeElegido.value = badge && badge.tipo !== 'auto' ? badge : null;
  cantidad.value = null;
  notas.value = '';
  errorRegistro.value = '';
  hojaRegistro.value = true;
}
const faltaMeta = computed(() => (badgeElegido.value ? faltante(badgeElegido.value) : 0));
const sufijo = computed(() => (badgeElegido.value?.unidad ? ` ${badgeElegido.value.unidad}` : ''));

async function guardarActividad() {
  const badge = badgeElegido.value;
  if (!badge || enviando.value) return;
  errorRegistro.value = '';
  if (badge.tipo === 'numeric' && !(cantidad.value > 0)) {
    errorRegistro.value = 'Escribe una cantidad mayor a cero.';
    return;
  }
  enviando.value = true;
  try {
    let resultado;
    if (props.demo) {
      const antes = new Set(estado.value.progreso?.badges.filter((b) => b.completado).map((b) => b.codigo));
      const nivelAntes = estado.value.progreso?.resumen.nivel_actual?.codigo;
      estadoDemo.actividades.push({
        id: Date.now(), badge_codigo: badge.codigo, badge_nombre: badge.nombre, emoji: badge.emoji, unidad: badge.unidad, color: badge.color,
        cantidad: badge.tipo === 'numeric' ? cantidad.value : 1, notas: notas.value, registrado_en: new Date().toISOString(),
      });
      estado.value = armarDemo();
      resultado = {
        desbloqueados: estado.value.progreso.badges.filter((b) => b.completado && !antes.has(b.codigo)),
        subio_de_nivel: estado.value.progreso.resumen.nivel_actual?.codigo !== nivelAntes ? estado.value.progreso.resumen.nivel_actual : null,
      };
    } else {
      resultado = await pedir('/reto/actividades', {
        token: props.token, metodo: 'POST',
        datos: { badge: badge.codigo, ...(badge.tipo === 'numeric' ? { cantidad: cantidad.value } : {}), notas: notas.value },
      });
      estado.value = resultado;
    }
    hojaRegistro.value = false;
    if (resultado.desbloqueados.length || resultado.subio_de_nivel) {
      celebracion.value = { badges: resultado.desbloqueados, nivel: resultado.subio_de_nivel };
      celebrar();
    } else {
      mostrarAviso('Actividad registrada. ¡Sigue así!');
    }
  } catch (e) {
    if (e.status === 401) fallo(e);
    else errorRegistro.value = e.message;
  } finally {
    enviando.value = false;
  }
}

async function deshacer(actividad) {
  // Primer toque pide confirmar; el segundo borra
  if (quitando.value !== actividad.id) { quitando.value = actividad.id; return; }
  quitando.value = null;
  if (enviando.value) return;
  enviando.value = true;
  try {
    if (props.demo) {
      estadoDemo.actividades = estadoDemo.actividades.filter((a) => a.id !== actividad.id);
      estado.value = armarDemo();
    } else {
      estado.value = await pedir(`/reto/actividades/${actividad.id}`, { token: props.token, metodo: 'DELETE' });
    }
    mostrarAviso('Actividad quitada.');
  } catch (e) {
    fallo(e);
  } finally {
    enviando.value = false;
  }
}

const textoActividad = (a) => (a.unidad ? `+${Number(a.cantidad.toFixed(1))} ${a.unidad}` : '+1');
const hora = (marca) => new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(marca)).replace('.', '');

function irA(destino) {
  pestaña.value = destino;
  quitando.value = null;
  window.scrollTo({ top: 0 });
}
watch(pestaña, () => { error.value = ''; });
// La tarjeta del menú principal se mantiene al día con lo que pasa aquí dentro
watch(estado, (nuevo) => {
  if (!nuevo?.reto) return;
  emit('cambio', {
    inscrita: Boolean(nuevo.inscripcion), inscritas: nuevo.reto.inscritas,
    badges_completados: nuevo.progreso?.resumen.badges_completados, badges_totales: nuevo.progreso?.resumen.badges_totales,
    nivel: nuevo.progreso?.resumen.nivel_actual ?? null,
  });
});
// Mientras el corredor está en el modo reto, toda la app cambia de paleta (clase en <html>) y de color de barra
const metaColor = document.querySelector('meta[name="theme-color"]');
const colorAnterior = metaColor?.content ?? '';
// El mes del reto manda el tema: colores, escena, partículas y frases
const tema = computed(() => temaDelMes(numeroDeMes(reto.value, hoyClub())));
const raiz = document.documentElement;
let variablesPuestas = [];
function aplicarTema() {
  variablesPuestas.forEach((nombre) => raiz.style.removeProperty(nombre));
  const vars = varsDelTema(tema.value);
  variablesPuestas = Object.keys(vars);
  Object.entries(vars).forEach(([nombre, valor]) => raiz.style.setProperty(nombre, valor));
  if (metaColor) metaColor.content = tema.value.colores.h1;
}
watch(tema, aplicarTema);
onMounted(() => {
  raiz.classList.add('en-reto');
  aplicarTema();
  cargar();
});
onUnmounted(() => {
  raiz.classList.remove('en-reto');
  variablesPuestas.forEach((nombre) => raiz.style.removeProperty(nombre));
  if (metaColor && colorAnterior) metaColor.content = colorAnterior;
  clearTimeout(relojAviso);
  clearTimeout(relojFestejo);
});
</script>

<template>
  <div class="reto-modo">
    <header class="portada portada-reto portada-corta">
      <PortadaReto :tema="tema" />
      <div class="portada-barra">
        <button type="button" class="salir-reto transition active:scale-95" @click="emit('salir')">
          <i class="pi pi-arrow-left" aria-hidden="true" /> Menú principal
        </button>
        <span class="insignia-modo"><i class="pi pi-bolt" aria-hidden="true" /> Modo reto</span>
      </div>
      <div class="portada-texto animate-in fade-in slide-in-from-left-8 duration-500">
        <template v-if="reto">
          <span class="sobretitulo">{{ reto.nombre }} · {{ tema.etiqueta }}</span>
          <h1>Reto de {{ reto.mes }}</h1>
          <p v-if="reto.subtitulo" class="subtitulo-reto">{{ reto.subtitulo }}</p>
          <p class="reto-datos">
            <span><i class="pi pi-clock" aria-hidden="true" /> {{ plazo }}</span>
            <span><i class="pi pi-calendar" aria-hidden="true" /> {{ fechaCorta(reto.fecha_inicio) }} – {{ fechaCorta(ultimoDia) }}</span>
            <span v-if="reto.inscritas"><i class="pi pi-users" aria-hidden="true" /> {{ reto.inscritas }}</span>
          </p>
        </template>
        <h1 v-else>Reto</h1>
      </div>
    </header>

    <main class="contenido" :key="`${inscrito}-${pestaña}`">
      <div v-if="cargando" class="esqueleto" role="status" aria-label="Cargando el reto" />
      <section v-else-if="!reto" class="tarjeta estado-vacio">
        <i class="pi pi-wifi" aria-hidden="true" />
        <p>{{ error || 'No pudimos cargar el reto.' }}</p>
        <button type="button" class="boton boton-energia" @click="cargar">Reintentar</button>
      </section>

      <template v-else>
        <p v-if="error" class="alerta animate-in zoom-in-95 fade-in" role="alert"><i class="pi pi-exclamation-circle" aria-hidden="true" /> {{ error }}</p>

        <!-- ═════════ Sin inscribirse: invitación ═════════ -->
        <template v-if="!inscrito">
          <section class="tarjeta invitacion" :class="entrada">
            <span class="invitacion-emoji" aria-hidden="true">{{ tema.emoji }}</span>
            <h2>¿Quieres inscribirte al reto de {{ reto.mes }}?</h2>
            <p class="frase-mes">{{ tema.frase }}</p>
            <p class="descripcion">{{ reto.inscritas ? `Ya hay ${reto.inscritas} ${reto.inscritas === 1 ? 'corredor inscrito' : 'corredores inscritos'}. ¡Súmate!` : 'Sé el primero en inscribirte.' }}</p>
            <button type="button" class="boton boton-energia" :disabled="enviando" @click="inscribirme">
              <i :class="enviando ? 'pi pi-spinner animate-spin' : 'pi pi-flag'" aria-hidden="true" /> Inscribirme al reto
            </button>
            <button type="button" class="boton boton-texto" @click="emit('salir')">Ahora no, volver al menú</button>
          </section>

          <section class="tarjeta" :class="entrada" style="animation-delay: 90ms">
            <h2>Qué puedes hacer en el reto</h2>
            <ol class="recorrido mt-4">
              <li><span class="paso">1</span><div><strong>Registra tus actividades</strong><p>Kilómetros, minutos, sesiones de fuerza y más: cada vez que entrenes, anótalo en un toque.</p></div></li>
              <li><span class="paso">2</span><div><strong>Completa badges</strong><p>Cada badge tiene su meta. Al llegar a ella lo desbloqueas.</p></div></li>
              <li><span class="paso">3</span><div><strong>Sube de nivel</strong><p>Mientras más badges completes, más alto llegas.</p></div></li>
              <li><span class="paso">4</span><div><strong>Compite con el club</strong><p>Mira tu lugar en el ranking y motívate con los demás.</p></div></li>
            </ol>
          </section>

          <section class="grupo" :class="entrada" style="animation-delay: 160ms">
            <h2>Los {{ badgesInfo.length }} badges del reto</h2>
            <article v-for="badge in badgesInfo" :key="badge.id" class="tarjeta fila-badge" :style="{ '--c': badge.color ?? '#2ee57e' }">
              <span class="badge-emoji" aria-hidden="true">{{ badge.emoji ?? '🏅' }}</span>
              <div class="crece">
                <strong>{{ badge.nombre }}</strong>
                <small>{{ badge.descripcion || badge.categoria }}</small>
              </div>
              <span class="chip">{{ textoMeta(badge) }}</span>
            </article>
          </section>

          <section v-if="reto.niveles.length" class="tarjeta" :class="entrada" style="animation-delay: 230ms">
            <h2>Niveles</h2>
            <p class="tenue mt-1">Se alcanzan según tus badges completados.</p>
            <ul class="niveles abierto">
              <li v-for="nivel in reto.niveles" :key="nivel.codigo" :style="{ '--c': nivel.color ?? '#2ee57e' }">
                <span aria-hidden="true">{{ nivel.emoji ?? '⭐' }}</span>
                <strong>{{ nivel.nombre }}</strong>
                <small>{{ nivel.min_badges }} badges</small>
              </li>
            </ul>
          </section>
        </template>

        <!-- ═════════ Inscrito: mi reto ═════════ -->
        <template v-else-if="pestaña === 'mi'">
          <section class="tarjeta" :class="entrada">
            <div class="reto-arriba">
              <span class="anillo anillo-grande" role="img" :aria-label="`${porcentaje} por ciento de badges`">
                <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" /><circle cx="22" cy="22" r="18" pathLength="100" class="avance" :stroke-dasharray="`${porcentaje} 100`" /></svg>
                <strong>{{ resumen.badges_completados }}/{{ resumen.badges_totales }}</strong>
              </span>
              <div>
                <span class="chip" :class="resumen.nivel_actual ? 'chip-bien' : ''">{{ resumen.nivel_actual ? `${resumen.nivel_actual.emoji ?? ''} Nivel ${resumen.nivel_actual.nombre}` : 'Sin nivel todavía' }}</span>
                <h2>Tus badges</h2>
                <small class="tenue">Dorsal {{ estado.inscripcion.dorsal }}</small>
              </div>
            </div>
            <p v-if="resumen.nivel_siguiente" class="descripcion">
              {{ resumen.faltan_para_siguiente === 1 ? 'Te falta' : 'Te faltan' }} <strong>{{ resumen.faltan_para_siguiente }} {{ resumen.faltan_para_siguiente === 1 ? 'badge' : 'badges' }}</strong> para el nivel {{ resumen.nivel_siguiente.emoji }} {{ resumen.nivel_siguiente.nombre }}.
            </p>
            <p v-else class="descripcion">¡Llegaste al nivel más alto! 🎉</p>
            <dl v-if="cifras.length" class="cifras mt-4">
              <div v-for="c in cifras" :key="c.titulo"><dt>{{ c.titulo }}</dt><dd>{{ c.valor }}</dd></div>
            </dl>
            <button type="button" class="boton boton-energia" @click="abrirRegistro()">
              <i class="pi pi-plus" aria-hidden="true" /> Registrar actividad
            </button>
          </section>

          <section v-if="reto.niveles.length" class="tarjeta" :class="entrada" style="animation-delay: 90ms">
            <h2>Tu camino</h2>
            <ul class="niveles">
              <li v-for="nivel in nivelesEstado" :key="nivel.codigo" :class="{ logrado: nivel.logrado, actual: nivel.actual }" :style="{ '--c': nivel.color ?? '#2ee57e' }">
                <span class="nivel-tag" aria-hidden="true">{{ nivel.actual ? 'Tú' : '' }}</span>
                <span class="nivel-emoji" aria-hidden="true">{{ nivel.emoji ?? '⭐' }}</span>
                <strong>{{ nivel.nombre }}</strong>
                <small>{{ nivel.logrado ? '¡Logrado!' : `${nivel.faltan} ${nivel.faltan === 1 ? 'badge' : 'badges'} más` }}</small>
              </li>
            </ul>
          </section>

          <section class="grupo" :class="entrada" style="animation-delay: 160ms">
            <h2>Últimas actividades</h2>
            <p v-if="!estado.historial.length" class="tarjeta estado-vacio"><i class="pi pi-list" aria-hidden="true" /> Todavía no registras nada. ¡Anota tu primera actividad!</p>
            <article v-for="a in estado.historial" :key="a.id" class="tarjeta fila" :style="{ '--c': a.color ?? '#2ee57e' }">
              <span class="badge-emoji chico" aria-hidden="true">{{ a.emoji ?? '🏅' }}</span>
              <span class="crece">
                <strong>{{ a.badge_nombre }} <span class="cantidad">{{ textoActividad(a) }}</span></strong>
                <small>{{ hora(a.registrado_en) }}<template v-if="a.notas"> · {{ a.notas }}</template></small>
              </span>
              <button v-if="enCurso" type="button" class="deshacer" :class="{ seguro: quitando === a.id }" :aria-label="quitando === a.id ? 'Confirmar: quitar esta actividad' : 'Quitar esta actividad'" @click="deshacer(a)">
                <template v-if="quitando === a.id">¿Quitar?</template><i v-else class="pi pi-trash" aria-hidden="true" />
              </button>
            </article>
          </section>
        </template>

        <!-- ═════════ Inscrito: badges ═════════ -->
        <template v-else-if="pestaña === 'badges'">
          <p class="tarjeta pista"><i class="pi pi-info-circle" aria-hidden="true" /> Toca un badge para registrar avance.</p>
          <div class="badges-rejilla">
            <button
              v-for="(badge, i) in progreso.badges" :key="badge.id" type="button" class="insignia" :class="[entrada, { completo: badge.completado }]"
              :style="{ '--c': badge.color ?? '#2ee57e', '--p': Math.round(badge.ratio * 100), animationDelay: `${i * 50}ms` }"
              @click="abrirRegistro(badge)"
            >
              <span class="aro" aria-hidden="true">
                <span class="aro-centro">{{ badge.emoji ?? '🏅' }}</span>
                <i v-if="badge.completado" class="pi pi-check sello-ok" />
              </span>
              <strong>{{ badge.nombre }}</strong>
              <small>{{ badge.categoria }}</small>
              <small class="avance-texto">
                <template v-if="badge.completado">¡Completado!</template>
                <template v-else>{{ badge.tipo === 'numeric' ? `${Number(badge.acumulado.toFixed(1))} / ${textoMeta(badge)}` : `${Math.round(badge.acumulado)} / ${badge.meta}` }}</template>
              </small>
            </button>
          </div>
        </template>

        <!-- ═════════ Inscrito: ranking ═════════ -->
        <template v-else-if="pestaña === 'ranking'">
          <section class="tarjeta" :class="entrada">
            <span class="sobretitulo">Tu lugar</span>
            <h2>{{ estado.ranking.mi_posicion ? `#${estado.ranking.mi_posicion} de ${estado.ranking.total}` : 'Sin lugar todavía' }}</h2>
            <p class="descripcion">Se ordena por badges completados y, si hay empate, por kilómetros.</p>
          </section>
          <section v-if="podio.length" class="podio" :class="entrada" aria-label="Podio">
            <div v-for="p in podio" :key="p.posicion" class="podio-puesto" :class="[`lugar-${p.posicion}`, { tu: p.es_tu }]">
              <span class="podio-medalla" aria-hidden="true">{{ medalla(p.posicion) }}</span>
              <strong>{{ p.nombre }}</strong>
              <small>{{ p.badges_completados }} {{ p.badges_completados === 1 ? 'badge' : 'badges' }}</small>
              <span class="podio-bloque"><span class="sr-only">Lugar </span>{{ p.posicion }}</span>
            </div>
          </section>
          <ol class="ranking">
            <li v-for="p in restoRanking" :key="p.posicion" class="tarjeta fila" :class="[entrada, { tu: p.es_tu }]">
              <span class="puesto" :class="{ podio: p.posicion <= 3 }">{{ medalla(p.posicion) }}</span>
              <span class="crece">
                <strong>{{ p.nombre }}<span v-if="p.es_tu" class="chip chip-bien ml-2">Tú</span></strong>
                <small>{{ p.badges_completados }} {{ p.badges_completados === 1 ? 'badge' : 'badges' }} · {{ p.km }} km</small>
              </span>
              <small class="dorsal">#{{ p.dorsal }}</small>
            </li>
          </ol>
          <p v-if="estado.ranking.mi_posicion > estado.ranking.posiciones.length" class="tenue px-1">Se muestran los primeros {{ estado.ranking.posiciones.length }}. Tú vas en el lugar {{ estado.ranking.mi_posicion }}.</p>
        </template>
      </template>
    </main>

    <!-- Barra de abajo: 3 secciones y la salida al menú principal -->
    <nav v-if="inscrito" class="nav animate-in slide-in-from-bottom-24 duration-500" aria-label="Secciones del reto">
      <button type="button" class="active:scale-90" :class="{ activa: pestaña === 'mi' }" :aria-current="pestaña === 'mi' ? 'page' : undefined" @click="irA('mi')"><span class="nav-icono"><i class="pi pi-flag" aria-hidden="true" /></span>Mi reto</button>
      <button type="button" class="active:scale-90" :class="{ activa: pestaña === 'badges' }" :aria-current="pestaña === 'badges' ? 'page' : undefined" @click="irA('badges')"><span class="nav-icono"><i class="pi pi-star" aria-hidden="true" /></span>Badges</button>
      <button type="button" class="active:scale-90" :class="{ activa: pestaña === 'ranking' }" :aria-current="pestaña === 'ranking' ? 'page' : undefined" @click="irA('ranking')"><span class="nav-icono"><i class="pi pi-chart-bar" aria-hidden="true" /></span>Ranking</button>
      <button type="button" class="active:scale-90 nav-salir" @click="emit('salir')"><span class="nav-icono"><i class="pi pi-sign-out" aria-hidden="true" /></span>Salir</button>
    </nav>

    <Transition name="subir">
      <div v-if="aviso" class="toast" role="status">
        <i class="pi pi-check-circle" aria-hidden="true" />
        <span class="crece">{{ aviso }}</span>
        <button type="button" aria-label="Cerrar aviso" @click="aviso = ''"><i class="pi pi-times" aria-hidden="true" /></button>
      </div>
    </Transition>

    <div v-if="festejo" class="confeti" aria-hidden="true"><span v-for="i in 28" :key="i" :style="{ '--i': i, animationDelay: `${(i * 137) % 450}ms` }" /></div>

    <!-- Registrar una actividad -->
    <Dialog v-model:visible="hojaRegistro" modal block-scroll position="bottom" :draggable="false" :header="badgeElegido ? badgeElegido.nombre : 'Registrar actividad'" class="hoja" :closable="!enviando" :close-on-escape="!enviando" close-icon="pi pi-times">
      <div v-if="!badgeElegido" class="pila">
        <p class="tenue">¿Qué quieres registrar?</p>
        <button v-for="b in registrables" :key="b.id" type="button" class="opcion-cuenta transition active:scale-[0.97]" :style="{ '--c': b.color ?? '#2ee57e' }" @click="badgeElegido = b">
          <span class="badge-emoji chico" aria-hidden="true">{{ b.emoji ?? '🏅' }}</span>
          <span class="crece"><strong>{{ b.nombre }}</strong><small class="tenue block">{{ b.categoria }}</small></span>
          <i v-if="b.completado" class="pi pi-check-circle text-[var(--acento)]" aria-label="Completado" />
        </button>
      </div>
      <form v-else class="pila" :style="{ '--c': badgeElegido.color ?? '#2ee57e', '--p': Math.round(badgeElegido.ratio * 100) }" @submit.prevent="guardarActividad">
        <p v-if="badgeElegido.como_conseguir || badgeElegido.descripcion" class="tenue">{{ badgeElegido.como_conseguir || badgeElegido.descripcion }}</p>
        <div class="estado-badge">
          <div class="flex justify-between gap-2"><span>Llevas</span><strong>{{ badgeElegido.tipo === 'numeric' ? `${Number(badgeElegido.acumulado.toFixed(1))} de ${textoMeta(badgeElegido)}` : `${Math.round(badgeElegido.acumulado)} de ${badgeElegido.meta}` }}</strong></div>
          <span class="barra" aria-hidden="true"><i /></span>
          <small class="tenue">{{ faltaMeta > 0 ? `Te falta${faltaMeta === 1 ? '' : 'n'} ${faltaMeta}${sufijo} para completarlo` : 'Badge completado: lo que sumes ya es extra' }}</small>
        </div>

        <template v-if="badgeElegido.tipo === 'numeric'">
          <label class="campo" for="cantidad-reto">
            <span>¿Cuántos {{ badgeElegido.unidad === 'km' ? 'kilómetros' : badgeElegido.unidad === 'min' ? 'minutos' : 'metros de desnivel' }}?</span>
            <InputNumber v-model="cantidad" input-id="cantidad-reto" :min="0" :max-fraction-digits="badgeElegido.unidad === 'km' ? 2 : 0" :use-grouping="false" :suffix="sufijo" placeholder="0" locale="es-MX" fluid />
          </label>
          <div class="fichas" role="group" aria-label="Cantidades rápidas">
            <button v-for="q in atajos[badgeElegido.unidad] ?? []" :key="q" type="button" class="ficha" :aria-pressed="cantidad === q" @click="cantidad = q">{{ q }} {{ badgeElegido.unidad }}</button>
          </div>
        </template>
        <p v-else class="aviso-suma">
          Al guardar sumas <strong>1</strong> {{ badgeElegido.tipo === 'weeks' ? 'semana' : 'sesión' }} ({{ Math.round(badgeElegido.acumulado) + 1 }} de {{ badgeElegido.meta }}).
        </p>

        <div class="campo"><Textarea v-model="notas" rows="2" maxlength="500" auto-resize placeholder="Notas (opcional)" aria-label="Notas" fluid /></div>
        <p v-if="errorRegistro" class="alerta animate-in zoom-in-95 fade-in" role="alert"><i class="pi pi-exclamation-circle" aria-hidden="true" /> {{ errorRegistro }}</p>
        <button type="submit" class="boton boton-energia" :disabled="enviando">
          <i :class="enviando ? 'pi pi-spinner animate-spin' : 'pi pi-check'" aria-hidden="true" /> Guardar actividad
        </button>
        <button type="button" class="boton boton-texto" @click="badgeElegido = null">Elegir otro badge</button>
      </form>
    </Dialog>

    <!-- ¡Badge desbloqueado! / ¡Subiste de nivel! -->
    <Dialog :visible="Boolean(celebracion)" modal dismissable-mask :draggable="false" :closable="false" header=" " class="celebracion" @update:visible="celebracion = null">
      <div v-if="celebracion" class="pila text-center">
        <div v-for="b in celebracion.badges" :key="b.codigo" class="celebra-escena" :style="{ '--c': b.color ?? '#2ee57e' }">
          <span class="rayos" aria-hidden="true" />
          <span class="celebra-emoji animate-in zoom-in-0 spin-in-12 duration-700" aria-hidden="true">{{ b.emoji ?? '🏅' }}</span>
          <span class="sobretitulo">¡Badge desbloqueado!</span>
          <h2>{{ b.nombre }}</h2>
        </div>
        <div v-if="celebracion.nivel" class="celebra-escena" :style="{ '--c': celebracion.nivel.color ?? '#2ee57e' }">
          <span class="rayos" aria-hidden="true" />
          <span class="celebra-emoji animate-in zoom-in-0 duration-700 delay-200" aria-hidden="true">{{ celebracion.nivel.emoji ?? '⭐' }}</span>
          <span class="sobretitulo">¡Subiste de nivel!</span>
          <h2>Nivel {{ celebracion.nivel.nombre }}</h2>
        </div>
        <button type="button" class="boton boton-energia" @click="celebracion = null">¡Genial!</button>
      </div>
    </Dialog>
  </div>
</template>
