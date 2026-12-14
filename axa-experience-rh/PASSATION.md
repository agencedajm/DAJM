# Passation, AXA l’expérience RH (version 2026)

Ce document reprend tout ce qu’il faut savoir pour continuer le projet dans une nouvelle conversation, sans l’historique de la première. Lis-le en entier avant de toucher au code.

## Le projet en bref

- **Demande.** Reprendre le film “L’expérience RH… Flashback” fait par DAJM pour la DRH d’AXA France en 2015. On garde la bande-son (musique et voix off) et les principes (pictogramme central par axe, actions en satellites, valorisation des personnes, données mises en scène). On refait un motion design moderne, très valorisant pour AXA, avec la barre rouge AXA comme signature. La vidéo sert à présenter le savoir-faire de DAJM à de nouveaux clients.
- **État.** La vidéo est rendue, vérifiée et poussée. `video/AXA_experience_RH_2026.mp4` fait 1920 × 1080, 25 i/s, 214,84 s, 85,7 Mo, H.264 crf 19 et AAC 192 kbit/s.
- **Branche.** `claude/determined-knuth-py1c0k` du dépôt `agencedajm/dajm`. Le reste du dépôt (projet “CRM DAJM” à la racine) n’a rien à voir et n’a pas été touché.
- **Prochaine étape prévue.** Arnaud relit la vidéo et donne des corrections avec timecode. On les applique dans `src/main.js`, on reconstruit, on vérifie par captures, on refait le rendu.

## Les sources d’origine

- Lien pCloud partagé par Arnaud : `https://e.pcloud.link/publink/show?code=kZX3E07ZeHih9evpjW4ka9YOLd6oimaX16ATmVzl5HgKD2QBSmSL`. C’est le dossier “151002”.
- `AXA_PRESENTATION_RH.mp4` (fileid 115345148488, 28 octobre 2015, 214,84 s, 1080p, 23,98 i/s) est la version finale. C’est elle qui sert de référence.
- `AXA_PRESENTATION_RH-V2.mp4` (fileid 115345035236) est une version antérieure, non utilisée.
- Le film source n’est pas dans le dépôt (trop lourd). Pour le retélécharger, passe par l’API publique pCloud (`getpublinkdownload` sur `eapi.pcloud.com`). En session cloud, il a fallu autoriser les hôtes `e.pcloud.link`, `eapi.pcloud.com` et `enyc1.pcloud.com`.

## Ce qui a été extrait du film de 2015

| Élément | Fichier | Méthode |
|---|---|---|
| Bande-son complète | `assets/audio/bande_son_2015.m4a` | `ffmpeg -c:a copy`, aucune retouche |
| Logo AXA | `assets/axa_logo.svg` | lettres vectorisées depuis une image du film (contours OpenCV), barre rouge redessinée en parallélogramme propre, angle 53,56° |
| 94 portraits + photo Top Com | `assets/p/*.webp` | détection de cercles (OpenCV HoughCircles) puis dédoublonnage par hash perceptuel, script `tools/extraction/portraits.py` |
| Répartition des portraits | `src/portraits.json` | groupes orient, anticip, inclus, expert, cif, tube, lead, bien, drh, digit, wall |
| Voix off horodatée | `src/transcription_voix_off.json` | reconnaissance vocale hors ligne (sherpa-onnx, Whisper small, VAD Silero), script `tools/extraction/asr.py` |

La transcription automatique contient des erreurs (“TchabiPi” pour HRBP, “Citemétier” pour sites métiers, “dérache” pour DRH). Elle sert uniquement au calage. Les textes à l’écran viennent des écrans du film de 2015, relevés image par image.

## Comment l’animation marche

Tout est dans `src/main.js` (environ 840 lignes). Le principe tient en trois règles.

1. **Une timeline GSAP en pause.** Rien ne joue tout seul. `render(t)` fait `tl.seek(t)`, affiche les scènes dont la fenêtre contient `t`, place les barres de transition, puis appelle toutes les fonctions ambiantes.
2. **Des fonctions ambiantes `f(t)`.** Les mouvements continus (rotation, flottement, impulsions sur les liens, compteurs) sont des fonctions pures du temps, déclarées avec `ambient(t0, t1, f)`. Elles sont toujours appelées avec `t` borné à `[t0, t1]`. C’est ce qui rend chaque image déterministe, en lecture navigateur comme en rendu image par image.
3. **Une scène, une fenêtre.** `scene(id, t0, t1)` crée un calque affiché seulement entre `t0` et `t1`. Les fenêtres se chevauchent pendant les transitions.

Les transitions entre chapitres sont des volets en diagonale à l’angle de la barre AXA (`wipe`, découpe par `clip-path` en demi-plan, barre rouge de 70 px suivie d’une barre de la couleur du chapitre). À l’intérieur d’un chapitre, on passe d’une sous-scène à l’autre par `xfade`.

