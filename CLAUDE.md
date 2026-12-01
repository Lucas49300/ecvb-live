# ECVB LIVE CONTROL — contexte du projet (à lire en premier)

## Qui je suis et comment m'accompagner
- Je suis bénévole au club de volley **ECVB Loisirs** et **débutante en développement**.
- Réponds **en français**, de façon simple et directe.
- **Avance une étape à la fois** : une seule manipulation par message, puis attends ma confirmation. Quand ça va trop vite, je suis perdue.
- Pour chaque manipulation, dis précisément où cliquer. N'hésite pas à me demander une capture d'écran.
- Avant de livrer, teste ce que tu peux (vérification de la syntaxe, rendu dans un navigateur headless avec Firebase simulé).

## Le but du projet
Diffuser les matchs du club sur **Twitch** avec **deux téléphones**, sans ordinateur, sans OBS et sans abonnement payant :
- **Téléphone 1 (iPhone, il filme)** : l'appli **Moblin** (gratuite, iOS) diffuse sur Twitch. Un **widget « Navigateur »** affiche notre page `overlay.html` par-dessus la caméra.
- **Téléphone 2 (télécommande, iPhone ou Android)** : notre page web `remote.html`, qui pilote le score, les scènes et les infos.
- Les deux communiquent en temps réel via **Firebase Realtime Database** (offre gratuite Spark).

## Architecture (site statique, sans étape de build)
```
remote.html ──write──▶ Firebase RTDB  matches/{matchId} ──onValue──▶ overlay.html (dans Moblin)
```
- Le **matchId** est une chaîne aléatoire de 24 caractères. Il est passé dans l'URL : `#m=…`. Ce lien secret sert de clé d'accès.
- Le SDK Firebase est chargé depuis le CDN gstatic, en version 10.12.2, avec des imports dynamiques (voir `config.js` → `SDK`).
- Le QR code utilise `qrcode-generator@1.4.4` depuis jsDelivr.
- Les polices viennent de Google Fonts : Barlow Condensed pour les titres, Inter pour le texte.

