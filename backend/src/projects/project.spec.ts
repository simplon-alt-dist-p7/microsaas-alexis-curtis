import { describe, expect, it } from 'vitest';
import { LinkedBlock, type Surface } from '../elements/element.js';
import { Sticker } from '../stickers/sticker.js';
import type { WindowShape } from '../stickers/sticker-shape.js';
import { ListeningSide } from '../tracks/listening-side.js';
import { Track } from '../tracks/track.js';
import { Format } from './format.js';
import { Project, type ProjectValues } from './project.js';
import { TEMPLATES } from './templates.js';

// Les trois formats de la table t_formats, avec la durée que tient une face, en secondes.
const C46 = new Format('C46', 1380);
const C60 = new Format('C60', 1800);
const C90 = new Format('C90', 2700);

// L'utilisateur à qui appartiennent les projets de test.
const OWNER_ID = 7;

type TrackChanges = {
  title?: string;
  durationSeconds?: number;
  listeningSide?: ListeningSide;
};

// Un projet dont la liste reprend ces morceaux, dans cet ordre, numérotés à partir de 1 ;
// chacun a pour identifiant sa position de départ.
// Chaque test ne précise que ce qui compte pour lui ; le reste prend une valeur par défaut.
function buildProject(
  format: Format,
  trackChanges: TrackChanges[],
  changes: Partial<ProjectValues> = {},
): Project {
  const tracks = trackChanges.map(
    (changes, index) =>
      new Track({
        id: index + 1,
        position: index + 1,
        title: changes.title ?? `Titre ${index + 1}`,
        artist: 'Artiste',
        durationSeconds: changes.durationSeconds ?? 180,
        listeningSide: changes.listeningSide ?? 'A',
      }),
  );
  return new Project({
    id: 1,
    ownerId: OWNER_ID,
    title: 'Nuit blanche',
    creationDate: new Date('2026-12-01T09:00:00Z'),
    modificationDate: new Date('2026-12-15T09:00:00Z'),
    format,
    jcardTitle: 'Nuit blanche',
    jcardNotes: null,
    primaryColor: '#1A1C1B',
    secondaryColor: '#F1F1EE',
    accentColor: '#FFED00',
    typeSet: 'dark',
    insertType: 'jcard',
    flapType: 'standard',
    panelCount: 3,
    numberedTracklist: true,
    showDurations: true,
    tracks,
    stickers: [
      new Sticker({
        side: 'A',
        backgroundColor: '#1A1C1B',
        windowShape: 'round',
      }),
      new Sticker({
        side: 'B',
        backgroundColor: '#1A1C1B',
        windowShape: 'round',
      }),
    ],
    elements: [],
    exportCount: 0,
    ...changes,
  });
}

// La liste telle qu'on la lit : la position et le titre de chaque morceau.
function positionsAndTitles(project: Project): string[] {
  return project.tracks.map((track) => `${track.position}. ${track.title}`);
}

// La face de chaque morceau, dans l'ordre de la liste.
function sides(project: Project): ListeningSide[] {
  return project.tracks.map((track) => track.listeningSide);
}

