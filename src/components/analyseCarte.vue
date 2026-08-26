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

const props = defineProps({
  uid: {
    type: String,
    default: ''
  }
})

// --- Base de données des cartes de défense ---------------------------
// Clé = UID renvoyé par l'Arduino, au format EXACT reçu (ex: "864976f7").
// Ajoute une entrée par carte physique que tu possèdes.
const cardsDatabase = {
  '864976f7': {
    name: 'Prévention contre les mails malveillants',
    counters: 'Fishing',
    info: 'Cette carte permet de contrer l\'attaque Fishing. Cette attaque est principalement centré sur les mails.'
  },
  '43f1583': {
    name: 'Limitation de requêtes',
    counters: 'DDoS',
    info:'Cette carte permet de contrer l\'attaque DDoS. Cette attaque est envoie des requêtes sans intéruption, ce qui peut pérturber le trafic.'
  }
}

const card = computed(() => cardsDatabase[props.uid] || null)
console.log("Analyse de carte est chargé.")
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