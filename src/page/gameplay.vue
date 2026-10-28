<script setup>
import Dialogue from "../components/dialogue.vue";
import RfidReader from "../components/rfidReader.vue";
import Timer from "../components/timer.vue";
import { ref, computed, provide, watch } from 'vue'
import { useRouter } from 'vue-router'
import dialogueJeu from "../JSON/dialogues.json"
import { nouvellePartie, terminerPartie } from "../components/partie.js"

const router = useRouter()

// Nouvelle partie : on repart d'un historique de défenses vide
nouvellePartie()

// --- Minuteur de la partie ---
const timerRef = ref(null)

// Fin de partie (temps écoulé OU dernière attaque contrée) : on marque la
// partie comme terminée (le Scoreboard affichera alors le résumé), puis on y va.
function finDePartie() {
  // Ici tu peux enregistrer le score dans Supabase (avec await) avant la redirection
  terminerPartie()
  router.push('/Scoreboard')
}

// Liste des clés du JSON à jouer les unes après les autres
const dialogueSets = Object.keys(dialogueJeu)
const currentSetIndex = ref(0)

const dialogues = computed(() => dialogueJeu[dialogueSets[currentSetIndex.value]])
const currentDialogue = ref(0)
const scanBloque = computed(() =>
    !pret.value || (!dialoguesFinis.value && phase.value === 'dialogue')
)

// --- Connexion RFID : obligatoire avant de commencer ---
const rfidConnecte = ref(false)
const ignorerRfid = ref(false) // secours si pas d'Arduino
const pret = computed(() => rfidConnecte.value || ignorerRfid.value)

// Le minuteur démarre dès que la partie est prête
watch(pret, (estPret) => {
  if (estPret) timerRef.value?.demarrer()
})

// 'dialogue' : on lit les dialogues | 'scan' : DefendreCarte attend la bonne carte
const phase = ref('dialogue')

// Passe à true une fois TOUS les sets de dialogues terminés
const dialoguesFinis = ref(false)

function nextDialogue() {
  if (currentDialogue.value < dialogues.value.length - 1) {
    currentDialogue.value++
  } else {
    phase.value = 'scan'
  }
}

// Position de l'attaque à défendre, ou -1 quand il n'y a rien à défendre
const attackIndex = computed(() =>
    pret.value && !dialoguesFinis.value && phase.value === 'scan'
        ? currentSetIndex.value
        : -1
)

// Appelé par DefendreCarte quand l'attaque est contrée
function onAttackFinished() {
  if (!pret.value || phase.value !== 'scan') return

  if (currentSetIndex.value < dialogueSets.length - 1) {
    currentSetIndex.value++
    currentDialogue.value = 0
    phase.value = 'dialogue'
  } else {
    dialoguesFinis.value = true
    // Partie gagnée avant la fin du temps : on arrête le minuteur et on va au Scoreboard
    timerRef.value?.arreter()
    finDePartie()
  }
}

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