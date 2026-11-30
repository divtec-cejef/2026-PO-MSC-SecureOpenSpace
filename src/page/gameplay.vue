<script setup>
import Dialogue from "../components/dialogue.vue";
import RfidReader from "../components/rfidReader.vue";
import Timer from "../components/timer.vue";
import Popup from "../components/popUp.vue";
import {ref, computed, provide, watch, nextTick} from 'vue'
import {useRoute, useRouter} from 'vue-router'
import dialogueJeu from "../JSON/dialogues.json"
import {nouvellePartie, terminerPartie} from "../components/partie.js"
import imgSalleAttente from "../img/imageFond/Salle_attente_TX5.png"
import imgFondGame from "../img/imageFond/the_open_space_TX5.png"
import freddyNeutre from "../img/personnage/freddy_X10.png"
import mariaNeutre from "../img/personnage/Maria_X10.png"
import freddyQuestion from "../img/personnage/Freddy_se_questionneX10.png"
import freddyContent from "../img/personnage/fredy_content_X10.png"
import alexNeutre from "../img/personnage/Alex_petite_bouche_X10.png"
import gaelleNeutre from "../img/personnage/Gaelle_V1.1_X10.png"
import sofianeNeutre from "../img/personnage/Sofiane_X10.png"
import alexMolotov from "../img/personnage/alex_molotov_X10.png"

const router = useRouter()
const route = useRoute()

// Scénario choisi (1 ou 2)
const scenario = Number(route.query.scenario) === 2 ? 2 : 1

// Nouvelle partie
nouvellePartie()

// Minuteur
const timerRef = ref(null)

// Fin de partie (temps écoulé OU dialogues de fin terminés)
function finDePartie() {
  terminerPartie()
  router.push('/')
}

// Attaques du JSON (on exclut explicitement le texte de fin)
const toutesLesAttaques = Object.keys(dialogueJeu).filter(
    (cle) => cle !== 'texteFinPartie'
)

// Séparer les attaques selon le scénario
const dialogueSets = scenario === 1 ? toutesLesAttaques.slice(0, 4) : toutesLesAttaques.slice(4, 8)

// Index dans le scénario actuel (0 à 3)
const currentSetIndex = ref(0)

// Phases du jeu : 'dialogue' | 'scan' | 'fin'
// (déclarée avant `dialogues`, car utilisée dedans)
const phase = ref('dialogue')
const dialoguesFinis = ref(false)

// Dialogues affichés : ceux de l'attaque en cours, ou ceux de fin de partie
const dialogues = computed(() =>
    phase.value === 'fin'
        ? (dialogueJeu.texteFinPartie ?? [])
        : (dialogueJeu[dialogueSets[currentSetIndex.value]] ?? [])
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

// Popup "bonne défense"
const showReussite = ref(false)
// Infos (JSON) de la carte qui vient de réussir
const carteReussie = ref(null)

// Fond : salle d'attente au début, puis the_open_space
const afficherSalleAttente = computed(() =>
    currentSetIndex.value === 0 &&
    phase.value === 'dialogue' &&
    currentDialogue.value < 2
)

// La salle d'attente est posée en fond du v-img (sous l'image the_open_space),
// uniquement quand elle doit être visible
const styleFondSalleAttente = computed(() =>
    afficherSalleAttente.value
        ? {
          backgroundImage: `url(${imgSalleAttente})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }
        : {}
)

//affiche freddy quand une attaque se déroule
const imageFreddy = computed(() => {

      // if (phase.value === 'dialogue') {
      //   switch (currentSetIndex.value) {
      //     case 0:
      //       return freddyNeutre
      //     case 1:
      //       // if (scenario.value > 1) {}
      //     default:
      //       if (currentDialogue.value === 0) {
      //         return freddyContent
      //       } else
      //         return freddyNeutre
      //   }
      // } else if (currentSetIndex.value === 4){
      //   // return freddyContent
      // }
      if (phase.value !== 'dialogue') {
        if (phase.value === 'fin')
          return freddyContent
        else
          return freddyQuestion
      }}
)

// calcul le perso à afficher pendant le dialogue
const imagePersoSecondaire = computed(() =>{
  if (phase.value === 'dialogue') {
    switch (currentSetIndex.value) {
      case 0: return sofianeNeutre
      case 1: if (currentDialogue.value === 0){
        return sofianeNeutre
      }else {
        return gaelleNeutre
      }
      case 2:
        if  (currentDialogue.value !== 0 && scenario === 2)
          return mariaNeutre
        return gaelleNeutre
      case 3: if (currentDialogue.value === 0) {
        if (scenario === 2)
        return mariaNeutre
        else
          return gaelleNeutre
      }else {
        if (currentDialogue.value < 3)
          return alexNeutre
        return alexMolotov
      }
    }
  }
})

// Bloquer le scan pendant les dialogues
const scanBloque = computed(() =>
    !pret.value || phase.value !== 'scan'
)

// Passer au dialogue suivant
function nextDialogue() {
  if (currentDialogue.value < dialogues.value.length - 1) {
    currentDialogue.value++
  } else if (phase.value === 'fin') {
    // Dernier texte de fin affiché : on quitte la partie
    dialoguesFinis.value = true
    finDePartie()
  } else {
    phase.value = 'scan'
    // La carte de l'attaque précédente peut maintenant être mise de côté
    if (carteReussie.value != null) {
      showReussite.value = true
    }
  }
}

// Index global de l'attaque (-1 = aucune attaque active)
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

  // On garde la carte réussie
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
    // Dernière attaque contrée : on arrête le timer
    // et on joue les dialogues de fin
    timerRef.value?.arreter()
    currentDialogue.value = 0
    phase.value = 'fin'
    showReussite.value = true // popup pour la dernière carte
    // `enCours` reste à true volontairement (évite un double déclenchement)
  }
}

// Communication avec les composants
provide('attackIndex', attackIndex)
provide('attackFinished', onAttackFinished)
</script>

<template>
  <v-img
      :src="imageFreddy"
      class="persoPrincip"
      :style="currentDialogue === 'scan' && '.'"
  />
  <v-img
      :src="imagePersoSecondaire"
      class="persoSecondaire"
  />
  <v-img
      :src="imgFondGame"
      :class="{ 'fond-cache': afficherSalleAttente }"
      :style="styleFondSalleAttente"
      height="400"
      cover
  >
    <!-- À 00:00, le Timer envoie "termine" -->
    <Timer ref="timerRef" @termine="finDePartie"/>

    <!-- Dialogues d'attaque (phase 'dialogue') et de fin (phase 'fin') -->
    <Dialogue
        v-if="pret && !dialoguesFinis && (phase === 'dialogue' || phase === 'fin')"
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

.persoPrincip {
  position: absolute;
  left: 6%;
  right: 0;
  bottom: 0;
  margin: 0;
  width: 410px;
  z-index: 10;
}

.persoSecondaire {
  position: absolute;
  left: 75%;
  right: 0;
  bottom: 0;
  margin: 0;
  width: 410px;
  z-index: 10;
}

/* Cache the_open_space pour laisser voir la salle d'attente en dessous.
   Le v-img garde toujours the_open_space comme src, donc sa taille ne change pas. */
.fond-cache :deep(.v-img__img) {
  opacity: 0;
  transition: none;
}
</style>