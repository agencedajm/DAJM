# AXA, l’expérience RH (version 2026)

Reprise en motion design du film “L’expérience RH… Flashback” réalisé pour la DRH d’AXA France en 2015. La bande-son d’origine (musique et voix off) est conservée telle quelle. L’animation est entièrement refaite et calée sur la voix off.

Pour reprendre le projet dans une nouvelle conversation, lis d’abord `PASSATION.md`.

- `video/AXA_experience_RH_2026.mp4` : la vidéo exportée (1920 × 1080, 25 i/s, 3 min 35).
- `index.html` : la version animée, lisible dans le navigateur (bouton de lancement, pause, curseur, barre d’espace).
- `assets/` : logo AXA vectorisé, portraits extraits du film de 2015, bande-son d’origine.
- `src/` : script d’animation (`main.js`), styles, gabarit, liste des portraits par séquence, transcription horodatée de la voix off.
- `tools/` : build (`build.js`), captures de contrôle (`stills.js`), rendu vidéo image par image (`render.js`), scripts d’extraction du film de 2015 (`extraction/`).

## Principes repris du film de 2015

- Un pictogramme central par axe, les actions en satellites reliées par des traits, les mots-clés flottants en ouverture de chapitre.
- Un code couleur par axe (7 axes, 7 couleurs d’accent).
- Les collaborateurs mis en avant autour de chaque axe, puis réunis dans un mur de portraits final.
- L’objet en lévitation avec son ombre portée.

## Ce qui change

- Univers bleu AXA profond, halos colorés par chapitre, grain léger.
- Barre rouge AXA utilisée comme signature : elle dessine le logo en ouverture, sert de transition entre chapitres et souligne la phrase finale.
- Pictogrammes dessinés au trait, anneaux en rotation, liens animés parcourus par une impulsion.
- Tour de briques en 3D pour les 7 axes, cubes AXA en 3D pour l’organisation.
- Données mises en scène : compteurs (4 équipes HRBP, 2014, classements 12e, 6e et 11e, 8 recrutements), jauge 13 % de télétravail.
- Repère de chapitre permanent (01 à 07) en haut à droite.

## Regénérer

```bash
cd tools && npm install && cd ..
node tools/build.js                                   # assemble index.html
NODE_PATH=$(npm root -g) node tools/stills.js /tmp 40 120   # captures de contrôle
NODE_PATH=$(npm root -g) node tools/render.js video/AXA_experience_RH_2026.mp4 4 25
```

Le rendu demande Playwright avec Chromium et ffmpeg.

## Points à valider avant diffusion

- Droit à l’image : les portraits viennent du film interne de 2015. Leur réutilisation pour présenter l’agence à d’autres clients sort du cadre initial.
- Marque AXA et bande-son : même question pour l’usage en démonstration commerciale, et pour la licence de la musique.
- Typographies : Source Serif 4 et Source Sans 3 (libres). À remplacer par les polices de marque AXA si l’agence en dispose.
