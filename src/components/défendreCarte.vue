<template>
  <div v-if="attack">

<!--    <p class="recapitulatif"> {{recapAttaque}} </p>-->

    <div class="defendre-carte">
      <h3>Attaque en cours : {{ attack.name }}</h3>

      <!--    <p v-if="started" class="debug">  -->
      <!--      Debug — uid : "{{ uid }}" | attackIndex : {{ attackIndex }} | pris en compte : "{{ currentScanUid }}" | attendu : "{{ attack?.correctUid }}"  -->
      <!--    </p>  -->

      <button v-if="!started" @click="startChallenge">Commencer le défi</button>

      <template v-if="started">

        <div v-if="attack" class="attack-box">
          <hr />
          <p>{{ recapAttaque }}</p>
        </div>

        <div class="actionPossible">
          <p>Action possible : </p>
          <ul>
            <li> Poser une carte sur la boîte pour la jouer</li>
            <li> Scanner le code barre au dos avec le pistolet pour voir plus d'informations</li>
          </ul>
        </div>

        <!-- Résultat du scan (s'affiche uniquement lorsqu'une carte est scannée) -->
        <div v-if="currentScanUid && attack" class="result">
          <!-- ajout du message de réussite quand la carte est correcte -->
          <p v-if="!isCorrect" class="result--error">
            ❌ Ça ne semble pas être la bonne défense.
          </p>
        </div>

        <!-- Indice après 2 mauvais scans -->
        <div v-if="attack && wrongAttempts >= 2 && !isCorrect" class="hint">
          💡 Indice : {{ attack.hint }}
        </div>
        <!-- Ouvre la pop up finale à tout moment -->
<!--        <button class="final-popup-btn" @click="showFinalPopup = true">Pop up final</button>-->
      </template>

      <!-- Pop-up de résumé des erreurs (composant dédié) -->
      <PopUpEchec
          :visible="showFailPopup"
          :errors="lastThreeErrors"
          :card-answer="correctCardName"
          @close="dismissFailPopup"
      />
    </div>
  </div>

  <!-- Pop up finale : voir PopupFinal.vue (erreurs regroupées par attaque).
       Placée en dehors du bloc ci-dessus pour rester affichée même si
       l'attaque change ou disparaît pendant qu'elle est ouverte. -->
  <PopUpFinal v-model="showFinalPopup" :entries="defensesLog"/>
</template>

<script setup>
import {ref, computed, watch, onMounted, inject} from 'vue'
import cards from '../JSON/CarteInfo.json'
import PopUpFinal from './popUpFinal.vue'
import PopUpEchec from './popUpEchec.vue'
import {defensesLog} from './partie.js'

const showFailPopup = ref(false)

function dismissFailPopup() {
  showFailPopup.value = false
}

// Appelé à chaque défense jouée (via l'événement 'log-defense' de DefendreCarte).
// Si la bonne carte est scannée, la pop-up d'échec se ferme.
function onLogDefense(entry) {
  defensesLog.value.push(entry)
  if (entry.correct) {
    showFailPopup.value = false
  }
}

const lastThreeErrors = computed(() =>
    defensesLog.value.filter(entry => !entry.correct).slice(-3)
)

// L'UID vient du parent (RfidReader.vue), qui est SEUL à se connecter à l'Arduino.
// Ce composant ne se connecte jamais lui-même au port série.
const props = defineProps({
  uid: {
    type: String,
    default: ''
  },
  scanPulse: {
    type: String,
    default: ''
  },
  wrongAttempts: {
    type: Number,
    default: 0
  },
  // Si true, lance directement un défi au montage du composant (pas besoin
  // de cliquer sur "Commencer le défi").
  autoStart: {
    type: Boolean,
    default: false
  },
  // attack et started viennent maintenant du parent (RfidReader.vue) via
  // v-model, pour que l'attaque en cours reste visible même quand ce
  // composant est démonté (ex: en mode "Info").
  attack: {
    type: Object,
    default: null
  },
  started: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:wrongAttempts', 'update:attack', 'update:started'])

// Scénarios ordonnés correspondant aux étapes du dialogue
const scenarios = [
  {attaque: 'Phishing', uid: '43429fa605b85'},
  {attaque: 'Cheval de troie', uid: '42c29fa605b85'},
  {attaque: 'Ransomware', uid: '4202afa605b85'},
  {attaque: 'DDoS', uid: '43c29fa605b85'},
  {attaque: 'Brut Force', uid: '4129fa605b85'},
  {attaque: 'Man-in-the-Middle', uid: '4182afa605b85'},
  {attaque: 'SQLi', uid: '41129fa605b85'},
  {attaque: 'Vol de données', uid: '4929fa605b85'}
]

const attackIndex = inject('attackIndex', ref(-1))
const attackFinished = inject('attackFinished', (correctCard) => {})

function buildAttack(i) {
  if (i < 0) return null
  const scenario = scenarios[i]
  if (!scenario) {
    console.warn(`Aucun scénario n'existe pour l'attaque n°${i} : ajoute-le dans la liste "scenarios" de DefendreCarte.vue.`)
    return null
  }
  const card = cards[scenario.uid]
  return {
    name: card?.counters || scenario.attaque,
    info: card?.info || '',
    hint: card?.hint || '',
    correctUid: scenario.uid
  }
}

const STORAGE_KEY = 'defendre-carte-state'

function loadSavedState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function saveState() {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
    currentScanUid: currentScanUid.value,
    attackIndex: attackIndex.value
  }))
}

