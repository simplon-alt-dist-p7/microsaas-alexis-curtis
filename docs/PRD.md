# PRD — Curtis

> Product Requirements Document (lean).

## 1. Problème

**Jobs To Be Done :**

> *Quand je finalise une mixtape cassette, je veux concevoir J-card et stickers en quelques minutes, pour que l'objet reflète le soin que j'ai mis à la tracklist.*

Le rituel mixtape ne s'arrête pas à la sélection des titres : il continue dans l'objet — pochette, étiquettes, typographie, papier. Or les outils disponibles aujourd'hui (TaperCraft, J-Card Template, JCardMaker, bricolage Word / Photoshop / Canva) sont denses, datés, ou pensés pour des experts. Le rapport temps passé / qualité du résultat reste systématiquement défavorable.

**Verbatim cible :**

> *« I literally can't make and print j-cards right cuz i always get the dimensions off or something. I'm a total noob when it comes to photoshop and gimp as well. »*
>
> *Trad. : « Je n'arrive littéralement pas à concevoir et imprimer des J-cards correctement, je me trompe toujours sur les dimensions ou quelque chose comme ça. Je suis complètement débutant avec Photoshop et GIMP. »*
>
> — OP du thread r/cassetteculture *j-card printing 4 dummies?* (cf. [`recherche-jtbd.md`](./recherche-jtbd.md), source 4)

L'incapacité d'obtenir un résultat propre faute d'outils accessibles, et l'écart qui en résulte entre le soin investi dans la tracklist et l'amateurisme du visuel final, sont précisément la friction que Curtis cherche à supprimer.

## 2. Cible

La cible de Curtis est documentée dans [`recherche-jtbd.md`](./recherche-jtbd.md) (5 sources) et son panorama marché dans [`benchmark.md`](./benchmark.md) section 1. La présente section synthétise les profils que la conception de la V1 garde en ligne de mire.

**Tranche d'âge** : 25 à 65 ans. Au-delà de l'âge, deux ressorts générationnels coexistent sur le même besoin fonctionnel :

- **25-35 ans** — redécouvrent la cassette via le revival indé (Bandcamp, friperies, scène lo-fi).
- **45-65 ans** — mémoire physique de la cassette (adolescence années 80-90), soit qu'ils renouent par nostalgie active, soit qu'ils n'ont jamais arrêté.

### Profils visés

**Créateurs de mixtapes personnelles** (cible cœur)
- Contexte : cadeau intentionnel, à forte charge symbolique (anniversaires, déclarations, déménagements, etc.).
- Maîtrise graphique : nulle à amateur. Se rabattent sur Canva, Word ou MS Paint faute d'outil dédié accessible (cf. `recherche-jtbd.md`, sources 3 et 4).
- Frustration : dimensions à l'impression hasardeuses, look amateur, plusieurs heures pour un résultat insatisfaisant.
- Bénéfice Curtis : **déblocage** — rend possible un livrable propre qui ne l'était pas sans formation graphique.

**Artistes et musicien·nes en autoproduction**
- Contexte : tirages limités diffusés sur Bandcamp et en concert (cf. `recherche-jtbd.md`, source 1).
- Maîtrise graphique : possèdent souvent Illustrator ou Photoshop, mais ces outils sont disproportionnés pour une J-card unique.
- Besoin spécifique : maintenir une cohérence visuelle d'une sortie à l'autre.
- Bénéfice Curtis : **gain de temps** et **cadre de cohérence**.

### Traits communs

- Mélomanes, achètent encore des supports physiques (vinyle, cassette, CD).
- Valorisent l'objet, l'intentionnalité du geste, le temps investi.
- Cherchent un outil rapide, guidé, esthétique, qui livre un résultat imprimable du premier coup.

### Verbatim représentatif

> *« Making someone a mixtape in 2026 is one of the most romantic, thoughtful, personal gestures you can make. It says: I spent actual time on this, for you. »*
>
> *Trad. : « Offrir une mixtape à quelqu'un en 2026 est l'un des gestes les plus romantiques, attentionnés et personnels qui soient. Cela dit : "J'ai pris du temps pour ça, pour toi." »*
>
> — 80sBaby, *The Cassette Tape Comeback: Why Gen Z Is Making Mixtapes In 2026* (cf. [`recherche-jtbd.md`](./recherche-jtbd.md), source 2)

### Public élargi

Curtis étant fonctionnellement universel pour qui veut produire une J-card de cassette audio, d'autres profils en bénéficient sans être au centre de la conception V1 :

- Labels cassette indépendants
- Pédagogues, animateurs radio, collectifs culturels
- Collectionneurs et archivistes — pour la création de J-cards de rééditions ou de documentation ; la restauration de J-cards existantes scannées est planifiée dans une séquence ultérieure

