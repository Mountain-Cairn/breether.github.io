<img width="1254" height="1254" alt="Breether" src="https://github.com/user-attachments/assets/0ef3c096-687e-44fd-9456-bfbeed2e3aad" />


# [Breether](https://mountain-cairn.github.io/breether.github.io)

Site vitrine qui reprend l'UI exacte de **Breezy Weather** en design **Material 3 Expressive**.

## Design
- Thème Material 3 (couleurs extraites du fork [Mountain-Cairn/breezy-weather-desktop](https://github.com/Mountain-Cairn/breezy-weather-desktop)) : primary `#205DAF`, secondary `#00677E`, tertiary `#775A00`, background/surface `#FDFBFF`, surfaceVariant `#DCE1FC`.
- Cartes Material (rayon ExtraLarge 28dp, élévation, bordure outline très légère).
- Écran d'accueil : ville, heure de rafraîchissement, température géante, ressenti, plage jour/nuit.
- Cartes : prévisions horaires (défilement horizontal), prévisions quotidiennes (liste), qualité de l'air (cercle de progression IQA), alertes, astronomie (lever/coucher soleil, phase lune), vent, humidité, pression, UV, visibilité, précipitation.
- Thème clair / sombre, changement de ville, actualisation.
- Icônes météo SVG inline (hors ligne, aucune requête réseau).

## Fichiers
- `index.html` — structure et icônes SVG.
- `css/style.css` — variables couleur Material 3 et composants.
- `js/app.js` — données de démo, rendu et interactions.

## Aperçu
Ouvrez `index.html` dans un navigateur, ou déployez sur GitHub Pages (ce dépôt est `breether.github.io`).
