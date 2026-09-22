<template>
  <div class="defendre-carte">
    <h3>Défi Attaque / Défense</h3>

    <p v-if="started" class="debug">
      Debug — scanPulse : "{{ scanPulse }}" | pris en compte : "{{ currentScanUid }}" | attendu : "{{ attack?.correctUid }}"
    </p>

    <button v-if="!started" @click="startChallenge">Commencer le défi</button>

    <template v-if="started">
      <div v-if="attack" class="attack-box">
        <p><strong>Attaque :</strong> {{ attack.name }}</p>
        <p><strong>Description :</strong> {{ attack.info }}</p>

        <button class="new-attack-btn" @click="pickNewAttack">Nouvelle attaque</button>
      </div>

      <!-- Résultat du scan (seulement pour un vrai nouveau scan, pas la carte déjà présente avant) -->
      <div v-if="currentScanUid && attack" class="result">
        <p v-if="isCorrect" class="result--success">
          ✅ Bonne défense ! Carte "{{ correctCardName }}" validée.
        </p>
        <p v-else class="result--error">
          ❌ Ça ne semble pas être la bonne défense.
        </p>
      </div>

      <!-- Indice après 2 mauvais scans -->
      <div v-if="wrongAttempts >= 2 && !isCorrect" class="hint">
        💡 Indice : {{ attack.hint }}
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import cards from '../JSON/CarteInfo.json'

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

const emit = defineEmits(['update:wrongAttempts', 'update:attack', 'update:started', 'log-defense'])

// --- Liste des attaques, construite depuis cards.json ---------------------------
// Chaque entrée de cards.json devient une "attaque" possible :
// correctUid = la clé (UID de la carte), name = counters, info + hint repris tels quels.
const attacksDatabase = Object.entries(cards).map(([uid, card]) => ({
  name: card.counters,
  info: card.info,
  hint: card.hint,
  correctUid: uid
}))

// --- État du défi ---
// currentScanUid reste sauvegardé en sessionStorage (interne à ce composant).
// started et attack viennent désormais du parent (v-model), donc ils
// persistent naturellement sans sessionStorage, tant que RfidReader.vue
// reste monté (ce qui est le cas en permanence).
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
    currentScanUid: currentScanUid.value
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

const attack = computed({
  get: () => props.attack,
  set: (val) => emit('update:attack', val)
})

// wrongAttempts vient maintenant du parent (RfidReader.vue) via v-model.
// Lire : props.wrongAttempts | Écrire : wrongAttempts.value = ... déclenche l'emit.
const wrongAttempts = computed({
  get: () => props.wrongAttempts,
  set: (val) => emit('update:wrongAttempts', val)
})

// Dernier uid pris en compte comme "nouvelle lecture" pour l'attaque en cours
const currentScanUid = ref(saved?.currentScanUid ?? '')

function startChallenge() {
  started.value = true
  pickNewAttack() // pickNewAttack() appelle déjà saveState()
}

// Si autoStart est vrai et qu'aucun défi n'est déjà en cours (ex: repris via
// sessionStorage), on lance directement une attaque au montage.
onMounted(() => {
  if (props.autoStart && !started.value) {
    startChallenge()
  }
})

function pickNewAttack() {
  let next = attack.value
  if (attacksDatabase.length > 1) {
    while (next === attack.value) {
      next = attacksDatabase[Math.floor(Math.random() * attacksDatabase.length)]
    }
  } else {
    next = attacksDatabase[0]
  }
  attack.value = next
  wrongAttempts.value = 0
  currentScanUid.value = ''
  saveState()
}

// --- Fonction unique : la bonne carte a-t-elle été lue ? ---
function isCorrectRead() {
  if (!attack.value || !currentScanUid.value) return false
  return currentScanUid.value === attack.value.correctUid
}

const isCorrect = computed(() => isCorrectRead())

const correctCardName = computed(() => attack.value?.name || '')

// scanPulse ne contient une valeur QUE le temps d'un vrai scan (il se vide
// juste après, côté RfidReader.vue). Donc chaque valeur non-vide reçue ici
// est garantie être un nouvel événement de scan, même pour la même carte.
watch(() => props.scanPulse, (newUid) => {
  if (!newUid) return // c'est le moment où ça se vide, on ignore
  if (!started.value || !attack.value) return

  currentScanUid.value = newUid

  const wasCorrect = newUid === attack.value.correctUid
  const scannedCard = cards[newUid] || null

  // Enregistre le descriptif de la défense jouée, pour le feedback de fin de round.
  emit('log-defense', {
    attackName: attack.value.name,
    cardName: scannedCard?.name || 'Carte inconnue',
    cardInfo: scannedCard?.info || '',
    correct: wasCorrect
  })

  if (wasCorrect) {
    // Attaque réussie : on oublie l'état, le prochain défi repartira de zéro.
    forgetState()
  } else {
    wrongAttempts.value++
    saveState()
  }
})
</script>

<style scoped>
.defendre-carte {
  max-width: 500px;
  margin: 1rem auto 0;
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

.new-attack-btn {
  margin-top: 0.5rem;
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
  font-style: italic;
}
</style>