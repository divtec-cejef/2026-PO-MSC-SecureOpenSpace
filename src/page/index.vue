<script setup>
import {ref} from 'vue'
import {useRouter} from 'vue-router'
import imgTest from '../img/imgTest.jpg'
import Timer from '../components/timer.vue'

const timerRef = ref(null)

function jouer() {
  console.log('Bouton Jouer cliqué')

  // Démarre le timer local (composant Timer de cette page)
  timerRef.value?.demarrer()

  // Demande à App.vue de démarrer son propre timer, si besoin
  emit('jouer')

  // Ensuite on va sur la page testTuto
  router.push('/gameplay')
}

function score() {
  console.log('Bouton Score cliqué')

  // Aller sur la page Scoreboard
  router.push('/Scoreboard')
}

function credit() {
  console.log('Bouton Credit cliqué')

  // Aller sur la page credit
  router.push('/credit')
}
const router = useRouter()

const emit = defineEmits(['jouer'])

// function jouer() {
//   console.log('Bouton Jouer cliqué')
//
//   // Demande à App.vue de démarrer le timer
//   emit('jouer')
//
//   // Ensuite on va sur la page testTuto
//   router.push('/testTuto')
//}
</script>

<template>

  <Timer ref="timerRef"/>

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

button.text-white-text-center-jouer:hover {
  background: #ffffff;
  color: black;
}

button.text-white-text-center-score {
  margin-bottom: 25px;
}

button.text-white-text-center-score:hover {
  background: #ffffff;
  color: black;
}

button.text-white-text-center-credits {
  margin-bottom: 25px;
}

button.text-white-text-center-credits:hover {
  background: #ffffff;
  color: black;
}

</style>