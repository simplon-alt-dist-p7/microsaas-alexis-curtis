# PRD — Curtis

> Product Requirements Document (lean).

## 1. Problème

Créer une J-card et ses étiquettes de cassette audio reste, en 2026, étonnamment difficile pour qui n'est ni graphiste ni habitué des outils dédiés. Le rituel mixtape ne s'arrête pas à la sélection des morceaux : il se prolonge dans l'objet — la pochette, les étiquettes, la typographie, le papier. Or, entre les outils en ligne pensés pour des utilisateurs experts et le bricolage sur Word, Canva ou Photoshop, le rapport temps passé / qualité du résultat reste systématiquement défavorable. L'objet final ne tient pas la promesse du geste.

Sur le sous-reddit r/cassetteculture, un utilisateur résume :

> *« I literally can't make and print j-cards right cuz i always get the dimensions off or something. I'm a total noob when it comes to photoshop and gimp as well. »*
>
> *Trad. : « Je n'arrive littéralement pas à concevoir et imprimer des J-cards correctement, je me trompe toujours sur les dimensions. Je suis complètement débutant avec Photoshop et GIMP. »*

**Jobs To Be Done :**

> *Quand je finalise une mixtape cassette, je veux concevoir la J-card et les étiquettes en quelques minutes, pour que l'objet reflète le soin que j'ai mis à la liste des titres.*

## 2. Cible

Curtis s'adresse aux personnes entre 25 et 65 ans qui finalisent une mixtape ou une sortie cassette intentionnelle, et qui n'ont ni l'envie ni la possibilité d'ouvrir un logiciel graphique professionnel pour produire le visuel. Cette tranche d'âge recouvre deux ressorts générationnels distincts :

- **25-35 ans** — redécouvrent la cassette par le revival indé (Bandcamp, friperies, scène lo-fi).
- **45-65 ans** — mémoire physique de la cassette depuis l'adolescence, soit qu'ils renouent par nostalgie active, soit qu'ils n'ont jamais arrêté.

Au-delà de l'âge, deux contextes d'usage cohabitent.

### Le cadeau personnel

Anniversaires, déclarations, déménagements — des occasions à forte charge symbolique. La maîtrise graphique est nulle ou amateur ; le bricolage s'improvise sur Canva, Word, parfois MS Paint, faute d'outil dédié accessible.

### L'autoproduction artistique

Sorties cassette en tirages limités, diffusées sur Bandcamp et en concert. Les outils professionnels (Illustrator, Photoshop) sont souvent à disposition mais disproportionnés pour produire une J-card. Curtis fait gagner du temps et fournit un cadre de cohérence visuelle d'une sortie à l'autre.

### Le trait commun

Toute la cible partage un attachement aux supports physiques, la valorisation du geste et du temps investi, et la recherche d'un outil qui livre du premier coup. *The Cassette Tape Comeback* (80sBaby, 2026) résume ce rapport à l'objet — *« It says: I spent actual time on this, for you. »* — citation complète et traduction dans [`recherche-jtbd.md`](./recherche-jtbd.md), source 2.

### Public élargi

Curtis reste utilisable par d'autres profils — labels cassette indépendants, pédagogues, animateurs radio, collectifs culturels, collectionneurs et archivistes. Ces usages ne sont pas au centre de la conception V1, mais ils n'en sont pas exclus.

## 3. Proposition de valeur unique

Curtis transforme une liste de titres en J-card et étiquettes de cassette prêtes à imprimer en quelques minutes, sans formation graphique, par un éditeur visuel guidé qui s'appuie sur la musique elle-même.

Trois éléments distinguent Curtis de l'offre existante.

1. **Un outil tout-en-un dédié cassette, droit au but** *(V1)* — parcours guidé en 5 étapes, formats C46/C60/C90 nativement, export PDF A4 prêt à imprimer. Curtis livre du premier coup ce que les outils existants demandent d'assembler ou de bricoler. Une assistance IA discrète et optionnelle (palette, titre) accompagne le parcours sans jamais s'imposer.
2. **Une preview 3D interactive avant export** *(séquence ultérieure)* — visualisation de la cassette finie, J-card pliée et étiquettes collées.
3. **Une direction artistique éditoriale assumée** *(V1)* — inspirée de Peter Saville et Dieter Rams, elle complète l'esprit DIY de la culture cassette d'une identité graphique forte plutôt que de s'y opposer.

## 4. Fonctionnalité principale (V1)

**Éditeur visuel tout-en-un de J-card et d'étiquettes pour cassette audio, avec export PDF prêt à imprimer.**

### Parcours utilisateur

Le parcours suit cinq étapes linéaires.

