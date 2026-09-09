<template>
  <v-text-field
      ref="scanInput"
      v-model="scannedCode"
      label="Scanner un code-barres"
      autofocus
      @keydown.enter="handleScan"
      @blur="refocus"
  />
</template>

<script setup>
//TODO : tester la connectivité entre la douchette et le code
import { ref, nextTick, onMounted } from 'vue'

const scanInput = ref(null)
const scannedCode = ref('')

function handleScan() {
  const code = scannedCode.value.trim()
  if (code.length > 0) {
    console.log('Code-barres scanné :', code)
    // ta logique ici
  }
  scannedCode.value = ''
}

// Garde le focus en permanence sur le champ, même si l'utilisateur clique ailleurs
function refocus() {
  nextTick(() => {
    scanInput.value?.focus()
  })
}

onMounted(() => {
  scanInput.value?.focus()
})
</script>