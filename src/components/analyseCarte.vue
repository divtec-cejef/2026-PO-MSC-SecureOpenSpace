<template>
  <div v-if="card" class="card-info">
    <h3>Informations de la carte</h3>
    <p><strong>Nom :</strong> {{ card.name }}</p>
    <p><strong>Contre l'attaque :</strong> {{ card.counters }}</p>
    <p><strong>Détail :</strong> {{ card.info }}</p>
  </div>

  <div v-else-if="uid" class="card-info card-info--unknown">
    <p>Carte non reconnue (UID : {{ uid }})</p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import cards from '../JSON/CarteInfo.json'

const props = defineProps({
  uid: {
    type: String,
    default: ''
  }
})

// --- Base de données des cartes de défense ---------------------------
// Vient maintenant de cards.json, partagé avec DefendreCarte.vue.
// Clé = UID renvoyé par l'Arduino, au format EXACT reçu (ex: "864976f7").
const card = computed(() => cards[props.uid] || null)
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

.card-info--unknown {
  background: #fdf3ea;
  border-color: #e6cfb6;
  text-align: center;
}
</style>