describe("La liste des titres d'un projet", () => {
  it('ajoute un morceau en fin de liste', () => {
    const project = buildProject(C60, [{ title: 'Un' }, { title: 'Deux' }]);

    project.addTrack({
      title: 'Lithium',
      artist: 'Nirvana',
      durationSeconds: 257,
    });

    expect(project.tracks.at(-1)).toMatchObject({
      position: 3,
      title: 'Lithium',
      artist: 'Nirvana',
      durationSeconds: 257,
    });
  });

  it("numérote 1 le premier morceau d'une liste vide", () => {
    const project = buildProject(C60, []);

    project.addTrack({
      title: 'Lithium',
      artist: 'Nirvana',
      durationSeconds: 257,
    });

    expect(positionsAndTitles(project)).toEqual(['1. Lithium']);
  });

  it("n'a pas encore d'identifiant pour un morceau ajouté, tant qu'il n'est pas enregistré", () => {
    const project = buildProject(C60, [{ title: 'Un' }]);

    project.addTrack({
      title: 'Lithium',
      artist: 'Nirvana',
      durationSeconds: 257,
    });

    expect(project.tracks.at(-1)?.id).toBeNull();
  });

  it('modifie un morceau, qui garde sa place et sa face', () => {
    const project = buildProject(C60, [
      { title: 'Un' },
      { title: 'Deux', listeningSide: 'B' },
      { title: 'Trois' },
    ]);

    project.updateTrack(2, {
      title: 'Heroes',
      artist: 'David Bowie',
      durationSeconds: 371,
    });

    expect(project.tracks[1]).toEqual(
      new Track({
        id: 2,
        position: 2,
        title: 'Heroes',
        artist: 'David Bowie',
        durationSeconds: 371,
        listeningSide: 'B',
      }),
    );
  });

  it("garde l'identifiant d'un morceau déplacé : le front le suit d'une place à l'autre", () => {
    const project = buildProject(C60, [
      { title: 'Un' },
      { title: 'Deux' },
      { title: 'Trois' },
    ]);

    project.moveTrack(1, 3);

    expect(project.tracks.at(-1)).toMatchObject({ id: 1, title: 'Un' });
  });

  it('trouve le morceau d’une position, et rien hors de la liste', () => {
    const project = buildProject(C60, [{ title: 'Un' }, { title: 'Deux' }]);

    expect(project.trackAt(2)?.title).toBe('Deux');
    expect(project.trackAt(3)).toBeUndefined();
    expect(project.trackAt(0)).toBeUndefined();
  });

  it('renumérote les positions sans trou quand un morceau est supprimé', () => {
    const project = buildProject(C60, [
      { title: 'Un' },
      { title: 'Deux' },
      { title: 'Trois' },
      { title: 'Quatre' },
    ]);

    project.removeTrack(2);

    expect(positionsAndTitles(project)).toEqual([
      '1. Un',
      '2. Trois',
      '3. Quatre',
    ]);
  });

  it('garde une liste vide quand son dernier morceau est supprimé', () => {
    const project = buildProject(C60, [{ title: 'Un' }]);

    project.removeTrack(1);

    expect(project.tracks).toEqual([]);
  });

  it('déplace un morceau vers le haut de la liste et renumérote', () => {
    const project = buildProject(C60, [
      { title: 'Un' },
      { title: 'Deux' },
      { title: 'Trois' },
      { title: 'Quatre' },
    ]);

    project.moveTrack(4, 2);

    expect(positionsAndTitles(project)).toEqual([
      '1. Un',
      '2. Quatre',
      '3. Deux',
      '4. Trois',
    ]);
  });

  it('déplace un morceau vers le bas de la liste et renumérote', () => {
    const project = buildProject(C60, [
      { title: 'Un' },
      { title: 'Deux' },
      { title: 'Trois' },
      { title: 'Quatre' },
    ]);

    project.moveTrack(1, 3);

    expect(positionsAndTitles(project)).toEqual([
      '1. Deux',
      '2. Trois',
      '3. Un',
      '4. Quatre',
    ]);
  });

  it("refuse de supprimer un morceau qui n'existe pas, sans toucher à la liste", () => {
    const project = buildProject(C60, [
      { title: 'Un' },
      { title: 'Deux' },
      { title: 'Trois' },
    ]);

    expect(() => project.removeTrack(4)).toThrow(RangeError);
    expect(positionsAndTitles(project)).toEqual([
      '1. Un',
      '2. Deux',
      '3. Trois',
    ]);
  });

  it('refuse de déplacer un morceau hors de la liste, sans toucher à la liste', () => {
    const project = buildProject(C60, [
      { title: 'Un' },
      { title: 'Deux' },
      { title: 'Trois' },
    ]);

    expect(() => project.moveTrack(1, 4)).toThrow(RangeError);
    expect(positionsAndTitles(project)).toEqual([
      '1. Un',
      '2. Deux',
      '3. Trois',
    ]);
  });

  it("refuse de modifier un morceau qui n'existe pas", () => {
    const project = buildProject(C60, [{ title: 'Un' }]);

    expect(() =>
      project.updateTrack(0, {
        title: 'Heroes',
        artist: 'David Bowie',
        durationSeconds: 371,
      }),
    ).toThrow(RangeError);
  });
});

describe('La répartition automatique des faces', () => {
  it("remplit la face A dans l'ordre de la liste et met le reste sur la face B", () => {
    const project = buildProject(C60, [
      { durationSeconds: 600 },
      { durationSeconds: 600 },
      { durationSeconds: 500 },
      { durationSeconds: 300 },
      { durationSeconds: 400 },
    ]);

    project.distributeTracks();

    expect(sides(project)).toEqual(['A', 'A', 'A', 'B', 'B']);
  });

  it("garde l'ordre de la liste : un morceau qui tiendrait encore sur la face A suit les précédents sur la face B", () => {
    const project = buildProject(C60, [
      { durationSeconds: 1700 },
      { durationSeconds: 300 },
      { durationSeconds: 60 },
    ]);

    project.distributeTracks();

    expect(sides(project)).toEqual(['A', 'B', 'B']);
  });

  it("remplit la face A jusqu'à sa capacité exacte", () => {
    const project = buildProject(C60, [
      { durationSeconds: 900 },
      { durationSeconds: 900 },
      { durationSeconds: 60 },
    ]);

    project.distributeTracks();

    expect(sides(project)).toEqual(['A', 'A', 'B']);
  });

  it('met toute la liste sur la face A quand elle tient sur une face', () => {
    const project = buildProject(C60, [
      { durationSeconds: 600, listeningSide: 'B' },
      { durationSeconds: 600, listeningSide: 'B' },
    ]);

    project.distributeTracks();

    expect(sides(project)).toEqual(['A', 'A']);
  });

  it('répartit selon la capacité du format du projet', () => {
    const trackChanges = [
      { durationSeconds: 1000 },
      { durationSeconds: 1000 },
      { durationSeconds: 1000 },
    ];
    const projectC46 = buildProject(C46, trackChanges);
    const projectC90 = buildProject(C90, trackChanges);

    projectC46.distributeTracks();
    projectC90.distributeTracks();

    expect(sides(projectC46)).toEqual(['A', 'B', 'B']);
    expect(sides(projectC90)).toEqual(['A', 'A', 'B']);
  });

  it("met sur la face A un premier morceau plus long qu'une face, et la suite sur la face B", () => {
    const project = buildProject(C46, [
      { durationSeconds: 1500 },
      { durationSeconds: 60 },
    ]);

    project.distributeTracks();

    expect(sides(project)).toEqual(['A', 'B']);
  });

  it('laisse une liste vide telle quelle', () => {
    const project = buildProject(C60, []);

    project.distributeTracks();

    expect(project.tracks).toEqual([]);
  });
});

