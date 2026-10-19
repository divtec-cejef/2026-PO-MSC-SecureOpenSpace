<template>
  <div class="rfid-wrapper">
    <h2>Lecteur RFID (Arduino)</h2>

    <button v-if="!connected" @click="connectArduino">Connecter l'Arduino</button>
    <p v-else class="status">✅ Connecté, en attente d'un scan RFID...</p>

    <div v-if="lastUid" class="result">
      <strong>{{ lastScanSource === 'barcode' ? 'Dernier code scanné' : 'Dernier UID reçu' }} :</strong> {{ lastUid }}
    </div>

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
          @log-defense="entry => defensesLog.push(entry)"
      />
    </div>

    <code-bare-reader @scan="handleBarcodeScan"></code-bare-reader>

    <button class="final-popup-btn" @click="showFinalPopup = true">Pop up final</button>

    <div v-if="history.length" class="history">
      <h3>Historique</h3>
      <ul>
        <li v-for="(uid, index) in history" :key="index">{{ uid }}</li>
      </ul>
    </div>

    <!-- Popup affichée dès que la 3ème erreur est enregistrée, peu importe le
         mode affiché (Info ou Défendre), puisque wrongAttempts vit ici, au
         niveau du parent qui ne se démonte jamais. -->
    <Teleport to="body">
      <div v-if="showFailPopup" class="modal-backdrop" @click.self="dismissFailPopup">
        <div class="fail-popup">
          <button class="fail-popup__close" @click="dismissFailPopup">✕</button>
          <div class="fail-popup__icon">⚠️</div>
          <h3 class="fail-popup__title">Résumé du round</h3>

          <ul class="fail-popup__list">
            <li
                v-for="(entry, index) in lastThreeErrors"
                :key="index"
                class="fail-popup__entry fail-popup__entry--wrong"
            >
              <span class="fail-popup__entry-icon">❌</span>
              <div>
                <strong>{{ entry.cardName }}</strong>
                <span class="fail-popup__entry-attack"> — contre {{ entry.attackName }}</span>
                <p class="fail-popup__entry-info">{{ entry.cardInfo }}</p>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </Teleport>

    <!-- Popup déclenchable à tout moment via le bouton "Pop up final" :
         même format que la popup de fin de round, mais avec TOUTES les
         cartes jouées depuis le début (defensesLog complet). -->
    <Teleport to="body">
      <div v-if="showFinalPopup" class="modal-backdrop" @click.self="showFinalPopup = false">
        <div class="fail-popup">
          <button class="fail-popup__close" @click="showFinalPopup = false">✕</button>
          <div class="fail-popup__icon">🏁</div>
          <h3 class="fail-popup__title">Résumé complet</h3>

          <ul v-if="allWrongDefenses.length" class="fail-popup__list">
            <li
                v-for="(entry, index) in allWrongDefenses"
                :key="index"
                class="fail-popup__entry fail-popup__entry--wrong"
            >
              <span class="fail-popup__entry-icon">❌</span>
              <div>
                <strong>{{ entry.cardName }}</strong>
                <span class="fail-popup__entry-attack"> — contre {{ entry.attackName }}</span>
                <p class="fail-popup__entry-info">{{ entry.cardInfo }}</p>
              </div>
            </li>
          </ul>
          <p v-else class="fail-popup__empty">Aucune erreur pour l'instant.</p>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, nextTick, watch } from 'vue'
import AnalyseCarte from "./analyseCarte.vue";
import DefendreCarte from "./défendreCarte.vue"
import cards from '../JSON/CarteInfo.json'
import CodeBareReader from "./codeBareReader.vue";

// NOUVEAU : événements envoyés à la page parente
//  - 'scan'      : un UID / code a été scanné (Arduino OU code-barres)
//  - 'connected' : l'Arduino est connecté (manuellement ou automatiquement)
const emit = defineEmits(['scan', 'connected'])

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

// Ne garde que les 3 dernières erreurs, pour la popup de fin de round.
const lastThreeErrors = computed(() =>
    defensesLog.value.filter(entry => !entry.correct).slice(-3)
)

// Toutes les erreurs (sans les bonnes défenses), pour la popup finale.
const allWrongDefenses = computed(() =>
    defensesLog.value.filter(entry => !entry.correct)
)

// Popup affichée à la 3ème erreur. Séparée de wrongAttempts pour pouvoir la
// fermer manuellement (✕) sans avoir à modifier le compteur d'essais.
const showFailPopup = ref(false)

watch(wrongAttempts, (val) => {
  if (val === 3) {
    showFailPopup.value = true
  }
})

function dismissFailPopup() {
  showFailPopup.value = false
}

// Popup déclenchable à tout moment via le bouton "Pop up final", indépendante
// de la popup de fin de round (showFailPopup) et de wrongAttempts.
const showFinalPopup = ref(false)

// Détermine quel composant afficher : 'info' ou 'defendre'
const mode = ref('')

let port = null
let reader = null
let keepReading = true

