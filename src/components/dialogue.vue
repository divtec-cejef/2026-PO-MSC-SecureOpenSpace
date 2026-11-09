<template>
  <div class="zoneTexte" v-if="showBubble" @click="handleClick">
    <img src="../img/zone_texte.png" alt="Zone de text du jeu" height="221" width="695" />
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

// Paramètres de vitesse
const TEXT_SPEED = 60
const AUTO_NEXT_DELAY = 2000

let currentInterval = null
let autoNextTimeout = null
let isAnimating = false
let currentFinalText = ""

function parseText(raw) {
  const glitch = raw.startsWith(GLITCH_TAG)
  const text = glitch ? raw.slice(GLITCH_TAG.length).trimStart() : raw
  return {text, glitch}
}

function randomChar() {
  return GLITCH_LETTERS[
      Math.floor(Math.random() * GLITCH_LETTERS.length)
      ]
}

// Arrêter les timers
function clearTimers() {
  clearInterval(currentInterval)
  clearTimeout(autoNextTimeout)

  currentInterval = null
  autoNextTimeout = null
}

// Programmer le dialogue suivant
function scheduleNext() {
  clearTimeout(autoNextTimeout)

  autoNextTimeout = setTimeout(() => {
    handleClick()
  }, AUTO_NEXT_DELAY)
}

// Animation du texte
function playAnimation(rawText) {
  clearTimers()

  if (!dialogueEl.value) return

  const {text: finalText, glitch} = parseText(rawText)
  currentFinalText = finalText
  dialogueEl.value.style.opacity = 1
  dialogueEl.value.innerText = ""

  isAnimating = true
  let iteration = 0

  currentInterval = setInterval(() => {
    if (!dialogueEl.value) {
      clearTimers()
      return
    }

    dialogueEl.value.innerText = finalText
        .split("")
        .map((letter, index) => {
          if (index < iteration) return letter

          if (!glitch || letter === " " || letter === "\n") {
            return glitch ? letter : ""
          }

          return randomChar()
        })
        .join("")

    if (iteration >= finalText.length) {
      clearInterval(currentInterval)
      currentInterval = null
      isAnimating = false

      // Attendre avant de passer au dialogue suivant
      scheduleNext()
    }

    iteration++
  }, TEXT_SPEED)
}

// Clic ou passage automatique
async function handleClick() {
  clearTimeout(autoNextTimeout)
  autoNextTimeout = null

  // Si le texte est encore en animation,
  // l'afficher immédiatement
  if (isAnimating) {
    clearInterval(currentInterval)
    currentInterval = null
    isAnimating = false

    if (dialogueEl.value) {
      dialogueEl.value.innerText = currentFinalText
    }

    // Programmer le passage automatique
    scheduleNext()
    return
  }

  // Sinon, passer au dialogue suivant
  const textBeforeClick = props.text

  emit('next')
  await nextTick()

  if (props.text === textBeforeClick) {
    // Aucun nouveau dialogue : fermer la bulle
    showBubble.value = false
    clearTimers()
  } else {
    showBubble.value = true
  }
}

// Touche espace
function handleKeydown(e) {
  if (e.code !== 'Space' || e.repeat) return

  const t = e.target

  if (
      t instanceof HTMLElement &&
      (
          t.isContentEditable ||
          ['INPUT', 'TEXTAREA', 'BUTTON'].includes(t.tagName)
      )
  ) {
    return
  }

  if (!showBubble.value) return

  e.preventDefault()
  handleClick()
}

// Démarrage
onMounted(() => {
  playAnimation(props.text)
  window.addEventListener('keydown', handleKeydown)
})

// Nouveau dialogue
watch(() => props.text, (newText) => {
  playAnimation(newText)
})

// Nettoyage
onBeforeUnmount(() => {
  clearTimers()
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
@font-face {
  font-family: 'policeMC';
  src: url('/src/assets/policeEcriture/Minecraftia.woff2')
  format('woff2');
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
  white-space: pre-wrap;
  color: white;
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
