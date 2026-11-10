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
          :scan-pulse="scanPulse"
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
      />
    </div>

    <code-bare-reader ref="barcodeReader" :blocked="blocked"></code-bare-reader>

<!--    <div v-if="history.length" class="history">-->
<!--      <h3>Historique</h3>-->
<!--      <ul>-->
<!--        <li v-for="uid in (history.length > 10 ? 10 : history.length)">{{ history[uid - 1] }}</li> &lt;!&ndash; le +1 est ajouté car uid commence au chiffre 1 et pas à 0 &ndash;&gt;-->
<!--      </ul>-->
<!--    </div>-->
  </div>
</template>

<script setup>
import {ref, onMounted, onBeforeUnmount, nextTick, watch} from 'vue'
import AnalyseCarte from "./analyseCarte.vue"
import DefendreCarte from "./défendreCarte.vue"
import CodeBareReader from "./codeBareReader.vue"

// NOUVEAU : événements envoyés à la page parente
//  - 'scan'      : un UID a été scanné (Arduino)
//  - 'connected' : l'Arduino est connecté (manuellement ou automatiquement)
const emit = defineEmits(['scan', 'connected'])

const props = defineProps({
  // true pendant les dialogues (transmis par la page parente)
  blocked: {type: Boolean, default: false},
})

watch(() => props.blocked, (b) => console.log('blocked =', b), {immediate: true})

const barcodeReader = ref(null)

const connected = ref(false)
const lastUid = ref('')
const history = ref([])

// Prend une nouvelle valeur à CHAQUE scan, même si c'est la même carte
const scanPulse = ref(0)

const wrongAttempts = ref(0)
const attack = ref(null)
const started = ref(false)

// Mode par défaut fixé sur 'defendre'
const mode = ref('defendre')

let port = null
let reader = null
let keepReading = true

const lastScanSource = ref('rfid')
const openDetailPulse = ref(0)

async function chooseDefendre() {
  mode.value = 'defendre'
  if (lastUid.value) {
    await nextTick()
    scanPulse.value++
  }
}

function handleNewUid(rawUid, source = 'rfid') {
  const uid = (rawUid || '').trim().toLowerCase()
  if (!uid || props.blocked) return

  barcodeReader.value?.close()

  lastUid.value = uid
  lastScanSource.value = source
  history.value.unshift(uid)

  scanPulse.value++

  emit('scan', uid, source)
}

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
  port.readable.pipeTo(decoder.writable)
  reader = decoder.readable.getReader()
  let buffer = ''
  while (keepReading) {
    const {value, done} = await reader.read()
    if (done) break
    buffer += value

    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      const uid = line.trim()
      if (uid) {
        console.log('UID reçu Arduino :', uid)
        handleNewUid(uid)
      }
    }
  }
}

onBeforeUnmount(async () => {
  keepReading = false
  if (reader) await reader.cancel().catch(() => {})
  if (port) await port.close().catch(() => {})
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
</style>