import {
  type DisplayedData,
  Element,
  type ElementFrame,
  Image,
  LinkedBlock,
  roundToHundredthMm,
  type Surface,
  Text,
} from '../elements/element.js';
import type { Sticker } from '../stickers/sticker.js';
import type { WindowShape } from '../stickers/sticker-shape.js';
import { ListeningSide } from '../tracks/listening-side.js';
import { Track, type TrackDetails } from '../tracks/track.js';
import { Format } from './format.js';
import {
  innerPanelsLengthMm,
  jcardPanels,
  type FlapType,
  type InsertType,
  type Panel,
  type PanelCount,
} from './jcard-shape.js';
import { paletteOfBackground } from './palettes.js';
import { placeStartingElement, type Template } from './templates.js';
import { TypeSet } from './type-set.js';

// Les valeurs d'un projet, nommées : id et ownerId, deux nombres côte à côte,
// ne peuvent pas être inversés par erreur.
export type ProjectValues = {
  id: number;
  ownerId: number;
  title: string;
  creationDate: Date;
  // la version du projet : elle avance à chaque enregistrement
  modificationDate: Date;
  format: Format;
  // le titre imprimé sur la J-card, et ses mentions (null tant qu'il n'y en a pas)
  jcardTitle: string;
  jcardNotes: string | null;
  // les couleurs de la J-card (#RRGGBB) : le fond, le texte, l'accent
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  typeSet: TypeSet;
  // la forme de la J-card : son insert, son rabat et son nombre de volets
  insertType: InsertType;
  flapType: FlapType;
  panelCount: PanelCount;
  // les options de toutes les listes des titres imprimées
  numberedTracklist: boolean;
  showDurations: boolean;
  // les morceaux dans l'ordre de la liste
  tracks: Track[];
  // ses deux étiquettes, celle de la face A et celle de la face B
  stickers: Sticker[];
  // les éléments de la J-card et des étiquettes, du fond vers le dessus
  elements: Element[];
  // le nombre de PDF déjà exportés
  exportCount: number;
};

// Les trois couleurs de la J-card (#RRGGBB) : le fond, le texte et l'accent (RG-05).
export type Palette = { primary: string; secondary: string; accent: string };

// Un projet de mixtape. Lui seul modifie sa liste des titres, et il en garde les règles :
// des positions 1, 2, 3… sans trou, et une face d'écoute pour chaque morceau. Lui seul change
// aussi les réglages de sa J-card et de ses étiquettes.
export class Project {
  readonly id: number;
  readonly ownerId: number;
  readonly title: string;
  readonly creationDate: Date;
  readonly modificationDate: Date;
  readonly format: Format;
  // les réglages que l'utilisateur change à l'étape 2 : lisibles de partout, modifiables
  // seulement par les méthodes du projet
  private _palette: Readonly<Palette>;
  private _typeSet: TypeSet;
  private _jcardTitle: string;
  private _jcardNotes: string | null;
  private _insertType: InsertType;
  private _flapType: FlapType;
  private _panelCount: PanelCount;
  private _numberedTracklist: boolean;
  private _showDurations: boolean;
  private _tracks: Track[];
  private readonly _stickers: Sticker[];
  private readonly _elements: Element[];
  private readonly exportCount: number;

  constructor(values: ProjectValues) {
    this.id = values.id;
    this.ownerId = values.ownerId;
    this.title = values.title;
    this.creationDate = values.creationDate;
    this.modificationDate = values.modificationDate;
    this.format = values.format;
    this._jcardTitle = values.jcardTitle;
    this._jcardNotes = values.jcardNotes;
    this._palette = {
      primary: values.primaryColor,
      secondary: values.secondaryColor,
      accent: values.accentColor,
    };
    this._typeSet = values.typeSet;
    this._insertType = values.insertType;
    this._flapType = values.flapType;
    this._panelCount = values.panelCount;
    this._numberedTracklist = values.numberedTracklist;
    this._showDurations = values.showDurations;
    // des copies, pour que les tableaux reçus ne soient pas partagés avec l'appelant
    this._tracks = [...values.tracks];
    this._stickers = [...values.stickers];
    this._elements = [...values.elements];
    this.exportCount = values.exportCount;
  }

