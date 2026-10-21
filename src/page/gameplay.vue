<script setup>
import Dialogue from "../components/dialogue.vue";
import RfidReader from "../components/RfidReader.vue";
import {ref, computed, provide} from 'vue'
import dialogueJeu from "../JSON/dialogues.json"

// Liste des clés du JSON à jouer les unes après les autres, récupérée
// automatiquement (dans l'ordre où elles apparaissent dans le fichier).
const dialogueSets = Object.keys(dialogueJeu)
const currentSetIndex = ref(0)

// Le tableau de dialogues actuellement joué, recalculé automatiquement
// quand currentSetIndex change.
const dialogues = computed(() => dialogueJeu[dialogueSets[currentSetIndex.value]])
const currentDialogue = ref(0)
const scanBloque = computed(() =>
    !pret.value || (!dialoguesFinis.value && phase.value === 'dialogue')
)

// --- Connexion RFID : obligatoire avant de commencer ---
const rfidConnecte = ref(false)
const ignorerRfid = ref(false) // secours si pas d'Arduino (lecteur code-barres seul)
const pret = computed(() => rfidConnecte.value || ignorerRfid.value)

// 'dialogue' : on lit les dialogues | 'scan' : DefendreCarte attend la bonne carte
const phase = ref('dialogue')

// Passe à true une fois TOUS les sets de dialogues terminés.
const dialoguesFinis = ref(false)

function nextDialogue() {
  if (currentDialogue.value < dialogues.value.length - 1) {
    currentDialogue.value++
  } else {
    // Fin du set : on passe en phase défense (DefendreCarte prend le relais)
    phase.value = 'scan'
  }
}

// --- Lien avec DefendreCarte (qui est dans RfidReader) ---
// Position de l'attaque à défendre = position du set de dialogues en cours,
// ou -1 quand il n'y a rien à défendre.
const attackIndex = computed(() =>
    pret.value && !dialoguesFinis.value && phase.value === 'scan'
        ? currentSetIndex.value
        : -1
)

// Appelé par DefendreCarte quand l'attaque est contrée : on passe au dialogue suivant.
function onAttackFinished() {
  if (!pret.value || phase.value !== 'scan') return

  if (currentSetIndex.value < dialogueSets.length - 1) {
    // Set suivant : Dialogue est remonté, l'animation repart
    currentSetIndex.value++
    currentDialogue.value = 0
    phase.value = 'dialogue'
  } else {
    // Plus aucun set : on enchaîne sur la suite du jeu.
    dialoguesFinis.value = true
  }
}

provide('attackIndex', attackIndex)
provide('attackFinished', onAttackFinished)
</script>

<template>
  <!-- Étape 0 : attendre la connexion de l'Arduino -->
<!--  <div v-if="!pret" class="scan-zone">-->
<!--    <button @click="ignorerRfid = true">Continuer sans Arduino</button>-->
<!--  </div>-->

  <!-- Dialogues -->
  <Dialogue
      v-if="pret && !dialoguesFinis && phase === 'dialogue'"
      :text="dialogues[currentDialogue]"
      @next="nextDialogue"
  />

  <!-- Toujours monté (pour garder la connexion Arduino), visible seulement
       pour la connexion et pendant la phase de défense -->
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