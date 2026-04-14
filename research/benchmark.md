# Analyse concurrentielle — Curtis

> Benchmark des outils existants de création de J-cards et étiquettes pour cassettes audio, et positionnement de Curtis face à l'offre actuelle.

---

## 1. Contexte du marché

La création de J-cards (jaquettes pliées) et d'étiquettes pour cassettes audio est un besoin de niche, principalement porté par :

- **Créateurs de mixtapes personnelles** (cadeaux, déclarations, autoprod)
- **Petits labels cassette indépendants** (scène tape revival, netlabels, DIY)
- **Artistes en autoproduction** (musique expérimentale, lo-fi, ambient)
- **Collectionneurs et archivistes** (rééditions, documentation)

Le marché est réel mais pulvérisé entre quelques outils web amateurs à semi-pros. **Aucune offre moderne, guidée ou assistée par IA n'existe à ce jour.**

---

## 2. Concurrents analysés

### 2.1 TaperCraft — vhs.texs.org

**Le concurrent le plus sérieux et le plus abouti.**

**Points forts**
- Couverture multi-formats : Cassette, CD, VHS, Betamax, slipcovers, Minidisc, Blu-Ray
- Import playlist Spotify / YouTube via URL
- Support du format standard `.M3U` / `.M3U8`
- Recherche d'albums intégrée
- Division automatique Face A / Face B avec calcul des totaux
- Disposition variable : J-card de 3 à 8 panneaux pliables
- Onglets riches : Texte, Illustration de Couverture, Studio, Autocollants, Superposition, Fond
- Recherche paroles et notes pochette (Discogs)
- Markdown pour blocs de paroles et infos de production
- Intégration lecteur Spotify + Bandcamp
- Interface française native
- Modèle freemium (paywall sur export HD)

**Points faibles**
- **Aucune IA générative** (cover art, palette, stickers, titre)
- **Pas de preview 3D** avant impression
- **UX dense et rustique** : formulaire géant, pas de parcours guidé
- **Design daté** — look "outil amateur" malgré la richesse fonctionnelle
- **Multi-formats = dilution** (aucun format fait excellemment)
- **Pas mobile-first**
- Pas d'onboarding ni de découverte progressive

### 2.2 J-Card Template (ed7n.github.io/jcard-template)

**Le plus sérieux techniquement, orienté privacy.**

**Points forts**
- Open source (GitHub)
- PWA offline — rien n'est envoyé à un serveur (privacy-first)
- Save/load JSON local
- Light/dark mode, UI moderne et sobre
- Personnalisation texte (polices, gras, italique, alignement, couleurs)
- Gestion Face A/B

**Points faibles**
- Pas d'IA, pas d'import playlist, pas de cloud
- Limitation à une page d'impression
- Import d'images complexifié (séparé du JSON)
- Ergonomie : formulaire dense, pas de parcours
- Pas de templates créatifs

### 2.3 J-Card Template (unixispower.gitlab.io/jcard-template)

**Le plus minimaliste, mais aussi le plus pauvre.**

**Points forts**
- Open source (GitLab)
- Simple à prendre en main
- Impression directe

**Points faibles**
- Formulaire très basique : titre, sous-titre, couleurs, tracklist A/B, notes
- Pas de vrai éditeur visuel
- Aucune intégration externe
- Design neutre, sans identité
- Pas de formats cassette spécifiques (C46/C60/C90)

### 2.4 JCardMaker — jcardmaker.com

**Le plus "fun" mais le plus daté esthétiquement.**

**Points forts**
- Gratuit
- Gestion de projets (save/load)
- Stickers intégrés (notamment "Parental Advisory")
- Intégration d'images
- Éditeur de texte avec formatage basique

**Points faibles**
- Polices limitées et datées (Arial, Courier New, Times New Roman)
- Look années 2000 — aucun design system
- Pas d'IA, pas d'import playlist, pas d'export PDF pro
- Pas de preview 3D
- Pas mobile

---

## 3. Tableau comparatif

