<script setup>
// Tarjeta del reto mensual que la coach activó en el Monitor. Va arriba de «Hoy» y de «Retos».
// Sin inscribirse: invita (lo primero que se lee es la pregunta). Ya inscrito: muestra el avance y deja entrar al «modo reto».
import { computed } from 'vue';
import { fechaCorta, hoyClub } from './datos.js';
import { numeroDeMes, temaDelMes, varsDelTema } from './temasMes.js';

const props = defineProps({ reto: { type: Object, required: true } });
defineEmits(['abrir']);

const plazo = computed(() => {
  if (props.reto.estado === 'proximo') return `Empieza el ${fechaCorta(props.reto.fecha_inicio)}`;
  return props.reto.dias_restantes <= 1 ? 'Último día' : `${props.reto.dias_restantes} días`;
});
const tema = computed(() => temaDelMes(numeroDeMes(props.reto, hoyClub())));
const avance = computed(() => (props.reto.badges_totales ? Math.round(props.reto.badges_completados / props.reto.badges_totales * 100) : 0));
</script>

<template>
  <button type="button" class="tarjeta-reto" :class="{ inscrito: reto.inscrita }" :style="varsDelTema(tema)" @click="$emit('abrir')">
    <span class="reto-marca" aria-hidden="true">{{ tema.emoji }}</span>
    <span class="reto-cabeza">
      <span class="reto-sello" aria-hidden="true">{{ reto.nivel?.emoji ?? tema.emoji }}</span>
      <span class="crece">
        <span class="sobretitulo">{{ reto.inscrita ? 'Estás en el reto' : 'Nuevo reto' }} · {{ tema.etiqueta }}</span>
        <strong>Reto de {{ reto.mes }}</strong>
      </span>
      <span class="reto-plazo"><i class="pi pi-clock" aria-hidden="true" /> {{ plazo }}</span>
    </span>

    <template v-if="!reto.inscrita">
      <span class="reto-pregunta">¿Quieres inscribirte?</span>
      <small>{{ tema.frase }}</small>
    </template>
    <span v-else class="reto-avance">
      <span class="barra" aria-hidden="true"><i :style="{ '--p': avance }" /></span>
      <small>{{ reto.badges_completados }} de {{ reto.badges_totales }} badges<template v-if="reto.nivel"> · Nivel {{ reto.nivel.nombre }}</template></small>
    </span>

    <span class="reto-accion">{{ reto.inscrita ? 'Entrar al reto' : 'Ver el reto' }} <i class="pi pi-arrow-right" aria-hidden="true" /></span>
  </button>
</template>
