<template>
  <div class="defendre-carte">
    <h3>Défi Attaque / Défense</h3>

    <button v-if="!started" @click="startChallenge">Commencer le défi</button>

    <template v-if="started">
      <div v-if="attack" class="attack-box">
        <p><strong>Attaque :</strong> {{ attack.name }}</p>
        <p><strong>Description :</strong> {{ attack.info }}</p>

        <button class="new-attack-btn" @click="pickNewAttack">Nouvelle attaque</button>
      </div>

      <!-- Résultat, affiché seulement après avoir cliqué "Jouer la carte" -->
      <div v-if="played" class="result">
        <p v-if="resultCorrect" class="result--success">
          ✅ Bonne défense ! Carte "{{ correctCardName }}" validée.
        </p>
        <p v-else class="result--error">
          ❌ Ça ne semble pas être la bonne défense.
        </p>
      </div>

      <!-- Indice après 2 mauvais scans -->
      <div v-if="wrongAttempts >= 2 && !resultCorrect" class="hint">
        💡 Indice : {{ attack.hint }}
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import cards from '../JSON/CarteInfo.json'

// L'UID vient du parent (RfidReader.vue), qui est SEUL à se connecter à l'Arduino.
// playTrigger est incrémenté par le parent quand l'utilisateur clique
// sur "Jouer la carte" dans analyseCarte.vue.
const props = defineProps({
  uid: {
    type: String,
    default: ''
  },
  playTrigger: {
    type: Number,
    default: 0
  }
})

// --- Liste des attaques, construite depuis cards.json ---------------------------
const attacksDatabase = Object.entries(cards).map(([uid, card]) => ({
  name: card.counters,
  info: card.info,
  hint: card.hint,
  correctUid: uid
}))

// --- État du défi (persisté en sessionStorage) ---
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
    started: started.value,
    attack: attack.value,
    wrongAttempts: wrongAttempts.value
  }))
}

function forgetState() {
  sessionStorage.removeItem(STORAGE_KEY)
}

const saved = loadSavedState()

const started = ref(saved?.started ?? false)
const attack = ref(saved?.attack ?? null)
const wrongAttempts = ref(saved?.wrongAttempts ?? 0)

// Résultat du dernier "Jouer la carte"
const played = ref(false)
const resultCorrect = ref(false)

function startChallenge() {
  started.value = true
  pickNewAttack()
}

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
  played.value = false
  saveState()
}

const correctCardName = computed(() => attack.value?.name || '')

// --- Déclenché uniquement quand on clique "Jouer la carte" ---
watch(() => props.playTrigger, () => {
  if (!started.value || !props.uid || !attack.value) return

  played.value = true

  if (props.uid === attack.value.correctUid) {
    resultCorrect.value = true
    forgetState()
  } else {
    resultCorrect.value = false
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