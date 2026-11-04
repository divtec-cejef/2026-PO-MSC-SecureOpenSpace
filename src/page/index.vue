<script setup>
import { useRouter } from 'vue-router'
import imgFondAccueil from '../img/pixilart-drawing.png'

const router = useRouter()

function jouer(scenario) {
  router.push({
    path: '/gameplay',
    query: { scenario }
  })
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
      :src="imgFondAccueil"
      height="400"
      cover
  >
    <h1 class="titre">
      <button class="titre">
        Secure Open Space
      </button>
    </h1>

    <div class="d-flex flex-column fill-height align-center justify-content">

      <button
          class="text-white-text-center-jouer1"
          @click="jouer(1)"
      >
        Scénario 1
      </button>

      <button
          class="text-white-text-center-jouer2"
          @click="jouer(2)"
      >
        Scénario 2
      </button>

      <button
          class="text-white-text-center-score"
          @click="score"
      >
        Score
      </button>

      <button
          class="text-white-text-center-credits"
          @click="credit"
      >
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
  pointer-events: none;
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

button.text-white-text-center-jouer1 {
  margin-bottom: 25px;
  margin-top: 100px;
  padding: 20px 48px;
}

button.text-white-text-center-jouer2 {
  margin-bottom: 25px;
  padding: 20px 48px;
}

button.text-white-text-center-score,
button.text-white-text-center-credits {
  margin-bottom: 25px;
}

button.text-white-text-center-jouer1:hover,
button.text-white-text-center-jouer2:hover,
button.text-white-text-center-score:hover,
button.text-white-text-center-credits:hover {
  background: #ffffff;
  color: black;
}

</style>