<script setup>
import { watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  // Popup affichée ou non (utilisé avec v-model)
  modelValue: {type: Boolean, default: false},
  textAffiche: {type: String, required: true},
  // Nombre de secondes avant que la popup disparaisse toute seule
  timeBeforeDisapearing: {type: Number, required: true},
  // Texte (ou nombre) affiché après le texte principal, si on en donne un
  variableNecessaire: {type: [String, Number], required: false, default: ''},
})

const emit = defineEmits(['update:modelValue'])

let timer = null

function arreterTimer() {
  clearTimeout(timer)
  timer = null
}

function fermer() {
  console.log("popup fermer")
  arreterTimer()
  emit('update:modelValue', false)
}

// À chaque fois que la popup s'affiche, on lance le compte à rebours
// avant qu'elle disparaisse toute seule.
watch(
    () => props.modelValue,
    (visible) => {
      arreterTimer()
      if (visible) {
        timer = setTimeout(fermer, props.timeBeforeDisapearing * 1000)
      }
    },
    {immediate: true}
)

onBeforeUnmount(arreterTimer)
</script>

<template>
  <div v-if="modelValue" class="popup">

    <p>
      {{ textAffiche }}
      <span v-if="variableNecessaire !== '' && variableNecessaire != null"> {{ variableNecessaire }}</span>
    </p>
  </div>
</template>

<style scoped>
.popup {
  position: fixed;
  right: 0;
  bottom: 12rem;
  z-index: 1000;
  max-width: 280px;
  padding: 1rem;
  border: 1px solid #ddd;
  border-radius: 8px 0 0 8px;
  font-family: sans-serif;
  background: green;
}

.popup p {
  margin: 0;
  color: #FFF;
}

/* Apparition : monte légèrement en devenant visible */
@keyframes apparition {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
</style>