<template>
  <div class="rfid-wrapper">

    <button v-if="!connected" @click="connectArduino">Connecter l'Arduino</button>

    <!--    historique mais a 1 seul élement (le plus récent) -->
    <!--    <div v-if="lastUid" class="result">-->
    <!--      <strong>{{ lastScanSource === 'barcode' ? 'Dernier code scanné' : 'Dernier UID reçu' }} :</strong> {{ lastUid }}-->
    <!--    </div>-->

    <!-- Les composants enfants -->
    <div v-if="mode === 'info'">
      <AnalyseCarte
          :uid="lastUid"
          :wrong-attempts="wrongAttempts"
          :open-detail-pulse="openDetailPulse"
          :source="lastScanSource"
          @jouer="chooseDefendre"
      />
    </div>
    <div v-else-if="mode === 'defendre'">
      <DefendreCarte
          :uid="lastUid"
          :scan-pulse="scanPulse"
          :auto-start="true"
          v-model:wrong-attempts="wrongAttempts"
          v-model:attack="attack"
          v-model:started="started"
          @log-defense="onLogDefense"
      />
    </div>

    <code-bare-reader ref="barcodeReader" :blocked="blocked"></code-bare-reader>

<!--    <div v-if="history.length" class="history">-->
<!--      <h3>Historique</h3>-->
<!--      <ul>-->
<!--        <li v-for="uid in (history.length > 10 ? 10 : history.length)">{{ history[uid - 1] }}</li> &lt;!&ndash; le +1 est ajouté car uid commence au chiffre 1 et pas à 0 &ndash;&gt;-->
<!--      </ul>-->
<!--    </div>-->

    <!-- Pop-up de résumé des erreurs (composant dédié) -->
    <PopupEchec
        :visible="showFailPopup"
        :errors="lastThreeErrors"
        @close="dismissFailPopup"
    />
  </div>
</template>

<script setup>
import {ref, computed, onMounted, onBeforeUnmount, nextTick, watch} from 'vue'
import AnalyseCarte from "./analyseCarte.vue"
import DefendreCarte from "./défendreCarte.vue"
import CodeBareReader from "./codeBareReader.vue"
import PopupEchec from "./popupEchec.vue"

// NOUVEAU : événements envoyés à la page parente
//  - 'scan'      : un UID a été scanné (Arduino)
//  - 'connected' : l'Arduino est connecté (manuellement ou automatiquement)
const emit = defineEmits(['scan', 'connected'])

const props = defineProps({
  // true pendant les dialogues (transmis par la page parente)
  blocked: {type: Boolean, default: false},
})

watch(() => props.blocked, (b) => console.log('blocked =', b), { immediate: true })

const barcodeReader = ref(null)

const connected = ref(false)
const lastUid = ref('')
const history = ref([])

// "Pulse" de scan : prend la valeur de l'UID scanné, puis se vide juste après.
// Permet de détecter un VRAI événement de scan à chaque fois, même si la même
// carte est scannée deux fois de suite (contrairement à lastUid qui ne change
// pas de valeur dans ce cas, donc ne redéclenche aucun watch côté Vue).
const scanPulse = ref('')

// Compteur d'essais ratés, géré ICI (au niveau parent) pour qu'il survive
// au démontage/remontage de DefendreCarte quand on bascule Info <-> Défendre.
// Partagé avec DefendreCarte (v-model) et AnalyseCarte (prop simple, lecture seule).
const wrongAttempts = ref(0)

// Attaque en cours + statut du défi, gérés ICI aussi (même raison que
// wrongAttempts), pour que l'attaque reste visible même en mode "Info".
const attack = ref(null)
const started = ref(false)

// Enregistre le descriptif de chaque défense jouée pendant le round :
// { attackName, cardName, cardInfo, correct }
// À réutiliser plus tard pour le feedback de fin de round.
const defensesLog = ref([])

const showFailPopup = ref(false)

watch(wrongAttempts, (val) => {
  if (val === 3) {
    showFailPopup.value = true
  }
})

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

