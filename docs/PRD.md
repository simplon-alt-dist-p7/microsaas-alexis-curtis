# PRD — Curtis

> Product Requirements Document (lean).

## 1. Problème

Créer une J-card et des stickers pour cassette audio reste, en 2026, étonnamment difficile pour qui n'est ni graphiste ni habitué des outils dédiés. Le rituel mixtape ne s'arrête pas à la sélection des morceaux : il se prolonge dans l'objet — la pochette, les étiquettes, la typographie, le papier. Or, entre les outils en ligne pensés pour des utilisateurs experts et le bricolage sur Word, Canva ou Photoshop, le rapport temps passé / qualité du résultat reste systématiquement défavorable. L'objet final ne tient pas la promesse du geste.

Sur le sous-reddit r/cassetteculture, un utilisateur résume :

> *« I literally can't make and print j-cards right cuz i always get the dimensions off or something. I'm a total noob when it comes to photoshop and gimp as well. »*
>
> *Trad. : « Je n'arrive littéralement pas à concevoir et imprimer des J-cards correctement, je me trompe toujours sur les dimensions. Je suis complètement débutant avec Photoshop et GIMP. »*

**Jobs To Be Done :**

> *Quand je finalise une mixtape cassette, je veux concevoir J-card et stickers en quelques minutes, pour que l'objet reflète le soin que j'ai mis à la tracklist.*

## 2. Cible

Curtis s'adresse aux personnes entre 25 et 65 ans qui finalisent une mixtape ou une sortie cassette intentionnelle, et qui n'ont ni l'envie ni la possibilité d'ouvrir un logiciel graphique professionnel pour produire le visuel. Cette tranche d'âge recouvre deux ressorts générationnels distincts :

- **25-35 ans** — redécouvrent la cassette par le revival indé (Bandcamp, friperies, scène lo-fi).
- **45-65 ans** — mémoire physique de la cassette depuis l'adolescence, soit qu'ils renouent par nostalgie active, soit qu'ils n'ont jamais arrêté.

Au-delà de l'âge, deux contextes d'usage cohabitent.

### Le cadeau personnel

Anniversaires, déclarations, déménagements — des occasions à forte charge symbolique. La maîtrise graphique est nulle ou amateur ; le bricolage s'improvise sur Canva, Word, parfois MS Paint, faute d'outil dédié accessible. Pour cette cible, Curtis propose un outil simple et adapté à ce besoin spécifique.

### L'autoproduction artistique

Sorties cassette en tirages limités, diffusées sur Bandcamp et en concert. Les outils professionnels (Illustrator, Photoshop) sont souvent à disposition mais disproportionnés pour produire une J-card. Pour cette cible, Curtis fait gagner du temps et fournit un cadre de cohérence visuelle d'une sortie à l'autre.

### Le trait commun

Toute la cible partage un attachement aux supports physiques, la valorisation du geste et du temps investi, et la recherche d'un outil qui livre du premier coup. *The Cassette Tape Comeback* (80sBaby, 2026) résume bien le rapport à l'objet :

> *« Making someone a mixtape in 2026 is one of the most romantic, thoughtful, personal gestures you can make. It says: I spent actual time on this, for you. »*
>
> *Trad. : « Offrir une mixtape à quelqu'un en 2026 est l'un des gestes les plus romantiques, attentionnés et personnels qui soient. Cela dit : "J'ai pris du temps pour ça, pour toi." »*

### Public élargi

Curtis reste fonctionnellement utilisable par d'autres profils — labels cassette indépendants, pédagogues, animateurs radio, collectifs culturels, collectionneurs et archivistes (pour la création de J-cards de rééditions et de documentation). Ces usages ne sont pas au centre de la conception V1, mais ne sont pas exclus pour autant.

## 3. Proposition de valeur unique

Curtis transforme une tracklist en J-card et stickers de cassette prêts à imprimer en quelques minutes, sans formation graphique, par un éditeur visuel guidé qui s'appuie sur la musique elle-même.

Trois éléments distinguent Curtis de l'offre existante. La V1 livre le premier et le troisième ; le deuxième relève d'une séquence ultérieure.

