<template>
  <div class="zoneTexte" v-if="showBubble" @click="handleClick">
    <img src="../assets/zone_texte.png" alt="Zone de text du jeu" height="250" width="725" />
    <p class="dialogue" ref="dialogueEl"></p>
  </div>
</template>

<script setup>
import {ref, watch, onMounted, onBeforeUnmount, nextTick} from 'vue'

const props = defineProps({
  text: {
    type: String,
    required: true
  }
})

// Émis au clic UNE FOIS le texte entièrement affiché : le parent (qui gère
// la liste des dialogues) écoute ça pour passer au texte suivant en
// changeant la prop `text`.
const emit = defineEmits(['next'])

const dialogueEl = ref(null) // ref Vue vers le <p>, au lieu de querySelectorAll
// (qui sélectionnait TOUS les .dialogue de la page)

const showBubble = ref(true )

const letters = "";

let currentInterval = null;
let isAnimating = false;

function playAnimation(finalText) {
  // Si une animation précédente tournait encore, on l'arrête proprement.
  if (currentInterval) {
    clearInterval(currentInterval);
    currentInterval = null;
  }

  if (!dialogueEl.value) return;

  dialogueEl.value.style.opacity = 1;
  isAnimating = true;
  let iteration = 0;

  currentInterval = setInterval(() => {

    dialogueEl.value.innerText = finalText
        .split("")
        .map((letter, index) => {

          if (index < iteration) {
            return finalText[index];
          }

          return letters[Math.floor(Math.random() * letters.length)];

        })
        .join("");

    if (iteration >= finalText.length) {
      clearInterval(currentInterval);
      currentInterval = null;
      isAnimating = false;
    }

    iteration += 1;

  }, 60);
}

// Au clic :
// - si le texte est encore en train de s'afficher lettre par lettre -> on skip,
//   on montre direct le texte complet.
// - si le texte est déjà complet -> on prévient le parent qu'on veut la suite,
//   PUIS on vérifie nous-mêmes si le texte a changé (le watch ne se déclenche
//   pas si le parent laisse la prop strictement identique, donc on ne peut
//   pas compter dessus pour détecter la fin de la liste).
async function handleClick() {
  if (isAnimating) {
    clearInterval(currentInterval);
    currentInterval = null;
    isAnimating = false;
    if (dialogueEl.value) {
      dialogueEl.value.innerText = props.text;
    }
  } else {
    const textBeforeClick = props.text;
    emit('next');
    await nextTick(); // laisse le temps au parent de changer (ou pas) la prop

    if (props.text === textBeforeClick) {
      // 👉 Mets ton code ici, il s'exécutera à chaque fois que le texte
      // ne change pas (fin de liste détectée).
      showBubble.value = false;
    } else {
      showBubble.value = true;
    }
  }
}

onMounted(() => {
  playAnimation(props.text);
})

// Relance l'animation à chaque fois que le parent change RÉELLEMENT le texte
// (ce watch ne se déclenche que si la valeur change, donc la détection de
// fin de liste ne peut pas reposer dessus -> voir handleClick pour ça).
watch(() => props.text, (newText) => {
  playAnimation(newText);
})

onBeforeUnmount(() => {
  if (currentInterval) {
    clearInterval(currentInterval);
  }
})
</script>

<style scoped>

@font-face {
  font-family: 'policeMC';
  src: url('/src/assets/policeEcriture/Minecraftia.woff2') format('woff2');
  font-weight: normal;
  font-style: normal;
}

.zoneTexte {
  position: relative;
  margin: auto 0 1% 0;
}

.zoneTexte img {
  display: block;
  margin: 0 auto;
}

.dialogue {
  width: 625px;
  max-width: 625px;
  margin: 0;
}

.zoneTexte p,
.zoneTexte h1 {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: left;
  font-size: 27px;
  line-height: 110%;
  font-family: policeMC;
}
</style>

<!--

---------- Code a mettre pour le composant parent pour envoyer les dialogues voulu --------------
<template>
  <ZoneTexte :text="dialogues[currentDialogue]" @next="nextDialogue" />
</template>

<script setup>
import { ref } from 'vue'
import ZoneTexte from './ZoneTexte.vue'

const dialogues = ["Premier texte...", "Deuxième texte...", "Troisième texte..."]
const currentDialogue = ref(0)

function nextDialogue() {
  if (currentDialogue.value < dialogues.length - 1) {
    currentDialogue.value++
  } else {
    // dernier dialogue déjà affiché, gère la fin ici (fermer la bulle, etc.)
  }
}
</script>
-->