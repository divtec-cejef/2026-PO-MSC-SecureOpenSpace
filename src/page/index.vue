<script setup>
import { useRouter } from 'vue-router'
import imgTest from '../img/pixilart-drawing.png'

const router = useRouter()

function jouer() {
  console.log('Bouton Jouer cliqué')
  // Le minuteur est lancé par la page gameplay
  router.push('/gameplay')
}

function score() {
  console.log('Bouton Score cliqué')
  router.push('/Scoreboard')
}

function credit() {
  console.log('Bouton Credit cliqué')
  router.push('/credit')
}
</script>

<template>
  <v-img
      :src="imgTest"
      height="400"
      cover
  >
    <h1 class="titre">
      <button class="titre" @click="jouer">
        Secure Open Space
      </button>
    </h1>

    <div class="d-flex flex-column fill-height align-center justify-content">
      <button class="text-white-text-center-jouer" @click="jouer">
        Jouer
      </button>

      <button class="text-white-text-center-score" @click="score">
        Score
      </button>

      <button class="text-white-text-center-credits" @click="credit">
        Crédit
      </button>
    </div>
  </v-img>
</template>

<style scoped>
h1 button.titre {
  text-align: center;
  color: white;
  background-color: rgba(0, 0, 0, 0.7);
  display: inline-block;
  padding: 30px 30px;
  border-radius: 5px;
  margin: 50px auto 0;
}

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
  margin-bottom: 25px;
  margin-top: 100px;
}

button.text-white-text-center-score,
button.text-white-text-center-credits {
  margin-bottom: 25px;
}

button.text-white-text-center-jouer:hover,
button.text-white-text-center-score:hover,
button.text-white-text-center-credits:hover {
  background: #ffffff;
  color: black;
}

</style>