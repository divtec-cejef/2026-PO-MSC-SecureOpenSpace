<script setup>
import Dialogue from "../components/dialogue.vue";
import { ref, computed } from 'vue'
import dialogueJeu from "../JSON/dialogueJeu.json"

// Liste des clés du JSON à jouer les unes après les autres, récupérée
// automatiquement (dans l'ordre où elles apparaissent dans le fichier).
const dialogueSets = Object.keys(dialogueJeu)
const currentSetIndex = ref(0)

// Le tableau de dialogues actuellement joué, recalculé automatiquement
// quand currentSetIndex change.
const dialogues = computed(() => dialogueJeu[dialogueSets[currentSetIndex.value]])

const currentDialogue = ref(0)

// Passe à true une fois TOUS les sets de dialogues terminés,
// pour afficher la suite (ici : RfidReader).
const dialoguesFinis = ref(false)

function nextDialogue() {
  if (currentDialogue.value < dialogues.value.length - 1) {
    // Encore des dialogues dans le set actuel -> on avance normalement.
    currentDialogue.value++
  } else if (currentSetIndex.value < dialogueSets.length - 1) {
    // Set actuel terminé, mais il en reste un autre -> on bascule dessus.
    currentSetIndex.value++
    currentDialogue.value = 0
  } else {
    // (dialogue.vue détecte que le texte ne change plus). C'est ici qu'on
    // enchaîne sur la suite du jeu.
    dialoguesFinis.value = true
  }
}
</script>

<template>
  <Dialogue v-if="!dialoguesFinis" :text="dialogues[currentDialogue]" @next="nextDialogue" />
</template>

<style scoped>
p {
  color: gray;
}
</style>