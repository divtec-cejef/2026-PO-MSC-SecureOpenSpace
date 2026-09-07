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

    <div v-if="lastUid && !mode" class="mode-buttons">
      <button @click="mode = 'info'">Info</button>
      <button @click="chooseDefendre">Défendre</button>
    </div>

    <div v-if="mode === 'info'">
      <analyseCarte :uid="lastUid" />
    </div>
    <div v-else-if="mode === 'defendre'">
      <DefendreCarte :uid="lastUid" :scan-pulse="scanPulse" />
    </div>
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
import { ref, onBeforeUnmount, nextTick } from 'vue'
import AnalyseCarte from "./analyseCarte.vue";
import DefendreCarte from "./défendreCarte.vue"
import cards from '../JSON/CarteInfo.json'
const connected = ref(false)
const lastUid = ref('')
const history = ref([])

// "Pulse" de scan : prend la valeur de l'UID scanné, puis se vide juste après.
// Permet de détecter un VRAI événement de scan à chaque fois, même si la même
// carte est scannée deux fois de suite (contrairement à lastUid qui ne change
// pas de valeur dans ce cas, donc ne redéclenche aucun watch côté Vue).
const scanPulse = ref('')

// Détermine quel composant afficher : 'info' ou 'defendre'
// manque le code pour analyser le problème actuel
const mode = ref('')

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

// Appelé au clic sur "Défendre" : bascule le mode ET envoie directement
// l'UID déjà scanné (lastUid) à DefendreCarte, comme si c'était un scan
// qui vient d'arriver. Pas besoin de rescanner la carte après avoir cliqué.
async function chooseDefendre() {
  mode.value = 'defendre'
  if (lastUid.value) {
    await nextTick() // attend que DefendreCarte soit bien monté avant d'envoyer le pulse
    scanPulse.value = lastUid.value
    await nextTick()
    scanPulse.value = ''
  }
}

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
      // L'UID doit correspondre exactement aux clés de CarteInfo.json
      const uid = buffer.replace(/[\r\n]/g, '')
      if (uid) {
        console.log('UID reçu :', uid)
        lastUid.value = uid
        history.value.unshift(uid)
        mode.value = '' // réinitialise le choix à CHAQUE scan, même si même UID qu'avant

        // Pulse : on met la valeur, puis on la vide au tick suivant.
        // Ça garantit un vrai changement de valeur à chaque scan, même si
        // c'est la même carte que le scan précédent.
        scanPulse.value = uid
        nextTick(() => {
          scanPulse.value = ''
        })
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