describe("Le placement d'un morceau ajouté", () => {
  it("place un morceau ajouté sur la face A tant qu'il y tient et que la face B est vide", () => {
    const project = buildProject(C60, [{ durationSeconds: 1500 }]);

    project.addTrack({
      title: 'Lithium',
      artist: 'Nirvana',
      durationSeconds: 300,
    });

    expect(sides(project)).toEqual(['A', 'A']);
  });

  it('place sur la face B un morceau ajouté qui ne tient plus sur la face A', () => {
    const project = buildProject(C60, [{ durationSeconds: 1500 }]);

    project.addTrack({
      title: 'Lithium',
      artist: 'Nirvana',
      durationSeconds: 301,
    });

    expect(sides(project)).toEqual(['A', 'B']);
  });

  it("place sur la face A le premier morceau d'une liste vide, même s'il est plus long qu'une face", () => {
    const project = buildProject(C46, []);

    project.addTrack({
      title: 'Echoes',
      artist: 'Pink Floyd',
      durationSeconds: 1411,
    });

    expect(sides(project)).toEqual(['A']);
  });

  it("place un morceau ajouté sur la face B dès que la face B a commencé, même s'il tiendrait sur la face A", () => {
    const project = buildProject(C60, [
      { durationSeconds: 600, listeningSide: 'A' },
      { durationSeconds: 600, listeningSide: 'B' },
    ]);

    project.addTrack({
      title: 'Lithium',
      artist: 'Nirvana',
      durationSeconds: 60,
    });

    expect(sides(project)).toEqual(['A', 'B', 'B']);
  });

  it('place les morceaux saisis un à un comme la répartition de toute la liste', () => {
    const project = buildProject(C60, []);

    for (const durationSeconds of [600, 600, 500, 300, 400]) {
      project.addTrack({ title: 'Titre', artist: 'Artiste', durationSeconds });
    }

    expect(sides(project)).toEqual(['A', 'A', 'A', 'B', 'B']);
  });
});

describe("Le changement de face d'un morceau", () => {
  it("change la face d'un morceau", () => {
    const project = buildProject(C60, [
      { title: 'Un' },
      { title: 'Deux' },
      { title: 'Trois' },
    ]);

    project.changeTrackSide(2, 'B');

    expect(sides(project)).toEqual(['A', 'B', 'A']);
  });

  it('garde la face choisie à la main quand un morceau est ajouté, déplacé ou supprimé', () => {
    const project = buildProject(C60, [
      { title: 'Un', durationSeconds: 600 },
      { title: 'Deux', durationSeconds: 600 },
      { title: 'Trois', durationSeconds: 600 },
    ]);
    project.changeTrackSide(1, 'B');

    project.addTrack({
      title: 'Quatre',
      artist: 'Artiste',
      durationSeconds: 60,
    });
    project.moveTrack(1, 3);
    project.removeTrack(1);

    const chosenTrack = project.tracks.find((track) => track.title === 'Un');
    expect(chosenTrack?.listeningSide).toBe('B');
  });

  it("refuse de changer la face d'un morceau qui n'existe pas", () => {
    const project = buildProject(C60, [{ title: 'Un' }]);

    expect(() => project.changeTrackSide(2, 'B')).toThrow(RangeError);
  });
});

describe("L'appartenance d'un projet", () => {
  it('appartient à son propriétaire', () => {
    const project = buildProject(C60, []);

    expect(project.belongsTo(OWNER_ID)).toBe(true);
  });

  it('n’appartient à aucun autre utilisateur', () => {
    const project = buildProject(C60, []);

    expect(project.belongsTo(OWNER_ID + 1)).toBe(false);
  });
});

describe("L'état d'un projet", () => {
  it('est un brouillon tant qu’il n’a pas été exporté', () => {
    const project = buildProject(C60, [{ title: 'Un' }], { exportCount: 0 });

    expect(project.isReady()).toBe(false);
  });

  it('est prêt dès son premier export', () => {
    const project = buildProject(C60, [{ title: 'Un' }], { exportCount: 1 });

    expect(project.isReady()).toBe(true);
  });
});

describe('Les textes imprimés de la J-card', () => {
  it('change le titre imprimé et les mentions, que les blocs liés affichent', () => {
    const project = buildProject(C60, []);

    project.changePrintedTexts({
      jcardTitle: 'NUIT\nBLANCHE',
      jcardNotes: 'Pour Théo — été 2026',
    });

    expect(project.jcardTitle).toBe('NUIT\nBLANCHE');
    expect(project.jcardNotes).toBe('Pour Théo — été 2026');
  });

  it('ne change que les textes reçus', () => {
    const project = buildProject(C60, []);

    project.changePrintedTexts({ jcardNotes: 'Pour Théo' });

    expect(project.jcardTitle).toBe('Nuit blanche');
    expect(project.jcardNotes).toBe('Pour Théo');
  });

  it('n’a plus de mentions quand elles sont vidées', () => {
    const project = buildProject(C60, []);
    project.changePrintedTexts({ jcardNotes: 'Pour Théo' });

    project.changePrintedTexts({ jcardNotes: '' });

    expect(project.jcardNotes).toBeNull();
  });

  it('n’a plus de mentions quand elles ne sont faites que d’espaces', () => {
    const project = buildProject(C60, []);

    project.changePrintedTexts({ jcardNotes: '   ' });

    expect(project.jcardNotes).toBeNull();
  });

  it('n’a plus de mentions quand elles sont effacées', () => {
    const project = buildProject(C60, []);
    project.changePrintedTexts({ jcardNotes: 'Pour Théo' });

    project.changePrintedTexts({ jcardNotes: null });

    expect(project.jcardNotes).toBeNull();
  });
});

