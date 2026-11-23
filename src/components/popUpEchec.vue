<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-backdrop">
      <div class="fail-popup">
        <div class="fail-popup__icon">⚠️</div>
        <h3 class="fail-popup__title">Résumé des défenses sur l'attaque</h3>
        <ul class="fail-popup__list">
          <li
              v-for="(entry, index) in errors"
              :key="index"
              class="fail-popup__entry fail-popup__entry--wrong"
          >
            <span class="fail-popup__entry-icon">❌</span>
            <div>
              <strong>{{ entry.cardName }}</strong>
              <p class="fail-popup__entry-info">{{ entry.cardInfo }}</p>
            </div>
          </li>
        </ul>
        <h4> ✅ Défense correct : <i class="defCorrect">{{cardAnswer}}</i></h4>
        <h4 class="text_passer_attaque">▶️ Poser la défense correcte pour continuer.</h4>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import {watch, onBeforeUnmount} from 'vue'

const props = defineProps({
  // true = la pop-up est affichée
  visible: {type: Boolean, default: false},
  // liste des erreurs à afficher : { cardName, attackName, cardInfo }
  errors: {type: Array, default: () => []},

  cardAnswer: {type: String}
})

// Émis quand l'utilisateur ferme la pop-up (croix ou clic en dehors)
// const emit = defineEmits(['close'])

// Tant que la pop-up est ouverte, on bloque le défilement de la page derrière :
// c'est ce qui fait apparaître la barre de défilement à droite de l'écran.
watch(() => props.visible, (v) => {
  document.body.style.overflow = v ? 'hidden' : ''
}, {immediate: true})

onBeforeUnmount(() => {
  document.body.style.overflow = ''
})
</script>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.fail-popup {
  position: relative;
  background: linear-gradient(160deg, #fff5f5, #fdeaea);
  border: 1px solid #f0b8b8;
  border-radius: 16px;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.25);
  padding: clamp(1.5rem, 6vw, 2.5rem) clamp(1.25rem, 6vw, 2rem);
  width: min(92vw, 420px);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  animation: fail-popup-in 0.25s ease-out;
}

.fail-popup__title {
  margin: 0.6rem 0 1rem;
  font-size: 1.1rem;
  color: #7a3b3b;
}

.fail-popup__list {
  list-style: none;
  margin: 0;
  padding: 0;
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.fail-popup__entry {
  display: flex;
  align-items: flex-start;
  gap: 0.6rem;
  padding: 0.6rem 0.7rem;
  border-radius: 8px;
  text-align: left;
  font-size: 0.85rem;
  background: white;
  border: 1px solid #f0d0d0;
}

.fail-popup__entry--wrong {
  border-color: #e6cfb6;
  background: #fdf6ee;
}

.fail-popup__entry-icon {
  flex-shrink: 0;
  font-size: 1rem;
}

.fail-popup__entry-info {
  margin: 0.2rem 0 0;
  color: #555;
  font-size: 0.8rem;
}

.fail-popup__close {
  position: absolute;
  top: 0.6rem;
  right: 0.6rem;
  width: 2rem;
  height: 2rem;
  border: none;
  border-radius: 50%;
  background: rgba(0, 0, 0, 0.06);
  color: #7a3b3b;
  font-size: 1rem;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
}

.fail-popup__close:hover {
  background: rgba(0, 0, 0, 0.12);
}

.fail-popup__icon {
  font-size: clamp(2.5rem, 10vw, 3.5rem);
  line-height: 1;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.15));
}

@keyframes fail-popup-in {
  from {
    opacity: 0;
    transform: scale(0.85) translateY(8px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

.defCorrect {
  margin-top: 10px;
  color: #00BF00;
}

.text_passer_attaque {
  margin-top: 0;
  color: black;
}

h4{
  color: black;
}
</style>