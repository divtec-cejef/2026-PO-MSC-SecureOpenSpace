<script setup>
import imgTest from '../img/imgTest.jpg'
</script>

<template>

  <v-img
      :src="imgTest"
      height="400"
      cover
  >
    <div class="d-flex flex-column fill-height align-center justify-center">
      <button class="text-white-text-center-jouer">
        Jouer
      </button>

      <button class="text-white-text-center-score">
        Score
      </button>

      <button class="text-white-text-center-credits">
        Crédit
      </button>

    </div>
  </v-img>

</template>

<style scoped>
button {
  font-size: 50px;
  text-align: center;
  padding: 20px 100px;
  border: none;
  border-radius: 5px;
  color: white;
  cursor: pointer;
  transition: background-color 0.5s ease;
  background-color: rgb(71 71 71 / 0.75);
}

button.text-white-text-center-jouer {
  margin-bottom: 15px;
}

button.text-white-text-center-jouer:hover {
  background: #ffffff;
  color: black;
}

button.text-white-text-center-score {
  margin-bottom: 15px;
}

button.text-white-text-center-score:hover {
  background: #ffffff;
  color: black;
}

button.text-white-text-center-credits {
  margin-bottom: 15px;
}

button.text-white-text-center-credits:hover {
  background: #ffffff;
  color: black;
}

</style>