### Fichiers
| Fichier | Rôle |
|---|---|
| `index.html` | Accueil. Si le téléphone connaît déjà le lien du club (localStorage `ecvb-last-match`), il ouvre **directement** la télécommande (sauf avec `?choisir`). Sinon : champ « colle le lien du club ». « Options avancées » : créer le lien du club (1ʳᵉ fois) ou générer un nouveau lien |
| `remote.html` | Télécommande PWA, 3 onglets : **Score** / **Scènes** / **Infos match**. Feuille « Relier les téléphones » (QR et lien de l'overlay et de la télécommande), feuille « Corriger le score » |
| `overlay.html` | Overlay 1280×720, fond transparent, mis à l'échelle de la fenêtre. Scènes plein écran ou sur la caméra |
| `config.js` | Configuration Firebase, `defaultState()`, règles du volley `addPoint()`, `SCENES`, utilitaires |
| `style.css` | Variables de couleurs, texture bordeaux, ballons en filigrane |
| `regles-firebase.json` | Règles RTDB avec validation des données (à copier-coller dans la console Firebase → Realtime Database → Règles) |
| `sw.js` | Service worker : met le site en cache pour que l'appli s'ouvre même avec un réseau faible (réseau d'abord, cache en secours). Changer `VERSION` pour vider le cache |
| `manifest.json`, `icon-*.png`, `logo.png` | PWA et logo du club (détouré) |

### Modèle de données : `matches/{matchId}`
```js
{
  scene: "attente" | "live" | "timeout" | "setbreak" | "tech" | "merci",
  score: { a, b, setsA, setsB, set, serve: "A"|"B", bestOf: 3|5, prev: [[25,21],…], over },
  info: { teamA, teamB, logoB /* dataURL ou null */, competition, gym, nextMatch, social,
          kickoff /* timestamp ms, 0 = masqué */, partners: [{ name, logo? /* dataURL webp ≤480×240 */ }] },
  overlay: { online, at }  // écrit par overlay.html (présence + onDisconnect), affiché dans la télécommande
  updatedAt
}
```
- Règles du volley : 25 points avec 2 points d'écart, 15 au set décisif, en 3 ou 5 sets. Codées dans `addPoint()`.
- Le score est modifié avec `runTransaction` (fonction `changeScore()` dans remote.html) : deux télécommandes peuvent marquer en même temps sans perdre de point.
- L'historique « Annuler » est gardé localement dans la télécommande (100 états maximum).
- Les logos sont réduits côté navigateur (canvas) et stockés en dataURL dans la base. **Firebase Storage n'est pas utilisé**, car il demande le forfait payant Blaze.

### Règles de sécurité RTDB
Lecture et écriture interdites partout, sauf sur `matches/$matchId` quand l'identifiant fait entre 20 et 40 caractères. Il est impossible de lister les matchs.
Depuis le 01/12/2026, `regles-firebase.json` valide aussi la forme des données (champs autorisés, nombres bornés, textes ≤ 100–150 caractères, logos ≤ 500 Ko, 20 partenaires max). **Si un nouveau champ est ajouté au modèle, il faut l'ajouter aussi dans les règles**, sinon l'écriture est refusée.

## Ce qui est en place et fonctionne (testé le 01/12/2026)
- **Firebase** : projet `ecvb-live-control`, base dans `europe-west1` (Belgique), offre Spark. La configuration est dans `config.js`.
- **Hébergement** : **GitHub Pages**, dépôt public https://github.com/Lucas49300/ecvb-live (branche `main`, racine), adresse **https://lucas49300.github.io/ecvb-live/**. Mise à jour : `git push` sur `main` → le site est republié tout seul en 1 à 2 minutes. GitHub met les pages en cache jusqu'10 minutes : après une mise à jour, attendre ~10 min puis fermer et rouvrir Moblin.
  - Ancien hébergement : Netlify (https://ecvb-live.netlify.app), abandonné le 01/12/2026 à cause du badge « Powered by Netlify » imposé en gratuit. À supprimer une fois la migration validée en live.
- **Moblin** (en français sur l'iPhone) :
  - stream « ECVB Twitch » → Moblin → Twitch, en direct par RTMP, 720p / 30 i/s ;
  - widget « Overlay ECVB » de type Navigateur, URL `https://lucas49300.github.io/ecvb-live/overlay.html#m=…`, réglage « Base FPS » à 15, 1280×720, ajouté aux scènes « Arrière » et « Avant » ;
  - les enregistrements de test (bouton « Enregistrer ») vont dans ⚙️ → Enregistrements, pas dans la pellicule.
- **Twitch** : chaîne `LoisirsECVB`. La clé de stream est dans Moblin. **Ne jamais demander la clé.**

## Identité visuelle (validée)
- Couleurs : fond **bordeaux texturé** (`#2b0b10`, halo rouge en haut à gauche, rayures fines), rouge maillot `#d7192a` pour les accents, blanc. Ballons de volley en filigrane (icône style Lucide).
- **Refusé par l'utilisatrice** : le gris ou noir « brut », les traits rouges en biais, la barre rouge en haut des écrans, l'étiquette « EN DIRECT ».
- Le logo adverse est souvent indisponible : tout doit fonctionner sans lui.
- Partenaires : un logo ou un simple nom. Ils défilent dans un bandeau « Merci à nos partenaires ». **Jamais pendant « Match en direct » ni « Temps mort »** (décidé le 01/12/2026) : seulement sur les écrans plein écran (attente, pauses, fin). Défilement sans fin à vitesse constante (`fitMarquees()` dans overlay.html). L'écran de pause alterne partenaires et score (cycle de 24 s).
- **Transitions (choisies le 01/12/2026) : « Lamelles »** — 6 bandes verticales bordeaux tombent, le logo apparaît au centre, la scène change dessous, puis les bandes glissent vers le bas (~2 s) et les éléments arrivent un par un. Entre « Match en direct » et « Temps mort », pas de lamelles : seul le bandeau s'ouvre/se ferme depuis le centre. Code : `syncScene()` / `lamelles()` / `enter()` dans overlay.html ; la scène affichée (`shown`) peut être en retard sur `state.scene` le temps d'une transition. Écartés : volet, ballon, fondu, et un fond 3D de vestiaire.

## Problèmes connus / pièges
- **Badge « Powered by Netlify »** : depuis août 2026, Netlify l'injecte sur toutes les pages des projets gratuits (y compris overlay.html, donc visible sur le stream). Non désactivable en gratuit → d'où la migration vers GitHub Pages (faite le 01/12/2026).
- **Animations saccadées ou invisibles dans Moblin** : le widget Navigateur ne capture la page que quelques fois par seconde. Réglage du widget : « Base FPS » (1 à 15) → mettre 15. Le mode du widget doit être celui qui rafraîchit l'image en continu (pas « audio seulement »). Concevoir les animations pour qu'elles restent lisibles à 10–15 i/s.
- Sur iPhone, Safari et l'app ajoutée à l'écran d'accueil ont chacun leur **propre localStorage**, donc « Reprendre » peut être vide. C'est pour ça que le champ « coller un lien » existe sur l'accueil.
- **Un seul lien pour le club** (décidé le 01/12/2026) : on enchaîne les matchs avec « Nouveau match » (onglet Score), qui remet à zéro sans changer de lien. Le lien n'est **jamais** écrit dans le code (le dépôt est public et le lien sert de mot de passe) : chaque téléphone le mémorise à la première ouverture.
- « Générer un nouveau lien » (feuille « Relier les téléphones » → Options avancées, ou accueil `?choisir`) : seulement si le lien a fuité ou pour un 2ᵉ terrain. Il ouvre `remote.html#m=NOUVEAU&copie=ANCIEN` ; `createMatch()` recopie notre équipe, compétition, gymnase, réseaux, partenaires et format (3/5 sets), puis affiche le lien overlay à recoller dans Moblin.
- Après une mise à jour du site, il faut fermer et rouvrir Moblin pour recharger l'overlay.
- Sur le PC de l'utilisatrice (box à la maison), le site renvoie `ERR_SSL_PROTOCOL_ERROR`. C'est probablement l'analyse HTTPS de l'antivirus. Pas bloquant.
- Il n'y a pas de test automatisé dans le dépôt : tester avec un serveur local et un faux module Firebase (`onValue`, `update`, `set`, `runTransaction`, `onDisconnect`, `serverTimestamp`) chargé à la place de `SDK`. Attention : en Chrome headless avec `--virtual-time-budget`, les animations (Web Animations) n'avancent pas et les transitions restent bloquées : tester en temps réel.

## Idées pour la suite (non faites)
1. Compositions d'équipes (joueurs et numéros) et une scène « Présentation des équipes ».
2. Message personnalisé (bandeau texte) depuis la télécommande.
3. Écran « Résultat du set » automatique à la fin d'un set.

## Maquettes de référence
Canevas Claude Design « ECVB Live Control — Maquettes » (https://claude.ai/artifact/HttgxbR8V8r7cEL9qrSHHY) : overlays Live, Pause, Attente, Merci, et télécommande Score, Scènes, Infos.
