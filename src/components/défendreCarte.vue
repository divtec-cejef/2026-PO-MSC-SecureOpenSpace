<template>
  <div class="defendre-carte">
    <h3>Défi Attaque / Défense</h3>

<!--    <p v-if="started" class="debug">-->
<!--      Debug — reçu : "{{ uid }}" | attendu : "{{ attack?.correctUid }}"-->
<!--    </p>-->

    <button v-if="!started" @click="startChallenge">Commencer le défi</button>

    <template v-if="started">
      <div v-if="attack" class="attack-box">
        <p><strong>Attaque :</strong> {{ attack.name }}</p>
        <p><strong>Description :</strong> {{ attack.info }}</p>

        <button class="new-attack-btn" @click="pickNewAttack">Nouvelle attaque</button>
      </div>

      <!-- Résultat du scan -->
      <div v-if="uid && attack" class="result">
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
import { ref, computed, watch } from 'vue'

// L'UID vient du parent (RfidReader.vue), qui est SEUL à se connecter à l'Arduino.
// Ce composant ne se connecte jamais lui-même au port série.
const props = defineProps({
  uid: {
    type: String,
    default: ''
  }
})

// --- Base de données des attaques ---------------------------
// Chaque attaque a un UID correct (celui de la carte de défense associée)
// et un indice qui s'affiche après 2 mauvais scans.
const attacksDatabase = [
  {
    name: 'Fishing',
    info: 'Attaque principalement centrée sur les mails frauduleux.',
    correctUid: '864976f7',
    hint: "Cherche la carte qui parle de mails malveillants."
  },
  {
    name: 'DDoS',
    info: "Envoi massif de requêtes sans interruption pour perturber le trafic.",
    correctUid: '43f1583',
    hint: "Cherche la carte liée à la limitation de requêtes."
  }
]

// --- État du défi ---
const started = ref(false)
const attack = ref(null)
const wrongAttempts = ref(0)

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
}

const isCorrect = computed(() => {
  if (!attack.value || !props.uid) return false
  return props.uid === attack.value.correctUid
})

const correctCardName = computed(() => attack.value?.name || '')

watch(() => props.uid, (newUid) => {
  if (!started.value || !newUid || !attack.value) return

  if (newUid !== attack.value.correctUid) {
    wrongAttempts.value++
  }
})
console.log("Défense de carte est chargé.")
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