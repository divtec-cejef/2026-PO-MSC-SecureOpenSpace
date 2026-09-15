<template>
  <div>
    <!-- ton jeu ici, aucun champ visible nécessaire -->
  </div>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'

let buffer = ''
let lastKeyTime = 0
const SCAN_SPEED_THRESHOLD = 50 // ms entre chaque touche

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
  // ta logique ici
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleGlobalKeydown)
})
</script>