1. **Un outil tout-en-un dédié cassette, droit au but** *(V1)* — parcours guidé en 5 étapes, formats C46/C60/C90 nativement, export PDF A4 prêt à imprimer. Curtis livre du premier coup ce que les outils existants demandent d'assembler ou de bricoler. Une assistance IA discrète (suggestion de palette et de titre, optionnelle) accompagne le parcours sans jamais l'imposer ; elle s'enrichit en séquences ultérieures sans devenir le cœur de l'outil.
2. **Une preview 3D interactive avant export** *(séquence ultérieure)* — visualisation de la cassette finie, J-card pliée et stickers collés. Non livré en V1.
3. **Une direction artistique éditoriale assumée** *(V1)* — inspirée de Peter Saville et Dieter Rams, elle complète l'esprit DIY de la culture cassette d'une identité graphique forte plutôt que de s'y opposer.

## 4. Fonctionnalité principale (V1)

**Éditeur visuel tout-en-un de J-card et stickers pour cassette audio, avec export PDF prêt à imprimer.**

Le parcours suit cinq étapes linéaires : l'utilisateur saisit ou importe sa tracklist, conçoit la J-card avec l'aide de l'IA, compose les deux stickers (faces A et B), puis exporte le tout en PDF imprimable.

### Parcours utilisateur

1. **Tracklist** — saisie manuelle (titre, artiste, durée) ou import depuis une playlist Spotify via URL (OAuth utilisateur). Curtis répartit automatiquement les morceaux entre les Faces A et B selon la durée du format choisi ; l'utilisateur peut ajuster cette répartition manuellement via une jauge de durée par face. *Les imports depuis d'autres services musicaux (Deezer, Bandcamp, SoundCloud, Mixcloud, Apple Music, Qobuz, YouTube, fichiers .M3U…) sont prévus en séquences ultérieures.*
2. **J-card** — édition visuelle de la jaquette pliée.
3. **Sticker Face A** — composition de l'étiquette autocollante.
4. **Sticker Face B** — idem pour la face B.
5. **Export PDF** — fichier prêt à imprimer (traits de coupe, lignes de pliage, optimisation A4).

### Caractéristiques techniques

- Formats cassette standards : **C46, C60, C90**.
- Export PDF imprimable avec traits de coupe et lignes de pliage précis.
- **Optimisation A4** — Curtis place automatiquement le maximum d'exemplaires (J-card + stickers) sur une seule feuille, pour économiser le papier et limiter les chutes. Principe d'éco-conception assumé.
- Interface mobile-first responsive : composition d'un brouillon sur mobile, édition fine sur desktop.
- Compte utilisateur et sauvegarde cloud des projets, dans la limite d'un quota compatible avec le free-tier d'infrastructure (calibrage en Phase 2). Le quota étendu sera proposé dans une séquence ultérieure pour les comptes pro.
- **Recommandations d'impression** — à l'écran d'export, Curtis suggère un grammage adapté (J-card / stickers), des types de papier (photo brillant, mat, autocollant) et des références d'étiquettes du marché compatibles. La sélection interactive et la prévisualisation du rendu selon le papier arriveront dans une séquence ultérieure.

### Assistance IA en V1

L'IA propose en V1 deux interventions automatiques :

- une suggestion de palette de couleurs cohérente avec la tracklist ;
- une proposition optionnelle de titre de mixtape.

L'utilisateur reste maître de chaque proposition : il accepte, ajuste ou refuse. Aucune génération n'est imposée — l'IA accélère, elle ne décide pas. L'enrichissement de l'assistance (cover art génératif, stickers IA, suggestions typographiques) viendra dans des séquences ultérieures.

### Modèle économique

Curtis V1 est entièrement gratuit. Le modèle premium qui s'ajoutera dans une séquence ultérieure ne facturera que ce qui a un coût marginal réel pour le produit — typiquement les appels API d'IA générative et le stockage cloud — et jamais une qualité ou une fonctionnalité artificiellement bridée. L'export PDF, l'éditeur visuel et le parcours guidé restent libres et complets dans le gratuit. Curtis monétise ce qui coûte, pas ce qui pourrait psychologiquement justifier un paiement.

## 5. Métriques de succès

Trois métriques observables suffisent à valider Curtis V1 :

1. **Taux de complétion du parcours** — la proportion des projets démarrés (étape « Tracklist » initiée) qui aboutissent à un export PDF. Un taux faible signale une friction dans le parcours guidé ; c'est la métrique cœur de l'utilité produit.
2. **PDF exportés par utilisateur actif mensuel** — un usage répété valide que Curtis devient un outil intégré aux rituels de la cible, et non un essai sans suite.
3. **Time-to-first-print** — le délai médian entre la création du compte et le premier export PDF. Cette métrique vérifie que la promesse de rapidité du JTBD se traduit en pratique.

