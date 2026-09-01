<script setup>
import { ref } from 'vue'

import HelloWorld from './page/index.vue'
import Timer from './components/timer.vue'

const timerRef = ref(null)

function demarrerTimer() {
  console.log('Démarrage du timer')
  timerRef.value?.demarrer()
}
</script>

<template>
  <Timer ref="timerRef" />

  <router-view v-if="$route.path !== '/'" />

  <HelloWorld
      v-else
      @jouer="demarrerTimer"
  />
</template>
