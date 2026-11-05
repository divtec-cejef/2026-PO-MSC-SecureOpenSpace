<template>
  <!-- Pop up finale : liste les cartes fausses jouées depuis le début,
       regroupées par attaque, sans doublon. Téléportée dans body pour passer
       par-dessus toute la page. -->
  <Teleport to="body">
    <div
        v-if="modelValue"
        class="modal-backdrop"
        :class="{ 'modal-backdrop--locked': verrouille }"
        @click.self="fermer"
    >
      <div class="fail-popup">
        <button
            class="fail-popup__close"
            :disabled="verrouille"
            @click="fermer"
        >
          ✕
        </button>

        <div class="fail-popup__icon">🏁</div>
        <h3 class="fail-popup__title">Résumé complet</h3>

        <!-- Pendant le verrou, on ne peut pas fermer la fenêtre -->
        <p v-if="verrouille" class="fail-popup__verrou">
          Tu pourras fermer cette fenêtre dans {{ restant }} s
        </p>

        <template v-if="wrongDefensesByAttack.length">
          <!-- Un bloc par attaque, avec le nom de l'attaque en titre -->
          <div
              v-for="group in wrongDefensesByAttack"
              :key="group.attackName"
              class="fail-popup__div"
          >
            <h4 class="fail-popup__stade">
              {{ group.attackName }}
            </h4>

            <h5 class="fail-popup__entry-info">
              Carte attendue : {{ group.correctCardName }}
            </h5>

            <ul class="fail-popup__list">
              <li
                  v-for="entry in group.entries"
                  :key="entry.cardName"
                  class="fail-popup__entry fail-popup__entry--wrong"
              >
                <span class="fail-popup__entry-icon">❌</span>

                <div>
                  <strong>{{ entry.cardName }}</strong>
                  <p class="fail-popup__entry-info">
                    {{ entry.cardInfo }}
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </template>

        <p v-else class="fail-popup__empty">
          Aucune erreur pour l'instant.
        </p>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'

const props = defineProps({
  // Pop up affichée ou non (utilisé avec v-model)
  modelValue: {
    type: Boolean,
    default: false
  },

  // Toutes les défenses jouées :
  // { attackName, cardName, correctCardName, cardInfo, correct }
  entries: {
    type: Array,
    default: () => []
  },

  // Nombre de secondes pendant lesquelles la pop up ne peut pas être fermée
  // après son ouverture (0 = fermable tout de suite)
  lockSeconds: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['update:modelValue'])

// Erreurs regroupées par attaque, sans doublon
// [{ attackName, correctCardName, entries: [...] }, ...]
// Une même mauvaise carte n'apparaît qu'une seule fois par attaque.
const wrongDefensesByAttack = computed(() => {
  const groups = []

  for (const entry of props.entries.filter(e => !e.correct)) {
    let group = groups.find(g => g.attackName === entry.attackName)

    if (!group) {
      group = {
        attackName: entry.attackName,
        correctCardName: entry.correctCardName,
        entries: []
      }

      groups.push(group)
    }

    const dejaPresente = group.entries.some(e => e.cardName === entry.cardName)
    if (!dejaPresente) {
      group.entries.push(entry)
    }
  }

  return groups
})

// --- Verrou de fermeture ---
const restant = ref(0)
let intervalId = null

const verrouille = computed(() => restant.value > 0)

function arreterVerrou() {
  clearInterval(intervalId)
  intervalId = null
}

function demarrerVerrou() {
  arreterVerrou()
  restant.value = props.lockSeconds

  if (restant.value <= 0) return

  intervalId = setInterval(() => {
    restant.value--

    if (restant.value <= 0) {
      arreterVerrou()
    }
  }, 1000)
}

// Le verrou démarre à chaque ouverture de la pop up,
// même si elle est déjà ouverte au moment où le composant est créé.
watch(
    () => props.modelValue,
    (visible) => {
      if (visible) {
        demarrerVerrou()
      } else {
        arreterVerrou()
        restant.value = 0
      }
    },
    { immediate: true }
)

onBeforeUnmount(arreterVerrou)

function fermer() {
  if (verrouille.value) return // impossible de fermer pendant le verrou

  emit('update:modelValue', false)
}
</script>

<style scoped>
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

/* Curseur interdit uniquement pendant le verrouillage */
.modal-backdrop--locked,
.modal-backdrop--locked:hover {
  cursor: not-allowed;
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
  font-family: sans-serif;
  animation: fail-popup-in 0.25s ease-out;
}

.fail-popup__title {
  margin: 0.6rem 0 1rem;
  font-size: 1.1rem;
  color: #7a3b3b;
}

.fail-popup__verrou {
  margin: 0 0 1rem;
  font-size: 0.85rem;
  color: #7a3b3b;
  font-style: italic;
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

.fail-popup__entry--wrong {
  border-color: #e6cfb6;
  background: #fdf6ee;
}

.fail-popup__entry-icon {
  flex-shrink: 0;
  font-size: 1rem;
}

.fail-popup__entry-info {
  margin: 0.2rem 0 0;
  color: #555;
  font-size: 0.8rem;
  text-align: left;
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

.fail-popup__close:hover:not(:disabled) {
  background: rgba(0, 0, 0, 0.12);
}

.fail-popup__close:disabled {
  opacity: 0.35;
  cursor: not-allowed;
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

.fail-popup__div {
  width: 100%;
  margin-bottom: 1rem;
}

.fail-popup__stade {
  margin: 0 0 0.5rem;
  font-size: 0.95rem;
  color: #7a3b3b;
  text-align: left;
}
</style>