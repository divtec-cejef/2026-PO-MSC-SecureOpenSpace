<script setup>
import Dialogue from "../components/dialogue.vue";
import RfidReader from "../components/rfidReader.vue";
import Timer from "../components/timer.vue";
import { ref, computed, provide, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dialogueJeu from "../JSON/dialogues.json"
import { nouvellePartie, terminerPartie } from "../components/partie.js"

const router = useRouter()
const route = useRoute()

// Récupérer le scénario choisi
const scenario = Number(route.query.scenario) === 2 ? 2 : 1

// Nouvelle partie
nouvellePartie()

// Minuteur
const timerRef = ref(null)

// Fin de partie (temps écoulé OU dernière attaque contrée) : on marque la
// partie comme terminée (le Scoreboard affichera alors le résumé), puis on y va.
function finDePartie() {
  // Ici tu peux enregistrer le score dans Supabase (avec await) avant la redirection
  terminerPartie()
  router.push('/Scoreboard')
}

// Toutes les attaques du JSON
const toutesLesAttaques = Object.keys(dialogueJeu)

// Séparer les attaques selon le scénario
const dialogueSets = scenario === 1
    ? toutesLesAttaques.slice(0, 4)
    : toutesLesAttaques.slice(4, 8)

// Index dans le scénario actuel (0 à 3)
const currentSetIndex = ref(0)

// Dialogues de l'attaque actuelle
const dialogues = computed(() =>
    dialogueJeu[dialogueSets[currentSetIndex.value]] ?? []
)

const currentDialogue = ref(0)

// Connexion RFID
const rfidConnecte = ref(false)
const ignorerRfid = ref(false)

const pret = computed(() =>
    rfidConnecte.value || ignorerRfid.value
)

// Démarrer le minuteur
watch(pret, (estPret) => {
  if (estPret) {
    timerRef.value?.demarrer()
  }
})

// Phases du jeu
const phase = ref('dialogue')
const dialoguesFinis = ref(false)

// Bloquer le scan pendant les dialogues
const scanBloque = computed(() =>
    !pret.value ||
    (!dialoguesFinis.value && phase.value === 'dialogue')
)

// Passer au dialogue suivant
function nextDialogue() {
  if (currentDialogue.value < dialogues.value.length - 1) {
    currentDialogue.value++
  } else {
    phase.value = 'scan'
  }
}

// Index global de l'attaque
const attackIndex = computed(() => {
  if (
      !pret.value ||
      dialoguesFinis.value ||
      phase.value !== 'scan'
  ) {
    return -1
  }

  // Scénario 1 : index 0, 1, 2, 3
  // Scénario 2 : index 4, 5, 6, 7
  return scenario === 1
      ? currentSetIndex.value
      : currentSetIndex.value + 4
})

// Attaque contrée
function onAttackFinished() {
  if (!pret.value || phase.value !== 'scan') return

  if (currentSetIndex.value < dialogueSets.length - 1) {

    // Passer à l'attaque suivante
    currentSetIndex.value++
    currentDialogue.value = 0
    phase.value = 'dialogue'

  } else {

    // Toutes les attaques du scénario sont terminées
    dialoguesFinis.value = true

    timerRef.value?.arreter()
    finDePartie()
  }
}

// Communication avec les composants
provide('attackIndex', attackIndex)
provide('attackFinished', onAttackFinished)
</script>

<template>
  <!-- À 00:00, le Timer envoie "termine" et on va au Scoreboard -->
  <Timer ref="timerRef" @termine="finDePartie" />

  <Dialogue
      v-if="pret && !dialoguesFinis && phase === 'dialogue'"
      :text="dialogues[currentDialogue]"
      @next="nextDialogue"
  />

  <!-- Toujours monté pour garder la connexion Arduino -->
  <RfidReader
      v-show="!pret || (phase === 'scan' && !dialoguesFinis)"
      :blocked="scanBloque"
      @connected="rfidConnecte = true"
      class="rfidReader"
  />
</template>

<style scoped>
p {
  color: gray;
}

.scan-zone {
  text-align: center;
}

.rfidReader {
  margin: 10% auto auto;
}
</style>