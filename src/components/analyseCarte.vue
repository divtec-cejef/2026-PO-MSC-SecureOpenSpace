<template>
  <div v-if="card && !hideMenu" class="card-info">
    <h3>Informations de la carte</h3>
    <p><strong>Nom :</strong> {{ card.name }}</p>
    <p><strong>Contre l'attaque :</strong> {{ card.counters }}</p>
    <p class="card-info-text"><strong>Détail :</strong> {{ card.info }}</p>

    <div class="card-actions">
      <button class="play-btn" @click="$emit('jouer')">
        🎮 Jouer la carte
      </button>

      <button class="detail-btn" @click="showModal = true">
        📄 Détail de la carte
      </button>
    </div>
  </div>

  <div v-else-if="uid && !card && !hideMenu" class="card-info card-info--unknown">
    <p>Carte non reconnue (ID : {{ uid }})</p>
  </div>

  <p v-if="wrongAttempts > 0 && !hideMenu" class="wrong-attempts">
    Essais ratés dans le défi : {{ wrongAttempts }}
  </p>

  <!-- Modal qui s'ouvre par-dessus toute la page. Indépendant du bloc
       ci-dessus, donc fonctionne même quand hideMenu cache le menu. -->
  <Teleport to="body">
    <div
        v-if="showModal && card"
        class="modal-backdrop"
        @click.self="showModal = false"
    >
      <div class="modal-content">
        <button class="modal-close" @click="showModal = false">
          ✕
        </button>

        <h3>{{ card.name }}</h3>

        <p>
          <strong>Contre l'attaque :</strong>
          {{ card.counters }}
        </p>

        <p class="card-info-text">
          {{ card.info }}
        </p>

        <!-- Informations supplémentaires venant de infoCodeBarre.json -->
        <div v-if="card.hint" class="modal-extra">
          <p><strong>Indice :</strong> {{ card.hint }}</p>
        </div>

        <div v-if="card.perduPourquoi" class="modal-extra">
          <p>
            <strong>Pourquoi cette carte ? :</strong>
            {{ card.perduPourquoi }}
          </p>
        </div>

        <div v-if="extraDetail" class="modal-extra">
          <p>
            <strong>Principe :</strong>
            {{ extraDetail.principe }}
          </p>

          <template v-if="extraDetail.protections">
            <p><strong>Comment se protéger :</strong></p>

            <ul>
              <li
                  v-for="(p, i) in extraDetail.protections"
                  :key="i"
              >
                {{ p }}
              </li>
            </ul>
          </template>

          <template v-if="extraDetail.exemples">
            <p><strong>Exemple(s) :</strong></p>

            <ul>
              <li
                  v-for="(ex, i) in extraDetail.exemples"
                  :key="i"
              >
                {{ ex }}
              </li>
            </ul>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, toRef, watch } from 'vue'

// Les DEUX JSON sont conservés
import cards from '../JSON/CarteInfo.json'
import infoCodeBarre from '../JSON/infoCodeBarre.json'

import { detailsCarte } from './detailsCarte.js'

const props = defineProps({
  uid: {
    type: String,
    default: ''
  },

  wrongAttempts: {
    type: Number,
    default: 0
  },

  // Incrémenté par le parent pour un scan venant de CodeBareReader :
  // ouvre directement le modal détail, sans passer par le bouton.
  openDetailPulse: {
    type: Number,
    default: 0
  }
})

defineEmits(['jouer'])

// --- Base de données des cartes ---------------------------
// On garde les DEUX JSON.
//
// 1. On cherche d'abord dans infoCodeBarre.json
// 2. Si la carte n'existe pas dedans, on cherche dans CarteInfo.json
// 3. Si elle n'existe dans aucun des deux : carte inconnue
const card = computed(() => {
  return infoCodeBarre[props.uid] || cards[props.uid] || null
})

const { extraDetail } = detailsCarte(
    card,
    toRef(props, 'uid')
)

// --- Gestion du modal ---
const showModal = ref(false)

// true quand le scan actuel vient de CodeBareReader : cache le menu
// Info/Jouer, seul le modal détail est visible.
const hideMenu = ref(false)

// Ferme le modal et réaffiche le menu par défaut si on scanne une nouvelle carte
watch(() => props.uid, () => {
  showModal.value = false
  hideMenu.value = false
})

// Ouvre directement le modal détail quand un scan code-barres arrive
// (le parent incrémente openDetailPulse pour ce cas précis), et cache le menu.
watch(() => props.openDetailPulse, (val) => {
  if (val > 0) {
    showModal.value = true
    hideMenu.value = true
  }
})
</script>

<style scoped>
.card-info {
  margin-top: 1rem;
  padding: 0.8rem;
  background: #eaf2fb;
  border: 1px solid #b6d0e6;
  border-radius: 6px;
  text-align: left;
  font-family: sans-serif;
}

.card-info h3 {
  margin-top: 0;
}

/* Permet à \n présent dans le JSON de créer
   réellement des retours à la ligne */
.card-info-text {
  white-space: pre-line;
}

.card-actions {
  display: flex;
  gap: 0.6rem;
  margin-top: 0.8rem;
}

.play-btn,
.detail-btn {
  flex: 1;
  padding: 0.5rem 0.8rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.9rem;
  color: white;
}

.play-btn {
  background: #4caf82;
}

.play-btn:hover {
  background: #3d9a6d;
}

.detail-btn {
  background: #4a7fb5;
}

.detail-btn:hover {
  background: #3a6a9a;
}

/* --- Modal --- */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.modal-content {
  position: relative;
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  max-width: 500px;
  width: 100%;
  max-height: 85vh;
  overflow-y: auto;
  text-align: left;
  font-family: sans-serif;
}

.modal-close {
  position: absolute;
  top: 0.6rem;
  right: 0.6rem;
  background: none;
  border: none;
  font-size: 1.2rem;
  cursor: pointer;
  color: #666;
}

.modal-close:hover {
  color: #000;
}

.modal-extra {
  margin-top: 0.8rem;
  padding-top: 0.6rem;
  border-top: 1px dashed #b6d0e6;
}

.modal-extra ul {
  margin: 0.3rem 0 0.6rem 1.2rem;
  padding: 0;
}

.wrong-attempts {
  margin-top: 0.8rem;
  font-size: 0.9rem;
  color: #a04040;
  text-align: center;
}
</style>