1. **Liste des titres** — saisie manuelle (titre, artiste, durée) ou import depuis une playlist Spotify via URL (OAuth utilisateur). Curtis répartit automatiquement les morceaux entre les Faces A et B selon la durée du format choisi ; l'utilisateur peut ajuster cette répartition manuellement via une jauge de durée par face. *Les imports depuis d'autres services musicaux (Deezer, Bandcamp, SoundCloud, Mixcloud, Apple Music, Qobuz, YouTube, fichiers .M3U…) sont prévus en séquences ultérieures.*
2. **J-card** — édition visuelle de la jaquette pliée : 3 à 5 volets, rabat arrière standard ou court, variante U-card pour les boîtiers sans ergots, recto et verso composés séparément. **Tout est élément** : le modèle choisi (Sombre, Blanc ou Vermillon) pose un jeu d'éléments de départ liés au projet — titre, liste des titres, mentions, durée — que l'utilisateur déplace, redimensionne, fait pivoter ou supprime, comme ceux qu'il ajoute lui-même : textes, images, formes. La typographie est celle du modèle ; les images sont celles que l'utilisateur fournit.
3. **Étiquette Face A** — composition de l'étiquette autocollante, avec les mêmes éléments et les mêmes outils que la J-card. Forme au choix (coins arrondis, trous des moyeux), organisation proposée au premier affichage et jamais imposée, style repris de la J-card tant que l'option est cochée.
4. **Étiquette Face B** — idem pour la face B.
5. **Export PDF** — fichier prêt à imprimer. L'utilisateur choisit les **pièces** à exporter et les **repères** imprimés (traits de découpe, lignes de pliage, repère de contrôle de 100 mm). Curtis **propose une mise en page A4** en fonction des supports choisis, annonce le nombre de feuilles, le nombre de passages dans l'imprimante et le risque de décalage, et recommande un support et un grammage pour chaque pièce.

Les cotes de l'objet, les règles de composition, la mise en page A4 et les supports d'impression sont spécifiés dans [`SPECS.md`](./SPECS.md), section 2.

### Caractéristiques transverses

- Interface mobile-first responsive : les mêmes fonctions et les mêmes contrôles sur mobile et sur desktop, seule la disposition change.
- **Interface bilingue français / anglais.** La langue est un réglage du compte : elle suit l'utilisateur d'un appareil à l'autre et s'applique aux communications qui lui sont adressées. Au premier accès, Curtis retient celle du navigateur. Le contenu saisi (titres, artistes, mentions) n'est jamais traduit.
- **Thème clair, sombre ou réglage du système.** Le thème sombre relève du confort de lecture et de l'accessibilité, pas de l'éco-conception : le gain de consommation, réel sur écran OLED, est nul sur LCD. Par défaut, Curtis suit le système d'exploitation ; la préférence est conservée sur le terminal, pas sur le compte. **Les aperçus de la J-card et des étiquettes ne suivent pas le thème** : ils représentent un objet imprimé et conservent leurs couleurs réelles.
- Compte utilisateur et sauvegarde cloud des projets, dans la limite d'un quota compatible avec l'offre gratuite de l'hébergeur (calibrage en Phase 2). Connexion par adresse e-mail et mot de passe, ou par Spotify : l'autorisation Spotify sert aussi à l'import de playlists.
- **Sauvegarde automatique** : chaque modification est enregistrée sans action de l'utilisateur ; l'interface n'a pas de bouton « Enregistrer ».
- **Mes projets** : liste filtrable (toutes, brouillons, prêtes). Un projet est *prêt* dès qu'il a au moins un export ; l'ouvrir donne accès à son dernier PDF, retéléchargeable sans rien regénérer.
- **Voir un exemple**, sur l'accueil, ouvre le projet témoin « Nuit blanche » à l'étape J-card, en lecture seule et sans compte.

### Assistance IA en V1

L'IA propose en V1 deux interventions, chacune déclenchée par l'utilisateur :

- une suggestion de palette de couleurs cohérente avec la liste des titres ;
- une suggestion de titre de mixtape, à l'étape J-card : trois propositions de registres différents, affinables en une phrase.

L'utilisateur accepte, ajuste ou refuse chaque proposition : l'IA accélère, elle ne décide pas. Visuels générés, étiquettes générées et suggestions typographiques viendront dans des séquences ultérieures.

### Modèle économique

Curtis V1 est entièrement gratuit. Le modèle premium qui s'ajoutera dans une séquence ultérieure ne facturera que ce qui a un coût marginal réel — typiquement les appels API d'IA générative et le stockage cloud étendu — et jamais une qualité ou une fonctionnalité artificiellement bridée. L'export PDF, l'éditeur et le parcours guidé restent complets dans le gratuit. Curtis monétise ce qui coûte, pas ce qui pourrait psychologiquement justifier un paiement.

