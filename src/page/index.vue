<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import imgFondAccueil from '../img/imageFond/pixilart-drawing_tailleX5.png'
import PopUpFinal from '../components/popUpFinal.vue'
import { defensesLog, resumeAAfficher } from '../components/partie.js'

const router = useRouter()

// Pendant combien de secondes le résumé de fin de partie ne peut pas être fermé
const DUREE_VERROU_RESUME = 4

// --- Résumé de fin de partie ---
// On arrive ici juste après une partie terminée (temps écoulé OU dernière
// attaque contrée) : terminerPartie() a mis resumeAAfficher à true, donc on
// affiche le résumé. Le drapeau est remis à false tout de suite, donc le
// résumé ne réapparaît pas si on revient plus tard sur la page.
const showResume = ref(resumeAAfficher.value)
resumeAAfficher.value = false

function jouer(scenario) {
  router.push({
    path: '/gameplay',
    query: { scenario }
  })
}

function credit() {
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

      <button class="text-white-text-center-jouer1" @click="jouer(1)">
        Scénario 1
      </button>

      <button class="text-white-text-center-jouer2" @click="jouer(2)">
        Scénario 2
      </button>

<!--      <button class="text-white-text-center-credits" @click="credit">-->
<!--        Crédit-->
<!--      </button>-->
    </div>

    <!-- Résumé de fin de partie : impossible à fermer pendant les premières secondes -->
    <PopUpFinal
        v-model="showResume"
        :entries="defensesLog"
        :lock-seconds="DUREE_VERROU_RESUME"
    />
  </v-img>
</template>

<style scoped>
h1 button.titre {
  text-align: center;
  color: white;
  background-color: rgba(0, 0, 0, 0.7);
  display: inline-block;
  padding: 35px 30px 65px 30px;
  border-radius: 5px;
  margin: 150px auto 0;
  pointer-events: none;
  font-size: 100px;
}

button {
  font-size: 95px;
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
  margin-bottom: 65px;
  margin-top: 155px;
  padding: 40px 68px;
  background-color: rgb(0 0 71 / 0.85);
}

button.text-white-text-center-jouer2 {
  margin-bottom: 25px;
  padding: 40px 68px;
  background-color: rgb(71 0 71 / 0.85);
}
/*
button.text-white-text-center-credits {
  margin-bottom: 25px;
}
*/
button.text-white-text-center-jouer1:hover,
button.text-white-text-center-jouer2:hover,
button.text-white-text-center-credits:hover {
  background: #ffffff;
  color: black;
  text-align: center;
}
</style>