<script setup>
import Dialogue from "../components/dialogue.vue";
import RfidReader from "../components/rfidReader.vue";
import Timer from "../components/timer.vue";
import Popup from "../components/popUp.vue";
import { ref, computed, provide, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import dialogueJeu from "../JSON/dialogues.json"
import { nouvellePartie, terminerPartie } from "../components/partie.js"
import imgSalleAttente from "../img/Salle_attente.png"
import imgFondGame from "../img/the_open_space.png"

const router = useRouter()
const route = useRoute()

// Scénario choisi (1 ou 2)
const scenario = Number(route.query.scenario) === 2 ? 2 : 1

// Nouvelle partie
nouvellePartie()

// Minuteur
const timerRef = ref(null)

// Fin de partie (temps écoulé OU dernière attaque contrée)
function finDePartie() {
  // Ici tu peux enregistrer le score dans Supabase (avec await) avant la redirection
  terminerPartie()
  router.push('/')
}

// Attaques du JSON, découpées selon le scénario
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
const pret = computed(() => rfidConnecte.value || ignorerRfid.value)

watch(pret, (estPret) => {
  if (estPret) {
    timerRef.value?.demarrer()
  }
})

// Phases du jeu
const phase = ref('dialogue')
const dialoguesFinis = ref(false)

// Popup "bonne défense" (déclarée AU NIVEAU DU SCRIPT, pas dans un computed)
const showReussite = ref(false)
// Infos (JSON) de la carte qui vient de réussir
const carteReussie = ref(null)

// Fond : salle d'attente au début, puis the_open_space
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
    // La carte de l'attaque précédente peut maintenant être mise de côté
    if (carteReussie.value != null){
    showReussite.value = true
    }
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
  // Scénario 1 : 0..3 | Scénario 2 : 4..7
  return scenario === 1
      ? currentSetIndex.value
      : currentSetIndex.value + 4
})

// Verrou anti double-déclenchement
let enCours = false

// Appelé par DefendreCarte quand l'attaque est contrée.
async function onAttackFinished(correctCard) {
  if (enCours || !pret.value || phase.value !== 'scan') return
  enCours = true

  // On garde la carte réussie et on affiche la popup
  carteReussie.value = correctCard

  // Laisse Vue terminer le rendu en cours avant de changer d'état
  // (évite "Cannot read properties of null (reading 'emitsOptions')")
  await nextTick()

  if (currentSetIndex.value < dialogueSets.length - 1) {

    // Passer à l'attaque suivante
    currentSetIndex.value++
    currentDialogue.value = 0
    phase.value = 'dialogue'
    enCours = false
  } else {

    // Toutes les attaques du scénario sont terminées
    dialoguesFinis.value = true

    timerRef.value?.arreter()
    await nextTick()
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

  <!-- Popup "bonne défense" : disparaît toute seule après 10 secondes -->
  <Popup
      v-model="showReussite"
      text-affiche="Vous pouvez mettre de côté la carte : "
      :variable-necessaire="carteReussie?.name"
      :time-before-disapearing="10"
  />
  </v-img>
</template>

<style scoped>
p {
  color: gray;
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


/* Cache the_open_space pour laisser voir la salle d'attente en dessous.
   Le v-img garde toujours the_open_space comme src, donc sa taille ne change pas. */
.fond-cache :deep(.v-img__img) {
  opacity: 0;
  transition: none;
}
</style>