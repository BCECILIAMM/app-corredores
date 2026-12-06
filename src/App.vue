<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import Dialog from 'primevue/dialog';
import InputText from 'primevue/inputtext';
import Pregunta from './Pregunta.vue';
import Evaluacion from './Evaluacion.vue';
import RetoMensual from './RetoMensual.vue';
import TarjetaReto from './TarjetaReto.vue';
import { resumenRetoDemo } from './retoDemo.js';
import { pedir } from './api.js';
import { actividades, datosDemo, duracion, objetivoBloque, fechaCorta, fechaLarga, niveles, mayuscula } from './datos.js';

const claveSesion = 'entrena-activida-sesion';
const claveTema = 'entrena-activida-tema';
const temaDelSistema = matchMedia('(prefers-color-scheme: dark)');
const colorBarra = (oscuro) => oscuro ? '#061730' : '#04275a';
const modoOscuro = ref(document.documentElement.classList.contains('modo-oscuro'));
let temaManual = ['claro', 'oscuro'].includes(localStorage.getItem(claveTema));
const token = ref(localStorage.getItem(claveSesion) || '');
const invitacion = ref(new URLSearchParams(location.hash.slice(1)).get('activar') || '');
const demo = ref(new URLSearchParams(location.search).get('demo') === '1' && !invitacion.value);
const correo = ref('');
const clave = ref('');
const datos = ref(null);
const error = ref('');
const aviso = ref('');
const cargando = ref(false);
const enviando = ref(false);
const pestaña = ref('hoy');
const seleccionId = ref(null);
const indiceVideo = ref(0);
const cuestionario = ref(null);
const mostrarCuestionario = ref(false);
const respuestas = ref({});
const errorCuestionario = ref('');
const instalacion = ref(null);
const mostrarInstalacion = ref(false);
const mostrarSinCuenta = ref(false);
const mostrarCuenta = ref(false);
const verClave = ref(false);
const festejo = ref(false);
const enReto = ref(false); // «modo reto»: pantalla completa del reto mensual
const esApple = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Entrada escalonada de las tarjetas (tw-animate-css)
const entrada = 'animate-in fade-in slide-in-from-bottom-6 duration-500 fill-mode-backwards';
let relojAviso;
let relojFestejo;
// Los avisos de éxito se quitan solos; los errores se quedan hasta que se cierren.
watch(aviso, (texto) => {
  clearTimeout(relojAviso);
  if (texto) relojAviso = setTimeout(() => { aviso.value = ''; }, 4500);
});

const evaluaciones = computed(() => datos.value?.evaluaciones ?? []);
// «Evaluación» solo aparece cuando la coach ya le mostró al menos una evaluación ATP 360
const navegacion = computed(() => [
  { id: 'hoy', titulo: 'Hoy', icono: 'pi pi-bolt' },
  ...(evaluaciones.value.length ? [{ id: 'evaluacion', titulo: 'Evaluación', icono: 'pi pi-chart-line' }] : []),
  { id: 'cuestionarios', titulo: 'Cuestionarios', icono: 'pi pi-comment' },
  { id: 'retos', titulo: 'Retos', icono: 'pi pi-trophy' },
]);
// Si la coach la oculta mientras la tiene abierta, regresa a «Hoy»
watch(evaluaciones, (lista) => { if (!lista.length && pestaña.value === 'evaluacion') pestaña.value = 'hoy'; });
const enApp = computed(() => demo.value || Boolean(token.value && !invitacion.value));
const primeraRutina = computed(() => {
  const lista = datos.value?.rutinas ?? [];
  return lista.find((r) => r.id === seleccionId.value)
    ?? lista.find((r) => r.fecha === datos.value.hoy)
    ?? lista.find((r) => r.fecha > datos.value.hoy)
    ?? lista.at(-1);
});
const otrasRutinas = computed(() => (datos.value?.rutinas ?? []).filter((r) => r.id !== primeraRutina.value?.id));
const pendientes = computed(() => datos.value?.encuestas.filter((e) => !e.respondida) ?? []);
const retoPrincipal = computed(() => datos.value?.retos.find((reto) => reto.desde <= datos.value.hoy && reto.progreso < reto.meta) ?? datos.value?.retos[0]);
const minutosRutina = computed(() => duracion(primeraRutina.value?.bloques.reduce((total, b) => total + (b.duracion_seg || 0), 0)));
const sesionDeHoy = computed(() => primeraRutina.value?.fecha === datos.value?.hoy);
const descargada = ref(matchMedia('(display-mode: standalone)').matches || Boolean(navigator.standalone));
const video = computed(() => primeraRutina.value?.videos?.[indiceVideo.value]);
watch(() => primeraRutina.value?.id, () => { indiceVideo.value = 0; });
const enlaceVideo = computed(() => {
  if (!video.value) return '';
  const { tipo, url } = video.value;
  if (tipo === 'youtube') return `https://www.youtube.com/watch?v=${url.split('/').at(-1)}`;
  if (tipo === 'drive') return url.replace('/preview', '/view');
  return url;
});

