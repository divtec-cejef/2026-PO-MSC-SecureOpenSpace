<template>

</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
import cards from '../JSON/CarteInfo.json'

const emit = defineEmits(['scan'])

let buffer = ''
let lastKeyTime = 0
const SCAN_SPEED_THRESHOLD = 75 // ms entre chaque touche

function handleGlobalKeydown(e) {
  const now = Date.now()

  if (now - lastKeyTime > SCAN_SPEED_THRESHOLD && buffer.length > 0) {
    buffer = '' // reset si trop de temps passé (probablement pas un scan)
  }
  lastKeyTime = now

  if (e.key === 'Enter') {
    if (buffer.length > 0) {
      handleScan(buffer)
    }
    buffer = ''
    return
  }

  if (e.key.length === 1) {
    buffer += e.key
  }
}

function handleScan(code) {
  console.log('Code-barres scanné :', code)

  const carte = cards[code]

  if (carte) {
    console.log('Carte trouvée :', carte)
  } else {
    console.warn('Aucune carte trouvée pour ce code :', code)
  }

  // Envoie le code au parent (RfidReader.vue), qui affiche directement
  // les infos de la carte (mode 'info'), sans besoin de bouton.
  emit('scan', code)
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})
</script>