  // Seul son propriétaire lit ou modifie un projet ; le service répond 403 aux autres.
  belongsTo(userId: number): boolean {
    return this.ownerId === userId;
  }

  // Un projet est prêt dès qu'il a été exporté une fois ; jusque-là, c'est un brouillon.
  isReady(): boolean {
    return this.exportCount > 0;
  }

  // La liste en lecture seule : elle ne change que par les méthodes du projet.
  get tracks(): readonly Track[] {
    return this._tracks;
  }

  // Les éléments en lecture seule, du fond vers le dessus.
  get elements(): readonly Element[] {
    return this._elements;
  }

  get stickers(): readonly Sticker[] {
    return this._stickers;
  }

  // L'étiquette d'un emplacement ; undefined pour le recto et le verso de la J-card.
  stickerOf(surface: Surface): Sticker | undefined {
    return this._stickers.find((sticker) => sticker.surface === surface);
  }

  // La couleur de fond et la fenêtre de l'étiquette d'une face (US-09) ; une valeur absente garde
  // la sienne. Ses éléments restent où ils sont : les alertes signalent ceux que la nouvelle
  // fenêtre rapproche d'un bord.
  changeSticker(
    side: ListeningSide,
    changes: { backgroundColor?: string; windowShape?: WindowShape },
  ): void {
    const sticker = this._stickers.find((sticker) => sticker.side === side);
    if (sticker === undefined) {
      throw new RangeError(`Aucune étiquette sur la face ${side}`);
    }
    sticker.change(changes);
  }

  get palette(): Readonly<Palette> {
    return this._palette;
  }

  // La palette d'une face : celle du projet sur la J-card. Sur une étiquette, celle de sa couleur
  // de fond, qui pose le texte et l'accent qui s'y lisent (SPECS § 2.2) ; une couleur hors des
  // cinq garde le texte et l'accent du projet.
  paletteOf(surface: Surface): Readonly<Palette> {
    const sticker = this.stickerOf(surface);
    if (sticker === undefined) {
      return this._palette;
    }
    return (
      paletteOfBackground(sticker.backgroundColor) ?? {
        ...this._palette,
        primary: sticker.backgroundColor,
      }
    );
  }

  get typeSet(): TypeSet {
    return this._typeSet;
  }

  get jcardTitle(): string {
    return this._jcardTitle;
  }

  get jcardNotes(): string | null {
    return this._jcardNotes;
  }

  get insertType(): InsertType {
    return this._insertType;
  }

  get flapType(): FlapType {
    return this._flapType;
  }

  get panelCount(): PanelCount {
    return this._panelCount;
  }

  // Les volets de sa J-card dépliée, de haut en bas : ils donnent ses plis et ses trous.
  panels(): Panel[] {
    return jcardPanels(this);
  }

  get numberedTracklist(): boolean {
    return this._numberedTracklist;
  }

  get showDurations(): boolean {
    return this._showDurations;
  }

  // Le morceau de cette position ; undefined s'il n'y en a pas, et le service répond 404.
  trackAt(position: number): Track | undefined {
    return this._tracks.find((track) => track.position === position);
  }

  // Le morceau se place en fin de liste, sur la face que lui donne la règle de répartition.
  // Il n'a pas d'identifiant tant que le repository ne l'a pas enregistré.
  addTrack(details: TrackDetails): void {
    const track = new Track({
      id: null,
      position: this._tracks.length + 1,
      title: details.title,
      artist: details.artist,
      durationSeconds: details.durationSeconds,
      listeningSide: this.sideForNextTrack(details.durationSeconds),
    });
    this._tracks.push(track);
  }

  // Le morceau garde sa place et sa face.
  updateTrack(position: number, details: TrackDetails): void {
    const index = this.indexOf(position);
    this._tracks[index] = this._tracks[index].withDetails(details);
  }

  removeTrack(position: number): void {
    this._tracks.splice(this.indexOf(position), 1);
    this.renumberTracks();
  }

  moveTrack(fromPosition: number, toPosition: number): void {
    const fromIndex = this.indexOf(fromPosition);
    // vérifiée avant de retirer le morceau : un refus laisse la liste intacte
    const toIndex = this.indexOf(toPosition);
    const [track] = this._tracks.splice(fromIndex, 1);
    this._tracks.splice(toIndex, 0, track);
    this.renumberTracks();
  }

