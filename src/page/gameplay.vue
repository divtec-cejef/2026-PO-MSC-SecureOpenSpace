<script setup>
import Dialogue from "../components/dialogue.vue";
import RfidReader from "../components/RfidReader.vue";
import {ref, computed} from 'vue'
import dialogueJeu from "../JSON/dialogues.json"
import cards from "../JSON/CarteInfo.json"

// Liste des clés du JSON à jouer les unes après les autres, récupérée
// automatiquement (dans l'ordre où elles apparaissent dans le fichier).
const dialogueSets = Object.keys(dialogueJeu)
const currentSetIndex = ref(0)

// Le tableau de dialogues actuellement joué, recalculé automatiquement
// quand currentSetIndex change.
const dialogues = computed(() => dialogueJeu[dialogueSets[currentSetIndex.value]])
const currentDialogue = ref(0)

// Un scénario par set de dialogues, DANS LE MÊME ORDRE que dans dialogues.json :
//   1er set -> 1er scénario, 2e set -> 2e scénario, etc.
// (on ne dépend plus du nom des clés, donc plus de risque de faute de frappe)
//  - attaque : le NOM de l'attaque affiché dans le bandeau rouge
//  - uid     : l'ID FIXE de la bonne carte
const scenarios = [
  {attaque: 'Phishing', uid: '864976f7'}, // textPhishing
  {attaque: 'Cheval de troie', uid: 'a3d75b3'}, // textChevalDeTroie
  {attaque: 'Ransomware', uid: 'f375983'}, // textRansomware
  {attaque: 'DDoS', uid: '43f1583'}, // textDDoS
  {attaque: 'Brut Force', uid: '93cfe8a'}, // textBrutForce
  {attaque: 'Man-in-the-Middle', uid: 'd3df2eb'}, // textManInTheMiddle
  {attaque: 'SQLi', uid: '2323532'}, //textSQLi
  {attaque: 'Vol de données', uid: 'd3a89b3'} // textVolDeDonnées
]

// Aide au debug : prévient si les deux listes n'ont pas la même longueur.
if (scenarios.length !== dialogueSets.length) {
  console.warn(`dialogues.json contient ${dialogueSets.length} sets (${dialogueSets.join(', ')}) mais scenarios en contient ${scenarios.length}.`)
}

const scenarioActuel = computed(() => scenarios[currentSetIndex.value] || null)
const uidAttendu = computed(() => scenarioActuel.value?.uid || null)

const carteAttendue = computed(() => (uidAttendu.value ? cards[uidAttendu.value] : null))
const attaqueInfo = computed(() => carteAttendue.value?.info || '')

// Nom de l'attaque affiché : le "counters" de la carte dans CarteInfo.json,
// sinon le nom écrit dans `scenarios` en secours.
const attaqueNom = computed(() => carteAttendue.value?.counters || scenarioActuel.value?.attaque || '')

// --- Connexion RFID : obligatoire avant de commencer ---
const rfidConnecte = ref(false)
const ignorerRfid = ref(false) // secours si pas d'Arduino (lecteur code-barres seul)
const pret = computed(() => rfidConnecte.value || ignorerRfid.value)

// 'dialogue' : on lit les dialogues | 'scan' : on attend la bonne carte
const phase = ref('dialogue')

// Passe à true une fois TOUS les sets de dialogues terminés.
const dialoguesFinis = ref(false)
const scanError = ref('')

function nextDialogue() {
  if (currentDialogue.value < dialogues.value.length - 1) {
    currentDialogue.value++
  } else {
    // Fin du set : on passe en mode scan
    scanError.value = ''
    phase.value = 'scan'
  }
}

function handleScan(code) {
  // Scans ignorés tant qu'on n'est pas en phase de scan
  if (!pret.value || phase.value !== 'scan') return

  const code_ = code.trim()
  const bonneCarte = !uidAttendu.value || code_ === uidAttendu.value

  if (!bonneCarte) {
    scanError.value = "❌ Ce n'est pas la bonne carte, réessaie !"
    return // on reste en phase scan
  }

  scanError.value = ''
  if (currentSetIndex.value < dialogueSets.length - 1) {
    // Set suivant : Dialogue est remonté, l'animation repart
    currentSetIndex.value++
    currentDialogue.value = 0
    phase.value = 'dialogue'
  } else {
    // Plus aucun set : on enchaîne sur la suite du jeu.
    dialoguesFinis.value = true
  }
}
</script>

<template>
  <!-- Étape 0 : attendre la connexion de l'Arduino -->
  <div v-if="!pret" class="scan-zone">
    <p>🔌 Connecte l'Arduino pour commencer.</p>
    <button @click="ignorerRfid = true">Continuer sans Arduino</button>
  </div>

  <!-- Dialogues -->
  <Dialogue
      v-if="pret && !dialoguesFinis && phase === 'dialogue'"
      :text="dialogues[currentDialogue]"
      @next="nextDialogue"
  />

  <!-- Phase scan : l'attaque est visible -->
  <div v-if="pret && !dialoguesFinis && phase === 'scan'" class="scan-zone">
    <div v-if="attaqueNom" class="attack-banner">
      <p><strong>⚠️ Attaque en cours :</strong> {{ attaqueNom }}</p>
      <p v-if="attaqueInfo" class="attack-info">{{ attaqueInfo }}</p>
    </div>
    <p>📷 Scanne la bonne carte pour continuer…</p>
    <p v-if="scanError" class="scan-error">{{ scanError }}</p>
  </div>

  <!-- Toujours monté (pour garder la connexion Arduino), visible seulement
       pour la connexion et pendant la phase de scan -->
  <RfidReader
      v-show="!pret || (phase === 'scan' && !dialoguesFinis)"
      @connected="rfidConnecte = true"
      @scan="handleScan"
  />
</template>

<style scoped>
p {
  color: gray;
}

.scan-zone {
  text-align: center;
}

.scan-error {
  color: #c0392b;
  font-weight: bold;
}

.attack-banner {
  max-width: 500px;
  margin: 1rem auto;
  padding: 0.8rem;
  background: #fdecea;
  border: 1px solid #e6b6b6;
  border-radius: 6px;
}

.attack-banner p {
  color: #7a3b3b;
  margin: 0.3rem 0;
}

.attack-info {
  white-space: pre-line;
  font-size: 0.9rem;
}
</style>