Les seuils cibles seront calibrés après une période d'observation. Aucune projection chiffrée n'est posée en amont, pour éviter les engagements non fondés.

## 6. Hors-périmètre

Trois cas d'usage sortent durablement du périmètre Curtis, dans toutes les séquences planifiées :

- **Génération de musique.** Curtis travaille à partir d'une tracklist existante. Aucune fonctionnalité de composition, de mixage ou de mastering.
- **Autres formats supports.** Curtis est strictement cassette audio : ni vinyle, ni CD, ni MiniDisc, ni K7 vidéo, ni DAT.
- **Collaboration multi-utilisateur en temps réel.** Pas de mode atelier (classes, groupes pédagogiques) où plusieurs personnes éditeraient simultanément un même projet.

Les fonctionnalités prévues mais non livrées dans la V1 (assistance IA enrichie, imports musicaux additionnels, preview 3D, dashboard et partage, archivage, impression et livraison) ne sont pas hors-périmètre : elles relèvent de séquences ultérieures de développement.

## 7. Hypothèses et risques

### Hypothèses à valider

1. **La scène cassette restera active.** Les signaux convergent — rapport mensuel Bandcamp Daily, presse culturelle, communauté Reddit qui continue de s'engager autour de la J-card — mais c'est un marché de niche dont la dynamique reste à confirmer dans la durée.
2. **La cible privilégiera la simplicité au pouvoir d'expression.** Un outil guidé, limité mais qui livre du premier coup, l'emporte sur un outil exhaustif mais complexe. C'est l'inversion implicite des outils dominants aujourd'hui.
3. **Le modèle freemium sera accepté.** Curtis facture en premium ce qui a un coût marginal réel (appels API IA enrichie, stockage cloud étendu) et garde libre l'essentiel de l'expérience. Ce parti pris d'honnêteté économique reste à valider auprès des utilisateurs : sont-ils prêts à payer pour lever les quotas sur les ressources coûteuses ?
4. **Une niche profitable à petite échelle est viable.** En V1, Curtis vit intégralement sur du free-tier d'infrastructure (Vercel, Render, Supabase, fournisseurs IA gratuits). Aucun seuil de volume critique n'est requis pour exister.

### Risques et mitigations

1. **API Spotify.** Le seul import musical de la V1 dépend de l'API Spotify : ses rate limits (100 req/30s par défaut), ses conditions d'utilisation et l'obligation d'OAuth utilisateur. Une évolution unilatérale des conditions, la suspension d'un accès app ou une dégradation de l'API pourraient rompre la fonctionnalité d'import.
   - *Mitigation* — la saisie manuelle reste le filet de sécurité absolu ; l'architecture d'import est conçue dès la V1 pour accueillir d'autres fournisseurs (Deezer, Bandcamp, SoundCloud, Mixcloud, Apple Music, Qobuz, YouTube, .M3U…) en séquences ultérieures, ce qui prépare la diversification et limite l'exposition à un fournisseur unique.

2. **Coûts et quotas IA.** Gemini Flash, Pollinations, Cloudflare Workers AI fonctionnent en free-tier ; une montée en charge ou une évolution des conditions pourrait basculer Curtis hors gratuité.
   - *Mitigation* — architecture découplée permettant de switcher de fournisseur ; dégradation gracieuse si quota atteint (l'IA devient temporairement indisponible, le parcours n'est pas bloqué).

3. **Pivot d'un concurrent.** Un concurrent établi pourrait introduire de l'IA, un parcours guidé ou une preview 3D, et neutraliser les différenciants techniques.
   - *Mitigation* — exécution rapide pour occuper le territoire ; la direction artistique éditoriale reste un atout difficilement copiable car elle relève d'une identité, pas seulement d'une fonctionnalité.

4. **Taille effective de la niche.** Le marché cassette pourrait s'avérer plus petit ou plus fragmenté que les signaux extérieurs ne le laissent penser.
   - *Mitigation* — la stratégie « niche profitable à petite échelle » (free-tier intégral, opérations minimales) permet à Curtis d'exister sans volume critique ; les métriques de la section 5 donnent un cadre d'ajustement.

5. **Dépendance technique aux services tiers.** Vercel, Render, Supabase et les fournisseurs IA peuvent changer de conditions, augmenter leurs prix ou cesser leur activité.
   - *Mitigation* — fournisseurs établis avec free-tier durables et alternatives migratoires connues ; l'ORM Prisma rend la base de données portable. Les chemins de migration sont documentés dans `ARCHITECTURE.md` § 7.
