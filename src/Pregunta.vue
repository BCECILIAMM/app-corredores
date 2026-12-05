<script setup>
import Checkbox from 'primevue/checkbox';
import RadioButton from 'primevue/radiobutton';
import Textarea from 'primevue/textarea';

defineProps({ pregunta: { type: Object, required: true } });
const valor = defineModel();
</script>

<template>
  <fieldset class="pregunta">
    <legend>{{ pregunta.titulo }} <span v-if="pregunta.obligatoria" class="obligatoria">(obligatoria)</span></legend>
    <Textarea v-if="pregunta.tipo === 'texto'" v-model="valor" :aria-label="pregunta.titulo" rows="3" maxlength="2000" auto-resize fluid />
    <div v-else-if="pregunta.tipo === 'escala'" class="escala" role="group" :aria-label="pregunta.titulo">
      <button
        v-for="n in Array.from({ length: pregunta.escala.max - pregunta.escala.min + 1 }, (_, i) => pregunta.escala.min + i)"
        :key="n" type="button" class="transition active:scale-90" :aria-pressed="valor === n" @click="valor = n"
      >{{ n }}</button>
    </div>
    <template v-else>
      <label v-for="(opcion, i) in pregunta.opciones" :key="i" class="opcion" :for="`${pregunta.id}-${i}`">
        <RadioButton v-if="pregunta.tipo === 'opcion'" v-model="valor" :name="pregunta.id" :input-id="`${pregunta.id}-${i}`" :value="opcion" />
        <Checkbox v-else v-model="valor" :name="pregunta.id" :input-id="`${pregunta.id}-${i}`" :value="opcion" />
        {{ opcion }}
      </label>
    </template>
    <small v-if="pregunta.tipo === 'escala' && (pregunta.escala.etiquetaMin || pregunta.escala.etiquetaMax)">
      {{ pregunta.escala.etiquetaMin }} · {{ pregunta.escala.etiquetaMax }}
    </small>
  </fieldset>
</template>