  // Le choix de l'utilisateur est gardé : seule distributeTracks change ensuite la face d'un morceau.
  changeTrackSide(position: number, listeningSide: ListeningSide): void {
    const index = this.indexOf(position);
    this._tracks[index] = this._tracks[index].withListeningSide(listeningSide);
  }

  // Répartit toute la liste en repartant de zéro : les faces choisies à la main sont remplacées.
  // Cela revient à rajouter les morceaux un à un, dans l'ordre de la liste : chacun est placé
  // par la même règle qu'un morceau ajouté.
  distributeTracks(): void {
    const tracksToPlace = this._tracks;
    this._tracks = [];
    for (const track of tracksToPlace) {
      const listeningSide = this.sideForNextTrack(track.durationSeconds);
      this._tracks.push(track.withListeningSide(listeningSide));
    }
  }

  // Le titre imprimé et les mentions, que les blocs liés affichent (RG-05). Un texte absent
  // garde sa valeur.
  changePrintedTexts(texts: {
    jcardTitle?: string;
    jcardNotes?: string | null;
  }): void {
    if (texts.jcardTitle !== undefined) {
      this._jcardTitle = texts.jcardTitle;
    }
    if (texts.jcardNotes === undefined) {
      return;
    }
    // des mentions vides ou faites d'espaces n'en sont pas : le projet n'en a plus
    if (texts.jcardNotes === null || texts.jcardNotes.trim() === '') {
      this._jcardNotes = null;
      return;
    }
    this._jcardNotes = texts.jcardNotes;
  }

  // Les options de toutes les listes des titres imprimées, sur la J-card comme sur les
  // étiquettes (RG-10). Une option absente garde sa valeur.
  changeTracklistOptions(options: {
    numberedTracklist?: boolean;
    showDurations?: boolean;
  }): void {
    if (options.numberedTracklist !== undefined) {
      this._numberedTracklist = options.numberedTracklist;
    }
    if (options.showDurations !== undefined) {
      this._showDurations = options.showDurations;
    }
  }

  // La palette change d'un bloc : une couleur de fond va avec le texte et l'accent qui s'y lisent
  // (SPECS § 2.2). Absente, elle garde sa valeur.
  changePalette(changes: { colors?: Palette }): void {
    if (changes.colors !== undefined) {
      this._palette = { ...changes.colors };
    }
  }

  // Le jeu typographique de tout le projet, l'un des trois de Curtis (SPECS § 2.2) : les
  // éléments s'impriment dans ses polices. Absent, il garde sa valeur.
  changeTypeSet(changes: { typeSet?: TypeSet }): void {
    if (changes.typeSet !== undefined) {
      this._typeSet = changes.typeSet;
    }
  }

  // Repart d'un modèle (SPECS § 2.2, RG-06) : sa palette, son jeu typographique et ses éléments de
  // départ remplacent ceux de la J-card, au recto comme au verso ; rien ne distingue un élément de
  // départ d'un élément ajouté. La forme et les options des listes restent, et les éléments se
  // posent sous les volets intérieurs (RG-26). Les étiquettes reprennent le fond du modèle, qui les
  // avait initialisées ; leurs éléments restent, sous les nouveaux.
  startFromTemplate(template: Template): void {
    this._palette = { ...template.palette };
    this._typeSet = template.typeSet;
    for (const sticker of this._stickers) {
      sticker.change({ backgroundColor: template.palette.primary });
    }
    const replacedElements = this.jcardElements();
    // les éléments prennent les numéros qui suivent le plus grand, avant que les anciens ne
    // partent : un numéro désigne toujours le même élément
    const shiftMm = innerPanelsLengthMm(this._panelCount);
    for (const element of template.elements) {
      const frame = {
        posXMm: element.posXMm,
        posYMm: roundToHundredthMm(element.posYMm + shiftMm),
        widthMm: element.widthMm,
        heightMm: element.heightMm,
        rotationDegrees: 0,
      };
      this._elements.push(
        placeStartingElement(
          element,
          this.placementOfNewElement(element.surface, frame),
        ),
      );
    }
    for (const element of replacedElements) {
      this.removeElement(element.number);
    }
  }

