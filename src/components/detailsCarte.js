import { computed } from 'vue'
import cards from '../JSON/CarteInfo.json'          // JSON 1 : clé = UID RFID, champ "barcode"
import extraDetails from '../JSON/détailCarte.json' // JSON 2 : détails (attaques / protections)

// Enlève casse et accents pour comparer sans se soucier de l'écriture
const normalize = (s) =>
    (s ?? '')
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim()

// Nettoie un code scanné (espaces, retours chariot, caractères invisibles)
const cleanCode = (c) => (c ?? '').toString().replace(/[^\x20-\x7E]/g, '').trim()

// Corrige les fautes d'écriture entre les deux JSON
const ALIASES = {
    fishing: 'phishing',
    'brut force': 'brute force',
    'man-int-the-middle': 'man-in-the-middle',
}

// Index code-barres -> UID
const uidByBarcode = {}
for (const [uid, card] of Object.entries(cards)) {
    if (card.barcode) uidByBarcode[cleanCode(card.barcode)] = uid
}

// Retrouve une carte à partir d'un UID RFID OU d'un code-barres
export function findCard(code) {
    const c = cleanCode(code)
    if (!c) return null

    // 1) UID RFID, 2) code-barres (champ "barcode")
    if (cards[c]) return cards[c]
    if (uidByBarcode[c]) return cards[uidByBarcode[c]]

    // 3) Secours : le code-barres est stocké sous un autre nom de champ
    return (
        Object.values(cards).find((card) =>
            Object.values(card).some((v) => {
                const values = Array.isArray(v) ? v : [v]
                return values.some(
                    (x) => (typeof x === 'string' || typeof x === 'number') && cleanCode(x) === c
                )
            })
        ) ?? null
    )
}

// Uniformise un détail ("protection"/"protections", "exemples" string ou tableau)
function normalizeDetail(key, value) {
    const protections = value.protections ?? value.protection ?? []
    const exemples = Array.isArray(value.exemples)
        ? value.exemples
        : value.exemples
            ? [value.exemples]
            : []

    return {
        attaque: key,
        name: value.name,
        description: (value.description ?? '').trim(),
        principe: value.principe ?? '',
        protections: protections.map((p) => p.replace(/^-\s*/, '')),
        exemples,
    }
}

const detailsByKey = {}   // par nom d'attaque (Phishing, DDoS...)
const detailsByName = {}  // par nom de carte

for (const [key, value] of Object.entries(extraDetails)) {
    const detail = normalizeDetail(key, value)
    detailsByKey[normalize(key)] = detail
    detailsByName[normalize(value.name)] = detail
}

// codeRef = ref contenant l'UID RFID ou le code-barres
export function detailsCarte(codeRef) {
    const card = computed(() => findCard(codeRef.value))

    const extraDetail = computed(() => {
        if (!card.value) return null

        let counters = normalize(card.value.counters ?? card.value.couters)
        counters = ALIASES[counters] ?? counters
        if (detailsByKey[counters]) return detailsByKey[counters]

        return detailsByName[normalize(card.value.name)] ?? null
    })

    return { card, extraDetail }
}