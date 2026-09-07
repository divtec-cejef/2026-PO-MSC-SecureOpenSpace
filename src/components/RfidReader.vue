<template>
  <div class="rfid-wrapper">
    <h2>Lecteur RFID (Arduino)</h2>

    <button v-if="!connected" @click="connectArduino">Connecter l'Arduino</button>
    <p v-else class="status">✅ Connecté, en attente d'un scan RFID...</p>

    <div v-if="lastUid" class="result">
      <strong>Dernière carte reçue :</strong> {{ cardName }}
    </div>

    <!-- Les composants enfants -->
    <AnalyseCarte :uid="lastUid" />
    <DefendreCarte :uid="lastUid" />

    <div v-if="history.length" class="history">
      <h3>Historique</h3>
      <ul>
        <li v-for="(uid, index) in history" :key="index">ID : {{ uid }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import AnalyseCarte from "./analyseCarte.vue";
import DefendreCarte from "./défendreCarte.vue"
import cards from '../JSON/CarteInfo.json'
const connected = ref(false)
const lastUid = ref('')
const history = ref([])

let port = null
let reader = null
let keepReading = true
// --- Résolution UID -> nom lisible, à partir de CarteInfo.json ---
function resolveName(uid) {
  if (!uid) return ''
  const card = cards[uid]
  if (!card) return `Carte inconnue`
  return card.name ?? card.nom ?? card.label ?? uid
}
const cardName = computed(() => resolveName(lastUid.value))
// --- Connexion à l'Arduino ---
async function connectArduino() {
  try {
    // Doit être déclenché par un clic utilisateur
    port = await navigator.serial.requestPort()
    await port.open({ baudRate: 9600 }) // doit matcher Serial.begin() côté Arduino

    connected.value = true
    readLoop()
  } catch (err) {
    console.error('Connexion échouée :', err)
  }
}

// --- Boucle de lecture continue du port série ---
async function readLoop() {
  const decoder = new TextDecoderStream()
  port.readable.pipeTo(decoder.writable)
  reader = decoder.readable.getReader()

  let buffer = ''

  while (keepReading) {
    const { value, done } = await reader.read()
    if (done) break

    buffer += value
    if (buffer.includes('\n')) {
      // L'UID doit correspondre exactement aux clés de CarteInfo.json
      const uid = buffer.replace(/[\r\n]/g, '')
      if (uid) {
        console.log('UID reçu :', uid)
        lastUid.value = uid
        history.value.unshift(uid)
      }
      buffer = ''
    }
  }
}

// --- Déconnexion propre à la fermeture du composant ---
onBeforeUnmount(async () => {
  keepReading = false
  if (reader) {
    await reader.cancel().catch(() => {})
  }
  if (port) {
    await port.close().catch(() => {})
  }
})
console.log("RFID reader est chargé. (besoin de analyse de Carte et Défense de carte pour bien fonctionner)")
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

.status {
  color: green;
  font-weight: bold;
}

.result {
  margin-top: 1rem;
  padding: 0.8rem;
  background: #eafbea;
  border: 1px solid #b6e6b6;
  border-radius: 6px;
}

.history {
  margin-top: 1rem;
  text-align: left;
}

.history ul {
  list-style: none;
  padding: 0;
}

.history li {
  padding: 0.3rem 0;
  border-bottom: 1px solid #eee;
}
</style>