| Critère | TaperCraft | ed7n | unixispower | JCardMaker | **Curtis** |
|---|:-:|:-:|:-:|:-:|:-:|
| Gratuit | ✅ freemium | ✅ | ✅ | ✅ | ✅ freemium |
| Open source | ❌ | ✅ | ✅ | ❌ | ❌ SaaS |
| Focus 100% cassette audio | ❌ (8 formats) | ✅ | ✅ | ✅ | ✅ |
| Formats C46 / C60 / C90 | Partiel | Partiel | ❌ | ❌ | ✅ |
| Import Spotify / Deezer | ✅ | ❌ | ❌ | ❌ | ✅ |
| Import YouTube / .M3U | ✅ | ❌ | ❌ | ❌ | ✅ (roadmap) |
| **Assistance IA générative** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Preview 3D avant export** | ❌ | ❌ | ❌ | ❌ | ✅ |
| Parcours guidé en étapes | ❌ | ❌ | ❌ | ❌ | ✅ |
| Export PDF avec traits coupe | Partiel (HD payant) | Impression browser | Impression browser | Impression browser | ✅ |
| Design system fort | ❌ | Neutre | ❌ | ❌ daté | ✅ Saville / Rams |
| Mobile-first responsive | ❌ | Partiel | ❌ | ❌ | ✅ |
| Compte utilisateur + cloud | ❌ | ❌ | ❌ | ❌ | ✅ |
| Langue française native | ✅ | ❌ | ❌ | ❌ | ✅ |

---

## 4. Positionnement de Curtis

### 4.1 Ce que Curtis n'invente pas

TaperCraft a prouvé que le marché existe et qu'un outil web d'import de playlist + génération de J-card a sa place. Curtis **assume cet héritage** et ne prétend pas réinventer la roue.

### 4.2 Ce que Curtis apporte

Curtis se différencie par **6 axes complémentaires**, pas par une innovation unique :

1. **Focus radical : 100 % cassette audio.** Aucun autre format. Aucune dilution. Le produit est taillé pour une seule chose, exécutée parfaitement.
2. **Parcours guidé en 5 étapes** — Tracklist → J-card → Sticker Face A → Sticker Face B → Export. Là où TaperCraft propose un formulaire dense de type tableur, Curtis propose une progression claire, linéaire, accessible à un débutant.
3. **Assistance IA générative** — Curtis analyse la tracklist et propose cover art, palette, typographies, stickers, titre. L'utilisateur garde la main, l'IA accélère. Aucun concurrent ne propose cela.
4. **Preview 3D interactive** (Three.js) — Voir la cassette avant d'imprimer, avec la J-card pliée autour et les stickers collés. Aucun concurrent ne propose cela.
5. **Design system éditorial fort** — inspiration Peter Saville (Factory Records) pour l'identité visuelle, Dieter Rams pour l'interface. Là où les concurrents ont un look fonctionnel mais daté, Curtis a une personnalité graphique assumée.
6. **Mobile-first responsive** — possibilité de composer un brouillon sur mobile, reprise sur desktop pour l'édition fine. Aucun concurrent n'a pensé le mobile.

### 4.3 Phrase de positionnement

> **Curtis se veut plus ciblé, mieux organisé, plus simple, plus minimaliste, plus esthétique, plus direct.**
> **100 % cassette, et uniquement cassette audio.**

### 4.4 Pitch de défense devant jury

> *"TaperCraft prouve que le marché existe : 8 formats, import Spotify, M3U, Discogs — un outil puissant. Mais c'est un tableur pour utilisateurs experts. Curtis garde cette puissance, la rend **accessible, guidée, et créative** grâce à l'IA et une UX de 2026. TaperCraft est une boîte à outils ; Curtis est un assistant."*

---

## 5. Ce que Curtis emprunte aux concurrents (good ideas stay)

| Idée | Source | Intégration Curtis |
|---|---|---|
| Import Spotify / YouTube par URL | TaperCraft | ✅ MVP / V1.5 |
| Support `.M3U / .M3U8` | TaperCraft | ✅ roadmap V2 |
| Recherche notes pochette Discogs | TaperCraft | ✅ roadmap V3 |
| Intégration Bandcamp | TaperCraft | ✅ roadmap V3 (scène indé) |
| Freemium avec export HD | TaperCraft | ✅ modèle économique validé |
| Mode PWA offline | ed7n | ✅ roadmap V3 |
| Privacy-first (option cloud / local) | ed7n | ✅ roadmap V3 |
| Stickers pré-définis (ex: Parental Advisory, Limited Edition) | JCardMaker | ✅ MVP |
| Save/load JSON | ed7n | ✅ MVP (via compte) |

---

## 6. Conclusion

Le marché de la J-card cassette existe, avec un leader fonctionnel (TaperCraft) mais sans outil moderne, guidé et assisté. Curtis ne cherche pas à disrupter ce marché mais à **le re-spécifier** : un seul format, un parcours clair, une assistance IA, une identité visuelle forte.

La cible n'est pas l'utilisateur expert qui a ses habitudes sur TaperCraft, mais le **créateur occasionnel** ou le **label indé** qui veut un outil rapide, esthétique, sans courbe d'apprentissage — et qui n'a jamais entendu parler de TaperCraft.

Curtis est un **assistant de création**, pas un **éditeur exhaustif**.
