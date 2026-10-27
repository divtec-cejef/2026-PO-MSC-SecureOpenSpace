<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import PopUpFinal from '../components/popUpFinal.vue'
import { defensesLog, resumeAAfficher } from '../components/partie.js'

const NB_AFFICHES = 10

// Pendant combien de secondes le résumé de fin de partie ne peut pas être fermé
const DUREE_VERROU_RESUME = 4

const scores = ref([])
const erreur = ref('')
const chargement = ref(true)
const dernierId = ref(null) // pour mettre en avant la ligne qui vient d'arriver

// --- Résumé de fin de partie ---
// On arrive ici juste après une partie terminée (temps écoulé OU dernière
// attaque contrée) : on affiche le résumé. Le drapeau est remis à false tout
// de suite, donc le résumé ne réapparaît pas si on revient plus tard sur la page.
const showResume = ref(resumeAAfficher.value)
resumeAAfficher.value = false

let channel = null
let timerSurbrillance = null

// Top N trié, calculé à partir de tous les scores reçus
const classement = computed(() =>
    [...scores.value]
        .sort((a, b) => b.score - a.score)
        .slice(0, NB_AFFICHES)
)

function formaterScore(n) {
  return Number(n).toLocaleString('fr-FR')
}

function formaterTemps(secondes) {
  const s = Number(secondes) || 0
  const m = Math.floor(s / 60)
  const reste = String(s % 60).padStart(2, '0')
  return `${m}:${reste}`
}

async function chargerScores() {
  const { data, error } = await supabase
      .from('scores')
      .select('*')
      .order('score', { ascending: false })
      .limit(NB_AFFICHES)

  if (error) {
    console.error(error)
    erreur.value = 'Impossible de charger les scores.'
  } else {
    scores.value = data
    erreur.value = ''
  }
  chargement.value = false
}

function ecouterNouveauxScores() {
  channel = supabase
      .channel('scores-live')
      .on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table: 'scores' },
          (payload) => {
            // évite les doublons si la ligne est déjà présente
            if (scores.value.some((s) => s.id === payload.new.id)) return

            scores.value.push(payload.new)

            dernierId.value = payload.new.id
            clearTimeout(timerSurbrillance)
            timerSurbrillance = setTimeout(() => {
              dernierId.value = null
            }, 4000)
          }
      )
      .subscribe()
}

onMounted(async () => {
  await chargerScores()
  ecouterNouveauxScores()
})

onUnmounted(() => {
  clearTimeout(timerSurbrillance)
  if (channel) supabase.removeChannel(channel)
})
</script>

<template>
  <main class="board">
    <header class="board__head">
      <h1>Secure the Open Space</h1>
      <p>Classement en direct</p>
    </header>

    <TestSupabase />

    <p v-if="erreur" class="board__message board__message--erreur">
      {{ erreur }}
    </p>

    <p v-else-if="chargement" class="board__message">Chargement des scores…</p>

    <p v-else-if="classement.length === 0" class="board__message">
      Aucun score pour l'instant. La première partie ouvre le classement.
    </p>

    <TransitionGroup v-else name="rang" tag="ol" class="board__liste">
      <li
          v-for="(joueur, index) in classement"
          :key="joueur.id"
          class="ligne"
          :class="{
          'ligne--podium': index < 3,
          'ligne--nouveau': joueur.id === dernierId,
        }"
      >
        <span class="ligne__rang">{{ index + 1 }}</span>
        <span class="ligne__pseudo">{{ joueur.pseudo }}</span>
        <span class="ligne__detail">
          Manche {{ joueur.niveau }} · {{ formaterTemps(joueur.temps) }}
        </span>
        <strong class="ligne__score">{{ formaterScore(joueur.score) }}</strong>
      </li>
    </TransitionGroup>

    <!-- Résumé de fin de partie : impossible à fermer pendant les premières secondes -->
    <PopUpFinal
        v-model="showResume"
        :entries="defensesLog"
        :lock-seconds="DUREE_VERROU_RESUME"
    />
  </main>
</template>

<style scoped>
.board {
  --fond: #0e1a2b;
  --ligne: #16263d;
  --texte: #eef2f7;
  --discret: #8fa3bd;
  --signal: #ffb400;
  --alerte: #ff6b5a;

  min-height: 100vh;
  box-sizing: border-box;
  padding: clamp(1.5rem, 4vw, 3.5rem);
  background: var(--fond);
  color: var(--texte);
  font-family: 'Barlow Condensed', 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif;
}

.board__head {
  max-width: 60rem;
  margin: 0 auto 2rem;
}

.board__head h1 {
  margin: 0;
  font-size: clamp(2.2rem, 6vw, 4.5rem);
  font-weight: 700;
  letter-spacing: 0.01em;
  line-height: 1;
}

.board__head p {
  margin: 0.5rem 0 0;
  font-size: clamp(1.1rem, 2vw, 1.6rem);
  color: var(--discret);
}

.board__message {
  max-width: 60rem;
  margin: 3rem auto;
  font-size: 1.5rem;
  color: var(--discret);
}

.board__message--erreur {
  color: var(--alerte);
}

.board__liste {
  max-width: 60rem;
  margin: 0 auto;
  padding: 0;
  list-style: none;
  position: relative;
}

.ligne {
  display: grid;
  grid-template-columns: 3.5rem 1fr auto auto;
  align-items: baseline;
  gap: 1.25rem;
  padding: 0.9rem 1.25rem;
  margin-bottom: 0.4rem;
  background: var(--ligne);
  border-left: 4px solid transparent;
  font-size: clamp(1.2rem, 2.4vw, 1.9rem);
}

.ligne__rang {
  color: var(--discret);
  font-variant-numeric: tabular-nums;
}

.ligne__pseudo {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ligne__detail {
  color: var(--discret);
  font-size: 0.75em;
}

.ligne__score {
  min-width: 6ch;
  text-align: right;
  font-variant-numeric: tabular-nums;
  font-size: 1.15em;
}

/* Le podium prend la couleur du signal, le reste reste sobre */
.ligne--podium {
  border-left-color: var(--signal);
}

.ligne--podium .ligne__rang,
.ligne--podium .ligne__score {
  color: var(--signal);
}

.ligne--podium:first-child {
  font-size: clamp(1.5rem, 3.2vw, 2.4rem);
  padding-block: 1.3rem;
}

/* Nouvelle entrée : halo qui s'estompe */
.ligne--nouveau {
  animation: arrivee 4s ease-out;
}

@keyframes arrivee {
  0% {
    background: #3a2f10;
    box-shadow: 0 0 0 2px var(--signal);
  }
  100% {
    background: var(--ligne);
    box-shadow: 0 0 0 2px transparent;
  }
}

/* Les lignes glissent à leur nouvelle place quand le classement change */
.rang-move {
  transition: transform 0.6s ease;
}

.rang-enter-active {
  transition: opacity 0.4s ease;
}

.rang-enter-from {
  opacity: 0;
}

.rang-leave-active {
  position: absolute;
  width: 100%;
  transition: opacity 0.3s ease;
}

.rang-leave-to {
  opacity: 0;
}

@media (max-width: 600px) {
  .ligne {
    grid-template-columns: 2.2rem 1fr auto;
  }
  .ligne__detail {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ligne--nouveau {
    animation: none;
  }
  .rang-move,
  .rang-enter-active,
  .rang-leave-active {
    transition: none;
  }
}
</style>