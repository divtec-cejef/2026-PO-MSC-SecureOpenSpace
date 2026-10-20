<template>
  <div v-if="card" class="card-info">
    <h3>Informations de la carte</h3>
    <p><strong>Nom :</strong> {{ card.name }}</p>
    <p><strong>Contre l'attaque :</strong> {{ card.counters }}</p>
    <p class="card-info-text"><strong>Détail :</strong> {{ card.info }}</p>
  </div>

  <div v-else-if="uid" class="card-info card-info--unknown">
    <p>Carte non reconnue (ID : {{ uid }})</p>
  </div>

  <p v-if="wrongAttempts > 0" class="wrong-attempts">
    Essais ratés dans le défi : {{ wrongAttempts }}
  </p>
</template>

<script setup>
import { computed, watch } from 'vue'

// Les DEUX JSON sont conservés
import cards from '../JSON/CarteInfo.json'
import infoCodeBarre from '../JSON/infoCodeBarre.json'

const props = defineProps({
  uid: {
    type: String,
    default: ''
  },

  wrongAttempts: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['jouer'])

// --- Base de données des cartes ---------------------------
// On garde les DEUX JSON.
//
// 1. On cherche d'abord dans infoCodeBarre.json
// 2. Si la carte n'existe pas dedans, on cherche dans CarteInfo.json
// 3. Si elle n'existe dans aucun des deux : carte inconnue
const card = computed(() => {
  return infoCodeBarre[props.uid] || cards[props.uid] || null
})

// --- La carte se joue directement après le scan ---------------------------
// Dès qu'un uid arrive (ou est déjà présent au montage), on émet "jouer" avec
// l'uid, que la carte soit reconnue ou non : une carte inconnue scannée pendant
// un défi doit compter comme une mauvaise défense. Plus besoin de bouton.
watch(
    () => props.uid,
    (uid) => {
      if (uid) {
        emit('jouer', uid)
      }
    },
    { immediate: true }
)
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

.wrong-attempts {
  margin-top: 0.8rem;
  font-size: 0.9rem;
  color: #a04040;
  text-align: center;
}
</style>