describe('Les options des listes des titres', () => {
  it('change la numérotation et les durées de toutes les listes', () => {
    const project = buildProject(C60, []);

    project.changeTracklistOptions({
      numberedTracklist: false,
      showDurations: false,
    });

    expect(project.numberedTracklist).toBe(false);
    expect(project.showDurations).toBe(false);
  });

  it('ne change que les options reçues', () => {
    const project = buildProject(C60, []);

    project.changeTracklistOptions({ showDurations: false });

    expect(project.numberedTracklist).toBe(true);
    expect(project.showDurations).toBe(false);
  });
});

describe('Le jeu typographique', () => {
  it('change le jeu typographique de tout le projet', () => {
    const project = buildProject(C60, []);

    project.changeTypeSet({ typeSet: 'vermilion' });

    expect(project.typeSet).toBe('vermilion');
  });

  it('garde son jeu typographique quand il n’en reçoit pas', () => {
    const project = buildProject(C60, [], { typeSet: 'white' });

    project.changeTypeSet({});

    expect(project.typeSet).toBe('white');
  });
});

describe('La palette', () => {
  it('change les trois couleurs ensemble : le fond, le texte et l’accent', () => {
    const project = buildProject(C60, []);

    project.changePalette({
      colors: { primary: '#FFED00', secondary: '#1A1C1B', accent: '#B81211' },
    });

    expect(project.palette).toEqual({
      primary: '#FFED00',
      secondary: '#1A1C1B',
      accent: '#B81211',
    });
  });

  it('garde sa palette quand il n’en reçoit pas', () => {
    const project = buildProject(C60, []);

    project.changePalette({});

    expect(project.palette).toEqual({
      primary: '#1A1C1B',
      secondary: '#F1F1EE',
      accent: '#FFED00',
    });
  });
});

// Un bloc titre posé sur cet emplacement, à cette ordonnée ; son numéro l'identifie.
function titleBlockAt(
  number: number,
  surface: Surface,
  posYMm: number,
): LinkedBlock {
  return new LinkedBlock(
    {
      number,
      surface,
      posXMm: 5.9,
      posYMm,
      widthMm: 89.6,
      heightMm: 9,
      rotationDegrees: 0,
      stackRank: number,
    },
    'title',
  );
}

// L'ordonnée de chaque élément du projet, dans l'ordre.
function ordinates(project: Project): number[] {
  return project.elements.map((element) => element.posYMm);
}

describe('La forme de la J-card', () => {
  it('ajoute les volets intérieurs au-dessus de la façade : les éléments du recto et du verso descendent d’autant', () => {
    const project = buildProject(C60, [], {
      elements: [
        titleBlockAt(1, 'jcard_front', 30),
        titleBlockAt(2, 'jcard_back', 6),
        titleBlockAt(3, 'label_a', 10),
      ],
    });

    project.changeShape({ panelCount: 5 });

    expect(project.panelCount).toBe(5);
    // 125,2375 mm de volets ajoutés, gardés au centième ; l'étiquette ne bouge pas
    expect(ordinates(project)).toEqual([155.24, 131.24, 10]);
  });

  it('retire les volets intérieurs : les éléments remontent d’autant', () => {
    const project = buildProject(C60, [], {
      panelCount: 5,
      elements: [titleBlockAt(1, 'jcard_front', 155.24)],
    });

    project.changeShape({ panelCount: 3 });

    expect(project.panelCount).toBe(3);
    expect(ordinates(project)).toEqual([30]);
  });

  it('rend sa place à un élément posé en haut de la façade, après un volet ajouté puis retiré', () => {
    const project = buildProject(C60, [], {
      elements: [titleBlockAt(1, 'jcard_front', 0)],
    });

    project.changeShape({ panelCount: 4 });
    project.changeShape({ panelCount: 3 });

    expect(ordinates(project)).toEqual([0]);
  });

  it('refuse de retirer un volet qui porte un élément, sans rien changer', () => {
    const project = buildProject(C60, [], {
      panelCount: 4,
      elements: [titleBlockAt(1, 'jcard_front', 10)],
    });

    expect(project.canHavePanelCount(3)).toBe(false);
    expect(() => project.changeShape({ panelCount: 3 })).toThrow(RangeError);
    expect(project.panelCount).toBe(4);
    expect(ordinates(project)).toEqual([10]);
  });

  it('accepte d’ajouter des volets, quels que soient les éléments posés', () => {
    const project = buildProject(C60, [], {
      elements: [titleBlockAt(1, 'jcard_front', 0)],
    });

    expect(project.canHavePanelCount(5)).toBe(true);
  });

  it('change l’insert et le rabat sans déplacer les éléments', () => {
    const project = buildProject(C60, [], {
      elements: [titleBlockAt(1, 'jcard_front', 30)],
    });

    project.changeShape({ insertType: 'ucard', flapType: 'short' });

    expect(project.insertType).toBe('ucard');
    expect(project.flapType).toBe('short');
    expect(ordinates(project)).toEqual([30]);
  });

  it('ne change que les réglages reçus', () => {
    const project = buildProject(C60, []);

    project.changeShape({ flapType: 'short' });

    expect(project.insertType).toBe('jcard');
    expect(project.flapType).toBe('short');
    expect(project.panelCount).toBe(3);
  });
});

