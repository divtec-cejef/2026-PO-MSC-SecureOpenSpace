<script setup>
import imgTest from "../img/testImg.jpg";
</script>

<template>
  <v-img
      :src="imgTest"
      height="400"
      cover
  >
  </v-img>
</template>

<style scoped>
h1 {
  text-align: center;
  color: white;
  background-color: rgba(0, 0, 0, 0.7);
  display: inline-block;
  padding: 30px 30px;
  border-radius: 5px;
  margin: 50px auto 0;
}
</style>