  // L'élément de ce numéro ; undefined s'il n'y en a pas, et le service répond 404.
  elementNumbered(number: number): Element | undefined {
    return this._elements.find((element) => element.number === number);
  }

  // Pose une image au-dessus des autres éléments de la pièce, claire au départ.
  addImage(surface: Surface, frame: ElementFrame, visualFile: string): void {
    this._elements.push(
      new Image(this.placementOfNewElement(surface, frame), visualFile, false),
    );
  }

  hasImage(number: number): boolean {
    return this.elementNumbered(number) instanceof Image;
  }

  changeImageDarkened(number: number, darkened: boolean): void {
    const element = this.elementNumbered(number);
    if (!(element instanceof Image)) {
      throw new RangeError(`L'élément numéro ${number} n'est pas une image`);
    }
    element.changeDarkened(darkened);
  }

  // Pose un texte libre au-dessus des autres éléments de la pièce.
  addText(surface: Surface, frame: ElementFrame, content: string): void {
    this._elements.push(
      new Text(this.placementOfNewElement(surface, frame), content),
    );
  }

  // Pose un bloc lié au-dessus des autres : une même donnée peut s'afficher plusieurs fois
  // (SPECS § 2.2).
  addLinkedBlock(
    surface: Surface,
    frame: ElementFrame,
    displayedData: DisplayedData,
  ): void {
    this._elements.push(
      new LinkedBlock(
        this.placementOfNewElement(surface, frame),
        displayedData,
      ),
    );
  }

  // Seul un texte libre a un contenu à changer : celui d'un bloc lié suit le projet.
  hasText(number: number): boolean {
    return this.elementNumbered(number) instanceof Text;
  }

  changeTextContent(number: number, content: string): void {
    const element = this.elementNumbered(number);
    if (!(element instanceof Text)) {
      throw new RangeError(`L'élément numéro ${number} n'est pas un texte`);
    }
    element.changeContent(content);
  }

  // Le cadre d'un élément : sa position, sa taille, sa rotation. Une cote absente garde la sienne.
  changeElementFrame(
    number: number,
    frame: {
      posXMm?: number;
      posYMm?: number;
      widthMm?: number;
      heightMm?: number;
      rotationDegrees?: number;
    },
  ): void {
    const element = this._elements[this.indexOfElement(number)];
    element.moveTo(
      frame.posXMm ?? element.posXMm,
      frame.posYMm ?? element.posYMm,
    );
    element.resizeTo(
      frame.widthMm ?? element.widthMm,
      frame.heightMm ?? element.heightMm,
    );
    element.rotateTo(frame.rotationDegrees ?? element.rotationDegrees);
  }

  // Passe un élément à ce rang d'empilement, 1 tout au fond : les autres se décalent d'un rang.
  changeElementRank(number: number, stackRank: number): void {
    const index = this.indexOfElement(number);
    // vérifié avant de retirer l'élément : un refus laisse la pile intacte
    if (stackRank < 1 || stackRank > this._elements.length) {
      throw new RangeError(`Aucun rang ${stackRank} dans la pile`);
    }
    const [element] = this._elements.splice(index, 1);
    this._elements.splice(stackRank - 1, 0, element);
    this.renumberStackRanks();
  }

  removeElement(number: number): void {
    this._elements.splice(this.indexOfElement(number), 1);
    this.renumberStackRanks();
  }

  // La forme de la J-card (RG-07 à RG-09) : son insert, son rabat, son nombre de volets. Une
  // valeur absente garde la sienne.
  changeShape(shape: {
    insertType?: InsertType;
    flapType?: FlapType;
    panelCount?: PanelCount;
  }): void {
    if (shape.insertType !== undefined) {
      this._insertType = shape.insertType;
    }
    if (shape.flapType !== undefined) {
      this._flapType = shape.flapType;
    }
    if (shape.panelCount !== undefined) {
      this.changePanelCount(shape.panelCount);
    }
  }

  // Retirer un volet qui porte un élément le ferait sortir de la J-card : ce retrait est
  // refusé, pour que rien de la composition ne se perde sans que l'utilisateur l'ait décidé.
  canHavePanelCount(panelCount: PanelCount): boolean {
    const shiftMm = this.shiftForPanelCount(panelCount);
    return this.jcardElements().every(
      (element) => roundToHundredthMm(element.posYMm + shiftMm) >= 0,
    );
  }