Les briques réutilisables sont `title`, `keywords`, `hero` (pictogramme dessiné au trait avec halo, anneaux et ombre), `items` (satellites reliés au centre, avec compteur si `count` est défini), `orbit` et `scatter` (portraits), `photo`, `card`, `box` (boîte 3D en CSS) et `counterText`. La fonction `chapter({...})` assemble un chapitre entier à partir d’un objet de configuration. Pour modifier un chapitre, c’est presque toujours cet objet qu’il faut changer.

Les icônes viennent de Lucide (statiques, injectées au build). Les polices sont Source Serif 4 et Source Sans 3, intégrées en base64.

### Couleurs

- Bleu AXA `#00008F`, rouge AXA `#FF1721`.
- Une couleur d’accent par axe : 01 `#9A7BFF`, 02 `#2BD19A`, 03 `#FF6FAE`, 04 `#33CFFF`, 05 `#FF4B3E`, 06 `#FFB22E`, 07 `#5B8CFF`.

## Le découpage, séquence par séquence

Les temps sont en secondes. La colonne “ligne” renvoie à `src/main.js`.

| Début | Fin | Scène | Ligne | Contenu | Voix off (corrigée) |
|---|---|---|---|---|---|
| 0 | 11,7 | `intro` | 294 | fond blanc, la barre rouge traverse l’écran et devient le logo, “L’expérience RH / Flashback / 2012–2015”, cube 3D AXA France, compteur “4 équipes HRBP” | Depuis 2012, afin d’être au plus proche de l’organisation d’AXA France et des besoins de nos clients internes, la DRH a évolué en créant 4 équipes HRBP. |
| 10,9 | 22,7 | `org` | 375 | phare avec faisceau, trois cartes de directions | Puis une nouvelle direction regroupant culture, innovation et formation, en complément des directions du développement social et de l’administration du personnel. |
| 21,9 | 33,3 | `blk` | 400 | tour 3D de 7 briques (les 7 axes) surmontée du cube AXA, travelling avant | Par leur nombre de projets, les équipes RH ont répondu aux attentes de leurs clients et contribué à la transformation de l’entreprise. |
| 32,4 | 48,7 | `c1` | 468 | 01 Orientation client, fauteuil et couronne, 3 actions, portraits | Le client est placé au cœur de la stratégie. Le programme Esprit de service… séminaires chaîne de la valeur, formations digitales ou présentielles. |
| 47,9 | 64,5 | `c2` | 479 | 02 Compétences et talents, télescope, 4 actions | Avec le digital et les nouveaux comportements clients, de nouvelles compétences émergent… sites métiers, recrutement ou démarches compétences. |
| 63,7 | 70,8 | `c3` | 490 | 03 Diversité et expertises, diamant et ellipses en orbite | Chez AXA, ce sont les compétences qui comptent… |
| 70,0 | 78,6 | `c3a` | 514 | marque employeur, trophée, compteurs 12e, 6e, 11e, photo Top Com | De nombreux prix récompensent les actions en faveur de notre marque employeur. |
| 77,8 | 90,6 | `c3b` | 535 | entreprise inclusive, fleur, 7 actions | Une entreprise inclusive tournée vers le bien-être des collaborateurs, des plus jeunes aux plus seniors. |
| 89,8 | 104,8 | `c3c` | 547 | diversité des expertises, mégaphone, compteur “8 recrutements” | Nous encourageons l’évolution et le renforcement des expertises… |
| 104,0 | 118,4 | `c4` | 564 | 04 Apprentissage, compteur “2014”, bloc Culture & Innovation Formation, anneau de 11 portraits | En 2014, la direction culture, innovation et formation a été créée pour accompagner la transformation digitale. |
| 117,6 | 134,7 | `c4b` | 604 | modes de formation, fiole, 7 actions, bandeau défilant, citation | Les modes de formation innovants… Chacun est acteur du changement et de sa propre évolution. |
| 133,9 | 148,4 | `c5` | 630 | 05 Leadership, montagne et drapeau, portraits dispersés | Développer le leadership à tous les échelons… |
| 147,6 | 158,2 | `c5b` | 651 | managers ouverts et connectés, reine d’échecs et ondes wifi | Les leaders de demain doivent aussi être des managers ouverts et connectés. |
| 157,4 | 172,8 | `c6` | 665 | 06 Modes de travail, horloge, 4 moteurs du changement | L’avènement des générations Y et Z, les nouveaux usages, de nouveaux modes et environnements de travail. |
| 172,0 | 187,4 | `c6b` | 686 | bien-être au travail, poignée de main, jauge 13 % | La DRH veille à la qualité de vie au travail, 13 % des collaborateurs de la DRH bénéficient du télétravail. |
| 186,6 | 199,7 | `c7` | 707 | 07 DRH moderne, ventilateur et personnes, 8 actions, 14 portraits | Nous sommes reconnus comme une DRH engagée, en mouvement, qui accompagne le business. |
| 198,9 | 206,5 | `c7b` | 722 | DRH réactive, réveil | Nous sommes une DRH réactive. |
| 205,7 | 212,5 | `outro` | 736 | mur 3D de portraits (13 × 7), “Ensemble, poursuivons l’expérience RH AXA”, soulignement rouge | Ensemble, poursuivons l’expérience RH AXA. |
| 211,6 | fin | `end` | 772 | fond blanc, logo, “L’expérience RH” | musique |