// Trois blocs titres au recto, numérotés et empilés 1, 2 et 3.
function projectWithThreeBlocks(): Project {
  return buildProject(C60, [], {
    elements: [
      titleBlockAt(1, 'jcard_front', 10),
      titleBlockAt(2, 'jcard_front', 20),
      titleBlockAt(3, 'jcard_front', 30),
    ],
  });
}

// La pile des éléments, du fond vers le dessus : « rang:numéro ».
function stack(project: Project): string[] {
  return project.elements.map(
    (element) => `${element.stackRank}:${element.number}`,
  );
}

describe('Les éléments du projet', () => {
  it('trouve un élément par son numéro, et rien hors du projet', () => {
    const project = projectWithThreeBlocks();

    expect(project.elementNumbered(2)?.posYMm).toBe(20);
    expect(project.elementNumbered(9)).toBeUndefined();
  });

  it('déplace, redimensionne et fait pivoter un élément', () => {
    const project = projectWithThreeBlocks();

    project.changeElementFrame(2, {
      posXMm: 10,
      posYMm: 40,
      widthMm: 50,
      heightMm: 12,
      rotationDegrees: 90,
    });

    expect(project.elementNumbered(2)?.values()).toMatchObject({
      posXMm: 10,
      posYMm: 40,
      widthMm: 50,
      heightMm: 12,
      rotationDegrees: 90,
    });
  });

  it('ne change que les cotes reçues', () => {
    const project = projectWithThreeBlocks();

    project.changeElementFrame(2, { rotationDegrees: 270 });

    expect(project.elementNumbered(2)?.values()).toMatchObject({
      posXMm: 5.9,
      posYMm: 20,
      widthMm: 89.6,
      heightMm: 9,
      rotationDegrees: 270,
    });
  });

  it('passe un élément tout devant : les autres descendent d’un rang', () => {
    const project = projectWithThreeBlocks();

    project.changeElementRank(1, 3);

    expect(stack(project)).toEqual(['1:2', '2:3', '3:1']);
  });

  it('passe un élément tout au fond : les autres montent d’un rang', () => {
    const project = projectWithThreeBlocks();

    project.changeElementRank(3, 1);

    expect(stack(project)).toEqual(['1:3', '2:1', '3:2']);
  });

  it('supprime un élément : les rangs restent 1, 2, 3… sans trou', () => {
    const project = projectWithThreeBlocks();

    project.removeElement(2);

    expect(stack(project)).toEqual(['1:1', '2:3']);
  });

  it('refuse un élément ou un rang hors de la pile, sans rien changer', () => {
    const project = projectWithThreeBlocks();

    expect(() => project.changeElementRank(9, 1)).toThrow(RangeError);
    expect(() => project.changeElementRank(1, 4)).toThrow(RangeError);
    expect(() => project.removeElement(9)).toThrow(RangeError);
    expect(() => project.changeElementFrame(9, { posXMm: 1 })).toThrow(
      RangeError,
    );
    expect(stack(project)).toEqual(['1:1', '2:2', '3:3']);
  });
});

// Le cadre d'un nouvel élément : au milieu de la façade, 60 × 10 mm.
const NEW_FRAME = {
  posXMm: 20.75,
  posYMm: 27.5,
  widthMm: 60,
  heightMm: 10,
  rotationDegrees: 0,
};