  // La règle de répartition (US-05) : un morceau va sur la face A tant que la face B
  // est vide et qu'il tient encore sur la face A, sinon sur la face B. La liste garde ainsi
  // son ordre d'une face à l'autre, et la face A est remplie au plus près de sa capacité.
  private sideForNextTrack(durationSeconds: number): ListeningSide {
    // Le premier morceau ouvre toujours la face A, même s'il est plus long qu'elle :
    // une face A vide ressemblerait à une erreur, alors que sa jauge signale le dépassement.
    if (this._tracks.length === 0) {
      return 'A';
    }
    const sideBIsEmpty = this._tracks.every(
      (track) => track.listeningSide === 'A',
    );
    const fitsOnSideA =
      this.durationOfSide('A') + durationSeconds <=
      this.format.sideCapacitySeconds;
    if (sideBIsEmpty && fitsOnSideA) {
      return 'A';
    }
    return 'B';
  }

  private durationOfSide(listeningSide: ListeningSide): number {
    let durationSeconds = 0;
    for (const track of this._tracks) {
      if (track.listeningSide === listeningSide) {
        durationSeconds += track.durationSeconds;
      }
    }
    return durationSeconds;
  }

  // Les volets intérieurs s'ajoutent au-dessus de la façade, et les positions comptent depuis le
  // haut de la J-card dépliée (RG-26) : chaque élément de la J-card, au recto comme au verso,
  // se décale d'autant pour rester sur son volet.
  private changePanelCount(panelCount: PanelCount): void {
    if (!this.canHavePanelCount(panelCount)) {
      throw new RangeError(
        `Des éléments sont posés sur les volets retirés (${panelCount} volets)`,
      );
    }
    const shiftMm = this.shiftForPanelCount(panelCount);
    for (const element of this.jcardElements()) {
      element.moveTo(
        element.posXMm,
        roundToHundredthMm(element.posYMm + shiftMm),
      );
    }
    this._panelCount = panelCount;
  }

  // De combien les éléments de la J-card descendent (ou remontent, si c'est négatif).
  private shiftForPanelCount(panelCount: PanelCount): number {
    return (
      innerPanelsLengthMm(panelCount) - innerPanelsLengthMm(this._panelCount)
    );
  }

  private jcardElements(): Element[] {
    return this._elements.filter((element) => element.isOnJcard());
  }

  // Un nouvel élément prend le numéro qui suit le plus grand : deux éléments n'ont jamais le même
  // numéro. Il prend aussi le rang le plus haut : il se pose au-dessus des autres.
  private placementOfNewElement(surface: Surface, frame: ElementFrame) {
    let lastNumber = 0;
    for (const element of this._elements) {
      lastNumber = Math.max(lastNumber, element.number);
    }
    return {
      number: lastNumber + 1,
      surface,
      ...frame,
      stackRank: this._elements.length + 1,
    };
  }

  // Comme pour les morceaux : sans ce contrôle, un numéro inconnu donnerait l'indice -1.
  private indexOfElement(number: number): number {
    const index = this._elements.findIndex(
      (element) => element.number === number,
    );
    if (index === -1) {
      throw new RangeError(`Aucun élément numéro ${number}`);
    }
    return index;
  }

  // Les éléments sont rangés du fond vers le dessus : leurs rangs suivent, 1, 2, 3… sans trou.
  private renumberStackRanks(): void {
    for (const [index, element] of this._elements.entries()) {
      element.changeStackRank(index + 1);
    }
  }

  // Sans ce contrôle, une position inconnue donnerait l'indice -1,
  // et splice(-1, 1) supprimerait le dernier morceau sans rien dire.
  private indexOf(position: number): number {
    const index = this._tracks.findIndex(
      (track) => track.position === position,
    );
    if (index === -1) {
      throw new RangeError(`Aucun morceau en position ${position}`);
    }
    return index;
  }

  private renumberTracks(): void {
    this._tracks = this._tracks.map((track, index) =>
      track.withPosition(index + 1),
    );
  }
}