La V1 cible en priorité les deux profils décrits plus haut. Les cas d'usage spécifiques de ces publics élargis (multi-utilisateur en temps réel, import de J-cards scannées, mode atelier didactique…) ne sont pas optimisés en V1 — cf. section 6 (Hors-périmètre).

## 3. Proposition de valeur unique

Curtis transforme une tracklist en J-card et stickers de cassette prêts à imprimer en quelques minutes, sans formation graphique, grâce à un éditeur visuel guidé et une assistance IA qui s'inspire de la musique elle-même.

Trois éléments la distinguent de l'offre existante (cf. [`benchmark.md`](./benchmark.md), section 4.2) :

1. **Assistance IA générative à partir de la tracklist** — Curtis propose cover art, palette, typographies et stickers en analysant la musique. Aucun concurrent identifié ne le propose.
2. **Preview 3D interactive avant export** — visualisation de la cassette finie, J-card pliée et stickers collés, avant impression. Aucun concurrent identifié ne le propose.
3. **Design system éditorial assumé** — direction artistique inspirée de Peter Saville (Factory Records) et Dieter Rams (Vitsœ), là où les concurrents ont un look fonctionnel mais daté.

## 4. Fonctionnalité principale (V1)

**Éditeur visuel de J-card et stickers pour cassette audio, assisté par IA, avec export PDF prêt à imprimer.**

### Parcours utilisateur

Cinq étapes linéaires, traversées dans l'ordre :