const nombreCorto = computed(() => datos.value?.corredor.nombre.split(' ')[0] ?? '');
const inicial = computed(() => nombreCorto.value.charAt(0).toUpperCase() || 'A');

// Semana de lunes a domingo alrededor de hoy, con las rutinas que caen en cada día.
const semana = computed(() => {
  if (!datos.value) return [];
  const hoy = new Date(`${datos.value.hoy}T12:00:00Z`);
  const lunes = new Date(hoy);
  lunes.setUTCDate(hoy.getUTCDate() - ((hoy.getUTCDay() + 6) % 7));
  return ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((letra, i) => {
    const dia = new Date(lunes);
    dia.setUTCDate(lunes.getUTCDate() + i);
    const fecha = dia.toISOString().slice(0, 10);
    const delDia = datos.value.rutinas.filter((r) => r.fecha === fecha);
    return {
      fecha, letra, numero: dia.getUTCDate(),
      rutina: delDia.find((r) => r.estado !== 'realizado') ?? delDia[0],
      hecha: delDia.length > 0 && delDia.every((r) => r.estado === 'realizado'),
      esHoy: fecha === datos.value.hoy,
    };
  });
});
const zonasRutina = computed(() => [...new Set((primeraRutina.value?.bloques ?? []).map((b) => b.zona).filter(Boolean))].join(' · '));
const porcentaje = (reto) => Math.min(100, Math.round(reto.progreso / reto.meta * 100));
const dia = (fecha) => Number(fecha.slice(8, 10));
const mes = (fecha) => new Intl.DateTimeFormat('es-MX', { timeZone: 'UTC', month: 'short' }).format(new Date(`${fecha}T12:00:00Z`)).replace('.', '');
const iconos = { carrera: 'pi pi-forward', fuerza: 'pi pi-hammer', movilidad: 'pi pi-sync', flexibilidad: 'pi pi-sync', descanso: 'pi pi-moon', otro: 'pi pi-bolt' };

