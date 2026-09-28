<template>
  <p class="dialogue">{{ text }}</p>
</template>

<script setup>
defineProps({
  text: {
    type: String,
    required: true
  }
})

import { onMounted } from 'vue'

  let elements = [];
onMounted(() => {
  elements = document.querySelectorAll(".dialogue");
  startSequence()
})

const letters = "";

function scramble(el, callback){

  const finalText = el.innerText;
  let iteration = 0;

  const interval = setInterval(() => {

    el.innerText = finalText
        .split("")
        .map((letter, index) => {

          if(index < iteration){
            return finalText[index];
          }

          return letters[Math.floor(Math.random() * letters.length)];

        })
        .join("");

    if(iteration >= finalText.length){
      clearInterval(interval);
      if(callback) callback();
    }

    iteration += 1;

  }, 60);
}

function startSequence(index = 0){

  if(index >= elements.length) return;

  const el = elements[index];

  el.style.opacity = 1;

  scramble(el, () => {
    startSequence(index + 1);
  });

}

</script>

<style scoped>
.dialogue {
  opacity:1;
}
</style>