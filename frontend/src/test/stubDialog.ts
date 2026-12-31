// jsdom ne sait pas ouvrir une fenêtre modale. La doublure fait comme le navigateur :
// showModal() ouvre la fenêtre (attribut open), close() la ferme et envoie l'événement close.
export function stubDialog(): void {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}
