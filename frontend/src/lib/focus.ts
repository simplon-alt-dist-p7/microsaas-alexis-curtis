// À passer en ref au titre d'une vue qui en remplace une autre : il reçoit le focus en
// apparaissant, un lecteur d'écran annonce la nouvelle vue, et le clavier repart de là.
export function focusOnMount(element: HTMLElement | null): void {
  element?.focus();
}