describe('L’ajout d’un élément', () => {
  it('pose un texte au-dessus des autres, avec le numéro suivant', () => {
    const project = projectWithThreeBlocks();

    project.addText('jcard_front', NEW_FRAME, 'Pour Théo');

    expect(project.elementNumbered(4)?.values()).toEqual({
      number: 4,
      surface: 'jcard_front',
      ...NEW_FRAME,
      stackRank: 4,
      type: 'text',
      content: 'Pour Théo',
    });
  });

  it('pose une image, claire au départ', () => {
    const project = projectWithThreeBlocks();

    project.addImage('jcard_front', NEW_FRAME, 'library/star');

    expect(project.elementNumbered(4)?.values()).toMatchObject({
      stackRank: 4,
      type: 'image',
      visualFile: 'library/star',
      darkened: false,
    });
    expect(project.hasImage(4)).toBe(true);
    expect(project.hasImage(1)).toBe(false);
  });

  it('assombrit une image, et refuse d’assombrir un autre élément', () => {
    const project = projectWithThreeBlocks();
    project.addImage('jcard_front', NEW_FRAME, 'library/grain');

    project.changeImageDarkened(4, true);

    expect(project.elementNumbered(4)?.values()).toMatchObject({
      darkened: true,
    });
    expect(() => project.changeImageDarkened(1, true)).toThrow(RangeError);
  });

  it('pose un bloc lié, même si sa donnée est déjà affichée', () => {
    const project = projectWithThreeBlocks();

    project.addLinkedBlock('jcard_back', NEW_FRAME, 'title');

    expect(project.elementNumbered(4)?.values()).toMatchObject({
      surface: 'jcard_back',
      stackRank: 4,
      type: 'linked_block',
      displayedData: 'title',
    });
  });

  it('numérote un nouvel élément après le plus grand numéro, même après une suppression', () => {
    const project = projectWithThreeBlocks();
    project.removeElement(2);

    project.addText('jcard_front', NEW_FRAME, 'Pour Théo');

    expect(stack(project)).toEqual(['1:1', '2:3', '3:4']);
  });

  it('numérote un nouvel élément après le plus grand numéro, où qu’il soit dans la pile', () => {
    const project = projectWithThreeBlocks();
    // l'élément 3, le plus grand numéro, passe tout au fond
    project.changeElementRank(3, 1);

    project.addText('jcard_front', NEW_FRAME, 'Pour Théo');

    expect(stack(project)).toEqual(['1:3', '2:1', '3:2', '4:4']);
  });

  it('change le contenu d’un texte', () => {
    const project = projectWithThreeBlocks();
    project.addText('jcard_front', NEW_FRAME, 'Pour Théo');

    project.changeTextContent(4, 'Pour Léa');

    expect(project.hasText(4)).toBe(true);
    expect(project.elementNumbered(4)?.values()).toMatchObject({
      content: 'Pour Léa',
    });
  });

  it('refuse de changer le contenu d’un bloc lié, qui suit le projet', () => {
    const project = projectWithThreeBlocks();

    expect(project.hasText(1)).toBe(false);
    expect(() => project.changeTextContent(1, 'Pour Léa')).toThrow(RangeError);
  });
});

// Un élément du recto, à ce cadre et à cette rotation.
function frontBlock(
  posXMm: number,
  posYMm: number,
  widthMm: number,
  heightMm: number,
  rotationDegrees = 0,
): LinkedBlock {
  return new LinkedBlock(
    {
      number: 1,
      surface: 'jcard_front',
      posXMm,
      posYMm,
      widthMm,
      heightMm,
      rotationDegrees,
      stackRank: 1,
    },
    'title',
  );
}

