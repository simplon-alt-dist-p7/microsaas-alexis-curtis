# SPECS — Curtis

> Spécifications BDD (Behavior-Driven Development) de Curtis V1.

## User Stories

### Compte utilisateur

**US-01 — Création de compte**
> En tant que créateur de mixtape, je veux créer un compte sur Curtis, afin de pouvoir sauvegarder et reprendre mes projets entre plusieurs sessions.

**US-02 — Reprise d'un projet**
> En tant qu'utilisateur connecté, je veux retrouver mes projets précédemment sauvegardés, afin de poursuivre un travail entamé sans repartir de zéro.

### Tracklist

**US-03 — Saisie manuelle**
> En tant que créateur de mixtape, je veux saisir manuellement les titres, artistes et durées de ma tracklist, afin de la composer librement quand mes morceaux ne viennent pas d'un service de streaming.

**US-04 — Import depuis Spotify**
> En tant que créateur de mixtape, je veux importer une playlist Spotify via son URL, afin de ne pas avoir à ressaisir manuellement les morceaux d'une playlist que j'ai déjà constituée.

**US-05 — Répartition Face A / Face B (auto + ajustement manuel)**
> En tant que créateur de mixtape, je veux que Curtis répartisse automatiquement ma tracklist sur les Faces A et B en fonction du format de cassette choisi (C46 / C60 / C90) et que je puisse ensuite ajuster cette répartition manuellement à l'aide d'une jauge de durée par face, afin de respecter la durée disponible sans calcul manuel tout en gardant la main sur l'ordre final.

### J-card

**US-06 — Composition visuelle**
> En tant que créateur de mixtape, je veux composer visuellement la J-card de ma cassette (cover, tracklist, mentions), afin de donner une identité graphique cohérente à mon objet.

**US-07 — Suggestion de palette de couleurs**
> En tant que créateur de mixtape, je veux recevoir une suggestion de palette de couleurs cohérente avec ma tracklist, afin d'avoir une base d'inspiration sans repartir d'une page blanche.

**US-08 — Proposition de titre de mixtape**
> En tant que créateur de mixtape, je veux recevoir une proposition optionnelle de titre pour ma mixtape, afin d'être aidé quand l'inspiration manque sans pour autant me sentir contraint.

### Stickers Face A et Face B

**US-09 — Composition des étiquettes autocollantes**
> En tant que créateur de mixtape, je veux composer les deux étiquettes autocollantes correspondant aux Faces A et B de la cassette, afin que l'objet soit identifiable sur chacune de ses deux faces une fois collé.

### Export PDF

**US-10 — Export imprimable**
> En tant que créateur de mixtape, je veux exporter ma J-card et mes stickers dans un PDF prêt à imprimer (avec traits de coupe et lignes de pliage), afin de pouvoir produire l'objet final chez moi ou chez un imprimeur.

**US-11 — Optimisation A4**
> En tant que créateur de mixtape, je veux que le PDF soit optimisé pour le format A4 avec un maximum d'exemplaires par feuille, afin d'économiser le papier et de limiter les chutes.

**US-12 — Recommandations d'impression**
> En tant que créateur de mixtape sans expérience graphique, je veux recevoir des recommandations sur le grammage du papier, le type de papier et les références d'étiquettes du marché compatibles, afin de choisir le bon support sans connaissances techniques préalables.

## Scénarios Gherkin

Les scénarios suivants décrivent le comportement métier observable du parcours principal de Curtis V1. Ils sont écrits en mode déclaratif (le « quoi » du métier, pas le « comment » de l'interface).

```gherkin
Feature: Création d'une J-card de cassette prête à imprimer

  Scenario: Export d'une mixtape avec tracklist saisie manuellement
    Given je suis un utilisateur connecté
    And j'ai créé un nouveau projet pour une cassette C60
    When je saisis manuellement une tracklist de dix morceaux avec leurs durées
    And je compose la J-card et les stickers Face A et Face B
    And je demande l'export
    Then je reçois un PDF prêt à imprimer avec traits de coupe et lignes de pliage
    And le PDF est optimisé pour le format A4

  Scenario: Import d'une playlist Spotify
    Given je suis un utilisateur connecté
    And j'ai créé un nouveau projet pour une cassette C90
    When je fournis l'URL d'une playlist Spotify publique
    And j'autorise Curtis à accéder à mon compte Spotify
    Then Curtis importe les titres, artistes et durées de la playlist

  Scenario: Répartition automatique Face A / Face B avec ajustement manuel
    Given mon projet contient une tracklist (saisie manuellement ou importée)
    And j'ai choisi un format de cassette (C46, C60 ou C90)
    When la tracklist est appliquée au projet
    Then Curtis répartit automatiquement les morceaux entre les Faces A et B selon la durée du format
    And une jauge de durée par face me permet d'ajuster manuellement la répartition

  Scenario: Suggestion de palette de couleurs cohérente avec la tracklist
    Given j'ai une tracklist composée pour mon projet
    When je demande à Curtis de me suggérer une palette de couleurs
    Then je reçois une palette analysée à partir de la tracklist
    And je peux l'accepter, l'ajuster ou la refuser

  Scenario: Refus d'une suggestion IA
    Given Curtis m'a proposé un titre pour ma mixtape
    When je refuse la proposition
    Then la proposition n'est pas appliquée
    And mon titre initial est conservé inchangé

  Scenario: Optimisation A4 à l'export
    Given mon projet contient une J-card composée et deux stickers
    When je demande l'export PDF
    Then le PDF généré place automatiquement le maximum d'exemplaires de la J-card et des stickers sur une seule feuille A4
    And les zones inutilisées de la feuille sont minimisées

  Scenario: Reprise d'un projet sauvegardé depuis un autre appareil
    Given j'ai déjà un projet en cours sauvegardé sur mon compte
    When je me connecte sur Curtis depuis un autre appareil
    Then je retrouve mon projet exactement dans l'état où je l'avais laissé
    And je peux reprendre l'édition sans étape intermédiaire
```

## Exigences non fonctionnelles

- **Responsive mobile-first** — l'interface s'adapte du téléphone à l'écran large. Brouillon en mobilité, édition fine sur desktop. La continuité cross-device est portée par le compte utilisateur et la sauvegarde cloud (cf. US-02).
- **Accessibilité RGAA 4.1** — contrastes vérifiés, navigation clavier complète, alternatives textuelles sur les contenus visuels. Détaillé dans les maquettes (étape C).