function guardarSesion(valor) {
  token.value = valor;
  if (valor) localStorage.setItem(claveSesion, valor);
  else localStorage.removeItem(claveSesion);
}
function sinSesion(errorApi) {
  if (errorApi.status !== 401) return false;
  guardarSesion('');
  datos.value = null;
  mostrarCuestionario.value = false;
  error.value = errorApi.message;
  return true;
}
async function cargar() {
  if (demo.value) {
    datos.value ??= { ...datosDemo(), reto_mensual: resumenRetoDemo() };
    return;
  }
  if (!token.value || invitacion.value || cargando.value) return;
  cargando.value = true;
  error.value = '';
  try {
    datos.value = await pedir('/inicio', { token: token.value });
  } catch (e) {
    if (!sinSesion(e)) error.value = e.message;
  } finally {
    cargando.value = false;
  }
}
async function entrar() {
  if (enviando.value) return;
  enviando.value = true;
  error.value = '';
  try {
    const activando = Boolean(invitacion.value);
    const sesion = await pedir(activando ? '/activar' : '/entrar', {
      metodo: 'POST',
      datos: { correo: correo.value, clave: clave.value, ...(activando ? { codigo: invitacion.value } : {}) },
    });
    guardarSesion(sesion.token);
    clave.value = '';
    quitarInvitacion();
    ir('hoy');
    await cargar();
  } catch (e) {
    error.value = e.message;
  } finally {
    enviando.value = false;
  }
}
function leerInvitacion() {
  const codigo = new URLSearchParams(location.hash.slice(1)).get('activar');
  if (!codigo) return;
  invitacion.value = codigo;
  demo.value = false;
  error.value = '';
}
function quitarInvitacion() {
  if (!invitacion.value) return;
  invitacion.value = '';
  history.replaceState(null, '', location.pathname + location.search);
}
function entrarDemo() {
  demo.value = true;
  error.value = '';
  datos.value = { ...datosDemo(), reto_mensual: resumenRetoDemo() };
  ir('hoy');
}
async function salir() {
  mostrarCuenta.value = false;
  enReto.value = false;
  if (demo.value) {
    demo.value = false;
    datos.value = null;
    if (token.value) await cargar();
  } else {
    const actual = token.value;
    guardarSesion('');
    datos.value = null;
    try { await pedir('/salir', { token: actual, metodo: 'POST' }); } catch { /* Se cerró la sesión de este dispositivo. */ }
  }
  error.value = '';
  seleccionId.value = null;
  ir('hoy');
}
// «Modo reto»: se agrega una entrada al historial para que el botón «atrás» del celular también salga del reto
function abrirReto() {
  enReto.value = true;
  history.pushState({ reto: true }, '');
  window.scrollTo({ top: 0 });
}
function salirReto() {
  if (history.state?.reto) history.back(); // dispara popstate, que cierra el modo reto
  else enReto.value = false;
  window.scrollTo({ top: 0 });
}
function cerrarRetoPorAtras() {
  enReto.value = false;
  window.scrollTo({ top: 0 });
}
function retoCambio(cambio) {
  if (datos.value?.reto_mensual) datos.value.reto_mensual = { ...datos.value.reto_mensual, ...cambio };
}
function retoSinSesion(errorApi) {
  enReto.value = false;
  sinSesion(errorApi);
}
function ir(destino) {
  pestaña.value = destino;
  aviso.value = '';
  window.scrollTo({ top: 0 });
}
function verRutina(rutina) {
  seleccionId.value = rutina.id;
  aviso.value = '';
  document.getElementById('plan')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function abrirEncuesta(encuesta) {
  cuestionario.value = encuesta;
  respuestas.value = Object.fromEntries(encuesta.preguntas.map((p) => [p.id, p.tipo === 'casillas' ? [] : null]));
  errorCuestionario.value = '';
  mostrarCuestionario.value = true;
}
async function guardarRespuestas() {
  if (enviando.value) return;
  errorCuestionario.value = '';
  const respuestaVacia = (valor) => valor == null || (typeof valor === 'string' && !valor.trim()) || (Array.isArray(valor) && !valor.length);
  const faltante = cuestionario.value.preguntas.find((p) => p.obligatoria && respuestaVacia(respuestas.value[p.id]));
  if (faltante) {
    errorCuestionario.value = `Falta responder: ${faltante.titulo}`;
    return;
  }
  enviando.value = true;
  try {
    if (!demo.value) await pedir(`/encuestas/${cuestionario.value.id}/respuestas`, {
      token: token.value, metodo: 'POST', datos: { valores: respuestas.value },
    });
    cuestionario.value.respondida = true;
    mostrarCuestionario.value = false;
    aviso.value = 'Gracias. Tu cuestionario quedó registrado.';
  } catch (e) {
    if (!sinSesion(e)) errorCuestionario.value = e.message;
  } finally {
    enviando.value = false;
  }
}
async function completar(rutina) {
  if (enviando.value || rutina.estado === 'realizado') return;
  enviando.value = true;
  error.value = '';
  try {
    if (demo.value) {
      for (const reto of datos.value.retos) {
        if (rutina.fecha >= reto.desde && rutina.fecha <= reto.hasta) reto.progreso++;
      }
    } else {
      await pedir(`/rutinas/${rutina.id}/resultado`, { token: token.value, metodo: 'PUT' });
    }
    rutina.estado = 'realizado';
    aviso.value = 'Entrenamiento completado. ¡Bien hecho!';
    festejo.value = true;
    clearTimeout(relojFestejo);
    relojFestejo = setTimeout(() => { festejo.value = false; }, 1800);
    navigator.vibrate?.([30, 50, 60]); // Android; iOS lo ignora
    if (!demo.value) await cargar();
  } catch (e) {
    if (!sinSesion(e)) error.value = e.message;
  } finally {
    enviando.value = false;
  }
}
function aplicarTema(oscuro) {
  modoOscuro.value = oscuro;
  document.documentElement.classList.toggle('modo-oscuro', oscuro);
  document.querySelector('meta[name="theme-color"]').content = colorBarra(oscuro);
}

function alternarTema() {
  temaManual = true;
  aplicarTema(!modoOscuro.value);
  try {
    localStorage.setItem(claveTema, modoOscuro.value ? 'oscuro' : 'claro');
  } catch {
    // El cambio sigue disponible mientras la app esté abierta.
  }
}

function seguirTemaDelSistema(evento) {
  if (!temaManual) aplicarTema(evento.matches);
}

function capturarInstalacion(evento) {
  evento.preventDefault();
  instalacion.value = evento;
}
async function instalar() {
  mostrarCuenta.value = false;
  if (!instalacion.value) {
    mostrarInstalacion.value = true;
    return;
  }
  await instalacion.value.prompt();
  const { outcome } = await instalacion.value.userChoice;
  if (outcome === 'accepted') descargada.value = true;
  instalacion.value = null;
}
onMounted(() => {
  window.addEventListener('beforeinstallprompt', capturarInstalacion);
  window.addEventListener('hashchange', leerInvitacion);
  window.addEventListener('popstate', cerrarRetoPorAtras);
  // Si se recargó estando dentro del reto, el historial conserva esa marca: se limpia
  if (history.state?.reto) history.replaceState(null, '');
  temaDelSistema.addEventListener('change', seguirTemaDelSistema);
  cargar();
});
onUnmounted(() => {
  window.removeEventListener('beforeinstallprompt', capturarInstalacion);
  window.removeEventListener('hashchange', leerInvitacion);
  window.removeEventListener('popstate', cerrarRetoPorAtras);
  temaDelSistema.removeEventListener('change', seguirTemaDelSistema);
});
</script>

<template>
  <div class="app" :class="{ 'con-nav': enApp }">
    <div class="franja-estado" aria-hidden="true" />

    <!-- Acceso -->
    <main v-if="!enApp" class="acceso">
      <section class="acceso-portada">
        <div class="acceso-barra animate-in fade-in slide-in-from-top-4 duration-700">
          <img src="/logo.png" alt="actiVida" width="86" height="58" />
          <button type="button" class="boton-vidrio transition active:scale-90" :aria-label="modoOscuro ? 'Activar modo claro' : 'Activar modo oscuro'" @click="alternarTema">
            <i :class="modoOscuro ? 'pi pi-sun' : 'pi pi-moon'" aria-hidden="true" />
          </button>
        </div>
        <p class="lema animate-in fade-in slide-in-from-left-12 duration-700 delay-150 fill-mode-backwards"><span>#MovimientoQueDaSalud</span>No es sólo correr,<br />se trata de <em>avanzar</em></p>
      </section>

      <form class="acceso-formulario animate-in slide-in-from-bottom-16 fade-in duration-500" @submit.prevent="entrar">
        <h1>{{ invitacion ? 'Activa tu cuenta' : 'Entra a actiVida' }}</h1>
        <p class="tenue">{{ invitacion ? 'Elige un correo y una contraseña para volver a entrar.' : 'Tu plan, tus retos y tu progreso en un solo lugar.' }}</p>
        <p v-if="error" class="alerta animate-in zoom-in-95 fade-in" role="alert"><i class="pi pi-exclamation-circle" aria-hidden="true" /> {{ error }}</p>
        <label class="campo" for="correo">
          <span>Correo electrónico</span>
          <InputText id="correo" v-model="correo" type="email" inputmode="email" autocomplete="email" autocapitalize="none" enterkeyhint="next" maxlength="120" required fluid />
        </label>
        <div class="campo">
          <label for="clave">Contraseña</label>
          <div class="campo-clave">
            <InputText id="clave" v-model="clave" :type="verClave ? 'text' : 'password'" :autocomplete="invitacion ? 'new-password' : 'current-password'" autocapitalize="none" enterkeyhint="go" :minlength="invitacion ? 10 : undefined" maxlength="200" required fluid />
            <button type="button" :aria-label="verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'" :aria-pressed="verClave" @click="verClave = !verClave">
              <i :class="verClave ? 'pi pi-eye-slash' : 'pi pi-eye'" aria-hidden="true" />
            </button>
          </div>
          <small v-if="invitacion" class="tenue">Mínimo 10 caracteres.</small>
        </div>
        <button type="submit" class="boton boton-energia mt-1" :disabled="enviando">
          <i v-if="enviando" class="pi pi-spinner animate-spin" aria-hidden="true" />
          {{ invitacion ? 'Activar cuenta' : 'Entrar' }}
          <i v-if="!enviando" class="pi pi-arrow-right" aria-hidden="true" />
        </button>
        <button v-if="invitacion" type="button" class="boton boton-texto" @click="quitarInvitacion">Ya tengo una cuenta</button>
        <template v-else>
          <button type="button" class="boton boton-texto" @click="mostrarSinCuenta = true">¿No tienes cuenta?</button>
          <button type="button" class="boton boton-texto" @click="entrarDemo">Ver demostración</button>
        </template>
        <button v-if="!descargada" type="button" class="boton boton-suave" @click="instalar">
          <i :class="esApple ? 'pi pi-apple' : 'pi pi-download'" aria-hidden="true" /> Instalar en mi celular
        </button>
      </form>
    </main>

    <!-- Modo reto: reemplaza el menú principal; siempre trae una salida -->
    <RetoMensual v-else-if="enReto" :token="token" :demo="demo" @salir="salirReto" @cambio="retoCambio" @sesion-vencida="retoSinSesion" />

    <!-- App -->
    <template v-else>
      <header class="portada" :class="{ 'portada-corta': pestaña !== 'hoy', 'portada-atp': pestaña === 'evaluacion' }">
        <div class="portada-barra">
          <a href="/" class="marca" aria-label="Entrena actiVida, inicio" @click.prevent="ir('hoy')">
            <img src="/logo.png" alt="" width="67" height="45" />
          </a>
          <span v-if="demo" class="insignia-demo">Demo con datos de ejemplo</span>
          <button type="button" class="avatar animate-in zoom-in-50 duration-500 transition active:scale-90" aria-label="Tu cuenta" @click="mostrarCuenta = true">{{ inicial }}</button>
        </div>
        <div :key="pestaña" class="portada-texto animate-in fade-in slide-in-from-left-8 duration-500">
          <template v-if="pestaña === 'hoy'">
            <span class="sobretitulo">{{ datos ? mayuscula(fechaLarga(datos.hoy)) : 'Entrena actiVida' }}</span>
            <h1>¡Hola,<br />{{ nombreCorto || 'de nuevo' }}!</h1>
            <span v-if="datos" class="nivel">{{ datos.corredor.nivel ? `Nivel ${niveles[datos.corredor.nivel].toLowerCase()}` : 'Nivel por asignar' }}</span>
          </template>
          <template v-else-if="pestaña === 'evaluacion'">
            <span class="sobretitulo">ATP 360</span>
            <h1>Tu evaluación</h1>
          </template>
          <template v-else-if="pestaña === 'cuestionarios'">
            <span class="sobretitulo">{{ pendientes.length ? `${pendientes.length} por responder` : 'Estás al día' }}</span>
            <h1>Cuestionarios</h1>
          </template>
          <template v-else>
            <span class="sobretitulo">Un paso a la vez</span>
            <h1>Tus retos</h1>
          </template>
        </div>
      </header>

      <main class="contenido" :key="pestaña">
        <div v-if="!datos && cargando" class="esqueleto" aria-label="Cargando" role="status" />
        <section v-else-if="!datos" class="tarjeta estado-vacio">
          <i class="pi pi-wifi" aria-hidden="true" />
          <p>{{ error || 'No pudimos cargar tu información.' }}</p>
          <button type="button" class="boton boton-energia" @click="cargar">Reintentar</button>
        </section>

        <!-- Hoy -->
        <template v-if="datos && pestaña === 'hoy'">
          <nav class="tarjeta semana" :class="entrada" aria-label="Tu semana">
            <button
              v-for="d in semana" :key="d.fecha" type="button"
              class="transition active:scale-90"
              :class="{ hoy: d.esHoy, elegido: d.rutina && d.rutina.id === primeraRutina?.id, hecha: d.hecha, sesion: d.rutina }"
              :disabled="!d.rutina"
              :aria-label="`${fechaLarga(d.fecha)}${d.rutina ? `: ${d.rutina.titulo}` : ': sin sesión'}${d.hecha ? ', completada' : ''}`"
              @click="verRutina(d.rutina)"
            >
              <span>{{ d.letra }}</span>
              <strong>{{ d.numero }}</strong>
              <i :class="d.hecha ? 'pi pi-check' : 'punto'" aria-hidden="true" />
            </button>
          </nav>

          <section id="plan" class="tarjeta entrenamiento delay-100" :class="entrada">
            <template v-if="primeraRutina">
              <header class="entrenamiento-cabecera">
                <span class="icono-actividad"><i :class="iconos[primeraRutina.actividad] || iconos.otro" aria-hidden="true" /></span>
                <div class="min-w-0">
                  <span class="sobretitulo">{{ sesionDeHoy ? 'Entrenamiento de hoy' : `Sesión del ${fechaCorta(primeraRutina.fecha)}` }}</span>
                  <h2>{{ primeraRutina.titulo }}</h2>
                </div>
              </header>

              <dl class="cifras">
                <div><dt>Tipo</dt><dd>{{ actividades[primeraRutina.actividad] || actividades.otro }}</dd></div>
                <div v-if="minutosRutina"><dt>Duración</dt><dd>{{ minutosRutina }}</dd></div>
                <div v-if="zonasRutina"><dt>Zona</dt><dd>{{ zonasRutina }}</dd></div>
                <div v-else-if="primeraRutina.bloques.length"><dt>Bloques</dt><dd>{{ primeraRutina.bloques.length }}</dd></div>
              </dl>

              <p v-if="primeraRutina.descripcion" class="descripcion">{{ primeraRutina.descripcion }}</p>

              <figure v-if="video" class="video-rutina">
                <video
                  v-if="video.tipo === 'archivo'"
                  :key="`${primeraRutina.id}:${video.url}`"
                  :src="video.url"
                  :aria-label="video.titulo"
                  controls
                  playsinline
                  preload="metadata"
                  class="reproductor"
                />
                <iframe
                  v-else
                  :key="`${primeraRutina.id}:${video.url}`"
                  :src="video.url"
                  :title="video.titulo"
                  loading="lazy"
                  allow="encrypted-media; picture-in-picture; fullscreen"
                  allowfullscreen
                  referrerpolicy="strict-origin-when-cross-origin"
                  class="reproductor"
                />
                <figcaption>
                  <span>{{ video.titulo }}</span>
                  <a :href="enlaceVideo" target="_blank" rel="noopener noreferrer" class="boton-redondo" aria-label="Abrir video en otra pestaña"><i class="pi pi-external-link" aria-hidden="true" /></a>
                </figcaption>
                <div v-if="primeraRutina.videos.length > 1" class="fichas" role="group" aria-label="Videos de la rutina">
                  <button v-for="(recurso, i) in primeraRutina.videos" :key="i" type="button" class="ficha" :aria-pressed="indiceVideo === i" @click="indiceVideo = i">{{ recurso.titulo }}</button>
                </div>
              </figure>

              <template v-if="primeraRutina.bloques.length">
                <h3>Tu recorrido</h3>
                <ol class="recorrido">
                  <li v-for="(bloque, i) in primeraRutina.bloques" :key="bloque.id ?? i" class="animate-in fade-in slide-in-from-right-8 duration-500 fill-mode-backwards" :style="{ animationDelay: `${250 + i * 90}ms` }">
                    <span class="paso">{{ i + 1 }}</span>
                    <div>
                      <strong>{{ bloque.nombre }}</strong>
                      <small v-if="objetivoBloque(bloque)">{{ objetivoBloque(bloque) }}</small>
                      <p v-if="bloque.notas">{{ bloque.notas }}</p>
                    </div>
                  </li>
                </ol>
              </template>

              <p v-if="primeraRutina.estado === 'realizado'" class="completado animate-in zoom-in-75 fade-in duration-500"><i class="pi pi-check-circle" aria-hidden="true" /> ¡Entrenamiento completado!</p>
              <button v-else-if="primeraRutina.fecha <= datos.hoy" type="button" class="boton boton-energia" :disabled="enviando" @click="completar(primeraRutina)">
                <i :class="enviando ? 'pi pi-spinner animate-spin' : 'pi pi-check'" aria-hidden="true" /> Marcar como realizado
              </button>
            </template>
            <div v-else class="estado-vacio">
              <i class="pi pi-calendar" aria-hidden="true" />
              <p>{{ datos.corredor.nivel ? 'Todavía no tienes rutinas publicadas.' : 'Tus rutinas aparecerán cuando tengas un nivel.' }}</p>
            </div>
          </section>

          <TarjetaReto v-if="datos.reto_mensual" :reto="datos.reto_mensual" :class="entrada" @abrir="abrirReto" />

          <button v-if="retoPrincipal" type="button" class="tarjeta reto-destacado delay-150" :class="entrada" @click="ir('retos')">
            <span class="anillo" aria-hidden="true">
              <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" /><circle cx="22" cy="22" r="18" pathLength="100" class="avance" :stroke-dasharray="`${porcentaje(retoPrincipal)} 100`" /></svg>
              <strong>{{ porcentaje(retoPrincipal) }}%</strong>
            </span>
            <span class="crece">
              <span class="sobretitulo">Reto activo</span>
              <strong>{{ retoPrincipal.titulo }}</strong>
              <small>{{ Math.min(retoPrincipal.progreso, retoPrincipal.meta) }} de {{ retoPrincipal.meta }} entrenamientos</small>
            </span>
            <i class="pi pi-angle-right" aria-hidden="true" />
          </button>

          <button v-for="encuesta in pendientes" :key="encuesta.id" type="button" class="tarjeta fila aviso-encuesta delay-200" :class="entrada" @click="abrirEncuesta(encuesta)">
            <span class="icono-fila"><i class="pi pi-comment animate-bounce" aria-hidden="true" /></span>
            <span class="crece">
              <strong>{{ encuesta.titulo }}</strong>
              <small>{{ encuesta.preguntas.length }} {{ encuesta.preguntas.length === 1 ? 'pregunta' : 'preguntas' }} · respóndele a tu coach</small>
            </span>
            <i class="pi pi-angle-right" aria-hidden="true" />
          </button>

          <button v-if="evaluaciones.length" type="button" class="tarjeta-atp delay-300" :class="entrada" @click="ir('evaluacion')">
            <span class="atp-marca">ATP 360</span>
            <template v-if="evaluaciones[0].resultado?.area_mejora">
              <small>Tu principal área de mejora</small>
              <strong>{{ evaluaciones[0].resultado.area_mejora }}</strong>
            </template>
            <strong v-else>Tu evaluación del {{ fechaCorta(evaluaciones[0].fecha) }}</strong>
            <span class="atp-enlace">Ver mi evaluación <i class="pi pi-arrow-right" aria-hidden="true" /></span>
          </button>

          <section v-if="otrasRutinas.length" class="grupo delay-300" :class="entrada">
            <h2>Otras sesiones</h2>
            <button v-for="rutina in otrasRutinas" :key="rutina.id" type="button" class="tarjeta fila" @click="verRutina(rutina)">
              <span class="fecha-cuadro" :class="{ hecha: rutina.estado === 'realizado' }"><strong>{{ dia(rutina.fecha) }}</strong><small>{{ mes(rutina.fecha) }}</small></span>
              <span class="crece"><strong>{{ rutina.titulo }}</strong><small>{{ actividades[rutina.actividad] || actividades.otro }}</small></span>
              <i :class="rutina.estado === 'realizado' ? 'pi pi-check-circle' : 'pi pi-angle-right'" aria-hidden="true" />
            </button>
          </section>
        </template>

        <Evaluacion v-else-if="datos && pestaña === 'evaluacion' && evaluaciones.length" :evaluaciones="evaluaciones" />

        <template v-else-if="datos && pestaña === 'cuestionarios'">
          <section v-if="!datos.encuestas.length" class="tarjeta estado-vacio" :class="entrada">
            <i class="pi pi-comment" aria-hidden="true" />
            <p>Aquí aparecerán los cuestionarios que te envíe la coach.</p>
          </section>
          <article v-for="(encuesta, i) in datos.encuestas" :key="encuesta.id" class="tarjeta" :class="entrada" :style="{ animationDelay: `${i * 90}ms` }">
            <span class="chip" :class="encuesta.respondida ? 'chip-bien' : 'chip-pendiente'">{{ encuesta.respondida ? 'Respondido' : 'Pendiente' }}</span>
            <h2>{{ encuesta.titulo }}</h2>
            <p v-if="encuesta.descripcion" class="descripcion">{{ encuesta.descripcion }}</p>
            <button v-if="!encuesta.respondida" type="button" class="boton boton-energia" @click="abrirEncuesta(encuesta)">Responder <i class="pi pi-arrow-right" aria-hidden="true" /></button>
          </article>
        </template>

        <template v-else-if="datos && pestaña === 'retos'">
          <TarjetaReto v-if="datos.reto_mensual" :reto="datos.reto_mensual" :class="entrada" @abrir="abrirReto" />
          <section v-if="!datos.retos.length && !datos.reto_mensual" class="tarjeta estado-vacio" :class="entrada">
            <i class="pi pi-trophy" aria-hidden="true" />
            <p>Aquí aparecerán los retos que publique el club.</p>
          </section>
          <article v-for="(reto, i) in datos.retos" :key="reto.id" class="tarjeta reto" :class="entrada" :style="{ animationDelay: `${i * 90}ms` }">
            <div class="reto-arriba">
              <span class="anillo anillo-grande" role="img" :aria-label="`${porcentaje(reto)} por ciento`">
                <svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="18" /><circle cx="22" cy="22" r="18" pathLength="100" class="avance" :stroke-dasharray="`${porcentaje(reto)} 100`" /></svg>
                <strong><i v-if="reto.progreso >= reto.meta" class="pi pi-trophy animate-in zoom-in-0 spin-in-45 duration-700" aria-hidden="true" /><template v-else>{{ Math.min(reto.progreso, reto.meta) }}/{{ reto.meta }}</template></strong>
              </span>
              <div>
                <span class="chip" :class="reto.progreso >= reto.meta ? 'chip-bien' : 'chip-pendiente'">{{ reto.progreso >= reto.meta ? 'Cumplido' : reto.desde > datos.hoy ? 'Próximo' : reto.hasta < datos.hoy ? 'Terminado' : 'En curso' }}</span>
                <h2>{{ reto.titulo }}</h2>
                <small class="tenue">{{ fechaCorta(reto.desde) }} a {{ fechaCorta(reto.hasta) }}</small>
              </div>
            </div>
            <p v-if="reto.descripcion" class="descripcion">{{ reto.descripcion }}</p>
            <p class="tenue">{{ Math.min(reto.progreso, reto.meta) }} de {{ reto.meta }} entrenamientos</p>
          </article>
        </template>
      </main>

      <nav class="nav animate-in slide-in-from-bottom-24 duration-500" aria-label="Secciones">
        <button v-for="n in navegacion" :key="n.id" type="button" class="active:scale-90" :class="{ activa: pestaña === n.id }" :aria-current="pestaña === n.id ? 'page' : undefined" @click="ir(n.id)">
          <span class="nav-icono">
            <i :class="[n.icono, { 'animate-in zoom-in-50 duration-300': pestaña === n.id }]" aria-hidden="true" />
            <span v-if="n.id === 'cuestionarios' && pendientes.length" class="globo" :aria-label="`${pendientes.length} pendientes`">
              <span class="absolute inset-0 -z-10 animate-ping rounded-full bg-[#ff4d67]" aria-hidden="true" />
              {{ pendientes.length }}
            </span>
          </span>
          {{ n.titulo }}
        </button>
      </nav>

      <Transition name="subir">
        <div v-if="aviso || (error && datos)" class="toast" :class="{ 'toast-error': !aviso }" :role="aviso ? 'status' : 'alert'">
          <i :class="aviso ? 'pi pi-check-circle' : 'pi pi-exclamation-circle'" aria-hidden="true" />
          <span class="crece">{{ aviso || error }}</span>
          <button type="button" aria-label="Cerrar aviso" @click="aviso ? (aviso = '') : (error = '')"><i class="pi pi-times" aria-hidden="true" /></button>
        </div>
      </Transition>
    </template>

    <div v-if="festejo" class="confeti" aria-hidden="true"><span v-for="i in 28" :key="i" :style="{ '--i': i, animationDelay: `${(i * 137) % 450}ms` }" /></div>

    <Dialog v-model:visible="mostrarCuestionario" modal block-scroll position="bottom" :draggable="false" :header="cuestionario?.titulo" class="hoja" :closable="!enviando" :close-on-escape="!enviando" close-icon="pi pi-times">
      <form v-if="cuestionario" class="pila" @submit.prevent="guardarRespuestas">
        <p v-if="cuestionario.descripcion" class="tenue">{{ cuestionario.descripcion }}</p>
        <Pregunta v-for="pregunta in cuestionario.preguntas" :key="pregunta.id" v-model="respuestas[pregunta.id]" :pregunta="pregunta" />
        <p v-if="errorCuestionario" class="alerta animate-in zoom-in-95 fade-in" role="alert"><i class="pi pi-exclamation-circle" aria-hidden="true" /> {{ errorCuestionario }}</p>
        <button type="submit" class="boton boton-energia" :disabled="enviando">
          <i :class="enviando ? 'pi pi-spinner animate-spin' : 'pi pi-send'" aria-hidden="true" /> Enviar respuestas
        </button>
      </form>
    </Dialog>

    <Dialog v-model:visible="mostrarCuenta" modal block-scroll dismissable-mask position="bottom" :draggable="false" header="Tu cuenta" class="hoja" close-icon="pi pi-times">
      <div class="pila">
        <button type="button" class="opcion-cuenta transition active:scale-[0.97]" @click="alternarTema">
          <i :class="modoOscuro ? 'pi pi-sun' : 'pi pi-moon'" aria-hidden="true" /> {{ modoOscuro ? 'Activar modo claro' : 'Activar modo oscuro' }}
        </button>
        <button v-if="!descargada" type="button" class="opcion-cuenta transition active:scale-[0.97]" @click="instalar">
          <i class="pi pi-download" aria-hidden="true" /> Instalar en mi celular
        </button>
        <button type="button" class="opcion-cuenta salir transition active:scale-[0.97]" @click="salir">
          <i class="pi pi-sign-out" aria-hidden="true" /> {{ demo ? 'Salir de la demo' : 'Cerrar sesión' }}
        </button>
      </div>
    </Dialog>

    <Dialog v-model:visible="mostrarSinCuenta" modal block-scroll dismissable-mask position="bottom" :draggable="false" header="Tu cuenta es con invitación" class="hoja" close-icon="pi pi-times">
      <div class="pila">
        <p class="tenue">Así nos aseguramos de que solo entre la gente de actiVida.</p>
        <ol class="recorrido">
          <li><span class="paso">1</span><div><strong>Pide tu invitación al club</strong><p>Te mandan un enlace solo para ti.</p></div></li>
          <li><span class="paso">2</span><div><strong>Ábrelo en tu celular</strong><p>Vence a los siete días y se usa una sola vez.</p></div></li>
          <li><span class="paso">3</span><div><strong>Crea tu contraseña</strong><p>Escribe tu correo y una contraseña de al menos 10 caracteres. Con ellos entrarás siempre.</p></div></li>
        </ol>
        <button type="button" class="boton boton-energia" @click="mostrarSinCuenta = false">Entendido</button>
      </div>
    </Dialog>

    <Dialog v-model:visible="mostrarInstalacion" modal block-scroll dismissable-mask position="bottom" :draggable="false" :header="esApple ? 'Instalar en iPhone' : 'Instalar en Android'" class="hoja" close-icon="pi pi-times">
      <ol v-if="esApple" class="recorrido">
        <li><span class="paso">1</span><div><strong>Abre esta página en Safari</strong></div></li>
        <li><span class="paso">2</span><div><strong>Toca Compartir <i class="pi pi-upload" aria-hidden="true" /></strong><p>El cuadro con la flecha hacia arriba.</p></div></li>
        <li><span class="paso">3</span><div><strong>Elige «Agregar a inicio»</strong><p>actiVida quedará junto a tus demás apps.</p></div></li>
      </ol>
      <ol v-else class="recorrido">
        <li><span class="paso">1</span><div><strong>Abre esta página en Chrome</strong></div></li>
        <li><span class="paso">2</span><div><strong>Toca el menú <i class="pi pi-ellipsis-v" aria-hidden="true" /></strong><p>Arriba a la derecha.</p></div></li>
        <li><span class="paso">3</span><div><strong>Elige «Instalar app»</strong><p>También puede decir «Agregar a pantalla de inicio».</p></div></li>
      </ol>
    </Dialog>
  </div>
</template>
