<template>
  <Teleport to="body">
    <Transition name="popup">
      <div v-if="visible" class="overlay" @click.self="closePopup">
        <div class="popup" role="dialog" aria-modal="true">
          <button class="fermer" @click="closePopup" aria-label="Fermer">×</button>

          <div v-if="card" class="carte" :key="scannedCode">
            <h2><strong>{{ card.name }}</strong></h2>
            <hr/>
            <h3>Utilisation</h3>
            <p v-if="card.info" class="texte">{{ card.info }}</p>

            <div v-if="extraDetail" class="details">
              <hr/>
<!--              <h3>{{ extraDetail.name }}</h3>-->

<!--              <p>{{ extraDetail.description }}</p>-->
<!--              <hr/>-->
<!--              <h4>Principe</h4>-->
<!--              <p>{{ extraDetail.principe }}</p>-->
<!--              <hr/>-->
              <h4>Protections</h4>
              <ul>
                <li v-for="(p, i) in extraDetail.protections" :key="i">{{ p }}</li>
              </ul>
<!--              <hr/>-->
<!--              <h4>Exemples</h4>-->
              <ul>
                <li v-for="(e, i) in extraDetail.exemples" :key="i">{{ e }}</li>
              </ul>
            </div>
          </div>

          <p v-else class="erreur">Aucune carte trouvée pour le code {{ scannedCode }}</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import {ref, watch, onMounted, onUnmounted} from 'vue'
import cards from '../JSON/CarteInfo.json'
import {detailsCarte} from './detailsCarte.js' // adapte le chemin

const props = defineProps({
  // true tant qu'un dialogue est en cours : les scans sont ignorés
  blocked: {type: Boolean, default: false},
})
const emit = defineEmits(['scan'])

const scannedCode = ref('')
const visible = ref(false)
const {card, extraDetail} = detailsCarte(scannedCode)

function openPopup(code) {
  scannedCode.value = code
  visible.value = true
}

function closePopup() {
  visible.value = false
}

// Si un dialogue démarre alors que la pop-up est ouverte, on la ferme
watch(() => props.blocked, (b) => {
  if (b) closePopup()
})

let buffer = ''
let lastKeyTime = 0
const SCAN_SPEED_THRESHOLD = 75 // ms entre chaque touche

function handleGlobalKeydown(e) {
  if (e.key === 'Escape') {
    closePopup()
    return
  }

  const now = Date.now()
  if (now - lastKeyTime > SCAN_SPEED_THRESHOLD && buffer.length > 0) {
    buffer = '' // trop lent : probablement pas un scan
  }
  lastKeyTime = now

  if (e.key === 'Enter') {
    if (buffer.length > 0) handleScan(buffer)
    buffer = ''
    return
  }

  if (e.key.length === 1) buffer += e.key
}

function handleScan(code) {
  if (props.blocked) return // dialogue en cours : on ignore le scan

  const clean = code.trim()

  // UID de carte saisi au clavier : on ferme (un code-barres n'est PAS une clé du JSON)
  if (cards[clean]) {
    closePopup()
    return
  }

  openPopup(clean) // code-barres : affiche/remplace la pop-up
  emit('scan', clean)
}

onMounted(() => window.addEventListener('keydown', handleGlobalKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleGlobalKeydown))

// Permet au parent de fermer la pop-up (utilisé quand une carte RFID est scannée)
defineExpose({close: closePopup})
</script>

<style scoped>
p {
  font-size: 15px;
}

h2 {
  color: #222222;
  text-align: center;
  font-size: 35px;
  margin-bottom: 30px;
}

h3, h4 {
  margin-bottom: 4px;
  margin-top: 0;
}

.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  padding: 1rem;
}

.popup {
  position: relative;
  background: #fff;
  color: #222;
  width: 100%;
  max-width: 600px;
  max-height: 900vh;
  overflow-y: auto;
  border-radius: 12px;
  padding: 1.5rem 2rem;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.4);
  text-align: left;
}

.fermer {
  position: absolute;
  top: 0.5rem;
  right: 0.75rem;
  background: none;
  border: none;
  font-size: 2rem;
  line-height: 1;
  cursor: pointer;
  color: #555;
}

.texte {
  white-space: pre-line;
}

.details {
  margin-top: 1rem;
}

.erreur {
  color: #c0392b;
}

.popup-enter-active,
.popup-leave-active {
  transition: opacity 0.2s ease;
}

.popup-enter-from,
.popup-leave-to {
  opacity: 0;
}
</style>