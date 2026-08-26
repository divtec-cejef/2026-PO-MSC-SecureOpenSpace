<template>
  <div class="rfid-wrapper">
    <h2>Lecteur RFID (Arduino)</h2>

    <button v-if="!connected" @click="connectArduino">Connecter l'Arduino</button>
    <p v-else class="status">✅ Connecté, en attente d'un scan RFID...</p>

    <div v-if="lastUid" class="result">
      <strong>Dernier UID reçu :</strong> {{ lastUid }}
    </div>

    <!-- Les composants enfants -->
    <div v-if="lastUid && !mode" class="mode-buttons">
      <button @click="mode = 'info'">Info</button>
      <button @click="mode = 'defendre'">Défendre</button>
    </div>

    <div v-if="mode === 'info'">
      <analyseCarte :uid="lastUid" />
    </div>
    <div v-else-if="mode === 'defendre'">
      <DefendreCarte :uid="lastUid" />
    </div>
    <div v-if="history.length" class="history">
      <h3>Historique</h3>
      <ul>
        <li v-for="(uid, index) in history" :key="index">{{ uid }}</li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { ref, onBeforeUnmount } from 'vue'
import AnalyseCarte from "./analyseCarte.vue";
import DefendreCarte from "./défendreCarte.vue"

const connected = ref(false)
const lastUid = ref('')
const history = ref([])

// Détermine quel composant afficher : 'info' ou 'defendre'
// manque le code pour analyser le problème actuel
const mode = ref('')

let port = null
let reader = null
let keepReading = true

// connexion à l'arduino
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
      // Faire en sorte que l'UID corresponde exactement aux clés de la base de cartes.
      const uid = buffer.replace(/[\r\n]/g, '')
      if (uid) {
        console.log('UID reçu :', uid)
        lastUid.value = uid
        history.value.unshift(uid)
        mode.value = '' // réinitialise le choix à CHAQUE scan, même si même UID qu'avant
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

.mode-buttons {
  margin-top: 1rem;
  display: flex;
  gap: 0.5rem;
  justify-content: center;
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