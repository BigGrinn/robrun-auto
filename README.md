# ROB RUN : calculateur de peine automatique

Site statique (HTML/JS, aucun serveur). Le joueur partage la fenêtre du jeu ; le site lit l'écran dans le navigateur et remplit le calculateur.

## Lu automatiquement
- Argent des coffres (montant en haut du panneau), espèces du bureau de blanchiment, compte bancaire
- Peine actuelle (écran Autorité)
- Maison (titre du plan, ou couleur sur « Parcelle de terrain ») et clôture
- Meubles et véhicules (titre du panneau)

## À la main pour l'instant
Recherches de Lenny, améliorations de voiture, fusibles et sécurité, dette de Lenny.

## Lancer en local
```
python3 -m http.server 8765
```
puis ouvrir http://localhost:8765 (le partage d'écran demande http://localhost ou https).

## Tests
Captures dans `test/caps/` (non versionnées), puis :
```
GROOT=$(npm root -g) node test/detect.mjs   # reconnaissance écran par écran
GROOT=$(npm root -g) node test/e2e.mjs      # faux partage d'écran de bout en bout
```

OCR : Tesseract.js (Apache-2.0), fichiers dans `vendor/tesseract/`.

## Crédits

- Icônes des livraisons et des biens (`assets/icons.webp`, `assets/base.webp`) : [robruncalc.com](https://robruncalc.com/fr/). Les icônes du fil barbelé et les polaroïds (`assets/cards/`) sont découpés dans des captures du jeu.
- Icônes des cargaisons (`assets/cargo.webp`), valeurs des cargaisons, places des rayonnages, des voitures et fusibles des bâtiments : [robrun.info](https://robrun.info/fr/).
- Images du jeu : ROB RUN © Kefir. Outil de fan non officiel.

## Mise à jour du site

Avant chaque commit, lancer `python3 tools/version.py` : il ajoute un numéro de version aux fichiers chargés par le site, pour que les navigateurs prennent tout de suite la nouvelle version.
