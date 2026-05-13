# SPECS — Curtis

> Spécifications BDD (Behavior-Driven Development) de Curtis V1.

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

  Scenario: Reprise d'un projet sauvegardé
    Given j'ai déjà un projet en cours sauvegardé sur mon compte
    When je me connecte sur Curtis
    Then je retrouve mon projet exactement dans l'état où je l'avais laissé
    And je peux reprendre l'édition sans étape intermédiaire
```