// Mode par défaut fixé sur 'defendre'
const mode = ref('defendre')

let port = null
let reader = null
let keepReading = true

const lastScanSource = ref('rfid')

async function chooseDefendre() {
  mode.value = 'defendre'
  if (lastUid.value) {
    await nextTick() // attend que DefendreCarte soit bien monté avant d'envoyer le pulse
    scanPulse.value = lastUid.value
    await nextTick()
    scanPulse.value = ''
  }
}

function handleNewUid(uid, source = 'rfid') {
  // Pas d'UID, ou dialogue en cours : la carte est ignorée
  if (!uid || props.blocked) return

  barcodeReader.value?.close() // une carte est scannée (bonne ou fausse) : la pop-up se ferme

  lastUid.value = uid
  lastScanSource.value = source
  history.value.unshift(uid)
  scanPulse.value = uid
  nextTick(() => {
    scanPulse.value = ''
  })

  // NOUVEAU : prévient la page parente qu'un scan vient d'avoir lieu
  emit('scan', uid, source)
}

// Utilisé par AnalyseCarte (prop :open-detail-pulse), non modifié
const openDetailPulse = ref(0)

// --- CONNEXION ARDUINO (WEB SERIAL API) ---
async function openAndStart(chosenPort) {
  port = chosenPort

  // Ouvrir le port uniquement s'il est fermé
  if (!port.readable || !port.writable) {
    await port.open({baudRate: 9600})
  }

  connected.value = true
  keepReading = true
  emit('connected')

  readLoop()
}

// Connexion manuelle : nécessite un clic (obligation du navigateur pour
// demander l'autorisation la toute première fois sur un port jamais autorisé).
async function connectArduino() {
  try {
    const chosenPort = await navigator.serial.requestPort()
    await openAndStart(chosenPort)
  } catch (err) {
    console.error('Connexion échouée :', err)
  }
}

// Reconnexion automatique, sans intervention : navigator.serial.getPorts()
// renvoie les ports déjà autorisés lors d'une session précédente (pas besoin
// de clic pour ceux-là). Si un port autorisé existe déjà, on s'y connecte
// directement au chargement de la page.
async function tryAutoConnect() {
  if (!('serial' in navigator)) return

  try {
    const authorizedPorts = await navigator.serial.getPorts()
    if (authorizedPorts.length > 0) {
      await openAndStart(authorizedPorts[0])
    }
  } catch (err) {
    console.error('Reconnexion automatique échouée :', err)
  }
}

onMounted(() => {
  tryAutoConnect()
})

async function readLoop() {
  const decoder = new TextDecoderStream()
  port.readable.pipeTo(decoder.writable) // SANS await : il ne se termine qu'à la fermeture du port
  reader = decoder.readable.getReader()
  let buffer = ''
  while (keepReading) {
    const {value, done} = await reader.read()
    if (done) break
    buffer += value
    if (buffer.includes('\n')) {
      const uid = buffer.replace(/[\r\n]/g, '')
      handleNewUid(uid)
      buffer = ''
    }
  }
}

onBeforeUnmount(async () => {
  keepReading = false
  if (reader) await reader.cancel().catch(() => {
  })
  if (port) await port.close().catch(() => {
  })
})
</script>

<style scoped>
.rfid-wrapper {
  max-width: 500px;
  margin: 0 auto;
  text-align: center;
  font-family: sans-serif;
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

.result {
  margin-top: 1rem;
  padding: 0.8rem;
  background: #eafbea;
  border: 1px solid #b6e6b6;
  border-radius: 6px;
}

.history {
  margin-top: 8rem;
  text-align: left;
  border: gray solid 1px;
  background: #e3e3e3;
  border-radius: 6px;
}

.history h3 {
  margin: 1rem;
}

.history ul {
  list-style: none;
  padding: 0;
}

.history li {
  margin: auto 1rem;
  padding: 0.3rem 0;
  border-bottom: 1px solid #eee;
}
</style>