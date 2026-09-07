<script setup>
import {ref, computed, onUnmounted} from 'vue'

// Durée de départ du minuteur : 5 minutes converties en secondes
const DUREE_INITIALE = 5 * 60 // 5 minutes en secondes

// Nombre de secondes restantes (état réactif)
const tempsRestant = ref(DUREE_INITIALE)
// Indique si le minuteur est actuellement en train de tourner
const enCours = ref(false)
// Référence vers l'intervalle setInterval, pour pouvoir l'arrêter plus tard
let intervalId = null

// Calcule les minutes à afficher (formatées sur 2 chiffres, ex: "05")
const minutes = computed(() =>
    Math.floor(tempsRestant.value / 60).toString().padStart(2, '0')
)
// Calcule les secondes à afficher (formatées sur 2 chiffres, ex: "09")
const secondes = computed(() =>
    (tempsRestant.value % 60).toString().padStart(2, '0')
)

// Démarre le compte à rebours
function demarrer() {
  // Ne fait rien si le minuteur tourne déjà ou s'il est arrivé à zéro
  if (enCours.value || tempsRestant.value <= 0) return

  enCours.value = true
  // Décrémente le temps restant chaque seconde
  intervalId = setInterval(() => {
    if (tempsRestant.value > 0) {
      tempsRestant.value--
    } else {
      // Le temps est écoulé : on arrête proprement le minuteur
      arreter()
    }
  }, 1000)
}

// Arrête le compte à rebours (sans réinitialiser le temps restant)
function arreter() {
  enCours.value = false
  clearInterval(intervalId)
  intervalId = null
}

// Arrête le minuteur et remet le temps restant à sa valeur initiale
function reinitialiser() {
  arreter()
  tempsRestant.value = DUREE_INITIALE
}

// Nettoyage : on s'assure que l'intervalle est bien coupé si le composant
// est détruit pendant que le minuteur tourne (évite les fuites mémoire)
onUnmounted(() => {
  clearInterval(intervalId)
})

// Expose les méthodes pour qu'un composant parent puisse les appeler
// via une référence (ex: ref="timer" puis timer.value.demarrer())
defineExpose({
  demarrer,
  arreter,
  reinitialiser
})
</script>

<template>
  <div class="timer">
    <!-- Affichage minutes:secondes, avec une classe "termine" quand le temps est écoulé -->
    <h1 class="affichage" :class="{ termine: tempsRestant === 0 }">
      {{ minutes }}:{{ secondes }}
    </h1>
  </div>
</template>

<style scoped>
/* Positionne le minuteur en overlay fixe en haut à gauche de l'écran */
.timer {
  position: fixed;
  top: 20px;
  left: 20px;
  z-index: 1000;
}

/* Style du texte du minuteur : grande taille, chiffres alignés, fond semi-transparent */
.affichage {
  font-size: 2.5rem;
  font-variant-numeric: tabular-nums; /* évite que les chiffres "sautent" en largeur */
  color: white;
  margin: 0;
  background-color: rgba(0, 0, 0, 0.6);
  padding: 10px 20px;
  border-radius: 8px;
}

/* Couleur rouge quand le temps est écoulé (temps restant = 0) */
.affichage.termine {
  color: #e74c3c;
}
</style>