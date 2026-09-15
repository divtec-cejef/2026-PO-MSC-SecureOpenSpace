import { ref, computed, watch } from 'vue'
import extraDetails from '../JSON/détailCarte.json'

// Map en minuscule pour matcher peu importe la casse des clés du JSON
// (ex: "Phishing" ou "phishing" fonctionnent tous les deux).
const detailsByLowerKey = Object.fromEntries(
    Object.entries(extraDetails).map(([key, value]) => [key.toLowerCase(), value])
)

export function detailsCarte(cardRef, uidRef) {
    const extraDetail = computed(() => {
        if (!cardRef.value) return null
        const counters = (cardRef.value.counters || '').toLowerCase()

        if (counters.includes('phishing') || counters.includes('fishing')) {
            return detailsByLowerKey['phishing']
        }
        if (counters.includes('ddos')) {
            return detailsByLowerKey['ddos']
        }
        return null
    })

    const showDetail = ref(false)

    watch(uidRef, () => {
        showDetail.value = false
    })

    return { extraDetail, showDetail }
}