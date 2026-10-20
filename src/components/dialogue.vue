<template>
  <div class="zoneTexte" v-if="showBubble" @click="handleClick">
    <img src="../assets/zone_texte.png" alt="Zone de text du jeu" height="251" width="725" />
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

// Caractères utilisés pour l'effet "glitch"
const GLITCH_LETTERS = "[]{}()|&%#¦!?$£\\<>+-_*ç/=^`~.,:;§°"
// Préfixe à mettre devant un dialogue dans le JSON pour activer l'effet
const GLITCH_TAG = "[glitch]"

let currentInterval = null;
let isAnimating = false;
let currentFinalText = ""; // texte affiché sans le préfixe, utilisé pour le skip

// Sépare le préfixe éventuel du vrai texte
function parseText(raw) {
  const glitch = raw.startsWith(GLITCH_TAG)
  const text = glitch ? raw.slice(GLITCH_TAG.length).trimStart() : raw
  return {text, glitch}
}

function randomChar() {
  return GLITCH_LETTERS[Math.floor(Math.random() * GLITCH_LETTERS.length)]
}

function playAnimation(rawText) {
  if (currentInterval) {
    clearInterval(currentInterval);
    currentInterval = null;
  }

  if (!dialogueEl.value) return;

  const {text: finalText, glitch} = parseText(rawText)
  currentFinalText = finalText

  dialogueEl.value.style.opacity = 1;
  isAnimating = true;
  let iteration = 0;

  currentInterval = setInterval(() => {

    dialogueEl.value.innerText = finalText
        .split("")
        .map((letter, index) => {
          // Lettre déjà "révélée"
          if (index < iteration) return letter;

          // Pas encore révélée :
          // - mode glitch : caractère aléatoire (on garde espaces et retours à la ligne
          //   pour que la mise en page ne bouge pas)
          // - mode normal : rien (effet machine à écrire)
          if (!glitch || letter === " " || letter === "\n") return glitch ? letter : "";
          return randomChar();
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

async function handleClick() {
  if (isAnimating) {
    clearInterval(currentInterval);
    currentInterval = null;
    isAnimating = false;
    if (dialogueEl.value) {
      dialogueEl.value.innerText = currentFinalText;
    }
  } else {
    const textBeforeClick = props.text;
    emit('next');
    await nextTick(); // laisse le temps au parent de changer (ou pas) la prop

    if (props.text === textBeforeClick) {
      // Il s'exécutera à chaque fois que le texte
      // ne change pas (fin de liste détectée).
      showBubble.value = false;
    } else {
      showBubble.value = true;
    }
  }
}

// Touche espace = même effet que le clic
function handleKeydown(e) {
  if (e.code !== 'Space' || e.repeat) return;

  // Ne pas interférer avec un champ de saisie ou un bouton
  const t = e.target;
  if (t instanceof HTMLElement &&
      (t.isContentEditable || ['INPUT', 'TEXTAREA', 'BUTTON'].includes(t.tagName))) return;

  if (!showBubble.value) return;

  e.preventDefault(); // évite que la page défile
  handleClick();
}

onMounted(() => {
  playAnimation(props.text);
  window.addEventListener('keydown', handleKeydown);
})

watch(() => props.text, (newText) => {
  playAnimation(newText);
})

onBeforeUnmount(() => {
  if (currentInterval) {
    clearInterval(currentInterval);
  }
  window.removeEventListener('keydown', handleKeydown);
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
  font-family: policeMC,serif;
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