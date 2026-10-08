# Benchmark — Curtis

> Analyse concurrentielle des outils existants de création de J-cards et étiquettes pour cassettes audio.

## 1. Contexte du marché

La création de J-cards et d'étiquettes pour cassettes audio est portée par une scène variée : créateurs de mixtapes personnelles (cadeaux, déclarations, autoprod), petits labels cassette indépendants (scène tape revival, netlabels, DIY), artistes en autoproduction (musique expérimentale, lo-fi, ambient), collectionneurs et archivistes (rééditions, documentation).

Le marché compte quelques outils dédiés, dont aucun ne fait l'unanimité. Faute de solution dédiée pleinement satisfaisante, la cible se rabat sur des outils généralistes (Canva, Word, MS Paint, parfois Photoshop ou GIMP), au prix de dimensions d'impression hasardeuses et d'un rendu rarement à la hauteur.

## 2. Concurrents

### 2.1 TaperCraft — vhs.texs.org

Le concurrent le plus sérieux et le plus abouti. Parti pris : un outil multi-formats riche, pour utilisateurs expérimentés.

**Points forts.** Couverture multi-formats (cassette, CD, VHS, Betamax, slipcovers, MiniDisc, Blu-Ray). Import playlist Spotify / YouTube par URL. Support `.M3U / .M3U8`. Recherche d'albums intégrée. Division automatique Face A / Face B avec calcul des totaux. J-card pliable de 3 à 8 panneaux. Onglets riches (texte, illustration, autocollants, superposition, fond). Recherche paroles et notes pochette via Discogs. Markdown pour les blocs paroles. Intégration Spotify et Bandcamp. Interface française native. Modèle freemium éprouvé sur la niche.

**Points faibles.** Limitations qui empêchent de créer une J-card sereinement sans la version premium (export HD bridé). UX complexe : formulaire géant, pas de parcours guidé. Pas d'accompagnement à la prise en main ni de découverte progressive. Multi-formats = dilution, aucun format n'est traité avec excellence. Pas mobile-first. Pas d'assistance IA générative. Pas de preview 3D avant impression.

### 2.2 J-Card Template — ed7n.github.io/jcard-template

Le plus sérieux techniquement. Parti pris : open source et respectueux de la vie privée, application web hors-ligne.

**Points forts.** Open source (GitHub). PWA offline — rien envoyé à un serveur. Save / load JSON local. Light / dark mode, interface sobre. Personnalisation texte (polices, gras, italique, alignement, couleurs). Gestion Face A / B.

**Points faibles.** Limitation à une seule page d'impression. Import d'images complexifié (séparé du JSON). Ergonomie dense (formulaire, pas de parcours). Pas de templates créatifs. Pas d'import playlist ni de cloud. Pas d'assistance IA générative.

### 2.3 J-Card Template — unixispower.gitlab.io/jcard-template

Parti pris minimaliste assumé.

**Points forts.** Open source (GitLab). Simple à prendre en main. Impression directe.

**Points faibles.** Pas de vrai éditeur visuel. Pas de support des formats cassette standards (C46 / C60 / C90). Formulaire très basique. Aucune intégration externe.

### 2.4 JCardMaker — jcardmaker.com

Parti pris ludique et accessible, esthétique assumée années 2000 qui parle à une partie de la communauté.

**Points forts.** Gratuit. Gestion de projets (save / load). Autocollants prédéfinis (Parental Advisory et autres). Intégration d'images. Éditeur de texte avec formatage basique.

**Points faibles.** Pas d'export PDF pro (impression browser uniquement). Polices limitées (Arial, Courier New, Times New Roman uniquement). Pas mobile. Pas d'import playlist. Pas d'assistance IA générative. Pas de preview 3D.

## 3. Tableau comparatif

| Critère | TaperCraft | ed7n | unixispower | JCardMaker | **Curtis** |
|---|:-:|:-:|:-:|:-:|:-:|
| Gratuit | freemium | ✓ | ✓ | ✓ | ✓ |
| Open source | ✗ | ✓ | ✓ | ✗ | ✗ (SaaS) |
| Focus 100 % cassette audio | ✗ (8 formats) | ✓ | ✓ | ✓ | ✓ |
| Formats C46 / C60 / C90 | partiel | partiel | ✗ | ✗ | ✓ |
| Import playlist Spotify | ✓ | ✗ | ✗ | ✗ | ✓ |
| Autres imports (Deezer, Bandcamp, YouTube, .M3U…) | ✓ | ✗ | ✗ | ✗ | ✗ |
| **Assistance IA générative** | ✗ | ✗ | ✗ | ✗ | **✓** |
| Parcours guidé en étapes | ✗ | ✗ | ✗ | ✗ | ✓ |
| Export PDF pleine qualité | partiel (HD payant) | impression browser | impression browser | impression browser | ✓ |
| Mobile-first responsive | ✗ | partiel | ✗ | ✗ | ✓ |
| Compte utilisateur + cloud | ✗ | ✗ | ✗ | ✗ | ✓ |
| Langue française native | ✓ | ✗ | ✗ | ✗ | ✓ |

## 4. Positionnement de Curtis

TaperCraft a prouvé que le marché existe et qu'un outil web de génération de J-cards a une vraie place. Curtis assume cet héritage sans prétendre réinventer la roue. Il s'en distingue par deux éléments :

1. **Un outil tout-en-un dédié cassette, droit au but** — parcours guidé en 5 étapes, formats C46/C60/C90 nativement, export PDF A4 prêt à imprimer. Une assistance IA discrète (palette et titre, optionnelle) accompagne le parcours sans jamais l'imposer.
2. **Une direction artistique éditoriale assumée** — inspirée de Peter Saville et Dieter Rams, pensée comme un complément à l'esprit DIY de la culture cassette plutôt qu'une opposition à celui-ci.

À ces éléments s'ajoutent deux choix structurants qui démarquent Curtis du paysage actuel : un focus radical sur la cassette audio (pas de dilution multi-formats) et une interface mobile-first responsive.

## 5. Ce que Curtis emprunte aux concurrents

L'analyse comparative identifie aussi ce qui fonctionne déjà ailleurs. Curtis V1 en reprend deux pratiques : l'import de playlist Spotify par URL, et la persistance des projets, assurée par le compte utilisateur et la sauvegarde automatique. Les autres pratiques observées (imports depuis d'autres services musicaux et fichiers `.M3U`, recherche Bandcamp ou Discogs, mode hors ligne, autocollants prédéfinis) ne sont pas retenues dans le périmètre V1.

## 6. Conclusion

Le marché de la J-card cassette existe — TaperCraft en est la preuve fonctionnelle — mais aucun outil ne propose simultanément un parcours guidé accessible, une assistance créative et des fonctionnalités essentielles sans blocage payant.

Curtis en retient trois choix pour la V1 : un parcours guidé, un export PDF complet sans contrepartie, et une seule fonctionnalité bien exécutée plutôt qu'un éditeur exhaustif.