Le repère 01/07 en haut à droite est visible de 33,2 à 205,6 s (ligne 783). La signature “L’expérience RH” en bas à gauche disparaît de 124,6 à 134,8 s pour laisser la place au bandeau et à la citation.

## Régénérer

```bash
cd axa-experience-rh/tools && npm install && cd ..
node tools/build.js                                          # assemble index.html à partir de src/ et assets/
NODE_PATH=$(npm root -g) node tools/stills.js /tmp/st 40 120 # captures de contrôle aux temps donnés
NODE_PATH=$(npm root -g) node tools/render.js video/AXA_experience_RH_2026.mp4 4 25
```

- Il faut Node, Playwright avec Chromium et ffmpeg. Sur Mac, `brew install node ffmpeg`, puis `npx playwright install chromium` si Playwright ne trouve pas de navigateur.
- Le rendu complet a pris 10 min 14 s avec 4 workers (environ 300 ms par image et par worker). Pour un extrait, utilise `FROM` et `TO` en numéros d’image, par exemple `FROM=1000 TO=1100 node tools/render.js /tmp/test.mp4 4 25`.
- `index.html` s’ouvre aussi directement dans le navigateur, avec un bouton de lancement, un curseur et la barre d’espace. C’est le moyen le plus rapide de vérifier un réglage.
- Ne modifie jamais `index.html` à la main. Il est régénéré par `build.js` à partir de `src/template.html`.

### Méthode de contrôle utilisée

Après chaque modification, prendre des captures aux temps concernés avec `stills.js`, les assembler en planche (`ffmpeg … hstack/vstack`) et les regarder. Vérifier aussi la console, `stills.js` affiche les erreurs JavaScript. Sur la vidéo finale, extraire quelques images avec `ffmpeg -ss <t> -i video.mp4 -frames:v 1`.

## Les pièges déjà rencontrés

- **Un état qui reste après un retour en arrière.** Une fonction ambiante qui n’est appelée que dans sa fenêtre laisse son dernier état affiché. D’où la règle de toujours l’appeler avec `t` borné. Les éléments qui apparaissent (impulsions sur les liens, ondes) sont multipliés par `prog()` pour démarrer à zéro.
- **GSAP et le CSS se marchent dessus.** Ne mets pas de `transform` en CSS sur un élément animé par GSAP (cas de `.kw`). Une fonction ambiante qui écrit `opacity` écrase l’opacité animée par GSAP, donc utilise `rotate`, `scale` ou `translate` en CSS séparé.
- **Un compteur à zéro.** Teste `d.count != null`, pas `if (d.count)`.
- **Les libellés coupés au bord.** Les réglages de `layout()` par défaut sont `rx 440`, `bulge 60`, `span 560`, `gap 210`, `dy 20`, et les libellés font 370 px de large. Les chapitres chargés ont leurs propres réglages (`c3a`, `c7`).
- **Les images locales en rendu.** Playwright doit ouvrir `index.html` par `goto` sur une URL `file://`. Avec `setContent`, les images ne chargent pas.

## Ce qui reste ouvert

- **Droit à l’image.** Les portraits viennent du film interne de 2015. Les montrer à des prospects sort du cadre initial. Il faut l’accord d’AXA, ou flouter ou remplacer les visages.
- **Marque AXA et musique.** Même question pour l’usage en démonstration commerciale, et vérifier la licence de la musique.
- **Typographies.** Les polices AXA d’origine ne sont pas disponibles ici. Si DAJM les a, il faut les placer dans `src/` et changer les déclarations dans `tools/build.js` et `src/style.css`.
- **Page de relecture.** Une page privée de relecture sur claude.ai (lecteur vidéo + un bloc par séquence pour commenter) était en préparation. Seules les images de séquence sont prêtes, dans `review/img` (nommées par seconde, `t40.jpg` pour 40 s). Le proxy 720p n’est pas versionné. Pour le recréer : `ffmpeg -i video/AXA_experience_RH_2026.mp4 -vf scale=1280:720 -c:v libx264 -preset slow -crf 23 -c:a aac -b:a 128k -movflags +faststart review/video_720p.mp4` (23 Mo).

## Préférences d’Arnaud à respecter

Réponses en français, directes et concises, sans complaisance. Pas de visuel sans demande explicite. Pas de tiret cadratin, pas de deux-points ni de point-virgule en milieu de phrase. Typographie française (espace insécable avant %, virgule décimale, guillemets “ ”). Ses préférences complètes sont dans ses réglages Claude, la nouvelle conversation les reçoit automatiquement.

## Message pour démarrer la nouvelle conversation

> Lis axa-experience-rh/PASSATION.md en entier. C’est la passation d’un motion design AXA refait à partir d’un film de 2015. Ensuite, j’ai des corrections à te donner avec leur timecode.
