import { ref } from 'vue'

// État partagé de la partie. Ces variables vivent dans ce fichier (et pas dans
// un composant), donc elles ne sont PAS perdues quand on change de page :
// Gameplay les remplit, Scoreboard les lit.

// Défenses jouées pendant la partie :
// { attackName, cardName, correctCardName, cardInfo, correct }
export const defensesLog = ref([])

// true quand la partie vient de se terminer (temps écoulé OU dernière attaque
// contrée). Scoreboard le lit une fois pour afficher le résumé, puis le remet à false.
export const resumeAAfficher = ref(false)

// À appeler au début d'une partie : repart d'un historique vide.
export function nouvellePartie() {
    defensesLog.value = []
    resumeAAfficher.value = false
}

// À appeler quand la partie se termine, juste avant d'aller au Scoreboard.
export function terminerPartie() {
    resumeAAfficher.value = true
}