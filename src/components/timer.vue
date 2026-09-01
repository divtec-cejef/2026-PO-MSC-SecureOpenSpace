<script setup>
import {ref, computed, onUnmounted} from 'vue'

const DUREE_INITIALE = 5 * 60 // 5 minutes en secondes

const tempsRestant = ref(DUREE_INITIALE)
const enCours = ref(false)
let intervalId = null

const minutes = computed(() =>
    Math.floor(tempsRestant.value / 60).toString().padStart(2, '0')
)
const secondes = computed(() =>
    (tempsRestant.value % 60).toString().padStart(2, '0')
)

function demarrer() {
  if (enCours.value || tempsRestant.value <= 0) return

  enCours.value = true
  intervalId = setInterval(() => {
    if (tempsRestant.value > 0) {
      tempsRestant.value--
    } else {
      arreter()
    }
  }, 1000)
}

function arreter() {
  enCours.value = false
  clearInterval(intervalId)
  intervalId = null
}

function reinitialiser() {
  arreter()
  tempsRestant.value = DUREE_INITIALE
}

onUnmounted(() => {
  clearInterval(intervalId)
})

defineExpose({
  demarrer,
  arreter,
  reinitialiser
})
</script>

<template>
  <div class="timer">
    <h1 class="affichage" :class="{ termine: tempsRestant === 0 }">
      {{ minutes }}:{{ secondes }}
    </h1>
  </div>
</template>

<style scoped>
.timer {
  position: fixed;
  top: 20px;
  left: 20px;
  z-index: 1000;
}

.affichage {
  font-size: 2.5rem;
  font-variant-numeric: tabular-nums;
  color: white;
  margin: 0;
  background-color: rgba(0, 0, 0, 0.6);
  padding: 10px 20px;
  border-radius: 8px;
}

.affichage.termine {
  color: #e74c3c;
}
</style>