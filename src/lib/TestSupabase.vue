<script setup>
import { ref } from 'vue'
import { supabase } from './supabase.js'

const message = ref('')
const suppressionEnCours = ref(false)

async function envoyerTest() {
  const { data, error } = await supabase
      .from('scores')
      .insert({
        pseudo: 'Test',
        niveau: 9,
        score: 220345,
        temps: 300
      })

  if (error) {
    console.error(error)
    message.value = '❌ Erreur : ' + error.message
  } else {
    console.log(data)
    message.value = '✅ Score envoyé !'
  }
}

async function viderScoreboard() {
  const confirmation = confirm(
      'Es-tu sûr de vouloir supprimer tous les scores ? Cette action est irréversible.'
  )
  if (!confirmation) return

  suppressionEnCours.value = true

  const { data, error } = await supabase
      .from('scores')
      .delete()
      .neq('id', 0)
      .select() // <-- ajoute ça pour voir ce qui est réellement supprimé

  console.log('data:', data, 'error:', error)

  if (error) {
    message.value = '❌ Erreur : ' + error.message
  } else if (!data || data.length === 0) {
    message.value = '⚠️ Aucune ligne supprimée (probablement un problème de RLS ou de filtre)'
  } else {
    message.value = `🗑️ ${data.length} score(s) supprimé(s) !`
  }

  suppressionEnCours.value = false
}
</script>

<template>
  <div>
    <h1>Test Supabase</h1>

    <button @click="envoyerTest">
      Envoyer un score test
    </button>

    <button
        :disabled="suppressionEnCours"
        @click="viderScoreboard"
    >
      {{ suppressionEnCours ? 'Suppression…' : 'Vider le classement' }}
    </button>

    <p>{{ message }}</p>
  </div>
</template>