1. **Tracklist** — saisie manuelle (titre, artiste, durée) ou import depuis un service de streaming ou de partage musical (Spotify, Bandcamp, SoundCloud, Mixcloud, Deezer, Apple Music, Qobuz…). La sélection précise des API intégrées en V1 sera arbitrée en Phase 2 selon leur faisabilité technique (disponibilité d'API publique, quotas) et leurs conditions d'utilisation — ce point est tracé dans les hypothèses et risques (section 7).
2. **J-card** — édition visuelle de la jaquette pliée avec assistance IA (cover art, palette, typographies, titre suggéré).
3. **Sticker Face A** — composition de l'étiquette autocollante de la face A.
4. **Sticker Face B** — idem pour la face B.
5. **Export PDF** — fichier prêt à imprimer (traits de coupe, lignes de pliage, optimisation A4).

### Caractéristiques techniques V1

- Support des formats cassette standards : **C46, C60, C90**.
- Export PDF imprimable avec **traits de coupe** et **lignes de pliage** précis.
- **Optimisation A4** : Curtis place automatiquement le maximum d'exemplaires (J-card + stickers) sur une seule feuille A4, pour économiser le papier et limiter les chutes — principe d'éco-conception assumé.
- Interface **mobile-first responsive** : composition d'un brouillon sur mobile, reprise sur desktop pour l'édition fine.
- **Compte utilisateur + sauvegarde cloud** : reprise inter-sessions des projets, dans la limite d'un quota compatible avec le free-tier d'infrastructure (à calibrer en Phase 2). Le quota étendu sera proposé comme avantage des comptes pro dans une séquence ultérieure.
- **Recommandations d'impression** : à l'écran d'export, Curtis suggère un grammage adapté (J-card / stickers), des types de papier (photo brillant, mat, autocollant) et des références d'étiquettes du marché compatibles avec les dimensions de l'export. La sélection interactive et la prévisualisation des rendus selon le papier sont planifiées dans une séquence ultérieure.

### Assistance IA en V1 — principe « l'IA accélère, l'utilisateur garde la main »

- Suggestion de palette de couleurs cohérente avec la tracklist.
- Proposition optionnelle de titre de mixtape.

L'enrichissement IA (cover art génératif, stickers IA, suggestions typographiques) est planifié dans une séquence ultérieure.

L'utilisateur peut accepter, ajuster ou refuser chaque proposition. Aucune génération n'est imposée — Curtis reste un outil, pas un automate.

## 5. Métriques de succès

Trois métriques observables, mesurables dès la mise en ligne de la V1 :

1. **Taux de complétion du parcours** — proportion des projets démarrés (étape 1 « Tracklist » initiée) qui aboutissent à un export PDF (étape 5). Un faible taux signale une friction dans le parcours guidé. C'est la métrique cœur de l'utilité produit.

2. **PDF exportés par utilisateur actif mensuel** — nombre moyen d'exports par utilisateur qui se connecte au moins une fois dans le mois. Mesure l'usage répété (une cassette ≈ un PDF) ; un usage répété valide que Curtis devient un outil intégré aux rituels de la cible.

3. **Time-to-first-print** — délai médian entre la création du compte et le premier export PDF. Cohérent avec la promesse JTBD (« en quelques minutes »), cette métrique valide que l'onboarding et le parcours guidé tiennent la promesse de rapidité.

Les seuils cibles (par ex. taux de complétion ≥ X %, time-to-first-print ≤ Y minutes) seront calibrés après une période d'observation initiale et n'apparaissent pas en V1 du PRD pour éviter les projections non fondées.

## 6. Hors-périmètre

Cette section liste ce que Curtis ne fait pas et ne prévoit pas de faire, ni en V1 ni dans aucune séquence ultérieure planifiée. Les fonctionnalités prévues mais non livrées en V1 (assistance IA enrichie, imports musicaux additionnels, preview 3D, dashboard et partage, archivage, impression et livraison…) relèvent de séquences ultérieures et ne sont pas détaillées ici.

- **Génération de musique** — Curtis travaille à partir d'une tracklist existante. Aucune fonctionnalité de composition, mixage ou mastering.
- **Autres formats supports** — pas de J-card ou packaging pour vinyle, CD, MiniDisc, DAT, K7 vidéo. Curtis est strictement cassette audio.
- **Mode atelier multi-utilisateur en temps réel** — collaboration simultanée sur un même projet (classes, groupes pédagogiques). Cas d'usage hors cible de la conception Curtis.

## 7. Hypothèses et risques

### Hypothèses à valider

1. **Persistance du revival cassette** — la scène cassette continue d'être active et la cible continue de produire des mixtapes en quantité suffisante pour soutenir un Micro-SaaS. Étayée par [`recherche-jtbd.md`](./recherche-jtbd.md) (rapport mensuel Bandcamp 2026, article 80sBaby, communauté Reddit avec engagement massif). À surveiller dans la durée.

2. **Accessibilité prioritaire pour la cible** — la cible préfère un outil simple et guidé, qui livre rapidement, à un outil exhaustif et complexe. Étayée par les sources 3, 4 et 5 de `recherche-jtbd.md` (frustration explicite face aux outils pro, succès massif d'un outil daté mais accessible).

3. **Acceptation d'un modèle freemium** — la cible accepte de payer pour des fonctionnalités premium (export HD, pack stickers, IA sans quota…). Étayée partiellement par [`benchmark.md`](./benchmark.md) (TaperCraft applique déjà un freemium accepté par sa base utilisateur).

4. **Niche profitable à petite échelle** — un marché de niche, avec coûts d'opération minimes (free-tier intégral en V1), peut soutenir le produit même sans volume massif. À vérifier au lancement.

### Risques et mitigations

1. **APIs des services musicaux** — disponibilité, conditions d'utilisation, rate limits, ou abandon de l'API par le fournisseur. Certains services (Bandcamp notamment) ne disposent pas d'API publique officielle.
   - *Mitigation :* la saisie manuelle de tracklist reste le filet de sécurité quel que soit le service. Architecture multi-fournisseurs pour ne dépendre d'aucun service unique. Sélection finale empirique en Phase 2.

2. **Coûts et quotas des fournisseurs IA** — Gemini Flash, Pollinations, Cloudflare Workers AI ont des quotas free-tier qui peuvent évoluer. Une montée en charge pourrait basculer Curtis hors du free-tier.
   - *Mitigation :* architecture qui permet de switcher de fournisseur IA. Dégradation gracieuse si quota atteint (l'utilisateur garde la main, l'IA devient simplement indisponible temporairement plutôt que de bloquer le parcours).

3. **Pivot d'un concurrent existant** — TaperCraft (ou un autre) pourrait introduire de l'IA, un parcours guidé ou une preview 3D, neutralisant les différentiels uniques.
   - *Mitigation :* exécution rapide pour occuper le territoire avant qu'il ne soit comblé. Le **design system éditorial fort** (Saville / Rams) reste un différentiel difficilement copiable car il relève d'une identité, pas seulement d'une fonctionnalité.

4. **Taille effective de la niche** — la communauté cassette pourrait s'avérer plus petite que les signaux extérieurs ne le laissent penser, ou trop fragmentée pour qu'un outil web généraliste fasse l'unanimité.
   - *Mitigation :* la stratégie « niche profitable à petite échelle » (free-tier intégral, opérations minimales) permet à Curtis d'exister sans nécessiter un volume critique. Mesure des métriques de la section 5 dès la V1 pour ajuster.

5. **Dépendance technique aux services tiers** — Vercel, Render, Supabase, fournisseurs IA peuvent changer leurs conditions, augmenter leurs prix ou cesser leur activité.
   - *Mitigation :* choix de fournisseurs établis avec free-tier durable et alternatives migratoires connues. Architecture avec ORM (Prisma) qui rend la BDD portable. Documentation des migrations possibles dans [`ARCHITECTURE.md`](./ARCHITECTURE.md) (Étape B).
