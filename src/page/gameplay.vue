<script setup>
import Dialogue from "../components/dialogue.vue";
import RfidReader from "../components/rfidReader.vue";
import Timer from "../components/timer.vue";
import { ref, computed, provide, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dialogueJeu from "../JSON/dialogues.json"
import { nouvellePartie, terminerPartie } from "../components/partie.js"
import imgSalleAttente from "../img/Salle_attente.png"
import imgFondGame from "../img/the_open_space.png"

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

// Image de fond : salle d'attente dès le début (connexion RFID incluse) et
// pendant les 2 premiers textes ("Salut !..." et "Tu arrives pile à temps..."),
// puis the_open_space pour tout le reste de la partie
const afficherSalleAttente = computed(() =>
    currentSetIndex.value === 0 &&
    phase.value === 'dialogue' &&
    currentDialogue.value < 2
)

// la salle d'attente est posée en fond du v-img (sous l'image the_open_space)
// (uniquement quand elle doit être visible, sinon elle transparaîtrait à travers
// l'image de jeu devenue un peu transparente)
const styleFondSalleAttente = computed(() =>
    afficherSalleAttente.value
        ? {
          backgroundImage: `url(${imgSalleAttente})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }
        : {}
)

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
  <v-img
      :src="imgFondGame"
      :class="{ 'fond-cache': afficherSalleAttente }"
      :style="styleFondSalleAttente"
      height="400"
      cover
  >
    <!-- À 00:00, le Timer envoie "termine" et on va au Scoreboard -->
    <Timer ref="timerRef" @termine="finDePartie" />

    <Dialogue
        v-if="pret && !dialoguesFinis && phase === 'dialogue'"
        class="dialogue-bas"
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
  </v-img>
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

/* Zone de texte collée en bas du v-img, toujours au premier plan
   (sans effet sur le Timer et le RfidReader) */
.v-img .dialogue-bas {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 1%;
  margin: 0;
  z-index: 1;
}

/* Image de jeu (the_open_space) un peu transparente :
   1 = opaque, 0 = invisible. Change la valeur pour ajuster. */
.v-img:not(.fond-cache) :deep(.v-img__img) {
  opacity: 0.7;
}

/* Cache the_open_space pour laisser voir la salle d'attente en dessous.
   Le v-img garde toujours the_open_space comme src, donc sa taille ne change pas. */
.fond-cache :deep(.v-img__img) {
  opacity: 0;
  transition: none;
}

body {
  background-image: url('/src/img/the_open_space.png');
  background-repeat: no-repeat;
  background-attachment: fixed;
  background-size: cover;
}
</style>