describe('Repartir d’un modèle', () => {
  // La donnée qu'affiche chaque élément de la J-card, du fond vers le dessus ; « texte » pour un
  // texte libre.
  function jcardContents(project: Project): string[] {
    return project.elements
      .filter((element) => element.isOnJcard())
      .map((element) => {
        const values = element.values();
        if (values.type === 'linked_block') {
          return values.displayedData;
        }
        return values.type === 'image' ? 'image' : 'texte';
      });
  }

  it('reprend la palette, le jeu typographique et les éléments de départ du modèle', () => {
    const project = buildProject(C60, [], {
      elements: [titleBlockAt(1, 'jcard_front', 40)],
    });
    project.addText('jcard_back', NEW_FRAME, 'Pour Théo');

    project.startFromTemplate(TEMPLATES.white);

    expect(project.palette).toEqual(TEMPLATES.white.palette);
    expect(project.typeSet).toBe('white');
    expect(jcardContents(project)).toEqual([
      'image',
      'image',
      'title',
      'duration_a',
      'title',
      'tracklist_a',
      'notes',
      'tracklist_b',
    ]);
    expect(project.elements.map((element) => element.stackRank)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8,
    ]);
  });

  it('remplace les éléments de la J-card, au recto comme au verso, et garde ceux des étiquettes', () => {
    const project = buildProject(C60, [], {
      elements: [
        titleBlockAt(1, 'jcard_front', 40),
        titleBlockAt(2, 'label_a', 5),
        titleBlockAt(3, 'jcard_back', 10),
      ],
    });

    project.startFromTemplate(TEMPLATES.dark);

    const label = project.elementNumbered(2);
    expect(label?.surface).toBe('label_a');
    expect(label?.stackRank).toBe(1);
    // les éléments de départ prennent les numéros qui suivent le plus grand, au-dessus de
    // l'étiquette : un numéro désigne toujours le même élément
    expect(project.elements.map((element) => element.number)).toEqual([
      2, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(
      project.elements.filter((element) => element.isOnJcard()),
    ).toHaveLength(8);
  });

  it('repose le fond des deux étiquettes, et garde leur fenêtre', () => {
    const project = buildProject(C60, []);
    project.changeSticker('B', {
      backgroundColor: '#B81211',
      windowShape: 'square',
    });

    project.startFromTemplate(TEMPLATES.white);

    expect(
      project.stickers.map((sticker) => [
        sticker.side,
        sticker.backgroundColor,
        sticker.windowShape,
      ]),
    ).toEqual([
      ['A', '#F9F9F6', 'round'],
      ['B', '#F9F9F6', 'square'],
    ]);
  });

  it('garde la forme et les options des listes, et pose les éléments sous les volets intérieurs', () => {
    const project = buildProject(C60, [], {
      panelCount: 5,
      flapType: 'short',
      numberedTracklist: false,
    });

    project.startFromTemplate(TEMPLATES.vermilion);

    expect(project.panelCount).toBe(5);
    expect(project.flapType).toBe('short');
    expect(project.numberedTracklist).toBe(false);
    // 5 volets : 63,4125 + 61,825 = 125,2375 mm au-dessus de la façade, au centième près
    expect(ordinates(project)).toEqual([
      125.24, 148.24, 155.24, 180.54, 193.99, 205.74, 205.74, 131.24,
    ]);
  });
});

describe('Les plis et la zone sûre', () => {
  it('ne signale rien pour un élément tenu sur un volet, à 3 mm de ses bords', () => {
    const element = frontBlock(5.9, 30, 89.6, 9);
    const project = buildProject(C60, [], { elements: [element] });

    expect(element.crossesFold(project)).toBe(false);
    expect(element.leavesSafeArea(project)).toBe(false);
  });

  it('signale un élément à cheval sur le pli de la façade et du dos', () => {
    const element = frontBlock(5.9, 60, 89.6, 10);
    const project = buildProject(C60, [], { elements: [element] });

    expect(element.crossesFold(project)).toBe(true);
    expect(element.leavesSafeArea(project)).toBe(true);
  });

  it('tient compte de la rotation : un élément pivoté peut atteindre un pli', () => {
    // 30 mm de large, pivoté d'un quart de tour : il occupe 30 mm de haut, de 39,5 à 69,5 mm
    const element = frontBlock(20, 50, 30, 9, 90);
    const project = buildProject(C60, [], { elements: [element] });

    expect(element.crossesFold(project)).toBe(true);
  });

  it('signale un élément à moins de 3 mm d’un bord ou d’un pli, sans le franchir', () => {
    const nearEdge = frontBlock(2, 30, 50, 9);
    // 95 à 102 mm : à moins de 3 mm du bas du rabat, à 104 mm
    const nearBottom = frontBlock(5.9, 95, 50, 7);
    const nearFold = frontBlock(5.9, 55, 89.6, 8);
    const project = buildProject(C60, [], { elements: [nearEdge] });

    expect(nearEdge.crossesFold(project)).toBe(false);
    expect(nearEdge.leavesSafeArea(project)).toBe(true);
    expect(nearBottom.leavesSafeArea(project)).toBe(true);
    expect(nearFold.crossesFold(project)).toBe(false);
    expect(nearFold.leavesSafeArea(project)).toBe(true);
  });

  it('signale un élément posé sur un trou de U-card, ou à moins de 3 mm de son bord', () => {
    // le trou de gauche : centre à 29,3 mm du bord et à 112,4 mm du haut, rayon de 6,35 mm
    const element = frontBlock(10, 100, 30, 5);
    const project = buildProject(C60, [], {
      insertType: 'ucard',
      elements: [element],
    });

    expect(element.crossesFold(project)).toBe(false);
    expect(element.leavesSafeArea(project)).toBe(true);
  });

  it('ne signale aucune fenêtre sur la J-card', () => {
    const element = frontBlock(5.9, 15, 89.6, 20);
    const project = buildProject(C60, [], { elements: [element] });

    expect(element.crossesWindow(project)).toBe(false);
  });
});

describe('Les étiquettes', () => {
  // La couleur de fond et la fenêtre de chaque étiquette, dans l'ordre des faces.
  function stickerSettings(project: Project): string[] {
    return project.stickers.map(
      (sticker) =>
        `${sticker.side} ${sticker.backgroundColor} ${sticker.windowShape}`,
    );
  }

  it('change la couleur de fond et la fenêtre d’une étiquette, sans toucher à l’autre', () => {
    const project = buildProject(C60, []);

    project.changeSticker('B', {
      backgroundColor: '#FFED00',
      windowShape: 'square',
    });

    expect(stickerSettings(project)).toEqual([
      'A #1A1C1B round',
      'B #FFED00 square',
    ]);
  });

  it('garde ce qui n’est pas changé', () => {
    const project = buildProject(C60, []);

    project.changeSticker('A', { windowShape: 'square' });
    project.changeSticker('A', {});

    expect(stickerSettings(project)[0]).toBe('A #1A1C1B square');
  });

  it('trouve l’étiquette d’un emplacement, et aucune pour la J-card', () => {
    const project = buildProject(C60, []);

    expect(project.stickerOf('label_a')?.side).toBe('A');
    expect(project.stickerOf('label_b')?.side).toBe('B');
    expect(project.stickerOf('jcard_front')).toBeUndefined();
    expect(project.stickerOf('jcard_back')).toBeUndefined();
  });

  it('a les cotes du gabarit de sa fenêtre', () => {
    const project = buildProject(C60, []);
    project.changeSticker('B', { windowShape: 'square' });

    expect(project.stickerOf('label_a')?.outline()).toMatchObject({
      widthMm: 88.9,
      heightMm: 40.92,
      window: { widthMm: 58.1, heightMm: 16.1 },
    });
    expect(project.stickerOf('label_b')?.outline()).toMatchObject({
      widthMm: 88.56,
      heightMm: 40.25,
      window: { widthMm: 61.35, heightMm: 15.67 },
    });
  });
});

describe('La palette d’une face', () => {
  it('est celle du projet au recto et au verso de la J-card', () => {
    const project = buildProject(C60, []);
    project.changeSticker('A', { backgroundColor: '#FFED00' });

    expect(project.paletteOf('jcard_front')).toEqual(project.palette);
    expect(project.paletteOf('jcard_back')).toEqual(project.palette);
  });

  it('suit sur une étiquette sa couleur de fond, qui pose le texte et l’accent qui s’y lisent', () => {
    const project = buildProject(C60, []);
    project.changeSticker('A', { backgroundColor: '#FFED00' });

    expect(project.paletteOf('label_a')).toEqual({
      primary: '#FFED00',
      secondary: '#1A1C1B',
      accent: '#B81211',
    });
    expect(project.paletteOf('label_b')).toEqual(project.palette);
  });

  it('garde le texte et l’accent du projet pour un fond hors des cinq couleurs', () => {
    const project = buildProject(C60, []);
    project.changeSticker('B', { backgroundColor: '#123456' });

    expect(project.paletteOf('label_b')).toEqual({
      ...project.palette,
      primary: '#123456',
    });
  });
});

describe('La fenêtre et la zone sûre des étiquettes', () => {
  // Un élément de l'étiquette A, à ce cadre et à cette rotation.
  function stickerBlock(
    posXMm: number,
    posYMm: number,
    widthMm: number,
    heightMm: number,
    rotationDegrees = 0,
  ): LinkedBlock {
    return new LinkedBlock(
      {
        number: 1,
        surface: 'label_a',
        posXMm,
        posYMm,
        widthMm,
        heightMm,
        rotationDegrees,
        stackRank: 1,
      },
      'title',
    );
  }

  // Un projet dont l'étiquette A a cette fenêtre et porte cet élément.
  function projectWithSticker(
    windowShape: WindowShape,
    element: LinkedBlock,
  ): Project {
    const project = buildProject(C60, [], { elements: [element] });
    project.changeSticker('A', { windowShape });
    return project;
  }

  it('ne signale rien pour un élément tenu au-dessus de la fenêtre, à 3 mm des bords', () => {
    const element = stickerBlock(4, 5, 80.9, 6);

    for (const windowShape of ['round', 'square'] as const) {
      const project = projectWithSticker(windowShape, element);
      expect(element.crossesWindow(project)).toBe(false);
      expect(element.leavesSafeArea(project)).toBe(false);
      expect(element.crossesFold(project)).toBe(false);
    }
  });

  it('signale un élément à cheval sur la fenêtre, arrondie ou rectangulaire', () => {
    const element = stickerBlock(30, 12, 30, 6);

    for (const windowShape of ['round', 'square'] as const) {
      const project = projectWithSticker(windowShape, element);
      expect(element.crossesWindow(project)).toBe(true);
      expect(element.leavesSafeArea(project)).toBe(true);
    }
  });

  it('suit la forme de la fenêtre : le coin de la fenêtre ovale reste imprimé', () => {
    // dans le coin haut gauche de la boîte de la fenêtre ovale, hors du bout en demi-ellipse ; la
    // fenêtre rectangulaire, elle, le découpe
    const element = stickerBlock(15.5, 15.5, 2, 1.5);

    expect(element.crossesWindow(projectWithSticker('round', element))).toBe(
      false,
    );
    expect(element.leavesSafeArea(projectWithSticker('round', element))).toBe(
      true,
    );
    expect(element.crossesWindow(projectWithSticker('square', element))).toBe(
      true,
    );
  });

  it('signale un élément à moins de 3 mm de la fenêtre ou d’un bord, sans toucher la fenêtre', () => {
    // au-dessus du milieu de la fenêtre, à 1,8 mm de son bord haut
    const nearWindow = stickerBlock(40, 10, 10, 3.5);
    // 34,56 à 37,76 mm : à 3 mm du bas de l'étiquette à fenêtre arrondie (40,92 mm), plus près de
    // celui de l'étiquette à fenêtre rectangulaire (40,25 mm)
    const nearBottom = stickerBlock(4, 34.56, 46, 3.2);

    for (const windowShape of ['round', 'square'] as const) {
      const project = projectWithSticker(windowShape, nearWindow);
      expect(nearWindow.leavesSafeArea(project)).toBe(true);
      expect(nearWindow.crossesWindow(project)).toBe(false);
    }
    expect(
      nearBottom.leavesSafeArea(projectWithSticker('round', nearBottom)),
    ).toBe(false);
    expect(
      nearBottom.leavesSafeArea(projectWithSticker('square', nearBottom)),
    ).toBe(true);
  });

  it('signale un élément à gauche de la fenêtre rectangulaire, plus large, et pas de l’ovale', () => {
    // à mi-hauteur, jusqu'à 12 mm : à 1,6 mm de la fenêtre rectangulaire, à 3,4 mm de l'ovale
    const element = stickerBlock(4, 20, 8, 6);

    expect(element.leavesSafeArea(projectWithSticker('square', element))).toBe(
      true,
    );
    expect(element.leavesSafeArea(projectWithSticker('round', element))).toBe(
      false,
    );
  });

  it('tient compte de la rotation : un élément pivoté peut atteindre la fenêtre', () => {
    // 14 mm de large, pivoté d'un quart de tour : il occupe 14 mm de haut, de 2,5 à 16,5 mm
    const element = stickerBlock(30, 8, 14, 3, 90);

    expect(element.crossesWindow(projectWithSticker('round', element))).toBe(
      true,
    );
  });
});