// Appelé au clic sur "Jouer la carte" (événement 'jouer' émis par AnalyseCarte) :
// bascule le mode ET envoie directement l'UID déjà scanné (lastUid) à
// DefendreCarte, comme si c'était un scan qui vient d'arriver. Pas besoin de
// rescanner la carte après avoir cliqué.
async function chooseDefendre() {
  mode.value = 'defendre'
  if (lastUid.value) {
    await nextTick() // attend que DefendreCarte soit bien monté avant d'envoyer le pulse
    scanPulse.value = lastUid.value
    await nextTick()
    scanPulse.value = ''
  }
}

// Source du dernier scan : 'rfid' (Arduino) ou 'barcode' (CodeBareReader).
// Sert juste à adapter le texte affiché ("UID" vs "code").
const lastScanSource = ref('rfid')

// Traite un UID/code scanné, peu importe la source. Affiche direct les infos
// de la carte (mode 'info'), sans besoin de bouton.
function handleNewUid(uid, source = 'rfid') {
  if (!uid) return
  console.log('UID reçu :', uid)
  lastUid.value = uid
  lastScanSource.value = source
  history.value.unshift(uid)
  mode.value = 'info' // chaque nouveau scan repropose Info/Jouer pour CETTE carte

  // Pulse : on met la valeur, puis on la vide au tick suivant.
  // Ça garantit un vrai changement de valeur à chaque scan, même si
  // c'est la même carte que le scan précédent.
  scanPulse.value = uid
  nextTick(() => {
    scanPulse.value = ''
  })

  // NOUVEAU : prévient la page parente qu'un scan vient d'avoir lieu
  emit('scan', uid, source)
}

// "Pulse" qui déclenche l'ouverture directe du modal détail dans AnalyseCarte
// (au lieu de juste montrer les boutons Info/Jouer). Utilisé UNIQUEMENT pour
// les scans via CodeBareReader (code-barres), pas pour l'Arduino.
const openDetailPulse = ref(0)

// Appelé sur un scan venant de CodeBareReader (code-barres) : traite le scan
// normalement, PUIS déclenche l'ouverture directe du détail de la carte.
async function handleBarcodeScan(uid) {
  handleNewUid(uid, 'barcode')
  await nextTick() // attend que AnalyseCarte ait bien reçu le nouvel uid
  openDetailPulse.value++
}

// Ouvre un port déjà choisi (par requestPort OU retrouvé via getPorts) et
// démarre la lecture. Factorisé pour être utilisé par les deux chemins.
async function openAndStart(chosenPort) {
  port = chosenPort
  await port.open({ baudRate: 9600 }) // doit matcher Serial.begin() côté Arduino
  connected.value = true
  emit('connected') // NOUVEAU : prévient la page parente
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
      handleNewUid(uid)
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

.current-attack-banner {
  margin-top: 1rem;
  padding: 0.6rem 0.8rem;
  background: #fdecea;
  border: 1px solid #e6b6b6;
  border-radius: 6px;
  font-size: 0.95rem;
}

.final-popup-btn {
  margin-top: 1rem;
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

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.fail-popup {
  position: relative;
  background: linear-gradient(160deg, #fff5f5, #fdeaea);
  border: 1px solid #f0b8b8;
  border-radius: 16px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25);
  padding: clamp(1.5rem, 6vw, 2.5rem) clamp(1.25rem, 6vw, 2rem);
  width: min(92vw, 420px);
  max-height: 85vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  animation: fail-popup-in 0.25s ease-out;
}

.fail-popup__title {
  margin: 0.6rem 0 1rem;
  font-size: 1.1rem;
  color: #7a3b3b;
}

.fail-popup__list {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.fail-popup__entry {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.6rem 0.7rem;
  border-radius: 8px;
  text-align: left;
  font-size: 0.85rem;
  background: white;
  border: 1px solid #f0d0d0;
}

.fail-popup__entry--correct {
  border-color: #b6e6b6;
  background: #f3fbf3;
}

.fail-popup__entry--wrong {
  border-color: #e6cfb6;
  background: #fdf6ee;
}

.fail-popup__entry-icon {
  flex-shrink: 0;
  font-size: 1rem;
}

.fail-popup__entry-attack {
  font-weight: normal;
  color: #666;
  font-size: 0.8rem;
}

.fail-popup__entry-info {
  margin: 0.2rem 0 0;
  color: #555;
  font-size: 0.8rem;
}

.fail-popup__empty {
  color: #888;
  font-size: 0.9rem;
  margin: 0.5rem 0 0;
}

.fail-popup__close {
  position: absolute;
  top: 0.6rem;
  right: 0.6rem;
  width: 2rem;
  height: 2rem;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.06);
  color: #7a3b3b;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.fail-popup__close:hover {
  background: rgba(0, 0, 0, 0.12);
}

.fail-popup__icon {
  font-size: clamp(2.5rem, 10vw, 3.5rem);
  line-height: 1;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.15));
}

@keyframes fail-popup-in {
  from {
    opacity: 0;
    transform: scale(0.85) translateY(8px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
</style>