# Secure the Open Space
 
Jeu de sensibilisation à la **cybersécurité**, joué avec de vraies cartes posées sur une boîte équipée d'un lecteur RFID.
 
Le joueur incarne le nouvel employé de l'équipe cybersécurité d'une entreprise. Des collègues lui exposent une attaque informatique en cours (phishing, ransomware, DDoS…). Il doit **choisir et poser la bonne carte de défense** avant la fin du temps imparti, en un maximum de 3 essais par attaque.
 
---
 
## Fonctionnalités
 
- **8 attaques** réparties en **2 scénarios** de 4 attaques : Phishing, Cheval de troie, Ransomware, DDoS, Brute force, Man-in-the-Middle, Cross-Site Scripting et Injection SQL
- Dialogues animés avec les collègues (effet machine à écrire, effet *glitch*)
- **Cartes physiques** lues par RFID (Arduino UNO + module RC522)
- **Scanner de codes-barres** pour consulter la fiche d'une carte avant de la jouer
- Indice après 2 erreurs, correction après 3 erreurs
- **Minuteur de 8 minutes**
- **Résumé de fin de partie** listant les erreurs commises, attaque par attaque
---
 
## Technologies
 
| Domaine | Technologies |
|---|---|
| Interface | Vue 3, Vue Router, Pinia, Vuetify |
| Outil de build | Vite |
| Matériel | Arduino UNO, module RFID RC522, douchette code-barres (EAN-13), Mini PC / NUC |
| Communication | Web Serial API (Arduino), clavier émulé (douchette) |
 
---
 
## Démarrage rapide
 
**Prérequis** : Node.js **22.18 ou plus récent**, et Chrome ou Edge (la Web Serial API n'existe pas dans Firefox ni Safari).
 
```bash
git clone <URL-du-dépôt>
cd 2026-PO-MSC-SecureOpenSpace
npm ci
npm run dev
```
 
Puis ouvrir `http://localhost:5173/2026-PO-MSC-SecureOpenSpace/` (le port exact est affiché dans le terminal).
 
> ⚠️ L'application est servie sous le préfixe `/2026-PO-MSC-SecureOpenSpace/`. L'adresse `http://localhost:5173/` seule ne fonctionne pas.
 
> ℹ️ Au lancement d'une partie, le jeu attend la connexion de l'Arduino (bouton « Connecter l'Arduino »). Voir la page [Installation](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Code) pour le détail.
 
| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Version de production dans `dist/` |
| `npm run preview` | Test local de la version de production |
 
---
 
## Matériel
 
Le système repose sur un **Mini PC (NUC)** relié à un écran, une souris, une douchette code-barres et un **Arduino UNO** (USB) équipé d'un lecteur **RFID RC522**.
 
| Broche RC522 | Broche Arduino UNO |
|:---:|:---:|
| 3V3 | 3V3 |
| RST | 9 |
| GND | GND |
| MISO | 12 |
| MOSI | 11 |
| SCK | 13 |
| SDA | 10 |
 
Chaque carte contient un tag RFID au dos (identifiant de la bonne défense) et un code-barres EAN-13 (consultation de la fiche). L'Arduino envoie l'UID de chaque tag sur le port série (9600 bauds), un identifiant par ligne.
 
Schémas, photos et code de l'Arduino : page [Architecture](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Connexion-avec-le-mat%C3%A9riel).
 
---
 
## Structure du projet
 
```text
src/
├── asset/           # Police d'écriture et image de Vuetify
├── components/      # Composants du jeu (timer, dialogue, lecteurs, pop-ups…)
├── img/             # Images du jeu (fond, personnages, zone de texte…)
├── JSON/            # Cartes, détails des cartes, dialogues
├── page/            # Accueil et page de jeu
├── pdf/             # Manuel du démarage du jeu
├── router/          # Routes
├──stores/           # Store Pinia (RFID)
├── App.vue          # <router-view />
└── main.js          # Point d'entrée

```
 
---
 
## Documentation
 
| Page | Contenu |
|---|---|
| [Installation](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Installation-de-l'environnementde-de-travail) | Installer, lancer et déployer le projet |
| [Documentation](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Code) | Fonctionnement du code, composants, JSON |
| [Architecture](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Architecture) | Architecture du projet |
| [Connexion](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Connexion-avec-le-mat%C3%A9riel) | Matériel, branchements, code Arduino |
| [GitHub page](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Mise-en-place-de-la-GitHub-Page) | Mise en place du GitHub page |
| [Scénario](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Mise-en-place-de-la-GitHub-Page) | Solution du scénario |
| [Stand](https://github.com/divtec-cejef/2026-PO-MSC-SecureOpenSpace/wiki/Mise-en-place-du-stand) | Mettre en place le stand |
 
---
 
## Équipe
### Développeur 
- Aedan Bélet 
- Chris Sprunger

### Exploitation 
- Tom Nicoulin
 
## Licence
- JetBrain non-commercial
 
