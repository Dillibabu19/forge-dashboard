// Radix only returns focus to its own Trigger, and the dialogs here are opened from anywhere.
// So remember what had focus outside of them.
let lastFocused: HTMLElement | null = null;

document.addEventListener("focusin", ({ target }) => {
  if (target instanceof HTMLElement && !target.closest("[role=dialog]")) lastFocused = target;
});

/** For `onCloseAutoFocus` of a dialog. When the button that opened it is gone, the page title takes over. */
export function returnFocus(event: Event) {
  event.preventDefault();
  if (document.querySelector("[role=dialog]")) return; // another one opened in its place
  const target = lastFocused?.isConnected ? lastFocused : document.querySelector<HTMLElement>("main h1");
  target?.focus({ preventScroll: true });
}
