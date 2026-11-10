<script setup>
// import HelloWorld from './page/index.vue'
</script>

<template>
  <!-- Le menu n'est affiché que sur "/", les autres pages passent par le router -->
<!--  <HelloWorld v-if="$route.path === '/'" />-->
  <router-view />
</template>