## 5. Métriques de succès

Trois métriques observables suffisent à valider Curtis V1 :

1. **Taux de complétion du parcours** — la proportion des projets démarrés (étape « Liste des titres » initiée) qui aboutissent à un export PDF. C'est la métrique cœur de l'utilité produit : un taux faible signale une friction dans le parcours guidé.
2. **PDF exportés par utilisateur actif mensuel** — un usage répété montre que Curtis s'intègre aux rituels de la cible, au lieu de rester un essai sans suite.
3. **Délai jusqu'au premier export** — le délai médian entre la création du compte et le premier export PDF ; il vérifie que la promesse de rapidité du JTBD se traduit en pratique.

Les seuils cibles seront calibrés après une période d'observation ; aucune projection chiffrée n'est posée en amont.

## 6. Hors-périmètre

Trois cas d'usage sortent durablement du périmètre Curtis, dans toutes les séquences planifiées :

- **Génération de musique.** Curtis travaille à partir d'une liste de titres existante. Aucune fonctionnalité de composition, de mixage ou de mastering.
- **Autres formats supports.** Curtis est strictement cassette audio : ni vinyle, ni CD, ni MiniDisc, ni K7 vidéo, ni DAT.
- **Collaboration multi-utilisateur en temps réel.** Pas de mode atelier (classes, groupes pédagogiques) où plusieurs personnes éditeraient simultanément un même projet.

Les fonctionnalités prévues mais non livrées dans la V1 (assistance IA enrichie, imports musicaux additionnels, preview 3D, dashboard et partage, archivage, impression et livraison) ne sont pas hors-périmètre : elles relèvent de séquences ultérieures de développement.

## 7. Hypothèses et risques

### Hypothèses à valider

1. **La scène cassette restera active.** Les signaux convergent — rapport mensuel Bandcamp Daily, presse culturelle, fils Reddit sur la J-card — mais la dynamique de cette niche reste à confirmer dans la durée.
2. **La cible privilégiera la simplicité au pouvoir d'expression.** Un outil guidé, limité mais qui livre du premier coup, l'emporte sur un outil exhaustif mais complexe.
3. **Le modèle freemium sera accepté.** Reste à vérifier que les utilisateurs paieront pour lever les quotas sur les ressources coûteuses, alors que l'essentiel de l'expérience reste gratuit.
4. **Une niche profitable à petite échelle est viable.** En V1, Curtis vit intégralement sur les offres gratuites (Vercel, Render, Supabase, fournisseur IA) : aucun volume critique n'est requis pour exister.

### Risques et mitigations

1. **API Spotify.** Le seul import musical de la V1 dépend de l'API Spotify : limites de débit (fenêtre glissante de 30 secondes, seuil non publié et dépendant du mode de l'application), conditions d'utilisation, OAuth utilisateur obligatoire. Un changement de conditions ou une suspension d'accès rompraient l'import.
   - *Mitigation* — la saisie manuelle reste le filet de sécurité ; l'architecture d'import est conçue dès la V1 pour accueillir les autres fournisseurs listés à l'étape 1 du parcours.

2. **Coûts et quotas IA.** Gemini Flash en V1, puis Pollinations et Cloudflare Workers AI en séquences ultérieures, fonctionnent sur des offres gratuites ; une montée en charge ou une évolution des conditions pourrait basculer Curtis hors gratuité.
   - *Mitigation* — architecture découplée permettant de changer de fournisseur ; dégradation gracieuse si quota atteint (l'IA devient temporairement indisponible, le parcours n'est pas bloqué).

3. **Pivot d'un concurrent.** Un concurrent établi pourrait introduire de l'IA, un parcours guidé ou une preview 3D, et neutraliser les différenciants techniques.
   - *Mitigation* — exécution rapide pour occuper le territoire ; la direction artistique éditoriale reste difficile à copier, parce qu'elle relève d'une identité et pas seulement d'une fonctionnalité.

4. **Taille effective de la niche.** Le marché cassette pourrait s'avérer plus petit ou plus fragmenté que les signaux extérieurs ne le laissent penser.
   - *Mitigation* — la stratégie « niche profitable à petite échelle » (hypothèse 4) permet à Curtis d'exister sans volume critique ; les métriques de la section 5 donnent le cadre d'ajustement.

5. **Dépendance technique aux services tiers.** Vercel, Render, Supabase et les fournisseurs IA peuvent changer de conditions, augmenter leurs prix ou cesser leur activité.
   - *Mitigation* — fournisseurs établis, aux offres gratuites durables et aux alternatives connues ; l'ORM Prisma rend la base de données portable.