// Oublie l'état sauvegardé (juste currentScanUid ici).
function forgetState() {
  sessionStorage.removeItem(STORAGE_KEY)
}

const saved = loadSavedState()

// started et attack : lus depuis les props (parent), écrits via emit.
const started = computed({
  get: () => props.started,
  set: (val) => emit('update:started', val)
})

const attack = computed(() => buildAttack(attackIndex.value))

// wrongAttempts vient maintenant du parent (RfidReader.vue) via v-model.
// Lire : props.wrongAttempts | Écrire : wrongAttempts.value = ... déclenche l'emit.
const wrongAttempts = computed({
  get: () => props.wrongAttempts,
  set: (val) => emit('update:wrongAttempts', val)
})

// Dernier uid pris en compte comme "nouvelle lecture" pour l'attaque en cours
const currentScanUid = ref(saved?.currentScanUid ?? '')

// --- Pop up finale ---------------------------------------------------------------
// defensesLog (importé de composables/partie.js) enregistre chaque défense jouée :
// { attackName, cardName, correctCardName, cardInfo, correct }
// Il est partagé, donc la page Scoreboard peut le lire à la fin de la partie.

// Pop up déclenchable à tout moment via le bouton "Pop up final".
const showFinalPopup = ref(false)

function startChallenge() {
  started.value = true
}

function resetForScenario() {
  wrongAttempts.value = 0
  currentScanUid.value = ''
  saveState()
}

function judgeScan(scannedUid, wrongBase) {
  if (!scannedUid || !attack.value) return
  currentScanUid.value = scannedUid
  const wasCorrect = scannedUid === attack.value.correctUid
  const scannedCard = cards[scannedUid] || null
  const correctCard = cards[attack.value.correctUid] || null

  const entry = {
    attackName: attack.value.name,
    cardName: scannedCard?.name || 'Carte inconnue',
    correctCardName: correctCard?.name || 'Carte inconnue',
    cardInfo: scannedCard?.info || '',
    correct: wasCorrect
  }

  // Garde la défense dans le log de la pop up finale, et prévient le parent.
  defensesLog.value.push(entry)
  onLogDefense(entry)

  if (wasCorrect) {
    // Attaque réussie : on oublie l'état, le prochain défi repartira de zéro.
    forgetState()
    attackFinished(correctCard)
  } else {
    wrongAttempts.value = wrongBase + 1
    saveState()
  }
}

onMounted(() => {
  let wrongBase = props.wrongAttempts

  if (saved?.attackIndex !== attackIndex.value) {
    resetForScenario()
    wrongBase = 0
  }

  if (props.autoStart && !started.value) {
    startChallenge()
  }

  if (props.autoStart || started.value) {
    judgeScan(props.uid, wrongBase)
  }
})

watch(wrongAttempts, (val) => {
  if (val === 3) {
    showFailPopup.value = true
  }
})

watch(attackIndex, (i, oldI) => {
  if (i !== oldI) {
    resetForScenario()
  }
})

watch(() => props.uid, (newUid) => {
  if (props.autoStart || started.value) {
    judgeScan(newUid, props.wrongAttempts)
  }
})

function isCorrectRead() {
  if (!attack.value || !currentScanUid.value) return false
  return currentScanUid.value === attack.value.correctUid
}

const isCorrect = computed(() => isCorrectRead())

// Nom de la bonne carte (champ "name" du JSON), pas le nom de l'attaque.
const correctCardName = computed(() => cards[attack.value?.correctUid]?.name || '')

const recapAttaque = computed(() => cards[attack.value?.correctUid]?.recap || "Aucun récap n'a été trouvé.")
</script>

<style scoped>
.defendre-carte {
  max-width: 500px;
  margin: 35% auto 0;
  padding: 0.8rem;
  background: #fbeaea;
  border: 1px solid #e6b6b6;
  border-radius: 6px;
  text-align: left;
  font-family: sans-serif;
}

.defendre-carte h3 {
  margin-top: 0;
  text-align: center;
}

.debug {
  font-size: 0.8rem;
  color: gray;
  font-family: monospace;
}

button {
  padding: 0.6rem 1.2rem;
  font-size: 1rem;
  cursor: pointer;
  border-radius: 6px;
  border: 1px solid #ccc;
  background: #f5f5f5;
}

button:hover {
  background: #e0e0e0;
}

.attack-box {
  margin-top: 0.8rem;
  margin-bottom: 0.8rem;
}

.result {
  margin-top: 0.8rem;
  padding: 0.6rem;
  border-radius: 6px;
}

.result--success {
  background: #eafbea;
  border: 1px solid #b6e6b6;
}

.result--error {
  background: #fdf3ea;
  border: 1px solid #e6cfb6;
}

.hint {
  margin-top: 0.8rem;
  padding: 0.6rem;
  background: #eaf2fb;
  border: 1px solid #b6d0e6;
  border-radius: 6px;
}

ul {
  margin: auto;
  padding-left: 1rem;
}
.actionPossible {
  font-style: italic;
  color: #B2B2B2;
}
</style>