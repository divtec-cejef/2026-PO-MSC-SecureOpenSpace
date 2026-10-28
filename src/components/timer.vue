<script setup>
import { ref, computed, onUnmounted } from 'vue'

// Durée de départ du minuteur : 5 minutes converties en secondes
const DUREE_INITIALE = 8 * 60

// Événement envoyé au parent quand le temps est écoulé
const emit = defineEmits(['termine'])

const tempsRestant = ref(DUREE_INITIALE)
const enCours = ref(false)
let intervalId = null

const minutes = computed(() =>
    Math.floor(tempsRestant.value / 60).toString().padStart(2, '0')
)
const secondes = computed(() =>
    (tempsRestant.value % 60).toString().padStart(2, '0')
)

// Démarre le compte à rebours
function demarrer() {
  if (enCours.value || tempsRestant.value <= 0) return

  enCours.value = true
  intervalId = setInterval(() => {
    tempsRestant.value--

    // Dès qu'on atteint 00:00 : on coupe le minuteur et on prévient le parent
    if (tempsRestant.value <= 0) {
      arreter()
      emit('termine')
    }
  }, 1000) // une décrémentation par seconde
}

// Arrête le compte à rebours (sans réinitialiser)
function arreter() {
  enCours.value = false
  clearInterval(intervalId)
  intervalId = null
}

// Arrête et remet à la valeur initiale
function reinitialiser() {
  arreter()
  tempsRestant.value = DUREE_INITIALE
}

// Nettoyage si le composant est détruit pendant que le minuteur tourne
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